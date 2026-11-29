const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../js/state.js'), 'utf8');

function createSave(seed = null) {
  const store = new Map();
  if (seed) store.set('epoch.save.v1', JSON.stringify(seed));
  const localStorage = {
    getItem: key => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, value)
  };
  let clock = 1_800_000_000_000;
  class ClockDate extends Date { static now() { return clock; } }
  const window = {};
  vm.runInNewContext(source, { window, localStorage, Date: ClockDate, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
  window.Save.load();
  return { Save: window.Save, store, advance: ms => { clock += ms; } };
}

test('first daily NEXUS clear awards bounded XP and persists the record', () => {
  const { Save } = createSave();
  const result = Save.completeTrial('2026-11-29', 4, 5, []);
  assert.equal(result.firstClear, true);
  assert.equal(result.xp, 16);
  assert.equal(Save.xp, 16);
  assert.equal(Save.trialRecord('2026-11-29').score, 4);
});

test('a second clear on the same date cannot farm more XP', () => {
  const { Save } = createSave();
  Save.completeTrial('2026-11-29', 2, 5, []);
  const repeat = Save.completeTrial('2026-11-29', 5, 5, []);
  assert.equal(repeat.firstClear, false);
  assert.equal(repeat.xp, 0);
  assert.equal(Save.xp, 8);
});

test('mistakes enter review and a later correct answer masters the concept', () => {
  const { Save } = createSave();
  const wrong = { id:'q1', question:'What is a gradient?', options:['Slope','Dataset'], correct:0, explanation:'A gradient gives local direction and rate of change.', area:'OPTIMIZATION', isCorrect:false };
  Save.recordTrialAnswers([wrong]);
  assert.equal(Save.getTrialStats().reviewCount, 1);
  assert.equal(Save.getTrialReview()[0].misses, 1);
  Save.recordTrialAnswers([{ ...wrong, isCorrect:true }]);
  assert.equal(Save.getTrialStats().reviewCount, 0);
});

test('legacy saves without trial fields migrate safely', () => {
  const { Save } = createSave({ v:1, xp:42, done:{}, obj:{}, badges:[], seen:{}, settings:{sfx:true,music:true,shake:100,flash:100} });
  assert.equal(Save.xp, 42);
  assert.deepEqual(JSON.parse(JSON.stringify(Save.getTrialStats())), { bestScore:0, attempts:0, completedDays:0, reviewCount:0, scheduledCount:0 });
});

test('reviewing a saved mistake marks it mastered without changing XP', () => {
  const { Save } = createSave();
  Save.recordTrialAnswers([{ id:'q2', question:'What is ReLU?', options:['max(0,x)','x²'], correct:0, explanation:'ReLU clips negative values to zero.', area:'NEURON', isCorrect:false }]);
  const before = Save.xp;
  assert.equal(Save.markTrialReviewed('q2'), true);
  assert.equal(Save.getTrialStats().reviewCount, 0);
  assert.equal(Save.xp, before);
});

test('Pixel affection persists as a harmless cosmetic stat', () => {
  const { Save } = createSave();
  assert.equal(Save.petPixel(), 1);
  assert.equal(Save.petPixel(), 2);
  assert.equal(Save.getPixelPets(), 2);
  assert.equal(Save.xp, 0);
});


test('spaced review grows intervals and only shows concepts when due', () => {
  const { Save, advance } = createSave();
  Save.recordTrialAnswers([{ id:'q-spaced', question:'What does softmax do?', options:['Normalizes scores','Sorts rows'], correct:0, explanation:'It converts scores into normalized weights.', area:'ATTENTION', isCorrect:false }]);
  assert.equal(Save.getTrialStats().reviewCount, 1);
  assert.equal(Save.getTrialReview().length, 1);

  const first = Save.gradeTrialReview('q-spaced', true);
  assert.equal(first.intervalDays, 1);
  assert.equal(first.dueAt, 1_800_000_000_000 + 86400000);
  assert.equal(Save.getTrialStats().reviewCount, 0);
  assert.equal(Save.getTrialStats().scheduledCount, 1);
  assert.equal(Save.getTrialReview().length, 0);

  advance(86400000);
  assert.equal(Save.getTrialReview().length, 1);
  const second = Save.gradeTrialReview('q-spaced', true);
  assert.equal(second.intervalDays, 3);
  advance(3 * 86400000);
  const third = Save.gradeTrialReview('q-spaced', true);
  assert.equal(third.intervalDays, 7);
});

test('a missed scheduled review resets recall progress and returns tomorrow', () => {
  const { Save, advance } = createSave();
  Save.recordTrialAnswers([{ id:'q-reset', question:'What is a gradient?', options:['Slope','Dataset'], correct:0, explanation:'A gradient gives local direction.', area:'OPTIMIZATION', isCorrect:false }]);
  Save.gradeTrialReview('q-reset', true);
  advance(86400000);
  const retry = Save.gradeTrialReview('q-reset', false);
  assert.equal(retry.intervalDays, 0);
  assert.equal(retry.dueAt, 1_800_000_000_000 + 2 * 86400000);
  assert.equal(Save.getTrialReview().length, 0);
  advance(86400000);
  assert.equal(Save.getTrialReview().length, 1);
});
