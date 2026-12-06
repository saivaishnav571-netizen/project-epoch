/* ============================================================
   state.js — chapters, progress, saving, streaks, progression
   ============================================================ */
'use strict';

const CHAPTERS = [
  {
    id: 'neuron', num: 1, title: 'The Neuron Desk', short: 'NEURON', color: '#ffb35c',
    blurb: 'One neuron, one straight line, one impossible puzzle.',
    badge: 'Line Cook', xp: 120,
    concepts: ['neuron', 'weights & bias', 'activation', 'decision boundary', 'linear separability', 'hidden layers'],
    stages: [
      { id: 'gate-or', label: 'Solve the OR gate', xp: 20 },
      { id: 'gate-and', label: 'Solve the AND gate', xp: 20 },
      { id: 'gate-xor', label: 'Realize XOR needs a hidden layer', xp: 30 }
    ]
  },
  {
    id: 'loss', num: 2, title: 'Loss Valley', short: 'LOSS', color: '#ff6b8a',
    blurb: 'How wrong are you? Now walk downhill until you are less wrong.',
    badge: 'Downhill Skier', xp: 120,
    concepts: ['loss', 'gradient', 'learning rate', 'overshoot', 'local minima'],
    stages: [
      { id: 'manual', label: 'Roll to the bottom by hand', xp: 25 },
      { id: 'auto', label: 'Reach the bottom with the update rule', xp: 25 },
      { id: 'diverge', label: 'Blow it up with a huge learning rate', xp: 20 }
    ]
  },
  {
    id: 'backprop', num: 3, title: 'The Blame Chain', short: 'BACKPROP', color: '#9b8cff',
    blurb: 'When the network is wrong, who exactly is to blame?',
    badge: 'Blame Auditor', xp: 140,
    concepts: ['forward pass', 'chain rule', 'gradients', 'weight update', 'autograd'],
    stages: [
      { id: 'forward', label: 'Run a forward pass by hand', xp: 25 },
      { id: 'chain', label: 'Trace gradients back through the chain', xp: 30 },
      { id: 'update', label: 'Update all weights with the gradients', xp: 25 }
    ]
  },
  {
    id: 'data', num: 4, title: 'The Data Kitchen', short: 'DATA', color: '#5fd3c4',
    blurb: 'Memorising the menu is not the same as learning to cook.',
    badge: 'Sous Chef', xp: 160,
    concepts: ['train/val split', 'overfitting', 'underfitting', 'capacity', 'regularisation'],
    stages: [
      { id: 'split', label: 'Split data and train on training only', xp: 30 },
      { id: 'overfit', label: 'Overfit a tiny model to see the gap', xp: 30 },
      { id: 'regularize', label: 'Add regularization to close the gap', xp: 30 }
    ]
  },
  {
    id: 'conv', num: 5, title: 'Convolution Corner', short: 'CONV', color: '#b8e986',
    blurb: 'A 3×3 stamp that can see edges, texture, and eventually faces.',
    badge: 'Kernel Smith', xp: 140,
    concepts: ['convolution', 'kernels', 'feature maps', 'weight sharing', 'hierarchy'],
    stages: [
      { id: 'kernel', label: 'Design kernels that detect edges', xp: 25 },
      { id: 'stack', label: 'Stack layers to see shapes', xp: 30 },
      { id: 'pool', label: 'Pool to build translation invariance', xp: 25 }
    ]
  },
  {
    id: 'token', num: 6, title: 'Token Arcade', short: 'TOKENS', color: '#9b8cff',
    blurb: 'Words become coordinates. Attention becomes a soft spotlight.',
    badge: 'Vector DJ', xp: 160,
    concepts: ['embeddings', 'similarity', 'attention', 'softmax', 'context'],
    stages: [
      { id: 'embedding', label: 'Solve king − man + woman = queen', xp: 30 },
      { id: 'attention', label: 'Use attention to resolve "it"', xp: 35 },
      { id: 'temp', label: 'Sharpen attention with temperature', xp: 25 }
    ]
  },
  {
    id: 'forge', num: 7, title: 'The Forge', short: 'FORGE', color: '#ffb35c',
    blurb: 'Assemble a network, train it from scratch, beat the spiral.',
    badge: 'Forgemaster', xp: 200,
    concepts: ['architecture', 'depth & width', 'training loop', 'hyperparameters', 'shipping'],
    stages: [
      { id: 'arch', label: 'Design a network that can solve the spiral', xp: 35 },
      { id: 'train', label: 'Train until validation loss converges', xp: 50 },
      { id: 'ship', label: 'Deploy and hit 95% accuracy', xp: 50 }
    ]
  }
];

