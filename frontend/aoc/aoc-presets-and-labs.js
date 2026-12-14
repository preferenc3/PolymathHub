(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./aoc-engine.js'));
  } else {
    root.AocContent = factory(root.AocEngine);
  }
})(typeof self !== 'undefined' ? self : this, function (Engine) {
  'use strict';

  // =========================================================================
  // 1. CIRCUITE PREDEFINITE (GATA DE RULAT ÎN OSCILOSCOP)
  // =========================================================================
  const PRESETS = [
    {
      id: 'ripple-3bit',
      title: 'Contor asincron 3-biți (3 × Bistabili JK) + 7-Segmente',
      summary: 'Fiecare bistabil JK are J=K=1 (Toggle). Ieșirea Q̄ alimentează CLK-ul următorului bistabil → divizare de frecvență f/2, f/4, f/8 vizibilă în osciloscop!',
      circuit: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 140, label: 'CLK', color: '#38bdf8' },
          { id: 'vcc', type: 'VCC', x: 40, y: 60, label: '1' },
          { id: 'n_vcc1', type: 'NODE', x: 140, y: 80 },
          { id: 'n_vcc2', type: 'NODE', x: 320, y: 80 },
          { id: 'n_vcc3', type: 'NODE', x: 500, y: 80 },
          { id: 'ff0', type: 'FF_JK', x: 180, y: 120, label: 'FF0' },
          { id: 'ff1', type: 'FF_JK', x: 360, y: 120, label: 'FF1' },
          { id: 'ff2', type: 'FF_JK', x: 540, y: 120, label: 'FF2' },
          { id: 'n_q0', type: 'NODE', x: 300, y: 140 },
          { id: 'n_q1', type: 'NODE', x: 480, y: 140 },
          { id: 'n_q2', type: 'NODE', x: 660, y: 140 },
          { id: 'p0', type: 'PROBE', x: 320, y: 280, label: 'Q0 (f/2)', color: '#22c55e' },
          { id: 'p1', type: 'PROBE', x: 500, y: 280, label: 'Q1 (f/4)', color: '#f59e0b' },
          { id: 'p2', type: 'PROBE', x: 680, y: 280, label: 'Q2 (f/8)', color: '#e879f9' },
          { id: 'seg', type: 'SEG7', x: 740, y: 100, label: '0–7' },
        ],
        wires: [
          { fromId: 'clk', fromPin: 'CLK', toId: 'ff0', toPin: 'CLK' },
          { fromId: 'vcc', fromPin: 'OUT', toId: 'n_vcc1', toPin: 'IN' },
          { fromId: 'n_vcc1', fromPin: 'OUT', toId: 'ff0', toPin: 'J' },
          { fromId: 'n_vcc1', fromPin: 'OUT', toId: 'ff0', toPin: 'K' },
          { fromId: 'n_vcc1', fromPin: 'OUT', toId: 'n_vcc2', toPin: 'IN' },
          { fromId: 'n_vcc2', fromPin: 'OUT', toId: 'ff1', toPin: 'J' },
          { fromId: 'n_vcc2', fromPin: 'OUT', toId: 'ff1', toPin: 'K' },
          { fromId: 'n_vcc2', fromPin: 'OUT', toId: 'n_vcc3', toPin: 'IN' },
          { fromId: 'n_vcc3', fromPin: 'OUT', toId: 'ff2', toPin: 'J' },
          { fromId: 'n_vcc3', fromPin: 'OUT', toId: 'ff2', toPin: 'K' },
          // Ripple carry: Q̄ -> CLK următor (numărare crescătoare pe front crescător)
          { fromId: 'ff0', fromPin: 'QN', toId: 'ff1', toPin: 'CLK' },
          { fromId: 'ff1', fromPin: 'QN', toId: 'ff2', toPin: 'CLK' },
          // Ramificații spre sonde + 7-segmente
          { fromId: 'ff0', fromPin: 'Q', toId: 'n_q0', toPin: 'IN' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'p0', toPin: 'IN' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'seg', toPin: 'B0' },
          { fromId: 'ff1', fromPin: 'Q', toId: 'n_q1', toPin: 'IN' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'seg', toPin: 'B1' },
          { fromId: 'ff2', fromPin: 'Q', toId: 'n_q2', toPin: 'IN' },
          { fromId: 'n_q2', fromPin: 'OUT', toId: 'p2', toPin: 'IN' },
          { fromId: 'n_q2', fromPin: 'OUT', toId: 'seg', toPin: 'B2' },
        ],
      },
    },
    {
      id: 'sync-3bit',
      title: 'Contor sincron 3-biți (Bistabili T + AND) + Osciloscop',
      summary: 'Toți cei 3 bistabili T primesc același semnal CLK sincron: T0 = 1, T1 = Q0, T2 = Q0 · Q1. Comutarea are loc simultan pe același front crescător.',
      circuit: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 200, label: 'CLK', color: '#38bdf8' },
          { id: 'vcc', type: 'VCC', x: 40, y: 100, label: '1' },
          { id: 'n_clk1', type: 'NODE', x: 140, y: 220 },
          { id: 'n_clk2', type: 'NODE', x: 340, y: 220 },
          { id: 'ff0', type: 'FF_T', x: 160, y: 100, label: 'T0' },
          { id: 'ff1', type: 'FF_T', x: 360, y: 100, label: 'T1' },
          { id: 'and1', type: 'AND', x: 480, y: 40, label: 'Q0·Q1' },
          { id: 'ff2', type: 'FF_T', x: 600, y: 100, label: 'T2' },
          { id: 'n_q0', type: 'NODE', x: 300, y: 120 },
          { id: 'n_q1', type: 'NODE', x: 500, y: 120 },
          { id: 'n_q2', type: 'NODE', x: 720, y: 120 },
          { id: 'p0', type: 'PROBE', x: 300, y: 280, label: 'Q0', color: '#22c55e' },
          { id: 'p1', type: 'PROBE', x: 480, y: 280, label: 'Q1', color: '#f59e0b' },
          { id: 'p2', type: 'PROBE', x: 660, y: 280, label: 'Q2', color: '#e879f9' },
          { id: 'seg', type: 'SEG7', x: 780, y: 100, label: '0–7' },
        ],
        wires: [
          { fromId: 'clk', fromPin: 'CLK', toId: 'n_clk1', toPin: 'IN' },
          { fromId: 'n_clk1', fromPin: 'OUT', toId: 'ff0', toPin: 'CLK' },
          { fromId: 'n_clk1', fromPin: 'OUT', toId: 'n_clk2', toPin: 'IN' },
          { fromId: 'n_clk2', fromPin: 'OUT', toId: 'ff1', toPin: 'CLK' },
          { fromId: 'n_clk2', fromPin: 'OUT', toId: 'ff2', toPin: 'CLK' },
          { fromId: 'vcc', fromPin: 'OUT', toId: 'ff0', toPin: 'T' },
          { fromId: 'ff0', fromPin: 'Q', toId: 'n_q0', toPin: 'IN' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'ff1', toPin: 'T' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'and1', toPin: 'A' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'p0', toPin: 'IN' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'seg', toPin: 'B0' },
          { fromId: 'ff1', fromPin: 'Q', toId: 'n_q1', toPin: 'IN' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'and1', toPin: 'B' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'seg', toPin: 'B1' },
          { fromId: 'and1', fromPin: 'Y', toId: 'ff2', toPin: 'T' },
          { fromId: 'ff2', fromPin: 'Q', toId: 'n_q2', toPin: 'IN' },
          { fromId: 'n_q2', fromPin: 'OUT', toId: 'p2', toPin: 'IN' },
          { fromId: 'n_q2', fromPin: 'OUT', toId: 'seg', toPin: 'B2' },
        ],
      },
    },
    {
      id: 'mod10-bcd',
      title: 'Contor Modulo-10 (BCD 0–9) cu Reset Automat',
      summary: 'Contor pe 4 biți (CNT4) + poartă AND pe Q1 și Q3: când ajunge la 10 (1010₂), AND devine 1 și resetează instantaneu contorul la 0!',
      circuit: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 60, y: 100, label: 'CLK', color: '#38bdf8' },
          { id: 'cnt', type: 'CNT4', x: 200, y: 80, label: 'BCD' },
          { id: 'n_q0', type: 'NODE', x: 380, y: 100 },
          { id: 'n_q1', type: 'NODE', x: 400, y: 120 },
          { id: 'n_q2', type: 'NODE', x: 420, y: 140 },
          { id: 'n_q3', type: 'NODE', x: 440, y: 160 },
          { id: 'and10', type: 'AND', x: 240, y: 260, label: 'DET 10' },
          { id: 'seg', type: 'SEG7', x: 540, y: 80, label: '0–9' },
          { id: 'p0', type: 'PROBE', x: 680, y: 60, label: 'Q0', color: '#22c55e' },
          { id: 'p1', type: 'PROBE', x: 680, y: 120, label: 'Q1', color: '#f59e0b' },
          { id: 'p2', type: 'PROBE', x: 680, y: 180, label: 'Q2', color: '#e879f9' },
          { id: 'p3', type: 'PROBE', x: 680, y: 240, label: 'Q3', color: '#fb7185' },
        ],
        wires: [
          { fromId: 'clk', fromPin: 'CLK', toId: 'cnt', toPin: 'CLK' },
          { fromId: 'cnt', fromPin: 'Q0', toId: 'n_q0', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q1', toId: 'n_q1', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q2', toId: 'n_q2', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q3', toId: 'n_q3', toPin: 'IN' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'seg', toPin: 'B0' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'seg', toPin: 'B1' },
          { fromId: 'n_q2', fromPin: 'OUT', toId: 'seg', toPin: 'B2' },
          { fromId: 'n_q3', fromPin: 'OUT', toId: 'seg', toPin: 'B3' },
          { fromId: 'n_q0', fromPin: 'OUT', toId: 'p0', toPin: 'IN' },
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'n_q2', fromPin: 'OUT', toId: 'p2', toPin: 'IN' },
          { fromId: 'n_q3', fromPin: 'OUT', toId: 'p3', toPin: 'IN' },
          // Detectie 10 (1010 -> Q3=1 si Q1=1) -> RST
          { fromId: 'n_q1', fromPin: 'OUT', toId: 'and10', toPin: 'A' },
          { fromId: 'n_q3', fromPin: 'OUT', toId: 'and10', toPin: 'B' },
          { fromId: 'and10', fromPin: 'Y', toId: 'cnt', toPin: 'RST' },
        ],
      },
    },
    {
      id: 'shift-4bit',
      title: 'Registru de deplasare 4-biți (4 × Bistabili D)',
      summary: 'Comută intrarea D pe 1 și pornește ceasul: urmărește în osciloscop cum bitul se deplasează din Q0 → Q1 → Q2 → Q3 la fiecare front crescător.',
      circuit: {
        components: [
          { id: 'in_d', type: 'INPUT', x: 40, y: 100, label: 'D_IN', value: 1 },
          { id: 'clk', type: 'CLOCK', x: 40, y: 220, label: 'CLK', color: '#38bdf8' },
          { id: 'n_c1', type: 'NODE', x: 140, y: 240 },
          { id: 'n_c2', type: 'NODE', x: 300, y: 240 },
          { id: 'n_c3', type: 'NODE', x: 460, y: 240 },
          { id: 'd0', type: 'FF_D', x: 160, y: 80, label: 'D0' },
          { id: 'd1', type: 'FF_D', x: 320, y: 80, label: 'D1' },
          { id: 'd2', type: 'FF_D', x: 480, y: 80, label: 'D2' },
          { id: 'd3', type: 'FF_D', x: 640, y: 80, label: 'D3' },
          { id: 'n0', type: 'NODE', x: 280, y: 100 },
          { id: 'n1', type: 'NODE', x: 440, y: 100 },
          { id: 'n2', type: 'NODE', x: 600, y: 100 },
          { id: 'p0', type: 'PROBE', x: 240, y: 280, label: 'Q0', color: '#22c55e' },
          { id: 'p1', type: 'PROBE', x: 400, y: 280, label: 'Q1', color: '#f59e0b' },
          { id: 'p2', type: 'PROBE', x: 560, y: 280, label: 'Q2', color: '#e879f9' },
          { id: 'p3', type: 'PROBE', x: 720, y: 280, label: 'Q3', color: '#fb7185' },
        ],
        wires: [
          { fromId: 'in_d', fromPin: 'OUT', toId: 'd0', toPin: 'D' },
          { fromId: 'clk', fromPin: 'CLK', toId: 'n_c1', toPin: 'IN' },
          { fromId: 'n_c1', fromPin: 'OUT', toId: 'd0', toPin: 'CLK' },
          { fromId: 'n_c1', fromPin: 'OUT', toId: 'n_c2', toPin: 'IN' },
          { fromId: 'n_c2', fromPin: 'OUT', toId: 'd1', toPin: 'CLK' },
          { fromId: 'n_c2', fromPin: 'OUT', toId: 'n_c3', toPin: 'IN' },
          { fromId: 'n_c3', fromPin: 'OUT', toId: 'd2', toPin: 'CLK' },
          { fromId: 'n_c3', fromPin: 'OUT', toId: 'd3', toPin: 'CLK' },
          { fromId: 'd0', fromPin: 'Q', toId: 'n0', toPin: 'IN' },
          { fromId: 'n0', fromPin: 'OUT', toId: 'd1', toPin: 'D' },
          { fromId: 'n0', fromPin: 'OUT', toId: 'p0', toPin: 'IN' },
          { fromId: 'd1', fromPin: 'Q', toId: 'n1', toPin: 'IN' },
          { fromId: 'n1', fromPin: 'OUT', toId: 'd2', toPin: 'D' },
          { fromId: 'n1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'd2', fromPin: 'Q', toId: 'n2', toPin: 'IN' },
          { fromId: 'n2', fromPin: 'OUT', toId: 'd3', toPin: 'D' },
          { fromId: 'n2', fromPin: 'OUT', toId: 'p2', toPin: 'IN' },
          { fromId: 'd3', fromPin: 'Q', toId: 'p3', toPin: 'IN' },
        ],
      },
    },
    {
      id: 'full-adder',
      title: 'Sumator complet 1-bit (din porți XOR, AND, OR)',
      summary: 'Apasă pe comutatoarele A, B și Cin pentru a testa suma S = A ⊕ B ⊕ Cin și transportul Cout = (A·B) + (Cin·(A⊕B)).',
      circuit: {
        components: [
          { id: 'a', type: 'INPUT', x: 40, y: 60, label: 'A', value: 1 },
          { id: 'b', type: 'INPUT', x: 40, y: 140, label: 'B', value: 1 },
          { id: 'cin', type: 'INPUT', x: 40, y: 220, label: 'Cin', value: 0 },
          { id: 'na', type: 'NODE', x: 140, y: 80 },
          { id: 'nb', type: 'NODE', x: 140, y: 160 },
          { id: 'ncin', type: 'NODE', x: 140, y: 240 },
          { id: 'xor1', type: 'XOR', x: 200, y: 60 },
          { id: 'nx1', type: 'NODE', x: 320, y: 90 },
          { id: 'xor2', type: 'XOR', x: 380, y: 60 },
          { id: 'and1', type: 'AND', x: 200, y: 200 },
          { id: 'and2', type: 'AND', x: 380, y: 160 },
          { id: 'or1', type: 'OR', x: 520, y: 180 },
          { id: 'led_s', type: 'LED', x: 640, y: 70, label: 'S' },
          { id: 'led_c', type: 'LED', x: 640, y: 190, label: 'Cout' },
        ],
        wires: [
          { fromId: 'a', fromPin: 'OUT', toId: 'na', toPin: 'IN' },
          { fromId: 'b', fromPin: 'OUT', toId: 'nb', toPin: 'IN' },
          { fromId: 'cin', fromPin: 'OUT', toId: 'ncin', toPin: 'IN' },
          { fromId: 'na', fromPin: 'OUT', toId: 'xor1', toPin: 'A' },
          { fromId: 'nb', fromPin: 'OUT', toId: 'xor1', toPin: 'B' },
          { fromId: 'na', fromPin: 'OUT', toId: 'and1', toPin: 'A' },
          { fromId: 'nb', fromPin: 'OUT', toId: 'and1', toPin: 'B' },
          { fromId: 'xor1', fromPin: 'Y', toId: 'nx1', toPin: 'IN' },
          { fromId: 'nx1', fromPin: 'OUT', toId: 'xor2', toPin: 'A' },
          { fromId: 'ncin', fromPin: 'OUT', toId: 'xor2', toPin: 'B' },
          { fromId: 'nx1', fromPin: 'OUT', toId: 'and2', toPin: 'A' },
          { fromId: 'ncin', fromPin: 'OUT', toId: 'and2', toPin: 'B' },
          { fromId: 'and2', fromPin: 'Y', toId: 'or1', toPin: 'A' },
          { fromId: 'and1', fromPin: 'Y', toId: 'or1', toPin: 'B' },
          { fromId: 'xor2', fromPin: 'Y', toId: 'led_s', toPin: 'IN' },
          { fromId: 'or1', fromPin: 'Y', toId: 'led_c', toPin: 'IN' },
        ],
      },
    },
    {
      id: 'cnt4-reversible',
      title: 'Contor reversibil 4-biți (CNT4) + 7-Segmente (0–F)',
      summary: 'Controlează direcția UP/DN, activarea EN și resetul RST în timp real. Afișajul 7-segmente arată cifra hex 0–F, iar osciloscopul trasează Q0..Q3.',
      circuit: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 60, label: 'CLK', color: '#38bdf8' },
          { id: 'en', type: 'INPUT', x: 40, y: 120, label: 'EN', value: 1 },
          { id: 'up', type: 'INPUT', x: 40, y: 180, label: 'UP/DN', value: 1 },
          { id: 'rst', type: 'BUTTON', x: 40, y: 240, label: 'RST' },
          { id: 'cnt', type: 'CNT4', x: 200, y: 80, label: 'CNT4' },
          { id: 'n0', type: 'NODE', x: 380, y: 100 },
          { id: 'n1', type: 'NODE', x: 400, y: 120 },
          { id: 'n2', type: 'NODE', x: 420, y: 140 },
          { id: 'n3', type: 'NODE', x: 440, y: 160 },
          { id: 'seg', type: 'SEG7', x: 520, y: 80, label: 'HEX' },
          { id: 'rco', type: 'LED', x: 520, y: 220, label: 'RCO' },
          { id: 'p0', type: 'PROBE', x: 660, y: 60, label: 'Q0', color: '#22c55e' },
          { id: 'p1', type: 'PROBE', x: 660, y: 120, label: 'Q1', color: '#f59e0b' },
          { id: 'p2', type: 'PROBE', x: 660, y: 180, label: 'Q2', color: '#e879f9' },
          { id: 'p3', type: 'PROBE', x: 660, y: 240, label: 'Q3', color: '#fb7185' },
        ],
        wires: [
          { fromId: 'clk', fromPin: 'CLK', toId: 'cnt', toPin: 'CLK' },
          { fromId: 'en', fromPin: 'OUT', toId: 'cnt', toPin: 'EN' },
          { fromId: 'up', fromPin: 'OUT', toId: 'cnt', toPin: 'UP' },
          { fromId: 'rst', fromPin: 'OUT', toId: 'cnt', toPin: 'RST' },
          { fromId: 'cnt', fromPin: 'Q0', toId: 'n0', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q1', toId: 'n1', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q2', toId: 'n2', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q3', toId: 'n3', toPin: 'IN' },
          { fromId: 'n0', fromPin: 'OUT', toId: 'seg', toPin: 'B0' },
          { fromId: 'n1', fromPin: 'OUT', toId: 'seg', toPin: 'B1' },
          { fromId: 'n2', fromPin: 'OUT', toId: 'seg', toPin: 'B2' },
          { fromId: 'n3', fromPin: 'OUT', toId: 'seg', toPin: 'B3' },
          { fromId: 'n0', fromPin: 'OUT', toId: 'p0', toPin: 'IN' },
          { fromId: 'n1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'n2', fromPin: 'OUT', toId: 'p2', toPin: 'IN' },
          { fromId: 'n3', fromPin: 'OUT', toId: 'p3', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'RCO', toId: 'rco', toPin: 'IN' },
        ],
      },
    },
  ];

  // Helper for lab verification
  function findByLabel(circuit, type, label) {
    const target = label.trim().toLowerCase();
    return circuit.components.find(
      c => c.type === type && (c.label || '').trim().toLowerCase() === target
    );
  }

  function verifyCombinational(circuit, inputLabels, outputSpecs, truthFn) {
    const test = Engine.cloneCircuit(circuit);
    const ins = inputLabels.map(lbl => findByLabel(test, 'INPUT', lbl));
    if (ins.some(x => !x)) {
      return { passed: false, message: `Lipsesc intrările blocate: ${inputLabels.join(', ')}.` };
    }
    const outs = outputSpecs.map(spec => {
      const probe = findByLabel(test, 'PROBE', spec) || findByLabel(test, 'LED', spec);
      return probe;
    });
    if (outs.some(x => !x)) {
      return { passed: false, message: `Lipsesc ieșirile așteptate: ${outputSpecs.join(', ')}.` };
    }
    const combos = 1 << ins.length;
    for (let mask = 0; mask < combos; mask++) {
      const vec = [];
      for (let i = 0; i < ins.length; i++) {
        const bit = (mask >> (ins.length - 1 - i)) & 1;
        ins[i].state.value = bit;
        vec.push(bit);
      }
      Engine.evaluate(test);
      const expected = truthFn(...vec);
      for (let j = 0; j < outs.length; j++) {
        const actual = outs[j].state.value ? 1 : 0;
        if (actual !== expected[j]) {
          const inDesc = inputLabels.map((l, idx) => `${l}=${vec[idx]}`).join(', ');
          return {
            passed: false,
            message: `Pentru ${inDesc}: ieșirea ${outputSpecs[j]} a fost ${actual}, dar trebuie să fie ${expected[j]}.`,
          };
        }
      }
    }
    return {
      passed: true,
      message: `Corect! Circuitul a trecut toate cele ${combos} combinații din tabelul de adevăr.`,
    };
  }

  function verifyCounterSequence(circuit, probeLabels, expectedSequence, requireFlipFlop = false) {
    const test = Engine.cloneCircuit(circuit);
    const clk = test.components.find(c => c.type === 'CLOCK');
    if (!clk) return { passed: false, message: 'Circuitul trebuie să conțină un generator de ceas (CLK).' };
    if (requireFlipFlop) {
      const hasFF = test.components.some(c => ['FF_JK', 'FF_T', 'FF_D', 'FF_SR'].includes(c.type));
      if (!hasFF) return { passed: false, message: 'Folosește bistabili (JK, T sau D) pentru a construi acest contor.' };
    }
    const probes = probeLabels.map(lbl => findByLabel(test, 'PROBE', lbl));
    if (probes.some(p => !p)) {
      return { passed: false, message: `Conectează sondele de osciloscop: ${probeLabels.join(', ')}.` };
    }
    Engine.resetCircuitState(test);
    const readVal = () => {
      let v = 0;
      for (let i = 0; i < probes.length; i++) {
        v |= (probes[i].state.value ? 1 : 0) << i;
      }
      return v;
    };
    const observed = [readVal()];
    for (let step = 1; step < expectedSequence.length; step++) {
      Engine.stepFullClock(test);
      observed.push(readVal());
    }
    for (let i = 0; i < expectedSequence.length; i++) {
      if (observed[i] !== expectedSequence[i]) {
        return {
          passed: false,
          message: `La tactul ${i}: s-a obținut valoarea ${observed[i]} (${observed[i].toString(2).padStart(probeLabels.length, '0')}₂), dar se aștepta ${expectedSequence[i]} (${expectedSequence[i].toString(2).padStart(probeLabels.length, '0')}₂). Secvență observată: [${observed.join(', ')}].`,
        };
      }
    }
    return {
      passed: true,
      message: `Excelent! Secvența verificată pe ${expectedSequence.length} tacte corespunde exact: [${observed.join(' → ')}].`,
    };
  }

  // =========================================================================
  // 2. 8 LABORATOARE INTERACTIVE CU VERIFICARE AUTOMATĂ PE CIRCUIT
  // =========================================================================
  const LABS = [
    {
      id: 'lab-1',
      title: 'Lab 1 · Funcție logică Y = (A · B) + C̄',
      category: 'Porți logice',
      difficulty: 'Ușor',
      prompt: 'Conectează intrările A, B, C folosind porți AND, NOT și OR astfel încât sonda Y să calculeze Y = (A AND B) OR (NOT C).',
      hint: 'Pune o poartă AND pentru A și B, o poartă NOT pentru C, apoi combină cele două ieșiri într-o poartă OR spre sonda Y.',
      starter: {
        components: [
          { id: 'in_a', type: 'INPUT', x: 60, y: 60, label: 'A', locked: true },
          { id: 'in_b', type: 'INPUT', x: 60, y: 140, label: 'B', locked: true },
          { id: 'in_c', type: 'INPUT', x: 60, y: 220, label: 'C', locked: true },
          { id: 'out_y', type: 'PROBE', x: 560, y: 140, label: 'Y', color: '#22c55e', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'in_a', type: 'INPUT', x: 60, y: 60, label: 'A', locked: true },
          { id: 'in_b', type: 'INPUT', x: 60, y: 140, label: 'B', locked: true },
          { id: 'in_c', type: 'INPUT', x: 60, y: 220, label: 'C', locked: true },
          { id: 'g_and', type: 'AND', x: 220, y: 80 },
          { id: 'g_not', type: 'NOT', x: 220, y: 220 },
          { id: 'g_or', type: 'OR', x: 380, y: 130 },
          { id: 'out_y', type: 'PROBE', x: 560, y: 140, label: 'Y', color: '#22c55e', locked: true },
        ],
        wires: [
          { fromId: 'in_a', fromPin: 'OUT', toId: 'g_and', toPin: 'A' },
          { fromId: 'in_b', fromPin: 'OUT', toId: 'g_and', toPin: 'B' },
          { fromId: 'in_c', fromPin: 'OUT', toId: 'g_not', toPin: 'A' },
          { fromId: 'g_and', fromPin: 'Y', toId: 'g_or', toPin: 'A' },
          { fromId: 'g_not', fromPin: 'Y', toId: 'g_or', toPin: 'B' },
          { fromId: 'g_or', fromPin: 'Y', toId: 'out_y', toPin: 'IN' },
        ],
      },
      verify: circuit => verifyCombinational(circuit, ['A', 'B', 'C'], ['Y'], (a, b, c) => [(a & b) | (c ? 0 : 1)]),
    },
    {
      id: 'lab-2',
      title: 'Lab 2 · Semi-sumator (Half Adder: S și C)',
      category: 'Circuite combinaționale',
      difficulty: 'Ușor',
      prompt: 'Construiește un semi-sumator cu intrările A și B: suma S = A ⊕ B și transportul C = A · B. Folosește puncte de ramificație (NODE) pentru a împărți semnalele A și B.',
      hint: 'Trimite A și B prin două noduri spre o poartă XOR (ieșirea S) și o poartă AND (ieșirea C).',
      starter: {
        components: [
          { id: 'in_a', type: 'INPUT', x: 60, y: 80, label: 'A', locked: true },
          { id: 'in_b', type: 'INPUT', x: 60, y: 180, label: 'B', locked: true },
          { id: 'out_s', type: 'PROBE', x: 520, y: 80, label: 'S', color: '#22c55e', locked: true },
          { id: 'out_c', type: 'PROBE', x: 520, y: 180, label: 'C', color: '#f59e0b', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'in_a', type: 'INPUT', x: 60, y: 80, label: 'A', locked: true },
          { id: 'in_b', type: 'INPUT', x: 60, y: 180, label: 'B', locked: true },
          { id: 'na', type: 'NODE', x: 180, y: 100 },
          { id: 'nb', type: 'NODE', x: 180, y: 200 },
          { id: 'g_xor', type: 'XOR', x: 300, y: 70 },
          { id: 'g_and', type: 'AND', x: 300, y: 170 },
          { id: 'out_s', type: 'PROBE', x: 520, y: 80, label: 'S', color: '#22c55e', locked: true },
          { id: 'out_c', type: 'PROBE', x: 520, y: 180, label: 'C', color: '#f59e0b', locked: true },
        ],
        wires: [
          { fromId: 'in_a', fromPin: 'OUT', toId: 'na', toPin: 'IN' },
          { fromId: 'in_b', fromPin: 'OUT', toId: 'nb', toPin: 'IN' },
          { fromId: 'na', fromPin: 'OUT', toId: 'g_xor', toPin: 'A' },
          { fromId: 'nb', fromPin: 'OUT', toId: 'g_xor', toPin: 'B' },
          { fromId: 'na', fromPin: 'OUT', toId: 'g_and', toPin: 'A' },
          { fromId: 'nb', fromPin: 'OUT', toId: 'g_and', toPin: 'B' },
          { fromId: 'g_xor', fromPin: 'Y', toId: 'out_s', toPin: 'IN' },
          { fromId: 'g_and', fromPin: 'Y', toId: 'out_c', toPin: 'IN' },
        ],
      },
      verify: circuit => verifyCombinational(circuit, ['A', 'B'], ['S', 'C'], (a, b) => [a ^ b, a & b]),
    },
    {
      id: 'lab-3',
      title: 'Lab 3 · Poartă XOR construită doar din porți NAND',
      category: 'Porți universale',
      difficulty: 'Mediu',
      prompt: 'Porțile NAND sunt universal complete! Construiește funcția Y = A ⊕ B (XOR) folosind EXCLUSIV porți NAND (4 porți NAND sunt suficiente).',
      hint: 'N1 = A NAND B; N2 = A NAND N1; N3 = B NAND N1; Y = N2 NAND N3.',
      starter: {
        components: [
          { id: 'in_a', type: 'INPUT', x: 40, y: 80, label: 'A', locked: true },
          { id: 'in_b', type: 'INPUT', x: 40, y: 200, label: 'B', locked: true },
          { id: 'out_y', type: 'PROBE', x: 640, y: 140, label: 'Y', color: '#22c55e', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'in_a', type: 'INPUT', x: 40, y: 80, label: 'A', locked: true },
          { id: 'in_b', type: 'INPUT', x: 40, y: 200, label: 'B', locked: true },
          { id: 'na', type: 'NODE', x: 140, y: 100 },
          { id: 'nb', type: 'NODE', x: 140, y: 220 },
          { id: 'n1', type: 'NAND', x: 200, y: 130 },
          { id: 'nn1', type: 'NODE', x: 310, y: 160 },
          { id: 'n2', type: 'NAND', x: 360, y: 70 },
          { id: 'n3', type: 'NAND', x: 360, y: 190 },
          { id: 'n4', type: 'NAND', x: 500, y: 130 },
          { id: 'out_y', type: 'PROBE', x: 640, y: 140, label: 'Y', color: '#22c55e', locked: true },
        ],
        wires: [
          { fromId: 'in_a', fromPin: 'OUT', toId: 'na', toPin: 'IN' },
          { fromId: 'in_b', fromPin: 'OUT', toId: 'nb', toPin: 'IN' },
          { fromId: 'na', fromPin: 'OUT', toId: 'n1', toPin: 'A' },
          { fromId: 'nb', fromPin: 'OUT', toId: 'n1', toPin: 'B' },
          { fromId: 'n1', fromPin: 'Y', toId: 'nn1', toPin: 'IN' },
          { fromId: 'na', fromPin: 'OUT', toId: 'n2', toPin: 'A' },
          { fromId: 'nn1', fromPin: 'OUT', toId: 'n2', toPin: 'B' },
          { fromId: 'nn1', fromPin: 'OUT', toId: 'n3', toPin: 'A' },
          { fromId: 'nb', fromPin: 'OUT', toId: 'n3', toPin: 'B' },
          { fromId: 'n2', fromPin: 'Y', toId: 'n4', toPin: 'A' },
          { fromId: 'n3', fromPin: 'Y', toId: 'n4', toPin: 'B' },
          { fromId: 'n4', fromPin: 'Y', toId: 'out_y', toPin: 'IN' },
        ],
      },
      verify: circuit => {
        const forbidden = circuit.components.filter(c => ['AND', 'OR', 'NOT', 'NOR', 'XOR', 'XNOR', 'FULL_ADDER', 'MUX4', 'DEC24'].includes(c.type));
        if (forbidden.length) {
          return { passed: false, message: `Folosește doar porți NAND (elimină: ${forbidden.map(c => c.type).join(', ')}).` };
        }
        return verifyCombinational(circuit, ['A', 'B'], ['Y'], (a, b) => [a ^ b]);
      },
    },
    {
      id: 'lab-4',
      title: 'Lab 4 · Divizor de frecvență cu 2 (Bistabil T / JK)',
      category: 'Bistabili',
      difficulty: 'Ușor',
      prompt: 'Construiește un divizor de frecvență cu 2 folosind un bistabil T (cu T=1) sau JK (cu J=K=1). Leagă ceasul CLK la intrarea de ceas a bistabilului și ieșirea Q la sonda Q0.',
      hint: 'Adaugă VCC (1) și un Bistabil T (sau JK). Leagă VCC → T, CLK → CLK, Q → Q0. Rulează și urmărește în osciloscop cum Q0 are jumătate din frecvența lui CLK!',
      starter: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 60, y: 140, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'p0', type: 'PROBE', x: 460, y: 120, label: 'Q0', color: '#22c55e', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 60, y: 140, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'vcc', type: 'VCC', x: 60, y: 60, label: '1' },
          { id: 'ff0', type: 'FF_T', x: 240, y: 100, label: 'T0' },
          { id: 'p0', type: 'PROBE', x: 460, y: 120, label: 'Q0', color: '#22c55e', locked: true },
        ],
        wires: [
          { fromId: 'vcc', fromPin: 'OUT', toId: 'ff0', toPin: 'T' },
          { fromId: 'clk', fromPin: 'CLK', toId: 'ff0', toPin: 'CLK' },
          { fromId: 'ff0', fromPin: 'Q', toId: 'p0', toPin: 'IN' },
        ],
      },
      verify: circuit => verifyCounterSequence(circuit, ['Q0'], [0, 1, 0, 1, 0, 1, 0, 1], true),
    },
    {
      id: 'lab-5',
      title: 'Lab 5 · Contor binar 2-biți (0 → 1 → 2 → 3 → 0)',
      category: 'Contoare din bistabili',
      difficulty: 'Mediu',
      prompt: 'Construiește un contor binar pe 2 biți (asincron sau sincron) folosind 2 bistabili (T sau JK). Sondele Q0 (LSB) și Q1 (MSB) trebuie să numere 00 → 01 → 10 → 11 → 00.',
      hint: 'Variantă asincronă: 2 bistabili T cu T=1; CLK → FF0.CLK, FF0.Q̄ → FF1.CLK! Variantă sincronă: același CLK la ambii, T0=1 și T1=Q0.',
      starter: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 160, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'p0', type: 'PROBE', x: 560, y: 100, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 560, y: 200, label: 'Q1', color: '#f59e0b', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 160, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'vcc', type: 'VCC', x: 40, y: 80, label: '1' },
          { id: 'nv', type: 'NODE', x: 140, y: 100 },
          { id: 'ff0', type: 'FF_T', x: 180, y: 120, label: 'FF0' },
          { id: 'ff1', type: 'FF_T', x: 360, y: 120, label: 'FF1' },
          { id: 'p0', type: 'PROBE', x: 560, y: 100, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 560, y: 200, label: 'Q1', color: '#f59e0b', locked: true },
        ],
        wires: [
          { fromId: 'vcc', fromPin: 'OUT', toId: 'nv', toPin: 'IN' },
          { fromId: 'nv', fromPin: 'OUT', toId: 'ff0', toPin: 'T' },
          { fromId: 'nv', fromPin: 'OUT', toId: 'ff1', toPin: 'T' },
          { fromId: 'clk', fromPin: 'CLK', toId: 'ff0', toPin: 'CLK' },
          { fromId: 'ff0', fromPin: 'QN', toId: 'ff1', toPin: 'CLK' },
          { fromId: 'ff0', fromPin: 'Q', toId: 'p0', toPin: 'IN' },
          { fromId: 'ff1', fromPin: 'Q', toId: 'p1', toPin: 'IN' },
        ],
      },
      verify: circuit => verifyCounterSequence(circuit, ['Q0', 'Q1'], [0, 1, 2, 3, 0, 1, 2, 3], true),
    },
    {
      id: 'lab-6',
      title: 'Lab 6 · Contor binar 3-biți (0..7) din 3 bistabili',
      category: 'Contoare din bistabili',
      difficulty: 'Mediu',
      prompt: 'Construiește un contor binar pe 3 biți din 3 bistabili (JK, T sau D) care numără de la 0 la 7 (000₂ → 111₂ → 000₂) pe sondele Q0, Q1, Q2.',
      hint: 'Extinde contorul pe 2 biți cu încă un bistabil: în varianta asincronă legi Q̄1 → CLK2; în cea sincronă T2 = Q0 AND Q1.',
      starter: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 160, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'p0', type: 'PROBE', x: 660, y: 80, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 660, y: 160, label: 'Q1', color: '#f59e0b', locked: true },
          { id: 'p2', type: 'PROBE', x: 660, y: 240, label: 'Q2', color: '#e879f9', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 160, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'vcc', type: 'VCC', x: 40, y: 60, label: '1' },
          { id: 'nv1', type: 'NODE', x: 140, y: 80 },
          { id: 'nv2', type: 'NODE', x: 320, y: 80 },
          { id: 'ff0', type: 'FF_T', x: 160, y: 120, label: 'FF0' },
          { id: 'ff1', type: 'FF_T', x: 340, y: 120, label: 'FF1' },
          { id: 'ff2', type: 'FF_T', x: 520, y: 120, label: 'FF2' },
          { id: 'p0', type: 'PROBE', x: 660, y: 80, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 660, y: 160, label: 'Q1', color: '#f59e0b', locked: true },
          { id: 'p2', type: 'PROBE', x: 660, y: 240, label: 'Q2', color: '#e879f9', locked: true },
        ],
        wires: [
          { fromId: 'vcc', fromPin: 'OUT', toId: 'nv1', toPin: 'IN' },
          { fromId: 'nv1', fromPin: 'OUT', toId: 'ff0', toPin: 'T' },
          { fromId: 'nv1', fromPin: 'OUT', toId: 'nv2', toPin: 'IN' },
          { fromId: 'nv2', fromPin: 'OUT', toId: 'ff1', toPin: 'T' },
          { fromId: 'nv2', fromPin: 'OUT', toId: 'ff2', toPin: 'T' },
          { fromId: 'clk', fromPin: 'CLK', toId: 'ff0', toPin: 'CLK' },
          { fromId: 'ff0', fromPin: 'QN', toId: 'ff1', toPin: 'CLK' },
          { fromId: 'ff1', fromPin: 'QN', toId: 'ff2', toPin: 'CLK' },
          { fromId: 'ff0', fromPin: 'Q', toId: 'p0', toPin: 'IN' },
          { fromId: 'ff1', fromPin: 'Q', toId: 'p1', toPin: 'IN' },
          { fromId: 'ff2', fromPin: 'Q', toId: 'p2', toPin: 'IN' },
        ],
      },
      verify: circuit => verifyCounterSequence(circuit, ['Q0', 'Q1', 'Q2'], [0, 1, 2, 3, 4, 5, 6, 7, 0, 1], true),
    },
    {
      id: 'lab-7',
      title: 'Lab 7 · Contor Modulo-6 (0..5 cu reset automat la 6)',
      category: 'Subiect tip examen',
      difficulty: 'Avansat',
      prompt: 'Construiește un contor Modulo-6 care numără repetitiv 0 → 1 → 2 → 3 → 4 → 5 → 0 pe sondele Q0, Q1, Q2. Detectează starea 6 (110₂, adică Q2=1 și Q1=1) cu o poartă AND și conecteaz-o la intrarea de reset (CLR sau RST)!',
      hint: 'Folosește fie 3 bistabili T (cu Q1 AND Q2 → CLR la toți 3), fie CNT4 (cu Q1 AND Q2 → RST).',
      starter: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 140, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'p0', type: 'PROBE', x: 640, y: 80, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 640, y: 160, label: 'Q1', color: '#f59e0b', locked: true },
          { id: 'p2', type: 'PROBE', x: 640, y: 240, label: 'Q2', color: '#e879f9', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'clk', type: 'CLOCK', x: 40, y: 140, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'cnt', type: 'CNT4', x: 200, y: 100, label: 'MOD6' },
          { id: 'n1', type: 'NODE', x: 400, y: 140 },
          { id: 'n2', type: 'NODE', x: 420, y: 160 },
          { id: 'and6', type: 'AND', x: 260, y: 260, label: 'Q1·Q2' },
          { id: 'p0', type: 'PROBE', x: 640, y: 80, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 640, y: 160, label: 'Q1', color: '#f59e0b', locked: true },
          { id: 'p2', type: 'PROBE', x: 640, y: 240, label: 'Q2', color: '#e879f9', locked: true },
        ],
        wires: [
          { fromId: 'clk', fromPin: 'CLK', toId: 'cnt', toPin: 'CLK' },
          { fromId: 'cnt', fromPin: 'Q0', toId: 'p0', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q1', toId: 'n1', toPin: 'IN' },
          { fromId: 'cnt', fromPin: 'Q2', toId: 'n2', toPin: 'IN' },
          { fromId: 'n1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'n2', fromPin: 'OUT', toId: 'p2', toPin: 'IN' },
          { fromId: 'n1', fromPin: 'OUT', toId: 'and6', toPin: 'A' },
          { fromId: 'n2', fromPin: 'OUT', toId: 'and6', toPin: 'B' },
          { fromId: 'and6', fromPin: 'Y', toId: 'cnt', toPin: 'RST' },
        ],
      },
      verify: circuit => verifyCounterSequence(circuit, ['Q0', 'Q1', 'Q2'], [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5], false),
    },
    {
      id: 'lab-8',
      title: 'Lab 8 · Registru de deplasare 3-biți (3 × Bistabili D)',
      category: 'Registre',
      difficulty: 'Mediu',
      prompt: 'Construiește un registru de deplasare pe 3 biți din 3 bistabili D sincronizați pe același CLK: D_IN → D0 → Q0 → D1 → Q1 → D2 → Q2. Conectează sondele Q0, Q1, Q2.',
      hint: 'Leagă același CLK la toți 3 bistabilii D (folosind noduri), apoi leagă D_IN → D0.D, D0.Q → D1.D și D1.Q → D2.D.',
      starter: {
        components: [
          { id: 'in_d', type: 'INPUT', x: 40, y: 80, label: 'D_IN', locked: true },
          { id: 'clk', type: 'CLOCK', x: 40, y: 200, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'p0', type: 'PROBE', x: 240, y: 280, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 420, y: 280, label: 'Q1', color: '#f59e0b', locked: true },
          { id: 'p2', type: 'PROBE', x: 600, y: 280, label: 'Q2', color: '#e879f9', locked: true },
        ],
        wires: [],
      },
      solution: {
        components: [
          { id: 'in_d', type: 'INPUT', x: 40, y: 80, label: 'D_IN', locked: true },
          { id: 'clk', type: 'CLOCK', x: 40, y: 200, label: 'CLK', color: '#38bdf8', locked: true },
          { id: 'nc1', type: 'NODE', x: 140, y: 220 },
          { id: 'nc2', type: 'NODE', x: 320, y: 220 },
          { id: 'd0', type: 'FF_D', x: 180, y: 80, label: 'D0' },
          { id: 'd1', type: 'FF_D', x: 360, y: 80, label: 'D1' },
          { id: 'd2', type: 'FF_D', x: 540, y: 80, label: 'D2' },
          { id: 'nq0', type: 'NODE', x: 300, y: 100 },
          { id: 'nq1', type: 'NODE', x: 480, y: 100 },
          { id: 'p0', type: 'PROBE', x: 240, y: 280, label: 'Q0', color: '#22c55e', locked: true },
          { id: 'p1', type: 'PROBE', x: 420, y: 280, label: 'Q1', color: '#f59e0b', locked: true },
          { id: 'p2', type: 'PROBE', x: 600, y: 280, label: 'Q2', color: '#e879f9', locked: true },
        ],
        wires: [
          { fromId: 'in_d', fromPin: 'OUT', toId: 'd0', toPin: 'D' },
          { fromId: 'clk', fromPin: 'CLK', toId: 'nc1', toPin: 'IN' },
          { fromId: 'nc1', fromPin: 'OUT', toId: 'd0', toPin: 'CLK' },
          { fromId: 'nc1', fromPin: 'OUT', toId: 'nc2', toPin: 'IN' },
          { fromId: 'nc2', fromPin: 'OUT', toId: 'd1', toPin: 'CLK' },
          { fromId: 'nc2', fromPin: 'OUT', toId: 'd2', toPin: 'CLK' },
          { fromId: 'd0', fromPin: 'Q', toId: 'nq0', toPin: 'IN' },
          { fromId: 'nq0', fromPin: 'OUT', toId: 'd1', toPin: 'D' },
          { fromId: 'nq0', fromPin: 'OUT', toId: 'p0', toPin: 'IN' },
          { fromId: 'd1', fromPin: 'Q', toId: 'nq1', toPin: 'IN' },
          { fromId: 'nq1', fromPin: 'OUT', toId: 'd2', toPin: 'D' },
          { fromId: 'nq1', fromPin: 'OUT', toId: 'p1', toPin: 'IN' },
          { fromId: 'd2', fromPin: 'Q', toId: 'p2', toPin: 'IN' },
        ],
      },
      verify: circuit => {
        const test = Engine.cloneCircuit(circuit);
        const din = findByLabel(test, 'INPUT', 'D_IN');
        const clk = test.components.find(c => c.type === 'CLOCK');
        const p0 = findByLabel(test, 'PROBE', 'Q0');
        const p1 = findByLabel(test, 'PROBE', 'Q1');
        const p2 = findByLabel(test, 'PROBE', 'Q2');
        if (!din || !clk || !p0 || !p1 || !p2) {
          return { passed: false, message: 'Verifică existența intrării D_IN, a ceasului CLK și a sondelor Q0, Q1, Q2.' };
        }
        Engine.resetCircuitState(test);
        const inputs = [1, 0, 1, 0, 0];
        const expected = [
          [1, 0, 0],
          [0, 1, 0],
          [1, 0, 1],
          [0, 1, 0],
          [0, 0, 1],
        ];
        for (let i = 0; i < inputs.length; i++) {
          din.state.value = inputs[i];
          Engine.evaluate(test);
          Engine.stepFullClock(test);
          const got = [p0.state.value ? 1 : 0, p1.state.value ? 1 : 0, p2.state.value ? 1 : 0];
          if (got[0] !== expected[i][0] || got[1] !== expected[i][1] || got[2] !== expected[i][2]) {
            return {
              passed: false,
              message: `După tactul ${i + 1} (D_IN=${inputs[i]}): (Q0,Q1,Q2) = (${got.join(',')}), dar trebuia (${expected[i].join(',')}).`,
            };
          }
        }
        return { passed: true, message: 'Perfect! Semnalul 1,0,1 s-a propagat sincron prin toate cele 3 etaje ale registrului!' };
      },
    },
  ];

  // =========================================================================
  // 3. BANCĂ DE TESTE EXAMEN AOC (20 ÎNTREBĂRI)
  // =========================================================================
  const EXAM_QUESTIONS = [
    {
      id: 'q1',
      topic: 'Bistabili JK',
      question: 'Ce face un bistabil JK pe frontul activ de ceas atunci când intrările sunt J = 1 și K = 1?',
      options: [
        'Comută (Toggle): Q(t+1) = Q̄(t)',
        'Păstrează starea anterioară: Q(t+1) = Q(t)',
        'Intră în stare interzisă (nedeterminată)',
        'Se resetează forțat la Q = 0',
      ],
      correct: 0,
      explanation: 'Spre deosebire de bistabilul SR (unde S=1, R=1 este stare interzisă), la bistabilul JK combinația J=1, K=1 inversează ieșirea (Toggle), motiv pentru care este ideal pentru contoare.',
    },
    {
      id: 'q2',
      topic: 'Bistabili SR',
      question: 'Pentru un bistabil SR sincron, care combinație de intrări (S, R) reprezintă starea interzisă?',
      options: ['S = 0, R = 0', 'S = 0, R = 1', 'S = 1, R = 0', 'S = 1, R = 1'],
      correct: 3,
      explanation: 'S = 1, R = 1 încearcă simultan să seteze și să reseteze bistabilul, ducând la o stare ambiguă la eliberarea intrărilor.',
    },
    {
      id: 'q3',
      topic: 'Tabele de excitație',
      question: 'Ce valori (J, K) trebuie aplicate unui bistabil JK pentru a realiza tranziția de stare Q: 0 → 1?',
      options: ['J = 1, K = X (indiferent)', 'J = 0, K = X', 'J = X, K = 1', 'J = X, K = 0'],
      correct: 0,
      explanation: 'Din Q = 0 putem ajunge în Q = 1 fie prin Set (J=1, K=0), fie prin Toggle (J=1, K=1). Deci J = 1 și K = X.',
    },
    {
      id: 'q4',
      topic: 'Tabele de excitație',
      question: 'Ce valori (J, K) sunt necesare pentru tranziția Q: 1 → 1 (menținere în 1) la un bistabil JK?',
      options: ['J = X, K = 0', 'J = 1, K = X', 'J = 0, K = 0 obligatoriu', 'J = X, K = 1'],
      correct: 0,
      explanation: 'Pentru a rămâne în 1, putem folosi Hold (0,0) sau Set (1,0) — deci K trebuie să fie 0, iar J este indiferent (X).',
    },
    {
      id: 'q5',
      topic: 'Bistabili D și T',
      question: 'Cum transformi un bistabil D într-un bistabil T cu T = 1 (divizor de frecvență cu 2)?',
      options: [
        'Conectezi ieșirea negată Q̄ direct la intrarea D',
        'Conectezi ieșirea Q direct la intrarea D',
        'Conectezi intrarea D la VCC (1)',
        'Conectezi ceasul CLK la intrarea D',
      ],
      correct: 0,
      explanation: 'Dacă D = Q̄, atunci la fiecare front crescător Q(t+1) = D = Q̄(t), deci ieșirea comută la fiecare tact și împarte frecvența la 2.',
    },
    {
      id: 'q6',
      topic: 'Contoare & Frecvență',
      question: 'Un contor binar asincron pe 4 biți este alimentat cu un ceas de frecvență f = 16 kHz. Ce frecvență apare pe osciloscop la ieșirea celui mai semnificativ bit (Q3)?',
      options: ['1 kHz', '2 kHz', '4 kHz', '8 kHz'],
      correct: 0,
      explanation: 'Fiecare etaj împarte frecvența la 2: Q0 = 8 kHz, Q1 = 4 kHz, Q2 = 2 kHz, Q3 = 16 kHz / 2⁴ = 1 kHz.',
    },
    {
      id: 'q7',
      topic: 'Contoare Modulo-N',
      question: 'Câți bistabili sunt necesari (minim) pentru a construi un contor Modulo-12 (numără 0..11)?',
      options: ['4 bistabili', '3 bistabili', '6 bistabili', '12 bistabili'],
      correct: 0,
      explanation: 'Trebuie 2ⁿ ≥ 12. Cu 3 bistabili avem doar 2³ = 8 stări; cu 4 bistabili avem 2⁴ = 16 ≥ 12 stări (resetând la starea 12 = 1100₂).',
    },
    {
      id: 'q8',
      topic: 'Contoare Modulo-N',
      question: 'Pentru a transforma un contor binar pe 4 biți (Q3 Q2 Q1 Q0) într-un contor Modulo-10 (BCD 0..9) cu reset asincron activ pe 1, ce ieșiri conectezi la poarta AND care comandă CLR?',
      options: ['Q3 și Q1 (deoarece 10₁₀ = 1010₂)', 'Q3 și Q0 (deoarece 9₁₀ = 1001₂)', 'Q2 și Q1', 'Q3, Q2 și Q0'],
      correct: 0,
      explanation: 'Ultima stare validă este 9 (1001₂). Prima stare care trebuie să declanșeze resetul instantaneu la 0 este 10 = 1010₂, unde Q3 = 1 și Q1 = 1.',
    },
    {
      id: 'q9',
      topic: 'Contoare sincrone vs. asincrone',
      question: 'Care este principalul dezavantaj al unui contor asincron (ripple counter) față de unul sincron?',
      options: [
        'Întârzierea cumulată de propagare prin etaje (glitch-uri la frecvențe mari)',
        'Necesită mai multe porți logice suplimentare între bistabili',
        'Nu poate număra descrescător',
        'Consumă de 4 ori mai mulți bistabili',
      ],
      correct: 0,
      explanation: 'În contorul asincron fiecare bistabil așteaptă comutarea celui anterior (Q̄ → CLK), deci întârzierile t_pd se adună: N · t_pd.',
    },
    {
      id: 'q10',
      topic: 'Contor sincron',
      question: 'Într-un contor sincron crescător pe 3 biți cu bistabili T (toți pe același CLK), care sunt expresiile corecte pentru T0, T1, T2?',
      options: [
        'T0 = 1, T1 = Q0, T2 = Q0 · Q1',
        'T0 = 1, T1 = 1, T2 = 1',
        'T0 = Q0, T1 = Q1, T2 = Q2',
        'T0 = 1, T1 = Q0 + Q1, T2 = Q1',
      ],
      correct: 0,
      explanation: 'Bitul k comută doar atunci când toți biții mai puțin semnificativi (0..k-1) sunt 1: deci T0 = 1, T1 = Q0, T2 = Q0 · Q1.',
    },
    {
      id: 'q11',
      topic: 'Registre de deplasare',
      question: 'Un registru de deplasare SIPO pe 4 biți (inițial 0000) primește serial secvența 1, 0, 1, 1 (primul bit intrat este 1). Ce valoare se află în (Q0, Q1, Q2, Q3) după 4 tacte?',
      options: ['(1, 1, 0, 1)', '(1, 0, 1, 1)', '(0, 1, 1, 1)', '(1, 1, 1, 0)'],
      correct: 0,
      explanation: 'Tact 1: (1,0,0,0) → Tact 2: (0,1,0,0) → Tact 3: (1,0,1,0) → Tact 4: (1,1,0,1). Primul bit a ajuns în Q3!',
    },
    {
      id: 'q12',
      topic: 'Porți universale & De Morgan',
      question: 'Conform legii lui De Morgan, expresia NOT(A AND B) este echivalentă cu:',
      options: ['(NOT A) OR (NOT B)', '(NOT A) AND (NOT B)', 'A XOR B', 'A OR B'],
      correct: 0,
      explanation: 'Legile lui De Morgan: (A · B)̄ = Ā + B̄ și (A + B)̄ = Ā · B̄.',
    },
    {
      id: 'q13',
      topic: 'Sumatoare',
      question: 'Pentru un sumator complet (Full Adder) cu A = 1, B = 1 și Cin = 1, care sunt valorile ieșirilor (S, Cout)?',
      options: ['S = 1, Cout = 1', 'S = 0, Cout = 1', 'S = 1, Cout = 0', 'S = 0, Cout = 0'],
      correct: 0,
      explanation: '1 + 1 + 1 = 3₁₀ = 11₂, deci bitul de sumă S = 1 și transportul Cout = 1.',
    },
    {
      id: 'q14',
      topic: 'Multiplexoare',
      question: 'Câte linii de selecție (adrese) are un multiplexor 16:1?',
      options: ['4 linii de selecție', '3 linii de selecție', '8 linii de selecție', '16 linii de selecție'],
      correct: 0,
      explanation: 'Un MUX cu 2ⁿ intrări de date are n linii de selecție: 16 = 2⁴ → 4 linii de selecție.',
    },
    {
      id: 'q15',
      topic: 'Sisteme de numerație & C2',
      question: 'Cum se reprezintă numărul negativ -18₁₀ în complement față de 2 (C2) pe 8 biți?',
      options: ['11101110', '10010010', '11101101', '00010010'],
      correct: 0,
      explanation: '+18 = 00010010 → complement față de 1 (inversare biți): 11101101 → +1 = 11101110.',
    },
    {
      id: 'q16',
      topic: 'Overflow în C2',
      question: 'Când apare depășire (Overflow) la adunarea a două numere cu semn în complement față de 2?',
      options: [
        'Când adunăm două numere cu același semn și rezultatul are semnul opus',
        'Ori de câte ori Carry-out din bitul de semn este 1',
        'Când adunăm un număr pozitiv cu unul negativ',
        'Niciodată pe 8 biți',
      ],
      correct: 0,
      explanation: 'Overflow în C2 apare exact când Cin(MSB) ≠ Cout(MSB), adică adunarea a două numere pozitive dă rezultat negativ sau a două negative dă rezultat pozitiv.',
    },
    {
      id: 'q17',
      topic: 'IEEE 754 (32 biți)',
      question: 'Cum sunt împărțiți cei 32 de biți ai unui număr în virgulă mobilă IEEE 754 simplă precizie?',
      options: [
        '1 bit semn, 8 biți exponent (bias 127), 23 biți mantisă',
        '1 bit semn, 11 biți exponent, 20 biți mantisă',
        '2 biți semn, 8 biți exponent, 22 biți mantisă',
        '1 bit semn, 7 biți exponent (bias 63), 24 biți mantisă',
      ],
      correct: 0,
      explanation: 'IEEE 754 single precision (float, 32 biți): 1 (S) + 8 (E, bias = 127) + 23 (M) = 32 biți.',
    },
    {
      id: 'q18',
      topic: 'Hărți Karnaugh',
      question: 'Într-o hartă Karnaugh cu 4 variabile, un grup (cerc) valid de 8 celule de „1” elimină câte variabile din termenul rezultat?',
      options: ['3 variabile (rămâne 1 singur literal)', '2 variabile', '4 variabile', '1 variabilă'],
      correct: 0,
      explanation: 'Un grup de 2ᵏ celule elimină k variabile: 8 = 2³ → elimină 3 variabile din 4, lăsând un singur literal.',
    },
    {
      id: 'q19',
      topic: 'Memorie & Adresare',
      question: 'Câte linii de adresă sunt necesare pentru a adresa direct o memorie RAM de 64 KB (adresabilă la octet)?',
      options: ['16 linii de adresă', '14 linii de adresă', '18 linii de adresă', '32 linii de adresă'],
      correct: 0,
      explanation: '64 KB = 64 × 1024 = 2⁶ × 2¹⁰ = 2¹⁶ octeți → sunt necesare exact 16 linii de adresă.',
    },
    {
      id: 'q20',
      topic: 'Memorie Cache',
      question: 'O adresă pe 32 de biți accesează un cache direct-mapped cu 256 de linii și blocuri de 16 octeți. Cum se împart biții (Tag / Index / Offset)?',
      options: [
        'Tag = 20 biți, Index = 8 biți, Offset = 4 biți',
        'Tag = 22 biți, Index = 6 biți, Offset = 4 biți',
        'Tag = 16 biți, Index = 8 biți, Offset = 8 biți',
        'Tag = 24 biți, Index = 4 biți, Offset = 4 biți',
      ],
      correct: 0,
      explanation: 'Offset = log₂(16) = 4 biți; Index = log₂(256) = 8 biți; Tag = 32 − 8 − 4 = 20 biți.',
    },
  ];

  return {
    PRESETS,
    LABS,
    EXAM_QUESTIONS,
  };
});
