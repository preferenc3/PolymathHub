const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../frontend/aoc/aoc-engine.js');
const Content = require('../frontend/aoc/aoc-presets-and-labs.js');

test('all 6 presets load, simulate, and produce expected digital behavior', () => {
  // 1. Ripple 3-bit counter counts 0..7..0
  const ripple = Engine.loadCircuit(Content.PRESETS.find(p => p.id === 'ripple-3bit').circuit);
  const readSeg = c => c.components.find(x => x.type === 'SEG7').state.digit;
  const seqRipple = [readSeg(ripple)];
  for (let i = 0; i < 8; i++) {
    Engine.stepFullClock(ripple);
    seqRipple.push(readSeg(ripple));
  }
  assert.deepEqual(seqRipple, [0, 1, 2, 3, 4, 5, 6, 7, 0]);

  // 2. Sync 3-bit counter counts 0..7..0
  const sync = Engine.loadCircuit(Content.PRESETS.find(p => p.id === 'sync-3bit').circuit);
  const seqSync = [readSeg(sync)];
  for (let i = 0; i < 8; i++) {
    Engine.stepFullClock(sync);
    seqSync.push(readSeg(sync));
  }
  assert.deepEqual(seqSync, [0, 1, 2, 3, 4, 5, 6, 7, 0]);

  // 3. Mod-10 BCD counter counts 0..9..0..1
  const bcd = Engine.loadCircuit(Content.PRESETS.find(p => p.id === 'mod10-bcd').circuit);
  const seqBcd = [readSeg(bcd)];
  for (let i = 0; i < 11; i++) {
    Engine.stepFullClock(bcd);
    seqBcd.push(readSeg(bcd));
  }
  assert.deepEqual(seqBcd, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1]);

  // 4. 4-bit shift register shifts bit through Q0..Q3
  const shift = Engine.loadCircuit(Content.PRESETS.find(p => p.id === 'shift-4bit').circuit);
  const readProbes = c => ['Q0', 'Q1', 'Q2', 'Q3'].map(l => c.components.find(x => x.label === l).state.value);
  const din = shift.components.find(x => x.label === 'D_IN');
  din.state.value = 1;
  Engine.evaluate(shift);
  Engine.stepFullClock(shift);
  assert.deepEqual(readProbes(shift), [1, 0, 0, 0]);
  din.state.value = 0;
  Engine.evaluate(shift);
  Engine.stepFullClock(shift);
  assert.deepEqual(readProbes(shift), [0, 1, 0, 0]);
  Engine.stepFullClock(shift);
  assert.deepEqual(readProbes(shift), [0, 0, 1, 0]);
  Engine.stepFullClock(shift);
  assert.deepEqual(readProbes(shift), [0, 0, 0, 1]);

  // 5. Full adder preset: 1 + 1 + 0 = S=0, Cout=1
  const fa = Engine.loadCircuit(Content.PRESETS.find(p => p.id === 'full-adder').circuit);
  assert.equal(fa.components.find(x => x.label === 'S').state.value, 0);
  assert.equal(fa.components.find(x => x.label === 'Cout').state.value, 1);

  // 6. CNT4 reversible counts UP then DOWN
  const rev = Engine.loadCircuit(Content.PRESETS.find(p => p.id === 'cnt4-reversible').circuit);
  Engine.stepFullClock(rev);
  Engine.stepFullClock(rev);
  assert.equal(readSeg(rev), 2);
  rev.components.find(x => x.label === 'UP/DN').state.value = 0;
  Engine.evaluate(rev);
  Engine.stepFullClock(rev);
  assert.equal(readSeg(rev), 1);
});

test('all 8 graded AOC labs pass on reference solution and reject unfinished starter', () => {
  assert.equal(Content.LABS.length, 8);
  for (const lab of Content.LABS) {
    const starter = Engine.loadCircuit(lab.starter);
    const failRes = lab.verify(starter, Engine);
    assert.equal(failRes.passed, false, `Starter should fail for ${lab.id}`);

    const sol = Engine.loadCircuit(lab.solution);
    const passRes = lab.verify(sol, Engine);
    assert.equal(passRes.passed, true, `Solution failed for ${lab.id}: ${passRes.message}`);
  }
});

