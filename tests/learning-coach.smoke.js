// Browser integration smoke test for the seven teach-before-lab chapter flows.
// Run on the EPOCH page after all scripts have loaded.
window.__epochLearningSmoke = (async () => {
  const assert = (ok, message) => { if (!ok) throw new Error('Learning coach smoke test: ' + message); };
  const answers = { neuron: 2, loss: 1, backprop: 1, data: 0, conv: 0, token: 0, forge: 0 };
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
    assert(!document.querySelector('#lesson .pane[data-pane="lab"]').hidden, id + ' must remain on concept after blocked navigation') === false;
    document.querySelector('#lesson .step-btn[data-step="reflect"]').click();
    assert(document.querySelector('#lesson .pane[data-pane="concept"]').hidden === false, id + ' must block debrief before the check');
    document.querySelector('#lesson .lc-option[data-answer="' + correct + '"]').click();
    assert(!next.disabled, id + ' unlocks after a correct answer');
    next.click();
    assert(!document.querySelector('#lesson .pane[data-pane="lab"]').hidden, id + ' opens the workbench after mastery');
    LessonUI.close();
    results.push(id);
  }
  return { passed: results.length, chapters: results };
})();
