const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const engine = require('../frontend/sql/db-normalization-engine.js');
const lessonGroups = require('../scripts/lesson-groups.cjs');

test('Evaluarea nr. 1 Ex. 3 computes closure, candidate key AB, redundancies and 1FN violation', () => {
  const attrs = engine.parseAttributes('A, B, C, D, E, F, G, H, I');
  const fds = engine.parseDependencies('AB -> H,I,F; A -> C,D,E; D -> E; B -> F; F -> G', attrs);

  const closure = engine.computeClosure(fds, ['A', 'B']);
  assert.deepEqual([...closure.closure].sort(), attrs);
  assert.ok(closure.steps.length >= 3);

  const nf = engine.checkNormalForm(attrs, fds);
  assert.deepEqual(nf.keys, [['A', 'B']]);
  assert.equal(nf.highestNF, '1FN');
  assert.equal(nf.is2FN, false);

  const minCover = engine.findMinimalCover(fds);
  const removedLabels = minCover.removed.map(item => item.fd);
  assert.ok(removedLabels.some(fd => fd.includes('AB') && fd.includes('F')));
  assert.ok(removedLabels.some(fd => fd === 'A → E'));
});

test('3FN vs FNBC counterexample R(A, B, C) with AB -> C and C -> B', () => {
  const attrs = engine.parseAttributes('A, B, C');
  const fds = engine.parseDependencies('AB -> C; C -> B', attrs);
  const nf = engine.checkNormalForm(attrs, fds);

  const keys = nf.keys.map(k => [...k].sort().join(''));
  assert.deepEqual(keys.sort(), ['AB', 'AC']);
  assert.equal(nf.is2FN, true);
  assert.equal(nf.is3FN, true);
  assert.equal(nf.isBCNF, false);
  assert.equal(nf.highestNF, '3FN');
  assert.equal(nf.violationsBCNF[0].fd, 'C → B');
});

test('Sportiv–Sport–Antrenor multi-char attributes detect 3FN without FNBC', () => {
  const attrs = engine.parseAttributes('Sportiv, Sport, Antrenor');
  const fds = engine.parseDependencies('Sportiv, Sport -> Antrenor; Antrenor -> Sport', attrs);
  const nf = engine.checkNormalForm(attrs, fds);

  assert.equal(nf.keys.length, 2);
  assert.equal(nf.highestNF, '3FN');
  assert.equal(nf.isBCNF, false);
});

test('Already normalized sub-relation R_A(A, C, D) passes FNBC', () => {
  const attrs = engine.parseAttributes('A, C, D');
  const fds = engine.parseDependencies('A -> C, D', attrs);
  const nf = engine.checkNormalForm(attrs, fds);

  assert.deepEqual(nf.keys, [['A']]);
  assert.equal(nf.highestNF, 'FNBC');
  assert.equal(nf.isBCNF, true);
});

test('DB normalization curriculum track loads 8 complete lessons via lesson-groups', () => {
  const context = vm.createContext({});
  const source = fs.readFileSync(path.join(root, 'frontend/curriculum/curriculum-db-normalization.js'), 'utf8');
  const lessons = vm.runInContext(source + '; DB_NORMALIZATION_CURRICULUM;', context);
  assert.equal(lessons.length, 8);

  for (const lesson of lessons) {
    assert.equal(lesson.track, 'Baze de date · 1FN–FNBC');
    assert.ok(lesson.theory && lesson.theory.includes('<'));
    assert.ok(lesson.example);
    assert.ok(lesson.prompt);
    assert.ok(Array.isArray(lesson.acceptedAnswers) && lesson.acceptedAnswers.length >= 1);
    assert.ok(Array.isArray(lesson.matchingPairs) && lesson.matchingPairs.length >= 3);
    assert.ok(lesson.quiz && Array.isArray(lesson.quiz.options) && lesson.quiz.correctIndex >= 0);
  }

  const libraryHtml = fs.readFileSync(path.join(root, 'frontend/pages/library.html'), 'utf8');
  const { groups } = lessonGroups.collect(root, libraryHtml);
  assert.equal(groups.get('Baze de date · 1FN–FNBC')?.length, 8);
});
