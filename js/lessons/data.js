/* ============================================================
   Chapter 4 — The Data Kitchen
   Train a real network, then watch it memorise instead of learn.
   ============================================================ */
'use strict';

/* ---------- Concept Card: Train/Val Split & Overfitting ---------- */
function dataConcept(host, api) {
  let slide = 0;
  const slides = [
    {
      title: 'The Honest Mirror',
      html: `
        <div class="prose">
          <p><strong>Training accuracy ≠ Real performance.</strong> A model can memorize answers without learning patterns.</p>
          <p>The fix: <strong>split your data</strong>. Training set = study material. Validation set = exam you've never seen.</p>
        </div>
        <div class="formula">Train Loss ↓  +  Val Loss ↑  =  <span class="rose">OVERFITTING</span>
          <small>The model is memorizing noise, not learning the pattern.</small>
        </div>
      `
    },
    {
      title: 'Underfit vs Overfit',
      html: `
        <div class="prose">
          <p><strong>Underfitting:</strong> Model too simple → both train & val loss stay high</p>
          <p><strong>Overfitting:</strong> Model too flexible → train loss ↓, val loss ↑</p>
          <p><strong>Sweet spot:</strong> Both losses low and close together</p>
        </div>
        <div id="data-concept-canvas" style="height:240px;"></div>
      `,
      interactive: true
    },
    {
      title: 'Regularization Toolkit',
      html: `
        <div class="prose">
          <p>Ways to prevent overfitting:</p>
          <ul>
            <li><strong>Weight Decay (L2):</strong> Penalize large weights → smoother decision boundaries</li>
            <li><strong>Dropout:</strong> Randomly disable neurons during training → ensemble effect</li>
            <li><strong>Early Stopping:</strong> Stop when val loss starts rising</li>
            <li><strong>More Data:</strong> The best regularizer (when available)</li>
          </ul>
          <p class="callout"><span class="ic">🍳</span><span>In the lab: train a model, then crank up capacity until it overfits. Add regularization to fix it.</span></p>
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
      initDataConceptCanvas();
    }
    
    host.querySelector('.concept-card').addEventListener('concept-prev', () => renderSlide(slide - 1));
    host.querySelector('.concept-card').addEventListener('concept-next', () => renderSlide(slide + 1));
  }

  function initDataConceptCanvas() {
    const cv = mk('canvas', { width: 560, height: 240 });
    host.querySelector('#data-concept-canvas').appendChild(cv);
    const ctx = prepCanvas(cv, 560, 240);
    
    // Interactive underfit/overfit visualizer
    let capacity = 4; // 2, 4, 8, 16, 32
    let epochs = 0;
    let animating = false;
    
    // Simple synthetic data: two moons
    const trainPts = [];
    const valPts = [];
    for (let i = 0; i < 100; i++) {
      const angle = Math.random() * Math.PI;
      const r = 1 + Math.random() * 0.3;
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * 0.3;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * 0.3;
      trainPts.push({ x, y, cls: 0 });
    }
    for (let i = 0; i < 100; i++) {
      const angle = Math.PI + Math.random() * Math.PI;
      const r = 1 + Math.random() * 0.3;
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * 0.3;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * 0.3;
      trainPts.push({ x, y, cls: 1 });
    }
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI;
      const r = 1 + Math.random() * 0.3;
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * 0.3;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * 0.3;
      valPts.push({ x, y, cls: 0 });
    }
    for (let i = 0; i < 40; i++) {
      const angle = Math.PI + Math.random() * Math.PI;
      const r = 1 + Math.random() * 0.3;
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * 0.3;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * 0.3;
      valPts.push({ x, y, cls: 1 });
    }
    
    const PLOT = { x: 40, y: 20, w: 200, h: 200 };
    const CHART = { x: 280, y: 20, w: 240, h: 200 };
    
    function draw() {
      ctx.clearRect(0, 0, 560, 240);
      ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
      
      // Decision boundary visualization (simplified based on capacity)
      ctx.save();
      ctx.translate(PLOT.x, PLOT.y);
      
      // Grid background
      ctx.strokeStyle = 'rgba(255,255,255,.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const gx = i * PLOT.w / 10;
        const gy = i * PLOT.h / 10;
        ctx.moveTo(gx, 0); ctx.lineTo(gx, PLOT.h);
        ctx.moveTo(0, gy); ctx.lineTo(PLOT.w, gy);
      }
      ctx.stroke();
      
      // Boundary - shows underfit (straight) vs overfit (wiggly)
      const wiggle = capacity > 8 ? Math.sin(Date.now() / 300) * 0.3 : 0;
      ctx.strokeStyle = capacity > 16 ? '#ff6b8a' : '#b8e986';
      ctx.lineWidth = 2;
      ctx.setLineDash(capacity > 16 ? [5, 5] : []);
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const x = (i / 20) * PLOT.w;
        const y = PLOT.h / 2 + Math.sin(x / 15 + Date.now() / 1000) * 15 * (capacity / 32) + wiggle * 20 * Math.sin(x / 10);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Training points
      trainPts.forEach(p => {
        const px = (p.x + 1.5) / 3 * PLOT.w;
        const py = (p.y + 1.5) / 3 * PLOT.h;
        ctx.fillStyle = p.cls ? '#ffb35c' : '#5fd3c4';
        ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fill();
      });
      
      ctx.restore();
      
      // Chart - train vs val loss
      ctx.save();
      ctx.translate(CHART.x, CHART.y);
      
      // Axes
      ctx.strokeStyle = 'rgba(255,255,255,.1)';
      ctx.strokeRect(0, 0, CHART.w, CHART.h);
      
      // Simulated loss curves
      const trainLoss = Math.max(0.05, 2.5 * Math.exp(-epochs * 0.05) + (capacity > 16 ? Math.sin(epochs * 0.1) * 0.1 : 0));
      const valLoss = Math.max(0.08, 2.5 * Math.exp(-epochs * 0.03) + (capacity > 16 ? (epochs > 30 ? (epochs - 30) * 0.02 : 0) : 0));
      
      // Draw curves (simplified)
      ctx.strokeStyle = '#5fd3c4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, CHART.h * (1 - Math.min(1, trainLoss / 2.5)));
      ctx.lineTo(CHART.w, CHART.h * (1 - Math.min(1, trainLoss / 2.5)));
      ctx.stroke();
      
      ctx.strokeStyle = '#ffb35c';
      ctx.beginPath();
      ctx.moveTo(0, CHART.h * (1 - Math.min(1, valLoss / 2.5)));
      ctx.lineTo(CHART.w, CHART.h * (1 - Math.min(1, valLoss / 2.5)));
      ctx.stroke();
      
      // Legend
      ctx.font = '9px "Space Mono", monospace';
      ctx.fillStyle = '#5fd3c4'; ctx.fillText('Train', 10, 15);
      ctx.fillStyle = '#ffb35c'; ctx.fillText('Val', 10, 28);
      
      // Status
      ctx.fillStyle = '#a49db8';
      ctx.fillText(`Capacity: ${capacity}`, 10, CHART.h - 30);
      ctx.fillText(`Epoch: ${epochs}`, 10, CHART.h - 15);
      
      if (capacity <= 4 && epochs > 20) {
        ctx.fillStyle = '#ff6b8a'; ctx.fillText('UNDERFIT', CHART.w - 10, CHART.h - 15);
      } else if (capacity > 16 && epochs > 40) {
        ctx.fillStyle = '#ff6b8a'; ctx.fillText('OVERFIT', CHART.w - 10, CHART.h - 15);
      } else if (epochs > 20) {
        ctx.fillStyle = '#b8e986'; ctx.fillText('GOOD FIT', CHART.w - 10, CHART.h - 15);
      }
      
      ctx.restore();
    }
    
    let dragCap = false;
    const detach = dragOn(cv, 560, 240, {
      down(p) {
        if (p.x > 50 && p.x < 250 && p.y > 20 && p.y < 220) {
          dragCap = true;
        }
      },
      move(p) {
        if (dragCap) {
          capacity = clamp(Math.round((p.x - 50) / 200 * 30) + 2, 2, 32);
          epochs = 0;
          draw();
        }
      },
      up() { dragCap = false; }
    });
    
    // Auto train button
    const trainBtn = mk('button', { class: 'btn btn-sm btn-teal', text: '▶ Train', style: { display: 'block', margin: '8px auto 0' } });
    trainBtn.addEventListener('click', () => {
      animating = !animating;
      trainBtn.textContent = animating ? '❚❚ Pause' : '▶ Train';
      if (animating) runTrain();
    });
    host.querySelector('.concept-body').appendChild(trainBtn);
    
    function runTrain() {
      if (!animating) return;
      epochs++;
      draw();
      if (epochs < 100) setTimeout(runTrain, 100);
      else { animating = false; trainBtn.textContent = '▶ Train'; }
    }
    
    api.onCleanup(detach);
    draw();
  }
  
  renderSlide(0);
}

/* ---------- Original Lesson Code Below ---------- */
(function () {
  const W = 560, H = 356;
  const PLOT = { x: 22, y: 54, w: 268, h: 268 };
  const CHART = { x: 322, y: 70, w: 212, h: 128 };

  const COL0 = [64, 120, 122];   // class 0 field
  const COL1 = [150, 96, 52];    // class 1 field

  function makeData() {
    const pts = Data.moons(300, 0.19);
    // a little label noise, like real life
    for (const p of pts) if (Math.random() < 0.08) p.y = 1 - p.y;
    return Data.split(pts, 0.7);
  }

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'data',
    subtitle: 'Memorising is not learning',
    objectives: [
      { id: 'fit', label: 'Fit the training set (≥ 95%)' },
      { id: 'general', label: 'Generalise: val ≥ 85%, gap ≤ 12%' },
      { id: 'overfit', label: 'Overfit it on purpose' }
    ],

    concept: dataConcept,

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">A model that scores 100% on its training data has learned… possibly nothing.</p>
        <div class="prose">
          <p>Split your data in two. The <strong>training set</strong> is what the model studies.
          The <strong>validation set</strong> is the exam it has never seen. Training loss going down while
          validation loss goes up is the classic signature of <em>memorisation</em>: the model has stopped
          learning the pattern and started learning the noise.</p>
          <p>Two ways to be wrong, and they pull in opposite directions:</p>
          <ul>
            <li><strong>Underfitting</strong> — the model is too simple. Both losses stay high.</li>
            <li><strong>Overfitting</strong> — the model is too flexible. Train loss is tiny, validation loss is not.</li>
          </ul>
        </div>
        <div class="callout"><span class="ic">🍳</span><span><b>In the kitchen:</b> capacity is the size of the
        pan. A bigger pan holds more — including more of the mess. <b>Regularisation</b> (weight decay, dropout,
        early stopping) is how you stop it from hoarding.</span></div>
      `;

      guessWidget(host, {
        q: 'Your model gets 99% on training data and 62% on validation data. What is happening?',
        opts: [
          { label: 'It has overfit — memorised the training set', ok: true, fb: 'Yes. The gap between the two numbers <i>is</i> the diagnosis. More data, less capacity, or stronger regularisation.' },
          { label: 'It has underfit — not enough training', ok: false, fb: 'Underfitting shows up as low accuracy on <i>both</i>. A huge train–val gap points the other way.' },
          { label: 'The validation set is broken', ok: false, fb: 'Possible, but check the gap first. A 37-point gap is the classic overfitting signature.' }
        ]
      });
    },

    lab(host, api) {
      const { wrap, cv, ctx } = api.canvas(W, H, { tag: 'TRAINING FLOOR', hint: '○ = validation point · ● = training point' });

      let split = makeData();
      let model = new MLP([2, 8, 1], 'tanh', Math.floor(Math.random() * 1e6));
      const st = {
        width: 8, lr: 0.12, l2: 0.0,
        training: false, epochs: 0,
        hist: { tr: [], va: [] },
        acc: { tr: 0, va: 0 },
        boundary: null, boundaryAge: 0
      };

      /* controls */
      const capSeg = mk('div', { class: 'seg' });
      const capBtns = {};
      [['small', 4], ['medium', 8], ['large', 24]].forEach(([name, w]) => {
        const b = mk('button', { text: name.toUpperCase() });
        b.addEventListener('click', () => setWidth(w, name));
        capBtns[name] = b; capSeg.appendChild(b);
      });

      const trainBtn = mk('button', { class: 'btn btn-sm btn-teal', text: '▶ Train' });
      const stepBtn = mk('button', { class: 'btn btn-sm', text: '+50 epochs' });
      const resetBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Reset weights' });
      const newBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'New data' });

      trainBtn.addEventListener('click', () => {
        st.training = !st.training;
        trainBtn.textContent = st.training ? '❚❚ Pause' : '▶ Train';
        Sound.sfx('click');
      });
      stepBtn.addEventListener('click', () => { Sound.sfx('click'); runEpochs(50); });
      resetBtn.addEventListener('click', () => { Sound.sfx('click'); resetModel(); });
      newBtn.addEventListener('click', () => { Sound.sfx('open'); split = makeData(); resetModel(); });

      const l2Label = mk('b', { text: '0.000' });
      const l2Slider = mk('input', { type: 'range', min: 0, max: 100, value: 0 });
      l2Slider.addEventListener('input', () => { st.l2 = +l2Slider.value / 100 * 0.03; l2Label.textContent = st.l2.toFixed(3); });
      const lrLabel = mk('b', { text: '0.12' });
      const lrSlider = mk('input', { type: 'range', min: 1, max: 100, value: 12 });
      lrSlider.addEventListener('input', () => { st.lr = +lrSlider.value / 100; lrLabel.textContent = st.lr.toFixed(2); });

      const sliders = mk('div', {},
        mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'WEIGHT DECAY (L2)' }), l2Label), l2Slider),
        mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'LEARNING RATE' }), lrLabel), lrSlider)
      );
      const col = mk('div', {}, wrap,
        mk('div', { class: 'rowflex mt1' }, capSeg),
        sliders,
        mk('div', { class: 'rowflex' }, trainBtn, stepBtn, resetBtn, newBtn)
      );

      /* side */
      const trV = mk('span', { class: 'v', text: '—' });
      const vaV = mk('span', { class: 'v', text: '—' });
      const gapV = mk('span', { class: 'v', text: '—' });
      const epV = mk('span', { class: 'v', text: '0' });
      const noteEl = mk('p', { style: { fontSize: '.8rem', lineHeight: '1.55', color: 'var(--dim)' } });
      const panel = mk('div', { class: 'panel' },
        mk('h4', { text: 'Scorecard' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'train accuracy' }), trV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'val accuracy' }), vaV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'generalisation gap' }), gapV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'epochs' }), epV),
        mk('hr', { class: 'sep' }),
        noteEl
      );
      host.appendChild(mk('div', { class: 'lab' }, col, mk('div', { class: 'lab-side' }, panel)));

      function setWidth(w, name) {
        st.width = w;
        Object.entries(capBtns).forEach(([k, b]) => b.classList.toggle('on', k === name));
        resetModel();
        Sound.sfx('click');
      }

      function resetModel() {
        model = new MLP([2, st.width, 1], 'tanh', Math.floor(Math.random() * 1e6));
        st.epochs = 0;
        st.hist = { tr: [], va: [] };
        st.training = false;
        trainBtn.textContent = '▶ Train';
        st.acc = { tr: 0, va: 0 };
        st.boundary = null;
        sync();
      }

      function runEpochs(k) {
        for (let i = 0; i < k; i++) {
          const tl = model.epoch(split.train, st.lr, st.l2);
          if (i % 2 === 0) {
            st.hist.tr.push(tl);
            st.hist.va.push(model.lossOn(split.val));
            if (st.hist.tr.length > 220) { st.hist.tr.shift(); st.hist.va.shift(); }
          }
          st.epochs++;
        }
        st.acc.tr = model.accuracy(split.train);
        st.acc.va = model.accuracy(split.val);
        checkObjectives();
        st.boundaryAge = 99;
        sync();
      }

      function checkObjectives() {
        const tr = st.acc.tr, va = st.acc.va;
        if (tr >= 0.95) api.obj('fit');
        if (va >= 0.85 && (tr - va) <= 0.12) api.obj('general');
        if (tr >= 0.985 && va < 0.80) api.obj('overfit');
      }

      function sync() {
        const tr = st.acc.tr, va = st.acc.va;
        trV.textContent = (tr * 100).toFixed(1) + '%';
        vaV.textContent = (va * 100).toFixed(1) + '%';
        vaV.style.color = va >= 0.85 ? 'var(--lime)' : va > 0.7 ? 'var(--amber)' : 'var(--rose)';
        const gap = tr - va;
        gapV.textContent = st.epochs ? (gap * 100).toFixed(1) + ' pts' : '—';
        gapV.style.color = gap > 0.14 ? 'var(--rose)' : 'var(--cream)';
        epV.textContent = st.epochs;

        if (!st.epochs) {
          noteEl.innerHTML = 'Pick a capacity, then press <b>Train</b>. Small pans underfit; huge pans memorise. Your job is to find the middle.';
        } else if (tr < 0.86) {
          noteEl.innerHTML = '<b>Underfitting.</b> The model is too simple or hasn’t trained enough. Add capacity or epochs.';
        } else if (gap > 0.16) {
          noteEl.innerHTML = '<b style="color:var(--rose)">Overfitting.</b> Train is far above validation: it is memorising. Turn up weight decay, shrink the net, or stop earlier.';
        } else {
          noteEl.innerHTML = '<b style="color:var(--lime)">Healthy.</b> Both numbers are close and high. This is what generalisation looks like.';
        }
        draw();
      }

      /* drawing */
      function draw() {
        ctx.clearRect(0, 0, W, H);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0e0c16'); bg.addColorStop(1, '#09080e');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // boundary
        ctx.save();
        ctx.beginPath(); ctx.rect(PLOT.x, PLOT.y, PLOT.w, PLOT.h); ctx.clip();
        if (st.epochs > 0) {
          const bc = boundaryToCanvas(model, 44, COL0, COL1);
          ctx.globalAlpha = .62;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(bc, PLOT.x, PLOT.y, PLOT.w, PLOT.h);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = '#12101b'; ctx.fillRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
        }
        // points
        const drawPts = (arr, isVal) => {
          for (const p of arr) {
            const x = PLOT.x + (p.x[0] + 1) / 2 * PLOT.w;
            const y = PLOT.y + (p.x[1] + 1) / 2 * PLOT.h;
            ctx.beginPath(); ctx.arc(x, y, isVal ? 4.2 : 3.4, 0, TAU);
            if (isVal) {
              ctx.strokeStyle = p.y ? '#ffd9a8' : '#a9f0e7';
              ctx.lineWidth = 1.8; ctx.stroke();
            } else {
              ctx.fillStyle = p.y ? '#ffb35c' : '#5fd3c4';
              ctx.fill();
            }
          }
        };
        drawPts(split.train, false);
        drawPts(split.val, true);
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.14)';
        ctx.strokeRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText('INPUT SPACE', PLOT.x, PLOT.y - 12);
        ctx.restore();

        // chart
        ctx.save();
        ctx.fillStyle = 'rgba(18,16,27,.7)';
        roundRect(ctx, CHART.x - 8, CHART.y - 18, CHART.w + 16, CHART.h + 30, 8); ctx.fill();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText('LOSS', CHART.x, CHART.y - 6);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffb35c'; ctx.fillText('● train', CHART.x + CHART.w - 52, CHART.y - 6);
        ctx.fillStyle = '#5fd3c4'; ctx.fillText('● val', CHART.x + CHART.w, CHART.y - 6);
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.08)';
        ctx.strokeRect(CHART.x, CHART.y, CHART.w, CHART.h);
        if (st.hist.tr.length > 1) {
          const n = st.hist.tr.length;
          const all = st.hist.tr.concat(st.hist.va);
          const hi = Math.max(...all, 0.2), lo = 0;
          const px = i => CHART.x + i / (n - 1) * CHART.w;
          const py = v => CHART.y + CHART.h - (v - lo) / (hi - lo) * CHART.h;
          const line = (arr, color) => {
            ctx.beginPath();
            arr.forEach((v, i) => i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v)));
            ctx.strokeStyle = color; ctx.lineWidth = 1.7;
            ctx.shadowColor = color; ctx.shadowBlur = 6;
            ctx.stroke(); ctx.shadowBlur = 0;
          };
          line(st.hist.tr, '#ffb35c');
          line(st.hist.va, '#5fd3c4');
        }
        ctx.restore();

        // params
        ctx.save();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#4b4560';
        ctx.textAlign = 'left';
        ctx.fillText(`${model.paramCount()} parameters · width ${st.width}`, CHART.x, CHART.y + CHART.h + 24);
        ctx.restore();

        // legend for points
        ctx.save();
        ctx.font = '8px "Space Mono", monospace';
        ctx.fillStyle = '#4b4560';
        ctx.textAlign = 'left';
        ctx.fillText('train n=' + split.train.length + '   val n=' + split.val.length, PLOT.x, PLOT.y + PLOT.h + 14);
        ctx.restore();
      }

      const stop = rafLoop((t, dt) => {
        if (api.step !== 'lab') return;
        if (st.training) {
          st.acc_budget = (st.acc_budget || 0) + dt;
          if (st.acc_budget > 0.05) {
            st.acc_budget = 0;
            runEpochs(3);
          }
        }
        draw();
      });
      api.onCleanup(stop);

      setWidth(8, 'medium');
      sync();
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">The gap between train and validation is the most useful number in machine learning.</p>
        <div class="grid2">
          <div class="card">
            <div class="tag amber mb1">IF TRAIN IS LOW</div>
            <p class="prose" style="font-size:.86rem"><b>Underfitting.</b> More capacity, more epochs,
            better features, higher learning rate. The model has not even learned the training set.</p>
          </div>
          <div class="card">
            <div class="tag teal mb1">IF VAL IS LOW, TRAIN IS HIGH</div>
            <p class="prose" style="font-size:.86rem"><b>Overfitting.</b> More data, stronger weight decay,
            dropout, early stopping, or a smaller model. The model is memorising instead of generalising.</p>
          </div>
        </div>
        <div class="callout mt2"><span class="ic">🍳</span><span><b>The three-way split.</b> Real projects use
        train / validation / test. You tune on validation. You look at test <i>once</i>, at the end. If you tune
        against test, you are overfitting to your exam and the number stops meaning anything.</span></div>
        <div class="prose">
          <p><strong>Field note.</strong> This is why “our model is 99% accurate” means nothing without a
          held-out set. Every serious benchmark — ImageNet, MMLU, your own product metrics — is a fight about
          what counts as unseen.</p>
        </div>
        <div class="codeblock"><span class="c"># the loop, with the two numbers that matter</span>
<span class="k">for</span> epoch <span class="k">in</span> <span class="f">range</span>(<span class="n">50</span>):
    model.<span class="f">train</span>()
    <span class="k">for</span> xb, yb <span class="k">in</span> train_loader:
        loss = criterion(model(xb), yb)
        loss.<span class="f">backward</span>(); optimizer.<span class="f">step</span>(); optimizer.<span class="f">zero_grad</span>()

    model.<span class="f">eval</span>()                       <span class="c"># <- forget this and you lie to yourself</span>
    <span class="k">with</span> torch.<span class="f">no_grad</span>():
        val_acc = <span class="f">accuracy</span>(model, val_loader)
    <span class="k">if</span> val_acc > best: <span class="f">save</span>(model)   <span class="c"># early stopping</span></div>
        <div class="callout tip"><span class="ic">☕</span><span><b>Next:</b> Convolution Corner. You have been
        feeding the network raw coordinates. What happens when the input is an <i>image</i>?</span></div>
      `;
    }
  });
})();
