const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../js/lesson-player.js'), 'utf8');

function loadPlayer() {
  const window = { LearningCoach: { mount: () => () => {} } };
  vm.runInNewContext(source, { window, document: {}, console, Math, Number, String, Array, Object });
  return window.LessonPlayer;
}

test('pilot lesson scripts satisfy the 8–12 beat schema', () => {
  const player = loadPlayer();
  assert.equal(player.validateLesson(player.LESSONS.backprop), true);
  assert.equal(player.validateLesson(player.LESSONS.learningRate), true);
  assert.equal(player.LESSONS.backprop.beats.length, 10);
  assert.equal(player.LESSONS.learningRate.beats.length, 10);
  assert.equal(player.validateLesson({ id:'broken', beats:[{caption:'Only one'}] }), false);
  const invalidTerm = JSON.parse(JSON.stringify(player.LESSONS.backprop));
  invalidTerm.beats[0].terms.push('mystery-term');
  assert.equal(player.validateLesson(invalidTerm), false);
});

test('lesson timeline supports previous, next, replay and bounded navigation', () => {
  const player = loadPlayer();
  const timeline = player.createTimeline(player.LESSONS.backprop.beats);
  assert.equal(timeline.index, 0);
  assert.equal(timeline.previous(), 0);
  assert.equal(timeline.next(), 1);
  assert.equal(timeline.replay(), 1);
  for (let i=0;i<20;i++) timeline.next();
  assert.equal(timeline.index, 9);
  assert.equal(timeline.atEnd(), true);
});

test('speed control only accepts the supported narration rates', () => {
  const player = loadPlayer();
  assert.equal(player.normalizeSpeed(0.75), 0.75);
  assert.equal(player.normalizeSpeed(1), 1);
  assert.equal(player.normalizeSpeed(1.25), 1.25);
  assert.equal(player.normalizeSpeed(2), 1);
  assert.equal(player.normalizeSpeed('fast'), 1);
});

test('narration gracefully falls back when Web Speech is unavailable', () => {
  const player = loadPlayer();
  const fallback = player.createNarrator({});
  let notified = false;
  assert.equal(fallback.available, false);
  assert.equal(fallback.speak('hello', () => {}, () => { notified = true; }), false);
  assert.equal(notified, true);
});

test('prediction beats pause before reveal and carry an explained question', () => {
  const player = loadPlayer();
  for (const lesson of Object.values(player.LESSONS)) {
    const pause = lesson.beats.find(beat => beat.pauseForQuestion);
    assert.ok(pause, lesson.id + ' has a prediction pause');
    assert.ok(pause.question.explanation.length > 20);
    assert.ok(pause.question.options[pause.question.correct]);
  }
});

test('voice adapter applies the selected rate and can be muted', () => {
  const player = loadPlayer();
  let spoken = null, canceled = 0;
  class MockUtterance { constructor(text) { this.text = text; } }
  const speechWindow = {
    SpeechSynthesisUtterance: MockUtterance,
    speechSynthesis: { speak(value) { spoken = value; }, cancel() { canceled++; } }
  };
  const narrator = player.createNarrator(speechWindow);
  narrator.setRate(1.25);
  assert.equal(narrator.speak('hello', () => {}, () => {}), true);
  assert.equal(spoken.rate, 1.25);
  assert.equal(spoken.text, 'hello');
  narrator.setMuted(true);
  assert.ok(canceled > 0);
  assert.equal(narrator.speak('muted', () => {}, () => {}), false);
});

test('continuous tutor film covers every beat in both pilot lessons', () => {
  const player = loadPlayer();
  for (const id of ['backprop','learningRate']) {
    const lesson = player.LESSONS[id];
    const scenes = player.FILM[id].scenes;
    assert.ok(scenes.length >= 6);
    for (let beat=0; beat<lesson.beats.length; beat++) {
      assert.ok(scenes.some(scene=>beat>=scene.from && beat<=scene.to), id+' beat '+beat+' is directed');
    }
    assert.ok(scenes.every(scene=>scene.camera && scene.focus && scene.line && scene.action), id+' scenes include camera, focus, dialogue and action');
  }
});

test('narrator uses directed Dr. Vela film dialogue for each scene', () => {
  const player = loadPlayer();
  for (const id of ['backprop','learningRate']) {
    const lesson = player.LESSONS[id];
    for (let beat=0; beat<lesson.beats.length; beat++) {
      const scene = player.FILM[id].scenes.find(s=>beat>=s.from&&beat<=s.to);
      assert.ok(scene.line.length > 25);
      assert.ok(scene.action.length > 25);
    }
  }
});