test('splitWireWithNode preserves electrical connectivity', () => {
  const c = Engine.createCircuit();
  const inp = Engine.addComponent(c, 'INPUT', 40, 40, { state: { value: 1 } });
  const led = Engine.addComponent(c, 'LED', 240, 40);
  const w = Engine.addWire(c, inp.id, 'OUT', led.id, 'IN');
  Engine.evaluate(c);
  assert.equal(led.state.value, 1);

  const node = Engine.splitWireWithNode(c, w.id, 140, 60);
  assert.ok(node);
  Engine.evaluate(c);
  assert.equal(led.state.value, 1);

  inp.state.value = 0;
  Engine.evaluate(c);
  assert.equal(led.state.value, 0);
});

test('exam bank has 20 valid questions', () => {
  assert.equal(Content.EXAM_QUESTIONS.length, 20);
  for (const q of Content.EXAM_QUESTIONS) {
    assert.ok(q.question && q.options.length === 4);
    assert.ok(q.correct >= 0 && q.correct < 4);
    assert.ok(q.explanation);
  }
});

test('all 7 logic gates, FULL_ADDER, MUX4, and DEC24 match exact truth tables', () => {
  // NOT
  {
    const c = Engine.createCircuit();
    const a = Engine.addComponent(c, 'INPUT', 0, 0);
    const g = Engine.addComponent(c, 'NOT', 80, 0);
    const out = Engine.addComponent(c, 'LED', 180, 0);
    Engine.addWire(c, a.id, 'OUT', g.id, 'A');
    Engine.addWire(c, g.id, 'Y', out.id, 'IN');
    for (const v of [0, 1]) {
      a.state.value = v;
      Engine.evaluate(c);
      assert.equal(out.state.value, v ? 0 : 1);
    }
  }

  // 2-input gates
  const gateFns = {
    AND: (a, b) => a & b,
    OR: (a, b) => a | b,
    NAND: (a, b) => (a & b) ? 0 : 1,
    NOR: (a, b) => (a | b) ? 0 : 1,
    XOR: (a, b) => a ^ b,
    XNOR: (a, b) => (a ^ b) ? 0 : 1,
  };
  for (const [type, fn] of Object.entries(gateFns)) {
    const c = Engine.createCircuit();
    const a = Engine.addComponent(c, 'INPUT', 0, 0);
    const b = Engine.addComponent(c, 'INPUT', 0, 60);
    const g = Engine.addComponent(c, type, 100, 20);
    const out = Engine.addComponent(c, 'LED', 220, 20);
    Engine.addWire(c, a.id, 'OUT', g.id, 'A');
    Engine.addWire(c, b.id, 'OUT', g.id, 'B');
    Engine.addWire(c, g.id, 'Y', out.id, 'IN');
    for (const av of [0, 1]) {
      for (const bv of [0, 1]) {
        a.state.value = av; b.state.value = bv;
        Engine.evaluate(c);
        assert.equal(out.state.value, fn(av, bv), `${type}(${av},${bv})`);
      }
    }
  }

  // FULL_ADDER all 8 combos
  {
    const c = Engine.createCircuit();
    const a = Engine.addComponent(c, 'INPUT', 0, 0);
    const b = Engine.addComponent(c, 'INPUT', 0, 40);
    const cin = Engine.addComponent(c, 'INPUT', 0, 80);
    const fa = Engine.addComponent(c, 'FULL_ADDER', 120, 0);
    const sLed = Engine.addComponent(c, 'LED', 260, 0);
    const cLed = Engine.addComponent(c, 'LED', 260, 60);
    Engine.addWire(c, a.id, 'OUT', fa.id, 'A');
    Engine.addWire(c, b.id, 'OUT', fa.id, 'B');
    Engine.addWire(c, cin.id, 'OUT', fa.id, 'Cin');
    Engine.addWire(c, fa.id, 'S', sLed.id, 'IN');
    Engine.addWire(c, fa.id, 'Cout', cLed.id, 'IN');
    for (let m = 0; m < 8; m++) {
      const av = (m >> 2) & 1, bv = (m >> 1) & 1, cv = m & 1;
      a.state.value = av; b.state.value = bv; cin.state.value = cv;
      Engine.evaluate(c);
      assert.equal(sLed.state.value, (av + bv + cv) & 1);
      assert.equal(cLed.state.value, (av + bv + cv) >= 2 ? 1 : 0);
    }
  }

  // MUX4
  {
    const c = Engine.createCircuit();
    const d = [0, 1, 2, 3].map(i => Engine.addComponent(c, 'INPUT', 0, i * 40));
    const s0 = Engine.addComponent(c, 'INPUT', 0, 160);
    const s1 = Engine.addComponent(c, 'INPUT', 0, 200);
    const mux = Engine.addComponent(c, 'MUX4', 120, 0);
    const y = Engine.addComponent(c, 'LED', 260, 60);
    d.forEach((inp, i) => Engine.addWire(c, inp.id, 'OUT', mux.id, 'D' + i));
    Engine.addWire(c, s0.id, 'OUT', mux.id, 'S0');
    Engine.addWire(c, s1.id, 'OUT', mux.id, 'S1');
    Engine.addWire(c, mux.id, 'Y', y.id, 'IN');
    for (let sel = 0; sel < 4; sel++) {
      d.forEach((inp, i) => { inp.state.value = i === sel ? 1 : 0; });
      s0.state.value = sel & 1;
      s1.state.value = (sel >> 1) & 1;
      Engine.evaluate(c);
      assert.equal(y.state.value, 1, `MUX4 sel=${sel}`);
      d[sel].state.value = 0;
      Engine.evaluate(c);
      assert.equal(y.state.value, 0, `MUX4 sel=${sel} low`);
    }
  }

  // DEC24
  {
    const c = Engine.createCircuit();
    const a0 = Engine.addComponent(c, 'INPUT', 0, 0);
    const a1 = Engine.addComponent(c, 'INPUT', 0, 40);
    const en = Engine.addComponent(c, 'INPUT', 0, 80, { state: { value: 1 } });
    const dec = Engine.addComponent(c, 'DEC24', 120, 0);
    const ys = [0, 1, 2, 3].map(i => Engine.addComponent(c, 'LED', 260, i * 40));
    Engine.addWire(c, a0.id, 'OUT', dec.id, 'A0');
    Engine.addWire(c, a1.id, 'OUT', dec.id, 'A1');
    Engine.addWire(c, en.id, 'OUT', dec.id, 'EN');
    ys.forEach((led, i) => Engine.addWire(c, dec.id, 'Y' + i, led.id, 'IN'));
    for (let idx = 0; idx < 4; idx++) {
      en.state.value = 1; a0.state.value = idx & 1; a1.state.value = (idx >> 1) & 1;
      Engine.evaluate(c);
      assert.deepEqual(ys.map(l => l.state.value), [0, 1, 2, 3].map(i => i === idx ? 1 : 0));
    }
    en.state.value = 0;
    Engine.evaluate(c);
    assert.deepEqual(ys.map(l => l.state.value), [0, 0, 0, 0]);
  }
});

