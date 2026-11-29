/* ============================================================
   vfx.js — Game feel & visual effects system (pooled, accessible)
   ============================================================ */
'use strict';

const VFX = (() => {
  const W = 640, H = 360;
  let ctx = null, trailCtx = null, cv = null;
  let trauma = 0, shakeDecay = 1.8, shakeStrength = 1;
  let hitStopTimer = 0, hitStopId = 0, timeScale = 1;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- particle pool ---------- */
  const MAX_PARTICLES = 300;
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) particles.push({ life: 0 });

  function spawnParticle(p) {
    for (const pt of particles) {
      if (pt.life <= 0) {
        Object.assign(pt, {
          x: p.x, y: p.y,
          vx: p.vx ?? rand(-30, 30),
          vy: p.vy ?? rand(-40, 10),
          ax: p.ax ?? 0,
          ay: p.ay ?? 80,
          life: p.life ?? rand(0.5, 1.2),
          maxLife: p.life ?? 1,
          size: p.size ?? rand(3, 6),
          color: p.color ?? '#ffb35c',
          alpha: 1,
          spin: p.spin ?? rand(-4, 4),
          angle: 0,
          shrink: p.shrink ?? 1,
          gravity: p.gravity ?? true,
          additive: p.additive ?? false
        });
        return pt;
      }
    }
    return null;
  }

  function burst(config) {
    const { x, y, count = 12, colors = ['#ffb35c', '#5fd3c4', '#9b8cff', '#b8e986'], spread = Math.PI * 2, speed = 80, life = 1, size = 4, gravity = true } = config;
    for (let i = 0; i < count; i++) {
      const angle = (spread === Math.PI * 2) ? (i / count) * Math.PI * 2 + rand(-0.3, 0.3) : rand(-spread/2, spread/2);
      const spd = speed * (0.6 + Math.random() * 0.8);
      spawnParticle({
        x: x + Math.cos(angle) * 4, y: y + Math.sin(angle) * 4,
        vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
        ay: gravity ? 120 : 0,
        life: life * (0.7 + Math.random() * 0.6),
        size: size * (0.7 + Math.random() * 0.6),
        color: colors[Math.floor(Math.random() * colors.length)],
        spin: rand(-6, 6)
      });
    }
  }

  /* ---------- number pop pool ---------- */
  const MAX_POPS = 24;
  const pops = [];
  for (let i = 0; i < MAX_POPS; i++) pops.push({ life: 0 });

  function spawnPop(x, y, text, color = '#b8e986', scale = 1) {
    for (const p of pops) {
      if (p.life <= 0) {
        p.x = x; p.y = y; p.text = text; p.color = color;
        p.vy = -30; p.life = 1.2; p.scale = scale; p.alpha = 1;
        return p;
      }
    }
  }

  /* ---------- screen shake (trauma-based) ---------- */
  function addTrauma(amount) {
    if (reducedMotion) return;
    trauma = Math.min(1, trauma + amount);
  }

  function setShakeStrength(v) { shakeStrength = clamp(v, 0, 1); }

  /* ---------- hit-stop ---------- */
  function hitStop(duration = 0.06, slow = 0.08) {
    if (reducedMotion) return;
    hitStopId++;
    const myId = hitStopId;
    timeScale = slow;
    hitStopTimer = duration;
    setTimeout(() => {
      if (hitStopId === myId) timeScale = 1;
    }, duration * 1000);
  }

  function getTimeScale() { return timeScale; }

  /* ---------- update / draw ---------- */
  function update(dt) {
    const realDt = dt / Math.max(timeScale, 0.001);

    /* trauma decay (real time) */
    if (trauma > 0) {
      trauma = Math.max(0, trauma - shakeDecay * realDt);
    }

    /* particles */
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= realDt;
      if (p.life <= 0) continue;
      const t = 1 - p.life / p.maxLife;
      p.vx += p.ax * realDt;
      p.vy += (p.gravity ? p.ay : 0) * realDt;
      p.x += p.vx * realDt;
      p.y += p.vy * realDt;
      p.angle += p.spin * realDt;
      p.alpha = 1 - t * t;
    }

    /* number pops */
    for (const p of pops) {
      if (p.life <= 0) continue;
      p.life -= realDt;
      if (p.life <= 0) continue;
      p.y += p.vy * realDt;
      p.vy += 20 * realDt;
      p.alpha = p.life / 1.2;
      p.scale = 1 + (1 - p.life / 1.2) * 0.3;
    }

    /* hit-stop timer */
    if (hitStopTimer > 0) {
      hitStopTimer -= dt; // real time
    }
  }

  function draw(mainCtx, tCtx) {
    ctx = mainCtx; trailCtx = tCtx;
    if (!ctx) return;

    /* screen shake offset */
    let shakeX = 0, shakeY = 0;
    if (trauma > 0.01 && !reducedMotion) {
      const shake = trauma * trauma * shakeStrength;
      const t = performance.now() * 0.001 * 30;
      shakeX = Math.sin(t * 1.7) * 10 * shake;
      shakeY = Math.sin(t * 2.3) * 6 * shake;
    }
    ctx.save();
    ctx.translate(shakeX, shakeY);

    /* particles */
    if (trailCtx) {
      trailCtx.save();
      trailCtx.translate(shakeX, shakeY);
      for (const p of particles) {
        if (p.life <= 0) continue;
        trailCtx.save();
        trailCtx.translate(p.x, p.y);
        trailCtx.rotate(p.angle);
        trailCtx.globalAlpha = p.alpha;
        if (p.additive) trailCtx.globalCompositeOperation = 'lighter';
        trailCtx.fillStyle = p.color;
        const s = p.size * (1 - (1 - p.alpha) * p.shrink);
        if (s > 0.5) {
          trailCtx.fillRect(-s/2, -s/2, s, s);
        }
        trailCtx.restore();
      }
      trailCtx.restore();
    }

    /* number pops */
    for (const p of pops) {
      if (p.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.font = `${Math.round(14 * p.scale)}px "Space Mono", monospace`;
      ctx.fillStyle = p.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, p.x + shakeX, p.y + shakeY);
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- high-level effects ---------- */
  function xpPop(x, y, amount) {
    spawnPop(x, y, `+${amount} XP`, '#ffb35c', 1.1);
    burst({ x, y, count: 8, colors: ['#ffb35c', '#ffcf9a', '#f2e9d8'], speed: 60, life: 0.8, size: 3 });
    addTrauma(0.15);
    hitStop(0.04, 0.2);
  }

  function levelUp(x, y) {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        burst({ x, y, count: 18, colors: ['#b8e986', '#5fd3c4', '#9b8cff', '#ffb35c'], speed: 120, life: 1.5, size: 5 });
        addTrauma(0.4);
        hitStop(0.1, 0.05);
      }, i * 120);
    }
    spawnPop(x, y - 20, 'LEVEL UP!', '#b8e986', 1.5);
  }

  function badgeEarned(x, y, name) {
    burst({ x, y, count: 24, colors: ['#9b8cff', '#b8e986', '#ffb35c', '#5fd3c4'], speed: 100, life: 1.8, size: 6 });
    addTrauma(0.35);
    hitStop(0.08, 0.1);
    spawnPop(x, y - 10, `BADGE: ${name}`, '#9b8cff', 1.2);
  }

  function chapterComplete(x, y) {
    burst({ x, y, count: 30, colors: ['#b8e986', '#5fd3c4', '#ffb35c', '#9b8cff'], speed: 140, life: 2, size: 7 });
    addTrauma(0.5);
    hitStop(0.12, 0.05);
    spawnPop(x, y, 'CHAPTER COMPLETE', '#b8e986', 1.3);
  }

  function objectiveSolved(x, y) {
    burst({ x, y, count: 14, colors: ['#5fd3c4', '#b8e986', '#f2e9d8'], speed: 88, life: 1.05, size: 4 });
    addTrauma(0.12);
    hitStop(0.035, 0.18);
    spawnPop(x, y, 'EXPERIMENT VERIFIED', '#5fd3c4', 1.08);
  }

  function researchBreakthrough(x, y, title = 'RESEARCH BREAKTHROUGH') {
    if (reducedMotion) {
      spawnPop(x, y, title, '#b8e986', 1.2);
      return;
    }
    burst({ x, y, count: 38, colors: ['#b8e986', '#5fd3c4', '#ffb35c', '#9b8cff', '#f2e9d8'], speed: 150, life: 1.7, size: 6, gravity: false });
    burst({ x, y, count: 22, colors: ['#ffcf9a', '#5fd3c4'], speed: 72, life: 1.3, size: 3, spread: Math.PI });
    addTrauma(0.32);
    hitStop(0.075, 0.1);
    spawnPop(x, y - 18, title, '#b8e986', 1.35);
  }

  function stationActivate(x, y) {
    burst({ x, y, count: 6, colors: ['#9b8cff', '#5fd3c4'], speed: 50, life: 0.6, size: 3, gravity: false });
  }

  function errorShake(x, y) {
    addTrauma(0.25);
    hitStop(0.08, 0.1);
    burst({ x, y, count: 8, colors: ['#ff6b8a', '#ff4757'], speed: 40, life: 0.5, size: 3 });
  }

  function celebration(x, y, tier = 'medium') {
    const configs = {
      small: { count: 8, speed: 50, life: 0.8, size: 3, colors: ['#ffb35c', '#ffcf9a'] },
      medium: { count: 16, speed: 100, life: 1.2, size: 5, colors: ['#b8e986', '#5fd3c4', '#9b8cff'] },
      large: { count: 30, speed: 150, life: 2, size: 7, colors: ['#b8e986', '#5fd3c4', '#ffb35c', '#9b8cff', '#f2e9d8'] }
    };
    const c = configs[tier] || configs.medium;
    burst({ x, y, ...c });
    addTrauma(tier === 'large' ? 0.6 : tier === 'medium' ? 0.3 : 0.15);
  }

  function teachingHighlight(x, y, radius = 40, color = '#9b8cff') {
    const p = spawnParticle({
      x, y, vx: 0, vy: 0, ax: 0, ay: 0,
      life: 2, size: radius * 2, color, alpha: 0.15,
      spin: 0.3, shrink: 0, gravity: false, additive: true
    });
    if (p) {
      p.pulse = true;
      p.pulseSpeed = 1.5;
    }
    return p;
  }

  function clear() {
    for (const p of particles) p.life = 0;
    for (const p of pops) p.life = 0;
    trauma = 0;
  }

  return {
    init(c) { cv = c; },
    update,
    draw,
    addTrauma,
    setShakeStrength,
    hitStop,
    getTimeScale,
    spawnParticle,
    burst,
    spawnPop,
    xpPop,
    levelUp,
    badgeEarned,
    chapterComplete,
    researchBreakthrough,
    objectiveSolved,
    stationActivate,
    errorShake,
    celebration,
    teachingHighlight,
    clear,
    get trauma() { return trauma; }
  };
})();

