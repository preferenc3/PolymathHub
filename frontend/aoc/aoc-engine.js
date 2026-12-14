(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AocEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GRID = 20;

  const PROBE_COLORS = [
    '#22c55e', // green
    '#38bdf8', // sky
    '#f59e0b', // amber
    '#e879f9', // fuchsia
    '#fb7185', // rose
    '#a3e635', // lime
    '#2dd4bf', // teal
    '#818cf8', // indigo
  ];

  const COMPONENT_DEFS = {
    // --- Intrări & Ceas ---
    INPUT: {
      type: 'INPUT',
      name: 'Comutator 0/1',
      short: 'IN',
      category: 'Intrări & Ceas',
      w: 60,
      h: 40,
      pins: [{ id: 'OUT', name: 'OUT', dir: 'out', dx: 60, dy: 20 }],
      defaultState: () => ({ value: 0 }),
    },
    BUTTON: {
      type: 'BUTTON',
      name: 'Buton impuls',
      short: 'BTN',
      category: 'Intrări & Ceas',
      w: 60,
      h: 40,
      pins: [{ id: 'OUT', name: 'OUT', dir: 'out', dx: 60, dy: 20 }],
      defaultState: () => ({ value: 0 }),
    },
    CLOCK: {
      type: 'CLOCK',
      name: 'Generator ceas (CLK)',
      short: 'CLK',
      category: 'Intrări & Ceas',
      w: 60,
      h: 40,
      pins: [{ id: 'CLK', name: 'CLK', dir: 'out', dx: 60, dy: 20 }],
      defaultState: () => ({ value: 0 }),
    },
    VCC: {
      type: 'VCC',
      name: 'Constantă 1 (VCC)',
      short: '1',
      category: 'Intrări & Ceas',
      w: 40,
      h: 40,
      pins: [{ id: 'OUT', name: '1', dir: 'out', dx: 40, dy: 20 }],
      defaultState: () => ({ value: 1 }),
    },
    GND: {
      type: 'GND',
      name: 'Constantă 0 (GND)',
      short: '0',
      category: 'Intrări & Ceas',
      w: 40,
      h: 40,
      pins: [{ id: 'OUT', name: '0', dir: 'out', dx: 40, dy: 20 }],
      defaultState: () => ({ value: 0 }),
    },

    // --- Porți logice ---
    NOT: {
      type: 'NOT',
      name: 'Poartă NOT',
      short: 'NOT',
      category: 'Porți logice',
      w: 60,
      h: 40,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 60, dy: 20 },
      ],
      defaultState: () => ({}),
    },
    AND: {
      type: 'AND',
      name: 'Poartă AND',
      short: 'AND',
      category: 'Porți logice',
      w: 80,
      h: 60,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 80, dy: 30 },
      ],
      defaultState: () => ({}),
    },
    OR: {
      type: 'OR',
      name: 'Poartă OR',
      short: 'OR',
      category: 'Porți logice',
      w: 80,
      h: 60,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 80, dy: 30 },
      ],
      defaultState: () => ({}),
    },
    NAND: {
      type: 'NAND',
      name: 'Poartă NAND',
      short: 'NAND',
      category: 'Porți logice',
      w: 80,
      h: 60,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 80, dy: 30 },
      ],
      defaultState: () => ({}),
    },
    NOR: {
      type: 'NOR',
      name: 'Poartă NOR',
      short: 'NOR',
      category: 'Porți logice',
      w: 80,
      h: 60,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 80, dy: 30 },
      ],
      defaultState: () => ({}),
    },
    XOR: {
      type: 'XOR',
      name: 'Poartă XOR',
      short: 'XOR',
      category: 'Porți logice',
      w: 80,
      h: 60,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 80, dy: 30 },
      ],
      defaultState: () => ({}),
    },
    XNOR: {
      type: 'XNOR',
      name: 'Poartă XNOR',
      short: 'XNOR',
      category: 'Porți logice',
      w: 80,
      h: 60,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 80, dy: 30 },
      ],
      defaultState: () => ({}),
    },

    // --- Bistabili (Flip-Flops) ---
    FF_SR: {
      type: 'FF_SR',
      name: 'Bistabil SR',
      short: 'SR',
      category: 'Bistabili',
      w: 100,
      h: 80,
      pins: [
        { id: 'S', name: 'S', dir: 'in', dx: 0, dy: 20 },
        { id: 'CLK', name: 'CLK', dir: 'in', dx: 0, dy: 40, clock: true },
        { id: 'R', name: 'R', dir: 'in', dx: 0, dy: 60 },
        { id: 'Q', name: 'Q', dir: 'out', dx: 100, dy: 20 },
        { id: 'QN', name: 'Q̄', dir: 'out', dx: 100, dy: 60 },
      ],
      defaultState: () => ({ q: 0, prevClk: 0, invalid: false }),
    },
    FF_D: {
      type: 'FF_D',
      name: 'Bistabil D',
      short: 'D-FF',
      category: 'Bistabili',
      w: 100,
      h: 100,
      pins: [
        { id: 'D', name: 'D', dir: 'in', dx: 0, dy: 20 },
        { id: 'CLK', name: 'CLK', dir: 'in', dx: 0, dy: 40, clock: true },
        { id: 'PRE', name: 'PRE', dir: 'in', dx: 0, dy: 60 },
        { id: 'CLR', name: 'CLR', dir: 'in', dx: 0, dy: 80 },
        { id: 'Q', name: 'Q', dir: 'out', dx: 100, dy: 20 },
        { id: 'QN', name: 'Q̄', dir: 'out', dx: 100, dy: 80 },
      ],
      defaultState: () => ({ q: 0, prevClk: 0 }),
    },
    FF_JK: {
      type: 'FF_JK',
      name: 'Bistabil JK',
      short: 'JK-FF',
      category: 'Bistabili',
      w: 100,
      h: 100,
      pins: [
        { id: 'J', name: 'J', dir: 'in', dx: 0, dy: 20 },
        { id: 'CLK', name: 'CLK', dir: 'in', dx: 0, dy: 40, clock: true },
        { id: 'K', name: 'K', dir: 'in', dx: 0, dy: 60 },
        { id: 'CLR', name: 'CLR', dir: 'in', dx: 0, dy: 80 },
        { id: 'Q', name: 'Q', dir: 'out', dx: 100, dy: 20 },
        { id: 'QN', name: 'Q̄', dir: 'out', dx: 100, dy: 80 },
      ],
      defaultState: () => ({ q: 0, prevClk: 0 }),
    },
    FF_T: {
      type: 'FF_T',
      name: 'Bistabil T',
      short: 'T-FF',
      category: 'Bistabili',
      w: 100,
      h: 80,
      pins: [
        { id: 'T', name: 'T', dir: 'in', dx: 0, dy: 20 },
        { id: 'CLK', name: 'CLK', dir: 'in', dx: 0, dy: 40, clock: true },
        { id: 'CLR', name: 'CLR', dir: 'in', dx: 0, dy: 60 },
        { id: 'Q', name: 'Q', dir: 'out', dx: 100, dy: 20 },
        { id: 'QN', name: 'Q̄', dir: 'out', dx: 100, dy: 60 },
      ],
      defaultState: () => ({ q: 0, prevClk: 0 }),
    },

    // --- Contoare & MSI ---
    CNT4: {
      type: 'CNT4',
      name: 'Contor 4-biți',
      short: 'CNT4',
      category: 'Contoare & MSI',
      w: 120,
      h: 120,
      pins: [
        { id: 'CLK', name: 'CLK', dir: 'in', dx: 0, dy: 20, clock: true },
        { id: 'EN', name: 'EN', dir: 'in', dx: 0, dy: 40, defaultVal: 1 },
        { id: 'UP', name: 'UP', dir: 'in', dx: 0, dy: 60, defaultVal: 1 },
        { id: 'RST', name: 'RST', dir: 'in', dx: 0, dy: 80, defaultVal: 0 },
        { id: 'Q0', name: 'Q0', dir: 'out', dx: 120, dy: 20 },
        { id: 'Q1', name: 'Q1', dir: 'out', dx: 120, dy: 40 },
        { id: 'Q2', name: 'Q2', dir: 'out', dx: 120, dy: 60 },
        { id: 'Q3', name: 'Q3', dir: 'out', dx: 120, dy: 80 },
        { id: 'RCO', name: 'RCO', dir: 'out', dx: 120, dy: 100 },
      ],
      defaultState: () => ({ count: 0, prevClk: 0 }),
    },
    FULL_ADDER: {
      type: 'FULL_ADDER',
      name: 'Sumator complet',
      short: 'FA',
      category: 'Contoare & MSI',
      w: 100,
      h: 80,
      pins: [
        { id: 'A', name: 'A', dir: 'in', dx: 0, dy: 20 },
        { id: 'B', name: 'B', dir: 'in', dx: 0, dy: 40 },
        { id: 'Cin', name: 'Cin', dir: 'in', dx: 0, dy: 60 },
        { id: 'S', name: 'S', dir: 'out', dx: 100, dy: 20 },
        { id: 'Cout', name: 'Cout', dir: 'out', dx: 100, dy: 60 },
      ],
      defaultState: () => ({}),
    },
    MUX4: {
      type: 'MUX4',
      name: 'Multiplexor 4:1',
      short: 'MUX4',
      category: 'Contoare & MSI',
      w: 100,
      h: 140,
      pins: [
        { id: 'D0', name: 'D0', dir: 'in', dx: 0, dy: 20 },
        { id: 'D1', name: 'D1', dir: 'in', dx: 0, dy: 40 },
        { id: 'D2', name: 'D2', dir: 'in', dx: 0, dy: 60 },
        { id: 'D3', name: 'D3', dir: 'in', dx: 0, dy: 80 },
        { id: 'S0', name: 'S0', dir: 'in', dx: 0, dy: 100 },
        { id: 'S1', name: 'S1', dir: 'in', dx: 0, dy: 120 },
        { id: 'Y', name: 'Y', dir: 'out', dx: 100, dy: 60 },
      ],
      defaultState: () => ({}),
    },
    DEC24: {
      type: 'DEC24',
      name: 'Decodificator 2→4',
      short: 'DEC',
      category: 'Contoare & MSI',
      w: 100,
      h: 100,
      pins: [
        { id: 'A0', name: 'A0', dir: 'in', dx: 0, dy: 20 },
        { id: 'A1', name: 'A1', dir: 'in', dx: 0, dy: 40 },
        { id: 'EN', name: 'EN', dir: 'in', dx: 0, dy: 60, defaultVal: 1 },
        { id: 'Y0', name: 'Y0', dir: 'out', dx: 100, dy: 20 },
        { id: 'Y1', name: 'Y1', dir: 'out', dx: 100, dy: 40 },
        { id: 'Y2', name: 'Y2', dir: 'out', dx: 100, dy: 60 },
        { id: 'Y3', name: 'Y3', dir: 'out', dx: 100, dy: 80 },
      ],
      defaultState: () => ({}),
    },

    // --- Puncte, Ieșiri & Osciloscop ---
    NODE: {
      type: 'NODE',
      name: 'Punct ramificație',
      short: '•',
      category: 'Conexiuni & Ieșiri',
      w: 20,
      h: 20,
      pins: [
        { id: 'IN', name: 'IN', dir: 'in', dx: 10, dy: 10 },
        { id: 'OUT', name: 'OUT', dir: 'out', dx: 10, dy: 10 },
      ],
      defaultState: () => ({}),
    },
    LED: {
      type: 'LED',
      name: 'LED indicator',
      short: 'LED',
      category: 'Conexiuni & Ieșiri',
      w: 60,
      h: 40,
      pins: [{ id: 'IN', name: 'IN', dir: 'in', dx: 0, dy: 20 }],
      defaultState: () => ({ value: 0 }),
    },
    SEG7: {
      type: 'SEG7',
      name: 'Afișaj 7-segmente',
      short: '7-SEG',
      category: 'Conexiuni & Ieșiri',
      w: 80,
      h: 100,
      pins: [
        { id: 'B0', name: 'B0', dir: 'in', dx: 0, dy: 20 },
        { id: 'B1', name: 'B1', dir: 'in', dx: 0, dy: 40 },
        { id: 'B2', name: 'B2', dir: 'in', dx: 0, dy: 60 },
        { id: 'B3', name: 'B3', dir: 'in', dx: 0, dy: 80 },
      ],
      defaultState: () => ({ digit: 0 }),
    },
    PROBE: {
      type: 'PROBE',
      name: 'Sondă osciloscop',
      short: 'OSC',
      category: 'Conexiuni & Ieșiri',
      w: 80,
      h: 40,
      pins: [{ id: 'IN', name: 'IN', dir: 'in', dx: 0, dy: 20 }],
      defaultState: () => ({ value: 0 }),
    },
  };

  function snap(v) {
    return Math.round(v / GRID) * GRID;
  }

  function createCircuit() {
    return {
      components: [],
      wires: [],
      nextId: 1,
      tick: 0,
      outputs: new Map(), // "compId:pinId" -> 0 | 1
      inputs: new Map(),  // "compId:pinId" -> 0 | 1
      history: [],        // array of { tick, values: { [channelId]: 0 | 1 } }
    };
  }

  function cloneCircuit(circuit) {
    const copy = createCircuit();
    copy.nextId = circuit.nextId;
    copy.tick = circuit.tick;
    copy.components = circuit.components.map(c => ({
      id: c.id,
      type: c.type,
      x: c.x,
      y: c.y,
      label: c.label,
      color: c.color,
      locked: Boolean(c.locked),
      state: { ...c.state },
    }));
    copy.wires = circuit.wires.map(w => ({ ...w }));
    evaluate(copy);
    return copy;
  }

  function addComponent(circuit, type, x, y, opts = {}) {
    const def = COMPONENT_DEFS[type];
    if (!def) throw new Error('Unknown component type: ' + type);
    const id = opts.id || `${type.toLowerCase()}_${circuit.nextId++}`;
    const sameCount = circuit.components.filter(c => c.type === type).length;
    let defaultLabel = opts.label;
    if (defaultLabel === undefined) {
      if (type === 'INPUT') defaultLabel = String.fromCharCode(65 + (sameCount % 26));
      else if (type === 'CLOCK') defaultLabel = sameCount === 0 ? 'CLK' : `CLK${sameCount}`;
      else if (type === 'PROBE') defaultLabel = `CH${sameCount}`;
      else if (type === 'LED') defaultLabel = `L${sameCount}`;
      else if (type === 'NODE') defaultLabel = '';
      else defaultLabel = '';
    }
    const color = opts.color || (type === 'PROBE' || type === 'CLOCK'
      ? PROBE_COLORS[(circuit.components.filter(c => c.type === 'PROBE' || c.type === 'CLOCK').length) % PROBE_COLORS.length]
      : undefined);

    const comp = {
      id,
      type,
      x: snap(x),
      y: snap(y),
      label: defaultLabel,
      color,
      locked: Boolean(opts.locked),
      state: { ...def.defaultState(), ...(opts.state || {}) },
    };
    circuit.components.push(comp);
    return comp;
  }

  function removeComponent(circuit, compId) {
    const idx = circuit.components.findIndex(c => c.id === compId);
    if (idx === -1) return false;
    if (circuit.components[idx].locked) return false;
    circuit.components.splice(idx, 1);
    circuit.wires = circuit.wires.filter(w => w.fromId !== compId && w.toId !== compId);
    settleAfterEdit(circuit);
    return true;
  }

  function getPinDef(comp, pinId) {
    const def = COMPONENT_DEFS[comp.type];
    return def ? def.pins.find(p => p.id === pinId) : null;
  }

  function getPinPos(comp, pinId) {
    const pin = getPinDef(comp, pinId);
    if (!pin) return null;
    return { x: comp.x + pin.dx, y: comp.y + pin.dy };
  }

  function addWire(circuit, fromId, fromPin, toId, toPin) {
    if (fromId === toId && fromPin === toPin) return null;
    const fromComp = circuit.components.find(c => c.id === fromId);
    const toComp = circuit.components.find(c => c.id === toId);
    if (!fromComp || !toComp) return null;
    const p1 = getPinDef(fromComp, fromPin);
    const p2 = getPinDef(toComp, toPin);
    if (!p1 || !p2) return null;

    // Normalize direction so from = out, to = in
    let srcId = fromId, srcPin = fromPin, dstId = toId, dstPin = toPin;
    if (p1.dir === 'in' && p2.dir === 'out') {
      srcId = toId; srcPin = toPin; dstId = fromId; dstPin = fromPin;
    } else if (!(p1.dir === 'out' && p2.dir === 'in')) {
      return null;
    }

    // Prevent self-loop on NODE
    if (srcId === dstId && fromComp.type === 'NODE') return null;

    // Remove existing wire driving the same destination input pin (single driver per input)
    circuit.wires = circuit.wires.filter(w => !(w.toId === dstId && w.toPin === dstPin));

    const wire = {
      id: `w_${circuit.nextId++}`,
      fromId: srcId,
      fromPin: srcPin,
      toId: dstId,
      toPin: dstPin,
    };
    circuit.wires.push(wire);
    settleAfterEdit(circuit);
    return wire;
  }

  function removeWire(circuit, wireId) {
    const before = circuit.wires.length;
    circuit.wires = circuit.wires.filter(w => w.id !== wireId);
    const removed = circuit.wires.length !== before;
    if (removed) settleAfterEdit(circuit);
    return removed;
  }

  function splitWireWithNode(circuit, wireId, x, y) {
    const wire = circuit.wires.find(w => w.id === wireId);
    if (!wire) return null;
    const { fromId, fromPin, toId, toPin } = wire;
    circuit.wires = circuit.wires.filter(w => w.id !== wireId);
    const node = addComponent(circuit, 'NODE', x - 10, y - 10);
    addWire(circuit, fromId, fromPin, node.id, 'IN');
    addWire(circuit, node.id, 'OUT', toId, toPin);
    settleAfterEdit(circuit);
    return node;
  }

  function pinKey(compId, pinId) {
    return compId + ':' + pinId;
  }

  function readInput(circuit, comp, pinId) {
    const key = pinKey(comp.id, pinId);
    if (circuit.inputs.has(key)) return circuit.inputs.get(key);
    const pdef = getPinDef(comp, pinId);
    return pdef && pdef.defaultVal !== undefined ? pdef.defaultVal : 0;
  }

  function setOutput(circuit, compId, pinId, val) {
    const bit = val ? 1 : 0;
    const key = pinKey(compId, pinId);
    const prev = circuit.outputs.get(key);
    circuit.outputs.set(key, bit);
    return prev !== bit;
  }

  function propagateCombinational(circuit) {
    const wireByDest = new Map();
    for (const w of circuit.wires) {
      wireByDest.set(pinKey(w.toId, w.toPin), w);
    }

    const refreshInputs = () => {
      circuit.inputs.clear();
      for (const [destKey, w] of wireByDest.entries()) {
        const val = circuit.outputs.get(pinKey(w.fromId, w.fromPin)) || 0;
        circuit.inputs.set(destKey, val);
      }
    };

    for (let asyncPass = 0; asyncPass < 6; asyncPass++) {
      // Phase A: Pure combinational settling with sequential q/count held fixed
      for (let iter = 0; iter < 24; iter++) {
        refreshInputs();

        let changed = false;
        for (const comp of circuit.components) {
          const s = comp.state;
          switch (comp.type) {
            case 'INPUT':
            case 'BUTTON':
              changed = setOutput(circuit, comp.id, 'OUT', s.value ? 1 : 0) || changed;
              break;
            case 'CLOCK':
              changed = setOutput(circuit, comp.id, 'CLK', s.value ? 1 : 0) || changed;
              break;
            case 'VCC':
              changed = setOutput(circuit, comp.id, 'OUT', 1) || changed;
              break;
            case 'GND':
              changed = setOutput(circuit, comp.id, 'OUT', 0) || changed;
              break;
            case 'NODE':
              changed = setOutput(circuit, comp.id, 'OUT', readInput(circuit, comp, 'IN')) || changed;
              break;
            case 'NOT':
              changed = setOutput(circuit, comp.id, 'Y', readInput(circuit, comp, 'A') ? 0 : 1) || changed;
              break;
            case 'AND':
              changed = setOutput(circuit, comp.id, 'Y', readInput(circuit, comp, 'A') & readInput(circuit, comp, 'B')) || changed;
              break;
            case 'OR':
              changed = setOutput(circuit, comp.id, 'Y', readInput(circuit, comp, 'A') | readInput(circuit, comp, 'B')) || changed;
              break;
            case 'NAND':
              changed = setOutput(circuit, comp.id, 'Y', (readInput(circuit, comp, 'A') & readInput(circuit, comp, 'B')) ? 0 : 1) || changed;
              break;
            case 'NOR':
              changed = setOutput(circuit, comp.id, 'Y', (readInput(circuit, comp, 'A') | readInput(circuit, comp, 'B')) ? 0 : 1) || changed;
              break;
            case 'XOR':
              changed = setOutput(circuit, comp.id, 'Y', readInput(circuit, comp, 'A') ^ readInput(circuit, comp, 'B')) || changed;
              break;
            case 'XNOR':
              changed = setOutput(circuit, comp.id, 'Y', (readInput(circuit, comp, 'A') ^ readInput(circuit, comp, 'B')) ? 0 : 1) || changed;
              break;
            case 'FULL_ADDER': {
              const a = readInput(circuit, comp, 'A');
              const b = readInput(circuit, comp, 'B');
              const cin = readInput(circuit, comp, 'Cin');
              const sum = a + b + cin;
              changed = setOutput(circuit, comp.id, 'S', sum & 1) || changed;
              changed = setOutput(circuit, comp.id, 'Cout', sum >= 2 ? 1 : 0) || changed;
              break;
            }
            case 'MUX4': {
              const sel = readInput(circuit, comp, 'S0') | (readInput(circuit, comp, 'S1') << 1);
              const val = readInput(circuit, comp, 'D' + sel);
              changed = setOutput(circuit, comp.id, 'Y', val) || changed;
              break;
            }
            case 'DEC24': {
              const en = readInput(circuit, comp, 'EN');
              const idx = readInput(circuit, comp, 'A0') | (readInput(circuit, comp, 'A1') << 1);
              for (let i = 0; i < 4; i++) {
                changed = setOutput(circuit, comp.id, 'Y' + i, en && idx === i ? 1 : 0) || changed;
              }
              break;
            }
            case 'FF_SR':
              changed = setOutput(circuit, comp.id, 'Q', s.invalid ? 0 : s.q) || changed;
              changed = setOutput(circuit, comp.id, 'QN', s.invalid ? 0 : (s.q ? 0 : 1)) || changed;
              break;
            case 'FF_D':
            case 'FF_JK':
            case 'FF_T':
              changed = setOutput(circuit, comp.id, 'Q', s.q) || changed;
              changed = setOutput(circuit, comp.id, 'QN', s.q ? 0 : 1) || changed;
              break;
            case 'CNT4': {
              const up = readInput(circuit, comp, 'UP');
              const c = s.count & 15;
              changed = setOutput(circuit, comp.id, 'Q0', (c >> 0) & 1) || changed;
              changed = setOutput(circuit, comp.id, 'Q1', (c >> 1) & 1) || changed;
              changed = setOutput(circuit, comp.id, 'Q2', (c >> 2) & 1) || changed;
              changed = setOutput(circuit, comp.id, 'Q3', (c >> 3) & 1) || changed;
              changed = setOutput(circuit, comp.id, 'RCO', (up ? c === 15 : c === 0) ? 1 : 0) || changed;
              break;
            }
            default:
              break;
          }
        }
        if (!changed) break;
      }

      // Phase B: Simultaneous asynchronous CLR / PRE / RST across all sequential elements
      refreshInputs();
      let asyncChanged = false;
      for (const comp of circuit.components) {
        const s = comp.state;
        if (comp.type === 'FF_D') {
          const clr = readInput(circuit, comp, 'CLR');
          const pre = readInput(circuit, comp, 'PRE');
          if (clr) {
            if (s.q !== 0) { s.q = 0; asyncChanged = true; }
          } else if (pre) {
            if (s.q !== 1) { s.q = 1; asyncChanged = true; }
          }
        } else if (comp.type === 'FF_JK' || comp.type === 'FF_T') {
          if (readInput(circuit, comp, 'CLR') && s.q !== 0) {
            s.q = 0;
            asyncChanged = true;
          }
        } else if (comp.type === 'CNT4') {
          if (readInput(circuit, comp, 'RST') && s.count !== 0) {
            s.count = 0;
            asyncChanged = true;
          }
        }
      }
      if (!asyncChanged) break;
    }

    // Final refresh of input signals so UI/probes reflect settled values
    refreshInputs();
    for (const comp of circuit.components) {
      if (comp.type === 'LED' || comp.type === 'PROBE') {
        comp.state.value = readInput(circuit, comp, 'IN');
      } else if (comp.type === 'SEG7') {
        comp.state.digit =
          readInput(circuit, comp, 'B0') |
          (readInput(circuit, comp, 'B1') << 1) |
          (readInput(circuit, comp, 'B2') << 2) |
          (readInput(circuit, comp, 'B3') << 3);
      }
    }
  }

  function evaluate(circuit) {
    // 2-phase delta-cycle: handles synchronous lockstep FFs AND asynchronous ripple counters + async reset!
    for (let delta = 0; delta < 12; delta++) {
      propagateCombinational(circuit);

      const updates = [];
      for (const comp of circuit.components) {
        if (!['FF_SR', 'FF_D', 'FF_JK', 'FF_T', 'CNT4'].includes(comp.type)) continue;
        const currClk = readInput(circuit, comp, 'CLK');
        const rising = comp.state.prevClk === 0 && currClk === 1;
        comp.state.prevClk = currClk;
        if (!rising) continue;

        if (comp.type === 'FF_SR') {
          const s = readInput(circuit, comp, 'S');
          const r = readInput(circuit, comp, 'R');
          let nextQ = comp.state.q;
          let invalid = Boolean(comp.state.invalid);
          if (s && !r) { nextQ = 1; invalid = false; }
          else if (!s && r) { nextQ = 0; invalid = false; }
          else if (s && r) { nextQ = 0; invalid = true; }
          updates.push(() => { comp.state.q = nextQ; comp.state.invalid = invalid; });
        } else if (comp.type === 'FF_D') {
          const d = readInput(circuit, comp, 'D');
          const clr = readInput(circuit, comp, 'CLR');
          const pre = readInput(circuit, comp, 'PRE');
          const nextQ = clr ? 0 : pre ? 1 : d;
          updates.push(() => { comp.state.q = nextQ; });
        } else if (comp.type === 'FF_JK') {
          const j = readInput(circuit, comp, 'J');
          const k = readInput(circuit, comp, 'K');
          const clr = readInput(circuit, comp, 'CLR');
          let nextQ = comp.state.q;
          if (clr) nextQ = 0;
          else if (j && !k) nextQ = 1;
          else if (!j && k) nextQ = 0;
          else if (j && k) nextQ = nextQ ? 0 : 1;
          updates.push(() => { comp.state.q = nextQ; });
        } else if (comp.type === 'FF_T') {
          const t = readInput(circuit, comp, 'T');
          const clr = readInput(circuit, comp, 'CLR');
          let nextQ = comp.state.q;
          if (clr) nextQ = 0;
          else if (t) nextQ = nextQ ? 0 : 1;
          updates.push(() => { comp.state.q = nextQ; });
        } else if (comp.type === 'CNT4') {
          const en = readInput(circuit, comp, 'EN');
          const up = readInput(circuit, comp, 'UP');
          const rst = readInput(circuit, comp, 'RST');
          let nextCount = comp.state.count;
          if (rst) nextCount = 0;
          else if (en) nextCount = up ? (nextCount + 1) & 15 : (nextCount + 15) & 15;
          updates.push(() => { comp.state.count = nextCount; });
        }
      }

      if (!updates.length) break;
      for (const apply of updates) apply();
    }
    propagateCombinational(circuit);
  }

  function recordSample(circuit, maxSamples = 96) {
    const values = {};
    for (const comp of circuit.components) {
      if (comp.type === 'CLOCK') {
        values[comp.id] = comp.state.value ? 1 : 0;
      } else if (comp.type === 'PROBE') {
        values[comp.id] = comp.state.value ? 1 : 0;
      }
    }
    circuit.history.push({ tick: circuit.tick, values });
    if (circuit.history.length > maxSamples) {
      circuit.history.splice(0, circuit.history.length - maxSamples);
    }
  }

  function stepHalfClock(circuit) {
    circuit.tick += 1;
    for (const comp of circuit.components) {
      if (comp.type === 'CLOCK') {
        comp.state.value = comp.state.value ? 0 : 1;
      }
    }
    evaluate(circuit);
    recordSample(circuit);
  }

  function stepFullClock(circuit) {
    // Guarantees one complete rising edge + falling edge (2 oscilloscope half-cycles)
    const clocks = circuit.components.filter(c => c.type === 'CLOCK');
    if (!clocks.length) {
      circuit.tick += 1;
      evaluate(circuit);
      recordSample(circuit);
      return;
    }
    const isHigh = clocks[0].state.value === 1;
    if (isHigh) {
      stepHalfClock(circuit); // bring low first
    }
    stepHalfClock(circuit); // rising edge (0 -> 1)
    stepHalfClock(circuit); // falling edge (1 -> 0)
  }

  function syncInitialClocks(circuit) {
    propagateCombinational(circuit);
    for (const comp of circuit.components) {
      if (['FF_SR', 'FF_D', 'FF_JK', 'FF_T', 'CNT4'].includes(comp.type)) {
        comp.state.prevClk = readInput(circuit, comp, 'CLK');
      }
    }
  }

  function settleAfterEdit(circuit) {
    syncInitialClocks(circuit);
    propagateCombinational(circuit);
    syncInitialClocks(circuit);
  }

  function resetCircuitState(circuit) {
    circuit.tick = 0;
    circuit.history = [];
    for (const comp of circuit.components) {
      const def = COMPONENT_DEFS[comp.type];
      if (!def) continue;
      if (comp.type === 'INPUT' || comp.type === 'BUTTON') {
        // Keep user switches, release buttons
        if (comp.type === 'BUTTON') comp.state.value = 0;
      } else {
        comp.state = def.defaultState();
      }
    }
    circuit.outputs.clear();
    circuit.inputs.clear();
    syncInitialClocks(circuit);
    evaluate(circuit);
    recordSample(circuit);
  }

  function getChannels(circuit) {
    const clocks = circuit.components.filter(c => c.type === 'CLOCK');
    const probes = circuit.components.filter(c => c.type === 'PROBE');
    return [...clocks, ...probes].map((c, idx) => ({
      id: c.id,
      type: c.type,
      label: c.label || (c.type === 'CLOCK' ? 'CLK' : `CH${idx}`),
      color: c.color || PROBE_COLORS[idx % PROBE_COLORS.length],
      value: c.state.value ? 1 : 0,
    }));
  }

  function serializeCircuit(circuit) {
    return {
      components: circuit.components.map(c => ({
        id: c.id,
        type: c.type,
        x: c.x,
        y: c.y,
        label: c.label,
        color: c.color,
        locked: c.locked,
        value: c.type === 'INPUT' ? c.state.value : undefined,
      })),
      wires: circuit.wires.map(w => ({
        fromId: w.fromId,
        fromPin: w.fromPin,
        toId: w.toId,
        toPin: w.toPin,
      })),
    };
  }

  function loadCircuit(data) {
    const circuit = createCircuit();
    for (const item of data.components || []) {
      const opts = {
        id: item.id,
        label: item.label,
        color: item.color,
        locked: item.locked,
      };
      if (item.value !== undefined) opts.state = { value: item.value };
      addComponent(circuit, item.type, item.x, item.y, opts);
    }
    circuit.nextId = circuit.components.length + 100;
    for (const w of data.wires || []) {
      addWire(circuit, w.fromId, w.fromPin, w.toId, w.toPin);
    }
    syncInitialClocks(circuit);
    evaluate(circuit);
    recordSample(circuit);
    return circuit;
  }

  return {
    GRID,
    PROBE_COLORS,
    COMPONENT_DEFS,
    snap,
    createCircuit,
    cloneCircuit,
    addComponent,
    removeComponent,
    getPinDef,
    getPinPos,
    addWire,
    removeWire,
    splitWireWithNode,
    pinKey,
    readInput,
    evaluate,
    settleAfterEdit,
    recordSample,
    stepHalfClock,
    stepFullClock,
    resetCircuitState,
    getChannels,
    serializeCircuit,
    loadCircuit,
  };
});