test('all 4 flip-flops (SR, D, JK, T) satisfy textbook edge, async PRE/CLR, and SR invalid retention', () => {
  // FF_SR: Set, Hold, Reset, Invalid (1,1 -> Q=0, QN=0), Hold retains invalid, Set recovers
  {
    const c = Engine.createCircuit();
    const s = Engine.addComponent(c, 'INPUT', 0, 0);
    const clk = Engine.addComponent(c, 'CLOCK', 0, 40);
    const r = Engine.addComponent(c, 'INPUT', 0, 80);
    const ff = Engine.addComponent(c, 'FF_SR', 120, 0);
    const q = Engine.addComponent(c, 'LED', 260, 0);
    const qn = Engine.addComponent(c, 'LED', 260, 60);
    Engine.addWire(c, s.id, 'OUT', ff.id, 'S');
    Engine.addWire(c, clk.id, 'CLK', ff.id, 'CLK');
    Engine.addWire(c, r.id, 'OUT', ff.id, 'R');
    Engine.addWire(c, ff.id, 'Q', q.id, 'IN');
    Engine.addWire(c, ff.id, 'QN', qn.id, 'IN');

    // Set (1,0)
    s.state.value = 1; r.state.value = 0; Engine.stepFullClock(c);
    assert.deepEqual([q.state.value, qn.state.value, ff.state.invalid], [1, 0, false]);
    // Hold (0,0)
    s.state.value = 0; r.state.value = 0; Engine.stepFullClock(c);
    assert.deepEqual([q.state.value, qn.state.value, ff.state.invalid], [1, 0, false]);
    // Reset (0,1)
    s.state.value = 0; r.state.value = 1; Engine.stepFullClock(c);
    assert.deepEqual([q.state.value, qn.state.value, ff.state.invalid], [0, 1, false]);
    // Invalid (1,1) -> Q=0, QN=0, invalid=true
    s.state.value = 1; r.state.value = 1; Engine.stepFullClock(c);
    assert.deepEqual([q.state.value, qn.state.value, ff.state.invalid], [0, 0, true]);
    // Hold (0,0) retains invalid state until resolved
    s.state.value = 0; r.state.value = 0; Engine.stepFullClock(c);
    assert.deepEqual([q.state.value, qn.state.value, ff.state.invalid], [0, 0, true]);
    // Set (1,0) resolves invalid state
    s.state.value = 1; r.state.value = 0; Engine.stepFullClock(c);
    assert.deepEqual([q.state.value, qn.state.value, ff.state.invalid], [1, 0, false]);
  }

  // FF_D: edge-triggered latch + async PRE / CLR (CLR priority over PRE)
  {
    const c = Engine.createCircuit();
    const d = Engine.addComponent(c, 'INPUT', 0, 0);
    const clk = Engine.addComponent(c, 'INPUT', 0, 40);
    const pre = Engine.addComponent(c, 'INPUT', 0, 80);
    const clr = Engine.addComponent(c, 'INPUT', 0, 120);
    const ff = Engine.addComponent(c, 'FF_D', 120, 0);
    Engine.addWire(c, d.id, 'OUT', ff.id, 'D');
    Engine.addWire(c, clk.id, 'OUT', ff.id, 'CLK');
    Engine.addWire(c, pre.id, 'OUT', ff.id, 'PRE');
    Engine.addWire(c, clr.id, 'OUT', ff.id, 'CLR');

    // Async PRE sets Q=1 without clock edge
    pre.state.value = 1; Engine.evaluate(c);
    assert.equal(ff.state.q, 1);
    // Async CLR overrides PRE -> Q=0
    clr.state.value = 1; Engine.evaluate(c);
    assert.equal(ff.state.q, 0);
    pre.state.value = 0; clr.state.value = 0; Engine.evaluate(c);
    // Changing D while CLK=0 does not change Q
    d.state.value = 1; Engine.evaluate(c);
    assert.equal(ff.state.q, 0);
    // Rising edge CLK 0->1 latches D=1
    clk.state.value = 1; Engine.evaluate(c);
    assert.equal(ff.state.q, 1);
    // Changing D while CLK stays 1 does NOT change Q (edge-triggered, not transparent!)
    d.state.value = 0; Engine.evaluate(c);
    assert.equal(ff.state.q, 1);
    // Falling edge CLK 1->0 does NOT latch D=0
    clk.state.value = 0; Engine.evaluate(c);
    assert.equal(ff.state.q, 1);
    // Next rising edge latches D=0
    clk.state.value = 1; Engine.evaluate(c);
    assert.equal(ff.state.q, 0);
  }

  // FF_JK: 00 hold, 10 set, 01 reset, 11 toggle, async CLR
  {
    const c = Engine.createCircuit();
    const j = Engine.addComponent(c, 'INPUT', 0, 0);
    const clk = Engine.addComponent(c, 'CLOCK', 0, 40);
    const k = Engine.addComponent(c, 'INPUT', 0, 80);
    const clr = Engine.addComponent(c, 'INPUT', 0, 120);
    const ff = Engine.addComponent(c, 'FF_JK', 120, 0);
    Engine.addWire(c, j.id, 'OUT', ff.id, 'J');
    Engine.addWire(c, clk.id, 'CLK', ff.id, 'CLK');
    Engine.addWire(c, k.id, 'OUT', ff.id, 'K');
    Engine.addWire(c, clr.id, 'OUT', ff.id, 'CLR');

    j.state.value = 1; k.state.value = 0; Engine.stepFullClock(c); assert.equal(ff.state.q, 1);
    j.state.value = 0; k.state.value = 0; Engine.stepFullClock(c); assert.equal(ff.state.q, 1);
    j.state.value = 1; k.state.value = 1; Engine.stepFullClock(c); assert.equal(ff.state.q, 0);
    Engine.stepFullClock(c); assert.equal(ff.state.q, 1);
    j.state.value = 0; k.state.value = 1; Engine.stepFullClock(c); assert.equal(ff.state.q, 0);
    j.state.value = 1; k.state.value = 0; Engine.stepFullClock(c); assert.equal(ff.state.q, 1);
    clr.state.value = 1; Engine.evaluate(c); assert.equal(ff.state.q, 0);
  }

  // FF_T: T=0 hold, T=1 toggle, async CLR
  {
    const c = Engine.createCircuit();
    const t = Engine.addComponent(c, 'INPUT', 0, 0);
    const clk = Engine.addComponent(c, 'CLOCK', 0, 40);
    const clr = Engine.addComponent(c, 'INPUT', 0, 80);
    const ff = Engine.addComponent(c, 'FF_T', 120, 0);
    Engine.addWire(c, t.id, 'OUT', ff.id, 'T');
    Engine.addWire(c, clk.id, 'CLK', ff.id, 'CLK');
    Engine.addWire(c, clr.id, 'OUT', ff.id, 'CLR');

    t.state.value = 0; Engine.stepFullClock(c); assert.equal(ff.state.q, 0);
    t.state.value = 1; Engine.stepFullClock(c); assert.equal(ff.state.q, 1);
    t.state.value = 0; Engine.stepFullClock(c); assert.equal(ff.state.q, 1);
    clr.state.value = 1; Engine.evaluate(c); assert.equal(ff.state.q, 0);
  }
});

