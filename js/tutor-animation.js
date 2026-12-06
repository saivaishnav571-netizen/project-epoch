/* ============================================================
   tutor-animation.js — EPOCH lecture theatre
   A single continuous "lesson film" per chapter: a stylised tutor
   stands beside a chalkboard and draws each idea by hand while the
   narration runs underneath.

   Architecture
   ------------
   • Every scene is a list of timed drawing elements produced by a
     small builder DSL (see tutor-scripts.js).
   • Rendering is deterministic: jitter comes from a hash of the
     element seed, so strokes never shimmer between frames.
   • Completed elements persist; the element currently being drawn
     is rendered progressively and a chalk tip follows it.
   • The tutor is drawn with vector primitives and animated
     independently (breathing, blinking, gaze, pointing, speech).
   ============================================================ */
'use strict';

const TutorAnimation = (() => {
  const STAGE_W = 1280;
  const STAGE_H = 720;

  const BOARD = { x: 300, y: 48, w: 940, h: 586 };
  const INNER = { x: BOARD.x + 30, y: BOARD.y + 88, w: BOARD.w - 60, h: BOARD.h - 98 };

  const C = {
    cream: '#f2e9d8',
    dim: '#9a93ad',
    dimmer: '#6f6885',
    amber: '#ffb35c',
    amberHi: '#ffd7a0',
    teal: '#5fd3c4',
    violet: '#9b8cff',
    rose: '#ff6b8a',
    lime: '#b8e986',
    board: '#15141f',
    board2: '#100f18'
  };

  /* ── maths ───────────────────────────────────────────────── */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const outCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const outQuint = t => 1 - Math.pow(1 - clamp(t, 0, 1), 5);
  const TAU = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const rgba = (hex, a) => {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  };

  /* ── primitive painters ──────────────────────────────────── */

  // Deterministic hand wobble applied to a polyline.
  function wobbled(pts, seed, amp) {
    if (amp <= 0) return pts;
    return pts.map((p, i) => ({
      x: p.x + (hash(seed + i * 1.73) - 0.5) * amp * 2,
      y: p.y + (hash(seed + i * 2.31 + 7.1) - 0.5) * amp * 2
    }));
  }

  function pathTip(pts, prog) {
    if (!pts.length) return { x: 0, y: 0 };
    if (pts.length === 1 || prog <= 0) return { x: pts[0].x, y: pts[0].y };
    let total = 0;
    const lens = [];
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      lens.push(l); total += l;
    }
    if (total < 0.0001) return { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y };
    const target = total * clamp(prog, 0, 1);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = lens[i - 1];
      if (acc + l >= target) {
        const f = l < 0.0001 ? 0 : (target - acc) / l;
        return { x: lerp(pts[i - 1].x, pts[i].x, f), y: lerp(pts[i - 1].y, pts[i].y, f) };
      }
      acc += l;
    }
    const last = pts[pts.length - 1];
    return { x: last.x, y: last.y };
  }

  function strokePoly(ctx, pts, prog, o = {}) {
    if (!pts || pts.length < 2 || prog <= 0) return;
    const color = o.color || C.cream;
    const width = o.width || 3;
    const alpha = o.alpha ?? 1;
    const seed = o.seed || 0;
    const p = smooth(prog);

    const jpts = wobbled(pts, seed, o.wobble ?? 0.9);
    const total = (() => { let s = 0; for (let i = 1; i < jpts.length; i++) s += Math.hypot(jpts[i].x - jpts[i - 1].x, jpts[i].y - jpts[i - 1].y); return s; })();
    const target = total * p;

    const path = new Path2D();
    path.moveTo(jpts[0].x, jpts[0].y);
    let acc = 0;
    for (let i = 1; i < jpts.length; i++) {
      const l = Math.hypot(jpts[i].x - jpts[i - 1].x, jpts[i].y - jpts[i - 1].y);
      if (acc + l <= target) {
        path.lineTo(jpts[i].x, jpts[i].y);
        acc += l;
      } else {
        const f = l < 0.0001 ? 0 : (target - acc) / l;
        path.lineTo(lerp(jpts[i - 1].x, jpts[i].x, f), lerp(jpts[i - 1].y, jpts[i].y, f));
        break;
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.dash) ctx.setLineDash(o.dash);

    // soft chalk halo
    if (o.glow !== false) {
      ctx.globalAlpha = alpha * 0.13;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * 3.4;
      ctx.stroke(path);
    }
    // core
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
    ctx.restore();
  }

  function setText(ctx, el) {
    const family = el.mono === false ? '"Space Grotesk", system-ui, sans-serif' : '"Space Mono", monospace';
    ctx.font = `${el.weight || (el.mono === false ? 500 : 400)} ${el.size || 20}px ${family}`;
    ctx.textAlign = el.align || 'left';
    ctx.textBaseline = el.baseline || 'middle';
  }

  function drawText(ctx, el, p) {
    if (p <= 0 || !el.s) return;
    setText(ctx, el);
    const reveal = outCubic(clamp(p / 0.86, 0, 1));
    const full = el.s;
    const n = Math.ceil(reveal * full.length);
    if (n <= 0) return;

    ctx.save();
    ctx.fillStyle = el.color || C.cream;
    ctx.globalAlpha = el.alpha ?? 1;
    if (el.glow) { ctx.shadowColor = el.color || C.cream; ctx.shadowBlur = el.glow; }

    if (el.hand && el.mono !== false) {
      // hand-lettered: per-character jitter + staggered fade
      if (!el._chars || el._font !== ctx.font) {
        el._font = ctx.font;
        el._chars = [];
        for (const ch of full) el._chars.push({ ch, w: ctx.measureText(ch).width });
      }
      let cx = el.x;
      const totalW = el._chars.reduce((a, c) => a + c.w, 0);
      if (el.align === 'center') cx -= totalW / 2;
      else if (el.align === 'right') cx -= totalW;
      for (let i = 0; i < n; i++) {
        const c = el._chars[i];
        const a = clamp((n - i) * 3, 0, 1);
        ctx.globalAlpha = (el.alpha ?? 1) * a;
        const jy = (hash(el.seed + i * 3.7) - 0.5) * 0.9;
        ctx.fillText(c.ch, cx, el.y + jy);
        cx += c.w;
      }
    } else {
      ctx.fillText(full.slice(0, n), el.x, el.y);
    }
    ctx.restore();
  }

  function drawNode(ctx, el, p) {
    const r = el.r || 32;
    const ring = smooth(clamp(p / 0.6, 0, 1));
    const fillA = smooth(clamp((p - 0.15) / 0.55, 0, 1));
    if (fillA > 0) {
      ctx.save();
      ctx.beginPath(); ctx.arc(el.x, el.y, r - 1, 0, TAU);
      ctx.fillStyle = rgba(el.color, 0.09 * fillA + 0.03);
      ctx.fill();
      if (el.glow) {
        ctx.globalAlpha = 0.5 * fillA;
        ctx.shadowColor = el.color; ctx.shadowBlur = el.glow;
        ctx.fill();
      }
      ctx.restore();
    }
    if (ring > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = el.color;
      ctx.lineWidth = el.width || 2.6;
      ctx.beginPath();
      ctx.arc(el.x, el.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * ring);
      ctx.stroke();
      ctx.restore();
    }
    if (el.label && p > 0.36) {
      ctx.save();
      ctx.globalAlpha = clamp((p - 0.36) / 0.38, 0, 1);
      ctx.font = `${el.labelWeight || 700} ${el.labelSize || 20}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = el.labelColor || el.color;
      ctx.fillText(el.label, el.x, el.y + 1);
      ctx.restore();
    }
  }

  function drawArrow(ctx, el, p) {
    const p1 = smooth(clamp(p / 0.72, 0, 1));
    const p2 = clamp((p - 0.62) / 0.38, 0, 1);
    const pts = el.pts || [{ x: el.x1, y: el.y1 }, { x: el.x2, y: el.y2 }];
    strokePoly(ctx, pts, p1, {
      color: el.color, width: el.width || 2.6, seed: el.seed,
      dash: el.dash, wobble: el.wobble ?? 0.7, glow: el.glow
    });
    if (p2 <= 0) return;
    const a = pts[pts.length - 1], b = pts[pts.length - 2] || pts[0];
    const ang = Math.atan2(a.y - b.y, a.x - b.x);
    const size = (el.head || 13) * p2;
    ctx.save();
    ctx.fillStyle = el.color;
    ctx.globalAlpha = (el.alpha ?? 1) * p2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x - Math.cos(ang - 0.42) * size, a.y - Math.sin(ang - 0.42) * size);
    ctx.lineTo(a.x - Math.cos(ang + 0.42) * size, a.y - Math.sin(ang + 0.42) * size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBox(ctx, el, p) {
    const r = el.radius || 12;
    const per = 2 * (el.w + el.h) - 8 * r + TAU * r;
    const fill = clamp((p - 0.45) / 0.5, 0, 1);
    if (el.fill && fill > 0) {
      ctx.save();
      ctx.globalAlpha = fill * (el.fillAlpha ?? 0.5);
      ctx.fillStyle = el.fill;
      ctx.beginPath(); ctx.roundRect(el.x, el.y, el.w, el.h, r); ctx.fill();
      ctx.restore();
    }
    if (p <= 0) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = el.color;
    ctx.lineWidth = el.width || 2;
    ctx.globalAlpha = el.alpha ?? 1;
    ctx.setLineDash([per * smooth(clamp(p / 0.85, 0, 1)), per * 1.2]);
    ctx.beginPath(); ctx.roundRect(el.x, el.y, el.w, el.h, r);
    ctx.stroke();
    ctx.restore();
  }

  function drawAxes(ctx, el, p) {
    const { x, y, w, h } = el;
    const o = el.color || rgba(C.dim, 0.85);
    strokePoly(ctx, [{ x, y }, { x, y: y - h }], clamp(p / 0.5, 0, 1), { color: o, width: 2, seed: el.seed, wobble: 0.4, glow: false });
    strokePoly(ctx, [{ x, y }, { x: x + w, y }], clamp((p - 0.2) / 0.5, 0, 1), { color: o, width: 2, seed: el.seed + 3, wobble: 0.4, glow: false });
    if (p > 0.5) {
      ctx.save();
      ctx.globalAlpha = clamp((p - 0.5) / 0.4, 0, 1);
      ctx.font = '15px "Space Mono", monospace';
      ctx.fillStyle = C.dim;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      if (el.xLabel) ctx.fillText(el.xLabel, x + w - ctx.measureText(el.xLabel).width, y + 24);
      if (el.yLabel) ctx.fillText(el.yLabel, x + 10, y - h + 6);
      ctx.restore();
    }
  }

  function drawBars(ctx, el, p) {
    const vals = el.values || [];
    const n = vals.length;
    const gap = el.gap ?? 16;
    const bw = (el.w - gap * (n - 1)) / n;
    vals.forEach((v, i) => {
      const local = clamp((p * n - i) / 0.9, 0, 1);
      if (local <= 0) return;
      const bh = Math.max(2, v * el.h * outCubic(local));
      const bx = el.x + i * (bw + gap);
      const by = el.y + el.h - bh;
      ctx.save();
      ctx.globalAlpha = 0.16 + 0.84 * local;
      ctx.fillStyle = el.colors?.[i] || el.color;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, Math.min(5, bw / 2)); ctx.fill();
      ctx.globalAlpha = 0.5 * local;
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.fillRect(bx + 2, by + 2, Math.max(1, bw - 4), 1.5);
      ctx.restore();
      if (el.labels?.[i] && local > 0.7) {
        ctx.save();
        ctx.globalAlpha = (local - 0.7) / 0.3;
        ctx.font = '12px "Space Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillStyle = C.dim;
        ctx.fillText(el.labels[i], bx + bw / 2, el.y + el.h + 8);
        ctx.restore();
      }
    });
  }

  function cellColor(v, el) {
    if (el.colorFor) return el.colorFor(v);
    if (v > 0) return rgba(el.pos || C.teal, clamp(0.16 + v * 0.7, 0, 0.95));
    return rgba(el.neg || C.rose, clamp(0.12 + Math.abs(v) * 0.6, 0, 0.9));
  }

  function drawGrid(ctx, el, p) {
    const { cols, rows, cell, x, y } = el;
    const total = cols * rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const idx = j * cols + i;
        const local = clamp((p * (total + 6) - idx) / 5, 0, 1);
        if (local <= 0) continue;
        const cx = x + i * cell, cy = y + j * cell;
        const v = el.values ? (el.values[j]?.[i] ?? 0) : 0.2;
        ctx.save();
        ctx.globalAlpha = local * (el.alpha ?? 1);
        ctx.fillStyle = el.values ? cellColor(v, el) : (el.cellFill || rgba(C.cream, 0.06));
        ctx.beginPath(); ctx.roundRect(cx + 1, cy + 1, cell - 2, cell - 2, el.radius ?? 3); ctx.fill();
        if (el.stroke !== false) {
          ctx.globalAlpha = local * 0.5;
          ctx.strokeStyle = rgba(C.cream, 0.14);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        if (el.showValues && cell >= 26) {
          ctx.globalAlpha = local * 0.85;
          ctx.fillStyle = C.cream;
          ctx.font = `${Math.max(9, Math.floor(cell * 0.34))}px "Space Mono", monospace`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(el.values?.[j]?.[i] ?? ''), cx + cell / 2, cy + cell / 2 + 0.5);
        }
        ctx.restore();
      }
    }
  }

  function drawDots(ctx, el, p) {
    const pts = el.points || [];
    pts.forEach((pt, i) => {
      const local = clamp((p * pts.length - i) / 0.9, 0, 1);
      if (local <= 0) return;
      const r = (pt.r || el.r || 9) * outCubic(local);
      ctx.save();
      ctx.globalAlpha = local;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, TAU);
      ctx.fillStyle = rgba(pt.color || el.color, 0.9); ctx.fill();
      ctx.globalAlpha = local * 0.45;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r + 4, 0, TAU);
      ctx.strokeStyle = pt.color || el.color; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      if (pt.label && local > 0.6) {
        ctx.save();
        ctx.globalAlpha = (local - 0.6) / 0.4;
        ctx.font = '12px "Space Mono", monospace';
        ctx.fillStyle = C.dim;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(pt.label, pt.x, pt.y + r + 6);
        ctx.restore();
      }
    });
  }

  function drawHighlight(ctx, el, p) {
    const per = 2 * (el.w + el.h);
    if (p > 0) {
      ctx.save();
      ctx.globalAlpha = 0.07 * clamp(p * 2, 0, 1);
      ctx.fillStyle = el.color;
      ctx.beginPath(); ctx.roundRect(el.x - 8, el.y - 8, el.w + 16, el.h + 16, 14); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = el.color;
    ctx.lineWidth = el.width || 2;
    ctx.lineCap = 'round';
    ctx.setLineDash([per * smooth(clamp(p / 0.8, 0, 1)), per * 1.3]);
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.roundRect(el.x - 8, el.y - 8, el.w + 16, el.h + 16, 14);
    ctx.stroke();
    ctx.restore();
  }

  function drawNote(ctx, el, p) {
    const a = smooth(clamp(p / 0.5, 0, 1));
    if (a <= 0) return;
    const dy = (1 - outCubic(a)) * 10;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = rgba(el.color || C.amber, 0.08);
    ctx.beginPath(); ctx.roundRect(el.x, el.y + dy, el.w, el.h, 10); ctx.fill();
    ctx.strokeStyle = rgba(el.color || C.amber, 0.55);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(el.x, el.y + dy, el.w, el.h, 10); ctx.stroke();
    ctx.fillStyle = el.color || C.amber;
    ctx.beginPath(); ctx.roundRect(el.x, el.y + dy + 10, 3, el.h - 20, 2); ctx.fill();
    ctx.fillStyle = el.textColor || C.cream;
    ctx.font = `${el.size || 16}px "Space Grotesk", system-ui, sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const words = (el.text || '').split(' ');
    const maxW = el.w - 34;
    let line = '', yy = el.y + dy + 14;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, el.x + 18, yy);
        line = w; yy += (el.lineH || 21);
      } else line = test;
    }
    if (line) ctx.fillText(line, el.x + 18, yy);
    ctx.restore();
  }

  function drawCheck(ctx, el, p) {
    const c = el.color || C.lime;
    strokePoly(ctx, [{ x: el.x - 10, y: el.y }, { x: el.x - 3, y: el.y + 8 }, { x: el.x + 12, y: el.y - 12 }],
      smooth(clamp(p / 0.7, 0, 1)), { color: c, width: el.width || 4, seed: el.seed, wobble: 0.4 });
  }

  function drawCross(ctx, el, p) {
    const c = el.color || C.rose;
    const q = smooth(clamp(p / 0.7, 0, 1));
    strokePoly(ctx, [{ x: el.x - 10, y: el.y - 10 }, { x: el.x + 10, y: el.y + 10 }], q, { color: c, width: el.width || 4, seed: el.seed, wobble: 0.4 });
    strokePoly(ctx, [{ x: el.x + 10, y: el.y - 10 }, { x: el.x - 10, y: el.y + 10 }], q, { color: c, width: el.width || 4, seed: el.seed + 2, wobble: 0.4 });
  }

  function drawStamp(ctx, el, p) {
    const a = smooth(clamp(p / 0.55, 0, 1));
    if (a <= 0) return;
    const sc = 1.08 - 0.08 * outCubic(a);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(el.x, el.y);
    ctx.scale(sc, sc);
    ctx.font = `${el.weight || 700} ${el.size || 26}px ${el.mono === false ? '"Space Grotesk", system-ui, sans-serif' : '"Space Mono", monospace'}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = el.color || C.amber;
    if (el.glow) { ctx.shadowColor = el.color || C.amber; ctx.shadowBlur = el.glow; }
    ctx.fillText(el.text || '', 0, 0);
    ctx.restore();
  }

  function drawTravel(ctx, el, p) {
    if (p <= 0) return;
    const pts = el.pts;
    const tip = pathTip(pts, clamp(p, 0, 1));
    if (el.trail !== false) {
      // fading trail behind the head
      const back = clamp(p - (el.trailLen || 0.12), 0, 1);
      const b = pathTip(pts, back);
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = el.color; ctx.lineWidth = (el.r || 10) * 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(tip.x, tip.y, el.r || 10, 0, TAU);
    ctx.fillStyle = el.color; ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(tip.x, tip.y, (el.r || 10) + 6, 0, TAU);
    ctx.strokeStyle = el.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawFlow(ctx, el, p, time) {
    if (p <= 0) return;
    const { a, b, color, count = 3, speed = 1.4, r = 4 } = el;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const dx = (b.x - a.x) / (len || 1), dy = (b.y - a.y) / (len || 1);
    for (let i = 0; i < count; i++) {
      const u = ((time * speed + i / count) % 1);
      const x = a.x + dx * len * u, y = a.y + dy * len * u;
      ctx.save();
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = color; ctx.fill();
      ctx.restore();
    }
  }

  function drawPulse(ctx, el, p, time) {
    const period = el.period || 2.2;
    const ph = ((time - el.at) % period + period) % period / period;
    ctx.save();
    ctx.globalAlpha = (1 - ph) * (el.alpha ?? 0.5);
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(el.x, el.y, el.r + ph * (el.spread || 26), 0, TAU);
    ctx.stroke();
    ctx.restore();
    // core
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time * 3);
    ctx.beginPath(); ctx.arc(el.x, el.y, el.core || 5, 0, TAU);
    ctx.fillStyle = el.color; ctx.fill();
    ctx.restore();
  }

  function drawElement(ctx, el, p, time) {
    switch (el.kind) {
      case 'stroke': strokePoly(ctx, el.pts, p, el); break;
      case 'arrow': drawArrow(ctx, el, p); break;
      case 'text': drawText(ctx, el, p); break;
      case 'node': drawNode(ctx, el, p); break;
      case 'box': drawBox(ctx, el, p); break;
      case 'axes': drawAxes(ctx, el, p); break;
      case 'bars': drawBars(ctx, el, p); break;
      case 'grid': drawGrid(ctx, el, p); break;
      case 'dots': drawDots(ctx, el, p); break;
      case 'hl': drawHighlight(ctx, el, p); break;
      case 'note': drawNote(ctx, el, p); break;
      case 'check': drawCheck(ctx, el, p); break;
      case 'cross': drawCross(ctx, el, p); break;
      case 'stamp': drawStamp(ctx, el, p); break;
      case 'travel': drawTravel(ctx, el, p); break;
      case 'flow': drawFlow(ctx, el, p, time); break;
      case 'pulse': drawPulse(ctx, el, p, time); break;
      default: break;
    }
  }

  function elPoint(el) {
    if (!el) return null;
    if (el.point) return el.point;
    if (el.pts) return el.pts[Math.floor(el.pts.length / 2)];
    if (el.x != null && el.y != null) return { x: el.x, y: el.y };
    if (el.x1 != null) return { x: (el.x1 + el.x2) / 2, y: (el.y1 + el.y2) / 2 };
    return null;
  }

  function elTip(el, p) {
    if (!el) return null;
    if (el.pts) return pathTip(el.pts, p);
    if (el.kind === 'node' || el.kind === 'dots' || el.kind === 'stamp' || el.kind === 'travel') return elPoint(el);
    if (el.x != null) return { x: el.x + (el.w || 0) * clamp(p, 0, 1), y: el.y };
    return elPoint(el);
  }

  /* ── scene builder DSL ───────────────────────────────────── */
  class Builder {
    constructor() {
      this.t = 0.45;
      this.els = [];
      this._n = 0;
      this.gaze = null;
    }
    wait(s) { this.t += s; return this; }
    seek(t) { this.t = Math.max(this.t, t); return this; }
    at(t) { this.t = t; return this; }
    _add(el, o = {}) {
      el.at = o.at ?? this.t;
      el.dur = o.dur ?? el.dur ?? 0.85;
      el.seed = el.seed ?? (++this._n) * 13.37;
      this.els.push(el);
      const gap = o.gap ?? 0.14;
      this.t = Math.max(this.t, el.at + el.dur) + gap;
      return el;
    }
    // text ----------------------------------------------------
    text(x, y, s, o = {}) {
      return this._add({
        kind: 'text', x, y, s,
        size: o.size || 20, color: o.color || C.cream,
        mono: o.mono, align: o.align || 'left', weight: o.weight,
        glow: o.glow, alpha: o.alpha, hand: o.hand,
        dur: o.dur ?? clamp(s.length * 0.028, 0.4, 1.8)
      }, o);
    }
    eq(x, y, s, o = {}) {
      return this.text(x, y, s, Object.assign({ mono: true, size: 24, color: C.cream, glow: 10, hand: true }, o));
    }
    // geometry ------------------------------------------------
    path(points, o = {}) {
      return this._add({
        kind: 'stroke', pts: points,
        color: o.color || C.cream, width: o.width || 3,
        dash: o.dash, alpha: o.alpha, wobble: o.wobble,
        dur: o.dur ?? clamp((o.speed || 1) * 0.8, 0.3, 2.4)
      }, o);
    }
    wire(x1, y1, x2, y2, o = {}) {
      return this.path([{ x: x1, y: y1 }, { x: x2, y: y2 }], o);
    }
    arrow(x1, y1, x2, y2, o = {}) {
      const pts = o.bend != null
        ? (() => {
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
            const dx = x2 - x1, dy = y2 - y1;
            const nx = -dy, ny = dx;
            const nl = Math.hypot(nx, ny) || 1;
            return [{ x: x1, y: y1 }, { x: mx + nx / nl * o.bend, y: my + ny / nl * o.bend }, { x: x2, y: y2 }];
          })()
        : [{ x: x1, y: y1 }, { x: x2, y: y2 }];
      return this._add({
        kind: 'arrow', pts, color: o.color || C.amber, width: o.width || 2.6,
        head: o.head, dash: o.dash, alpha: o.alpha, glow: o.glow,
        dur: o.dur ?? 0.7
      }, o);
    }
    node(x, y, label, o = {}) {
      return this._add({
        kind: 'node', x, y, label, r: o.r || 32,
        color: o.color || C.amber, labelColor: o.labelColor,
        labelSize: o.labelSize, width: o.width, glow: o.glow || 14,
        dur: o.dur ?? 0.85
      }, o);
    }
    box(x, y, w, h, o = {}) {
      return this._add({
        kind: 'box', x, y, w, h, radius: o.radius || 12,
        color: o.color || C.dim, width: o.width || 2,
        fill: o.fill, fillAlpha: o.fillAlpha,
        dur: o.dur ?? 0.8
      }, o);
    }
    hl(x, y, w, h, o = {}) {
      return this._add({
        kind: 'hl', x, y, w, h, color: o.color || C.amber, width: o.width || 2,
        dur: o.dur ?? 0.8
      }, o);
    }
    axes(x, y, w, h, o = {}) {
      return this._add({
        kind: 'axes', x, y, w, h, xLabel: o.xLabel, yLabel: o.yLabel,
        color: o.color, dur: o.dur ?? 0.9
      }, o);
    }
    bars(x, y, w, h, values, o = {}) {
      return this._add({
        kind: 'bars', x, y, w, h, values, colors: o.colors, labels: o.labels,
        color: o.color || C.teal, gap: o.gap, dur: o.dur ?? 1.3
      }, o);
    }
    grid(x, y, cols, rows, cell, o = {}) {
      return this._add({
        kind: 'grid', x, y, cols, rows, cell, values: o.values,
        pos: o.pos, neg: o.neg, cellFill: o.cellFill, showValues: o.showValues,
        radius: o.radius, stroke: o.stroke, dur: o.dur ?? 1.1
      }, o);
    }
    dots(points, o = {}) {
      return this._add({
        kind: 'dots', points, color: o.color || C.teal, r: o.r,
        dur: o.dur ?? 1.0
      }, o);
    }
    note(x, y, w, h, text, o = {}) {
      return this._add({
        kind: 'note', x, y, w, h, text,
        color: o.color || C.amber, textColor: o.textColor, size: o.size,
        lineH: o.lineH, dur: o.dur ?? 0.9
      }, o);
    }
    check(x, y, o = {}) { return this._add({ kind: 'check', x, y, color: o.color, width: o.width, dur: o.dur ?? 0.45 }, o); }
    cross(x, y, o = {}) { return this._add({ kind: 'cross', x, y, color: o.color, width: o.width, dur: o.dur ?? 0.45 }, o); }
    stamp(x, y, text, o = {}) {
      return this._add({
        kind: 'stamp', x, y, text, size: o.size || 26, color: o.color || C.amber,
        glow: o.glow || 14, mono: o.mono, weight: o.weight, dur: o.dur ?? 0.7
      }, o);
    }
    travel(points, o = {}) {
      return this._add({
        kind: 'travel', pts: points, color: o.color || C.amber, r: o.r,
        trail: o.trail, trailLen: o.trailLen, dur: o.dur ?? 1.6
      }, o);
    }
    flow(a, b, o = {}) {
      return this._add({
        kind: 'flow', a, b, color: o.color || C.teal, count: o.count,
        speed: o.speed, r: o.r, dur: o.dur ?? 0.5
      }, o);
    }
    pulse(x, y, r, o = {}) {
      return this._add({
        kind: 'pulse', x, y, r, color: o.color || C.amber, period: o.period,
        spread: o.spread, core: o.core, alpha: o.alpha, dur: o.dur ?? 0.4
      }, o);
    }
  }

  /* ── chalkboard background (baked once) ──────────────────── */
  let bgCanvas = null;
  function bakeBackground() {
    const cv = document.createElement('canvas');
    cv.width = STAGE_W; cv.height = STAGE_H;
    const g = cv.getContext('2d');

    // room
    let grd = g.createLinearGradient(0, 0, 0, STAGE_H);
    grd.addColorStop(0, '#17141f');
    grd.addColorStop(0.62, '#100e17');
    grd.addColorStop(1, '#0a0910');
    g.fillStyle = grd; g.fillRect(0, 0, STAGE_W, STAGE_H);

    // wall panels
    g.strokeStyle = 'rgba(255,255,255,.028)';
    g.lineWidth = 1;
    for (let x = 40; x < STAGE_W; x += 96) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.02)';
    g.beginPath(); g.moveTo(0, 300); g.lineTo(STAGE_W, 300); g.stroke();

    // spot light over the board
    grd = g.createRadialGradient(760, 120, 40, 760, 320, 620);
    grd.addColorStop(0, 'rgba(255,210,150,.10)');
    grd.addColorStop(0.55, 'rgba(255,190,130,.035)');
    grd.addColorStop(1, 'rgba(255,190,130,0)');
    g.fillStyle = grd; g.fillRect(0, 0, STAGE_W, 640);

    // floor
    grd = g.createLinearGradient(0, 630, 0, STAGE_H);
    grd.addColorStop(0, '#151220');
    grd.addColorStop(1, '#090810');
    g.fillStyle = grd; g.fillRect(0, 630, STAGE_W, 90);
    g.strokeStyle = 'rgba(255,255,255,.035)';
    g.beginPath(); g.moveTo(0, 630); g.lineTo(STAGE_W, 630); g.stroke();

    // board shadow + slate
    g.save();
    g.shadowColor = 'rgba(0,0,0,.65)';
    g.shadowBlur = 40;
    g.shadowOffsetY = 14;
    g.fillStyle = '#191824';
    g.beginPath(); g.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 20); g.fill();
    g.restore();

    grd = g.createLinearGradient(BOARD.x, BOARD.y, BOARD.x + BOARD.w, BOARD.y + BOARD.h);
    grd.addColorStop(0, '#1b1b27');
    grd.addColorStop(0.55, '#16151f');
    grd.addColorStop(1, '#11101a');
    g.fillStyle = grd;
    g.beginPath(); g.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 20); g.fill();

    // board frame
    g.strokeStyle = 'rgba(255,179,92,.20)';
    g.lineWidth = 2;
    g.beginPath(); g.roundRect(BOARD.x + 1, BOARD.y + 1, BOARD.w - 2, BOARD.h - 2, 20); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.045)';
    g.lineWidth = 1;
    g.beginPath(); g.roundRect(BOARD.x + 8, BOARD.y + 8, BOARD.w - 16, BOARD.h - 16, 15); g.stroke();

    // dot grid
    g.fillStyle = 'rgba(255,255,255,.035)';
    for (let y = BOARD.y + 34; y < BOARD.y + BOARD.h - 20; y += 30) {
      for (let x = BOARD.x + 18; x < BOARD.x + BOARD.w - 16; x += 30) {
        g.fillRect(x, y, 1.5, 1.5);
      }
    }

    // chalk tray
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath(); g.roundRect(BOARD.x + 60, BOARD.y + BOARD.h + 4, BOARD.w - 120, 10, 5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.10)';
    g.fillRect(BOARD.x + 90, BOARD.y + BOARD.h + 6, 34, 3);
    g.fillRect(BOARD.x + 132, BOARD.y + BOARD.h + 7, 20, 2);

    // faint grain
    for (let i = 0; i < 1500; i++) {
      const x = hash(i * 1.13) * STAGE_W;
      const y = hash(i * 2.71) * STAGE_H;
      g.fillStyle = `rgba(255,255,255,${hash(i * 3.37) * 0.018})`;
      g.fillRect(x, y, 1, 1);
    }

    return cv;
  }

  /* ── tutor character ─────────────────────────────────────── */
  const SKIN = '#e2b189', SKIN_D = '#c9946c';
  const HAIR = '#3b3057', HAIR_HI = '#4f4273';
  const COAT = '#eee7da', COAT_D = '#d8d0c1', SHIRT = '#2f6f6a';
  const PANTS = '#2b2538', SHOE = '#191423';

  function drawTutor(ctx, tx, ty, t, st) {
    const breathe = Math.sin(t * 1.5) * 1.6;
    const bob = Math.sin(t * 1.5 - 0.4) * 1.8;
    const lookX = clamp(st.gazeX, -1, 1);
    const lookY = clamp(st.gazeY, -1, 1);
    const talking = st.talking;
    const blink = st.blink;
    const browUp = st.pointing ? 2.5 : 0;

    ctx.save();
    ctx.translate(tx, ty + bob);

    // floor shadow
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(0, -2, 66, 13, 0, 0, TAU); ctx.fill();
    ctx.restore();

    // legs + shoes
    ctx.fillStyle = PANTS;
    ctx.beginPath(); ctx.roundRect(-27, -156, 23, 146, 5); ctx.fill();
    ctx.beginPath(); ctx.roundRect(4, -156, 23, 146, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.fillRect(-24, -150, 3, 130);
    ctx.fillRect(7, -150, 3, 130);
    ctx.fillStyle = SHOE;
    ctx.beginPath(); ctx.roundRect(-31, -16, 30, 16, 5); ctx.fill();
    ctx.beginPath(); ctx.roundRect(1, -16, 30, 16, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(-28, -14, 20, 2);
    ctx.fillRect(4, -14, 20, 2);

    // torso / coat
    const coatPath = new Path2D();
    coatPath.moveTo(-46, -146);
    coatPath.lineTo(-52, -276);
    coatPath.quadraticCurveTo(-54, -308, -24, -312);
    coatPath.lineTo(24, -312);
    coatPath.quadraticCurveTo(54, -308, 52, -276);
    coatPath.lineTo(46, -146);
    coatPath.closePath();
    ctx.fillStyle = COAT;
    ctx.fill(coatPath);
    ctx.strokeStyle = 'rgba(0,0,0,.18)';
    ctx.lineWidth = 2;
    ctx.stroke(coatPath);

    // shirt
    ctx.fillStyle = SHIRT;
    ctx.beginPath();
    ctx.moveTo(-17, -312); ctx.lineTo(17, -312); ctx.lineTo(11, -212); ctx.lineTo(-11, -212);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.10)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-12, -300); ctx.lineTo(-8, -220); ctx.stroke();

    // lapels
    ctx.strokeStyle = COAT_D;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-17, -310); ctx.lineTo(-6, -252); ctx.lineTo(-13, -212); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(17, -310); ctx.lineTo(6, -252); ctx.lineTo(13, -212); ctx.stroke();
    // coat seam + pocket
    ctx.strokeStyle = 'rgba(0,0,0,.10)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -212); ctx.lineTo(0, -150); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.14)';
    ctx.beginPath(); ctx.moveTo(20, -196); ctx.lineTo(40, -196); ctx.stroke();

    // badge
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath(); ctx.roundRect(24, -250, 15, 9, 2); ctx.fill();
    ctx.fillStyle = '#2a1c08';
    ctx.fillRect(26, -248, 11, 1.5);

    // breathing shoulders (subtle)
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(-44, -300 + breathe * 0.4, 88, 10, 6); ctx.fill();
    ctx.restore();

    // ---- arms ----
    const shoulderR = { x: 40, y: -292 };
    const shoulderL = { x: -40, y: -292 };
    const handR = { x: st.armX, y: st.armY };
    const handL = { x: -56, y: -196 };

    function drawArm(s, h, back) {
      const dx = h.x - s.x, dy = h.y - s.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const bend = clamp(18 - len * 0.02, 6, 20) * (back ? -1 : 1);
      const ex = (s.x + h.x) / 2 + nx * bend;
      const ey = (s.y + h.y) / 2 + ny * bend;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = back ? COAT_D : COAT;
      ctx.lineWidth = back ? 15 : 17;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(ex, ey, h.x, h.y);
      ctx.stroke();
      // cuff
      ctx.strokeStyle = 'rgba(0,0,0,.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 8, 0, TAU);
      ctx.stroke();
      // hand
      ctx.fillStyle = back ? SKIN_D : SKIN;
      ctx.beginPath(); ctx.arc(h.x, h.y, 8.5, 0, TAU); ctx.fill();
      ctx.restore();
    }

    drawArm(shoulderL, handL, true);

    // head group
    ctx.save();
    ctx.translate(0, -372);
    ctx.rotate(lookX * 0.018);
    // neck
    ctx.fillStyle = SKIN_D;
    ctx.beginPath(); ctx.roundRect(-9, 34, 18, 22, 4); ctx.fill();
    ctx.fillStyle = '#b9835e';
    ctx.beginPath(); ctx.roundRect(-9, 34, 18, 6, 3); ctx.fill();
    // ears
    ctx.fillStyle = SKIN;
    ctx.beginPath(); ctx.ellipse(-42, 2, 7, 11, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(42, 2, 7, 11, 0, 0, TAU); ctx.fill();
    // hair back
    ctx.fillStyle = HAIR;
    ctx.beginPath(); ctx.ellipse(0, -14, 46, 40, 0, Math.PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -4, 47, 32, 0, 0, TAU); ctx.fill();
    // face
    const face = new Path2D();
    face.ellipse(0, 0, 40, 45, 0, 0, TAU);
    ctx.fillStyle = SKIN;
    ctx.fill(face);
    // cheek shading
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = SKIN_D;
    ctx.beginPath(); ctx.ellipse(26, 10, 13, 20, 0.2, 0, TAU); ctx.fill();
    ctx.restore();

    // fringe
    ctx.fillStyle = HAIR;
    ctx.beginPath();
    ctx.moveTo(-40, -12);
    ctx.quadraticCurveTo(-42, -46, -8, -48);
    ctx.quadraticCurveTo(18, -50, 38, -34);
    ctx.quadraticCurveTo(41, -20, 32, -16);
    ctx.quadraticCurveTo(22, -30, 4, -32);
    ctx.quadraticCurveTo(-16, -34, -26, -20);
    ctx.quadraticCurveTo(-32, -12, -40, -12);
    ctx.closePath(); ctx.fill();
    // hair highlight
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = HAIR_HI;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -43); ctx.quadraticCurveTo(-4, -47, 16, -40); ctx.stroke();
    ctx.restore();

    // brows
    ctx.strokeStyle = HAIR;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28, -22 - browUp); ctx.quadraticCurveTo(-19, -27 - browUp, -9, -23 - browUp); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, -23 - browUp); ctx.quadraticCurveTo(19, -27 - browUp, 28, -22 - browUp); ctx.stroke();

    // glasses
    ctx.strokeStyle = '#ffb35c';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-17, -6, 15, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(17, -6, 15, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -8); ctx.quadraticCurveTo(0, -10, 2, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-32, -8); ctx.lineTo(-40, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, -8); ctx.lineTo(40, -10); ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-17, -6, 14, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(17, -6, 14, 0, TAU); ctx.fill();
    ctx.restore();

    // eyes
    const px = lookX * 3.2, py = lookY * 2.4;
    if (blink) {
      ctx.strokeStyle = '#2a1d14';
      ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-21, -6); ctx.lineTo(-13, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, -6); ctx.lineTo(21, -6); ctx.stroke();
    } else {
      ctx.fillStyle = '#2a1d14';
      ctx.beginPath(); ctx.ellipse(-17 + px, -6 + py, 4.1, 5.1, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(17 + px, -6 + py, 4.1, 5.1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-18.4 + px, -7.6 + py, 1.4, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(15.6 + px, -7.6 + py, 1.4, 0, TAU); ctx.fill();
    }

    // nose
    ctx.strokeStyle = SKIN_D;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(1, -2); ctx.quadraticCurveTo(4, 6, 0, 9); ctx.stroke();

    // mouth
    const mouthOpen = talking ? 2.2 + 4.6 * Math.abs(Math.sin(t * 10.5)) * (0.55 + 0.45 * (hash(Math.floor(t * 10)) * 0.5 + 0.5)) : 0.6;
    ctx.fillStyle = '#8a4a3a';
    ctx.beginPath(); ctx.ellipse(0, 20, 9, mouthOpen, 0, 0, TAU); ctx.fill();
    if (talking) {
      ctx.fillStyle = '#5c2f24';
      ctx.beginPath(); ctx.ellipse(0, 21.5, 5, Math.max(0.5, mouthOpen - 1.5), 0, 0, TAU); ctx.fill();
    }
    // smile corners
    ctx.strokeStyle = '#7a4034';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 18, 10, 0.35, Math.PI - 0.35); ctx.stroke();

    // headset mic (professor detail)
    ctx.strokeStyle = '#3a3350';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-40, -6); ctx.quadraticCurveTo(-46, 18, -26, 26); ctx.stroke();
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath(); ctx.arc(-25, 26, 3, 0, TAU); ctx.fill();

    ctx.restore(); // head

    // right arm in front
    drawArm(shoulderR, handR, false);

    // pointer stick when gesturing
    if (st.pointerLen > 4) {
      const ang = Math.atan2(st.pointerDY, st.pointerDX);
      const ex = handR.x + Math.cos(ang) * st.pointerLen;
      const ey = handR.y + Math.sin(ang) * st.pointerLen;
      ctx.save();
      ctx.strokeStyle = '#ffb35c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(handR.x + 2, handR.y + 2); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = '#f2e9d8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ex - Math.cos(ang) * 3, ey - Math.sin(ang) * 3); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.restore();
    }

    // name plate
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.font = '11px "Space Mono", monospace';
    ctx.fillStyle = '#9a93ad';
    ctx.textAlign = 'center';
    ctx.fillText('PROF. EPOCH', 0, 22);
    ctx.restore();

    ctx.restore();
  }

  /* ── player ──────────────────────────────────────────────── */
  class TutorPlayer {
    constructor(host, chapterId, options = {}) {
      this.host = host;
      this.chapterId = chapterId;
      this.chapter = CHAPTERS[chapterId];
      this.options = Object.assign({
        autoplay: true,
        speed: 1,
        voice: false,
        voiceAudio: true,                 // prefer pre-generated VibeVoice clips
        audioBase: 'assets/voice/',       // <audioBase><chapter>-<idx>.mp3
        onComplete: null,
        onCheck: null
      }, options);

      this.time = 0;
      this.playing = false;
      this.speed = this.options.speed || 1;
      this.completed = false;
      this.checkShown = false;
      this.passed = false;
      this.raf = null;
      this.last = 0;
      this.sceneIdx = -1;
      this.visible = false;
      this.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.tutorState = {
        armX: 52, armY: -200, gazeX: 0, gazeY: 0,
        pointing: false, pointerLen: 0, pointerDX: 1, pointerDY: 0
      };
      this.sceneTimes = [];
      if (!this.chapter) { console.warn('[Tutor] unknown chapter', chapterId); return; }
      this.scenes = this.chapter.scenes;
      this.sceneTimes = this.scenes.map(s => s.start);
      this.chapter.duration = this.scenes.reduce((a, s) => a + s.duration, 0);
      this.total = this.chapter.duration;
      this._build();
      this._bind();
      this._resize();
      this._setScene(0);
      // Fit the film to the space the lesson sheet actually gives it, so the
      // narration and transport never end up below the fold on short windows.
      this._fitScroller = this._findScroller();
      if (this._fitScroller && 'ResizeObserver' in window) {
        this._fitRO = new ResizeObserver(() => this._fit());
        this._fitRO.observe(this._fitScroller);
      }
      this._onWinResize = () => this._fit();
      window.addEventListener('resize', this._onWinResize);
      this._fit();
      if (this.options.autoplay) this.play();
      this._loopId = requestAnimationFrame(ts => this._loop(ts));
    }

    /* ---------- UI ---------- */
    _build() {
      this.host.innerHTML = '';
      this.root = document.createElement('div');
      this.root.className = 'tutor-film';

      // header strip
      const top = document.createElement('div');
      top.className = 'tutor-top';
      top.innerHTML = `
        <span class="tutor-ch">${this.chapter.chaptersLabel || this.chapter.title}</span>
        <span class="tutor-scenes" role="tablist"></span>
      `;
      this.root.appendChild(top);
      this.scenesEl = top.querySelector('.tutor-scenes');

      // stage
      this.frame = document.createElement('div');
      this.frame.className = 'tutor-frame';
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'tutor-canvas';
      this.canvas.setAttribute('aria-label', this.chapter.title + ' — animated lesson');
      this.frame.appendChild(this.canvas);

      this.caption = document.createElement('div');
      this.caption.className = 'tutor-caption';
      this.caption.innerHTML = `<div class="tutor-caption-in"><span class="tutor-scene-title"></span><p class="tutor-narration"></p></div>`;
      this.sceneTitleEl = this.caption.querySelector('.tutor-scene-title');
      this.narrationEl = this.caption.querySelector('.tutor-narration');

      // centre play button (shown when paused)
      this.bigPlay = document.createElement('button');
      this.bigPlay.className = 'tutor-bigplay';
      this.bigPlay.type = 'button';
      this.bigPlay.setAttribute('aria-label', 'Play lesson');
      this.bigPlay.innerHTML = '<span>▶</span>';
      this.frame.appendChild(this.bigPlay);

      // knowledge check overlay (covers the whole film so it fits any height)
      this.checkEl = document.createElement('div');
      this.checkEl.className = 'tutor-check-overlay';

      this.root.appendChild(this.frame);
      this.root.appendChild(this.caption);
      this.root.appendChild(this.checkEl);

      // control bar
      const bar = document.createElement('div');
      bar.className = 'tutor-bar';
      bar.innerHTML = `
        <button class="tutor-btn" data-act="play" aria-label="Play or pause">❚❚</button>
        <button class="tutor-btn" data-act="prev" aria-label="Previous scene">⏮</button>
        <button class="tutor-btn" data-act="next" aria-label="Next scene">⏭</button>
        <div class="tutor-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>
        <span class="tutor-time">0:00</span>
        <button class="tutor-btn tutor-speed" data-act="speed" aria-label="Playback speed">1×</button>
        <button class="tutor-btn" data-act="voice" aria-label="Toggle narration voice" title="Narrate aloud">🔈</button>
        <button class="tutor-btn" data-act="replay" aria-label="Replay">↺</button>
      `;
      this.root.appendChild(bar);
      this.barEl = bar;
      this.progressEl = bar.querySelector('.tutor-progress');
      this.progressFill = bar.querySelector('.tutor-progress i');
      this.progressHead = bar.querySelector('.tutor-progress b');
      this.timeEl = bar.querySelector('.tutor-time');
      this.playBtn = bar.querySelector('[data-act="play"]');
      this.speedBtn = bar.querySelector('[data-act="speed"]');
      this.voiceBtn = bar.querySelector('[data-act="voice"]');

      if (!('speechSynthesis' in window) && this.options.voiceAudio === false) this.voiceBtn.style.display = 'none';

      this.host.appendChild(this.root);
    }

    _sceneButtons() {
      this.scenesEl.innerHTML = '';
      this.chapter.els.length; // no-op
    }

    _bind() {
      this._onClick = e => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        switch (b.dataset.act) {
          case 'play': this.toggle(); break;
          case 'prev': this.prevScene(); break;
          case 'next': this.nextScene(); break;
          case 'replay': this.replay(); break;
          case 'speed': this.cycleSpeed(); break;
          case 'voice': this.toggleVoice(); break;
        }
      };
      this.root.addEventListener('click', this._onClick);

      this._onKey = e => {
        if (!this.host.contains(document.activeElement) && document.activeElement !== document.body) {
          // only react when the lesson is the active surface
        }
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.code === 'Space') { e.preventDefault(); this.toggle(); }
        else if (e.code === 'ArrowLeft') this.prevScene();
        else if (e.code === 'ArrowRight') this.nextScene();
        else if (e.code === 'KeyR') this.replay();
      };
      document.addEventListener('keydown', this._onKey);

      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.frame);

      this.bigPlay.addEventListener('click', () => this.toggle());

      // progress scrub
      this._scrub = e => {
        const r = this.progressEl.getBoundingClientRect();
        const u = clamp((e.clientX - r.left) / r.width, 0, 1);
        this.seek(u * this.chapter.duration);
      };
      this.progressEl.addEventListener('click', this._scrub);
    }

    /* ---------- layout ---------- */
    _resize() {
      const r = this.frame.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cw = r.width; this.ch = r.height;
      this.canvas.width = Math.round(r.width * dpr);
      this.canvas.height = Math.round(r.height * dpr);
      this.canvas.style.width = r.width + 'px';
      this.canvas.style.height = r.height + 'px';
      this.ctx = this.canvas.getContext('2d');
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.scale = Math.min(r.width / STAGE_W, r.height / STAGE_H);
      this.ox = (r.width - STAGE_W * this.scale) / 2;
      this.oy = (r.height - STAGE_H * this.scale) / 2;
      this._draw();
    }

    /* ---------- fit to the lesson sheet ---------------------------
       The tutor lives inside a scrollable pane whose height depends on the
       lesson header, the objective footer and the browser window. Rather than
       guessing with a fixed vh offset, measure the real room and cap the film
       width (which keeps the 16:9 frame) so caption + controls stay visible. */
    _findScroller() {
      let el = this.host.parentElement;
      while (el && el !== document.body) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.clientHeight > 0) return el;
        el = el.parentElement;
      }
      return null;
    }

    _fit() {
      const sc = this._fitScroller;
      if (!sc || !this.root || !this.frame) return;
      if (!sc.clientHeight || !this.root.offsetWidth) return;
      this.root.style.maxWidth = '';
      // Wide-but-short windows (laptops) switch to a side-by-side film +
      // narration grid in CSS; that layout manages its own height.
      if (window.matchMedia('(max-height:800px) and (min-width:700px)').matches) return;
      const cs = getComputedStyle(sc);
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const avail = sc.clientHeight - padT - padB;
      const sRect = sc.getBoundingClientRect();
      const contentTop = sRect.top + sc.clientTop + padT;
      // Two passes: shrinking the frame can reflow the caption onto more lines,
      // which changes the chrome height we subtract.
      for (let pass = 0; pass < 2; pass++) {
        const frameH = this.frame.offsetHeight;
        if (!frameH) return;
        const offset = Math.max(0, this.root.getBoundingClientRect().top - contentTop);
        const chrome = this.root.offsetHeight - frameH;
        const room = avail - offset - chrome - 2;
        if (room >= frameH || room < 160) break;
        const w = Math.floor(room * 16 / 9);
        if (w >= this.root.offsetWidth) break;
        // Never shrink the film past the point where it stops being readable;
        // below that the lesson pane simply scrolls a little instead.
        this.root.style.maxWidth = Math.max(440, w) + 'px';
      }
    }

    /* ---------- transport ---------- */
    play() {
      if (this.playing) return;
      if (this.completed) this.replay();
      this.playing = true;
      this.last = performance.now();
      this.playBtn.textContent = '❚❚';
      this.bigPlay.classList.add('hide');
      this.bigPlay.classList.remove('soft');
      if (this.options.voice) this._resumeOrSpeak();
      this._speakTimer = 0;
    }
    pause() {
      this.playing = false;
      this.playBtn.textContent = '▶';
      this.bigPlay.classList.toggle('soft', this.time > 0.3 && !this.completed);
      this.bigPlay.classList.remove('hide');
      this._pauseAudio();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    }
    toggle() { this.playing ? this.pause() : this.play(); }
    replay() {
      this.time = 0;
      this.completed = false;
      this.checkShown = false;
      this.passed = false;
      this.checkEl.classList.remove('show');
      this._setScene(0);
      this.play();
    }
    seek(t) {
      this.time = clamp(t, 0, this.chapter.duration - 0.01);
      this.completed = false;
      this._hideCheck();
      const idx = this._sceneIndexAt(this.time);
      this._setScene(idx);
      this._draw();
    }
    jumpTo(i) {
      this.time = clamp(this.sceneTimes[i] ?? 0, 0, this.chapter.duration - 0.01);
      this.completed = false;
      this._hideCheck();
      this._setScene(i);
      if (!this.playing) this.play();
      this._draw();
    }
    _hideCheck() {
      this.checkShown = false;
      this.passed = false;
      this.checkEl.classList.remove('show');
    }
    prevScene() {
      const idx = this._sceneIndexAt(this.time);
      if (this.time - this.sceneTimes[idx] > 1.2) this.time = this.sceneTimes[idx];
      else this.time = this.sceneTimes[Math.max(0, idx - 1)];
      this.completed = false;
      this._setScene(this._sceneIndexAt(this.time));
    }
    nextScene() {
      const idx = this._sceneIndexAt(this.time);
      if (idx >= this.sceneTimes.length - 1) { this._finish(); return; }
      this.time = this.sceneTimes[idx + 1];
      this.completed = false;
      this._setScene(this._sceneIndexAt(this.time));
    }
    cycleSpeed() {
      const speeds = [0.75, 1, 1.25, 1.5];
      const i = speeds.indexOf(this.speed);
      this.speed = speeds[(i + 1) % speeds.length];
      this.speedBtn.textContent = this.speed + '×';
      if (this._audio) { try { this._audio.playbackRate = clamp(this.speed, 0.5, 2); } catch (e) {} }
    }
    toggleVoice() {
      this.options.voice = !this.options.voice;
      this.voiceBtn.classList.toggle('on', this.options.voice);
      if (!this.options.voice) {
        this._stopAudio();
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } else {
        this._speakCurrent();
      }
    }
    _voiceKey(idx) { return this.chapterId + '-' + idx; }
    _stopAudio() {
      if (!this._audio) return;
      try { this._audio.pause(); this._audio.currentTime = 0; } catch (e) {}
      this._audio.onended = null;
      this._audio.onerror = null;
      this._audio = null;
      window.Sound?.duckMusic?.(false);
    }
    _pauseAudio() {
      if (this._audio && !this._audio.paused) {
        try { this._audio.pause(); } catch (e) {}
        window.Sound?.duckMusic?.(false);
      }
    }
    _resumeOrSpeak() {
      if (this._audio) {
        if (!this._audio.paused) return;               // already narrating
        if (!this._audio.ended) {                      // paused mid-scene -> resume
          const p = this._audio.play();
          if (p && p.catch) p.catch(() => this._speakCurrent());
          return;
        }
      }
      this._speakCurrent();
    }
    _playSceneAudio() {
      if (!this.options.voice || this.options.voiceAudio === false) return false;
      const sc = this.scenes[this.sceneIdx];
      if (!sc) return false;
      const base = this.options.audioBase || 'assets/voice/';
      const src = base + this._voiceKey(this.sceneIdx) + '.mp3';
      this._stopAudio();
      let a;
      try { a = new Audio(src); } catch (e) { return false; }
      a.preload = 'auto';
      try { a.playbackRate = clamp(this.speed || 1, 0.5, 2); } catch (e) {}
      /* Narrated scenes follow the master slider and duck the music bed. */
      try { a.volume = Math.max(0, Math.min(1, window.Sound?.voiceVolume ?? 0.8)); } catch (e) {}
      a.addEventListener('ended', () => {
        if (this._audio === a) window.Sound?.duckMusic?.(false);
      }, { once: true });
      a.addEventListener('error', () => {
        if (this._audio === a) {
          this._audio = null;
          window.Sound?.duckMusic?.(false);
          if (this.options.voice) this._speakFallback(sc.narration);
        }
      }, { once: true });
      this._audio = a;
      window.Sound?.duckMusic?.(true);
      const p = a.play();
      if (p && p.catch) p.catch(() => {
        if (this._audio === a) {
          this._audio = null;
          window.Sound?.duckMusic?.(false);
          if (this.options.voice) this._speakFallback(sc.narration);
        }
      });
      return true;
    }
    _speakFallback(text) {
      if (!('speechSynthesis' in window) || !text) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.96; u.pitch = 0.92;
      u.onstart = () => window.Sound?.duckMusic?.(true);
      u.onend = () => window.Sound?.duckMusic?.(false);
      u.onerror = () => window.Sound?.duckMusic?.(false);
      window.speechSynthesis.speak(u);
    }
    _speakCurrent() {
      if (!this.options.voice) return;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (this._playSceneAudio()) return;
      const sc = this.scenes[this.sceneIdx];
      if (sc) this._speakFallback(sc.narration);
    }

    /* ---------- timeline ---------- */
    _computeScenes() {
      this.scenes = this.chapter.scenes;
      let t = 0;
      this.sceneTimes = this.scenes.map(s => { const start = t; t += s.duration; return start; });
      this.total = t;
    }

    _sceneIndexAt(t) {
      let idx = 0;
      for (let i = 0; i < this.sceneTimes.length; i++) if (t >= this.sceneTimes[i]) idx = i;
      return idx;
    }

    _setScene(idx) {
      if (idx === this.sceneIdx) return;
      this.sceneIdx = idx;
      const sc = this.scenes[idx];
      if (!sc) return;
      // chips
      this.scenesEl.innerHTML = '';
      this.scenes.forEach((s, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tutor-dot' + (i === idx ? ' active' : '') + (i < idx ? ' done' : '');
        b.title = s.title;
        b.setAttribute('aria-label', s.title);
        b.addEventListener('click', () => this.jumpTo(i));
        this.scenesEl.appendChild(b);
      });
      this.sceneTitleEl.textContent = sc.title;
      this.narrationEl.textContent = sc.narration;
      this.narrationEl.classList.remove('reveal');
      void this.narrationEl.offsetWidth;
      this.narrationEl.classList.add('reveal');
      this._speakTimer = 0;
      if (this.options.voice) this._speakCurrent();
    }

    _finish() {
      this.time = this.chapter.duration;
      this.playing = false;
      this.completed = true;
      this.playBtn.textContent = '▶';
      this.bigPlay.classList.add('hide');
      this._stopAudio();
      this._showCheck();
      if (!this._completeFired) {
        this._completeFired = true;
        this.options.onComplete?.(this.chapterId);
      }
    }

    /* ---------- render loop ---------- */
    _loop(ts) {
      const dtRaw = (ts - (this.last || ts)) / 1000;
      const dt = clamp(dtRaw, 0, 0.05);
      this.last = ts;
      const fr = this.frame.getBoundingClientRect();
      const visible = fr.width > 2 && fr.height > 2 && !document.hidden;
      this.visible = visible;
      if (visible && this.playing) {
        this.time += dt * this.speed;
        const idx = this._sceneIndexAt(this.time);
        if (idx !== this.sceneIdx) this._setScene(idx);
        if (this.time >= this.chapter.duration) this._finish();
      }
      if (visible) this._draw(dt);
      this.raf = requestAnimationFrame(t => this._loop(t));
    }

    _draw(dt = 0) {
      if (!this.ctx || !this.cw) return;
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      const dpr = this.canvas.width / this.cw;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#08070d';
      ctx.fillRect(0, 0, this.cw, this.ch);
      ctx.save();
      ctx.translate(this.ox, this.oy);
      ctx.scale(this.scale, this.scale);
      ctx.beginPath(); ctx.rect(0, 0, STAGE_W, STAGE_H); ctx.clip();

      if (!bgCanvas) bgCanvas = bakeBackground();
      ctx.drawImage(bgCanvas, 0, 0);

      const idx = this._sceneIndexAt(this.time);
      const sc = this.scenes[idx];
      const local = this.time - this.sceneTimes[idx];
      const age = local;

      // board header
      ctx.save();
      ctx.font = '600 13px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(255,179,92,.75)';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`SCENE ${String(idx + 1).padStart(2, '0')} / ${String(this.scenes.length).padStart(2, '0')}`, BOARD.x + 34, BOARD.y + 34);
      ctx.font = '700 27px "Space Grotesk", system-ui, sans-serif';
      ctx.fillStyle = C.cream;
      const title = sc.title;
      ctx.fillText(title, BOARD.x + 34, BOARD.y + 66);
      // underline
      const tw = ctx.measureText(title).width;
      ctx.strokeStyle = 'rgba(255,179,92,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(BOARD.x + 34, BOARD.y + 82); ctx.lineTo(BOARD.x + 34 + Math.min(tw, 460), BOARD.y + 82); ctx.stroke();
      ctx.restore();

      // board content (fade in on scene change)
      const fade = this.reduce ? 1 : smooth(clamp(age / 0.42, 0, 1));
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(INNER.x - 8, INNER.y - 6, INNER.w + 16, INNER.h + 12, 8);
      ctx.clip();
      ctx.globalAlpha = fade;

      // draw elements scheduled for this scene
      let active = null;
      for (const el of (sc.elements || [])) {
        const p = this.reduce ? 1 : clamp((age - el.at) / el.dur, 0, 1);
        if (p <= 0) continue;
        drawElement(ctx, el, p, age);
        if (p > 0.02 && p < 0.985 && !this.reduce) {
          if (!active || el.at > active.at) active = el;
        }
      }
      ctx.restore();

      // chalk tip
      const tip = active ? elTip(active, clamp((age - active.at) / active.dur, 0, 1)) : null;
      if (tip && tip.x > 0 && tip.x < STAGE_W) {
        this._drawChalkTip(ctx, tip, active.color);
      }

      // scene-change wipe
      if (!this.reduce && age < 0.5) {
        const u = age / 0.5;
        ctx.save();
        ctx.globalAlpha = (1 - u) * 0.5;
        const x = BOARD.x + BOARD.w * outQuint(u);
        const gr = ctx.createLinearGradient(x - 60, 0, x + 20, 0);
        gr.addColorStop(0, 'rgba(255,179,92,0)');
        gr.addColorStop(0.7, 'rgba(255,214,160,.55)');
        gr.addColorStop(1, 'rgba(255,214,160,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(x - 60, BOARD.y + 10, 80, BOARD.h - 20);
        ctx.restore();
      }

      // tutor
      this._updateTutor(dt, active, local);
      drawTutor(ctx, 150, 702, this._tutorTime(), this.tutorState);

      // edge vignette
      const vg = ctx.createRadialGradient(STAGE_W / 2, STAGE_H / 2, 280, STAGE_W / 2, STAGE_H / 2, 780);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,.45)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      ctx.restore();

      // progress UI
      const pct = clamp(this.time / this.chapter.duration, 0, 1) * 100;
      this.progressFill.style.width = pct + '%';
      this.progressHead.style.left = pct + '%';
      const mm = Math.floor(this.time / 60), ss = Math.floor(this.time % 60);
      this.timeEl.textContent = `${mm}:${String(ss).padStart(2, '0')}`;
    }

    _tutorTime() { return this.visible ? performance.now() / 1000 : 0; }

    _drawChalkTip(ctx, tip, color) {
      const t = performance.now() / 1000;
      ctx.save();
      // soft glow
      ctx.globalAlpha = 0.28 + 0.12 * Math.sin(t * 8);
      const g = ctx.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, 22);
      g.addColorStop(0, color || C.amber);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(tip.x, tip.y, 22, 0, TAU); ctx.fill();

      // chalk stick
      ctx.translate(tip.x, tip.y);
      ctx.rotate(-0.72);
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#f4eddd';
      ctx.beginPath(); ctx.roundRect(4, -3, 22, 6, 3); ctx.fill();
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath(); ctx.roundRect(2, -3, 6, 6, 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.moveTo(2, -3); ctx.lineTo(-5, 0); ctx.lineTo(2, 3); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    _updateTutor(dt, active, age) {
      const st = this.tutorState;
      const talking = this.playing && !this.checkShown;
      st.talking = talking;
      st.blink = (this._tutorTime() % 4.3) < 0.11 || (this._tutorTime() % 7.7) < 0.09;

      // gaze: follow the most recent thing on the board
      let target = active ? elPoint(active) : null;
      if (!target) {
        // scan slowly
        const t = age * 0.35;
        target = { x: 620 + Math.sin(t) * 220, y: 330 + Math.cos(t * 0.7) * 90 };
      }
      const headX = 150, headY = 702 - 372;
      const gx = clamp((target.x - headX) / 520, -1, 1);
      const gy = clamp((target.y - headY) / 300, -1, 1);
      const k = clamp(dt * 4.5 + 0.06, 0, 0.4);
      st.gazeX = lerp(st.gazeX, gx, k);
      st.gazeY = lerp(st.gazeY, gy, k);

      // arm: reach toward active drawing if it is close-ish, otherwise point
      const shoulder = { x: 150 + 40, y: 702 - 292 };
      let hand = { x: 52, y: -200 };
      let pointing = false;
      let pointerLen = 0;
      let pdx = 1, pdy = 0;
      if (active && (active.kind === 'stroke' || active.kind === 'arrow' || active.kind === 'text' || active.kind === 'node' || active.kind === 'box' || active.kind === 'travel')) {
        const pt = elTip(active, clamp((age - active.at) / active.dur, 0, 1));
        let dx = pt.x - shoulder.x, dy = pt.y - shoulder.y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = 118;
        const ux = dx / d, uy = dy / d;
        const hx = shoulder.x + ux * reach;
        const hy = shoulder.y + uy * reach;
        hand = { x: hx - 150, y: hy - 702 };
        pointing = true;
        pointerLen = clamp(d - reach - 6, 0, 52);
        pdx = ux; pdy = uy;
      }
      const kk = clamp(dt * 5 + 0.05, 0, 0.35);
      st.armX = lerp(st.armX, hand.x, kk);
      st.armY = lerp(st.armY, hand.y, kk);
      st.pointing = pointing;
      st.pointerLen = lerp(st.pointerLen, pointerLen, kk);
      st.pointerDX = pdx; st.pointerDY = pdy;
    }

    /* ---------- knowledge check ---------- */
    _showCheck() {
      if (this.checkShown) return;
      const chk = this.chapter.check;
      this.checkShown = true;
      if (!chk) return;
      const opts = chk.a.map((a, i) => `<button class="tutor-opt" data-i="${i}"><span>${String.fromCharCode(65 + i)}</span>${a}</button>`).join('');
      this.checkEl.innerHTML = `
        <div class="tutor-check-card">
          <div class="tutor-check-kicker">KNOWLEDGE CHECK</div>
          <h4>${chk.q}</h4>
          <div class="tutor-opts">${opts}</div>
          <p class="tutor-why"></p>
          <button class="tutor-finish btn btn-primary" type="button" disabled>To the workbench →</button>
        </div>`;
      this.checkEl.classList.add('show');
      const why = this.checkEl.querySelector('.tutor-why');
      const fin = this.checkEl.querySelector('.tutor-finish');
      this.checkEl.querySelectorAll('.tutor-opt').forEach(b => {
        b.addEventListener('click', () => {
          if (this.passed) return;
          const i = +b.dataset.i;
          this.checkEl.querySelectorAll('.tutor-opt').forEach(x => x.classList.remove('ok', 'bad'));
          if (i === chk.correct) {
            b.classList.add('ok');
            this.passed = true;
            why.textContent = chk.why || 'Correct.';
            why.className = 'tutor-why ok';
            fin.disabled = false;
            this.options.onCheck?.(true);
          } else {
            b.classList.add('bad');
            why.textContent = 'Not quite — try again.';
            why.className = 'tutor-why bad';
            this.checkEl.querySelector('.tutor-check-card').classList.remove('shake');
            void this.checkEl.offsetWidth;
            this.checkEl.querySelector('.tutor-check-card').classList.add('shake');
          }
        });
      });
      fin.addEventListener('click', () => {
        if (!this.passed) return;
        this.options.onCheck?.(true);
        this.checkEl.classList.remove('show');
      });
    }

    /* ---------- teardown ---------- */
    destroy() {
      cancelAnimationFrame(this._loopId);
      cancelAnimationFrame(this.raf);
      document.removeEventListener('keydown', this._onKey);
      window.removeEventListener('resize', this._onWinResize);
      if (this._ro) this._ro.disconnect();
      if (this._fitRO) this._fitRO.disconnect();
      this._stopAudio();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      this.host.innerHTML = '';
    }
  }

  /* ── assemble chapters from scripts ─────────────────────── */
  const CHAPTERS = {};
  const RAW = window.TutorScripts || {};
  for (const id of Object.keys(RAW)) {
    const raw = RAW[id];
    const scenes = raw.scenes.map(s => {
      const b = new Builder();
      s.build(b);
      const end = b.els.reduce((m, e) => Math.max(m, e.at + e.dur), 0);
      const words = (s.narration || '').split(/\s+/).filter(Boolean).length;
      return {
        title: s.title,
        narration: s.narration,
        elements: b.els,
        duration: Math.max(end + 2.4, words / 2.55 + 1.4, 14)
      };
    });
    CHAPTERS[id] = {
      id,
      title: raw.title,
      chaptersLabel: raw.label,
      scenes,
      total: scenes.reduce((a, s) => a + s.duration, 0),
      check: raw.check,
      duration: scenes.reduce((a, s) => a + s.duration, 0)
    };
  }

  // attach per-chapter scene start times + element index
  for (const id of Object.keys(CHAPTERS)) {
    const ch = CHAPTERS[id];
    let t = 0;
    ch.scenes.forEach(s => { s.start = t; t += s.duration; });
    ch.duration = t;
  }

  class Player extends TutorPlayer {}

  return {
    mount(host, chapterId, options = {}) {
      const p = new Player(host, chapterId, options);
      return () => p.destroy();
    },
    getChapter(id) { return CHAPTERS[id]; },
    listChapters() { return Object.keys(CHAPTERS); },
    CHAPTERS
  };
})();

window.TutorAnimation = TutorAnimation;
