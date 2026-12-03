/* ============================================================
   lesson-ui.js — the workstation shell shared by all chapters
   Enhanced with VFX, choreography, stages, and game feel
   Phase 1: Concept cards, first-try bonus, mastery stars, cinematic completions
   ============================================================ */
'use strict';

const LessonUI = (() => {
  const root = $('#lesson');
  let session = null;

  const STEPS = [
    { id: 'brief', label: 'Brief', icon: '📋' },
    { id: 'concept', label: 'Concept', icon: '💡' },  // NEW: Interactive concept card
    { id: 'lab', label: 'Experiment', icon: '🔬' },
    { id: 'reflect', label: 'Debrief', icon: '📝' }
  ];

  function defFor(id) {
    return (window.LESSONS || []).find(l => l.id === id);
  }

  /* Template literals leave a newline + indentation before </div>.
     Inside white-space:pre blocks that paints an empty trailing line. */
  function tidyBlocks(scope) {
    scope.querySelectorAll('.formula, .codeblock').forEach(el => {
      let n = el.lastChild;
      while (n && n.nodeType === 3) {
        const trimmed = n.textContent.replace(/\s+$/, '');
        if (trimmed === n.textContent) break;
        n.textContent = trimmed;
        if (trimmed) break;
        const prev = n.previousSibling;
        n.remove();
        n = prev;
      }
    });
  }

  function buildShell(def) {
    const ch = CHAPTER[def.id] || { num: 0, xp: 100, concepts: [] };

    const closeBtn = mk('button', { class: 'ls-close', title: 'Close (Esc)', text: '✕', 'aria-label': 'Close lesson' });
    const head = mk('div', { class: 'ls-head' },
      mk('div', { class: 'ls-num', text: 'CH ' + String(ch.num).padStart(2, '0') }),
      mk('div', { class: 'ls-titles' },
        mk('h2', { text: ch.title }),
        mk('p', { text: def.subtitle || ch.blurb })
      ),
      mk('div', { class: 'ls-xp' },
        mk('span', { text: '+' + ch.xp + ' XP' }),
        ch.stages ? mk('span', { class: 'ls-stages', text: ch.stages.length + ' stages' }) : null
      ),
      closeBtn
    );

    const stepBtns = STEPS.map((s, i) => {
      const b = mk('button', { class: 'step-btn', dataset: { step: s.id }, role: 'tab', 'aria-selected': 'false' },
        mk('span', { class: 'dot' }),
        mk('span', { class: 'step-icon', text: s.icon }),
        mk('span', { class: 'step-label', text: s.label })
      );
      b.style.transitionDelay = (i * 60) + 'ms';
      /* click wiring lives in dom.stepBtns below — binding here too made
         every click fire api.goto twice (double toasts and sfx). */
      return b;
    });
    const steps = mk('div', { class: 'ls-steps', role: 'tablist', 'aria-label': 'Chapter stages' },
      ...stepBtns,
      mk('span', { class: 'ls-keyhint', 'aria-hidden': 'true', text: '1–4' })
    );

    const paneBrief = mk('section', { class: 'pane', dataset: { pane: 'brief' }, role: 'tabpanel' });
    const paneConcept = mk('section', { class: 'pane', dataset: { pane: 'concept' }, hidden: true, role: 'tabpanel' });
    const conceptHost = mk('div', { class: 'concept-lessons' });
    const coachHost = mk('div', { class: 'concept-coach' });
    paneConcept.append(conceptHost, coachHost);
    const paneLab = mk('section', { class: 'pane', dataset: { pane: 'lab' }, hidden: true, role: 'tabpanel' });
    const paneReflect = mk('section', { class: 'pane', dataset: { pane: 'reflect' }, hidden: true, role: 'tabpanel' });
    const body = mk('div', { class: 'ls-body' }, paneBrief, paneConcept, paneLab, paneReflect);

    const objList = mk('div', { class: 'obj-list', role: 'list', 'aria-label': 'Objectives' });
    const nextBtn = mk('button', { class: 'btn btn-primary', type: 'button' });
    const foot = mk('div', { class: 'ls-foot' }, objList, nextBtn);

    const sheet = mk('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lesson-title' }, head, steps, body, foot);
    root.innerHTML = '';
    root.appendChild(sheet);

    /* entrance animation */
    requestAnimationFrame(() => {
      sheet.style.transform = 'scale(0.96) translateY(20px)';
      sheet.style.opacity = '0';
      sheet.style.transition = 'transform 0.4s cubic-bezier(0.2, 0.9, 0.2, 1), opacity 0.35s';
      requestAnimationFrame(() => {
        sheet.style.transform = 'scale(1) translateY(0)';
        sheet.style.opacity = '1';
      });
    });

    return { sheet, closeBtn, stepBtns, body, panes: { brief: paneBrief, concept: paneConcept, lab: paneLab, reflect: paneReflect }, conceptHost, coachHost, objList, nextBtn };
  }

  function renderObjectives() {
    const { objList } = session.dom;
    objList.innerHTML = '';
    const stages = CHAPTER[session.def.id]?.stages || [];
    const objectives = session.def.objectives || [];

    for (let i = 0; i < objectives.length; i++) {
      const o = objectives[i];
      const done = Save.objDone(session.def.id, o.id);
      const stage = stages[i];
      const xp = stage?.xp ?? 10;
      objList.appendChild(mk('div', { class: 'obj' + (done ? ' on' : ''), dataset: { oid: o.id }, role: 'listitem' },
        mk('span', { class: 'bx', text: done ? '✓' : '' }),
        mk('span', { class: 'obj-label', text: o.label }),
        mk('span', { class: 'obj-xp', text: '+' + xp + ' XP' })
      ));
    }
    const total = objectives.length;
    const doneN = objectives.filter(o => Save.objDone(session.def.id, o.id)).length;
    session.doneAll = doneN >= total;
    updateNext();
  }

  function updateNext() {
    const { nextBtn } = session.dom;
    const step = session.step;
    const total = (session.def.objectives || []).length;
    const doneN = (session.def.objectives || []).filter(o => Save.objDone(session.def.id, o.id)).length;
    const hasConcept = typeof session.def.concept === 'function';

    nextBtn.disabled = false;
    nextBtn.classList.remove('btn-ghost');
    if (step === 'brief') {
      nextBtn.textContent = hasConcept ? 'Learn the concept →' : 'To the workbench →';
      nextBtn.classList.add('btn-primary');
    } else if (step === 'concept') {
      nextBtn.textContent = session.coachRequired && !session.coachPassed ? 'Complete the learning check first' : 'To the workbench →';
      nextBtn.disabled = !!(session.coachRequired && !session.coachPassed);
      nextBtn.classList.add(session.coachRequired && !session.coachPassed ? 'btn-ghost' : 'btn-primary');
    } else if (step === 'lab') {
      nextBtn.textContent = 'Read the debrief →';
      nextBtn.classList.add('btn-primary');
    } else {
      if (doneN < total) {
        nextBtn.textContent = `Finish (${doneN}/${total} objectives)`;
        nextBtn.disabled = true;
        nextBtn.classList.add('btn-ghost');
      } else if (Save.isDone(session.def.id)) {
        nextBtn.textContent = 'Close review ✕';
        nextBtn.classList.add('btn-ghost');
      } else {
        nextBtn.textContent = 'Finish chapter ✓';
        nextBtn.classList.add('btn-primary');
      }
    }
  }

  /* ---------- VFX integration ---------- */
  function triggerVFX(type, x, y, data = {}) {
    if (!window.VFX) return;
    switch (type) {
      case 'xp': VFX.xpPop(x, y, data.amount); break;
      case 'levelup': VFX.levelUp(x, y); break;
      case 'badge': VFX.badgeEarned(x, y, data.name); break;
      case 'chapter': VFX.chapterComplete(x, y); break;
      case 'objective': VFX.objectiveSolved(x, y); break;
      case 'celebrate': VFX.celebration(x, y, data.tier); break;
      case 'teaching': VFX.teachingHighlight(x, y, data.radius, data.color); break;
      case 'error': VFX.errorShake(x, y); break;
    }
  }

  const api = {
    get id() { return session?.def.id; },
    get def() { return session?.def; },
    get step() { return session?.step; },
    get state() { return session?.state; },

    /* Track hint usage for mastery stars */
    useHint() {
      if (!session) return;
      if (!session.hintUsed) {
        session.hintUsed = true;
        session.firstTry = false;
        Save.useHint();
        toast('Hint used — first-try bonus lost', 'warn', '☞');
      }
    },

    obj(oid) {
      const def = session.def;
      if (!def.objectives?.some(o => o.id === oid)) return;
      if (Save.objDone(def.id, oid)) return;
      const result = Save.completeObj(def.id, oid);
      if (!result) return;

      const o = def.objectives.find(o => o.id === oid);
      Sound.sfx(result.stage ? (result.stage.xp >= 30 ? 'xpMedium' : 'xpSmall') : 'coin');
      GameFeel?.objective?.({ label: o ? o.label : 'Experiment verified', detail: 'The lab recorded a new research milestone.', amount: result.xp });
      renderObjectives();
      toast('Objective complete — ' + o.label, 'ok', '◆');

      /* VFX at objective list position */
      const objEl = root.querySelector('.obj[data-oid="' + oid + '"]');
      if (objEl && window.VFX) {
        const rect = objEl.getBoundingClientRect();
        const lessonRect = root.querySelector('.sheet').getBoundingClientRect();
        triggerVFX('objective', rect.left - lessonRect.left + rect.width / 2, rect.top - lessonRect.top);
      }

      const n = (def.objectives || []).filter(o => Save.objDone(def.id, o.id)).length;
      if (n === def.objectives.length && !Save.isDone(def.id)) {
        setTimeout(() => {
          Sound.sfx('ok');
          toast('All objectives cleared. Read the debrief →', '', '★');
        }, 500);
      }
    },
    isObj(oid) { return Save.objDone(session.def.id, oid); },
    countObj() {
      const d = session.def;
      return (d.objectives || []).filter(o => Save.objDone(d.id, o.id)).length;
    },

    toast, sfx: n => Sound.sfx(n),
    vfx: triggerVFX,

    goto(step) {
      if (!session) return;
      if (session.step === step) return;
      if ((step === 'lab' || step === 'reflect') && session.coachRequired && !session.coachPassed) {
        toast('Watch the walkthrough and pass the concept check to unlock the workbench.', 'warn', '◎');
        Sound.sfx('err');
        return;
      }
      const prev = session.step;
      if (prev === step) return;
      session.step = step;

      /* animate pane transition */
      const oldPane = session.dom.panes[prev];
      const newPane = session.dom.panes[step];
      if (oldPane && newPane) {
        oldPane.style.transition = 'opacity 0.15s, transform 0.15s';
        oldPane.style.opacity = '0';
        oldPane.style.transform = 'translateX(-12px)';
        setTimeout(() => {
          oldPane.hidden = true;
          oldPane.style.opacity = '';
          oldPane.style.transform = '';
        }, 150);
        newPane.hidden = false;
        newPane.style.opacity = '0';
        newPane.style.transform = 'translateX(12px)';
        requestAnimationFrame(() => {
          newPane.style.transition = 'opacity 0.25s, transform 0.25s';
          newPane.style.opacity = '1';
          newPane.style.transform = 'translateX(0)';
        });
      } else {
        for (const s of STEPS) {
          session.dom.panes[s.id].hidden = s.id !== step;
        }
      }

      session.dom.stepBtns.forEach(b => {
        const on = b.dataset.step === step;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        const idx = STEPS.findIndex(s => s.id === b.dataset.step);
        const cur = STEPS.findIndex(s => s.id === step);
        b.classList.toggle('done', idx < cur);
      });
      session.dom.body.scrollTop = 0;
      updateNext();
      Sound.sfx('click');
      session.stepHooks.forEach(fn => { try { fn(step, prev); } catch (e) { } });
    },

    onCleanup(fn) { session.cleanups.push(fn); },
    onStep(fn) { session.stepHooks.push(fn); },

    canvas(W, H, opts = {}) {
      const cv = mk('canvas');
      const ctx = prepCanvas(cv, W, H);
      const wrap = mk('div', { class: 'lab-canvas' }, cv);
      if (opts.tag) wrap.appendChild(mk('div', { class: 'overlay-tag', text: opts.tag }));
      if (opts.hint) wrap.appendChild(mk('div', { class: 'overlay-hint', text: opts.hint }));
      return { wrap, cv, ctx };
    },

    complete() {
      const def = session.def;
      const total = (def.objectives || []).length;
      const doneN = (def.objectives || []).filter(o => Save.objDone(def.id, o.id)).length;
      if (doneN < total) {
        Sound.sfx('err');
        VFX?.errorShake?.(320, 180);
        toast(`Clear all ${total} objectives first.`, 'warn', '!');
        return;
      }
      const wasNew = !Save.isDone(def.id);
      if (wasNew) {
        Save.completeLesson(def.id);
        
        /* Calculate mastery stars */
        const stars = [];
        stars.push('complete'); // 1★ - Completed
        if (!session.hintUsed) stars.push('firstTry'); // 2★ - No hints
        // 3★ - Speedrun (under target time) - tracked per lesson
        // 4★ - Teach it (create a level) - future feature
        
        const starNames = {
          complete: 'Completed',
          firstTry: 'First Try (no hints)',
          speedrun: 'Speedrun',
          teach: 'Teacher'
        };
        
        
        const ch = CHAPTER[def.id];
        toast(`Chapter ${ch.num} complete — ${def.title}`, 'ok', '★');
        GameFeel?.chapter?.({ title: def.title, badge: ch.badge });
        
        /* First-try bonus XP */
        if (!session.hintUsed) {
          const bonusXP = Math.round(ch.xp * 0.25);
          Save.addXp(bonusXP, `firstTry:${def.id}`);
          setTimeout(() => {
            toast(`First-try bonus! +${bonusXP} XP`, 'ok', '⚡');
            const sheet = session.dom.sheet;
            const rect = sheet.getBoundingClientRect();
            triggerVFX('xp', rect.width / 2, rect.height / 2 - 20, { amount: bonusXP });
          }, 600);
        }
        
        setTimeout(() => toast(`Badge earned: ${ch.badge}`, '', '🎖'), 900);
        
        /* Mastery stars display */
        if (stars.length > 1) {
          setTimeout(() => {
            const starText = stars.map(s => starNames[s]).join(' + ');
            toast(`Mastery: ${starText}`, 'ok', '★'.repeat(stars.length));
          }, 1400);
        }

      }
      const body = session.dom.sheet;
      body.style.transition = 'transform 0.3s cubic-bezier(0.2,0.9,0.2,1), opacity 0.3s';
      body.style.transform = 'scale(0.985)';
      body.style.opacity = '0.6';
      setTimeout(() => { close(); }, 420);
    },

    close() { close(); }
  };

  function open(id) {
    const def = defFor(id);
    if (!def) { console.warn('no lesson', id); return; }
    close(true);
    Sound.sfx('open');
    Sound.setMusicState('lesson');
    const dom = buildShell(def);
    session = {
      def, dom, step: 'brief', state: {}, cleanups: [], stepHooks: [], doneAll: false,
      hintUsed: false,
      firstTry: true,
      conceptSeen: false,
      coachRequired: false,
      coachPassed: false
    };
    root.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('lesson-open');

    /* Toasts are viewport-fixed; while a sheet is open, park them just under
       its header so they never cover the chapter title, tabs or close button. */
    const syncToastOffset = () => {
      const head = dom.sheet.querySelector('.ls-head');
      const steps = dom.sheet.querySelector('.ls-steps');
      const bottom = Math.max(
        head ? head.getBoundingClientRect().bottom : 0,
        steps ? steps.getBoundingClientRect().bottom : 0
      );
      document.documentElement.style.setProperty('--lesson-head', Math.round(bottom + 8) + 'px');
    };
    syncToastOffset();
    requestAnimationFrame(syncToastOffset);
    /* the sheet scales/fades in, and its height changes as panes swap, which
       moves the header; re-measure whenever the sheet or header reflows */
    const settleTimer = setTimeout(syncToastOffset, 480);
    let toastRO = null;
    if (typeof ResizeObserver === 'function') {
      toastRO = new ResizeObserver(syncToastOffset);
      toastRO.observe(dom.sheet);
      const headEl = dom.sheet.querySelector('.ls-head');
      if (headEl) toastRO.observe(headEl);
    }
    window.addEventListener('resize', syncToastOffset);
    session.cleanups.push(() => {
      clearTimeout(settleTimer);
      toastRO?.disconnect();
      window.removeEventListener('resize', syncToastOffset);
      document.documentElement.style.removeProperty('--lesson-head');
    });

    renderObjectives();
    api.goto('brief');

    try { def.brief(dom.panes.brief, api); } catch (e) { console.error(e); dom.panes.brief.innerHTML = '<p class="prose">Something went wrong loading this chapter.</p>'; }
    const hasTutorAnimation = typeof window.TutorAnimation?.mount === 'function' && TutorAnimation.CHAPTERS[id];
    const hasLearningCoach = typeof window.LearningCoach?.mount === 'function' && typeof def.concept === 'function';
    
    try {
      /* The animated tutor replaces the legacy slide deck entirely.
         Only build the old concept host when there is no film for this chapter. */
      if (!hasTutorAnimation && typeof def.concept === 'function') {
        def.concept(dom.conceptHost, api);
      }
      // Keep concept pane visible if we have a tutor animation or learning coach
      if (!hasTutorAnimation && !hasLearningCoach) {
        dom.panes.concept.hidden = true;
      }
    } catch (e) { console.error(e); dom.panes.concept.innerHTML = '<p class="prose">Something went wrong loading the concept.</p>'; }
    if (hasTutorAnimation) {
      try {
        const cleanup = TutorAnimation.mount(dom.coachHost, id, {
          autoplay: true,
          showTutor: true,
          showDrawings: true,
          speed: 1,
          onComplete: () => {
            if (!session || session.def.id !== id) return;
            session.coachPassed = true;
            updateNext();
            Sound.sfx('research');
            toast('Concept understood. Workbench unlocked.', 'ok', '✓');
          },
          onCheck: (passed) => {
            if (passed && !session.coachPassed) {
              session.coachPassed = true;
              updateNext();
            }
          }
        });
        if (typeof cleanup === 'function') {
          session.coachRequired = true;
          session.cleanups.push(cleanup);
          /* Do not destroy the film when leaving the concept tab — the render
             loop parks itself while the pane is hidden, so coming back keeps
             the learner's place in the lesson. */
          session.stepHooks.push(step => {
            if (step !== 'concept' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
          });
        }
      } catch (e) { console.error('Tutor animation failed:', e); }
    } else if (typeof window.LearningCoach?.mount === 'function' && typeof def.concept === 'function') {
      /* Fallback to LearningCoach if tutor animation unavailable */
      try {
        const cleanup = LearningCoach.mount(dom.coachHost, id, () => {
          if (!session || session.def.id !== id) return;
          session.coachPassed = true;
          updateNext();
          Sound.sfx('research');
          toast('Concept understood. Workbench unlocked.', 'ok', '✓');
        });
        if (typeof cleanup === 'function') {
          session.coachRequired = true;
          session.cleanups.push(cleanup);
          session.stepHooks.push(step => { if (step !== 'concept') cleanup(); });
        }
      } catch (e) { console.error('Learning coach failed:', e); }
    }

    try {
      const cleanup = def.lab(dom.panes.lab, api);
      if (typeof cleanup === 'function') session.cleanups.push(cleanup);
    } catch (e) { console.error(e); dom.panes.lab.innerHTML = '<p class="prose">Something went wrong loading the workbench.</p>'; }
    try { def.reflect(dom.panes.reflect, api); } catch (e) { console.error(e); }
    tidyBlocks(root);

    dom.closeBtn.addEventListener('click', () => close());
    dom.nextBtn.addEventListener('click', () => {
      if (session.step === 'brief') api.goto('concept');
      else if (session.step === 'concept') api.goto('lab');
      else if (session.step === 'lab') api.goto('reflect');
      else api.complete();
    });
    dom.stepBtns.forEach(b => b.addEventListener('click', () => api.goto(b.dataset.step)));

    window.addEventListener('keydown', onKey);
    setTimeout(() => dom.sheet.focus?.(), 50);
  }

  function close(silent) {
    if (!session) return;
    const s = session;
    session = null;
    window.removeEventListener('keydown', onKey);
    s.cleanups.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    Sound.setMusicState('hub');
    root.classList.add('hidden');
    root.innerHTML = '';
    document.body.style.overflow = '';
    document.body.classList.remove('lesson-open');
    if (!silent) { Sound.sfx('close'); window.dispatchEvent(new CustomEvent('lesson-closed', { detail: { id: s.def.id } })); }
  }

  function onKey(e) {
    if (!session) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    if (/^[1-4]$/.test(e.key)) {
      const step = STEPS[+e.key - 1];
      if (step) { e.preventDefault(); api.goto(step.id); }
    }
  }

  return { open, close, get isOpen() { return !!session; } };
})();