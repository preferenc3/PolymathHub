(() => {
  'use strict';

  const E = window.AocEngine;
  const C = window.AocContent;
  const $ = id => document.getElementById(id);

  const STORAGE_KEY = 'polymath_aoc_progress_v1';

  function applyDeviceTheme() {
    try {
      const theme = localStorage.getItem('polymath_appearance');
      if (theme) document.documentElement.dataset.theme = theme;
      else delete document.documentElement.dataset.theme;
    } catch {}
  }
  applyDeviceTheme();
  window.addEventListener('pageshow', applyDeviceTheme);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'polymath_appearance') applyDeviceTheme();
  });

  function loadProgress() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        labs: Array.isArray(parsed.labs) ? parsed.labs : [],
        quiz: Array.isArray(parsed.quiz) ? parsed.quiz : [],
      };
    } catch {
      return { labs: [], quiz: [] };
    }
  }

  let progress = loadProgress();
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch {}
    updateProgressBadge();
  }

  function updateProgressBadge() {
    const badge = $('aoc-progress-badge');
    if (!badge) return;
    badge.textContent = `${progress.labs.length}/${C.LABS.length} laboratoare · ${progress.quiz.length}/${C.EXAM_QUESTIONS.length} grile`;
  }

  // =========================================================================
  // STATE
  // =========================================================================
  let circuit = E.loadCircuit(C.PRESETS[0].circuit);
  let activeTab = 'workbench';
  let activePresetId = C.PRESETS[0].id;
  let activeLab = null;
  let labAttempted = false;

  let running = false;
  let timerId = null;
  let freqHz = 2.0; // full clock cycles per second -> half-clock at 2*freqHz
  let tool = 'select'; // 'select' | 'wire' | 'delete'
  let placingType = null;

  let selectedCompId = null;
  let selectedWireId = null;
  let hoveredPin = null; // { compId, pinId, x, y, dir }
  let hoveredCompId = null;
  let hoveredWireId = null;
  let wiringFrom = null; // { compId, pinId, x, y, dir }
  let pointerPos = { x: 0, y: 0 };
  let dragging = null; // { compId, offsetX, offsetY, startX, startY, moved }
  let pressedButtonId = null;

  const undoStack = [];
  let scopeHoverIndex = -1;
  let scopeZoom = 1; // 1 | 2

  const boardCanvas = $('aoc-board');
  const boardCtx = boardCanvas.getContext('2d');
  const scopeCanvas = $('aoc-scope');
  const scopeCtx = scopeCanvas.getContext('2d');

  const BOARD_W = 920;
  const BOARD_H = 440;

  // 7-segment bitmask for 0..F (a, b, c, d, e, f, g)
  const SEG7_MAP = [
    0b1111110, 0b0110000, 0b1101101, 0b1111001,
    0b0110011, 0b1011011, 0b1011111, 0b1110000,
    0b1111111, 0b1111011, 0b1110111, 0b0011111,
    0b1001110, 0b0111101, 0b1001111, 0b1000111,
  ];

  function pushUndo() {
    undoStack.push(E.serializeCircuit(circuit));
    if (undoStack.length > 30) undoStack.shift();
    $('btn-undo').disabled = undoStack.length === 0;
  }

  function performUndo() {
    if (!undoStack.length) return;
    stopSimulation();
    const snap = undoStack.pop();
    circuit = E.loadCircuit(snap);
    selectedCompId = null;
    selectedWireId = null;
    wiringFrom = null;
    $('btn-undo').disabled = undoStack.length === 0;
    updateInspector();
    renderAll();
  }

  function showStatus(msg, type = '') {
    const el = $('aoc-lab-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = 'aoc-feedback' + (type ? ' ' + type : '');
    el.hidden = !msg;
  }

  // =========================================================================
  // SIMULATION CONTROLS
  // =========================================================================
  function startSimulation() {
    if (running) return;
    running = true;
    $('btn-run').textContent = '⏸ Pauză';
    $('btn-run').setAttribute('aria-pressed', 'true');
    const intervalMs = Math.max(45, Math.round(500 / freqHz));
    timerId = setInterval(() => {
      E.stepHalfClock(circuit);
      renderAll();
    }, intervalMs);
  }

  function stopSimulation() {
    if (!running) return;
    running = false;
    clearInterval(timerId);
    timerId = null;
    $('btn-run').textContent = '▶ Rulează';
    $('btn-run').setAttribute('aria-pressed', 'false');
  }

  function restartTimerIfRunning() {
    if (!running) return;
    clearInterval(timerId);
    const intervalMs = Math.max(45, Math.round(500 / freqHz));
    timerId = setInterval(() => {
      E.stepHalfClock(circuit);
      renderAll();
    }, intervalMs);
  }

  // =========================================================================
  // GEOMETRY & HIT-TESTING
  // =========================================================================
  function canvasCoords(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = BOARD_W / rect.width;
    const scaleY = BOARD_H / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function findPinAt(x, y, preferDir = null, radius = 14) {
    let best = null;
    let bestDist = radius;
    for (let i = circuit.components.length - 1; i >= 0; i--) {
      const comp = circuit.components[i];
      const def = E.COMPONENT_DEFS[comp.type];
      for (const pin of def.pins) {
        if (comp.type === 'NODE' && preferDir && pin.dir !== preferDir) continue;
        const px = comp.x + pin.dx;
        const py = comp.y + pin.dy;
        const d = Math.hypot(x - px, y - py);
        if (d <= bestDist) {
          bestDist = d;
          best = { compId: comp.id, pinId: pin.id, x: px, y: py, dir: pin.dir, name: pin.name };
        }
      }
    }
    return best;
  }

  function findCompAt(x, y) {
    for (let i = circuit.components.length - 1; i >= 0; i--) {
      const comp = circuit.components[i];
      const def = E.COMPONENT_DEFS[comp.type];
      const pad = comp.type === 'NODE' ? 8 : 0;
      if (x >= comp.x - pad && x <= comp.x + def.w + pad && y >= comp.y - pad && y <= comp.y + def.h + pad) {
        return comp;
      }
    }
    return null;
  }

  function wirePathPoints(w) {
    const c1 = circuit.components.find(c => c.id === w.fromId);
    const c2 = circuit.components.find(c => c.id === w.toId);
    if (!c1 || !c2) return [];
    const p1 = E.getPinPos(c1, w.fromPin);
    const p2 = E.getPinPos(c2, w.toPin);
    if (!p1 || !p2) return [];
    if (p2.x >= p1.x + 12) {
      const midX = Math.round(((p1.x + p2.x) / 2) / 10) * 10;
      return [p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2];
    }
    // Loopback routing (e.g. feedback from output back to CLR/RST or earlier stage)
    const offsetY = (Math.abs(p1.y - p2.y) < 30) ? Math.max(p1.y, p2.y) + 46 : Math.round((p1.y + p2.y) / 2);
    return [
      p1,
      { x: p1.x + 18, y: p1.y },
      { x: p1.x + 18, y: offsetY },
      { x: p2.x - 18, y: offsetY },
      { x: p2.x - 18, y: p2.y },
      p2,
    ];
  }

  function distToSegment(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - a.x, py - a.y);
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2));
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
  }

  function findWireAt(x, y) {
    let best = null;
    let bestDist = 9;
    for (const w of circuit.wires) {
      const pts = wirePathPoints(w);
      for (let i = 0; i < pts.length - 1; i++) {
        const d = distToSegment(x, y, pts[i], pts[i + 1]);
        if (d < bestDist) {
          bestDist = d;
          best = w;
        }
      }
    }
    return best;
  }

  // =========================================================================
  // RENDERING: CIRCUIT SCHEMATIC BOARD
  // =========================================================================
  function isDarkTheme() {
    const t = document.documentElement.dataset.theme;
    return t === 'cyber-dark' || t === 'midnight' || t === 'obsidian';
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderBoard() {
    const dpr = window.devicePixelRatio || 1;
    if (boardCanvas.width !== BOARD_W * dpr || boardCanvas.height !== BOARD_H * dpr) {
      boardCanvas.width = BOARD_W * dpr;
      boardCanvas.height = BOARD_H * dpr;
    }
    const ctx = boardCtx;
    ctx.save();
    ctx.scale(dpr, dpr);

    const dark = isDarkTheme();
    const bg = dark ? '#111917' : '#f8faf7';
    const gridDot = dark ? '#243530' : '#cdd8cf';
    const wireOff = dark ? '#4b5f58' : '#7b8c84';
    const wireOn = '#16a34a';
    const wireOnGlow = dark ? '#22c55e' : '#15803d';
    const bodyFill = dark ? '#1b2824' : '#ffffff';
    const bodyStroke = dark ? '#415b52' : '#2f4b42';
    const textInk = dark ? '#eaf4ee' : '#182b24';
    const mutedInk = dark ? '#9cb3aa' : '#516960';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    // Subtle breadboard grid dots
    ctx.fillStyle = gridDot;
    for (let gx = E.GRID; gx < BOARD_W; gx += E.GRID) {
      for (let gy = E.GRID; gy < BOARD_H; gy += E.GRID) {
        ctx.fillRect(gx - 0.8, gy - 0.8, 1.6, 1.6);
      }
    }

    // Draw wires
    for (const w of circuit.wires) {
      const pts = wirePathPoints(w);
      if (pts.length < 2) continue;
      const val = circuit.outputs.get(E.pinKey(w.fromId, w.fromPin)) || 0;
      const isSelected = w.id === selectedWireId;
      const isHovered = w.id === hoveredWireId;

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (isSelected) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4.5;
        ctx.stroke();
      } else if (isHovered && tool === 'delete') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.strokeStyle = val ? wireOnGlow : wireOff;
      ctx.lineWidth = val ? 3 : 2.2;
      ctx.stroke();
    }

    // In-progress wire preview
    if (wiringFrom) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wiringFrom.x, wiringFrom.y);
      const midX = (wiringFrom.x + pointerPos.x) / 2;
      ctx.lineTo(midX, wiringFrom.y);
      ctx.lineTo(midX, pointerPos.y);
      ctx.lineTo(pointerPos.x, pointerPos.y);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // Draw components
    for (const comp of circuit.components) {
      const def = E.COMPONENT_DEFS[comp.type];
      const selected = comp.id === selectedCompId;
      const hovered = comp.id === hoveredCompId;
      const { x, y } = comp;
      const { w, h } = def;

      ctx.save();

      if (comp.type === 'NODE') {
        const val = circuit.outputs.get(E.pinKey(comp.id, 'OUT')) || 0;
        const cx = x + 10, cy = y + 10;
        if (selected || hovered) {
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fillStyle = tool === 'delete' ? 'rgba(239,68,68,0.28)' : 'rgba(14,165,233,0.25)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = val ? wireOn : (dark ? '#7fa093' : '#2f4b42');
        ctx.fill();
        ctx.strokeStyle = selected ? '#f59e0b' : bg;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Selection halo
      if (selected || (hovered && tool === 'delete')) {
        drawRoundedRect(ctx, x - 4, y - 4, w + 8, h + 8, 10);
        ctx.strokeStyle = (hovered && tool === 'delete') ? '#ef4444' : '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      if (comp.type === 'INPUT' || comp.type === 'BUTTON' || comp.type === 'CLOCK' || comp.type === 'VCC' || comp.type === 'GND') {
        const val = comp.type === 'VCC' ? 1 : comp.type === 'GND' ? 0 : (comp.state.value ? 1 : 0);
        drawRoundedRect(ctx, x, y, w, h, 8);
        ctx.fillStyle = val ? (dark ? '#14532d' : '#dcfce7') : bodyFill;
        ctx.fill();
        ctx.strokeStyle = val ? wireOn : bodyStroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = val ? (dark ? '#86efac' : '#14532d') : textInk;
        ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (comp.type === 'CLOCK') {
          // Square wave icon
          ctx.strokeStyle = comp.color || '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 12, y + 26);
          ctx.lineTo(x + 20, y + 26);
          ctx.lineTo(x + 20, y + 14);
          ctx.lineTo(x + 32, y + 14);
          ctx.lineTo(x + 32, y + 26);
          ctx.lineTo(x + 42, y + 26);
          ctx.lineTo(x + 42, y + 14);
          ctx.lineTo(x + 48, y + 14);
          ctx.stroke();
        } else {
          ctx.fillText(comp.type === 'BUTTON' ? (val ? '1 ●' : '0 ○') : String(val), x + w / 2, y + h / 2);
        }
      } else if (['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'].includes(comp.type)) {
        drawGateShape(ctx, comp.type, x, y, w, h, bodyFill, bodyStroke, textInk);
      } else if (comp.type === 'LED') {
        const on = comp.state.value ? 1 : 0;
        drawRoundedRect(ctx, x, y, w, h, 8);
        ctx.fillStyle = bodyFill;
        ctx.fill();
        ctx.strokeStyle = bodyStroke;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const cx = x + w / 2 + 4, cy = y + h / 2;
        if (on) {
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(34, 197, 94, 0.32)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
        ctx.fillStyle = on ? '#22c55e' : (dark ? '#283631' : '#cbd5e1');
        ctx.fill();
        ctx.strokeStyle = on ? '#15803d' : bodyStroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (comp.type === 'PROBE') {
        const on = comp.state.value ? 1 : 0;
        drawRoundedRect(ctx, x, y, w, h, 8);
        ctx.fillStyle = dark ? '#16211e' : '#f1f5f2';
        ctx.fill();
        ctx.strokeStyle = comp.color || '#22c55e';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Color bar
        ctx.fillStyle = comp.color || '#22c55e';
        ctx.fillRect(x + 4, y + 6, 4, h - 12);
        ctx.fillStyle = textInk;
        ctx.font = '700 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText((comp.label || 'CH').slice(0, 7), x + 13, y + h / 2 - 5);
        ctx.fillStyle = on ? '#22c55e' : mutedInk;
        ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(on ? '1 HIGH' : '0 LOW', x + 13, y + h / 2 + 8);
      } else if (comp.type === 'SEG7') {
        drawRoundedRect(ctx, x, y, w, h, 8);
        ctx.fillStyle = '#0d1512';
        ctx.fill();
        ctx.strokeStyle = bodyStroke;
        ctx.lineWidth = 2;
        ctx.stroke();
        drawSevenSegment(ctx, x + 22, y + 15, 44, 68, comp.state.digit & 15);
      } else {
        // Flip-flops & MSI IC block
        drawRoundedRect(ctx, x, y, w, h, 8);
        ctx.fillStyle = bodyFill;
        ctx.fill();
        ctx.strokeStyle = bodyStroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Header bar inside IC
        ctx.fillStyle = dark ? '#203830' : '#e6f0ea';
        ctx.fillRect(x + 1, y + 1, w - 2, 18);
        ctx.fillStyle = dark ? '#c4e6d2' : '#183d36';
        ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.short, x + w / 2, y + 10);

        // Live state badge in center for FFs and CNT4
        if (comp.type.startsWith('FF_')) {
          ctx.fillStyle = comp.state.invalid ? '#ef4444' : (comp.state.q ? '#16a34a' : mutedInk);
          ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillText(comp.state.invalid ? 'ERR' : `Q=${comp.state.q}`, x + w / 2, y + h / 2 + 7);
        } else if (comp.type === 'CNT4') {
          ctx.fillStyle = '#16a34a';
          ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.fillText(String(comp.state.count).padStart(2, '0'), x + w / 2, y + h / 2 + 6);
        }

        // Pin labels inside IC
        ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = mutedInk;
        for (const pin of def.pins) {
          if (pin.dir === 'in') {
            ctx.textAlign = 'left';
            if (pin.clock) {
              // Rising-edge clock triangle
              ctx.beginPath();
              ctx.moveTo(x + 1, y + pin.dy - 5);
              ctx.lineTo(x + 9, y + pin.dy);
              ctx.lineTo(x + 1, y + pin.dy + 5);
              ctx.closePath();
              ctx.strokeStyle = bodyStroke;
              ctx.lineWidth = 1.4;
              ctx.stroke();
              ctx.fillText(pin.name, x + 12, y + pin.dy);
            } else {
              ctx.fillText(pin.name, x + 7, y + pin.dy);
            }
          } else {
            ctx.textAlign = 'right';
            ctx.fillText(pin.name, x + w - 7, y + pin.dy);
          }
        }
      }

      // External label above component
      if (comp.label && comp.type !== 'PROBE') {
        ctx.fillStyle = textInk;
        ctx.font = '600 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(comp.label + (comp.locked ? ' 🔒' : ''), x + w / 2, y - 4);
      }

      // Draw pins
      for (const pin of def.pins) {
        const px = x + pin.dx;
        const py = y + pin.dy;
        const val = pin.dir === 'out'
          ? (circuit.outputs.get(E.pinKey(comp.id, pin.id)) || 0)
          : E.readInput(circuit, comp, pin.id);
        const isHov = hoveredPin && hoveredPin.compId === comp.id && hoveredPin.pinId === pin.id;
        const isWireSrc = wiringFrom && wiringFrom.compId === comp.id && wiringFrom.pinId === pin.id;

        if (isHov || isWireSrc) {
          ctx.beginPath();
          ctx.arc(px, py, 8.5, 0, Math.PI * 2);
          ctx.fillStyle = isWireSrc ? 'rgba(14,165,233,0.35)' : 'rgba(245,158,11,0.35)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = val ? wireOn : (pin.dir === 'out' ? '#0ea5e9' : (dark ? '#283631' : '#e2e8f0'));
        ctx.fill();
        ctx.strokeStyle = bodyStroke;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      ctx.restore();
    }

    // Hover pin tooltip
    if (hoveredPin) {
      const txt = `${hoveredPin.name} (${hoveredPin.dir === 'out' ? 'ieșire' : 'intrare'})`;
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      const tw = ctx.measureText(txt).width + 12;
      const tx = Math.min(BOARD_W - tw - 6, Math.max(6, hoveredPin.x + 10));
      const ty = Math.max(24, hoveredPin.y - 14);
      drawRoundedRect(ctx, tx, ty - 16, tw, 20, 5);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, tx + 6, ty - 6);
    }

    ctx.restore();
  }

  function drawGateShape(ctx, type, x, y, w, h, fill, stroke, textInk) {
    const inverted = type === 'NOT' || type === 'NAND' || type === 'NOR' || type === 'XNOR';
    const bodyW = inverted ? w - 10 : w;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;

    if (type === 'NOT') {
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 4);
      ctx.lineTo(x + bodyW, y + h / 2);
      ctx.lineTo(x + 2, y + h - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'AND' || type === 'NAND') {
      const r = h / 2;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 4);
      ctx.lineTo(x + bodyW - r + 4, y + 4);
      ctx.arc(x + bodyW - r + 4, y + r, r - 4, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x + 2, y + h - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // OR / NOR / XOR / XNOR
      const sx = (type === 'XOR' || type === 'XNOR') ? x + 9 : x + 2;
      ctx.beginPath();
      ctx.moveTo(sx, y + 4);
      ctx.quadraticCurveTo(x + bodyW * 0.65, y + 4, x + bodyW, y + h / 2);
      ctx.quadraticCurveTo(x + bodyW * 0.65, y + h - 4, sx, y + h - 4);
      ctx.quadraticCurveTo(sx + 14, y + h / 2, sx, y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (type === 'XOR' || type === 'XNOR') {
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 5);
        ctx.quadraticCurveTo(x + 17, y + h / 2, x + 3, y + h - 5);
        ctx.stroke();
      }
    }

    if (inverted) {
      ctx.beginPath();
      ctx.arc(x + w - 5, y + h / 2, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = textInk;
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(type, x + bodyW * 0.48, y + h / 2);
  }

  function drawSevenSegment(ctx, x, y, w, h, digit) {
    const mask = SEG7_MAP[digit & 15];
    const t = 5;
    const on = '#22c55e';
    const off = '#1a2c25';
    const segs = [
      // a (top)
      [x + t, y, w - 2 * t, t],
      // b (top-right)
      [x + w - t, y + t, t, h / 2 - 1.5 * t],
      // c (bottom-right)
      [x + w - t, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t],
      // d (bottom)
      [x + t, y + h - t, w - 2 * t, t],
      // e (bottom-left)
      [x, y + h / 2 + 0.5 * t, t, h / 2 - 1.5 * t],
      // f (top-left)
      [x, y + t, t, h / 2 - 1.5 * t],
      // g (middle)
      [x + t, y + h / 2 - t / 2, w - 2 * t, t],
    ];
    for (let i = 0; i < 7; i++) {
      const bit = (mask >> (6 - i)) & 1;
      ctx.fillStyle = bit ? on : off;
      drawRoundedRect(ctx, segs[i][0], segs[i][1], segs[i][2], segs[i][3], 2);
      ctx.fill();
    }
  }

  // =========================================================================
  // RENDERING: REAL-TIME DIGITAL OSCILLOSCOPE / LOGIC ANALYZER
  // =========================================================================
  function renderScope() {
    const channels = E.getChannels(circuit);
    const qProbes = ['Q0', 'Q1', 'Q2', 'Q3']
      .map(name => channels.find(ch => ch.label.toUpperCase().startsWith(name)))
      .filter(Boolean);
    const hasBus = qProbes.length >= 2;

    const rowH = 34;
    const headerH = 24;
    const busH = hasBus ? 28 : 0;
    const logicalW = 920;
    const logicalH = Math.max(120, headerH + Math.max(1, channels.length) * rowH + busH + 10);

    scopeCanvas.style.height = logicalH + 'px';
    const dpr = window.devicePixelRatio || 1;
    if (scopeCanvas.width !== logicalW * dpr || scopeCanvas.height !== logicalH * dpr) {
      scopeCanvas.width = logicalW * dpr;
      scopeCanvas.height = logicalH * dpr;
    }

    const ctx = scopeCtx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Oscilloscope dark phosphor screen
    ctx.fillStyle = '#0b1411';
    ctx.fillRect(0, 0, logicalW, logicalH);

    const labelW = 132;
    const plotW = logicalW - labelW - 14;
    const samples = circuit.history;
    const visibleCount = Math.max(20, Math.round(48 / scopeZoom));
    const slice = samples.slice(-visibleCount);
    const stepX = plotW / Math.max(visibleCount - 1, 1);

    // Header bar
    ctx.fillStyle = '#12211c';
    ctx.fillRect(0, 0, logicalW, headerH);
    ctx.fillStyle = '#9bb8ab';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`CANALE (${channels.length})`, 12, headerH / 2);
    ctx.fillText(`TACT CURENT: t = ${circuit.tick}   ·   ${running ? '● LIVE' : '⏸ PAUZĂ'} (${freqHz.toFixed(1)} Hz)`, labelW + 8, headerH / 2);

    if (!channels.length) {
      ctx.fillStyle = '#7fa093';
      ctx.font = '500 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Adaugă un generator CLK sau o Sondă Osciloscop (OSC) pe placă pentru a vedea formele de undă.', logicalW / 2, logicalH / 2 + 8);
      ctx.restore();
      return;
    }

    // Vertical grid lines
    for (let i = 0; i < visibleCount; i++) {
      const gx = labelW + i * stepX;
      ctx.strokeStyle = (i % 4 === 0) ? '#1e352d' : '#13241e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, headerH);
      ctx.lineTo(gx, logicalH - 4);
      ctx.stroke();
    }

    // Label column separator
    ctx.strokeStyle = '#254238';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(labelW, 0);
    ctx.lineTo(labelW, logicalH);
    ctx.stroke();

    // Draw each digital channel trace
    channels.forEach((ch, rowIdx) => {
      const top = headerH + rowIdx * rowH;
      const midY = top + rowH / 2;
      const highY = top + 7;
      const lowY = top + rowH - 7;

      // Row divider
      ctx.strokeStyle = '#172923';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, top + rowH);
      ctx.lineTo(logicalW, top + rowH);
      ctx.stroke();

      // Label + live 0/1 badge
      ctx.fillStyle = ch.color;
      ctx.fillRect(4, top + 6, 4, rowH - 12);

      ctx.fillStyle = '#e6f4ed';
      ctx.font = '700 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch.label.slice(0, 9), 14, midY);

      const inspected = (scopeHoverIndex >= 0 && scopeHoverIndex < slice.length)
        ? (slice[scopeHoverIndex].values[ch.id] ? 1 : 0)
        : ch.value;
      ctx.fillStyle = inspected ? '#22c55e' : '#64748b';
      ctx.textAlign = 'right';
      ctx.fillText(String(inspected), labelW - 10, midY);

      if (!slice.length) return;

      // Square-wave path
      ctx.beginPath();
      let prevVal = slice[0].values[ch.id] ? 1 : 0;
      ctx.moveTo(labelW, prevVal ? highY : lowY);
      for (let i = 1; i < slice.length; i++) {
        const val = slice[i].values[ch.id] ? 1 : 0;
        const x = labelW + i * stepX;
        const y = val ? highY : lowY;
        const py = prevVal ? highY : lowY;
        ctx.lineTo(x, py);
        if (val !== prevVal) {
          ctx.lineTo(x, y);
        }
        prevVal = val;
      }
      // Extend final level slightly
      ctx.lineTo(labelW + Math.max(slice.length - 1, 0) * stepX + Math.min(stepX * 0.6, 12), prevVal ? highY : lowY);

      ctx.strokeStyle = ch.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Mark rising edges on CLK
      if (ch.type === 'CLOCK') {
        ctx.fillStyle = ch.color;
        for (let i = 1; i < slice.length; i++) {
          const p = slice[i - 1].values[ch.id] ? 1 : 0;
          const v = slice[i].values[ch.id] ? 1 : 0;
          if (p === 0 && v === 1) {
            const x = labelW + i * stepX;
            ctx.beginPath();
            ctx.moveTo(x, midY - 4);
            ctx.lineTo(x - 3.5, midY + 2);
            ctx.lineTo(x + 3.5, midY + 2);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    });

    // Decoded Bus Value row (Q3..Q0)
    if (hasBus && slice.length) {
      const top = headerH + channels.length * rowH + 2;
      ctx.fillStyle = '#0f1e19';
      ctx.fillRect(0, top, logicalW, busH);
      ctx.fillStyle = '#d7e4b4';
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('BUS (DEC)', 14, top + busH / 2);

      const readBus = sample => {
        let v = 0;
        qProbes.forEach((p, idx) => {
          v |= (sample.values[p.id] ? 1 : 0) << idx;
        });
        return v;
      };

      let segStart = 0;
      let segVal = readBus(slice[0]);
      for (let i = 1; i <= slice.length; i++) {
        const val = i < slice.length ? readBus(slice[i]) : -1;
        if (val !== segVal) {
          const x1 = labelW + segStart * stepX;
          const x2 = labelW + Math.min(i, slice.length - 1) * stepX + (i === slice.length ? stepX * 0.5 : 0);
          if (x2 - x1 >= 14) {
            ctx.strokeStyle = '#385c4f';
            ctx.lineWidth = 1.2;
            drawRoundedRect(ctx, x1 + 1, top + 4, Math.max(12, x2 - x1 - 2), busH - 8, 4);
            ctx.stroke();
            ctx.fillStyle = '#d7e4b4';
            ctx.textAlign = 'center';
            ctx.fillText(String(segVal), (x1 + x2) / 2, top + busH / 2);
          }
          segStart = i;
          segVal = val;
        }
      }
    }

    // Hover crosshair
    if (scopeHoverIndex >= 0 && scopeHoverIndex < slice.length) {
      const hx = labelW + scopeHoverIndex * stepX;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hx, headerH);
      ctx.lineTo(hx, logicalH - 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  function renderAll() {
    renderBoard();
    renderScope();
  }

  // =========================================================================
  // PALETTE & INSPECTOR
  // =========================================================================
  const PALETTE_SHORT_CAT = {
    'Intrări & Ceas': 'Intrări',
    'Porți logice': 'Porți',
    'Bistabili': 'Bistabili',
    'Contoare & MSI': 'Contoare',
    'Conexiuni & Ieșiri': 'Ieșiri',
  };
  let activePaletteCat = 'Intrări & Ceas';
  let boardZoomed = false;

  const isMobileViewport = () => window.matchMedia('(max-width: 960px)').matches;

  function setPartsMenuOpen(open) {
    const toggle = $('parts-menu-toggle');
    const drawer = $('aoc-sidebar-drawer');
    if (!toggle || !drawer) return;
    toggle.setAttribute('aria-expanded', String(open));
    drawer.classList.toggle('is-open', open);
    if (open) setOptionsMenuOpen(false);
  }

  function setOptionsMenuOpen(open) {
    const toggle = $('options-menu-toggle');
    const drawer = $('aoc-options-drawer');
    if (!toggle || !drawer) return;
    toggle.setAttribute('aria-expanded', String(open));
    drawer.classList.toggle('is-open', open);
    if (open) setPartsMenuOpen(false);
  }

  function selectPaletteCategory(cat) {
    activePaletteCat = cat;
    const tabsHost = $('aoc-palette-tabs');
    if (tabsHost) {
      for (const tab of tabsHost.querySelectorAll('[role="tab"]')) {
        tab.setAttribute('aria-selected', String(tab.dataset.cat === cat));
      }
    }
    const host = $('aoc-palette');
    if (host) {
      for (const panel of host.querySelectorAll('.palette-group')) {
        panel.hidden = panel.dataset.cat !== cat;
      }
    }
  }

  function buildPalette() {
    const tabsHost = $('aoc-palette-tabs');
    const host = $('aoc-palette');
    tabsHost.replaceChildren();
    host.replaceChildren();
    const groups = new Map();
    for (const def of Object.values(E.COMPONENT_DEFS)) {
      if (!groups.has(def.category)) groups.set(def.category, []);
      groups.get(def.category).push(def);
    }
    let idx = 0;
    for (const [cat, defs] of groups.entries()) {
      const tabId = 'pcat-tab-' + idx;
      const panelId = 'pcat-panel-' + idx;
      idx++;

      const tab = document.createElement('button');
      tab.type = 'button';
      tab.role = 'tab';
      tab.id = tabId;
      tab.dataset.cat = cat;
      tab.setAttribute('aria-controls', panelId);
      tab.setAttribute('aria-selected', String(cat === activePaletteCat));
      tab.textContent = PALETTE_SHORT_CAT[cat] || cat;
      tab.onclick = () => selectPaletteCategory(cat);
      tabsHost.append(tab);

      const section = document.createElement('div');
      section.className = 'palette-group';
      section.id = panelId;
      section.dataset.cat = cat;
      section.setAttribute('role', 'tabpanel');
      section.setAttribute('aria-labelledby', tabId);
      section.hidden = cat !== activePaletteCat;

      const grid = document.createElement('div');
      grid.className = 'palette-grid';
      for (const def of defs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'palette-item';
        btn.dataset.compType = def.type;
        btn.draggable = true;
        btn.title = `${def.name} — apasă sau trage pe placă`;
        btn.innerHTML = `<span class="palette-chip">${def.short}</span><span>${def.name}</span>`;
        btn.onclick = () => {
          pushUndo();
          const offset = (circuit.components.length % 5) * 20;
          const comp = E.addComponent(circuit, def.type, 260 + offset, 120 + offset);
          E.evaluate(circuit);
          E.recordSample(circuit);
          selectedCompId = comp.id;
          selectedWireId = null;
          setTool('select');
          if (isMobileViewport()) setPartsMenuOpen(false);
          updateInspector();
          renderAll();
        };
        btn.addEventListener('dragstart', e => {
          placingType = def.type;
          e.dataTransfer.setData('text/plain', def.type);
        });
        grid.append(btn);
      }
      section.append(grid);
      host.append(section);
    }
  }

  function setTool(next) {
    tool = next;
    wiringFrom = null;
    for (const t of ['select', 'wire', 'delete']) {
      $('tool-' + t).setAttribute('aria-pressed', String(t === tool));
    }
    boardCanvas.dataset.tool = tool;
    renderBoard();
  }

  function updateInspector() {
    const box = $('aoc-inspector');
    if (wiringFrom) {
      box.classList.remove('is-empty');
      box.innerHTML = `
        <div class="inspector-row">
          <strong>Conectare fir din ${wiringFrom.name}</strong>
          <span>Apasă pe pinul destinație pentru a conecta firul.</span>
          <button type="button" id="insp-cancel-wire" class="secondary small-btn">Anulează firul</button>
        </div>`;
      $('insp-cancel-wire').onclick = () => {
        wiringFrom = null;
        updateInspector();
        renderBoard();
      };
      return;
    }
    const comp = circuit.components.find(c => c.id === selectedCompId);
    const wire = circuit.wires.find(w => w.id === selectedWireId);
    if (!comp && !wire) {
      box.classList.add('is-empty');
      box.innerHTML = '<p class="inspector-empty">Selectează o piesă sau un fir de pe placă pentru a edita eticheta ori a-l șterge. Dublu-click pe un fir adaugă un punct de ramificație (•).</p>';
      return;
    }
    box.classList.remove('is-empty');
    if (wire) {
      box.innerHTML = `
        <div class="inspector-row">
          <strong>Fir selectat</strong>
          <button type="button" id="insp-split-wire" class="secondary small-btn">+ Adaugă nod (•)</button>
          <button type="button" id="insp-del-wire" class="secondary small-btn danger-btn">Șterge firul</button>
        </div>`;
      $('insp-del-wire').onclick = () => {
        pushUndo();
        E.removeWire(circuit, wire.id);
        selectedWireId = null;
        E.evaluate(circuit);
        updateInspector();
        renderAll();
      };
      $('insp-split-wire').onclick = () => {
        const pts = wirePathPoints(wire);
        const mid = pts[Math.floor(pts.length / 2)] || { x: 200, y: 200 };
        pushUndo();
        const node = E.splitWireWithNode(circuit, wire.id, mid.x, mid.y);
        selectedWireId = null;
        selectedCompId = node?.id || null;
        E.evaluate(circuit);
        updateInspector();
        renderAll();
      };
      return;
    }
    const def = E.COMPONENT_DEFS[comp.type];
    box.innerHTML = `
      <div class="inspector-row">
        <strong>${def.name}</strong>
        <label class="inspector-label">Etichetă
          <input type="text" id="insp-label" maxlength="12" value="${(comp.label || '').replace(/"/g, '&quot;')}" ${comp.locked ? 'disabled' : ''}>
        </label>
        ${comp.type === 'INPUT' ? `<button type="button" id="insp-toggle" class="secondary small-btn">Comută (${comp.state.value ? '1 → 0' : '0 → 1'})</button>` : ''}
        ${!comp.locked ? `<button type="button" id="insp-del-comp" class="secondary small-btn danger-btn">Scoate piesa</button>` : '<span class="locked-tag">🔒 Fixată de laborator</span>'}
      </div>`;
    const labelInput = $('insp-label');
    if (labelInput && !comp.locked) {
      labelInput.addEventListener('input', () => {
        comp.label = labelInput.value;
        renderAll();
      });
    }
    const toggleBtn = $('insp-toggle');
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        comp.state.value = comp.state.value ? 0 : 1;
        E.evaluate(circuit);
        E.recordSample(circuit);
        updateInspector();
        renderAll();
      };
    }
    const delBtn = $('insp-del-comp');
    if (delBtn) {
      delBtn.onclick = () => {
        pushUndo();
        E.removeComponent(circuit, comp.id);
        selectedCompId = null;
        E.evaluate(circuit);
        updateInspector();
        renderAll();
      };
    }
  }

  // =========================================================================
  // CANVAS POINTER & DRAG-AND-DROP INTERACTIONS
  // =========================================================================
  boardCanvas.addEventListener('dragover', e => e.preventDefault());
  boardCanvas.addEventListener('drop', e => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain') || placingType;
    if (!type || !E.COMPONENT_DEFS[type]) return;
    const pos = canvasCoords(boardCanvas, e);
    const def = E.COMPONENT_DEFS[type];
    pushUndo();
    const comp = E.addComponent(circuit, type, pos.x - def.w / 2, pos.y - def.h / 2);
    E.evaluate(circuit);
    E.recordSample(circuit);
    selectedCompId = comp.id;
    selectedWireId = null;
    placingType = null;
    updateInspector();
    renderAll();
  });

  boardCanvas.addEventListener('pointerdown', e => {
    const pos = canvasCoords(boardCanvas, e);
    pointerPos = pos;

    // Delete tool
    if (tool === 'delete') {
      const comp = findCompAt(pos.x, pos.y);
      if (comp && !comp.locked) {
        pushUndo();
        E.removeComponent(circuit, comp.id);
        if (selectedCompId === comp.id) selectedCompId = null;
        E.evaluate(circuit);
        updateInspector();
        renderAll();
        return;
      }
      const wire = findWireAt(pos.x, pos.y);
      if (wire) {
        pushUndo();
        E.removeWire(circuit, wire.id);
        if (selectedWireId === wire.id) selectedWireId = null;
        E.evaluate(circuit);
        updateInspector();
        renderAll();
        return;
      }
      return;
    }

    // Check pin click first (works in both Select and Wire tools!)
    const preferDir = wiringFrom ? (wiringFrom.dir === 'out' ? 'in' : 'out') : null;
    const pinRadius = e.pointerType === 'touch' ? 20 : 14;
    const pin = findPinAt(pos.x, pos.y, preferDir, pinRadius);
    if (pin) {
      if (!wiringFrom) {
        // Start wire
        const comp = circuit.components.find(c => c.id === pin.compId);
        // On a NODE, prefer starting as OUT unless we're in select mode dragging it
        if (comp.type === 'NODE' && tool === 'select') {
          dragging = { compId: comp.id, offsetX: pos.x - comp.x, offsetY: pos.y - comp.y, startX: comp.x, startY: comp.y, moved: false };
          selectedCompId = comp.id;
          selectedWireId = null;
          updateInspector();
          renderBoard();
          return;
        }
        wiringFrom = comp.type === 'NODE'
          ? { ...pin, pinId: 'OUT', dir: 'out' }
          : pin;
        updateInspector();
        renderBoard();
        return;
      }
      // Complete wire
      if (wiringFrom.compId !== pin.compId) {
        pushUndo();
        const dstComp = circuit.components.find(c => c.id === pin.compId);
        const dstPin = dstComp.type === 'NODE' ? (wiringFrom.dir === 'out' ? 'IN' : 'OUT') : pin.pinId;
        E.addWire(circuit, wiringFrom.compId, wiringFrom.pinId, pin.compId, dstPin);
        E.recordSample(circuit);
      }
      wiringFrom = null;
      updateInspector();
      renderAll();
      return;
    }

    if (wiringFrom) {
      // Clicked empty space while wiring -> cancel
      wiringFrom = null;
      updateInspector();
      renderBoard();
      return;
    }

    // Check component click/drag
    const comp = findCompAt(pos.x, pos.y);
    if (comp) {
      selectedCompId = comp.id;
      selectedWireId = null;
      if (comp.type === 'BUTTON') {
        pressedButtonId = comp.id;
        comp.state.value = 1;
        E.evaluate(circuit);
        E.recordSample(circuit);
      }
      if (tool === 'select') {
        dragging = { compId: comp.id, offsetX: pos.x - comp.x, offsetY: pos.y - comp.y, startX: comp.x, startY: comp.y, moved: false };
      }
      updateInspector();
      renderAll();
      return;
    }

    // Check wire click
    const wire = findWireAt(pos.x, pos.y);
    if (wire) {
      selectedWireId = wire.id;
      selectedCompId = null;
      updateInspector();
      renderBoard();
      return;
    }

    // Empty space
    selectedCompId = null;
    selectedWireId = null;
    updateInspector();
    renderBoard();
  });

  boardCanvas.addEventListener('pointermove', e => {
    const pos = canvasCoords(boardCanvas, e);
    pointerPos = pos;

    if (dragging) {
      const comp = circuit.components.find(c => c.id === dragging.compId);
      if (comp) {
        const nx = Math.max(0, Math.min(BOARD_W - E.COMPONENT_DEFS[comp.type].w, E.snap(pos.x - dragging.offsetX)));
        const ny = Math.max(0, Math.min(BOARD_H - E.COMPONENT_DEFS[comp.type].h, E.snap(pos.y - dragging.offsetY)));
        if (nx !== comp.x || ny !== comp.y) {
          if (!dragging.moved) pushUndo();
          dragging.moved = true;
          comp.x = nx;
          comp.y = ny;
          renderBoard();
        }
      }
      return;
    }

    const preferDir = wiringFrom ? (wiringFrom.dir === 'out' ? 'in' : 'out') : null;
    hoveredPin = findPinAt(pos.x, pos.y, preferDir);
    const hComp = hoveredPin ? null : findCompAt(pos.x, pos.y);
    hoveredCompId = hComp ? hComp.id : null;
    const hWire = (!hoveredPin && !hComp) ? findWireAt(pos.x, pos.y) : null;
    hoveredWireId = hWire ? hWire.id : null;
    boardCanvas.style.cursor = hoveredPin
      ? 'crosshair'
      : tool === 'delete' && (hComp || hWire)
        ? 'not-allowed'
        : hComp
          ? 'grab'
          : hWire
            ? 'pointer'
            : tool === 'wire'
              ? 'crosshair'
              : 'default';
    renderBoard();
  });

  window.addEventListener('pointerup', e => {
    if (pressedButtonId) {
      const btn = circuit.components.find(c => c.id === pressedButtonId);
      if (btn) {
        btn.state.value = 0;
        E.evaluate(circuit);
        E.recordSample(circuit);
      }
      pressedButtonId = null;
      renderAll();
    }

    // Allow drag-to-wire: if user started wiring on pointerdown and released on another pin!
    if (wiringFrom && e.target === boardCanvas) {
      const pos = canvasCoords(boardCanvas, e);
      const preferDir = wiringFrom.dir === 'out' ? 'in' : 'out';
      const targetPin = findPinAt(pos.x, pos.y, preferDir, e.pointerType === 'touch' ? 20 : 14);
      if (targetPin && targetPin.compId !== wiringFrom.compId) {
        pushUndo();
        const dstComp = circuit.components.find(c => c.id === targetPin.compId);
        const dstPin = dstComp.type === 'NODE' ? (wiringFrom.dir === 'out' ? 'IN' : 'OUT') : targetPin.pinId;
        E.addWire(circuit, wiringFrom.compId, wiringFrom.pinId, targetPin.compId, dstPin);
        E.recordSample(circuit);
        wiringFrom = null;
        updateInspector();
        renderAll();
      }
    }

    if (dragging) {
      const comp = circuit.components.find(c => c.id === dragging.compId);
      if (comp && !dragging.moved) {
        if (comp.type === 'INPUT') {
          // Click on switch toggles 0 <-> 1
          comp.state.value = comp.state.value ? 0 : 1;
          E.evaluate(circuit);
          E.recordSample(circuit);
          updateInspector();
          renderAll();
        } else if (comp.type === 'NODE') {
          // Click on NODE starts wiring from it!
          wiringFrom = { compId: comp.id, pinId: 'OUT', x: comp.x + 10, y: comp.y + 10, dir: 'out', name: 'OUT' };
          updateInspector();
          renderBoard();
        }
      }
      dragging = null;
    }
  });

  // Double-click a wire to insert a junction NODE right on it!
  boardCanvas.addEventListener('dblclick', e => {
    const pos = canvasCoords(boardCanvas, e);
    const wire = findWireAt(pos.x, pos.y);
    if (!wire) return;
    pushUndo();
    const node = E.splitWireWithNode(circuit, wire.id, pos.x, pos.y);
    selectedWireId = null;
    selectedCompId = node?.id || null;
    E.evaluate(circuit);
    updateInspector();
    renderAll();
  });

  // Oscilloscope hover crosshair
  scopeCanvas.addEventListener('pointermove', e => {
    const rect = scopeCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (920 / rect.width);
    const labelW = 132;
    const plotW = 920 - labelW - 14;
    const visibleCount = Math.max(20, Math.round(48 / scopeZoom));
    const slice = circuit.history.slice(-visibleCount);
    if (x < labelW || !slice.length) {
      scopeHoverIndex = -1;
    } else {
      const stepX = plotW / Math.max(visibleCount - 1, 1);
      scopeHoverIndex = Math.max(0, Math.min(slice.length - 1, Math.round((x - labelW) / stepX)));
    }
    renderScope();
  });
  scopeCanvas.addEventListener('pointerleave', () => {
    scopeHoverIndex = -1;
    renderScope();
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (activeTab !== 'workbench') return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if (e.key === 'Escape') {
      wiringFrom = null;
      setPartsMenuOpen(false);
      setOptionsMenuOpen(false);
      setTool('select');
      updateInspector();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedCompId) {
        const comp = circuit.components.find(c => c.id === selectedCompId);
        if (comp && !comp.locked) {
          e.preventDefault();
          pushUndo();
          E.removeComponent(circuit, comp.id);
          selectedCompId = null;
          E.evaluate(circuit);
          updateInspector();
          renderAll();
        }
      } else if (selectedWireId) {
        e.preventDefault();
        pushUndo();
        E.removeWire(circuit, selectedWireId);
        selectedWireId = null;
        E.evaluate(circuit);
        updateInspector();
        renderAll();
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      performUndo();
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (running) stopSimulation();
      else startSimulation();
    }
  });

  // =========================================================================
  // PRESETS & GRADED LAB LOADER
  // =========================================================================
  function loadPreset(presetId) {
    const preset = C.PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    stopSimulation();
    activePresetId = preset.id;
    activeLab = null;
    labAttempted = false;
    undoStack.length = 0;
    $('btn-undo').disabled = true;
    circuit = E.loadCircuit(preset.circuit);
    selectedCompId = null;
    selectedWireId = null;
    wiringFrom = null;
    $('preset-select').value = preset.id;
    updateLabBanner(preset.title, preset.summary, false);
    showStatus('');
    updateInspector();
    renderAll();
  }

  function startLab(labId) {
    const lab = C.LABS.find(l => l.id === labId);
    if (!lab) return;
    stopSimulation();
    activeLab = lab;
    labAttempted = false;
    undoStack.length = 0;
    $('btn-undo').disabled = true;
    circuit = E.loadCircuit(lab.starter);
    selectedCompId = null;
    selectedWireId = null;
    wiringFrom = null;
    switchTab('workbench');
    updateLabBanner(lab.title, lab.prompt, true);
    showStatus('');
    updateInspector();
    renderAll();
  }

  function updateLabBanner(title, description, isLab) {
    $('workbench-banner-title').textContent = title;
    $('workbench-banner-desc').textContent = description;
    $('workbench-lab-actions').hidden = !isLab;
    $('aoc-lab-hint').hidden = true;
    $('btn-lab-solution').hidden = !isLab || !labAttempted;
    if (isLab && activeLab) {
      $('aoc-lab-hint').textContent = activeLab.hint;
    }
  }

  function populatePresets() {
    const sel = $('preset-select');
    sel.replaceChildren();
    for (const p of C.PRESETS) {
      sel.append(new Option(p.title, p.id));
    }
    sel.value = activePresetId;
    sel.onchange = () => {
      loadPreset(sel.value);
      if (isMobileViewport()) setOptionsMenuOpen(false);
    };
  }

  // =========================================================================
  // TAB 2: GUIDED LABS LIST
  // =========================================================================
  function renderLabsGrid() {
    const host = $('aoc-labs-grid');
    host.replaceChildren();
    for (const lab of C.LABS) {
      const done = progress.labs.includes(lab.id);
      const card = document.createElement('article');
      card.className = 'aoc-lab-card' + (done ? ' is-done' : '');
      card.innerHTML = `
        <div class="aoc-lab-meta">
          <span class="aoc-pill">${lab.category}</span>
          <span class="aoc-pill muted">${lab.difficulty}</span>
          ${done ? '<span class="aoc-pill done">Rezolvat ✓</span>' : ''}
        </div>
        <h3>${lab.title}</h3>
        <p>${lab.prompt}</p>
        <button type="button" class="primary">Deschide pe bancul de lucru →</button>`;
      card.querySelector('button').onclick = () => startLab(lab.id);
      host.append(card);
    }
  }

  // =========================================================================
  // TAB 3: EXAM QUIZ (EXERSARE & SIMULARE EXAMEN)
  // =========================================================================
  let quizMode = 'practice'; // 'practice' | 'exam'
  let examSet = [];
  let examAnswers = new Map();
  let examSubmitted = false;

  function renderQuiz() {
    const host = $('aoc-quiz-stage');
    host.replaceChildren();

    const controls = document.createElement('div');
    controls.className = 'aoc-quiz-toolbar';
    controls.innerHTML = `
      <div class="aoc-quiz-modes" role="group" aria-label="Mod test">
        <button type="button" id="qmode-practice" aria-pressed="${quizMode === 'practice'}">Exersare (${C.EXAM_QUESTIONS.length} întrebări)</button>
        <button type="button" id="qmode-exam" aria-pressed="${quizMode === 'exam'}">Simulare examen (12 întrebări)</button>
      </div>
      ${quizMode === 'exam' ? '<button type="button" id="btn-new-exam" class="secondary">Generează alt test</button>' : ''}`;
    host.append(controls);

    controls.querySelector('#qmode-practice').onclick = () => { quizMode = 'practice'; renderQuiz(); };
    controls.querySelector('#qmode-exam').onclick = () => { startNewExam(); };
    const newBtn = controls.querySelector('#btn-new-exam');
    if (newBtn) newBtn.onclick = () => startNewExam();

    const questions = quizMode === 'exam' ? examSet : C.EXAM_QUESTIONS;

    if (quizMode === 'exam' && examSubmitted) {
      let score = 0;
      for (const q of questions) {
        if (examAnswers.get(q.id) === q.correct) score++;
      }
      const pct = Math.round((score / questions.length) * 100);
      const summary = document.createElement('div');
      summary.className = 'aoc-exam-score ' + (pct >= 70 ? 'success' : 'warn');
      summary.innerHTML = `<strong>Rezultat simulare: ${score} / ${questions.length} (${pct}%)</strong><span>Revizuiește explicațiile de mai jos sau generează un test nou.</span>`;
      host.append(summary);
    }

    const list = document.createElement('div');
    list.className = 'aoc-quiz-list';

    questions.forEach((q, idx) => {
      const card = document.createElement('article');
      card.className = 'aoc-question-card';
      const solved = progress.quiz.includes(q.id);
      const chosen = examAnswers.get(q.id);

      const header = document.createElement('div');
      header.className = 'aoc-question-head';
      header.innerHTML = `<span class="aoc-pill">${q.topic}</span>${quizMode === 'practice' && solved ? '<span class="aoc-pill done">Corect ✓</span>' : ''}`;
      card.append(header);

      const title = document.createElement('h3');
      title.textContent = `${idx + 1}. ${q.question}`;
      card.append(title);

      const opts = document.createElement('div');
      opts.className = 'aoc-options';
      q.options.forEach((opt, optIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'aoc-option';
        btn.textContent = `${String.fromCharCode(65 + optIdx)}. ${opt}`;

        const showResult = quizMode === 'practice' ? chosen !== undefined : examSubmitted;
        if (chosen === optIdx) btn.classList.add('selected');
        if (showResult) {
          if (optIdx === q.correct) btn.classList.add('correct');
          else if (chosen === optIdx && optIdx !== q.correct) btn.classList.add('wrong');
        }

        btn.onclick = () => {
          if (quizMode === 'exam' && examSubmitted) return;
          examAnswers.set(q.id, optIdx);
          if (quizMode === 'practice' && optIdx === q.correct && !progress.quiz.includes(q.id)) {
            progress.quiz.push(q.id);
            saveProgress();
          }
          renderQuiz();
        };
        opts.append(btn);
      });
      card.append(opts);

      const showExplanation = (quizMode === 'practice' && chosen !== undefined) || (quizMode === 'exam' && examSubmitted);
      if (showExplanation) {
        const exp = document.createElement('p');
        exp.className = 'aoc-explanation ' + (chosen === q.correct ? 'success' : 'error');
        exp.textContent = (chosen === q.correct ? 'Corect! ' : 'Explicație: ') + q.explanation;
        card.append(exp);
      }

      list.append(card);
    });
    host.append(list);

    if (quizMode === 'exam' && !examSubmitted) {
      const submitWrap = document.createElement('div');
      submitWrap.className = 'aoc-exam-submit';
      const submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.className = 'primary';
      submitBtn.textContent = `Finalizează simularea (${examAnswers.size}/${questions.length} răspunse)`;
      submitBtn.onclick = () => {
        examSubmitted = true;
        for (const q of questions) {
          if (examAnswers.get(q.id) === q.correct && !progress.quiz.includes(q.id)) {
            progress.quiz.push(q.id);
          }
        }
        saveProgress();
        renderQuiz();
        host.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      submitWrap.append(submitBtn);
      host.append(submitWrap);
    }
  }

  function startNewExam() {
    quizMode = 'exam';
    examAnswers = new Map();
    examSubmitted = false;
    const shuffled = [...C.EXAM_QUESTIONS].sort(() => Math.random() - 0.5);
    examSet = shuffled.slice(0, 12);
    renderQuiz();
  }

  // =========================================================================
  // NAVIGATION & TOOLBAR BINDINGS
  // =========================================================================
  function switchTab(next) {
    activeTab = next;
    for (const name of ['workbench', 'labs', 'exam']) {
      const btn = $('tab-' + name);
      const panel = $('panel-' + name);
      if (btn) btn.setAttribute('aria-pressed', String(name === next));
      if (panel) panel.hidden = name !== next;
    }
    if (next !== 'workbench') stopSimulation();
    if (next === 'labs') renderLabsGrid();
    if (next === 'exam') renderQuiz();
    if (next === 'workbench') renderAll();
  }

  for (const name of ['workbench', 'labs', 'exam']) {
    $('tab-' + name).onclick = () => switchTab(name);
  }

  $('btn-run').onclick = () => (running ? stopSimulation() : startSimulation());
  $('btn-step').onclick = () => {
    stopSimulation();
    E.stepFullClock(circuit);
    renderAll();
  };
  $('btn-reset').onclick = () => {
    stopSimulation();
    E.resetCircuitState(circuit);
    renderAll();
  };
  $('btn-clear-scope').onclick = () => {
    circuit.history = [];
    E.recordSample(circuit);
    renderScope();
  };
  $('btn-zoom-scope').onclick = () => {
    scopeZoom = scopeZoom === 1 ? 2 : 1;
    $('btn-zoom-scope').textContent = scopeZoom === 1 ? 'Zoom 2×' : 'Zoom 1×';
    renderScope();
  };
  $('speed-slider').addEventListener('input', e => {
    freqHz = Number(e.target.value);
    $('speed-label').textContent = `${freqHz.toFixed(1)} Hz`;
    restartTimerIfRunning();
  });

  $('tool-select').onclick = () => setTool('select');
  $('tool-wire').onclick = () => setTool('wire');
  $('tool-delete').onclick = () => setTool('delete');
  $('parts-menu-toggle').onclick = () => setPartsMenuOpen($('parts-menu-toggle').getAttribute('aria-expanded') !== 'true');
  $('btn-close-parts').onclick = () => setPartsMenuOpen(false);
  $('options-menu-toggle').onclick = () => setOptionsMenuOpen($('options-menu-toggle').getAttribute('aria-expanded') !== 'true');
  $('btn-zoom-board').onclick = () => {
    boardZoomed = !boardZoomed;
    $('aoc-canvas-frame').classList.toggle('is-zoomed', boardZoomed);
    $('btn-zoom-board').setAttribute('aria-pressed', String(boardZoomed));
    $('btn-zoom-board').textContent = boardZoomed ? '🔍 Potrivește placa' : '🔍 Mărește placa';
    if (isMobileViewport()) setOptionsMenuOpen(false);
  };
  $('btn-undo').onclick = performUndo;
  $('btn-clear-board').onclick = () => {
    stopSimulation();
    pushUndo();
    if (activeLab) {
      circuit = E.loadCircuit(activeLab.starter);
    } else {
      circuit = E.createCircuit();
      E.recordSample(circuit);
    }
    selectedCompId = null;
    selectedWireId = null;
    wiringFrom = null;
    showStatus('');
    updateInspector();
    renderAll();
  };

  $('btn-verify-lab').onclick = () => {
    if (!activeLab) return;
    stopSimulation();
    labAttempted = true;
    $('btn-lab-solution').hidden = false;
    const res = activeLab.verify(circuit, E);
    showStatus(res.message, res.passed ? 'success' : 'error');
    if (res.passed && !progress.labs.includes(activeLab.id)) {
      progress.labs.push(activeLab.id);
      saveProgress();
    }
  };
  $('btn-lab-hint').onclick = () => {
    const h = $('aoc-lab-hint');
    h.hidden = !h.hidden;
  };
  $('btn-lab-solution').onclick = () => {
    if (!activeLab) return;
    stopSimulation();
    pushUndo();
    circuit = E.loadCircuit(activeLab.solution);
    selectedCompId = null;
    selectedWireId = null;
    showStatus('Soluția de referință a fost încărcată pe placă. Apasă „Rulează” pentru a vedea rezultatul în osciloscop!', 'success');
    updateInspector();
    renderAll();
  };

  // Record visit in StudyOverview
  if (window.StudyOverview && typeof window.StudyOverview.record === 'function') {
    try { window.StudyOverview.record('Laborator Digital AOC', '/aoc.html', null); } catch {}
  }

  // Boot
  buildPalette();
  populatePresets();
  updateProgressBadge();
  updateLabBanner(C.PRESETS[0].title, C.PRESETS[0].summary, false);
  updateInspector();
  renderAll();
})();