const ORDER = CHAPTERS.map(c => c.id);
const CHAPTER = Object.fromEntries(CHAPTERS.map(c => [c.id, c]));

window.CHAPTERS = CHAPTERS;
window.ORDER = ORDER;
window.CHAPTER = CHAPTER;

const SAVE_KEY = 'epoch.save.v1';
const LEVEL_STEP = 180;

const Save = (() => {
  const fresh = () => ({
    v: 1,
    xp: 0,
    done: {},        // lessonId -> true
    obj: {},         // "lessonId:objId" -> true
    badges: [],
    seen: {},
    settings: { sfx: true, music: true, shake: 100, flash: 100, volMaster: 75, volMusic: 70, volSfx: 90 },
    forgeBest: 0,
    started: Date.now(),
    /* --- progression --- */
    streak: 0,
    lastPlayDate: null,
    dailyClaimed: null,
    totalPlayTime: 0,
    chaptersCompleted: 0,
    perfectChapters: 0,
    xpHistory: [],
    hintsUsed: 0,
    trials: { daily: {}, bestScore: 0, attempts: 0, review: {} },
    pixelPets: 0
  });

  let data = fresh();
  let listeners = [];
  let sessionStart = Date.now();

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        data = Object.assign(fresh(), p);
        data.settings = Object.assign({ sfx: true, music: true, shake: 100, flash: 100, volMaster: 75, volMusic: 70, volSfx: 90 }, p.settings || {});
        if (!data.xpHistory) data.xpHistory = [];
        if (!data.hintsUsed) data.hintsUsed = 0;
        data.trials = Object.assign({ daily: {}, bestScore: 0, attempts: 0, review: {} }, p.trials || {});
        data.trials.daily = Object.assign({}, (p.trials && p.trials.daily) || {});
        data.trials.review = Object.assign({}, (p.trials && p.trials.review) || {});
      }
    } catch (e) { /* ignore */ }
    return data;
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { }
  }
  function emit() { listeners.forEach(f => { try { f(data); } catch (e) { } }); }

  const api = {
    load, save,
    get data() { return data; },
    on(fn) { listeners.push(fn); return () => { listeners = listeners.filter(f => f !== fn); }; },
    reset() { data = fresh(); save(); emit(); },

    get xp() { return data.xp; },
    level() { return clamp(1 + Math.floor(data.xp / LEVEL_STEP), 1, 9); },
    levelProgress() { return (data.xp % LEVEL_STEP) / LEVEL_STEP; },
    levelFloor() { return Math.floor(data.xp / LEVEL_STEP) * LEVEL_STEP; },
    levelCeil() { return (Math.floor(data.xp / LEVEL_STEP) + 1) * LEVEL_STEP; },

    addXp(n, source = 'unknown') {
      data.xp += n;
      data.xpHistory.push({ amount: n, source, time: Date.now(), total: data.xp });
      if (data.xpHistory.length > 100) data.xpHistory.shift();
      save(); emit();
      return data.xp;
    },

    isDone(id) { return !!data.done[id]; },
    objDone(id, oid) { return !!data.obj[id + ':' + oid]; },

    completeObj(id, oid) {
      const k = id + ':' + oid;
      if (data.obj[k]) return false;
      data.obj[k] = true;
      const stage = CHAPTER[id]?.stages?.find(s => s.id === oid);
      const xp = stage?.xp ?? 10;
      data.xp += xp;
      data.xpHistory.push({ amount: xp, source: `obj:${id}:${oid}`, time: Date.now(), total: data.xp });
      save(); emit();
      return { xp, stage };
    },

    completeLesson(id) {
      if (data.done[id]) return false;
      data.done[id] = true;
      const ch = CHAPTER[id];
      data.xp += ch ? ch.xp : 100;
      data.xpHistory.push({ amount: ch?.xp ?? 100, source: `lesson:${id}`, time: Date.now(), total: data.xp });
      data.chaptersCompleted++;
      if (ch && !data.badges.includes(ch.badge)) data.badges.push(ch.badge);
      const allObj = ch?.stages?.every(s => data.obj[id + ':' + s.id]) ?? false;
      if (allObj) data.perfectChapters++;
      save(); emit();
      return true;
    },

    unlocked(id) {
      const i = ORDER.indexOf(id);
      if (i <= 0) return true;
      return !!data.done[ORDER[i - 1]];
    },
    nextUp() {
      for (const id of ORDER) if (!data.done[id]) return id;
      return null;
    },
    doneCount() { return ORDER.filter(id => data.done[id]).length; },

    markSeen(key) { data.seen[key] = true; save(); },
    hasSeen(key) { return !!data.seen[key]; },

    setSetting(k, v) { data.settings[k] = v; save(); emit(); },
    setting(k) { return data.settings[k]; },

    /* --- streak & daily --- */
    onSessionStart() { sessionStart = Date.now(); },
    onSessionEnd() { data.totalPlayTime += Date.now() - sessionStart; save(); },

    checkDaily() {
      const today = todayKey();
      if (data.lastPlayDate !== today) {
        const yesterday = new Date(Date.now() - 86400000);
        const yKey = yesterday.getFullYear() + '-' + String(yesterday.getMonth() + 1).padStart(2, '0') + '-' + String(yesterday.getDate()).padStart(2, '0');
        if (data.lastPlayDate === yKey) {
          data.streak++;
        } else if (data.lastPlayDate !== today) {
          data.streak = 1;
        }
        data.lastPlayDate = today;
        data.dailyClaimed = null;
        save(); emit();
      }
      return data.streak;
    },

    claimDaily() {
      const today = todayKey();
      if (data.dailyClaimed === today) return { claimed: false };
      data.dailyClaimed = today;
      save(); emit();
      return { claimed: true, reward: 0, streak: data.streak };
    },

    /* --- NEXUS knowledge trials --- */
    trialRecord(date) { return data.trials.daily[date] || null; },
    recordTrialAnswers(answers = [], score = 0) {
      data.trials.attempts = (data.trials.attempts || 0) + 1;
      data.trials.bestScore = Math.max(data.trials.bestScore || 0, score);
      for (const answer of answers) {
        const prior = data.trials.review[answer.id];
        if (answer.isCorrect) {
          if (prior && !prior.mastered) {
            const interval = [1, 3, 7, 14, 30][Math.min(prior.repetitions || 0, 4)];
            prior.intervalDays = interval;
            prior.repetitions = Math.min((prior.repetitions || 0) + 1, 5);
            prior.dueAt = Date.now() + interval * 86400000;
            prior.lastCorrectAt = Date.now();
            prior.lastReviewedAt = Date.now();
          }
        } else {
          data.trials.review[answer.id] = {
            id: answer.id, question: answer.question, options: answer.options,
            correct: answer.correct, explanation: answer.explanation, area: answer.area,
            misses: (prior?.misses || 0) + 1, mastered: false,
            repetitions: 0, intervalDays: 0, dueAt: Date.now(),
            lastMissedAt: Date.now(), lastReviewedAt: Date.now()
          };
        }
      }
      save(); emit();
    },

    completeTrial(date, score, total, answers = []) {
      const existing = data.trials.daily[date];
      data.trials.attempts = (data.trials.attempts || 0) + 1;
      data.trials.bestScore = Math.max(data.trials.bestScore || 0, score);
      for (const answer of answers) {
        const prior = data.trials.review[answer.id];
        if (answer.isCorrect) {
          if (prior && !prior.mastered) {
            const interval = [1, 3, 7, 14, 30][Math.min(prior.repetitions || 0, 4)];
            prior.intervalDays = interval;
            prior.repetitions = Math.min((prior.repetitions || 0) + 1, 5);
            prior.dueAt = Date.now() + interval * 86400000;
            prior.lastCorrectAt = Date.now();
            prior.lastReviewedAt = Date.now();
          }
        } else {
          data.trials.review[answer.id] = {
            id: answer.id, question: answer.question, options: answer.options,
            correct: answer.correct, explanation: answer.explanation, area: answer.area,
            misses: (prior?.misses || 0) + 1, mastered: false,
            repetitions: 0, intervalDays: 0, dueAt: Date.now(),
            lastMissedAt: Date.now(), lastReviewedAt: Date.now()
          };
        }
      }
      if (existing) {
        save(); emit();
        return { firstClear: false, xp: 0, record: existing };
      }
      const xp = Math.max(0, Math.min(total, score)) * 4;
      data.trials.daily[date] = { score, total, xp, completedAt: Date.now() };
      if (xp > 0) {
        data.xp += xp;
        data.xpHistory.push({ amount: xp, source: 'nexus-trial:' + date, time: Date.now(), total: data.xp });
        if (data.xpHistory.length > 100) data.xpHistory.shift();
      }
      save(); emit();
      return { firstClear: true, xp, record: data.trials.daily[date] };
    },
    petPixel() { data.pixelPets = (data.pixelPets || 0) + 1; save(); return data.pixelPets; },
    getPixelPets() { return data.pixelPets || 0; },
    getTrialStats() {
      return {
        bestScore: data.trials.bestScore || 0,
        attempts: data.trials.attempts || 0,
        completedDays: Object.keys(data.trials.daily || {}).length,
        reviewCount: Object.values(data.trials.review || {}).filter(item => !item.mastered && (item.dueAt || 0) <= Date.now()).length,
        scheduledCount: Object.values(data.trials.review || {}).filter(item => !item.mastered).length
      };
    },
    getTrialReview() {
      return Object.values(data.trials.review || {})
        .filter(item => !item.mastered && (item.dueAt || 0) <= Date.now())
        .sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));
    },
    getNextTrialReviewDue() {
      const due = Object.values(data.trials.review || {}).filter(item => !item.mastered && (item.dueAt || 0) > Date.now()).sort((a, b) => a.dueAt - b.dueAt)[0];
      return due ? due.dueAt : null;
    },
    gradeTrialReview(id, remembered) {
      const item = data.trials.review[id];
      if (!item || item.mastered) return false;
      const now = Date.now();
      if (remembered) {
        const interval = [1, 3, 7, 14, 30][Math.min(item.repetitions || 0, 4)];
        item.repetitions = Math.min((item.repetitions || 0) + 1, 5);
        item.intervalDays = interval;
        item.lastCorrectAt = now;
        item.dueAt = now + interval * 86400000;
      } else {
        item.repetitions = 0;
        item.intervalDays = 0;
        item.dueAt = now + 86400000;
      }
      item.lastReviewedAt = now;
      save(); emit();
      return { dueAt: item.dueAt, intervalDays: item.intervalDays };
    },
    markTrialReviewed(id) {
      const item = data.trials.review[id];
      if (!item) return false;
      item.mastered = true;
      item.lastCorrectAt = Date.now();
      save(); emit();
      return true;
    },

    getStreak() { return data.streak; },
    getTotalPlayTime() { return data.totalPlayTime + (Date.now() - sessionStart); },

    /* --- hints --- */
    useHint() { data.hintsUsed++; save(); },
    getHintsUsed() { return data.hintsUsed; },

    /* --- forge best --- */
    updateForgeBest(acc) { if (acc > data.forgeBest) { data.forgeBest = acc; save(); emit(); } },
    getForgeBest() { return data.forgeBest; },

    /* --- stats --- */
    getStats() {
      return {
        xp: data.xp,
        level: api.level(),
        chapters: data.chaptersCompleted,
        perfect: data.perfectChapters,
        badges: data.badges.length,
        streak: data.streak,
        playTime: api.getTotalPlayTime(),
        hintsUsed: data.hintsUsed,
        forgeBest: data.forgeBest
      };
    }
  };

  return api;
})();

window.Save = Save;

