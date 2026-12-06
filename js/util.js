/* ============================================================
   util.js — tiny helpers
   ============================================================ */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function mk(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs && typeof attrs === 'object' && !(attrs instanceof Node) && !Array.isArray(attrs)) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class' || k === 'className') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k === 'dataset') Object.assign(e.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'ref') v(e);
      else e.setAttribute(k, v);
    }
  } else if (attrs != null) {
    kids.unshift(attrs);
  }
  for (const kid of kids.flat(9)) {
    if (kid == null || kid === false) continue;
    e.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return e;
}

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => (v - a) / (b - a);
const smoothstep = t => t * t * (3 - 2 * t);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const TAU = Math.PI * 2;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmt = (n, d = 2) => (Math.abs(n) < 1e-9 ? 0 : n).toFixed(d);
const sign = n => n < 0 ? -1 : 1;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function prepCanvas(cv, W, H) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.aspectRatio = W + ' / ' + H;
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.W = W; ctx.H = H;
  return ctx;
}

function canvasPoint(cv, ev, W, H) {
  const r = cv.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) / r.width * W,
    y: (ev.clientY - r.top) / r.height * H
  };
}

/** Pointer drag helper bound to a canvas. handlers: {down(p,e), move(p,e), up(p,e)} */
function dragOn(cv, W, H, handlers) {
  let active = false;
  const down = e => {
    if (e.button != null && e.button !== 0) return;
    active = true;
    cv.setPointerCapture?.(e.pointerId);
    handlers.down?.(canvasPoint(cv, e, W, H), e);
    e.preventDefault();
  };
  const move = e => {
    const p = canvasPoint(cv, e, W, H);
    handlers.hover?.(p, e);
    if (!active) return;
    handlers.move?.(p, e);
    e.preventDefault();
  };
  const up = e => {
    if (!active) return;
    active = false;
    handlers.up?.(canvasPoint(cv, e, W, H), e);
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  return () => {
    cv.removeEventListener('pointerdown', down);
    cv.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    cv.removeEventListener('pointercancel', up);
  };
}

function rafLoop(fn) {
  let alive = true, last = performance.now();
  const tick = t => {
    if (!alive) return;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    /* A hidden tab still gets the callback; skip the draw/update work but
       keep the loop alive so it resumes the moment the tab returns. */
    if (!document.hidden) fn(t / 1000, dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => { alive = false; };
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* toast */
let _toastId = 0;
function toast(msg, kind = '', icon = '') {
  const host = $('#toasts');
  if (!host) return;
  const t = mk('div', { class: 'toast ' + kind },
    icon ? mk('span', { class: 'ti', text: icon }) : null,
    mk('span', { text: msg })
  );
  host.appendChild(t);
  const id = ++_toastId;
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 400);
  }, 2600 + Math.min(msg.length * 12, 900));
  // cap
  while (host.children.length > 3) host.firstChild.remove();
}

function xpFloat(text, x, y) {
  const e = $('#xpfloat');
  if (!e) return;
  e.textContent = text;
  e.style.left = x + 'px';
  e.style.top = y + 'px';
  e.classList.remove('go');
  void e.offsetWidth;
  e.classList.add('go');
}

/* simple tween on requestAnimationFrame */
function tween(dur, fn, done) {
  const t0 = performance.now();
  const step = now => {
    const t = clamp((now - t0) / dur, 0, 1);
    fn(t);
    if (t < 1) requestAnimationFrame(step);
    else done?.();
  };
  requestAnimationFrame(step);
}

/* ============================================================
   canvas drawing helpers shared by lessons
   ============================================================ */
function drawGrid(ctx, x, y, w, h, step, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = x + step; gx < x + w; gx += step) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
  for (let gy = y + step; gy < y + h; gy += step) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
  ctx.stroke();
  ctx.restore();
}

function arrow(ctx, x1, y1, x2, y2, color, width = 2, head = 7) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - .4), y2 - head * Math.sin(a - .4));
  ctx.lineTo(x2 - head * Math.cos(a + .4), y2 - head * Math.sin(a + .4));
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function glowDot(ctx, x, y, r, color, glow = 10) {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
}

function label(ctx, text, x, y, color, size = 11, align = 'center', weight = '') {
  ctx.save();
  ctx.font = `${weight} ${size}px "Space Mono", monospace`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ============================================================
   shared lesson widgets
   ============================================================ */
function guessWidget(host, cfg) {
  const wrap = mk('div', { class: 'guess' },
    mk('div', { class: 'guess-q', text: 'QUICK GUESS — COMMIT BEFORE YOU TEST' }),
    mk('div', { class: 'guess-p', text: cfg.q })
  );
  const opts = mk('div', { class: 'guess-opts' });
  const fb = mk('div', { class: 'guess-fb' });
  let answered = false;
  cfg.opts.forEach(o => {
    const b = mk('button', { class: 'guess-opt', text: o.label });
    b.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      Sound.sfx(o.ok ? 'ok' : 'err');
      b.classList.add(o.ok ? 'right' : 'wrong');
      if (!o.ok) {
        const right = cfg.opts.find(x => x.ok);
        if (right) {
          const rb = Array.from(opts.children).find(c => c.textContent === right.label);
          rb?.classList.add('right');
        }
      }
      fb.innerHTML = (o.ok ? '<b>Exactly.</b> ' : '<b>Not quite.</b> ') + (o.fb || '') +
        (o.ok ? '' : ' ' + (cfg.opts.find(x => x.ok)?.fb || ''));
      fb.classList.add('show');
      cfg.onAnswer?.(!!o.ok);
    });
    opts.appendChild(b);
  });
  wrap.append(opts, fb);
  host.appendChild(wrap);
  return wrap;
}

function objectiveNote(text) {
  return mk('div', { class: 'callout tip' },
    mk('span', { class: 'ic', text: '◎' }),
    mk('span', { html: text })
  );
}

/* clip polygon to half-plane n·p > d */
function clipHalfPlane(poly, nx, ny, d) {
  const out = [];
  const inside = p => nx * p.x + ny * p.y - d > 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const da = nx * a.x + ny * a.y - d;
      const db = nx * b.x + ny * b.y - d;
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}
