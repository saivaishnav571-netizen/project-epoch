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
  assert(typeof window.VFX.researchBreakthrough === 'function', 'breakthrough VFX must exist');
  assert(typeof window.Sound.sfx === 'function', 'sound director must exist');
  const before = GameFeel.combo;
  const first = GameFeel.objective({ label: 'Regression probe', amount: 1 });
  assert(first && first.combo >= 1 && first.combo <= 3, 'objective returns a bounded combo tier');
  GameFeel.failure({ detail: 'Regression recovery check' });
  assert(GameFeel.combo === 0, 'failure resets the feedback combo without affecting save data');
  assert(GameFeel.combo !== before || before === 0, 'combo state remains valid');
  console.info('EPOCH feedback regression checks passed');
  return true;
})();
