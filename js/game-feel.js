/* ============================================================
   game-feel.js — EPOCH feedback director
   Small, readable feedback for actions; bigger celebration for mastery.
   Respects reduced motion and never blocks gameplay input.
   ============================================================ */
'use strict';

const GameFeel = (() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let lastActionAt = 0;
  let combo = 0;
  let comboUntil = 0;

  const $ = id => document.getElementById(id);

  function pulse(el, kind = 'pop') {
    if (!el || reduced) return;
    el.classList.remove('gf-pop', 'gf-success', 'gf-error');
    // Restart the CSS animation without forcing a layout read.
    requestAnimationFrame(() => {
      el.classList.add(kind === 'success' ? 'gf-success' : kind === 'error' ? 'gf-error' : 'gf-pop');
      window.setTimeout(() => el.classList.remove('gf-pop', 'gf-success', 'gf-error'), 520);
    });
  }

  function announce(message) {
    let live = $('gameAnnounce');
    if (!live) {
      live = document.createElement('div');
      live.id = 'gameAnnounce';
      live.className = 'sr-only';
      live.setAttribute('role', 'status');
      live.setAttribute('aria-live', 'polite');
      document.body.appendChild(live);
    }
    live.textContent = '';
    window.setTimeout(() => { live.textContent = message; }, 30);
  }

  function action({ label = 'ACTION COMPLETE', detail = '', color = '#5fd3c4', sound = 'objective', intensity = 'small', target = null } = {}) {
    const now = performance.now();
    if (now - lastActionAt < 110) return;
    lastActionAt = now;

    if (target) pulse(typeof target === 'string' ? $(target) : target, 'success');
    if (window.Sound?.sfx) Sound.sfx(sound);

    if (window.VFX) {
      const x = 320, y = 180;
      if (intensity === 'large') VFX.researchBreakthrough?.(x, y, label);
      else if (intensity === 'medium') VFX.celebration(x, y, 'small');
      else VFX.spawnPop(x, y, label, color, 1.05);
    }
    announce(detail ? label + '. ' + detail : label);
  }

  function objective({ label = 'EXPERIMENT VERIFIED', detail = '', amount = 0, target = null } = {}) {
    const now = performance.now();
    combo = now < comboUntil ? Math.min(combo + 1, 3) : 1;
    comboUntil = now + 9000;
    const tiers = ['CLEAN', 'FLOW', 'RESEARCH STREAK'];
    const tier = tiers[combo - 1];
    action({
      label: tier + ' · ' + label,
      detail,
      sound: combo === 3 ? 'xpLarge' : 'research',
      intensity: combo === 3 ? 'medium' : 'small',
      target
    });
    if (amount > 0 && window.VFX) {
      VFX.spawnPop(320, 205, '+' + amount + ' XP', '#ffb35c', combo === 3 ? 1.25 : 1.05);
    }
    return { combo, tier };
  }

  function chapter({ title = 'CHAPTER CLEARED', badge = 'NEW BADGE' } = {}) {
    combo = 0;
    comboUntil = 0;
    action({
      label: 'RESEARCH BREAKTHROUGH',
      detail: title + '. ' + badge + ' unlocked.',
      sound: 'chapterComplete',
      intensity: 'large'
    });
    if (window.VFX) {
      // The action above already played the single large breakthrough burst.
      window.setTimeout(() => VFX.badgeEarned(320, 145, badge), 260);
    }
  }

  function failure({ label = 'NOT QUITE', detail = 'Inspect the result, adjust one thing, and run the experiment again.' } = {}) {
    combo = 0;
    comboUntil = 0;
    action({ label, detail, sound: 'err', intensity: 'small' });
    announce(detail);
  }

  function resetCombo() {
    combo = 0;
    comboUntil = 0;
  }

  return { action, objective, chapter, failure, resetCombo, get combo() { return combo; } };
})();

window.GameFeel = GameFeel;
