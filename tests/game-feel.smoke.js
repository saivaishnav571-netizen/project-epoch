// Lightweight browser regression checks for EPOCH's feedback director.
// Run in DevTools on the game page after scripts have loaded.
(() => {
  const assert = (condition, message) => {
    if (!condition) throw new Error('EPOCH feedback test failed: ' + message);
  };
  assert(typeof window.GameFeel === 'object', 'GameFeel must be loaded');
  assert(typeof GameFeel.objective === 'function', 'objective feedback must exist');
  assert(typeof GameFeel.chapter === 'function', 'chapter feedback must exist');
  assert(typeof GameFeel.failure === 'function', 'failure feedback must exist');
  assert(typeof VFX.researchBreakthrough === 'function', 'breakthrough VFX must exist');
  assert(typeof Sound.sfx === 'function', 'sound director must exist');
  assert(typeof window.Trials.open === 'function', 'NEXUS trials must be available');
  assert(typeof window.LearningCoach.mount === 'function', 'animated teaching coach must be available');
  assert(LearningCoach.chapters.length === 7 && LearningCoach.checkCount === 7, 'all seven chapters must have a teaching walkthrough and checkpoint');
  assert(Trials.questionCount === 36, 'NEXUS question bank must contain 36 questions');
  assert(Trials.caseCount === 8, 'NEXUS must include eight applied case files');
  assert(Trials.dailyCaseCount === 2, 'each daily round must include two applied case files');
  assert(getComputedStyle(document.querySelector('#trials')).flexDirection === 'column', 'NEXUS header and content must stack vertically on every viewport');
  const first = GameFeel.objective({ label: 'Regression probe', amount: 1 });
  assert(first && first.combo >= 1 && first.combo <= 3, 'objective returns a bounded combo tier');
  GameFeel.failure({ detail: 'Regression recovery check' });
  assert(GameFeel.combo === 0, 'failure resets the feedback combo without affecting save data');
  console.info('EPOCH feedback regression checks passed');
  return true;
})();
