/* ============================================================
   Chapter 1 — The Neuron Desk
   A single neuron, a draggable decision boundary, and the XOR wall.
   ============================================================ */
'use strict';

(function () {
  const W = 560, H = 360;
  const PLOT = { x: 26, y: 18, w: 324, h: 324 };
  const RANGE = 1.18;
  const P = 0.72;

  const GATES = {
    or: { name: 'OR', fn: (a, b) => (a || b) ? 1 : 0 },
    and: { name: 'AND', fn: (a, b) => (a && b) ? 1 : 0 },
    xor: { name: 'XOR', fn: (a, b) => (a !== b) ? 1 : 0 }
  };

  const ROWS = [
    { a: 1, b: 1 }, { a: 1, b: 0 }, { a: 0, b: 1 }, { a: 0, b: 0 }
  ];

  function toPx(v, axis) {
    const p = axis === 'x' ? PLOT : { x: PLOT.y, y: PLOT.y, w: PLOT.h, h: PLOT.h };
    return p.x + (v + RANGE) / (2 * RANGE) * (axis === 'x' ? PLOT.w : PLOT.h);
  }
  function toVal(px, axis) {
    if (axis === 'x') return (px - PLOT.x) / PLOT.w * 2 * RANGE - RANGE;
    return (px - PLOT.y) / PLOT.h * 2 * RANGE - RANGE;
  }

  function lineWeights(L) {
    const nx = -Math.sin(L.ang), ny = Math.cos(L.ang);
    const d = nx * L.cx + ny * L.cy;
    return { w1: nx, w2: ny, b: -d };
  }
  function fires(L, x, y) {
    const { w1, w2, b } = lineWeights(L);
    return (w1 * x + w2 * y + b) > 0 ? 1 : 0;
  }

  function clipLineRect(px, py, ux, uy, r) {
    const pts = [];
    const push = (x, y) => {
      if (x >= r.x - .5 && x <= r.x + r.w + .5 && y >= r.y - .5 && y <= r.y + r.h + .5) {
        if (!pts.some(p => Math.abs(p.x - x) < .5 && Math.abs(p.y - y) < .5)) pts.push({ x, y });
      }
    };
    if (Math.abs(ux) > 1e-6) {
      let t = (r.x - px) / ux; push(r.x, py + t * uy);
      t = (r.x + r.w - px) / ux; push(r.x + r.w, py + t * uy);
    }
    if (Math.abs(uy) > 1e-6) {
      let t = (r.y - py) / uy; push(px + t * ux, r.y);
      t = (r.y + r.h - py) / uy; push(px + t * ux, r.y + r.h);
    }
    if (pts.length < 2) return null;
    let best = null, bd = -1;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const d = dist(pts[i].x, pts[i].y, pts[j].x, pts[j].y);
        if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
      }
    return best;
  }

  function chord(L, plot) {
    const cx = plot.x + (L.cx + RANGE) / (2 * RANGE) * plot.w;
    const cy = plot.y + (L.cy + RANGE) / (2 * RANGE) * plot.h;
    return clipLineRect(cx, cy, Math.cos(L.ang), Math.sin(L.ang), plot);
  }

  function hit(L, p, plot) {
    const c = chord(L, plot);
    if (!c) return null;
    const A = c[0], B = c[1];
    const ha = { x: A.x + (B.x - A.x) * .14, y: A.y + (B.y - A.y) * .14 };
    const hb = { x: A.x + (B.x - A.x) * .86, y: A.y + (B.y - A.y) * .86 };
    if (dist(p.x, p.y, ha.x, ha.y) < 17) return { mode: 'rotate', A, B, ha, hb };
    if (dist(p.x, p.y, hb.x, hb.y) < 17) return { mode: 'rotate', A, B, ha, hb };
    const dx = B.x - A.x, dy = B.y - A.y, len2 = dx * dx + dy * dy || 1;
    const t = ((p.x - A.x) * dx + (p.y - A.y) * dy) / len2;
    const proj = { x: A.x + dx * t, y: A.y + dy * t };
    if (t > -.05 && t < 1.05 && dist(p.x, p.y, proj.x, proj.y) < 15) return { mode: 'move', A, B, ha, hb };
    return null;
  }

  function makeLine(ang) {
    return { cx: 0.1, cy: 0.1, ang: ang ?? 0 };
  }

  function neuronSVG() {
    return `<svg viewBox="0 0 460 168" style="width:100%;max-width:460px;height:auto;display:block;margin:.4rem auto 1rem" aria-hidden="true">
      <defs><marker id="ah" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#6f6885"/></marker></defs>
      <g fill="none" stroke="#3d3958" stroke-width="1.5">
        <path d="M74 52 C130 52 150 84 186 84" marker-end="url(#ah)"/>
        <path d="M74 116 C130 116 150 84 186 84" marker-end="url(#ah)"/>
        <path d="M232 84 L286 84" marker-end="url(#ah)"/>
        <path d="M338 84 L392 84" marker-end="url(#ah)"/>
      </g>
      <circle cx="48" cy="52" r="26" fill="#1c1a29" stroke="#ffb35c" stroke-width="2"/>
      <text x="48" y="57" text-anchor="middle" font-family="Space Mono, monospace" font-size="15" fill="#ffb35c">x₁</text>
      <circle cx="48" cy="116" r="26" fill="#1c1a29" stroke="#ffb35c" stroke-width="2"/>
      <text x="48" y="121" text-anchor="middle" font-family="Space Mono, monospace" font-size="15" fill="#ffb35c">x₂</text>
      <circle cx="209" cy="84" r="23" fill="#1c1a29" stroke="#9b8cff" stroke-width="2"/>
      <text x="209" y="90" text-anchor="middle" font-family="Space Mono, monospace" font-size="17" fill="#9b8cff">Σ</text>
      <circle cx="312" cy="84" r="26" fill="#1c1a29" stroke="#5fd3c4" stroke-width="2"/>
      <text x="312" y="90" text-anchor="middle" font-family="Space Mono, monospace" font-size="16" fill="#5fd3c4">σ</text>
      <circle cx="418" cy="84" r="26" fill="#1c1a29" stroke="#b8e986" stroke-width="2"/>
      <text x="418" y="90" text-anchor="middle" font-family="Space Mono, monospace" font-size="15" fill="#b8e986">ŷ</text>
      <text x="140" y="42" text-anchor="middle" font-family="Space Mono, monospace" font-size="10" fill="#a49db8">w₁</text>
      <text x="140" y="134" text-anchor="middle" font-family="Space Mono, monospace" font-size="10" fill="#a49db8">w₂</text>
      <text x="209" y="130" text-anchor="middle" font-family="Space Mono, monospace" font-size="9" fill="#6f6885">+ bias</text>
      <text x="312" y="130" text-anchor="middle" font-family="Space Mono, monospace" font-size="9" fill="#6f6885">squash</text>
      <text x="418" y="130" text-anchor="middle" font-family="Space Mono, monospace" font-size="9" fill="#6f6885">0 … 1</text>
    </svg>`;
  }

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'neuron',
    subtitle: 'One line, one vote',
    objectives: [
      { id: 'or', label: 'Solve OR' },
      { id: 'and', label: 'Solve AND' },
      { id: 'wall', label: 'Hit the XOR wall' },
      { id: 'xor', label: 'Solve XOR with 2 hidden neurons' }
    ],

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">Day one. Your first job: teach <strong>one neuron</strong> to make a decision.</p>
        <div class="prose">
          <p>A neuron is a tiny voting machine. It takes its inputs, multiplies each by a <strong>weight</strong>
          (how much it cares about that input), adds them all up, adds a <strong>bias</strong> (its mood),
          then squashes the total through an <strong>activation</strong> into a number between 0 and 1.</p>
        </div>
        ${neuronSVG()}
        <div class="formula">ŷ = σ( <span class="v">w₁x₁</span> + <span class="v">w₂x₂</span> + <span class="g">b</span> )
          <small>ŷ is the prediction. σ squashes any number into 0…1. If ŷ &gt; 0.5, the neuron says <b>yes</b>.</small>
        </div>
        <div class="prose">
          <p>Here is the trick that makes it visual. In two dimensions, the equation
          <code>w₁x₁ + w₂x₂ + b = 0</code> is <em>one straight line</em>. The neuron fires on one side of that
          line and stays quiet on the other. So "learning" means <strong>moving and turning a line</strong>
          until every dot is on the correct side.</p>
        </div>
        ${''}
        <div class="callout"><span class="ic">☕</span><span><b>Your desk.</b> Drag the line. Drag its ends to rotate it.
        Your score is the number of dots on the right side — a perfect gate is 4 / 4.</span></div>
      `;

      guessWidget(host, {
        q: 'One neuron, two inputs. How many different shapes can its decision boundary take?',
        opts: [
          { label: 'Any shape at all — it learns curves', ok: false, fb: 'It feels that way, but a weighted sum of inputs is linear. One neuron can only cut space with a straight line.' },
          { label: 'One straight line (and nothing else)', ok: true, fb: 'Exactly. The weights set the angle, the bias slides it. That is the entire vocabulary of a single neuron.' },
          { label: 'A circle around each class', ok: false, fb: 'Circles need a curved boundary. A single neuron has no way to bend.' }
        ]
      });

      host.insertAdjacentHTML('beforeend', `
        <div class="prose mt2">
          <p class="dimmer" style="font-size:.86rem">Next: head to the workbench and solve the gates yourself. Start with OR.</p>
        </div>`);
    },

    lab(host, api) {
      const { wrap, cv, ctx } = api.canvas(W, H, { tag: 'DECISION SPACE', hint: 'drag the line · drag an end to rotate' });
      const state = {
        gate: 'or',
        phase: 1,
        line: makeLine(0),
        lines: [makeLine(0), makeLine(0)],
        out: { cx: 0.5, cy: 0.5, ang: 0 },
        drag: null,
        anim: null,
        hintLevel: 0,
        wallShown: false,
        t: 0,
        lastScore: null,
        bump: 0
      };
      state.lines[0] = { cx: 0.2, cy: 0.2, ang: 0.6 };
      state.lines[1] = { cx: 0.2, cy: 0.2, ang: -0.6 };

      /* ---------- toolbar ---------- */
      const seg = mk('div', { class: 'seg' });
      const gateBtns = {};
      for (const k of ['or', 'and', 'xor']) {
        const b = mk('button', { text: GATES[k].name });
        b.addEventListener('click', () => setGate(k));
        gateBtns[k] = b;
        seg.appendChild(b);
      }
      const autoBtn = mk('button', { class: 'btn btn-sm', text: 'Search best line' });
      const resetBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Reset' });
      const hiddenBtn = mk('button', { class: 'btn btn-sm btn-teal hidden', text: '⚡ Add hidden layer' });
      const hintBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Hint' });

      autoBtn.addEventListener('click', () => { Sound.sfx('click'); autoFit(); });
      resetBtn.addEventListener('click', () => { Sound.sfx('click'); resetLine(); });
      hiddenBtn.addEventListener('click', () => { Sound.sfx('open'); enterPhase2(); });
      hintBtn.addEventListener('click', () => { Sound.sfx('click'); giveHint(); });

      const toolbar = mk('div', { class: 'rowflex mt1' }, seg, autoBtn, resetBtn, hintBtn, hiddenBtn);
      const col = mk('div', {}, wrap, toolbar);

      /* ---------- side panel ---------- */
      const w1El = mk('span', { class: 'v', text: '0.00' });
      const w2El = mk('span', { class: 'v', text: '0.00' });
      const bEl = mk('span', { class: 'v', text: '0.00' });
      const accEl = mk('span', { class: 'v', text: '0 / 4' });
      const noteEl = mk('p', { style: { fontSize: '.8rem', lineHeight: '1.55', color: 'var(--dim)' } });

      const panelA = mk('div', { class: 'panel' },
        mk('h4', { text: 'Neuron weights' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'w₁ · weight on x₁' }), w1El),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'w₂ · weight on x₂' }), w2El),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'b · bias' }), bEl),
        mk('hr', { class: 'sep' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'Correct dots' }), accEl)
      );
      const panelB = mk('div', { class: 'panel' },
        mk('h4', { text: state.phase === 1 ? 'What to do' : 'Hidden layer' }),
        noteEl
      );
      const side = mk('div', { class: 'lab-side' }, panelA, panelB);

      const lab = mk('div', { class: 'lab' }, col, side);
      host.appendChild(lab);

      /* ---------- state helpers ---------- */
      function pts() {
        return ROWS.map(r => ({
          a: r.a, b: r.b,
          x: (r.a ? 1 : -1) * P,
          y: (r.b ? 1 : -1) * P,
          ytrue: GATES[state.gate].fn(r.a, r.b)
        }));
      }

      function hiddenOf(L, x, y) { return fires(L, x, y); }

      function score() {
        let ok = 0;
        if (state.phase === 1) {
          for (const p of pts()) if (fires(state.line, p.x, p.y) === p.ytrue) ok++;
        } else {
          for (const p of pts()) {
            const h1 = hiddenOf(state.lines[0], p.x, p.y);
            const h2 = hiddenOf(state.lines[1], p.x, p.y);
            const pred = fires(state.out, h1, h2);
            if (pred === p.ytrue) ok++;
          }
        }
        return ok;
      }

      function setGate(k) {
        if (state.phase === 2) return;
        state.gate = k;
        state.hintLevel = 0;
        Object.entries(gateBtns).forEach(([kk, b]) => b.classList.toggle('on', kk === k));
        resetLine();
        Sound.sfx('click');
      }

      function resetLine() {
        state.line = makeLine(0);
        state.anim = null;
        sync();
      }

      function sync() {
        // update DOM panel
        if (state.phase === 1) {
          const { w1, w2, b } = lineWeights(state.line);
          w1El.textContent = fmt(w1, 2);
          w2El.textContent = fmt(w2, 2);
          bEl.textContent = fmt(b, 2);
        } else {
          w1El.textContent = 'h₁,h₂';
          w2El.textContent = '2 neurons';
          bEl.textContent = '1 output';
        }
        const s = score();
        accEl.textContent = s + ' / 4';
        accEl.style.color = s === 4 ? 'var(--lime)' : s === 3 ? 'var(--amber)' : 'var(--rose)';
        if (state.lastScore != null && s !== state.lastScore) {
          state.bump = 1;
          if (s === 4) { Sound.sfx('ok'); GameFeel?.pulse?.(accEl, 'success'); }
          else if (s < state.lastScore) { GameFeel?.pulse?.(accEl, 'error'); }
          else { GameFeel?.pulse?.(accEl, 'pop'); }
        }
        state.lastScore = s;
        noteEl.innerHTML = noteFor(s);
        checkObjectives(s);
      }

      function noteFor(s) {
        if (state.phase === 2) {
          if (s === 4) return 'Two neurons just carved space into a new set of coordinates — and the output neuron found a line there. This is what <b>depth</b> buys you.';
          return 'In the hidden space, each dot moved to the coordinates <code>(h₁, h₂)</code>. Find a line that separates them. Try making one hidden neuron fire for <b>“at least one input is on”</b> and the other for <b>“not both”</b>.';
        }
        if (s === 4) return 'Perfect. Every dot on the right side. The line <i>is</i> the model — nothing else is stored.';
        if (state.gate === 'xor') return 'Notice how no line can fix the last dot. Keep dragging: you will feel the limit before you can name it.';
        if (s === 3) return 'One dot is on the wrong side. Rotate the line slightly and slide it — small changes, watch the score.';
        return 'Drag the line. Rotate with the ends. Get all four dots on the correct side of the boundary.';
      }

      function checkObjectives(s) {
        if (state.phase === 1) {
          if (state.gate === 'or' && s === 4) api.obj('or');
          if (state.gate === 'and' && s === 4) api.obj('and');
        } else if (s === 4) {
          api.obj('xor');
        }
      }

      /* ---------- best line search ---------- */
      function autoFit() {
        let best = null;
        for (let ai = 0; ai < 360; ai++) {
          const ang = ai * Math.PI / 180;
          const nx = -Math.sin(ang), ny = Math.cos(ang);
          for (let k = -22; k <= 22; k++) {
            const d = k * 0.055;
            let ok = 0;
            for (const p of pts()) {
              const pred = (nx * p.x + ny * p.y - d) > 0 ? 1 : 0;
              if (pred === p.ytrue) ok++;
            }
            if (!best || ok > best.ok) best = { ok, ang, d, nx, ny };
          }
        }
        if (!best) return;
        const target = { cx: best.nx * best.d, cy: best.ny * best.d, ang: best.ang };
        state.anim = { from: { ...state.line }, to: target, t: 0, dur: .45 };

        if (state.gate === 'xor' && best.ok < 4 && !state.wallShown) {
          state.wallShown = true;
          setTimeout(() => {
            api.obj('wall');
            hiddenBtn.classList.remove('hidden');
            toast('10,800 lines searched. Best score: 3/4. XOR is not linearly separable.', 'warn', '△');
            Sound.sfx('fail');
            noteEl.innerHTML = '<b>That is the wall.</b> A single neuron draws one line — and XOR needs two. Time to add a hidden layer.';
          }, 520);
        }
      }

      function giveHint() {
        state.hintLevel = Math.min(3, state.hintLevel + 1);
        if (state.phase === 1) {
          if (state.gate === 'xor') {
            toast('One line can never separate XOR. Look for the button to add a hidden layer.', '', '☞');
            if (!state.wallShown) { state.wallShown = true; hiddenBtn.classList.remove('hidden'); api.obj('wall'); }
          } else {
            toast(state.gate === 'or'
              ? 'OR: fire if either input is on. Tilt the line so the bottom-left dot sits alone.'
              : 'AND: fire only when both are on. Push the line into the top-right corner.', '', '☞');
          }
          return;
        }
        if (state.hintLevel === 1) {
          toast('Make h₁ fire for the three dots that have at least one input on.', '', '☞');
        } else if (state.hintLevel === 2) {
          state.lines[0] = { cx: -0.2, cy: -0.2, ang: -Math.PI / 4 };
          toast('h₁ is now OR. Now make h₂ fire for “not both inputs”.', '', '☞');
        } else {
          state.lines[1] = { cx: 0.2, cy: 0.2, ang: Math.PI / 4 };
          toast('h₂ is now NAND. Now drag the output line in hidden space.', '', '☞');
        }
        sync();
      }

      function enterPhase2() {
        state.phase = 2;
        state.hintLevel = 0;
        state.lines[0] = { cx: 0.2, cy: 0.2, ang: 0.6 };
        state.lines[1] = { cx: 0.2, cy: 0.2, ang: -0.6 };
        state.out = { cx: 0.5, cy: 0.5, ang: 0 };
        Object.values(gateBtns).forEach(b => { b.disabled = true; b.style.opacity = .35; });
        autoBtn.classList.add('hidden');
        resetBtn.classList.add('hidden');
        hiddenBtn.classList.add('hidden');
        hintBtn.classList.remove('hidden');
        panelB.querySelector('h4').textContent = 'Hidden layer';
        toast('Hidden layer online. Two neurons, then one output.', '', '⚡');
        sync();
      }

      /* ---------- drawing ---------- */
      const A = { x: 22, y: 62, w: 248, h: 248 };
      const B = { x: 306, y: 62, w: 230, h: 230 };

      function p1(v) { return PLOT.x + (v + RANGE) / (2 * RANGE) * PLOT.w; }
      function p1y(v) { return PLOT.y + (v + RANGE) / (2 * RANGE) * PLOT.h; }

      function drawAxes(r, showGrid) {
        ctx.save();
        if (showGrid) {
          ctx.strokeStyle = 'rgba(255,255,255,.045)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i <= 4; i++) {
            const x = r.x + r.w * i / 4, y = r.y + r.h * i / 4;
            ctx.moveTo(x, r.y); ctx.lineTo(x, r.y + r.h);
            ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,255,255,.12)';
        ctx.strokeRect(r.x, r.y, r.w, r.h);
        // zero axes
        ctx.strokeStyle = 'rgba(255,255,255,.09)';
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h);
        ctx.moveTo(r.x, r.y + r.h / 2); ctx.lineTo(r.x + r.w, r.y + r.h / 2);
        ctx.stroke();
        ctx.restore();
      }

      function shadeHalfPlane(r, L, color) {
        const nx = -Math.sin(L.ang), ny = Math.cos(L.ang);
        const d = nx * L.cx + ny * L.cy;
        const poly = [
          { x: r.x, y: r.y }, { x: r.x + r.w, y: r.y },
          { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }
        ].map(p => ({
          x: (p.x - r.x) / r.w * 2 * RANGE - RANGE,
          y: (p.y - r.y) / r.h * 2 * RANGE - RANGE
        }));
        // convert to pixel space for clipping (easier)
        const polyPx = poly.map(p => ({
          x: r.x + (p.x + RANGE) / (2 * RANGE) * r.w,
          y: r.y + (p.y + RANGE) / (2 * RANGE) * r.h
        }));
        const nPx = { x: nx, y: ny };
        const dPx = nx * (r.x + (L.cx + RANGE) / (2 * RANGE) * r.w) + ny * (r.y + (L.cy + RANGE) / (2 * RANGE) * r.h);
        const out = clipHalfPlane(polyPx, nPx.x, nPx.y, dPx);
        if (out.length < 3) return;
        ctx.save();
        ctx.fillStyle = hexA(color, .09);
        ctx.beginPath();
        out.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      function drawLine(L, plot, color, name, active) {
        const c = chord(L, plot);
        if (!c) return;
        const A0 = c[0], B0 = c[1];
        const ha = { x: A0.x + (B0.x - A0.x) * .14, y: A0.y + (B0.y - A0.y) * .14 };
        const hb = { x: A0.x + (B0.x - A0.x) * .86, y: A0.y + (B0.y - A0.y) * .86 };
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 2.6 : 2;
        ctx.setLineDash([]);
        ctx.shadowColor = color; ctx.shadowBlur = active ? 14 : 7;
        ctx.beginPath(); ctx.moveTo(A0.x, A0.y); ctx.lineTo(B0.x, B0.y); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = color;
        [ha, hb].forEach(h => {
          ctx.beginPath(); ctx.arc(h.x, h.y, active ? 6 : 5, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 1.5; ctx.stroke();
        });
        if (name) {
          const mx = ha.x, my = ha.y;
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.fillText(name, mx, my - 11);
        }
        ctx.restore();
      }

      function drawPoint(x, y, on, color) {
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU);
        ctx.fillStyle = hexA(color, .16); ctx.fill();
        if (!on) {
          /* misclassified dot: pulsing warning ring */
          const pulse = .55 + .45 * Math.sin(state.t * 4.2);
          ctx.beginPath(); ctx.arc(x, y, 12 + pulse * 2.5, 0, TAU);
          ctx.strokeStyle = hexA('#ff6b8a', .35 + pulse * .35);
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU);
        ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 2; ctx.stroke();
        if (on) {
          ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU);
          ctx.fillStyle = '#0b0a11'; ctx.fill();
        }
        ctx.restore();
      }

      function drawTruth(r) {
        const x0 = r.x;
        let y = r.y + 8;
        ctx.save();
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText('x₁ x₂', x0, y);
        ctx.textAlign = 'right';
        ctx.fillText('out', x0 + 96, y);
        ctx.fillText('want', x0 + 148, y);
        y += 6;
        ctx.strokeStyle = 'rgba(255,255,255,.1)';
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 150, y); ctx.stroke();
        y += 16;
        for (const p of pts()) {
          const pred = state.phase === 1
            ? fires(state.line, p.x, p.y)
            : fires(state.out, hiddenOf(state.lines[0], p.x, p.y), hiddenOf(state.lines[1], p.x, p.y));
          const ok = pred === p.ytrue;
          ctx.font = '11px "Space Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#a49db8';
          ctx.fillText(`${p.a}  ${p.b}`, x0, y);
          ctx.textAlign = 'right';
          ctx.fillStyle = pred ? '#ffb35c' : '#5fd3c4';
          ctx.fillText(pred ? '1' : '0', x0 + 96, y);
          ctx.fillStyle = ok ? '#b8e986' : '#ff6b8a';
          ctx.fillText((p.ytrue ? '1' : '0') + (ok ? ' ✓' : ' ✗'), x0 + 148, y);
          y += 19;
        }
        ctx.restore();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        // backdrop
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0e0c16');
        g.addColorStop(1, '#0a0910');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

        if (state.phase === 1) {
          drawAxes(PLOT, true);
          shadeHalfPlane(PLOT, state.line, '#ffb35c');
          for (const p of pts()) {
            const on = fires(state.line, p.x, p.y) === p.ytrue;
            drawPoint(p1(p.x), p1y(p.y), on, p.ytrue ? '#ffb35c' : '#5fd3c4');
          }
          drawLine(state.line, PLOT, '#f2e9d8', '', true);

          // corner labels
          ctx.save();
          ctx.font = '9px "Space Mono", monospace';
          ctx.fillStyle = '#4b4560';
          ctx.textAlign = 'right';
          ctx.fillText('x₁ →', PLOT.x + PLOT.w - 8, PLOT.y + 14);
          ctx.save();
          ctx.translate(PLOT.x - 12, PLOT.y + PLOT.h / 2);
          ctx.rotate(-Math.PI / 2);
          ctx.textAlign = 'center';
          ctx.fillText('x₂ →', 0, 0);
          ctx.restore();
          ctx.restore();

          // right column
          ctx.save();
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillStyle = '#6f6885';
          ctx.textAlign = 'left';
          ctx.fillText(GATES[state.gate].name + ' GATE', 372, 40);
          ctx.restore();
          drawTruth({ x: 372, y: 54 });
        } else {
          // two plots
          drawAxes(A, true);
          drawAxes(B, true);
          ctx.save();
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillStyle = '#6f6885';
          ctx.textAlign = 'left';
          ctx.fillText('INPUT SPACE', A.x, A.y - 12);
          ctx.fillText('HIDDEN SPACE', B.x, B.y - 12);
          ctx.restore();

          const hcol = ['#5fd3c4', '#9b8cff'];
          state.lines.forEach((L, i) => {
            shadeHalfPlane(A, L, hcol[i]);
          });
          for (const p of pts()) {
            const on = true;
            drawPoint(A.x + (p.x + RANGE) / (2 * RANGE) * A.w, A.y + (p.y + RANGE) / (2 * RANGE) * A.h, true, p.ytrue ? '#ffb35c' : '#5fd3c4');
          }
          state.lines.forEach((L, i) => drawLine(L, A, hcol[i], 'h' + (i + 1), state.drag?.L === L));

          // hidden points
          const seen = new Map();
          for (const p of pts()) {
            const h1 = hiddenOf(state.lines[0], p.x, p.y);
            const h2 = hiddenOf(state.lines[1], p.x, p.y);
            const k = h1 + ',' + h2;
            seen.set(k, (seen.get(k) || 0) + 1);
            const bx = B.x + (h1 - (-0.15)) / 1.3 * B.w;
            const by = B.y + (h2 - (-0.15)) / 1.3 * B.h;
            drawPoint(bx, by, true, p.ytrue ? '#ffb35c' : '#5fd3c4');
            if (seen.get(k) > 1) {
              ctx.save();
              ctx.strokeStyle = 'rgba(242,233,216,.35)';
              ctx.lineWidth = 1.5;
              ctx.beginPath(); ctx.arc(bx, by, 13, 0, TAU); ctx.stroke();
              ctx.restore();
            }
          }
          shadeHalfPlane(B, state.out, '#b8e986');
          drawLine(state.out, B, '#b8e986', 'out', state.drag?.L === state.out);

          // guide labels
          ctx.save();
          ctx.font = '9px "Space Mono", monospace';
          ctx.fillStyle = '#4b4560';
          ctx.textAlign = 'center';
          ctx.fillText('0', B.x, B.y + B.h + 12);
          ctx.fillText('1', B.x + B.w, B.y + B.h + 12);
          ctx.fillText('h₁ →', B.x + B.w / 2, B.y + B.h + 12);
          ctx.restore();
        }
        // score badge
        const s = score();
        ctx.save();
        const bump = state.bump || 0;
        ctx.translate(W - 18, 26);
        ctx.scale(1 + bump * 0.3, 1 + bump * 0.3);
        ctx.font = '700 12px "Space Mono", monospace';
        ctx.textAlign = 'right';
        if (s === 4) {
          ctx.shadowColor = 'rgba(184,233,134,.8)';
          ctx.shadowBlur = 10 + bump * 14;
        }
        ctx.fillStyle = s === 4 ? '#b8e986' : '#a49db8';
        ctx.fillText(s + '/4', 0, 0);
        ctx.restore();
      }

      /* ---------- interaction ---------- */
      const detach = dragOn(cv, W, H, {
        down(p) {
          if (state.phase === 1) {
            const h = hit(state.line, p, PLOT);
            if (h) { state.drag = { L: state.line, mode: h.mode, p0: p, c0: { ...state.line } }; Sound.sfx('tick'); }
          } else {
            for (const L of [...state.lines, state.out]) {
              const plot = L === state.out ? B : A;
              const h = hit(L, p, plot);
              if (h) { state.drag = { L, mode: h.mode, p0: p, c0: { ...L }, plot }; Sound.sfx('tick'); break; }
            }
          }
        },
        move(p) {
          if (!state.drag) return;
          const { L, mode, c0, plot } = state.drag;
          if (mode === 'rotate') {
            L.ang = Math.atan2(p.y - (plot.y + (c0.cy + RANGE) / (2 * RANGE) * plot.h),
              p.x - (plot.x + (c0.cx + RANGE) / (2 * RANGE) * plot.w));
          } else {
            const nx = -Math.sin(c0.ang), ny = Math.cos(c0.ang);
            const dx = (p.x - state.drag.p0.x) / plot.w * 2 * RANGE;
            const dy = (p.y - state.drag.p0.y) / plot.h * 2 * RANGE;
            const along = dx * nx + dy * ny;
            L.cx = c0.cx + nx * along;
            L.cy = c0.cy + ny * along;
          }
          state.anim = null;
          sync();
        },
        up() { state.drag = null; sync(); }
      });
      api.onCleanup(detach);

      // initial
      setGate('or');
      sync();
      const stop = rafLoop((t) => {
        if (api.step !== 'lab') return;
        state.t = t;
        if (state.bump > 0) state.bump = Math.max(0, state.bump - 1 / 60 * 2.4);
        if (state.anim) {
          state.anim.t += 1 / 60;
          const k = clamp(state.anim.t / state.anim.dur, 0, 1);
          const e = easeOut(k);
          const a = state.anim.from, b = state.anim.to;
          let da = b.ang - a.ang;
          while (da > Math.PI / 2) da -= Math.PI;
          while (da < -Math.PI / 2) da += Math.PI;
          state.line.cx = lerp(a.cx, b.cx, e);
          state.line.cy = lerp(a.cy, b.cy, e);
          state.line.ang = a.ang + da * e;
          sync();
          if (k >= 1) state.anim = null;
        }
        draw();
      });
      api.onCleanup(stop);
    },

    /* ---------- Concept Card: Interactive Neuron Explanation + Auto-Play Animations ---------- */
    concept(host, api) {
      let slide = 0;
      let currentCanvas = null;
      let playAnimationRef = null;
      let playXorRef = null;
      
      const slides = [
        {
          title: 'What is a Neuron?',
          html: `
            <div class="prose">
              <p>A neuron is the atomic unit of deep learning — a tiny <strong>decision machine</strong>.</p>
              <p>It takes inputs, weights them by importance, adds a bias (its "mood"), and squashes the result into a decision (0 or 1).</p>
            </div>
            ${neuronSVG()}
          `
        },
        {
          title: 'The Decision Boundary',
          html: `
            <div class="prose">
              <p>In 2D, the equation <code>w₁x₁ + w₂x₂ + b = 0</code> draws <strong>one straight line</strong>.</p>
              <p>The neuron fires on one side of the line, stays quiet on the other. "Learning" = moving this line.</p>
              <p class="callout"><span class="ic">🎯</span><span>Drag the line below — or press <b>▶ Watch Animation</b> to see it learn automatically.</span></p>
            </div>
            <div id="concept-canvas" style="height:240px;"></div>
          `,
          interactive: true,
          hasAnimation: true
        },
        {
          title: 'The XOR Wall',
          html: `
            <div class="prose">
              <p>OR and AND are <em>linearly separable</em> — one line works.</p>
              <p><strong>XOR is not.</strong> No single line can separate "exactly one input on" from the others.</p>
              <p>This is why early AI funding dried up (Minsky & Papert, 1969). The fix: <strong>stack neurons</strong>.</p>
            </div>
            <div class="formula">hidden = σ(W₁·x + b₁)  →  output = σ(W₂·hidden + b₂)
              <small>Two lines in input space → one line in hidden space. Depth bends geometry.</small>
            </div>
            <div id="xor-canvas" style="height:240px;"></div>
          `,
          hasXorAnimation: true
        }
      ];

      function renderSlide(i) {
        slide = clamp(i, 0, slides.length - 1);
        const s = slides[slide];
        host.innerHTML = `
          <div class="concept-card">
            <div class="concept-progress">
              ${slides.map((_, i) => `<span class="dot${i === slide ? ' active' : ''}"></span>`).join('')}
            </div>
            <h3>${s.title}</h3>
            <div class="concept-body">${s.html}</div>
            <div class="concept-nav">
              <button class="btn btn-ghost btn-sm" ${slide === 0 ? 'disabled' : ''} onclick="this.closest('.pane').querySelector('.concept-card').dispatchEvent(new CustomEvent('concept-prev'))">← Back</button>
              ${s.hasAnimation ? `<button class="btn btn-teal btn-sm" onclick="this.closest('.pane').querySelector('.concept-card').dispatchEvent(new CustomEvent('concept-animate'))">▶ Watch Animation</button>` : ''}
              ${s.hasXorAnimation ? `<button class="btn btn-violet btn-sm" onclick="this.closest('.pane').querySelector('.concept-card').dispatchEvent(new CustomEvent('concept-xor-animate'))">▶ Show XOR Animation</button>` : ''}
              <button class="btn btn-primary btn-sm" ${slide === slides.length - 1 ? 'disabled' : ''} onclick="this.closest('.pane').querySelector('.concept-card').dispatchEvent(new CustomEvent('concept-next'))">Next →</button>
            </div>
          </div>
        `;
        
        if (s.interactive) {
          const animFns = initConceptCanvas();
          playAnimationRef = animFns.play;
        }
        if (s.hasXorAnimation) {
          const xorFns = initXorCanvas();
          playXorRef = xorFns.play;
        }
        
        const card = host.querySelector('.concept-card');
        card.addEventListener('concept-prev', () => renderSlide(slide - 1));
        card.addEventListener('concept-next', () => renderSlide(slide + 1));
        if (s.hasAnimation) {
          card.addEventListener('concept-animate', () => { if (playAnimationRef) playAnimationRef(); });
        }
        if (s.hasXorAnimation) {
          card.addEventListener('concept-xor-animate', () => { if (playXorRef) playXorRef(); });
        }
      }

      function initConceptCanvas() {
        const cv = mk('canvas', { width: 560, height: 240 });
        host.querySelector('#concept-canvas').appendChild(cv);
        const ctx = prepCanvas(cv, 560, 240);
        
        const PLOT = { x: 40, y: 20, w: 200, h: 200 };
        const RANGE = 1.2;
        const ROWS = [{a:1,b:1},{a:1,b:0},{a:0,b:1},{a:0,b:0}];
        const P = 0.7;
        
        let line = { cx: 0.2, cy: 0.2, ang: 0.6 };
        let drag = null;
        let animating = false;
        let animPhase = 0; // 0: OR, 1: AND, 2: XOR fail, 3: hidden layer
        let animT = 0;
        
        function fires(L, x, y) {
          const nx = -Math.sin(L.ang), ny = Math.cos(L.ang);
          const d = nx * L.cx + ny * L.cy;
          return (nx * x + ny * y - d) > 0 ? 1 : 0;
        }
        
        function chord(L) {
          const cx = PLOT.x + (L.cx + RANGE) / (2 * RANGE) * PLOT.w;
          const cy = PLOT.y + (L.cy + RANGE) / (2 * RANGE) * PLOT.h;
          return clipLineRect(cx, cy, Math.cos(L.ang), Math.sin(L.ang), PLOT);
        }
        
        function clipLineRect(px, py, ux, uy, r) {
          const pts = [];
          const push = (x, y) => {
            if (x >= r.x - .5 && x <= r.x + r.w + .5 && y >= r.y - .5 && y <= r.y + r.h + .5) {
              if (!pts.some(p => Math.abs(p.x - x) < .5 && Math.abs(p.y - y) < .5)) pts.push({ x, y });
            }
          };
          if (Math.abs(ux) > 1e-6) {
            let t = (r.x - px) / ux; push(r.x, py + t * uy);
            t = (r.x + r.w - px) / ux; push(r.x + r.w, py + t * uy);
          }
          if (Math.abs(uy) > 1e-6) {
            let t = (r.y - py) / uy; push(px + t * ux, r.y);
            t = (r.y + r.h - py) / uy; push(px + t * ux, r.y + r.h);
          }
          if (pts.length < 2) return null;
          let best = null, bd = -1;
          for (let i = 0; i < pts.length; i++)
            for (let j = i + 1; j < pts.length; j++) {
              const d = dist(pts[i].x, pts[i].y, pts[j].x, pts[j].y);
              if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
            }
          return best;
        }
        
        function hit(L, p) {
          const c = chord(L);
          if (!c) return null;
          const A = c[0], B = c[1];
          const ha = { x: A.x + (B.x - A.x) * .14, y: A.y + (B.y - A.y) * .14 };
          const hb = { x: A.x + (B.x - A.x) * .86, y: A.y + (B.y - A.y) * .86 };
          if (dist(p.x, p.y, ha.x, ha.y) < 20) return { mode: 'rotate', A, B, ha, hb };
          if (dist(p.x, p.y, hb.x, hb.y) < 20) return { mode: 'rotate', A, B, ha, hb };
          const dx = B.x - A.x, dy = B.y - A.y, len2 = dx * dx + dy * dy || 1;
          const t = ((p.x - A.x) * dx + (p.y - A.y) * dy) / len2;
          const proj = { x: A.x + dx * t, y: A.y + dy * t };
          if (t > -.05 && t < 1.05 && dist(p.x, p.y, proj.x, proj.y) < 18) return { mode: 'move', A, B, ha, hb };
          return null;
        }
        
        // Animation sequences
        const orTarget = { cx: 0, cy: 0, ang: -Math.PI / 4 };
        const andTarget = { cx: 0.5, cy: 0.5, ang: Math.PI / 4 };
        const xorBest = { cx: 0, cy: 0, ang: 0 };
        
        function draw(caption = '') {
          ctx.clearRect(0, 0, 560, 240);
          ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
          
          // Axes
          ctx.strokeStyle = 'rgba(255,255,255,.08)';
          ctx.strokeRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
          ctx.beginPath();
          ctx.moveTo(PLOT.x + PLOT.w/2, PLOT.y); ctx.lineTo(PLOT.x + PLOT.w/2, PLOT.y + PLOT.h);
          ctx.moveTo(PLOT.x, PLOT.y + PLOT.h/2); ctx.lineTo(PLOT.x + PLOT.w, PLOT.y + PLOT.h/2);
          ctx.stroke();
          
          // Shade half-plane
          const nx = -Math.sin(line.ang), ny = Math.cos(line.ang);
          const d = nx * line.cx + ny * line.cy;
          const poly = clipHalfPlane([
            {x: PLOT.x, y: PLOT.y},
            {x: PLOT.x + PLOT.w, y: PLOT.y},
            {x: PLOT.x + PLOT.w, y: PLOT.y + PLOT.h},
            {x: PLOT.x, y: PLOT.y + PLOT.h}
          ], nx, ny, d);
          if (poly.length >= 3) {
            ctx.fillStyle = 'rgba(255,179,92,.12)';
            ctx.beginPath();
            poly.forEach((p,i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
            ctx.closePath(); ctx.fill();
          }
          
          // Points
          ROWS.forEach(r => {
            const x = PLOT.x + (r.a ? 1 : -1) * P * PLOT.w / RANGE + PLOT.w/2;
            const y = PLOT.y + PLOT.h/2 - (r.b ? 1 : -1) * P * PLOT.h / RANGE;
            const on = fires(line, (r.a ? 1 : -1) * P, (r.b ? 1 : -1) * P);
            ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU);
            ctx.fillStyle = on ? '#ffb35c' : '#5fd3c4'; ctx.fill();
            ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 2; ctx.stroke();
            if (on) { ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fillStyle = '#0b0a11'; ctx.fill(); }
          });
          
          // Line
          const c = chord(line);
          if (c) {
            const A = c[0], B = c[1];
            ctx.strokeStyle = '#f2e9d8'; ctx.lineWidth = 3;
            ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 12;
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
            ctx.shadowBlur = 0;
            const ha = { x: A.x + (B.x - A.x) * .14, y: A.y + (B.y - A.y) * .14 };
            const hb = { x: A.x + (B.x - A.x) * .86, y: A.y + (B.y - A.y) * .86 };
            [ha, hb].forEach(h => {
              ctx.fillStyle = '#ffb35c';
              ctx.beginPath(); ctx.arc(h.x, h.y, 7, 0, TAU); ctx.fill();
              ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 2; ctx.stroke();
            });
          }
          
          // Weight display
          const { w1, w2, b } = lineWeights(line);
          ctx.font = '14px "Space Mono", monospace';
          ctx.fillStyle = '#a49db8';
          ctx.fillText(`w₁ = ${fmt(w1,2)}  w₂ = ${fmt(w2,2)}  b = ${fmt(b,2)}`, 280, 60);
          
          // Caption
          if (caption) {
            ctx.font = '12px "Space Mono", monospace';
            ctx.fillStyle = '#b8e986';
            ctx.textAlign = 'center';
            ctx.fillText(caption, 280, 100);
          } else {
            ctx.font = '12px "Space Mono", monospace';
            ctx.fillStyle = '#6f6885';
            ctx.textAlign = 'center';
            ctx.fillText('Drag line or press ▶ Watch Animation', 280, 100);
          }
        }
        
        function lerpLine(from, to, t) {
          const e = easeOut(t);
          let da = to.ang - from.ang;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          line.cx = lerp(from.cx, to.cx, e);
          line.cy = lerp(from.cy, to.cy, e);
          line.ang = from.ang + da * e;
        }
        
        function playNeuronAnimation() {
          if (animating) return;
          animating = true;
          animPhase = 0;
          animT = 0;
          
          const phases = [
            { target: orTarget, caption: 'Learning OR gate...', duration: 1.5 },
            { target: andTarget, caption: 'Now AND gate...', duration: 1.5 },
            { target: xorBest, caption: 'Trying XOR... (impossible!)', duration: 2 },
            { target: null, caption: 'XOR needs a HIDDEN LAYER!', duration: 2 }
          ];
          
          line = { cx: 0.2, cy: 0.2, ang: 0.6 };
          
          function runPhase(phaseIdx) {
            if (phaseIdx >= phases.length) {
              animating = false;
              draw('Animation complete — try dragging yourself!');
              return;
            }
            const phase = phases[phaseIdx];
            const startLine = { ...line };
            animT = 0;
            
            function tick() {
              animT += 1/60;
              const progress = clamp(animT / phase.duration, 0, 1);
              if (phase.target) {
                lerpLine(startLine, phase.target, progress);
              }
              draw(phase.caption);
              if (progress < 1) {
                requestAnimationFrame(tick);
              } else {
                if (phaseIdx === 2) {
                  // Show XOR fail message
                  setTimeout(() => runPhase(phaseIdx + 1), 1500);
                } else {
                  runPhase(phaseIdx + 1);
                }
              }
            }
            tick();
          }
          runPhase(0);
        }
        
        function playXorAnimation() {
          // Triggered from slide 2
          initXorAnimation();
        }
        
        const detach = dragOn(cv, 560, 240, {
          down(p) { if (!animating) { const h = hit(line, p); if (h) { drag = { mode: h.mode, p0: p, c0: {...line} }; Sound.sfx('tick'); } } },
          move(p) {
            if (!drag || animating) return;
            if (drag.mode === 'rotate') {
              line.ang = Math.atan2(p.y - (PLOT.y + (drag.c0.cy + RANGE) / (2 * RANGE) * PLOT.h),
                p.x - (PLOT.x + (drag.c0.cx + RANGE) / (2 * RANGE) * PLOT.w));
            } else {
              const nx = -Math.sin(drag.c0.ang), ny = Math.cos(drag.c0.ang);
              const dx = (p.x - drag.p0.x) / PLOT.w * 2 * RANGE;
              const dy = (p.y - drag.p0.y) / PLOT.h * 2 * RANGE;
              const along = dx * nx + dy * ny;
              line.cx = drag.c0.cx + nx * along;
              line.cy = drag.c0.cy + ny * along;
            }
            draw();
          },
          up() { drag = null; }
        });
        api.onCleanup(detach);
        draw();
        return { play: playNeuronAnimation };
      }
      
      // XOR Animation Canvas
      function initXorCanvas() {
        const cv = mk('canvas', { width: 560, height: 240 });
        const container = host.querySelector('#xor-canvas');
        if (container) container.appendChild(cv);
        const ctx = prepCanvas(cv, 560, 240);
        
        // Two plots side by side
        const PLOT1 = { x: 40, y: 20, w: 200, h: 200 };
        const PLOT2 = { x: 320, y: 20, w: 200, h: 200 };
        const RANGE = 1.2;
        const ROWS = [{a:1,b:1},{a:1,b:0},{a:0,b:1},{a:0,b:0}];
        const P = 0.7;
        
        let animating = false;
        let animPhase = 0;
        let animT = 0;
        
        // Hidden layer lines (they carve input space)
        const h1 = { cx: -0.3, cy: -0.3, ang: -Math.PI/4 }; // OR-like
        const h2 = { cx: 0.3, cy: 0.3, ang: Math.PI/4 };    // NAND-like
        // Output line in hidden space
        const out = { cx: 0, cy: 0, ang: 0 };
        
        function fires(L, x, y) {
          const nx = -Math.sin(L.ang), ny = Math.cos(L.ang);
          const d = nx * L.cx + ny * L.cy;
          return (nx * x + ny * y - d) > 0 ? 1 : 0;
        }
        
        function chord(L, plot) {
          const cx = plot.x + (L.cx + RANGE) / (2 * RANGE) * plot.w;
          const cy = plot.y + (L.cy + RANGE) / (2 * RANGE) * plot.h;
          return clipLineRect(cx, cy, Math.cos(L.ang), Math.sin(L.ang), plot);
        }
        
        function clipLineRect(px, py, ux, uy, r) {
          const pts = [];
          const push = (x, y) => {
            if (x >= r.x - .5 && x <= r.x + r.w + .5 && y >= r.y - .5 && y <= r.y + r.h + .5) {
              if (!pts.some(p => Math.abs(p.x - x) < .5 && Math.abs(p.y - y) < .5)) pts.push({ x, y });
            }
          };
          if (Math.abs(ux) > 1e-6) {
            let t = (r.x - px) / ux; push(r.x, py + t * uy);
            t = (r.x + r.w - px) / ux; push(r.x + r.w, py + t * uy);
          }
          if (Math.abs(uy) > 1e-6) {
            let t = (r.y - py) / uy; push(px + t * ux, r.y);
            t = (r.y + r.h - py) / uy; push(px + t * ux, r.y + r.h);
          }
          if (pts.length < 2) return null;
          let best = null, bd = -1;
          for (let i = 0; i < pts.length; i++)
            for (let j = i + 1; j < pts.length; j++) {
              const d = dist(pts[i].x, pts[i].y, pts[j].x, pts[j].y);
              if (d > bd) { bd = d; best = [pts[i], pts[j]]; }
            }
          return best;
        }
        
        function drawPlot(plot, title, lines, points, isHiddenSpace = false) {
          // Axes
          ctx.strokeStyle = 'rgba(255,255,255,.08)';
          ctx.strokeRect(plot.x, plot.y, plot.w, plot.h);
          ctx.beginPath();
          ctx.moveTo(plot.x + plot.w/2, plot.y); ctx.lineTo(plot.x + plot.w/2, plot.y + plot.h);
          ctx.moveTo(plot.x, plot.y + plot.h/2); ctx.lineTo(plot.x + plot.w, plot.y + plot.h/2);
          ctx.stroke();
          
          // Lines
          lines.forEach((L, i) => {
            const c = chord(L, plot);
            if (!c) return;
            const A = c[0], B = c[1];
            const colors = isHiddenSpace ? ['#5fd3c4', '#9b8cff'] : ['#ffb35c', '#5fd3c4'];
            ctx.strokeStyle = colors[i % colors.length];
            ctx.lineWidth = 2;
            ctx.shadowColor = colors[i % colors.length]; ctx.shadowBlur = 8;
            ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
            ctx.shadowBlur = 0;
            // Label
            ctx.font = '10px "Space Mono", monospace';
            ctx.fillStyle = colors[i % colors.length];
            ctx.textAlign = 'center';
            ctx.fillText(isHiddenSpace ? 'h' + (i+1) : 'Gate ' + (i+1), (A.x+B.x)/2, (A.y+B.y)/2 - 10);
          });
          
          // Points
          points.forEach(p => {
            const px = plot.x + (p.x + RANGE) / (2 * RANGE) * plot.w;
            const py = plot.y + (p.y + RANGE) / (2 * RANGE) * plot.h;
            ctx.beginPath(); ctx.arc(px, py, 8, 0, TAU);
            ctx.fillStyle = p.cls ? '#ffb35c' : '#5fd3c4'; ctx.fill();
            ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 1.5; ctx.stroke();
          });
          
          // Title
          ctx.font = '11px "Space Mono", monospace';
          ctx.fillStyle = '#a49db8';
          ctx.textAlign = 'center';
          ctx.fillText(title, plot.x + plot.w/2, plot.y - 8);
        }
        
        function draw() {
          ctx.clearRect(0, 0, 560, 240);
          ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
          
          // Input space points
          const inPoints = ROWS.map(r => ({
            x: (r.a ? 1 : -1) * P,
            y: (r.b ? 1 : -1) * P,
            cls: r.a !== r.b ? 1 : 0 // XOR
          }));
          
          drawPlot(PLOT1, 'INPUT SPACE (XOR)', [h1, h2], inPoints);
          ctx.fillStyle = '#6f6885';
          ctx.font = '9px "Space Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('h₁ = "at least one on" (OR)', PLOT1.x + PLOT1.w/2, PLOT1.y + PLOT1.h + 20);
          ctx.fillText('h₂ = "not both on" (NAND)', PLOT1.x + PLOT1.w/2, PLOT1.y + PLOT1.h + 35);
          
          // Hidden space points
          const hidPoints = inPoints.map(p => ({
            x: fires(h1, p.x, p.y),
            y: fires(h2, p.x, p.y),
            cls: p.cls
          }));
          
          drawPlot(PLOT2, 'HIDDEN SPACE', [out], hidPoints, true);
          ctx.fillStyle = '#6f6885';
          ctx.font = '9px "Space Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Now linearly separable!', PLOT2.x + PLOT2.w/2, PLOT2.y + PLOT2.h + 20);
          ctx.fillText('Output neuron draws one line', PLOT2.x + PLOT2.w/2, PLOT2.y + PLOT2.h + 35);
          
          // Caption
          if (animating) {
            const captions = [
              'Hidden neurons carve input space...',
              'Points move to (h₁, h₂) coordinates...',
              'Output neuron separates in hidden space!',
              'Depth bends geometry — the secret sauce!'
            ];
            ctx.fillStyle = '#b8e986';
            ctx.font = '12px "Space Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(captions[Math.min(animPhase, 3)], 280, 230);
          }
        }
        
        function playXorAnimation() {
          if (animating) return;
          animating = true;
          animPhase = 0;
          
          // Animate hidden lines forming
          const h1Target = { cx: -0.3, cy: -0.3, ang: -Math.PI/4 };
          const h2Target = { cx: 0.3, cy: 0.3, ang: Math.PI/4 };
          const outTarget = { cx: 0, cy: 0, ang: 0 };
          
          let h1Start = { cx: 0, cy: 0, ang: 0 };
          let h2Start = { cx: 0, cy: 0, ang: 0 };
          let outStart = { cx: 0, cy: 0, ang: 0 };
          
          function lerpLine(line, target, t) {
            const e = easeOut(t);
            let da = target.ang - line.ang;
            while (da > Math.PI) da -= Math.PI * 2;
            while (da < -Math.PI) da += Math.PI * 2;
            line.cx = lerp(line.cx, target.cx, e);
            line.cy = lerp(line.cy, target.cy, e);
            line.ang = line.ang + da * e;
          }
          
          function runPhase(phase) {
            animT = 0;
            const duration = phase === 0 ? 2 : (phase === 1 ? 1.5 : 1.5);
            
            function tick() {
              animT += 1/60;
              const progress = clamp(animT / duration, 0, 1);
              
              if (phase === 0) {
                lerpLine(h1, h1Target, progress);
                lerpLine(h2, h2Target, progress);
              } else if (phase === 1) {
                // Points already computed, just show
              } else if (phase === 2) {
                lerpLine(out, outTarget, progress);
              }
              
              draw();
              if (progress < 1) {
                requestAnimationFrame(tick);
              } else {
                if (phase < 2) runPhase(phase + 1);
                else { animating = false; draw(); }
              }
            }
            tick();
          }
          runPhase(0);
        }
        
        draw();
        return { play: playXorAnimation };
      }
      
      function initXorAnimation() {
        const container = host.querySelector('#xor-canvas');
        if (container && !container.hasChildNodes()) {
          const xorAnim = initXorCanvas();
          if (xorAnim) xorAnim.play();
        }
      }
      
      renderSlide(0);
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">You just built the smallest possible neural network.</p>
        <div class="prose">
          <p>A neuron stores only numbers: two weights and a bias. Learning is nothing more than
          <strong>finding numbers that put the line in the right place</strong>. Everything else in deep
          learning — CNNs, transformers, GPT — is this idea, repeated and stacked.</p>
          <p>But you also hit the wall. In 1969 Minsky and Papert pointed out that a single neuron
          cannot compute <em>XOR</em>: no straight line separates “exactly one input is on” from the rest.
          Funding dried up. The field went quiet for a decade. The fix is embarrassingly small:</p>
        </div>
        <div class="callout tip"><span class="ic">⚡</span><span><b>Stack neurons.</b> Give the network a
        <em>hidden layer</em>. Two neurons carve space into new coordinates, and in those coordinates
        XOR becomes a straight line again. Depth is not decoration — it is what lets a network
        represent things a single line never could.</span></div>
        <div class="formula">hidden = σ( W₁ · x + b₁ )      <span class="g"># new coordinates</span>
output = σ( W₂ · hidden + b₂ ) <span class="g"># a line in that space</span>
          <small>Two layers of weights, one nonlinearity in between. That's a “deep” network — depth 2.</small>
        </div>
        <div class="prose">
          <p><strong>Field note.</strong> The thing you dragged is called the <em>decision boundary</em>.
          In higher dimensions it is a hyperplane, but the intuition never changes: the model partitions
          space, and learning moves the partitions.</p>
        </div>
        <div class="codeblock"><span class="c"># the same neuron, in PyTorch</span>
<span class="k">import</span> torch, torch.nn <span class="k">as</span> nn
<span class="k">import</span> torch.nn.functional <span class="k">as</span> F

<span class="c"># one neuron: 2 inputs -> 1 output</span>
neuron = nn.<span class="f">Linear</span>(<span class="n">2</span>, <span class="n">1</span>)
x = torch.<span class="f">tensor</span>([[<span class="n">1.</span>, <span class="n">0.</span>]])      <span class="c"># one input pair</span>
y = torch.<span class="f">sigmoid</span>(neuron(x))       <span class="c"># same as your line</span>

<span class="c"># the fix for XOR: a hidden layer</span>
net = nn.<span class="f">Sequential</span>(nn.<span class="f">Linear</span>(<span class="n">2</span>, <span class="n">2</span>), nn.<span class="f">Tanh</span>(), nn.<span class="f">Linear</span>(<span class="n">2</span>, <span class="n">1</span>))
</div>
        <div class="callout"><span class="ic">◎</span><span><b>Next station:</b> Loss Valley. You have a line —
        but how does the network <i>find</i> the right weights on its own? It rolls downhill.</span></div>
      `;
    }
  });
})();
