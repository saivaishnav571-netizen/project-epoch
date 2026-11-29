/* ============================================================
   Chapter 3 — The Blame Chain
   A 2-2-1 network you can poke, then backpropagate for real.
   ============================================================ */
'use strict';

/* ---------- Concept Card: Backpropagation Visualized ---------- */
function backpropConcept(host, api) {
  let slide = 0;
  const slides = [
    {
      title: 'The Blame Game',
      html: `
        <div class="prose">
          <p>When a network is wrong, <strong>who is to blame?</strong> Each weight contributed to the error.</p>
          <p>Backpropagation = the <strong>chain rule</strong> applied to the computation graph. It traces blame backward from output to input.</p>
        </div>
        <div class="formula">dL/dw = (dL/dŷ) × (dŷ/dz) × (dz/dh) × (dh/dw)
          <small>Each link in the chain passes the "blame" backward. Frameworks call this autograd.</small>
        </div>
      `
    },
    {
      title: 'Forward → Backward',
      html: `
        <div class="prose">
          <p><strong>Forward pass:</strong> Compute prediction and loss</p>
          <p><strong>Backward pass:</strong> Compute gradient of loss w.r.t. every weight</p>
          <p>The gradients tell you: "If you increase this weight, does loss go up or down?"</p>
        </div>
        <div id="backprop-concept-canvas" style="height:260px;"></div>
      `,
      interactive: true
    },
    {
      title: 'Why It Matters',
      html: `
        <div class="prose">
          <p>Without backprop, training deep networks was impossible. You'd need to guess millions of weights.</p>
          <p>Backprop gives you the <strong>exact direction</strong> to nudge each weight to reduce loss.</p>
          <p class="callout"><span class="ic">⚡</span><span>In the lab, you'll drag weights by hand, then watch backprop do it automatically.</span></p>
        </div>
      `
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
          <button class="btn btn-primary btn-sm" ${slide === slides.length - 1 ? 'disabled' : ''} onclick="this.closest('.pane').querySelector('.concept-card').dispatchEvent(new CustomEvent('concept-next'))">Next →</button>
        </div>
      </div>
    `;
    
    if (s.interactive) {
      initBackpropConceptCanvas();
    }
    
    host.querySelector('.concept-card').addEventListener('concept-prev', () => renderSlide(slide - 1));
    host.querySelector('.concept-card').addEventListener('concept-next', () => renderSlide(slide + 1));
  }

  function initBackpropConceptCanvas() {
    const cv = mk('canvas', { width: 560, height: 260 });
    host.querySelector('#backprop-concept-canvas').appendChild(cv);
    const ctx = prepCanvas(cv, 560, 260);
    
    // Simple network visualization
    const nodes = [
      { x: 80, y: 130, label: 'x₁', val: 1.0, color: '#ffb35c' },
      { x: 80, y: 230, label: 'x₂', val: 0.5, color: '#ffb35c' },
      { x: 280, y: 100, label: 'h₁', val: 0, color: '#5fd3c4' },
      { x: 280, y: 260, label: 'h₂', val: 0, color: '#5fd3c4' },
      { x: 480, y: 180, label: 'ŷ', val: 0, color: '#9b8cff' }
    ];
    
    const edges = [
      { from: 0, to: 2, w: 0.8, grad: 0 },
      { from: 1, to: 2, w: -0.4, grad: 0 },
      { from: 0, to: 3, w: 0.3, grad: 0 },
      { from: 1, to: 3, w: 0.9, grad: 0 },
      { from: 2, to: 4, w: 0.7, grad: 0 },
      { from: 3, to: 4, w: -0.5, grad: 0 }
    ];
    
    const targetY = 1;
    let phase = 0; // 0=forward, 1=backward
    let animT = 0;
    let showingGrads = false;
    
    function forward() {
      const n = {
        x: [nodes[0].val, nodes[1].val],
        W1: [[edges[0].w, edges[1].w], [edges[2].w, edges[3].w]],
        b1: [0.1, -0.2],
        W2: [edges[4].w, edges[5].w],
        b2: 0.05
      };
      const h0 = Math.tanh(n.W1[0][0] * n.x[0] + n.W1[0][1] * n.x[1] + n.b1[0]);
      const h1 = Math.tanh(n.W1[1][0] * n.x[0] + n.W1[1][1] * n.x[1] + n.b1[1]);
      const z = n.W2[0] * h0 + n.W2[1] * h1 + n.b2;
      const out = 1 / (1 + Math.exp(-z));
      const loss = 0.5 * (out - targetY) ** 2;
      
      nodes[2].val = h0;
      nodes[3].val = h1;
      nodes[4].val = out;
      nodes[4].loss = loss;
      
      return { h: [h0, h1], out, loss, n };
    }
    
    function backward(f) {
      const n = f.n;
      const dOut = (f.out - targetY);
      const dZ = dOut * f.out * (1 - f.out);
      const dW2 = [dZ * f.h[0], dZ * f.h[1]];
      const dH = [dZ * n.W2[0] * (1 - f.h[0] ** 2), dZ * n.W2[1] * (1 - f.h[1] ** 2)];
      
      edges[4].grad = dW2[0];
      edges[5].grad = dW2[1];
      edges[0].grad = dH[0] * n.x[0];
      edges[1].grad = dH[0] * n.x[1];
      edges[2].grad = dH[1] * n.x[0];
      edges[3].grad = dH[1] * n.x[1];
    }
    
    function draw() {
      ctx.clearRect(0, 0, 560, 260);
      ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 260);
      
      // Edges
      edges.forEach(e => {
        const a = nodes[e.from], b = nodes[e.to];
        const grad = showingGrads ? e.grad : 0;
        const color = showingGrads && grad !== 0 ? (grad > 0 ? '#ff6b8a' : '#b8e986') : '#3d3958';
        const width = showingGrads && grad !== 0 ? 3 : 1.5;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        
        // Weight label
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillStyle = showingGrads && grad !== 0 ? color : '#6f6885';
        ctx.textAlign = 'center';
        const label = showingGrads && grad !== 0 ? `∂L/∂w=${fmt(grad,3)}` : `w=${e.w.toFixed(2)}`;
        ctx.fillText(label, mx, my - 5);
      });
      
      // Nodes
      nodes.forEach(n => {
        ctx.fillStyle = n.color;
        ctx.shadowColor = n.color; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(n.x, n.y, 28, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 2; ctx.stroke();
        
        ctx.font = 'bold 12px "Space Mono", monospace';
        ctx.fillStyle = '#0b0a11';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y + 4);
        
        if (n.val !== undefined) {
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillStyle = n.color;
          ctx.fillText(fmt(n.val, 3), n.x, n.y + 40);
        }
      });
      
      // Phase indicator
      ctx.font = '11px "Space Mono", monospace';
      ctx.fillStyle = phase === 0 ? '#ffb35c' : '#b8e986';
      ctx.textAlign = 'left';
      ctx.fillText(phase === 0 ? 'FORWARD PASS' : 'BACKWARD PASS (blame flowing ←)', 20, 30);
      
      if (nodes[4].loss !== undefined) {
        ctx.textAlign = 'right';
        ctx.fillStyle = nodes[4].loss < 0.1 ? '#b8e986' : '#ff6b8a';
        ctx.fillText(`Loss: ${fmt(nodes[4].loss, 4)}`, 540, 30);
      }
      
      // Instruction
      ctx.font = '9px "Space Mono", monospace';
      ctx.fillStyle = '#6f6885';
      ctx.textAlign = 'center';
      if (!showingGrads) {
        ctx.fillText('Click to run forward pass →', 280, 240);
      } else {
        ctx.fillText('Green = decrease weight, Red = increase weight', 280, 240);
      }
    }
    
    let clicked = false;
    const detach = dragOn(cv, 560, 260, {
      down() {
        if (!clicked) {
          clicked = true;
          forward();
          draw();
        } else if (!showingGrads) {
          showingGrads = true;
          backward(forward());
          draw();
        }
      }
    });
    
    api.onCleanup(detach);
    draw();
  }
  
  renderSlide(0);
}

/* ---------- Original Lesson Code Below ---------- */
(function () {
  const W = 560, H = 400;

  const NODES = {
    i0: { x: 74, y: 132, label: 'x₁' },
    i1: { x: 74, y: 278, label: 'x₂' },
    h0: { x: 292, y: 100, label: 'h₁' },
    h1: { x: 292, y: 310, label: 'h₂' },
    o: { x: 482, y: 205, label: 'ŷ' }
  };

  const EDGES = [
    { id: 'w11', a: 'i0', b: 'h0', name: 'w₁₁', idx: [0, 0] },
    { id: 'w12', a: 'i1', b: 'h0', name: 'w₁₂', idx: [0, 1] },
    { id: 'w21', a: 'i0', b: 'h1', name: 'w₂₁', idx: [1, 0] },
    { id: 'w22', a: 'i1', b: 'h1', name: 'w₂₂', idx: [1, 1] },
    { id: 'v1', a: 'h0', b: 'o', name: 'v₁', out: 0 },
    { id: 'v2', a: 'h1', b: 'o', name: 'v₂', out: 1 }
  ];

  function fresh() {
    return {
      x: [1.0, 0.5],
      y: 1,
      W1: [[0.80, -0.40], [0.30, 0.90]],
      b1: [0.10, -0.20],
      W2: [0.70, -0.50],
      b2: 0.05
    };
  }

  function forward(n) {
    const h0 = Math.tanh(n.W1[0][0] * n.x[0] + n.W1[0][1] * n.x[1] + n.b1[0]);
    const h1 = Math.tanh(n.W1[1][0] * n.x[0] + n.W1[1][1] * n.x[1] + n.b1[1]);
    const z = n.W2[0] * h0 + n.W2[1] * h1 + n.b2;
    const out = 1 / (1 + Math.exp(-z));
    return { h: [h0, h1], z, out, loss: 0.5 * (out - n.y) ** 2 };
  }

  function backward(n, f) {
    const dOut = (f.out - n.y);
    const dZ = dOut * f.out * (1 - f.out);
    const dW2 = [dZ * f.h[0], dZ * f.h[1]];
    const db2 = dZ;
    const dH = [dZ * n.W2[0] * (1 - f.h[0] ** 2), dZ * n.W2[1] * (1 - f.h[1] ** 2)];
    const dW1 = [[dH[0] * n.x[0], dH[0] * n.x[1]], [dH[1] * n.x[0], dH[1] * n.x[1]]];
    const db1 = [dH[0], dH[1]];
    return { dW1, db1, dW2, db2, dZ, dH, dOut };
  }

  function edgeVal(n, e) {
    if (e.out != null) return n.W2[e.out];
    return n.W1[e.idx[0]][e.idx[1]];
  }
  function edgeGrad(g, e) {
    if (!g) return 0;
    if (e.out != null) return g.dW2[e.out];
    return g.dW1[e.idx[0]][e.idx[1]];
  }
  function setEdge(n, e, v) {
    if (e.out != null) n.W2[e.out] = v;
    else n.W1[e.idx[0]][e.idx[1]] = v;
  }

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'backprop',
    subtitle: 'Where the gradients come from',
    objectives: [
      { id: 'feel', label: 'Lower the loss by dragging a weight' },
      { id: 'blame', label: 'Run backpropagation' },
      { id: 'train', label: 'Train loss below 0.02' }
    ],

    concept: backpropConcept,

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">The loss told you <strong>that</strong> you were wrong. Backprop tells you <strong>who</strong> to blame.</p>
        <div class="prose">
          <p>A deep network is a chain: input → weights → hidden → weights → output → loss. When the loss
          is bad, every weight in that chain contributed a little. Backpropagation walks the chain
          <em>backwards</em> and asks each weight: “if I nudged you, how much would the loss move?”</p>
          <p>That question has a precise answer — the derivative. And derivatives chain:
          to know how the loss depends on an early weight, multiply the local slopes along the path.</p>
        </div>
        <div class="formula">dL/dw  =  <span class="m">dL/dŷ</span> · <span class="m">dŷ/dz</span> · <span class="m">dz/dw</span>
          <small>The chain rule. Each factor is a local slope that a single node can compute without knowing
          anything about the rest of the network.</small>
        </div>
        <div class="callout"><span class="ic">⛓</span><span><b>Why this is the big idea.</b> A network can have
        billions of weights. Backprop computes <i>all</i> their gradients in one backward pass — roughly the
        same cost as one forward pass. Without it, deep learning would be computationally hopeless.</span></div>
      `;

      guessWidget(host, {
        q: 'A hidden neuron sits in its “flat” zone: tanh output ≈ 0.99. How much blame reaches the weights behind it?',
        opts: [
          { label: 'A lot — it is a strong signal', ok: false, fb: 'Strong output, flat slope. The derivative of tanh at 0.99 is nearly zero, so almost nothing flows back.' },
          { label: 'Almost none — the slope is nearly zero', ok: true, fb: 'Right. That is the <b>vanishing gradient</b> problem, and it is why activation choice and normalisation matter so much.' },
          { label: 'Exactly the same as any other neuron', ok: false, fb: 'Blame is scaled by the local slope. A saturated neuron passes almost none of it backward.' }
        ]
      });
    },

    lab(host, api) {
      const { wrap, cv, ctx } = api.canvas(W, H, { tag: 'COMPUTE GRAPH', hint: 'drag a weight handle up/down · click an edge to inspect' });
      const n = fresh();
      const state = {
        grads: null,
        flow: null,
        drag: null,
        dragStartLoss: null,
        selected: null,
        lr: 0.5,
        updates: 0,
        flashEdge: null
      };

      /* toolbar */
      const bpBtn = mk('button', { class: 'btn btn-sm', text: 'Backpropagate ⤺' });
      const applyBtn = mk('button', { class: 'btn btn-sm btn-teal', text: 'Apply update' });
      const resetBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Reset' });
      const lrLabel = mk('b', { text: state.lr.toFixed(2) });
      const lrSlider = mk('input', { type: 'range', min: 1, max: 200, value: 50 });
      lrSlider.addEventListener('input', () => { state.lr = +lrSlider.value / 100; lrLabel.textContent = state.lr.toFixed(2); });
      const lrRow = mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'LEARNING RATE η' }), lrLabel), lrSlider);

      bpBtn.addEventListener('click', () => { Sound.sfx('whoosh'); runBackprop(); });
      applyBtn.addEventListener('click', () => { Sound.sfx('step'); applyUpdate(); });
      resetBtn.addEventListener('click', () => { Sound.sfx('click'); resetAll(); });

      const col = mk('div', {}, wrap, lrRow, mk('div', { class: 'rowflex mt1' }, bpBtn, applyBtn, resetBtn));

      /* side */
      const predV = mk('span', { class: 'v', text: '—' });
      const lossV = mk('span', { class: 'v', text: '—' });
      const tgtV = mk('span', { class: 'v', text: '1.00' });
      const selV = mk('span', { class: 'v', text: '—' });
      const noteEl = mk('p', { style: { fontSize: '.8rem', lineHeight: '1.55', color: 'var(--dim)' } });
      const panel = mk('div', { class: 'panel' },
        mk('h4', { text: 'Signal' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'prediction ŷ' }), predV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'target y' }), tgtV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'loss' }), lossV),
        mk('hr', { class: 'sep' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'selected edge' }), selV),
        noteEl
      );
      host.appendChild(mk('div', { class: 'lab' }, col, mk('div', { class: 'lab-side' }, panel)));

      function resetAll() {
        Object.assign(n, fresh());
        state.grads = null; state.flow = null; state.selected = null; state.updates = 0;
        sync();
      }

      function runBackprop() {
        const f = forward(n);
        state.grads = backward(n, f);
        state.flow = { t: 0 };
        api.obj('blame');
        sync();
      }

      function applyUpdate() {
        if (!state.grads) { toast('Run backpropagation first — the update needs gradients.', 'warn', '!'); Sound.sfx('err'); return; }
        const g = state.grads;
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 2; j++) n.W1[i][j] -= state.lr * g.dW1[i][j];
          n.b1[i] -= state.lr * g.db1[i];
          n.W2[i] -= state.lr * g.dW2[i];
        }
        n.b2 -= state.lr * g.db2;
        state.updates++;
        state.grads = null;
        state.flow = null;
        const f = forward(n);
        Sound.sfx('tick');
        if (f.loss < 0.02) {
          if (!api.isObj('train')) {
            api.obj('train');
            Sound.sfx('ok');
            toast('Loss under 0.02. Every weight was nudged by its own share of the blame.', 'ok', '★');
          }
        }
        sync();
      }

      function sync() {
        const f = forward(n);
        predV.textContent = fmt(f.out, 3);
        lossV.textContent = fmt(f.loss, 4);
        lossV.style.color = f.loss < 0.02 ? 'var(--lime)' : 'var(--cream)';
        if (state.selected) {
          const e = EDGES.find(x => x.id === state.selected);
          const gv = edgeGrad(state.grads, e);
          selV.textContent = state.grads ? `${e.name} = ${fmt(edgeVal(n, e), 2)} · grad ${fmt(gv, 3)}` : `${e.name} = ${fmt(edgeVal(n, e), 2)}`;
          selV.style.fontSize = '.68rem';
        } else selV.textContent = '—';

        if (state.grads) {
          let best = null;
          for (const e of EDGES) {
            const g = Math.abs(edgeGrad(state.grads, e));
            if (!best || g > best.g) best = { e, g };
          }
          noteEl.innerHTML = `Gradients computed. Biggest blame: <b>${best.e.name}</b> (${fmt(edgeGrad(state.grads, best.e), 3)}).
            Press <b>Apply update</b> — every weight moves a little, in proportion to its blame.`;
        } else if (state.updates > 0) {
          noteEl.innerHTML = `Update ${state.updates} applied. Gradients are stale now — run backprop again to get fresh ones. This loop is training.`;
        } else {
          noteEl.innerHTML = `Drag a weight handle to feel how the loss responds. When you are ready, press <b>Backpropagate</b> to compute every gradient at once.`;
        }
        draw();
      }

      /* interaction */
      function edgeHandle(e) {
        const A = NODES[e.a], B = NODES[e.b];
        return { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      }
      function edgeHit(p) {
        let best = null, bd = 20;
        for (const e of EDGES) {
          const h = edgeHandle(e);
          const d = dist(p.x, p.y, h.x, h.y);
          if (d < bd) { bd = d; best = e; }
        }
        return best;
      }

      let moved = 0;
      const detach = dragOn(cv, W, H, {
        down(p) {
          const e = edgeHit(p);
          if (!e) return;
          state.drag = { e, y0: p.y, v0: edgeVal(n, e) };
          state.dragStartLoss = forward(n).loss;
          state.selected = e.id;
          moved = 0;
          Sound.sfx('tick');
          sync();
        },
        move(p) {
          if (!state.drag) return;
          const dy = state.drag.y0 - p.y;
          moved = Math.max(moved, Math.abs(dy));
          setEdge(n, state.drag.e, state.drag.v0 + dy * 0.012);
          state.grads = null;
          state.flow = null;
          const f = forward(n);
          if (f.loss < state.dragStartLoss * 0.85 && !api.isObj('feel')) {
            api.obj('feel');
            toast('You found a direction that lowers the loss. That direction is −gradient.', 'ok', '◆');
          }
          sync();
        },
        up() {
          if (state.drag && moved < 4) { /* a click, not a drag */ }
          state.drag = null;
        }
      });
      api.onCleanup(detach);

      /* drawing */
      function draw() {
        const f = forward(n);
        ctx.clearRect(0, 0, W, H);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0e0c16'); bg.addColorStop(1, '#09080e');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // layer captions
        ctx.save();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#4b4560';
        ctx.textAlign = 'center';
        ctx.fillText('INPUT', NODES.i0.x, 48);
        ctx.fillText('HIDDEN (tanh)', NODES.h0.x, 48);
        ctx.fillText('OUTPUT (sigmoid)', NODES.o.x, 48);
        ctx.restore();

        // edges
        for (const e of EDGES) {
          const A = NODES[e.a], B = NODES[e.b];
          const wv = edgeVal(n, e);
          const gv = edgeGrad(state.grads, e);
          const mag = Math.min(1, Math.abs(wv));
          const pos = wv >= 0;
          let col = pos ? '#ffb35c' : '#5fd3c4';
          let width = 1.2 + mag * 3.2;

          ctx.save();
          if (state.grads) {
            const ga = Math.min(1, Math.abs(gv) * 6);
            col = gv >= 0 ? '#ff6b8a' : '#6fa8ff';
            width = 1.2 + ga * 4;
            ctx.shadowColor = col; ctx.shadowBlur = 10 * ga;
          }
          ctx.strokeStyle = col;
          ctx.globalAlpha = state.grads ? .95 : .75;
          ctx.lineWidth = width;
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
          ctx.restore();

          // weight number
          const h = edgeHandle(e);
          ctx.save();
          ctx.font = '9px "Space Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(10,9,16,.85)';
          const txt = e.name + ' ' + fmt(wv, 2);
          const tw = ctx.measureText(txt).width + 8;
          roundRect(ctx, h.x - tw / 2, h.y - 18, tw, 14, 3); ctx.fill();
          ctx.fillStyle = pos ? '#ffb35c' : '#5fd3c4';
          ctx.fillText(txt, h.x, h.y - 8);
          if (state.grads) {
            const gt = '∂ ' + fmt(gv, 3);
            const gw = ctx.measureText(gt).width + 8;
            ctx.fillStyle = 'rgba(10,9,16,.9)';
            roundRect(ctx, h.x - gw / 2, h.y + 5, gw, 14, 3); ctx.fill();
            ctx.fillStyle = gv >= 0 ? '#ff6b8a' : '#6fa8ff';
            ctx.fillText(gt, h.x, h.y + 15);
          }
          ctx.restore();

          // handle
          ctx.save();
          const isSel = state.selected === e.id;
          ctx.beginPath(); ctx.arc(h.x, h.y + 4, isSel ? 5.5 : 4, 0, TAU);
          ctx.fillStyle = isSel ? '#f2e9d8' : 'rgba(242,233,216,.35)';
          ctx.fill();
          ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.restore();
        }

        // blame flow animation
        if (state.flow) {
          state.flow.t += 0.016;
          const t = state.flow.t;
          for (const e of EDGES) {
            const A = NODES[e.a], B = NODES[e.b];
            for (let k = 0; k < 3; k++) {
              const local = (t * 1.1 - k * 0.18 - (e.out != null ? 0 : 0.25)) % 1;
              if (local < 0 || local > 1) continue;
              const px = lerp(B.x, A.x, local);
              const py = lerp(B.y, A.y, local);
              ctx.save();
              ctx.shadowColor = '#9b8cff'; ctx.shadowBlur = 12;
              ctx.fillStyle = '#c9bfff';
              ctx.beginPath(); ctx.arc(px, py, 3, 0, TAU); ctx.fill();
              ctx.restore();
            }
          }
          if (t > 2.2) state.flow = null;
        }

        // nodes
        for (const [k, nd] of Object.entries(NODES)) {
          const val = k === 'i0' ? n.x[0] : k === 'i1' ? n.x[1] : k === 'h0' ? f.h[0] : k === 'h1' ? f.h[1] : f.out;
          const isOut = k === 'o';
          const col = isOut ? (f.loss < 0.02 ? '#b8e986' : '#ff6b8a') : k.startsWith('i') ? '#ffb35c' : '#9b8cff';
          ctx.save();
          ctx.shadowColor = col; ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.arc(nd.x, nd.y, 25, 0, TAU);
          ctx.fillStyle = '#141120'; ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.textAlign = 'center';
          ctx.font = '700 13px "Space Mono", monospace';
          ctx.fillStyle = col;
          ctx.fillText(fmt(val, 2), nd.x, nd.y + 1);
          ctx.font = '9px "Space Mono", monospace';
          ctx.fillStyle = '#6f6885';
          ctx.fillText(nd.label, nd.x, nd.y - 34);
          ctx.restore();
        }

        // loss readout — top right, clear of the overlay tag
        ctx.save();
        ctx.font = '10px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'right';
        ctx.fillText('loss = ½(ŷ − y)²', W - 20, 20);
        ctx.font = '700 14px "Space Mono", monospace';
        ctx.fillStyle = f.loss < 0.02 ? '#b8e986' : '#f2e9d8';
        ctx.fillText(fmt(f.loss, 4), W - 20, 38);
        ctx.restore();
      }

      const stop = rafLoop(() => {
        if (api.step !== 'lab') return;
        draw();
      });
      api.onCleanup(stop);

      sync();
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">You just did what <code>loss.backward()</code> does — by hand.</p>
        <div class="prose">
          <p>Three ideas made this work, and they are the whole of “autograd”:</p>
          <ul>
            <li><strong>Every operation knows its local derivative.</strong> Addition, multiply, tanh, sigmoid —
            each is a tiny rule.</li>
            <li><strong>Chain them backwards.</strong> Multiply local derivatives along the path from the loss
            to the weight.</li>
            <li><strong>Cache the forward pass.</strong> Backprop reuses the activations you already computed,
            which is why the backward pass costs about the same as the forward one.</li>
          </ul>
        </div>
        <div class="callout warn"><span class="ic">⚠</span><span><b>Vanishing gradients.</b> If many layers
        multiply slopes smaller than 1, blame shrinks to nothing by the time it reaches layer 1. Deep networks
        stalled on this for years. The fixes — <b>ReLU</b>, <b>residual connections</b>, <b>batch norm</b>,
        careful initialisation — are all ways of keeping the signal alive on the way back.</span></div>
        <div class="codeblock"><span class="c"># PyTorch does the chain rule for you</span>
loss = criterion(model(x), y)
loss.<span class="f">backward</span>()          <span class="c"># every .grad is now filled in</span>

<span class="c"># what it did, conceptually:</span>
<span class="c">#   dL/dW1 = dL/dh · dh/dz1 · dz1/dW1</span>
<span class="c">#   ...multiplied backwards through every layer</span>

optimizer.<span class="f">step</span>()            <span class="c"># W -= lr * W.grad</span>
optimizer.<span class="f">zero_grad</span>()         <span class="c"># forget the old blame</span></div>
        <div class="prose"><p><strong>Field note.</strong> “Autograd” is just a tape recorder. It records every
        operation during the forward pass, then replays them in reverse, applying each local derivative.
        That is why you can write arbitrary Python and still get gradients.</p></div>
        <div class="callout tip"><span class="ic">☕</span><span><b>Next:</b> The Data Kitchen. Your network can now
        learn — but it can also learn the <i>wrong thing</i>. Time to meet overfitting.</span></div>
      `;
    }
  });
})();
