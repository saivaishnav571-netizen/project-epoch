/* ============================================================
   main.js — boot, HUD, dialogue bookends, shortcuts, progression
   Enhanced with VFX, daily rewards, streaks, game feel
   ============================================================ */
'use strict';

(function () {

  const $boot = $('#boot');
  const $game = $('#game');
  const $btnStart = $('#btnStart');
  const $btnNext = $('#btnNext');

  Save.load();
  Sound.setEnabled(Save.setting('sfx'));
  Sound.setMusic(Save.setting('music'));

  /* ============================================================
     VFX init
     ============================================================ */
  VFX.init($('#hub'));
  VFX.setShakeStrength(Save.setting('shake') / 100 || 1);

  /* ============================================================
     TITLE BACKGROUND — a drifting little network
     ============================================================ */
  (function titleFx() {
    const cv = $('#titlefx');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let W = 1, H = 1, dpr = 1;
    const nodes = [];
    const pulses = [];

    function seed() {
      nodes.length = 0;
      pulses.length = 0;
      const n = Math.round(clamp(W * H / 24000, 24, 62));
      for (let i = 0; i < n; i++) {
        nodes.push({
          x: rand(0, W), y: rand(0, H),
          vx: rand(-7, 7), vy: rand(-7, 7),
          r: rand(.9, 2.4), ph: rand(0, TAU),
          hue: pick(['255,179,92', '95,211,196', '155,140,255', '255,107,138'])
        });
      }
      for (let i = 0; i < 5; i++) {
        pulses.push({ a: randInt(0, n - 1), b: randInt(0, n - 1), t: rand(0, 1), sp: rand(.12, .3) });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function draw(t, dt) {
      if (cv.offsetParent === null) return;
      ctx.clearRect(0, 0, W, H);

      /* atmosphere */
      const g1 = ctx.createRadialGradient(W * .5, H * .3, 10, W * .5, H * .3, Math.max(W, H) * .55);
      g1.addColorStop(0, 'rgba(255,179,92,.09)');
      g1.addColorStop(.5, 'rgba(155,140,255,.035)');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      if (!reduce) {
        for (const n of nodes) {
          n.x += n.vx * dt;
          n.y += n.vy * dt;
          if (n.x < -20) n.x = W + 20;
          if (n.x > W + 20) n.x = -20;
          if (n.y < -20) n.y = H + 20;
          if (n.y > H + 20) n.y = -20;
        }
      }

      const R = 132;
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > R * R) continue;
          const d = Math.sqrt(d2);
          const al = (1 - d / R) * .16;
          ctx.strokeStyle = `rgba(${a.hue},${al})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (const p of pulses) {
        const a = nodes[p.a], b = nodes[p.b];
        if (!a || !b) continue;
        if (!reduce) {
          p.t += p.sp * dt;
          if (p.t > 1) { p.t = 0; p.a = p.b; p.b = randInt(0, nodes.length - 1); }
        }
        const x = lerp(a.x, b.x, p.t), y = lerp(a.y, b.y, p.t);
        ctx.fillStyle = 'rgba(242,233,216,.7)';
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, TAU); ctx.fill();
      }

      for (const n of nodes) {
        const tw = .55 + .45 * Math.sin(t * 1.6 + n.ph);
        ctx.fillStyle = `rgba(${n.hue},${.35 + tw * .5})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(${n.hue},${.08 * tw})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 4, 0, TAU); ctx.fill();
      }
    }

    resize();
    window.addEventListener('resize', resize);
    rafLoop(draw);
  })();

  /* ============================================================
     HUD
     ============================================================ */
  const RANKS = [
    'Intern', 'Junior Intern', 'Lab Assistant', 'Research Assistant',
    'Associate', 'Engineer', 'Senior Engineer', 'Staff Researcher', 'Head of the Lab'
  ];

  function refreshHUD() {
    const lv = Save.level();
    $('#lvlNum').textContent = lv;
    $('#xpfill').style.width = (Save.levelProgress() * 100).toFixed(1) + '%';
    $('#xpTxt').textContent = Save.xp + ' XP';
    $('#lvlNum').title = RANKS[lv - 1] || 'Intern';

  }

  let prevLevel = Save.level();
  let prevDone = Save.doneCount();

  Save.on(() => {
    const lv = Save.level();
    if (lv > prevLevel) {
      prevLevel = lv;
      Sound.sfx('level');
      VFX?.levelUp?.(320, 180);
      GameFeel?.pulse?.($('#lvlNum'), 'success');
      toast('LEVEL ' + lv + ' — ' + (RANKS[lv - 1] || 'Intern'), 'ok', '▲');
    } else {
      prevLevel = lv;
    }
    refreshHUD();
    if (Save.doneCount() !== prevDone) { prevDone = Save.doneCount(); refreshHint(); World.refresh(); }
  });

  /* ============================================================
     HINT BAR
     ============================================================ */
  function refreshHint() {
    const next = Save.nextUp();
    const done = Save.doneCount();
    $('#hintProg').textContent = done + ' / 7 chapters';
    if (!next) {
      $('#hintText').textContent = 'Internship complete. Revisit any station, or open the Library (L).';
      if ($btnNext) $btnNext.classList.add('hidden');
      return;
    }
    const ch = CHAPTER[next];
    $('#hintText').textContent = 'Next: CH ' + String(ch.num).padStart(2, '0') + ' ' + ch.short + ' — ' + ch.blurb;
    if ($btnNext) {
      $btnNext.classList.remove('hidden');
      $btnNext.title = 'Open CH ' + String(ch.num).padStart(2, '0') + ' · ' + ch.title + ' (C)';
      $btnNext.setAttribute('aria-label', 'Open next chapter: ' + ch.title);
    }
  }

  /* Jump straight to the next chapter without walking the lab. */
  function goNext() {
    const id = Save.nextUp();
    if (!id) {
      toast('Internship complete — revisit any station, or open the Library (L).', '', '★');
      return;
    }
    if (Hub.scene === 'world') {
      Hub.enterLabWorld();
      setTimeout(() => Hub.openStationById(id), 240);
    } else {
      Hub.openStationById(id);
    }
  }

  function tickHint() {
    if (!Hub.isStarted) return;
    if (Hub.scene === 'world') {
      $('#hintText').textContent = 'The Frontier — walk the lantern trail, press E at a beacon or talk to a frontier local, or return through the Gate.';
      $('#hintProg').textContent = Save.doneCount() + ' / 7 beacons';
      return;
    }
    const near = Hub.near;
    if (near && Save.unlocked(near.id)) {
      const ch = CHAPTER[near.id];
      $('#hintText').textContent = 'Press E to open CH ' + String(ch.num).padStart(2, '0') + ' · ' + ch.title;
    } else if (near) {
      $('#hintText').textContent = 'Locked station. Finish the previous chapter first.';
    } else {
      refreshHint();
    }
  }
  setInterval(tickHint, 280);

  /* ============================================================
     SOUND & SETTINGS
     ============================================================ */
  const $sound = $('#btnSound');
  function paintSound() {
    const on = Sound.on;
    $sound.classList.toggle('muted', !on);
    $sound.textContent = on ? '♪' : '✕';
    $sound.title = on ? 'Sound on — click to mute' : 'Sound off — click to unmute';
  }
  paintSound();

  $sound.addEventListener('click', () => {
    const on = !Sound.on;
    Sound.setEnabled(on);
    Sound.setMusic(on);
    Save.setSetting('sfx', on);
    Save.setSetting('music', on);
    paintSound();
    if (on) Sound.sfx('pop');
  });

  /* ============================================================
     AUDIO & DISPLAY SETTINGS
     ============================================================ */
  const $settingsBtn = $('#btnSettings');
  const $settingsPanel = $('#settingsPanel');
  const SETTINGS_DEFAULTS = { volMaster: 75, volMusic: 70, volSfx: 90, shake: 100, volShake: 100 };

  function readSetting(k) {
    const v = Save.setting(k);
    return (v === undefined || v === null) ? SETTINGS_DEFAULTS[k] : v;
  }

  /* Apply saved mix levels before the first frame so boot is not loud. */
  Sound.setVolumes({
    master: readSetting('volMaster') / 100,
    music: readSetting('volMusic') / 100,
    sfx: readSetting('volSfx') / 100
  });
  VFX.setShakeStrength(readSetting('shake') / 100);

  function paintSettings() {
    for (const id of ['volMaster', 'volMusic', 'volSfx', 'volShake']) {
      const v = readSetting(id);
      const input = $('#' + id);
      const out = $('#' + id + 'Val');
      if (input) input.value = v;
      if (out) out.textContent = v;
    }
  }

  function setSettingsOpen(open) {
    if (!open && $settingsPanel.classList.contains('hidden')) return;
    if (open) {
      paintSettings();
      $settingsPanel.classList.remove('hidden');
      $settingsBtn.setAttribute('aria-expanded', 'true');
      setTimeout(() => $('#volMaster')?.focus(), 0);
    } else {
      $settingsPanel.classList.add('hidden');
      $settingsBtn.setAttribute('aria-expanded', 'false');
      $settingsBtn.focus?.();
    }
  }

  function bindRange(id, key, apply) {
    const input = $('#' + id);
    if (!input) return;
    const out = $('#' + id + 'Val');
    input.addEventListener('input', () => {
      const v = Number(input.value);
      if (out) out.textContent = v;
      apply(v);
    });
    input.addEventListener('change', () => Save.setSetting(key, Number(input.value)));
  }

  bindRange('volMaster', 'volMaster', v => Sound.setVolume('master', v / 100));
  bindRange('volMusic', 'volMusic', v => Sound.setVolume('music', v / 100));
  bindRange('volSfx', 'volSfx', v => Sound.setVolume('sfx', v / 100));
  bindRange('volShake', 'shake', v => VFX.setShakeStrength(v / 100));

  $settingsBtn?.addEventListener('click', () => {
    const open = $settingsPanel.classList.contains('hidden');
    setSettingsOpen(open);
    Sound.sfx(open ? 'open' : 'close');
  });
  $('#btnSettingsClose')?.addEventListener('click', () => setSettingsOpen(false));
  document.addEventListener('pointerdown', e => {
    if ($settingsPanel.classList.contains('hidden')) return;
    if ($settingsPanel.contains(e.target) || $settingsBtn.contains(e.target)) return;
    setSettingsOpen(false);
  });
  paintSettings();

  /* ============================================================
     OVERLAYS
     ============================================================ */
  $('#btnWorld').addEventListener('click', () => { Sound.sfx('open'); Hub.toggleWorld(); });
  $btnNext?.addEventListener('click', () => { Sound.sfx('click'); goNext(); });
  window.addEventListener('enter-gradient-lab', () => enterLab());
  $('#btnNotes').addEventListener('click', () => { Sound.sfx('click'); Notebook.open('chapters'); });
  $('#btnLib').addEventListener('click', () => { Sound.sfx('click'); Notebook.open('library'); });
  $('#btnTrials').addEventListener('click', () => { Sound.sfx('open'); Trials.open(); });
  window.addEventListener('trials-closed', () => { Hub.refresh(); refreshHint(); });

  window.addEventListener('notebook-closed', () => {
    Hub.refresh();
    refreshHint();
  });

  window.addEventListener('progress-reset', () => {
    Guild.reset();
    prevLevel = Save.level();
    prevDone = Save.doneCount();
    refreshHUD();
    refreshHint();
    Hub.refresh();
    World.refresh();
  });

  function blocked() {
    return LessonUI.isOpen || Notebook.isOpen || Trials.isOpen || Dialogue.active || World.isOpen || !$boot.classList.contains('hidden') || !$settingsPanel.classList.contains('hidden');
  }

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$settingsPanel.classList.contains('hidden')) { setSettingsOpen(false); return; }
      if (Notebook.isOpen) { Notebook.close(); return; }
      if (Trials.isOpen) { Trials.close(); return; }
      return;
    }
    if (blocked()) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); Notebook.open('chapters'); }
    else if (e.key === 'l' || e.key === 'L') { e.preventDefault(); Notebook.open('library'); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); Trials.open(); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); Hub.toggleWorld(); }
    else if (e.key === 'c' || e.key === 'C') { e.preventDefault(); goNext(); }
  });

  /* ============================================================
     DAILY REWARD UI
     ============================================================ */
  function showDailyReward() {
    const daily = Save.claimDaily();
    if (daily.claimed) {
      toast('Welcome back to the lab. Your research record is ready.', '', '◈');
      if (daily.streak > 1) setTimeout(() => toast(`${daily.streak}-day research rhythm · no pressure to keep a streak`, '', '✦'), 520);
    }
  }

  /* ============================================================
     DIALOGUE
     ============================================================ */
  const INTRO = [
    { who: 'vela', text: "There you are. Welcome to the **Gradient Lab** — I'm Dr. Vela. You must be the new intern." },
    { who: 'you', text: "I am. And honestly? I'm not sure I could tell you what a neural network actually __is__ yet." },
    { who: 'vela', text: "Good. The people who are sure usually aren't. We don't do lectures here. You'll learn by **breaking things**." },
    { who: 'vela', text: "Seven stations. Each one is a question you have to answer with your hands, not your notes." },
    { who: 'vela', text: "Start at the neuron desk — the amber screen on the left. Separate two colours with one straight line. You'll hit a wall. That wall is the reason this entire field exists." },
    { who: 'pixel', text: "mrrp." },
    { who: 'vela', text: "That's **Pixel**. She supervises. She has never once been wrong about a loss curve." },
    { who: 'sys', text: "CONTROLS — __WASD__ or __arrows__ to walk · __E__ to use a station · __N__ notebook · __L__ library", fast: true }
  ];

  const OUTRO = {
    neuron: [
      { who: 'vela', text: "You found the wall. One line can never solve XOR — not because you weren't clever enough, but because of the geometry." },
      { who: 'vela', text: "Bend the space with a **hidden layer**, and the impossible becomes a straight line again. That's the trick everything else is built on." }
    ],
    loss: [
      { who: 'vela', text: "You just did gradient descent by hand. Feel how the step size decides everything?" },
      { who: 'vela', text: "Too small and you're still walking at midnight. Too large and you launch yourself clean over the valley. Every optimiser in the world is a smarter version of what you just did." }
    ],
    backprop: [
      { who: 'vela', text: "That blame you traced backwards — that's the **chain rule**, and it's the only reason deep networks train at all." },
      { who: 'vela', text: "Frameworks call it autograd. Underneath, it is exactly the arithmetic you just did, a few billion times." }
    ],
    data: [
      { who: 'vela', text: "You memorised the training set, and it cost you the test set. That's the most common mistake in the industry — you made it in five minutes instead of five months." },
      { who: 'vela', text: "Validation data is the only honest mirror you get. Keep it clean and keep it out of training." }
    ],
    conv: [
      { who: 'vela', text: "One 3×3 kernel, dragged across an image. That's a convolution. Stack a few and edges become textures, textures become parts, parts become faces." },
      { who: 'vela', text: "And you only had to learn nine numbers instead of millions. That's why vision works at all." }
    ],
    token: [
      { who: 'vela', text: "Words are coordinates now, and attention is a spotlight each word aims at the others." },
      { who: 'vela', text: "Everything since 2017 — translation, chat models, all of it — is that one idea, scaled up until it got frightening." }
    ],
    forge: [
      { who: 'vela', text: "You built it. Not imported it, not called it — built the layers, the forward pass, the backward pass, and the loop." },
      { who: 'vela', text: "That's the whole job. Everything after this is scale, data, and taste." },
      { who: 'pixel', text: "mrrp!" },
      { who: 'sys', text: "INTERNSHIP COMPLETE — 7 / 7 chapters. The lab is yours now. Go build something that didn't exist this morning.", fast: true }
    ]
  };

  function congrats(id) {
    const lines = OUTRO[id];
    if (!lines) return;
    Sound.sfx('ok');
    VFX?.celebration?.(320, 180, 'medium');
    setTimeout(() => {
      Dialogue.play(lines, () => {
        Hub.refresh();
        refreshHint();
        if (id === 'forge') {
          Sound.sfx('chapterComplete');
          VFX?.celebration?.(320, 180, 'large');
          toast('Internship complete — 7 / 7 chapters', 'ok', '★');
          setTimeout(() => toast('Your notebook is in the HUD. Keep it.', '', '📓'), 1200);
        }
      });
    }, 500);
  }

  const seenDone = new Set(ORDER.filter(id => Save.isDone(id)));

  window.addEventListener('lesson-closed', e => {
    const id = e.detail?.id;
    Hub.refresh();
    refreshHint();
    if (id && Save.isDone(id) && !seenDone.has(id)) {
      seenDone.add(id);
      congrats(id);
    }
  });

  /* ============================================================
     START
     ============================================================ */
  function enterLab() {
    World.close();
    $game.classList.remove('hidden');
    $game.style.opacity = '0';
    $game.style.transform = 'scale(0.98)';
    $game.style.transition = 'opacity 0.5s cubic-bezier(0.2,0.9,0.2,1), transform 0.5s cubic-bezier(0.2,0.9,0.2,1)';
    requestAnimationFrame(() => { $game.style.opacity = '1'; $game.style.transform = 'scale(1)'; });
    Hub.start(blocked);
    Hub.enterLabWorld();
    refreshHUD();
    refreshHint();
    Save.checkDaily();
    showDailyReward();
    setTimeout(() => {
      if (!Save.hasSeen('intro')) {
        Save.markSeen('intro');
        Dialogue.play(INTRO, () => toast('Tip: use the glowing Frontier Gate to explore the world, or press M to travel between the lab and frontier.', '', '◈'));
      } else Hub.refresh();
    }, 420);
  }

  function startGame() {
    if ($boot.classList.contains('hidden')) return;
    Sound.boot();
    Sound.sfx('whoosh');
    $boot.style.transition = 'opacity 0.5s, transform 0.5s';
    $boot.style.opacity = '0';
    $boot.style.transform = 'scale(1.02)';
    setTimeout(() => {
      $boot.classList.add('hidden');
      enterLab();
    }, 500);
  }
  $btnStart.addEventListener('click', startGame);
  window.addEventListener('keydown', e => {
    if (!$boot.classList.contains('hidden') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startGame();
    }
  });

  /* ============================================================
     RETURNING PLAYER — title reflects saved progress
     ============================================================ */
  (function bootState() {
    const done = Save.doneCount();
    if (!done || !$btnStart) return;
    $btnStart.textContent = '▶ CONTINUE';
    const next = Save.nextUp();
    const ch = next ? CHAPTER[next] : null;
    const nextLabel = ch
      ? 'CH ' + String(ch.num).padStart(2, '0') + ' · ' + ch.short
      : 'internship complete';
    const el = document.createElement('p');
    el.className = 'boot-progress';
    el.innerHTML =
      '<span class="bp-rank">' + (RANKS[Save.level() - 1] || 'Intern') + '</span>' +
      '<span class="bp-sep">·</span><span>' + done + ' / 7 chapters</span>' +
      '<span class="bp-sep">·</span><span class="bp-next">' + nextLabel + '</span>';
    $btnStart.parentNode.insertBefore(el, $btnStart);
  })();

  /* first paint of the HUD even before start, so numbers are right */
  refreshHUD();
  refreshHint();

  window.addEventListener('beforeunload', () => {
    Save.onSessionEnd();
    Save.save();
  });
})();

/* utils - use shared from util.js: rand, clamp, TAU, lerp, randInt, pick */