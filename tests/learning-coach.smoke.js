// Browser integration smoke test for the seven teach-before-lab chapter flows.
// Run on the EPOCH page after all scripts have loaded, once at 1440x900 and once at 390x844.
window.__epochLearningSmoke = (async () => {
  const assert = (ok, message) => { if (!ok) throw new Error('Learning coach smoke test: ' + message); };
  const answers = { neuron: 2, loss: 1, backprop: 0, data: 0, conv: 0, token: 0, forge: 0 };
  const results = [];
  for (const [id, correct] of Object.entries(answers)) {
    LessonUI.open(id);
    document.querySelector('#lesson .step-btn[data-step="concept"]').click();
    await new Promise(resolve => setTimeout(resolve, 30));
    assert(document.querySelector('#lesson .lc-stage svg'), id + ' visual walkthrough exists');
    assert(document.querySelector('#lesson .lc-question'), id + ' knowledge check exists');
    const next = document.querySelector('#lesson .ls-foot button');
    assert(next.disabled, id + ' keeps the workbench locked before the check');
    document.querySelector('#lesson .step-btn[data-step="lab"]').click();
    assert(document.querySelector('#lesson .pane[data-pane="lab"]').hidden, id + ' must remain on concept after blocked navigation');
    document.querySelector('#lesson .step-btn[data-step="reflect"]').click();
    assert(document.querySelector('#lesson .pane[data-pane="concept"]').hidden === false, id + ' must block debrief before the check');
    if (id === 'backprop') {
      assert(document.querySelector('#lesson .lc-tutor'), 'backprop uses the narrated tutor player');
      assert(document.querySelector('#lesson .lc-film-tutor'), 'Dr. Vela is visible inside the animated lesson film');
      assert(document.querySelector('#lesson .lc-film-subtitle'), 'continuous tutor dialogue appears as an in-scene subtitle');
      assert(document.querySelector('#lesson .lc-film-scene'), 'lesson film shows directed scene labels');
      assert(document.querySelector('#lesson .lc-tutor .lc-video-step').textContent.includes('BEAT 01 / 10'), 'pilot timeline is mounted');
      assert(document.querySelectorAll('#lesson .lc-tutor [data-playlist]').length === 2, 'backprop and learning-rate lessons are available');
      assert(document.querySelectorAll('#lesson .lc-tutor [data-transcript] li').length === 10, 'backprop transcript contains ten beats');
      document.querySelector('#lesson .lc-tutor [data-answer="' + correct + '"]').click();
      document.querySelector('#lesson .lc-tutor [data-playlist="learningRate"]').click();
      document.querySelector('#lesson .lc-tutor [data-answer="1"]').click();
    } else {
      document.querySelector('#lesson .lc-option[data-answer="' + correct + '"]').click();
    }
    assert(!next.disabled, id + ' unlocks after the required learning check(s)');
    next.click();
    assert(!document.querySelector('#lesson .pane[data-pane="lab"]').hidden, id + ' opens the workbench after mastery');
    LessonUI.close();
    results.push(id);
  }
  assert(document.documentElement.scrollWidth <= window.innerWidth + 1, 'lesson flow has no horizontal overflow at viewport width ' + window.innerWidth);
  return { passed: results.length, chapters: results, viewport: window.innerWidth + 'x' + window.innerHeight };
})();