test('interactive step-by-step wiring does not fire spurious clock edges on ripple counter', () => {
  const c = Engine.createCircuit();
  const clk = Engine.addComponent(c, 'CLOCK', 0, 0);
  const vcc = Engine.addComponent(c, 'VCC', 0, 40);
  const ff0 = Engine.addComponent(c, 'FF_T', 100, 0);
  const ff1 = Engine.addComponent(c, 'FF_T', 200, 0);
  Engine.evaluate(c);
  Engine.addWire(c, vcc.id, 'OUT', ff0.id, 'T'); Engine.evaluate(c);
  Engine.addWire(c, vcc.id, 'OUT', ff1.id, 'T'); Engine.evaluate(c);
  Engine.addWire(c, clk.id, 'CLK', ff0.id, 'CLK'); Engine.evaluate(c);
  // Wiring FF0.QN (already 1!) to FF1.CLK must NOT falsely toggle FF1!
  Engine.addWire(c, ff0.id, 'QN', ff1.id, 'CLK'); Engine.evaluate(c);
  assert.equal(ff0.state.q, 0);
  assert.equal(ff1.state.q, 0);

  const seq = [];
  for (let i = 0; i < 4; i++) {
    Engine.stepFullClock(c);
    seq.push(ff0.state.q | (ff1.state.q << 1));
  }
  assert.deepEqual(seq, [1, 2, 3, 0]);
});

