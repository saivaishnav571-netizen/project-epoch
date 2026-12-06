/* ============================================================
   hub.js — the Gradient Lab: room, player, cat, stations
   Enhanced with VFX, game feel, particle trails, screen shake
   ============================================================ */
'use strict';

const Hub = (() => {
  const W = 640, H = 360;
  const cv = $('#hub');
  const ctx = prepCanvas(cv, W, H);
  /* trail canvas for VFX particle trails */
  const trailCv = document.createElement('canvas');
  trailCv.width = cv.width;
  trailCv.height = cv.height;
  trailCv.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;';
  cv.parentNode.insertBefore(trailCv, cv);
  const trailCtx = trailCv.getContext('2d');
  const markersEl = $('#markers');
  const walkhintEl = $('#walkhint');
  let scene = 'lab';
  const Frontier = window.FrontierWorld;
  const FrontierRenderer = window.FrontierRenderer;
  const WORLD_W = Frontier.WIDTH, WORLD_H = Frontier.HEIGHT;
  const worldNodes = Frontier.QUESTS;
  const worldLayout = Frontier.generate(0x45504f43);
  const worldCamera = { x:0, y:0 };
  let lastAmbientChirp = 0;
  const mini = document.createElement('div'); mini.className='world-minimap hidden'; mini.innerHTML='<div class="world-minimap-title">FIELD ATLAS <span>LIVE POSITION</span></div><canvas width="220" height="140" aria-label="Frontier map showing quest beacons, frontier folk, the return gate and player position"></canvas><div class="world-minimap-legend"><i class="quest-dot"></i> QUEST <i class="npc-dot"></i> FOLK <b>●</b> YOU <i class="gate-dot"></i> GATE</div>'; $('#stage-inner').appendChild(mini);
  const miniCtx = mini.querySelector('canvas').getContext('2d');

  /* short fade used when crossing between the lab and the frontier */
  const fadeEl = document.createElement('div');
  fadeEl.className = 'scene-fade';
  fadeEl.setAttribute('aria-hidden', 'true');
  $('#stage-inner').appendChild(fadeEl);
  let fadeTimer = null;
  function sceneFade(swap) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { swap(); return; }
    fadeEl.classList.add('on');
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => {
      swap();
      requestAnimationFrame(() => fadeEl.classList.remove('on'));
    }, 170);
  }

  const STATIONS = [
    { id: 'neuron', kind: 'desk', cx: 96, base: 172, use: { x: 96, y: 188 }, pin: { x: 96, y: 104, above: true } },
    { id: 'loss', kind: 'desk', cx: 240, base: 172, use: { x: 240, y: 188 }, pin: { x: 240, y: 104, above: true } },
    { id: 'backprop', kind: 'desk', cx: 400, base: 172, use: { x: 400, y: 188 }, pin: { x: 400, y: 104, above: true } },
    { id: 'data', kind: 'desk', cx: 544, base: 172, use: { x: 544, y: 188 }, pin: { x: 544, y: 104, above: true } },
    { id: 'conv', kind: 'console', cx: 27, top: 204, use: { x: 78, y: 248 }, pin: { x: 62, y: 190, above: true } },
    { id: 'token', kind: 'console', cx: 613, top: 204, use: { x: 562, y: 248 }, pin: { x: 578, y: 190, above: true } },
    { id: 'forge', kind: 'forge', cx: 320, cy: 309, use: { x: 320, y: 280 }, pin: { x: 320, y: 266 } }
  ];

  const SOLIDS = [
    { x: 50, y: 138, w: 92, h: 34 },
    { x: 194, y: 138, w: 92, h: 34 },
    { x: 354, y: 138, w: 92, h: 34 },
    { x: 498, y: 138, w: 92, h: 34 },
    { x: 4, y: 204, w: 46, h: 66 },
    { x: 590, y: 204, w: 46, h: 66 },
    { x: 282, y: 292, w: 76, h: 34 }
  ];

  const BOUNDS = { x0: 24, x1: 616, y0: 184, y1: 342 };

  const P = { x: 238, y: 242, dir: 1, walk: 0, moving: false, stepT: 0, movedOnce: false, squash: 1, stretch: 1 };
  const cat = { x: 250, y: 332, tx: 250, ty: 332, phase: 0, wait: 2, bubble: 0 };

  const dust = [];
  for (let i = 0; i < 28; i++) {
    dust.push({ x: rand(0, W), y: rand(0, H), vy: rand(3, 9), vx: rand(-4, 4), r: Math.random() < .3 ? 1.5 : 1, a: rand(.08, .3) });
  }

  /* ---------- footstep particles ---------- */
  const footprints = [];
  const MAX_FOOTPRINTS = 30;
  for (let i = 0; i < MAX_FOOTPRINTS; i++) footprints.push({ life: 0 });

  /* small dust puffs kicked up on each step */
  const puffs = [];
  for (let i = 0; i < 26; i++) puffs.push({ life: 0 });

  /* coloured motes orbiting each station */
  const motes = [];
  for (const st of STATIONS) {
    if (st.kind === 'forge') continue;
    for (let k = 0; k < 2; k++) {
      motes.push({
        st,
        a: rand(0, TAU),
        r: rand(10, 26),
        sp: rand(.14, .32) * (k % 2 ? 1 : -1),
        y0: st.kind === 'desk' ? 150 : 208,
        phase: rand(0, TAU),
        drift: rand(7, 18)
      });
    }
  }

  function spawnFootprint(x, y, dir) {
    for (const fp of footprints) {
      if (fp.life <= 0) {
        fp.x = x; fp.y = y; fp.dir = dir; fp.life = 1.2; fp.alpha = 0.4;
        return;
      }
    }
  }

  function spawnPuff(x, y, dir) {
    let n = 0;
    for (const p of puffs) {
      if (p.life > 0) continue;
      p.x = x + rand(-2, 2);
      p.y = y + rand(-1, 1);
      p.vx = -dir * rand(6, 14) + rand(-4, 4);
      p.vy = rand(-9, -3);
      p.life = p.max = rand(0.4, 0.7);
      p.r = rand(1, 2.2);
      if (++n >= 3) break;
    }
  }

  const held = new Set();
  const markerEls = {};
  let near = null;
  let catNear = false;
  let nearNpc = null;
  let lastPetAt = 0;
  let blocked = () => false;
  let started = false;
  let meowTimer = 14;
  let lastStationActivate = 0;

  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const bpx = (b, x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  /* ============================================================
     STATIC ROOM
     ============================================================ */
  const bg = document.createElement('canvas');
  bg.width = W; bg.height = H;
  paintRoom(bg.getContext('2d'));

  function paintRoom(b) {
    /* wall */
    const wall = b.createLinearGradient(0, 0, 0, 172);
    wall.addColorStop(0, '#2d2645');
    wall.addColorStop(.55, '#262038');
    wall.addColorStop(1, '#1e1a2b');
    b.fillStyle = wall; b.fillRect(0, 0, W, 172);

    for (let x = 64; x < W; x += 64) {
      b.fillStyle = 'rgba(0,0,0,.15)'; b.fillRect(x, 0, 1, 168);
      b.fillStyle = 'rgba(255,255,255,.028)'; b.fillRect(x + 1, 0, 1, 168);
    }
    b.fillStyle = '#332c4c'; b.fillRect(0, 104, W, 2);
    b.fillStyle = 'rgba(0,0,0,.22)'; b.fillRect(0, 106, W, 1);

    b.fillStyle = '#1a1626'; b.fillRect(0, 132, W, 40);
    b.fillStyle = '#141020'; b.fillRect(0, 166, W, 6);
    b.fillStyle = '#0f0b18'; b.fillRect(0, 170, W, 2);

    /* floor */
    const fl = b.createLinearGradient(0, 172, 0, H);
    fl.addColorStop(0, '#2b2233');
    fl.addColorStop(1, '#1a1423');
    b.fillStyle = fl; b.fillRect(0, 172, W, H - 172);
    for (let i = 0, y = 172; y < H; y += 17, i++) {
      b.fillStyle = 'rgba(0,0,0,.17)'; b.fillRect(0, y, W, 1);
      b.fillStyle = 'rgba(255,255,255,.017)'; b.fillRect(0, y + 1, W, 1);
      const off = (i % 2) ? 44 : 0;
      for (let x = -40 + off; x < W + 80; x += 88) {
        b.fillStyle = 'rgba(0,0,0,.11)'; b.fillRect(x, y + 2, 1, 15);
      }
    }

    /* rug */
    b.save();
    b.beginPath(); b.ellipse(320, 264, 198, 66, 0, 0, TAU);
    b.fillStyle = '#2c2139'; b.fill();
    b.strokeStyle = '#3d2e50'; b.lineWidth = 2; b.stroke();
    b.beginPath(); b.ellipse(320, 264, 178, 56, 0, 0, TAU);
    b.strokeStyle = 'rgba(155,140,255,.12)'; b.lineWidth = 1; b.stroke();
    b.beginPath(); b.ellipse(320, 264, 120, 38, 0, 0, TAU);
    b.strokeStyle = 'rgba(255,179,92,.08)'; b.lineWidth = 1; b.setLineDash([4, 6]); b.stroke();
    b.setLineDash([]);
    b.restore();

    /* window */
    bpx(b, 18, 24, 70, 78, '#3b3454');
    const sky = b.createLinearGradient(0, 27, 0, 99);
    sky.addColorStop(0, '#121a36'); sky.addColorStop(.7, '#1e2246'); sky.addColorStop(1, '#2a2447');
    b.fillStyle = sky; b.fillRect(21, 27, 64, 72);
    for (let i = 0; i < 16; i++) {
      const sx = 24 + (i * 37 % 58), sy = 31 + (i * 23 % 44);
      b.fillStyle = `rgba(255,255,255,${.2 + (i % 3) * .22})`;
      b.fillRect(sx, sy, 1, 1);
    }
    b.fillStyle = '#ffeec9'; b.beginPath(); b.arc(66, 45, 8, 0, TAU); b.fill();
    b.fillStyle = 'rgba(200,170,120,.25)';
    b.beginPath(); b.arc(63, 43, 2, 0, TAU); b.fill();
    b.beginPath(); b.arc(69, 48, 1.5, 0, TAU); b.fill();
    b.fillStyle = '#0c0a16';
    const skyline = [[21, 84, 9, 15], [31, 76, 7, 23], [39, 88, 10, 11], [50, 72, 8, 27], [59, 82, 11, 17], [71, 78, 14, 21]];
    for (const s of skyline) b.fillRect(s[0], s[1], s[2], s[3]);
    b.fillStyle = 'rgba(255,179,92,.35)';
    for (let i = 0; i < 14; i++) {
      const wx = 24 + (i * 29 % 56), wy = 80 + (i * 17 % 14);
      b.fillRect(wx, wy, 1, 1);
    }
    b.fillStyle = '#3b3454'; b.fillRect(52, 27, 2, 72); b.fillRect(21, 61, 64, 2);
    b.strokeStyle = '#3b3454'; b.lineWidth = 2; b.strokeRect(20, 26, 66, 74);
    b.fillStyle = '#4a4266'; b.fillRect(16, 98, 74, 3);

    /* poster */
    bpx(b, 186, 30, 64, 62, '#0f0d18');
    b.strokeStyle = '#3b3454'; b.lineWidth = 2; b.strokeRect(186, 30, 64, 62);
    b.strokeStyle = 'rgba(255,179,92,.45)'; b.lineWidth = 1;
    b.beginPath();
    b.moveTo(200, 48); b.lineTo(218, 66);
    b.moveTo(236, 48); b.lineTo(218, 66);
    b.moveTo(218, 66); b.lineTo(218, 78);
    b.stroke();
    b.fillStyle = '#ffb35c';
    b.beginPath(); b.arc(200, 48, 3, 0, TAU); b.fill();
    b.beginPath(); b.arc(236, 48, 3, 0, TAU); b.fill();
    b.fillStyle = '#9b8cff';
    b.beginPath(); b.arc(218, 66, 3.5, 0, TAU); b.fill();
    b.fillStyle = '#5fd3c4';
    b.beginPath(); b.arc(218, 78, 2.5, 0, TAU); b.fill();
    b.fillStyle = '#6f6885'; b.font = '6px "Space Mono", monospace'; b.textAlign = 'center';
    b.fillText('NEURON', 218, 88);

    /* sign */
    b.fillStyle = '#181322'; b.fillRect(250, 12, 140, 22);
    b.strokeStyle = '#332c4c'; b.lineWidth = 1; b.strokeRect(250.5, 12.5, 139, 21);
    b.fillStyle = 'rgba(242,233,216,.42)';
    b.font = '7px "Press Start 2P", monospace';
    b.textAlign = 'center'; b.textBaseline = 'middle';
    b.fillText('GRADIENT LAB', 320, 24);
    b.textBaseline = 'alphabetic';

    /* shelf */
    bpx(b, 596, 36, 2, 62, '#2a2138');
    bpx(b, 634, 36, 2, 62, '#2a2138');
    bpx(b, 596, 52, 40, 3, '#3b3150');
    bpx(b, 596, 84, 40, 3, '#3b3150');
    const books = ['#ff6b8a', '#5fd3c4', '#9b8cff', '#b8e986', '#ffb35c'];
    let bx0 = 600;
    books.forEach((c, i) => {
      const hgt = 10 + (i % 3) * 2;
      bpx(b, bx0, 52 - hgt, 4, hgt, c);
      bx0 += 6;
    });
    bpx(b, 604, 70, 9, 9, '#8a5a3c');
    bpx(b, 604, 70, 9, 2, '#a06a48');
    b.fillStyle = '#5b8f5a';
    b.beginPath(); b.arc(608, 68, 4, 0, TAU); b.fill();
    b.beginPath(); b.arc(613, 66, 3, 0, TAU); b.fill();
    bpx(b, 618, 72, 12, 12, '#1e1a2e');

    /* small framed curve */
    bpx(b, 452, 44, 40, 48, '#0f0d18');
    b.strokeStyle = '#3b3454'; b.lineWidth = 2; b.strokeRect(452, 44, 40, 48);
    b.strokeStyle = '#ff6b8a'; b.lineWidth = 1.5;
    b.beginPath();
    b.moveTo(458, 56);
    b.quadraticCurveTo(470, 56, 474, 74);
    b.quadraticCurveTo(477, 84, 486, 84);
    b.stroke();
    b.fillStyle = 'rgba(255,179,92,.5)'; b.fillRect(485, 82, 2, 2);

    /* clock face */
    b.fillStyle = '#141020'; b.beginPath(); b.arc(168, 60, 14, 0, TAU); b.fill();
    b.strokeStyle = '#3b3454'; b.lineWidth = 2; b.stroke();
    b.fillStyle = '#4b4560';
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      b.fillRect(168 + Math.sin(a) * 11 - .5, 60 - Math.cos(a) * 11 - .5, 1, 1);
    }

    /* floor plant */
    bpx(b, 606, 150, 26, 22, '#7a4a33');
    bpx(b, 606, 150, 26, 3, '#94603f');
    bpx(b, 608, 156, 22, 3, '#5e3927');
    b.fillStyle = '#4d8a55';
    b.beginPath(); b.ellipse(612, 138, 7, 12, -.4, 0, TAU); b.fill();
    b.beginPath(); b.ellipse(624, 134, 6, 14, .35, 0, TAU); b.fill();
    b.fillStyle = '#5fa768';
    b.beginPath(); b.ellipse(618, 128, 5, 11, 0, 0, TAU); b.fill();

    /* string lights (wire) */
    b.strokeStyle = 'rgba(242,233,216,.16)'; b.lineWidth = 1;
    b.beginPath(); b.moveTo(0, 8); b.quadraticCurveTo(320, 44, 640, 6); b.stroke();

    /* desks + consoles */
    for (const st of STATIONS) {
      if (st.kind === 'desk') paintDesk(b, st.cx, st.base);
      else if (st.kind === 'console') paintConsole(b, st.cx, st.top);
    }

    /* top-down warm haze */
    const haze = b.createLinearGradient(0, 0, 0, 172);
    haze.addColorStop(0, 'rgba(255,179,92,.05)');
    haze.addColorStop(1, 'rgba(255,179,92,0)');
    b.fillStyle = haze; b.fillRect(0, 0, W, 172);
  }

  function paintDesk(b, cx, base) {
    b.fillStyle = 'rgba(0,0,0,.32)';
    b.beginPath(); b.ellipse(cx, base + 3, 50, 8, 0, 0, TAU); b.fill();

    bpx(b, cx - 42, base - 14, 5, 16, '#1b1626');
    bpx(b, cx + 37, base - 14, 5, 16, '#1b1626');

    bpx(b, cx - 46, base - 11, 92, 12, '#2b2135');
    bpx(b, cx - 48, base - 18, 96, 8, '#443550');
    bpx(b, cx - 48, base - 18, 96, 2, '#56425f');
    bpx(b, cx - 48, base - 11, 96, 2, '#241b2e');

    bpx(b, cx - 8, base - 27, 16, 9, '#2a2440');
    bpx(b, cx - 13, base - 20, 26, 3, '#332c4c');

    bpx(b, cx - 27, base - 58, 54, 34, '#161221');
    bpx(b, cx - 27, base - 58, 54, 3, '#241e35');
    bpx(b, cx - 24, base - 55, 48, 28, '#070b11');
    bpx(b, cx - 23, base - 54, 46, 26, '#0a1119');

    bpx(b, cx - 17, base - 15, 34, 5, '#241d31');
    bpx(b, cx - 16, base - 14, 32, 3, '#332a46');

    bpx(b, cx + 28, base - 24, 7, 7, '#5fd3c4');
    bpx(b, cx + 28, base - 24, 7, 2, '#8ee6da');
    bpx(b, cx + 35, base - 22, 2, 3, '#3fb3a4');

    bpx(b, cx - 42, base - 16, 13, 9, '#d9d1c1');
    bpx(b, cx - 41, base - 14, 9, 1, '#a9a294');
    bpx(b, cx - 41, base - 12, 7, 1, '#a9a294');

    bpx(b, cx - 44, base - 8, 88, 1, 'rgba(0,0,0,.25)');
  }

  function paintConsole(b, cx, top) {
    b.fillStyle = 'rgba(0,0,0,.32)';
    b.beginPath(); b.ellipse(cx, top + 68, 26, 6, 0, 0, TAU); b.fill();

    bpx(b, cx - 23, top, 46, 66, '#241d31');
    bpx(b, cx - 23, top, 46, 3, '#302845');
    bpx(b, cx - 23, top + 3, 2, 60, 'rgba(255,255,255,.04)');
    bpx(b, cx - 23, top + 62, 46, 4, '#1a1526');

    bpx(b, cx - 20, top + 6, 40, 30, '#161221');
    bpx(b, cx - 18, top + 8, 36, 26, '#070b11');
    bpx(b, cx - 17, top + 9, 34, 24, '#0a1119');

    for (let i = 0; i < 5; i++) {
      bpx(b, cx - 17 + i * 7, top + 42, 5, 4, i === 2 ? '#5fd3c4' : '#3b3454');
    }
    bpx(b, cx - 14, top + 50, 28, 2, '#151020');
    bpx(b, cx - 14, top + 55, 28, 2, '#151020');
    bpx(b, cx - 6, top + 60, 12, 2, '#3b3454');
  }

  /* ============================================================
     DYNAMIC BITS
     ============================================================ */
  function screenArt(id, x, y, w, h, t) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = '#0a1119'; ctx.fillRect(x, y, w, h);

    const flick = .82 + Math.sin(t * 7 + x) * .06;
    const A = '#5fd3c4', B = '#ffb35c', V = '#9b8cff', R = '#ff6b8a', L = '#b8e986';

    if (id === 'neuron') {
      const pts = [[.2, .72, 0], [.36, .32, 1], [.64, .68, 0], [.8, .3, 1], [.5, .84, 0], [.7, .86, 1]];
      ctx.strokeStyle = 'rgba(255,179,92,.55)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + h * .62); ctx.lineTo(x + w, y + h * .38);
      ctx.stroke();
      for (const p of pts) {
        ctx.fillStyle = p[2] ? B : A;
        ctx.beginPath(); ctx.arc(x + p[0] * w, y + p[1] * h, 1.8, 0, TAU); ctx.fill();
      }
    } else if (id === 'loss') {
      ctx.strokeStyle = 'rgba(255,107,138,.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const v = .18 + Math.pow(u - .55, 2) * 1.5;
        i ? ctx.lineTo(x + u * w, y + v * h) : ctx.moveTo(x + u * w, y + v * h);
      }
      ctx.stroke();
      const u = (Math.sin(t * 1.3) * .5 + .5) * .8 + .1;
      const v = .18 + Math.pow(u - .55, 2) * 1.5;
      ctx.fillStyle = B;
      ctx.beginPath(); ctx.arc(x + u * w, y + v * h, 2, 0, TAU); ctx.fill();
    } else if (id === 'backprop') {
      const cols = [[.18, [.3, .7]], [.5, [.22, .5, .78]], [.82, [.5]]];
      ctx.strokeStyle = 'rgba(155,140,255,.4)'; ctx.lineWidth = .8;
      for (let c = 0; c < cols.length - 1; c++) {
        for (const ya of cols[c][1]) for (const yb of cols[c + 1][1]) {
          ctx.beginPath();
          ctx.moveTo(x + cols[c][0] * w, y + ya * h);
          ctx.lineTo(x + cols[c + 1][0] * w, y + yb * h);
          ctx.stroke();
        }
      }
      const pulse = (t * .8) % 1;
      for (let c = 0; c < cols.length; c++) {
        for (const yy of cols[c][1]) {
          ctx.fillStyle = V;
          ctx.beginPath(); ctx.arc(x + cols[c][0] * w, y + yy * h, 1.7, 0, TAU); ctx.fill();
        }
      }
      ctx.fillStyle = '#e9e2ff';
      ctx.beginPath();
      ctx.arc(x + (.82 - pulse * .64) * w, y + .5 * h, 1.4, 0, TAU); ctx.fill();
    } else if (id === 'data') {
      for (let i = 0; i < 9; i++) {
        const u = .12 + (i * 37 % 30) / 100, v = .2 + (i * 53 % 55) / 100;
        ctx.fillStyle = i % 2 ? B : A;
        ctx.fillRect(x + u * w, y + v * h, 1.6, 1.6);
      }
      ctx.strokeStyle = 'rgba(184,233,134,.75)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + w * .18, y + h * .86);
      ctx.quadraticCurveTo(x + w * .52, y + h * .42, x + w * .86, y + h * .2);
      ctx.stroke();
    } else if (id === 'conv') {
      const cell = Math.min(w, h) / 3.6;
      const ox = x + (w - cell * 3) / 2, oy = y + (h - cell * 3) / 2;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const v = (i + j) % 2 ? .55 : .18;
        ctx.fillStyle = `rgba(95,211,196,${v})`;
        ctx.fillRect(ox + i * cell, oy + j * cell, cell - 1, cell - 1);
      }
      const k = Math.floor(t * 2.4) % 9;
      ctx.strokeStyle = L; ctx.lineWidth = 1;
      ctx.strokeRect(ox + (k % 3) * cell, oy + Math.floor(k / 3) * cell, cell - 1, cell - 1);
    } else if (id === 'token') {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const v = .3 + .7 * Math.abs(Math.sin(t * .9 + i * 1.7));
        const bh = v * (h - 6);
        ctx.fillStyle = i === 1 ? B : 'rgba(155,140,255,.75)';
        ctx.fillRect(x + 3 + i * (w - 6) / n, y + h - 3 - bh, (w - 6) / n - 2, bh);
      }
    }

    /* scanline + glass */
    ctx.fillStyle = 'rgba(255,255,255,.03)';
    ctx.fillRect(x, y, w, 1);
    ctx.fillStyle = `rgba(95,211,196,${.03 * flick})`;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  function drawScreens(t) {
    for (const st of STATIONS) {
      if (st.kind === 'desk') screenArt(st.id, st.cx - 23, st.base - 54, 46, 26, t);
      else if (st.kind === 'console') screenArt(st.id, st.cx - 17, st.top + 9, 34, 24, t);
    }
  }

  function drawClock(t) {
    const cx = 168, cy = 60;
    const now = new Date();
    const hA = (now.getHours() % 12 + now.getMinutes() / 60) / 12 * TAU;
    const mA = now.getMinutes() / 60 * TAU;
    const sA = now.getSeconds() / 60 * TAU;
    ctx.save();
    ctx.strokeStyle = '#a49db8'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hA) * 6, cy - Math.cos(hA) * 6); ctx.stroke();
    ctx.strokeStyle = '#f2e9d8';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(mA) * 9, cy - Math.cos(mA) * 9); ctx.stroke();
    ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(sA) * 10, cy - Math.cos(sA) * 10); ctx.stroke();
    ctx.restore();
  }

  function drawBulbs(t) {
    ctx.save();
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const x = u * W;
      const y = 8 + (1 - Math.pow(2 * u - 1, 2)) * 26;
      const pulse = .55 + .45 * Math.sin(t * 2 + i * .9);
      ctx.fillStyle = `rgba(255,190,110,${.12 * pulse})`;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,220,170,${.5 + .3 * pulse})`;
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    ctx.restore();
  }

  function drawGlowPools(t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const st of STATIONS) {
      if (st.kind !== 'desk') continue;
      const col = CHAPTER[st.id].color;
      const x = st.cx, y = 178;
      const breathe = .85 + .15 * Math.sin(t * 1.3 + st.cx * .03);
      const g = ctx.createRadialGradient(x, y, 2, x, y, 56);
      g.addColorStop(0, hexA(col, .10 * breathe));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 56, y - 40, 112, 80);
    }
    ctx.restore();
  }

  /* soft light cones falling from the ceiling bulbs */
  function drawLightShafts(t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i <= 4; i++) {
      const x = (i / 4) * W;
      const flick = .66 + .18 * Math.sin(t * 2.1 + i * 1.9);
      const g = ctx.createRadialGradient(x, 40, 4, x, 120, 190);
      g.addColorStop(0, `rgba(255,198,124,${.042 * flick})`);
      g.addColorStop(.35, `rgba(255,186,116,${.016 * flick})`);
      g.addColorStop(1, 'rgba(255,186,116,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(x, 40);
      ctx.scale(0.55, 1);
      ctx.translate(-x, -40);
      ctx.fillRect(x - 120, 40, 240, 210);
      ctx.restore();
    }
    ctx.restore();
  }

  /* rotating holo rings on the floor under each station */
  function drawHoloRings(t) {
    const next = Save.nextUp();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const st of STATIONS) {
      if (st.kind === 'forge') continue;
      const unlocked = Save.unlocked(st.id);
      const done = Save.isDone(st.id);
      const isNext = next === st.id && unlocked && !done;
      const nearIt = near === st.id;
      const col = CHAPTER[st.id].color;
      const rad = st.kind === 'desk' ? 30 : 24;
      const x = st.use.x, y = st.use.y + 10;
      let a = unlocked ? (done ? .18 : .3) : .1;
      if (isNext) a = .42 + .18 * Math.sin(t * 3.1);
      if (nearIt) a = .68;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, .34);
      ctx.rotate(t * (isNext ? .55 : .2) * (st.cx % 2 ? 1 : -1));
      ctx.strokeStyle = hexA(col, a);
      ctx.lineWidth = nearIt ? 2.4 : (isNext ? 2 : 1.3);
      ctx.setLineDash([9, 13]);
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.rotate(-t * (isNext ? 1.3 : .55));
      ctx.strokeStyle = hexA(col, a * .55);
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath(); ctx.arc(0, 0, rad - 7, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      /* soft pool of light under the ring */
      ctx.fillStyle = hexA(col, a * .1);
      ctx.beginPath(); ctx.ellipse(x, y, rad * 1.3, rad * .5, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- forge bench ---------------- */
  function drawBench(t) {
    const x = 282, y = 292, w = 76;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(320, 330, 44, 8, 0, 0, TAU); ctx.fill();

    px(x + 6, y + 24, 6, 12, '#1b1626');
    px(x + w - 12, y + 24, 6, 12, '#1b1626');

    /* furnace body */
    px(x + 4, y + 8, w - 8, 24, '#2a2132');
    px(x + 4, y + 8, w - 8, 2, '#3b3048');

    const flick = .72 + Math.sin(t * 9) * .12 + Math.sin(t * 23) * .06;
    const gx = 320, gy = y + 24;
    const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 26);
    g.addColorStop(0, `rgba(255,240,200,${.95 * flick})`);
    g.addColorStop(.35, `rgba(255,150,60,${.85 * flick})`);
    g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 26, gy - 26, 52, 40);

    px(gx - 15, y + 16, 30, 14, `rgba(255,140,50,${.5 * flick})`);
    px(gx - 15, y + 16, 30, 1, 'rgba(255,220,160,.6)');

    /* tabletop */
    px(x, y + 4, w, 6, '#4a3b54');
    px(x, y + 4, w, 2, '#5d4a68');
    px(x, y + 10, w, 1, '#241b2e');

    /* anvil */
    px(gx - 14, y - 2, 28, 4, '#6f6885');
    px(gx - 14, y - 2, 28, 1, '#8b84a3');
    px(gx - 7, y + 2, 14, 3, '#4b4560');
    px(gx - 3, y + 5, 6, 2, '#3b3651');

    /* sparks */
    for (let i = 0; i < 7; i++) {
      const life = (t * 1.4 + i * .37) % 1;
      const sx = gx + Math.sin(i * 2.1 + t) * 10 * life;
      const sy = y + 2 - life * 34;
      ctx.fillStyle = `rgba(255,${170 + (i % 3) * 25},90,${(1 - life) * .9})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
    ctx.restore();
  }

  /* ---------------- player with squash/stretch ---------------- */
  function drawPlayer(t) {
    const x = Math.round(P.x), y = Math.round(P.y);
    const idle = P.moving ? 0 : Math.sin(t * 2.1) * 0.5;
    const bob = P.moving ? (Math.sin(P.walk * 8.3) > 0 ? 0 : 1) : 0;
    const step = P.moving ? Math.sin(P.walk * 8.3) : 0;

    /* soft rim light so the player reads against the floor */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(x, y - 13, 2, x, y - 13, 24);
    halo.addColorStop(0, 'rgba(255,214,158,.10)');
    halo.addColorStop(1, 'rgba(255,214,158,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 24, y - 37, 48, 48);
    ctx.restore();

    /* squash/stretch interpolation */
    P.squash += (1 - P.squash) * 0.15;
    P.stretch += (1 - P.stretch) * 0.15;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(P.squash * (1 - idle * 0.006), P.stretch * (1 + idle * 0.01));
    ctx.translate(-x, -y);

    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, 9, 3.5, 0, 0, TAU); ctx.fill();

    /* legs */
    px(x - 5, y - 8 + (step > 0 ? 0 : 1), 4, 8, '#241d31');
    px(x + 1, y - 8 + (step > 0 ? 1 : 0), 4, 8, '#241d31');
    px(x - 6, y - 2, 5, 2, '#151020');
    px(x + 1, y - 2, 5, 2, '#151020');

    /* hoodie */
    px(x - 6, y - 17 + bob, 12, 10, '#2f5f6d');
    px(x - 6, y - 17 + bob, 12, 1, '#3d7686');
    px(x - 6, y - 8 + bob, 12, 1, '#27505c');
    px(x - 8, y - 16 + bob, 2, 7, '#27505c');
    px(x + 6, y - 16 + bob, 2, 7, '#27505c');

    /* lanyard + badge */
    px(x - 1, y - 17 + bob, 2, 6, '#ffb35c');
    px(x - 2, y - 12 + bob, 4, 3, '#e9e2d2');
    px(x - 1, y - 11 + bob, 2, 1, '#9b8cff');

    /* head */
    px(x - 5, y - 26 + bob, 10, 9, '#e8bb90');
    px(x - 5, y - 26 + bob, 10, 1, '#f3cba3');
    px(x + 4, y - 25 + bob, 1, 8, '#cf9f76');

    /* hair */
    px(x - 6, y - 28 + bob, 12, 4, '#2b2436');
    px(x - 6, y - 25 + bob, 2, 3, '#2b2436');
    px(x + 4, y - 25 + bob, 2, 3, '#2b2436');
    px(x - 5, y - 28 + bob, 10, 1, '#3a3149');

    /* headphones */
    px(x - 7, y - 24 + bob, 2, 4, '#ffb35c');
    px(x + 5, y - 24 + bob, 2, 4, '#ffb35c');
    px(x - 7, y - 26 + bob, 14, 1, '#ffb35c');

    /* eyes */
    const ex = P.dir > 0 ? 1 : -1;
    px(x - 3 + ex, y - 22 + bob, 2, 2, '#241a12');
    px(x + 1 + ex, y - 22 + bob, 2, 2, '#241a12');
    px(x - 3 + ex, y - 22 + bob, 1, 1, '#fff');
    px(x + 1 + ex, y - 22 + bob, 1, 1, '#fff');

    /* mouth */
    px(x - 1 + ex, y - 19 + bob, 3, 1, '#a8654a');

    ctx.restore();
  }

  /* ---------------- cat ---------------- */
  function drawCat(t) {
    const x = Math.round(cat.x), y = Math.round(cat.y);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, 9, 3, 0, 0, TAU); ctx.fill();

    const wag = Math.sin(t * 3 + cat.phase) * 3;
    ctx.strokeStyle = '#c9762f'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 6);
    ctx.quadraticCurveTo(x + 12 + wag, y - 11, x + 10 + wag, y - 17);
    ctx.stroke();

    px(x - 7, y - 9, 14, 7, '#e8934f');
    px(x - 7, y - 9, 14, 1, '#f5a862');
    px(x - 6, y - 5, 12, 1, '#c9762f');

    px(x - 5, y - 16, 10, 8, '#e8934f');
    px(x - 5, y - 16, 10, 1, '#f5a862');
    px(x - 5, y - 18, 3, 3, '#e8934f');
    px(x + 2, y - 18, 3, 3, '#e8934f');
    px(x - 4, y - 17, 1, 2, '#e8a0a8');
    px(x + 3, y - 17, 1, 2, '#e8a0a8');

    const blink = (t + cat.phase) % 4.4 < .16;
    if (blink) {
      px(x - 3, y - 12, 2, 1, '#3a2415');
      px(x + 1, y - 12, 2, 1, '#3a2415');
    } else {
      px(x - 3, y - 13, 2, 2, '#2f6b52');
      px(x + 1, y - 13, 2, 2, '#2f6b52');
      px(x - 3, y - 13, 1, 1, '#fff');
      px(x + 1, y - 13, 1, 1, '#fff');
    }
    px(x - 1, y - 10, 2, 1, '#e88f9a');

    if (cat.bubble > 0) {
      cat.bubble -= 1 / 60;
      const a = Math.min(1, cat.bubble);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#f2e9d8';
      roundRect(ctx, x + 6, y - 32, 22, 12, 4); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 9, y - 20); ctx.lineTo(x + 12, y - 16); ctx.lineTo(x + 14, y - 20);
      ctx.fill();
      ctx.fillStyle = '#2b2436';
      ctx.font = '7px "Space Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('mrrp', x + 9, y - 23);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /* ---------------- dust + light ---------------- */
  function drawDust(dt) {
    ctx.save();
    for (const d of dust) {
      d.y -= d.vy * dt;
      d.x += d.vx * dt;
      if (d.y < 40) { d.y = H + rand(0, 20); d.x = rand(0, W); }
      if (d.x < 0) d.x = W; if (d.x > W) d.x = 0;
      ctx.fillStyle = `rgba(255,225,180,${d.a * .55})`;
      ctx.fillRect(d.x, d.y, d.r, d.r);
    }
    /* footstep dust puffs */
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 16 * dt;
      p.vx *= 0.94;
      const u = p.life / p.max;
      ctx.globalAlpha = u * 0.5;
      ctx.fillStyle = '#cbbfe4';
      const s = p.r * (1.6 - u * 0.7);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, s, s * 0.75, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /* slow coloured motes drifting around the stations */
  function drawMotes(t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of motes) {
      const ang = m.a + t * m.sp;
      const x = m.st.cx + Math.cos(ang) * m.r * 1.7;
      const y = m.y0 + Math.sin(ang * 2 + m.phase) * m.drift + Math.sin(t * 1.1 + m.phase) * 3;
      const col = CHAPTER[m.st.id].color;
      const on = Save.unlocked(m.st.id) ? 1 : .3;
      const a = (0.2 + 0.12 * Math.sin(t * 1.9 + m.phase)) * on;
      ctx.fillStyle = hexA(col, a * .5);
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill();
      ctx.fillStyle = hexA(col, Math.min(.9, a * 3));
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    ctx.restore();
  }

  function drawFootprints(dt) {
    ctx.save();
    for (const fp of footprints) {
      if (fp.life <= 0) continue;
      fp.life -= dt;
      if (fp.life <= 0) continue;
      const alpha = fp.life / 1.2 * 0.4;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#3b3454';
      const w = 14, h = 6;
      const x = fp.x - w/2, y = fp.y - h/2;
      ctx.beginPath(); ctx.ellipse(fp.x, fp.y + 1, w/2, h/2, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawExitGate(t) {
    // The lab-to-Frontier portal sits on the right-hand side of the room.
    const x = 578, y = 300;
    const pulse = .72 + .18 * Math.sin(t * 3.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(x, y - 27, 3, x, y - 27, 54);
    glow.addColorStop(0, 'rgba(255,179,92,.24)');
    glow.addColorStop(.55, 'rgba(155,140,255,.10)');
    glow.addColorStop(1, 'rgba(95,211,196,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 58, y - 82, 116, 112);
    ctx.globalCompositeOperation = 'source-over';

    // Stone threshold and warm-lit arch.
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 29, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#55465f'; ctx.fillRect(x - 25, y - 4, 50, 7);
    ctx.fillStyle = '#b18a69'; ctx.fillRect(x - 22, y - 5, 44, 4);
    ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 18 + pulse * 12;
    ctx.strokeStyle = 'rgba(255,190,112,' + pulse + ')';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 4); ctx.lineTo(x - 22, y - 43);
    ctx.quadraticCurveTo(x - 22, y - 69, x, y - 69);
    ctx.quadraticCurveTo(x + 22, y - 69, x + 22, y - 43);
    ctx.lineTo(x + 22, y - 4); ctx.stroke();
    ctx.shadowBlur = 0;
    const portal = ctx.createLinearGradient(x - 18, y - 57, x + 18, y - 5);
    portal.addColorStop(0, 'rgba(155,140,255,.16)');
    portal.addColorStop(.5, 'rgba(255,179,92,.23)');
    portal.addColorStop(1, 'rgba(95,211,196,.10)');
    ctx.fillStyle = portal; ctx.fillRect(x - 17, y - 52, 34, 47);
    for (let i = 0; i < 5; i++) {
      const py = y - 48 + ((t * 24 + i * 13) % 43);
      ctx.globalAlpha = .55 + .35 * Math.sin(t * 4 + i);
      ctx.fillStyle = i % 2 ? '#ffcf83' : '#b9e8dc';
      ctx.fillRect(x - 10 + (i % 3) * 8, py, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = 'bold 7px "Space Mono", monospace';
    ctx.fillStyle = '#ffe0ad';
    ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 8;
    ctx.fillText('FRONTIER GATE', x, y - 78);
    ctx.shadowBlur = 0;
    ctx.font = '6px "Space Mono", monospace';
    ctx.fillStyle = '#d8c7aa';
    ctx.fillText('ENTER THE OUTER WORLD', x, y + 15);
    ctx.restore();
  }

  function drawLight(t) {
    const tt = t || 0;
    const breathe = .96 + .04 * Math.sin(tt * .6);
    const g = ctx.createRadialGradient(320, 150, 40, 320, 200, 430);
    g.addColorStop(0, `rgba(255,200,140,${.055 * breathe})`);
    g.addColorStop(.45, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(6,4,12,.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* cool rim from the window side, breathing slightly out of phase */
    const breathe2 = .9 + .1 * Math.sin(tt * .6 + 2.1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = ctx.createRadialGradient(52, 54, 8, 52, 54, 190);
    r.addColorStop(0, `rgba(120,150,255,${.05 * breathe2})`);
    r.addColorStop(1, 'rgba(120,150,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, 260, 240);
    ctx.restore();
  }

  function drawPrompt(t) {
    if (!near && !catNear) return;
    const x = Math.round(P.x);
    const y = Math.round(P.y) - 40 + Math.sin(t * 4) * 1.5;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
    roundRect(ctx, x - 8, y - 8, 16, 16, 4);
    ctx.fillStyle = '#f2e9d8'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#1a1526';
    ctx.font = '700 9px "Space Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('E', x, y + .5);
    ctx.restore();
  }

  /* ============================================================
     MARKERS
     ============================================================ */
  function buildMarkers() {
    markersEl.innerHTML = '';
    for (const st of STATIONS) {
      const ch = CHAPTER[st.id];
      const tag = String(ch.num).padStart(2, '0') + ' ' + ch.short;
      const m = mk('div', {
        class: 'marker' + (st.pin.above ? ' above' : ''),
        dataset: { id: st.id },
        tabindex: '0',
        role: 'button',
        'aria-label': tag + ' — Chapter ' + ch.num + ': ' + ch.title + (Save.isDone(st.id) ? ', complete' : ''),
        style: { left: (st.pin.x / W * 100) + '%', top: (st.pin.y / H * 100) + '%' }
      },
        mk('span', { class: 'pin' }),
        mk('span', { class: 'label', text: tag })
      );
      m.style.setProperty('--c', ch.color);
      m.addEventListener('click', () => openStation(st));
      m.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openStation(st); }
      });
      m.addEventListener('pointerenter', () => Sound.sfx('hover'));
      markerEls[st.id] = m;
      markersEl.appendChild(m);
    }
  }

  function refresh() {
    const next = Save.nextUp();
    for (const st of STATIONS) {
      const m = markerEls[st.id];
      if (!m) continue;
      const unlocked = Save.unlocked(st.id);
      m.classList.toggle('locked', !unlocked);
      m.classList.toggle('done', Save.isDone(st.id));
      m.classList.toggle('next', next === st.id && unlocked && !Save.isDone(st.id));
      const ch = CHAPTER[st.id];
      const status = Save.isDone(st.id) ? 'complete' : !unlocked ? 'locked' : next === st.id ? 'next up' : 'available';
      m.setAttribute('aria-label', String(ch.num).padStart(2, '0') + ' ' + ch.short + ' — Chapter ' + ch.num + ': ' + ch.title + ', ' + status);
      const pip = m.querySelector('.pip');
      if (next === st.id && unlocked && !Save.isDone(st.id)) {
        if (!pip) m.appendChild(mk('span', { class: 'pip', text: '!' }));
      } else if (pip) pip.remove();
    }
  }

  function openStation(st) {
    if (!Save.unlocked(st.id)) {
      Sound.sfx('locked');
      VFX?.errorShake?.(320, 180);
      toast('Locked. Finish chapter ' + (CHAPTER[st.id].num - 1) + ' first.', 'warn', '🔒');
      return;
    }
    Sound.sfx('open');
    VFX?.stationActivate?.(st.pin.x, st.pin.y);
    LessonUI.open(st.id);
    lastStationActivate = performance.now();
  }

  /* ============================================================
     FRONTIER FOLK
     ============================================================ */
  function talkTo(npc) {
    if (!npc || Dialogue.active) return;
    held.clear();
    Sound.sfx('talk');
    nearNpc = null;
    Dialogue.play(NPCs.lines(npc.id), () => {
      if (scene === 'world') Sound.sfx('click');
    });
  }

  /* ============================================================
     INPUT
     ============================================================ */
  function onKeyDown(e) {
    if (blocked()) return;
    /* Sliders and other form controls own their arrow keys. */
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
    const code = e.code;
    if (code === 'Escape') {
      if (scene === 'world') { e.preventDefault(); enterLabWorld(); }
      return;
    }
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') {
      e.preventDefault();
    }
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
      e.preventDefault();
      if (scene === 'lab' && dist(P.x,P.y,578,300)<42) { enterWorld(); return; }
      if (scene === 'world' && dist(P.x,P.y,Frontier.GATE.x,Frontier.GATE.y-12)<50) { enterLabWorld(); return; }
      if (scene === 'world') {
        const talk = NPCs.nearest(P.x, P.y, 42);
        if (talk) { talkTo(talk); return; }
        const node=worldNodes.reduce((best,n)=>dist(P.x,P.y,n.x,n.y)<(best?best.d:42)?{node:n,d:dist(P.x,P.y,n.x,n.y)}:best,null); if(node){const st=STATIONS.find(x=>x.id===node.node.id);openStation(st);} return;
      }
      if (catNear) { petPixel(); return; }
      if (near) { openStation(near); }
      return;
    }
    held.add(code);
  }
  function onKeyUp(e) { held.delete(e.code); }
  function onBlur() { held.clear(); }

  /* Click support for the frontier: the canvas draws its own beacons and
     return gate (the lab's HTML markers are hidden while exploring). */
  function onCanvasClick(e) {
    if (blocked() || scene !== 'world') return;
    const p = canvasPoint(cv, e, W, H);
    const wx = p.x + worldCamera.x, wy = p.y + worldCamera.y;
    if (dist(wx, wy, Frontier.GATE.x, Frontier.GATE.y - 12) < 46) { enterLabWorld(); return; }
    const talk = NPCs.nearest(wx, wy, 42);
    if (talk) { talkTo(talk); return; }
    let best = null, bd = 40;
    for (const n of worldNodes) {
      const d = dist(wx, wy, n.x, n.y);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) {
      const st = STATIONS.find(x => x.id === best.node.id);
      if (st) openStation(st);
    }
  }

  function onCanvasMove(e) {
    if (scene !== 'world') { cv.style.cursor = 'default'; return; }
    const p = canvasPoint(cv, e, W, H);
    const wx = p.x + worldCamera.x, wy = p.y + worldCamera.y;
    const onGate = dist(wx, wy, Frontier.GATE.x, Frontier.GATE.y - 12) < 46;
    const onNode = worldNodes.some(n => dist(wx, wy, n.x, n.y) < 40);
    const onNpc = !!NPCs.nearest(wx, wy, 42);
    cv.style.cursor = (onGate || onNode || onNpc) ? 'pointer' : 'default';
  }

  function movePlayer(dt) {
    let dx = 0, dy = 0;
    if (held.has('KeyA') || held.has('ArrowLeft')) dx -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) dx += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) dy -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) dy += 1;

    const wasMoving = P.moving;
    P.moving = !!(dx || dy);

    if (!P.moving) {
      P.squash = 1; P.stretch = 1;
      return;
    }

    const len = Math.hypot(dx, dy) || 1;
    const speed = scene === 'world' ? 94 : 84;
    const nx = P.x + dx / len * speed * dt;
    const ny = P.y + dy / len * speed * dt;
    const px0 = P.x, py0 = P.y;

    if (!solid(nx, P.y)) P.x = nx;
    if (!solid(P.x, ny)) P.y = ny;
    if (dx) P.dir = dx > 0 ? 1 : -1;
    if(scene==='world'){
      P.x=clamp(P.x,18,WORLD_W-18);P.y=clamp(P.y,24,WORLD_H-18);
    }else{
      P.x=clamp(P.x,BOUNDS.x0,BOUNDS.x1);P.y=clamp(P.y,BOUNDS.y0,BOUNDS.y1);
    }
    P.walk += dt;

    /* Footstep timing with squash/stretch. The step lands every half walk
       cycle (P.walk * 8.3), so sound and leg swap stay locked together.
       Pushing into a wall must not keep clacking, so only count time when
       the body actually moved. */
    const moved = Math.hypot(P.x - px0, P.y - py0) > 0.02;
    if (moved) {
      P.stepT += dt;
      if (P.stepT > .378) {
        P.stepT = 0;
        Sound.sfx(scene === 'world' ? 'step' : 'stepLab');
        spawnFootprint(P.x + (P.dir > 0 ? -6 : 6), P.y + 2, P.dir);
        spawnPuff(P.x + (P.dir > 0 ? -5 : 5), P.y + 1, P.dir);
        /* squash on step */
        P.squash = 0.85;
        P.stretch = 1.15;
      }
    } else {
      P.stepT = 0;
    }

    if (!P.movedOnce) {
      P.movedOnce = true;
      walkhintEl.classList.add('fade');
    }
  }

  function solid(x, y) {
    const b = { x: x - 7, y: y - 9, w: 14, h: 10 };
    if(scene==='world'){
      if(x<18||x>WORLD_W-18||y<24||y>WORLD_H-18)return true;
      for(const d of worldLayout.decor)if(d.solid&&dist(x,y,d.x,d.y-7)<d.radius+7)return true;
      return false;
    }
    if (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1) return true;
    for (const s of SOLIDS) { if (b.x < s.x+s.w && b.x+b.w > s.x && b.y < s.y+s.h && b.y+b.h > s.y) return true; }
    return false;
  }

  function snapWorldCamera(){
    worldCamera.x=clamp(P.x-W/2,0,WORLD_W-W);worldCamera.y=clamp(P.y-H/2,0,WORLD_H-H);
  }
  function updateWorldCamera(dt){
    const tx=clamp(P.x-W/2,0,WORLD_W-W),ty=clamp(P.y-H/2,0,WORLD_H-H);
    const f=1-Math.exp(-8.5*Math.max(0,dt));
    worldCamera.x+=(tx-worldCamera.x)*f;worldCamera.y+=(ty-worldCamera.y)*f;
  }
  function enterWorld(){
    sceneFade(() => {
    scene='world';P.x=Frontier.SPAWN.x;P.y=Frontier.SPAWN.y;
    if(near)markerEls[near.id]?.classList.remove('near');near=null;catNear=false;
    /* the canvas renderer draws the frontier beacons itself; the lab's HTML
       station labels would float in the wrong place, so hide them here. */
    markersEl.style.display='none';mini.classList.remove('hidden');snapWorldCamera();
    walkhintEl.textContent='THE FRONTIER · WASD / ARROWS TO EXPLORE · E AT BEACONS OR FOLK · FIND THE GATE TO RETURN';
    walkhintEl.classList.remove('fade');Sound.sfx('gate');Sound.setMusicState('frontier');
    lastAmbientChirp=performance.now();toast('The frontier is alive. Follow the lantern trail.','ok','✦');
    });
  }
  function enterLabWorld(){
    sceneFade(() => {
    scene='lab';P.x=320;P.y=242;markersEl.style.display='';mini.classList.add('hidden');
    walkhintEl.textContent='WASD / ARROWS to walk · E to use a station or pet Pixel · Exit through the glowing gate on the right';
    walkhintEl.classList.remove('fade');Sound.sfx('gate');Sound.setMusicState('hub');
    });
  }
  function toggleWorld(){if(scene==='lab')enterWorld();else enterLabWorld();}
  function drawWorld(t){FrontierRenderer.draw(ctx,t,P,worldCamera,worldLayout,Save,drawPlayer);}
  function drawMinimap(){if(scene==='world')FrontierRenderer.drawMinimap(miniCtx,P,worldCamera,Save);}

  function updateNear() {
    catNear = dist(P.x, P.y, cat.x, cat.y) < 24;
    let best = null, bd = 36;
    for (const st of STATIONS) {
      const d = dist(P.x, P.y, st.use.x, st.use.y);
      if (d < bd) { bd = d; best = st; }
    }
    if (best !== near) {
      if (near) markerEls[near.id]?.classList.remove('near');
      near = best;
      if (near) markerEls[near.id]?.classList.add('near');
    }
  }

  function petPixel() {
    const now = performance.now();
    if (!catNear || (lastPetAt > 0 && now - lastPetAt < 1800)) return;
    lastPetAt = now;
    const count = Save.petPixel?.() || 1;
    cat.bubble = 2.4;
    cat.wait = rand(3, 5);
    cat.tx = clamp(P.x + rand(-24, 24), 180, 470);
    cat.ty = clamp(P.y + rand(-14, 14), 300, 340);
    Sound.sfx('meow');
    VFX?.spawnPop?.(P.x, P.y - 34, 'PURR...', '#b8e986', .85);
    if (count % 5 === 0) toast('Pixel has officially accepted you as lab staff.', 'ok', '♥');
    else toast(pick(['Pixel approves of your research.', 'A tiny purr for a big brain.', 'Pixel says: keep experimenting.']), '', '🐾');
  }

  function updateCat(dt, t) {
    cat.phase += dt * .7;
    cat.wait -= dt;
    if (cat.wait <= 0) {
      cat.wait = rand(3, 7);
      cat.tx = rand(180, 470);
      cat.ty = rand(300, 340);
      if (Math.random() < .35) { cat.bubble = 2.2; Sound.sfx('meow'); }
    }
    const dx = cat.tx - cat.x, dy = cat.ty - cat.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      const sp = 17;
      cat.x += dx / d * sp * dt;
      cat.y += dy / d * sp * dt;
    }
    meowTimer -= dt;
    if (meowTimer <= 0) {
      meowTimer = rand(22, 40);
      if (Math.random() < .5) { cat.bubble = 2.2; Sound.sfx('meow'); }
    }
  }

  /* ============================================================
     LOOP
     ============================================================ */
  function frame(t, dt) {
    if (cv.offsetParent === null) return;
    /* Skip work while a full-screen panel is up or the tab is hidden; the
       scene is not visible, and dt is capped so nothing jumps on return. */
    if (document.hidden || LessonUI.isOpen || Notebook.isOpen || Trials.isOpen) return;

    /* VFX update with game time scale */
    const vfxDt = dt * (VFX?.getTimeScale?.() ?? 1);
    VFX?.update?.(vfxDt);

    movePlayer(dt);
    if(scene==='lab') updateNear(); else { near=null; catNear=false; }
    nearNpc = scene==='world' ? NPCs.nearest(P.x,P.y,42) : null;
    if(scene==='lab') updateCat(dt,t);
    else {
      updateWorldCamera(dt);Frontier.updateWildlife(worldLayout,P,Math.min(dt,.05));
      if(t-lastAmbientChirp>23000){Sound.sfx('birdsong');lastAmbientChirp=t;}
    }

    ctx.clearRect(0, 0, W, H);
    if(scene==='world') drawWorld(t); else { ctx.drawImage(bg,0,0); drawLightShafts(t); drawScreens(t); drawClock(t); drawBulbs(t); drawGlowPools(t); drawHoloRings(t); drawMotes(t); }

    /* depth-sorted actors */
    if(scene==='lab') { const actors=[{y:330,fn:()=>drawBench(t)},{y:cat.y,fn:()=>drawCat(t)},{y:P.y,fn:()=>drawPlayer(t)}].sort((a,b)=>a.y-b.y);for(const a of actors)a.fn();drawDust(dt);drawPrompt(t);drawLight(t);drawExitGate(t);if(dist(P.x,P.y,578,300)<52){ctx.fillStyle='#f2e9d8';ctx.font='8px "Space Mono"';ctx.textAlign='center';ctx.fillText('PRESS E · EXPLORE FRONTIER',578,220);} }
    else {
      drawMinimap();
      const nearNode=worldNodes.find(n=>dist(P.x,P.y,n.x,n.y)<54);
      if(nearNpc&&!nearNode){ctx.fillStyle='#ffd9a0';ctx.font='8px "Space Mono"';ctx.textAlign='center';ctx.fillText('PRESS E · TALK TO '+nearNpc.name,320,326);}
      else if(nearNode){ctx.fillStyle='#f2e9d8';ctx.font='8px "Space Mono"';ctx.textAlign='center';ctx.fillText('PRESS E · '+CHAPTER[nearNode.id].title.toUpperCase(),320,326);}
      if(dist(P.x,P.y,Frontier.GATE.x,Frontier.GATE.y-12)<58&&!nearNpc){ctx.fillStyle='#ffdb9b';ctx.font='8px "Space Mono"';ctx.textAlign='center';ctx.fillText('PRESS E · RETURN TO GRADIENT LAB',320,326);}
    }

    /* draw VFX on top */
    VFX?.draw?.(ctx, trailCtx);
  }

  /* ============================================================
     API
     ============================================================ */
  function start(isBlocked) {
    blocked = typeof isBlocked === 'function' ? isBlocked : () => false;
    if (started) { refresh(); return; }
    started = true;
    buildMarkers();
    refresh();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    cv.addEventListener('click', onCanvasClick);
    cv.addEventListener('pointermove', onCanvasMove);
    rafLoop(frame);
  }

  return {
    start, refresh, enterWorld, enterLabWorld, toggleWorld,
    openStationById(id) { const st = STATIONS.find(s => s.id === id); if (st) openStation(st); },
    get scene(){return scene;},
    get near() { return near; },
    get catNear() { return catNear; },
    get player() { return P; },
    get isStarted() { return started; }
  };
})();

/* utils - use shared from util.js: rand, clamp, TAU, dist, lerp, roundRect, hexA */