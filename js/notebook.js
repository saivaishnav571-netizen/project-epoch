/* ============================================================
   notebook.js — progress, badges, and the reading list
   ============================================================ */
'use strict';

const Notebook = (() => {
  const root = $('#notebook');

  const TABS = [
    { id: 'chapters', label: 'CHAPTERS' },
    { id: 'badges', label: 'BADGES' },
    { id: 'library', label: 'LIBRARY' }
  ];

  const COURSES = [
    {
      icon: '🥇', title: 'Practical Deep Learning for Coders — fast.ai',
      desc: 'The best free top-down course. Train a state-of-the-art model in lesson one; understand why by lesson four. Vision, NLP, tabular, deployment.',
      url: 'https://course.fast.ai/', cu: 'course.fast.ai'
    },
    {
      icon: '🧠', title: 'Neural Networks: Zero to Hero — Andrej Karpathy',
      desc: 'Build backprop from scratch, then a language model, then GPT. The most rigorous free deep learning course there is.',
      url: 'https://karpathy.ai/zero-to-hero.html', cu: 'karpathy.ai/zero-to-hero.html'
    },
    {
      icon: '🎬', title: 'Neural Networks — 3Blue1Brown',
      desc: 'The visual intuition for gradients, backprop and attention. Watch these the moment a formula stops making sense.',
      url: 'https://www.3blue1brown.com/topics/neural-networks', cu: '3blue1brown.com'
    },
    {
      icon: '🎓', title: 'CS231n — Stanford',
      desc: 'The rigorous computer-vision course: convolutions, optimisation, architectures, from first principles.',
      url: 'https://cs231n.stanford.edu/', cu: 'cs231n.stanford.edu'
    },
    {
      icon: '📘', title: 'Dive into Deep Learning — d2l.ai',
      desc: 'A free, executable textbook. Every concept with runnable PyTorch, JAX and TensorFlow code.',
      url: 'https://d2l.ai/', cu: 'd2l.ai'
    },
    {
      icon: '🛠', title: 'PyTorch — Learn the Basics',
      desc: 'The official tutorial track. Tensors, autograd, a training loop, and then a real model. Use it the week you start building.',
      url: 'https://pytorch.org/tutorials/beginner/basics/intro.html', cu: 'pytorch.org/tutorials'
    },
    {
      icon: '🤗', title: 'Hugging Face — LLM Course',
      desc: 'Transformers, tokenizers, fine-tuning and deployment, all runnable in a notebook. The practical follow-on to chapter six.',
      url: 'https://huggingface.co/learn/llm-course', cu: 'huggingface.co/learn'
    }
  ];

  let cur = 'chapters';
  let isOpen = false;

  const defFor = id => (window.LESSONS || []).find(l => l.id === id);

  /* ---------------- open / close ---------------- */
  function open(tab) {
    cur = tab || cur;
    if (!isOpen) {
      isOpen = true;
      root.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKey);
      Sound.sfx('open');
    }
    render();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.add('hidden');
    root.innerHTML = '';
    document.body.style.overflow = '';
    window.removeEventListener('keydown', onKey);
    Sound.sfx('close');
    window.dispatchEvent(new CustomEvent('notebook-closed'));
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  }

  /* ---------------- stats ---------------- */
  function totals() {
    let objTotal = 0, objDone = 0;
    for (const c of CHAPTERS) {
      const def = defFor(c.id);
      const n = def?.objectives?.length || 0;
      objTotal += n;
      objDone += (def?.objectives || []).filter(o => Save.objDone(c.id, o.id)).length;
    }
    return {
      done: Save.doneCount(),
      objTotal, objDone,
      badges: Save.data.badges.length,
      xp: Save.xp
    };
  }

  function statRow() {
    const t = totals();
    const mkStat = (k, v) => mk('div', { class: 'nb-stat' },
      mk('div', { class: 'k', text: k }), mk('div', { class: 'v', text: v }));
    return mk('div', { class: 'nb-stat-row' },
      mkStat('XP EARNED', t.xp),
      mkStat('LEVEL', Save.level() + ' / 9'),
      mkStat('CHAPTERS', t.done + ' / 7'),
      mkStat('OBJECTIVES', t.objDone + ' / ' + t.objTotal),
      mkStat('BADGES', t.badges + ' / 7')
    );
  }

  /* ---------------- chapters ---------------- */
  function chapterCard(c) {
    const def = defFor(c.id);
    const done = Save.isDone(c.id);
    const unlocked = Save.unlocked(c.id);

    const objList = mk('div', { class: 'nbc-obj' });
    for (const o of def?.objectives || []) {
      const on = Save.objDone(c.id, o.id);
      objList.appendChild(mk('span', { class: on ? 'on' : '', text: (on ? '✓ ' : '○ ') + o.label }));
    }

    const go = mk('button', {
      class: 'btn btn-sm nb-go' + (unlocked && !done ? ' btn-primary' : ''),
      text: done ? 'Review ▸' : unlocked ? 'Open ▸' : '🔒 Locked'
    });
    go.disabled = !unlocked;
    go.addEventListener('click', () => {
      if (!unlocked) { Sound.sfx('err'); toast('Finish the previous chapter first.', 'warn', '🔒'); return; }
      close();
      LessonUI.open(c.id);
    });

    return mk('div', { class: 'nb-card' + (done ? ' done' : '') },
      mk('div', { class: 'nbc-top' },
        mk('span', { class: 'nbc-num', text: 'CH ' + String(c.num).padStart(2, '0') }),
        mk('h3', { text: c.title }),
        done ? mk('span', { class: 'nbc-badge', text: '🎖', title: c.badge }) : null
      ),
      mk('p', { text: c.blurb }),
      mk('div', { class: 'chips' }, ...c.concepts.map(x => mk('span', { class: 'chip', text: x }))),
      objList,
      go
    );
  }

  function chaptersTab() {
    const next = Save.nextUp();
    const intro = mk('p', {
      class: 'dim',
      style: { fontSize: '.85rem', marginBottom: '.9rem' },
      html: next
        ? `Next up: <b style="color:var(--amber)">${CHAPTER[next].title}</b>. Each chapter is Brief → Experiment → Debrief. Clear every objective to earn its badge.`
        : 'All seven chapters cleared. Revisit any station, or go build something of your own.'
    });
    return mk('div', {}, statRow(), intro,
      mk('div', { class: 'nb-grid' }, ...CHAPTERS.map(chapterCard)));
  }

  /* ---------------- badges ---------------- */
  function badgesTab() {
    const grid = mk('div', { class: 'nb-grid' });
    for (const c of CHAPTERS) {
      const on = Save.data.badges.includes(c.badge);
      const card = mk('div', {
        class: 'nb-card' + (on ? ' done' : ''),
        style: on ? {} : { opacity: '.55' }
      },
        mk('div', { class: 'nbc-top' },
          mk('span', { class: 'nbc-badge', text: on ? '🎖' : '🔒' }),
          mk('h3', { text: on ? c.badge : 'Locked badge' })
        ),
        mk('p', { text: on ? `Earned for clearing ${c.title}.` : `Clear all objectives in ${c.title} to earn “${c.badge}”.` }),
        mk('div', { class: 'chips' }, ...c.concepts.slice(0, 3).map(x => mk('span', { class: 'chip' + (on ? ' on' : ''), text: x })))
      );
      grid.appendChild(card);
    }

    const all = Save.doneCount() === 7;
    const note = mk('div', { class: 'callout' + (all ? ' tip' : '') },
      mk('span', { class: 'ic', text: all ? '★' : '◎' }),
      mk('span', {
        html: all
          ? '<b>Full internship complete.</b> Seven badges, one working understanding of deep learning. The next badge is the one you make yourself.'
          : 'Badges are just bookkeeping for curiosity. The real record is the notebook page you could now write from memory.'
      })
    );

    return mk('div', {}, statRow(), note, grid);
  }

  /* ---------------- library ---------------- */
  function libraryTab() {
    const concepts = mk('div', { class: 'chips', style: { marginTop: '.4rem' } });
    const seen = new Set();
    for (const c of CHAPTERS) for (const k of c.concepts) {
      if (seen.has(k)) continue;
      seen.add(k);
      concepts.appendChild(mk('span', { class: 'chip', text: k }));
    }

    return mk('div', {},
      mk('p', {
        class: 'dim',
        style: { fontSize: '.86rem', lineHeight: '1.6', marginBottom: '1rem' },
        html: 'EPOCH is an original game, but the curriculum is modelled on the resources the field actually agrees on. ' +
          'All of them are free. When a chapter here feels too small, one of these goes deeper.'
      }),
      mk('div', { style: { display: 'grid', gap: '.6rem' } },
        ...COURSES.map(co => mk('a', { class: 'course', href: co.url, target: '_blank', rel: 'noopener' },
          mk('div', { class: 'ci', text: co.icon }),
          mk('div', {},
            mk('h4', { text: co.title }),
            mk('p', { text: co.desc }),
            mk('div', { class: 'cu', text: co.cu })
          )
        ))
      ),
      mk('h3', { style: { fontFamily: 'var(--f-body)', fontSize: '1rem', margin: '1.6rem 0 .3rem' }, text: 'Concept index' }),
      mk('p', { class: 'dim', style: { fontSize: '.8rem' }, text: 'Every idea the internship covers, in the order you meet it.' }),
      concepts,
      mk('div', { class: 'callout mt2' },
        mk('span', { class: 'ic', text: '☕' }),
        mk('span', { html: '<b>How to actually learn this.</b> Watch a lecture, then close the tab and rebuild the smallest version from memory. ' +
          'The gap between recognising code and writing code is the entire skill.' })
      )
    );
  }

  /* ---------------- render ---------------- */
  function render() {
    const head = mk('div', { class: 'nb-head' },
      mk('div', {},
        mk('h2', { text: 'Intern Notebook' }),
        mk('p', { text: 'Gradient Lab · record of work' })
      ),
      mk('button', { class: 'ls-close', title: 'Close (Esc)', text: '✕', onclick: close })
    );

    const tabs = mk('div', { class: 'nb-tabs' });
    for (const t of TABS) {
      const b = mk('button', { class: 'step-btn' + (t.id === cur ? ' active' : '') },
        mk('span', { class: 'dot' }), mk('span', { text: t.label })
      );
      b.addEventListener('click', () => { cur = t.id; Sound.sfx('click'); render(); });
      tabs.appendChild(b);
    }

    const body = mk('div', { class: 'ls-body' },
      cur === 'chapters' ? chaptersTab() : cur === 'badges' ? badgesTab() : libraryTab()
    );

    const reset = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Reset progress' });
    reset.addEventListener('click', () => {
      if (!confirm('Erase all XP, badges and chapter progress? This cannot be undone.')) return;
      Save.reset();
      close();
      toast('Progress reset. Fresh intern, same lab.', '', '↺');
      window.dispatchEvent(new CustomEvent('progress-reset'));
    });

    const foot = mk('div', { class: 'ls-foot' },
      mk('span', { class: 'dim mono', style: { fontSize: '.62rem' }, text: 'progress saves automatically' }),
      mk('div', { class: 'spacer' }),
      reset,
      mk('button', { class: 'btn btn-sm btn-primary', text: 'Back to the lab', onclick: close })
    );

    root.innerHTML = '';
    root.appendChild(mk('div', { class: 'sheet' }, head, tabs, body, foot));
  }

  return {
    open, close,
    toggle(tab) { isOpen ? close() : open(tab); },
    get isOpen() { return isOpen; }
  };
})();