test('complex sequential circuits: 4-FF JK Ripple Mod-10, asymmetric-delay Mod-6, Johnson 4-bit, NOR SR Latch', () => {
  // 1. Textbook 4-FF JK Ripple Mod-10 BCD counter
  {
    const comps = [
      { id: 'clk', type: 'CLOCK', x: 0, y: 0 },
      { id: 'vcc', type: 'VCC', x: 0, y: 40 },
      { id: 'ff0', type: 'FF_JK', x: 100, y: 0 },
      { id: 'ff1', type: 'FF_JK', x: 200, y: 0 },
      { id: 'ff2', type: 'FF_JK', x: 300, y: 0 },
      { id: 'ff3', type: 'FF_JK', x: 400, y: 0 },
      { id: 'and10', type: 'AND', x: 200, y: 200 },
    ];
    const wires = [];
    for (const ff of ['ff0', 'ff1', 'ff2', 'ff3']) {
      wires.push({ fromId: 'vcc', fromPin: 'OUT', toId: ff, toPin: 'J' });
      wires.push({ fromId: 'vcc', fromPin: 'OUT', toId: ff, toPin: 'K' });
      wires.push({ fromId: 'and10', fromPin: 'Y', toId: ff, toPin: 'CLR' });
    }
    wires.push({ fromId: 'clk', fromPin: 'CLK', toId: 'ff0', toPin: 'CLK' });
    wires.push({ fromId: 'ff0', fromPin: 'QN', toId: 'ff1', toPin: 'CLK' });
    wires.push({ fromId: 'ff1', fromPin: 'QN', toId: 'ff2', toPin: 'CLK' });
    wires.push({ fromId: 'ff2', fromPin: 'QN', toId: 'ff3', toPin: 'CLK' });
    wires.push({ fromId: 'ff1', fromPin: 'Q', toId: 'and10', toPin: 'A' });
    wires.push({ fromId: 'ff3', fromPin: 'Q', toId: 'and10', toPin: 'B' });
    const c = Engine.loadCircuit({ components: comps, wires });
    const seq = [];
    for (let i = 0; i < 12; i++) {
      seq.push(['ff0', 'ff1', 'ff2', 'ff3'].reduce((acc, id, idx) => acc | (c.components.find(x => x.id === id).state.q << idx), 0));
      Engine.stepFullClock(c);
    }
    assert.deepEqual(seq, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1]);
  }

  // 2. Modulo-6 with asymmetric gate delay (OR(and6.Y, GND)) on CLR branch
  {
    const c = Engine.loadCircuit({
      components: [
        { id: 'clk', type: 'CLOCK', x: 0, y: 0 },
        { id: 'vcc', type: 'VCC', x: 0, y: 40 },
        { id: 'gnd', type: 'GND', x: 0, y: 80 },
        { id: 'ff0', type: 'FF_T', x: 100, y: 0 },
        { id: 'ff1', type: 'FF_T', x: 200, y: 0 },
        { id: 'ff2', type: 'FF_T', x: 300, y: 0 },
        { id: 'and6', type: 'AND', x: 200, y: 200 },
        { id: 'or_buf', type: 'OR', x: 260, y: 200 },
      ],
      wires: [
        { fromId: 'vcc', fromPin: 'OUT', toId: 'ff0', toPin: 'T' },
        { fromId: 'vcc', fromPin: 'OUT', toId: 'ff1', toPin: 'T' },
        { fromId: 'vcc', fromPin: 'OUT', toId: 'ff2', toPin: 'T' },
        { fromId: 'clk', fromPin: 'CLK', toId: 'ff0', toPin: 'CLK' },
        { fromId: 'ff0', fromPin: 'QN', toId: 'ff1', toPin: 'CLK' },
        { fromId: 'ff1', fromPin: 'QN', toId: 'ff2', toPin: 'CLK' },
        { fromId: 'ff1', fromPin: 'Q', toId: 'and6', toPin: 'A' },
        { fromId: 'ff2', fromPin: 'Q', toId: 'and6', toPin: 'B' },
        { fromId: 'and6', fromPin: 'Y', toId: 'ff2', toPin: 'CLR' },
        { fromId: 'and6', fromPin: 'Y', toId: 'or_buf', toPin: 'A' },
        { fromId: 'gnd', fromPin: 'OUT', toId: 'or_buf', toPin: 'B' },
        { fromId: 'or_buf', fromPin: 'Y', toId: 'ff1', toPin: 'CLR' },
        { fromId: 'or_buf', fromPin: 'Y', toId: 'ff0', toPin: 'CLR' },
      ],
    });
    const seq = [];
    for (let i = 0; i < 9; i++) {
      seq.push(['ff0', 'ff1', 'ff2'].reduce((acc, id, idx) => acc | (c.components.find(x => x.id === id).state.q << idx), 0));
      Engine.stepFullClock(c);
    }
    assert.deepEqual(seq, [0, 1, 2, 3, 4, 5, 0, 1, 2]);
  }

  // 3. 4-bit Johnson twisted-ring counter
  {
    const c = Engine.loadCircuit({
      components: [
        { id: 'clk', type: 'CLOCK', x: 0, y: 0 },
        { id: 'd0', type: 'FF_D', x: 100, y: 0 },
        { id: 'd1', type: 'FF_D', x: 200, y: 0 },
        { id: 'd2', type: 'FF_D', x: 300, y: 0 },
        { id: 'd3', type: 'FF_D', x: 400, y: 0 },
      ],
      wires: [
        { fromId: 'clk', fromPin: 'CLK', toId: 'd0', toPin: 'CLK' },
        { fromId: 'clk', fromPin: 'CLK', toId: 'd1', toPin: 'CLK' },
        { fromId: 'clk', fromPin: 'CLK', toId: 'd2', toPin: 'CLK' },
        { fromId: 'clk', fromPin: 'CLK', toId: 'd3', toPin: 'CLK' },
        { fromId: 'd0', fromPin: 'Q', toId: 'd1', toPin: 'D' },
        { fromId: 'd1', fromPin: 'Q', toId: 'd2', toPin: 'D' },
        { fromId: 'd2', fromPin: 'Q', toId: 'd3', toPin: 'D' },
        { fromId: 'd3', fromPin: 'QN', toId: 'd0', toPin: 'D' },
      ],
    });
    const states = [];
    for (let i = 0; i < 9; i++) {
      states.push(['d3', 'd2', 'd1', 'd0'].map(id => c.components.find(x => x.id === id).state.q).join(''));
      Engine.stepFullClock(c);
    }
    assert.deepEqual(states, ['0000', '0001', '0011', '0111', '1111', '1110', '1100', '1000', '0000']);
  }

  // 4. Cross-coupled NOR SR Latch
  {
    const c = Engine.loadCircuit({
      components: [
        { id: 'r', type: 'INPUT', x: 0, y: 0, value: 0 },
        { id: 's', type: 'INPUT', x: 0, y: 100, value: 0 },
        { id: 'norQ', type: 'NOR', x: 120, y: 0 },
        { id: 'norQN', type: 'NOR', x: 120, y: 100 },
        { id: 'q', type: 'PROBE', x: 260, y: 0, label: 'Q' },
        { id: 'qn', type: 'PROBE', x: 260, y: 100, label: 'QN' },
      ],
      wires: [
        { fromId: 'r', fromPin: 'OUT', toId: 'norQ', toPin: 'A' },
        { fromId: 'norQN', fromPin: 'Y', toId: 'norQ', toPin: 'B' },
        { fromId: 'norQ', fromPin: 'Y', toId: 'norQN', toPin: 'A' },
        { fromId: 's', fromPin: 'OUT', toId: 'norQN', toPin: 'B' },
        { fromId: 'norQ', fromPin: 'Y', toId: 'q', toPin: 'IN' },
        { fromId: 'norQN', fromPin: 'Y', toId: 'qn', toPin: 'IN' },
      ],
    });
    const setSR = (sv, rv) => {
      c.components.find(x => x.id === 's').state.value = sv;
      c.components.find(x => x.id === 'r').state.value = rv;
      Engine.evaluate(c);
      return [c.components.find(x => x.id === 'q').state.value, c.components.find(x => x.id === 'qn').state.value];
    };
    assert.deepEqual(setSR(1, 0), [1, 0]);
    assert.deepEqual(setSR(0, 0), [1, 0]);
    assert.deepEqual(setSR(0, 1), [0, 1]);
    assert.deepEqual(setSR(0, 0), [0, 1]);
  }
});
