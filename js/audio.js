/* ============================================================
   audio.js — WebAudio synth: sfx + generative ambience + music states
   ============================================================ */
'use strict';

const Sound = (() => {
  let ctx = null;
  let master, sfxBus, musicBus, musicDuck, delay, fb;
  let on = true, musicOn = true, booted = false;
  let schedTimer = null, nextTime = 0, chordIdx = 0, step16 = 0;
  let musicState = 'hub'; // 'hub' | 'lesson' | 'tense' | 'celebrate'
  let currentChords = null;

  /* Mixer state. Sliders are 0..1 and are squared into gain, so the middle
     of the travel sounds like the middle of the loudness range. */
  const volumes = { master: 0.75, music: 0.7, sfx: 0.9 };
  const level = v => Math.pow(Math.max(0, Math.min(1, Number(v) || 0)), 2);
  let ducked = false;
  let stepSide = 0;

  /* Generated one-shots live in assets/sfx (see tools/generate-sfx.py).
     They are decoded once and preferred over the synth voices; if a file is
     missing or cannot be decoded the synth below still plays, so sound never
     breaks on an old checkout. */
  const SAMPLE_FILES = {
    click: 'assets/sfx/ui-click.wav',
    hover: 'assets/sfx/ui-hover.wav',
    open: 'assets/sfx/ui-open.wav',
    close: 'assets/sfx/ui-close.wav',
    ok: 'assets/sfx/success.wav',
    err: 'assets/sfx/error.wav',
    fail: 'assets/sfx/error.wav',
    locked: 'assets/sfx/locked.wav',
    level: 'assets/sfx/level-up.wav',
    levelUp: 'assets/sfx/level-up.wav',
    badge: 'assets/sfx/badge.wav',
    objective: 'assets/sfx/objective.wav',
    chapterComplete: 'assets/sfx/chapter-complete.wav',
    research: 'assets/sfx/research.wav',
    step1: 'assets/sfx/step-grass-1.wav',
    step2: 'assets/sfx/step-grass-2.wav',
    step3: 'assets/sfx/step-grass-3.wav',
    stepLab: 'assets/sfx/step-lab.wav',
    type: 'assets/sfx/type.wav',
    whoosh: 'assets/sfx/whoosh.wav',
    gate: 'assets/sfx/gate.wav',
    talk: 'assets/sfx/talk.wav'
  };
  const sampleBuffers = Object.create(null);
  const sampleGain = {
    hover: 0.75, type: 0.85, click: 0.9,
    /* footsteps sit well under unity: the old synth step peaked near -26 dBFS
       at the bus, and a repeated sample at full gain stomps over the music */
    step1: 0.42, step2: 0.42, step3: 0.42,
    stepLab: 0.5
  };
  const STEP_VARIANTS = ['step1', 'step2', 'step3'];
  let stepVariant = 0;
  let samplesLoading = false;

  function loadSamples() {
    if (samplesLoading || !ctx || typeof fetch !== 'function') return;
    samplesLoading = true;
    /* several names share one file (level/levelUp, err/fail); fetch once and
       hand the decoded buffer to every alias. */
    for (const url of new Set(Object.values(SAMPLE_FILES))) {
      const names = Object.keys(SAMPLE_FILES).filter(n => SAMPLE_FILES[n] === url);
      if (names.every(n => sampleBuffers[n])) continue;
      fetch(url)
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('sfx ' + r.status))))
        .then(buf => ctx.decodeAudioData(buf))
        .then(decoded => { for (const name of names) sampleBuffers[name] = decoded; })
        .catch(() => { /* synth fallback stays available */ });
    }
  }

  function playSample(name, opts = {}) {
    /* footsteps rotate through three takes so a long walk never repeats one
       tick; the files already differ, so only a whisper of jitter is needed */
    let key = name;
    if (name === 'step') {
      stepVariant = (stepVariant + 1) % STEP_VARIANTS.length;
      key = STEP_VARIANTS[stepVariant];
    }
    const buf = sampleBuffers[key];
    if (!buf) return false;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    /* tiny pitch scatter keeps repeated clicks and typing from turning into a
       machine-gun; musical cues stay at their authored pitch. Steps pass
       their own micro-variation so a long walk never sounds metronomic. */
    if (opts.rate) {
      src.playbackRate.value = opts.rate;
    } else if (key === 'click' || key === 'type') {
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
    }
    const g = ctx.createGain();
    g.gain.value = opts.gain ?? sampleGain[key] ?? 1;
    src.connect(g);
    let out = g;
    /* Alternate feet sit slightly left and right of centre. It is a small
       effect, but it is what stops a walk reading as one repeated click. */
    if (opts.pan && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-1, Math.min(1, opts.pan));
      g.connect(pan);
      out = pan;
    }
    out.connect(sfxBus);
    src.start();
    return true;
  }

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    /* Master -> destination. Everything else is a child bus so the settings
       sliders can move one stem without touching the others. */
    master = ctx.createGain();
    master.gain.value = on ? level(volumes.master) : 0;
    master.connect(ctx.destination);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = level(volumes.sfx);
    sfxBus.connect(master);

    musicBus = ctx.createGain();
    musicBus.gain.value = musicOn ? level(volumes.music) : 0;
    /* A dedicated duck gain sits between the music and both its dry and
       delay paths, so dialogue can lower the whole bed in one move. */
    musicDuck = ctx.createGain();
    musicDuck.gain.value = ducked ? 0.3 : 1;
    musicBus.connect(musicDuck);
    delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    fb = ctx.createGain();
    fb.gain.value = 0.28;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1600;
    musicDuck.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(lp);
    lp.connect(master);
    musicDuck.connect(master);
    return ctx;
  }

  function boot() {
    if (booted) return;
    booted = true;
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    setMusicState('hub');
    /* The bed used to wait for the first sound toggle. Start it here, after
       the user gesture that boots the game, so the lab is never silent. */
    if (musicOn) startMusic();
    /* let boot settle before pulling ~1 MB of one-shots */
    setTimeout(loadSamples, 320);
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  function tone({ freq = 440, type = 'square', dur = 0.12, gain = 0.12, slide = 0, when = 0, attack = 0.005, dest = null, filter = 0 }) {
    if (!ctx) return;
    const t = (when || now()) + 0;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filter;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(dest || sfxBus);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur = 0.1, gain = 0.05, hp = 800) {
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start();
  }

  /* ======================== SFX DEFINITIONS ======================== */
  const SFX = {
    /* UI micro-feedback */
    click: () => { tone({ freq: 720, type: 'square', dur: 0.045, gain: 0.07, slide: 140 }); },
    hover: () => { tone({ freq: 1400, type: 'sine', dur: 0.03, gain: 0.02 }); },
    type: () => { tone({ freq: 1800 + Math.random() * 600, type: 'square', dur: 0.012, gain: 0.014 }); },
    pop: () => { tone({ freq: 520, type: 'sine', dur: 0.08, gain: 0.09, slide: 260 }); },
    toggle: () => { tone({ freq: 880, type: 'sine', dur: 0.06, gain: 0.05, slide: 200 }); },

    /* Success / progress */
    ok: () => {
      const t = now();
      [523.25, 659.25, 783.99].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.16, gain: 0.09, when: t + i * 0.07 }));
    },
    coin: () => {
      const t = now();
      tone({ freq: 987, type: 'square', dur: 0.06, gain: 0.06, when: t });
      tone({ freq: 1318, type: 'square', dur: 0.14, gain: 0.06, when: t + 0.06 });
    },
    xpSmall: () => { tone({ freq: 660, type: 'sine', dur: 0.1, gain: 0.08, slide: 300 }); },
    xpMedium: () => { tone({ freq: 523, type: 'triangle', dur: 0.15, gain: 0.09, slide: 400 }); },
    research: () => { const t = now(); [740, 988, 1480].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, gain: 0.055, when: t + i * 0.045 })); },
    xpLarge: () => {
      const t = now();
      [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.2, gain: 0.08, when: t + i * 0.06 }));
    },
    levelUp: () => {
      const t = now();
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.35, gain: 0.08, when: t + i * 0.07 }));
    },
    badge: () => {
      const t = now();
      [784, 988, 1175, 1568].forEach((f, i) =>
        tone({ freq: f, type: 'sine', dur: 0.6, gain: 0.07, when: t + i * 0.12 }));
    },
    objective: () => {
      const t = now();
      [659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.18, gain: 0.08, when: t + i * 0.05 }));
    },
    chapterComplete: () => {
      const t = now();
      [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.4, gain: 0.07, when: t + i * 0.06 }));
    },

    /* Negative / error */
    err: () => {
      tone({ freq: 190, type: 'sawtooth', dur: 0.18, gain: 0.07, slide: -70, filter: 900 });
      noise(0.08, 0.02, 400);
    },
    fail: () => {
      const t = now();
      [392, 349, 294, 261].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.22, gain: 0.07, when: t + i * 0.12 }));
    },
    locked: () => {
      tone({ freq: 220, type: 'square', dur: 0.12, gain: 0.06, slide: -100 });
      noise(0.06, 0.03, 300);
    },

    /* Transitions */
    open: () => {
      tone({ freq: 300, type: 'sine', dur: 0.28, gain: 0.06, slide: 420 });
      noise(0.18, 0.02, 1500);
    },
    close: () => { tone({ freq: 620, type: 'sine', dur: 0.2, gain: 0.05, slide: -380 }); },
    whoosh: () => { noise(0.35, 0.035, 500); },
    step: () => { tone({ freq: 160, type: 'sine', dur: 0.07, gain: 0.05, slide: -40 }); },
    tick: () => { tone({ freq: 2200, type: 'square', dur: 0.02, gain: 0.02 }); },

    /* Character / world */
    talk: () => {
      const t = now();
      tone({ freq: 440, type: 'triangle', dur: 0.16, gain: 0.05, when: t });
      tone({ freq: 587, type: 'triangle', dur: 0.2, gain: 0.045, when: t + 0.1 });
    },
    gate: () => {
      const t = now();
      tone({ freq: 220, type: 'sine', dur: 0.7, gain: 0.055, slide: 300, when: t });
      noise(0.5, 0.02, 1600);
    },
    meow: () => {
      const t = now();
      tone({ freq: 620, type: 'sawtooth', dur: 0.32, gain: 0.05, slide: 240, when: t, filter: 1400 });
      tone({ freq: 880, type: 'sine', dur: 0.3, gain: 0.035, slide: -300, when: t + 0.04 });
    },
    purr: () => {
      const t = now();
      for (let i = 0; i < 4; i++) {
        tone({ freq: 80 + Math.random() * 40, type: 'sine', dur: 0.3, gain: 0.02, when: t + i * 0.15 });
      }
    },
    footstep: () => { noise(0.03, 0.015, 200); },

    /* Teaching moments */
    insight: () => {
      const t = now();
      tone({ freq: 880, type: 'sine', dur: 0.4, gain: 0.06, slide: 400, when: t });
      tone({ freq: 1320, type: 'sine', dur: 0.3, gain: 0.04, when: t + 0.15 });
    },
    reveal: () => {
      const t = now();
      [440, 554, 659, 880].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.25, gain: 0.06, when: t + i * 0.08 }));
    },
    birdsong: () => {
      const t = now();
      [1960, 2480, 2210, 2790].forEach((f,i)=>
        tone({freq:f,type:'sine',dur:.11,gain:.018,slide:(i%2?180:-120),when:t+i*.12,attack:.012}));
    }
  };

  function sfx(name) {
    if (!on || !ctx) return;
    /* Steps get a small performance every time: alternating stereo side, a
       few percent of pitch scatter and a touch of loudness variation. */
    if (name === 'step') {
      stepSide = -stepSide || 1;
      if (playSample('step', {
        pan: stepSide * 0.14,
        rate: 0.97 + Math.random() * 0.06,
        gain: 0.42 * (0.88 + Math.random() * 0.24)
      })) return;
    } else if (name === 'stepLab') {
      if (playSample('stepLab', {
        rate: 0.985 + Math.random() * 0.03,
        gain: 0.5 * (0.9 + Math.random() * 0.2)
      })) return;
    } else if (playSample(name)) {
      return;
    }
    (SFX[name] || (name === 'level' ? SFX.levelUp : SFX.click))();
  }

  /* ======================== MUSIC STATES ======================== */
  const MUSIC_STATES = {
    hub: {
      chords: [
        [110.00, 164.81, 220.00, 261.63],
        [87.31, 130.81, 174.61, 220.00],
        [130.81, 196.00, 246.94, 329.63],
        [98.00, 146.83, 196.00, 246.94]
      ],
      tempo: 0.42, padGain: 0.04, bellChance: 0.18, bellGain: 0.02
    },
    frontier: {
      chords: [
        [146.83, 220.00, 293.66, 349.23],
        [130.81, 196.00, 261.63, 329.63],
        [174.61, 261.63, 349.23, 440.00],
        [116.54, 174.61, 233.08, 293.66]
      ],
      tempo: 0.62, padGain: 0.032, bellChance: 0.1, bellGain: 0.012
    },
    lesson: {
      chords: [
        [130.81, 196.00, 261.63, 329.63],   // Cmaj7
        [110.00, 164.81, 220.00, 277.18],   // Am7(add9)
        [146.83, 220.00, 293.66, 369.99],   // Dm9
        [98.00, 146.83, 196.00, 246.94]     // G
      ],
      tempo: 0.5,
      padGain: 0.03,
      bellChance: 0.12,
      bellGain: 0.015
    },
    tense: {
      chords: [
        [116.54, 174.61, 233.08, 277.18],   // Bbm7
        [110.00, 164.81, 220.00, 261.63],   // Am7
        [123.47, 185.00, 246.94, 293.66],   // Bm7b5
        [130.81, 196.00, 261.63, 311.13]    // Cm7
      ],
      tempo: 0.35,
      padGain: 0.05,
      bellChance: 0.08,
      bellGain: 0.018
    },
    celebrate: {
      chords: [
        [130.81, 196.00, 261.63, 329.63],   // Cmaj7
        [164.81, 246.94, 329.63, 415.30],   // Emaj7
        [196.00, 293.66, 392.00, 493.88],   // Gmaj7
        [220.00, 329.63, 440.00, 554.37]    // Amaj7
      ],
      tempo: 0.3,
      padGain: 0.06,
      bellChance: 0.3,
      bellGain: 0.03
    }
  };

  const PENTA = [440, 493.88, 523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5];

  function pad(freqs, when, dur, gain) {
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 700;
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = f * (i === 0 ? 1 : 2) * (1 + (Math.random() - .5) * 0.002);
      o.detune.value = (Math.random() - .5) * 8;
      o.connect(filt); filt.connect(g); g.connect(musicBus);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(gain, when + 1.6);
      g.gain.linearRampToValueAtTime(0.0001, when + dur + 2.2);
      o.start(when); o.stop(when + dur + 2.4);
    });
  }

  function bell(f, when, gain = 0.03) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(g); g.connect(musicBus);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 1.8);
    o.start(when); o.stop(when + 1.9);
  }

  function schedule() {
    if (!ctx || !musicOn || document.hidden) return;
    const state = MUSIC_STATES[musicState] || MUSIC_STATES.hub;
    const ahead = ctx.currentTime + 2.0;
    while (nextTime < ahead) {
      if (step16 % 16 === 0) {
        pad(state.chords[chordIdx % state.chords.length], nextTime, 5.6, state.padGain);
        chordIdx++;
      }
      if (Math.random() < state.bellChance) {
        bell(PENTA[Math.floor(Math.random() * PENTA.length)], nextTime + Math.random() * 0.5, state.bellGain);
      }
      nextTime += state.tempo;
      step16++;
    }
  }

  function setMusicState(state) {
    if (!MUSIC_STATES[state]) state = 'hub';
    musicState = state;
    chordIdx = 0;
    step16 = 0;
    nextTime = ctx ? ctx.currentTime + 0.3 : 0;
    schedule();
  }

  function startMusic() {
    if (!ctx) return;
    if (musicOn) musicBus.gain.setTargetAtTime(level(volumes.music), ctx.currentTime, 1.5);
    if (schedTimer) return;
    nextTime = ctx.currentTime + 0.3;
    schedTimer = setInterval(schedule, 600);
    schedule();
  }

  function stopMusic() {
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(0.0, ctx.currentTime, 0.4);
  }

  /* ======================== MIXER API ======================== */
  function setVolumes(next = {}) {
    for (const k of ['master', 'music', 'sfx']) {
      if (next[k] !== undefined) volumes[k] = Math.max(0, Math.min(1, Number(next[k]) || 0));
    }
    if (!ctx) return;
    master.gain.setTargetAtTime(on ? level(volumes.master) : 0, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(level(volumes.sfx), ctx.currentTime, 0.05);
    musicBus.gain.setTargetAtTime(musicOn ? level(volumes.music) : 0, ctx.currentTime, 0.08);
  }

  function setVolume(kind, value) {
    if (kind !== 'master' && kind !== 'music' && kind !== 'sfx') return;
    setVolumes({ [kind]: value });
  }

  /* Duck the music bed under spoken dialogue or narration. */
  function duckMusic(v) {
    ducked = !!v;
    if (!ctx) return;
    musicDuck.gain.setTargetAtTime(ducked ? 0.3 : 1, ctx.currentTime, 0.18);
  }

  function onVisibility() {
    if (!ctx) return;
    if (document.hidden) {
      if (schedTimer) { clearInterval(schedTimer); schedTimer = null; }
      /* Freeze oscillators and delay tails instead of scheduling into a
         tab nobody can hear. */
      if (ctx.state === 'running') ctx.suspend?.();
    } else {
      if (ctx.state === 'suspended') ctx.resume?.();
      if (musicOn) startMusic();
    }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }

  return {
    boot,
    sfx,
    preloadSamples: loadSamples,
    setMusicState,
    get on() { return on; },
    get musicOn() { return musicOn; },
    setEnabled(v) {
      on = !!v;
      if (master) master.gain.setTargetAtTime(on ? level(volumes.master) : 0.0, ctx.currentTime, 0.1);
    },
    setMusic(v) {
      musicOn = !!v;
      if (!ctx) return;
      if (musicOn) { startMusic(); } else { stopMusic(); }
    },
    setVolumes,
    setVolume,
    duckMusic,
    get volumes() { return { ...volumes }; },
    get voiceVolume() { return volumes.master; },
    get ducked() { return ducked; },
    get musicRunning() { return !!schedTimer; },
    get audioState() { return ctx ? ctx.state : 'none'; },
    toggle() { this.setEnabled(!on); return on; }
  };
})();
