/* ============================================================
   Chapter 7 — The Forge
   Build an architecture, train it from scratch, ship it.
   ============================================================ */
'use strict';

/* ---------- Concept Card: Architecture Design ---------- */
function forgeConcept(host, api) {
  let slide = 0;
  const slides = [
    {
      title: 'The Spiral Challenge',
      html: `
        <div class="prose">
          <p>The <strong>spiral dataset</strong> is the "Hello World" of deep learning — two interleaved arms that no straight line can separate.</p>
          <p>You need <strong>nonlinearity + depth</strong> to bend space enough to separate them.</p>
        </div>
        <div class="formula">Depth ≥ 2  +  Nonlinearity (tanh/ReLU)  +  Good LR  =  Spiral Solved
          <small>Same principles that scale to GPT, ResNet, etc.</small>
        </div>
      `
    },
    {
      title: 'Depth vs Width vs Activation',
      html: `
        <div class="prose">
          <p><strong>Depth (layers):</strong> More layers = more abstract features. Edge → Texture → Part → Object.</p>
          <p><strong>Width (neurons/layer):</strong> More capacity to memorize patterns. Too wide = overfit.</p>
          <p><strong>Activation:</strong> tanh (smooth, centered), ReLU (fast, sparse), GELU (modern default).</p>
        </div>
        <div id="forge-concept-canvas" style="height:240px;"></div>
      `,
      interactive: true
    },
    {
      title: 'The Two Knobs That Matter',
      html: `
        <div class="prose">
          <p>Most architecture choices matter less than these two:</p>
          <ul>
            <li><strong>Learning Rate:</strong> Too high → explode. Too low → stall. The #1 cause of "depth doesn't help".</li>
            <li><strong>Weight Decay (L2):</strong> Prevents overfitting. Essential for generalization.</li>
          </ul>
          <p class="callout"><span class="ic">🔥</span><span>In the forge: target 95% on spiral. Then ship your model!</span></p>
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
      initForgeConceptCanvas();
    }
    
    host.querySelector('.concept-card').addEventListener('concept-prev', () => renderSlide(slide - 1));
    host.querySelector('.concept-card').addEventListener('concept-next', () => renderSlide(slide + 1));
  }

  function initForgeConceptCanvas() {
    const cv = mk('canvas', { width: 560, height: 240 });
    host.querySelector('#forge-concept-canvas').appendChild(cv);
    const ctx = prepCanvas(cv, 560, 240);
    
    // Interactive architecture visualizer
    let layers = 2;
    let width = 14;
    let activation = 'tanh';
    let lr = 0.3;
    let l2 = 0.0;
    
    const activations = [
      { id: 'tanh', name: 'tanh', color: '#5fd3c4', desc: 'Smooth, centered' },
      { id: 'relu', name: 'ReLU', color: '#ffb35c', desc: 'Fast, sparse' },
      { id: 'gelu', name: 'GELU', color: '#9b8cff', desc: 'Modern default' }
    ];
    
    function draw() {
      ctx.clearRect(0, 0, 560, 240);
      ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
      
      // Architecture diagram
      const arch = { x: 40, y: 30, w: 480, h: 180 };
      const layerCount = layers;
      const layerWidth = Math.min(width, 32);
      const spacing = arch.w / (layerCount + 1);
      const maxNeurons = Math.max(8, layerWidth);
      const neuronR = 8;
      
      // Draw layers
      for (let l = 0; l <= layerCount + 1; l++) {
        const lx = arch.x + l * spacing;
        const nCount = l === 0 ? 2 : (l === layerCount + 1 ? 1 : layerWidth);
        const displayCount = Math.min(nCount, 12);
        const startY = arch.y + arch.h / 2 - (displayCount - 1) * (neuronR * 2.5) / 2;
        
        for (let n = 0; n < displayCount; n++) {
          const ny = startY + n * neuronR * 2.5;
          
          // Neuron color by layer
          let color;
          if (l === 0) color = '#ffb35c';
          else if (l === layerCount + 1) color = '#b8e986';
          else color = activations.find(a => a.id === activation)?.color || '#5fd3c4';
          
          ctx.fillStyle = color;
          ctx.shadowColor = color; ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.arc(lx, ny, neuronR, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 1.5; ctx.stroke();
        }
        
        // "..." if more neurons
        if (nCount > displayCount) {
          ctx.fillStyle = '#6f6885';
          ctx.font = '10px "Space Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('...', lx, startY + displayCount * neuronR * 2.5 + 10);
        }
        
        // Connections to next layer
        if (l < layerCount + 1) {
          const nextLx = arch.x + (l + 1) * spacing;
          const nextCount = l + 1 === layerCount + 1 ? 1 : layerWidth;
          const nextDisplay = Math.min(nextCount, 12);
          const nextStartY = arch.y + arch.h / 2 - (nextDisplay - 1) * (neuronR * 2.5) / 2;
          
          ctx.strokeStyle = 'rgba(255,255,255,.08)';
          ctx.lineWidth = 0.5;
          for (let n = 0; n < displayCount; n++) {
            const ny = startY + n * neuronR * 2.5;
            for (let m = 0; m < nextDisplay; m++) {
              const nny = nextStartY + m * neuronR * 2.5;
              ctx.beginPath(); ctx.moveTo(lx + neuronR, ny); ctx.lineTo(nextLx - neuronR, nny); ctx.stroke();
            }
          }
        }
        
        // Layer label
        ctx.fillStyle = '#6f6885';
        ctx.font = '9px "Space Mono", monospace';
        ctx.textAlign = 'center';
        const label = l === 0 ? 'Input (2)' : l === layerCount + 1 ? 'Output (1)' : `Hidden ${l} (${layerWidth})`;
        ctx.fillText(label, lx, arch.y + arch.h + 20);
      }
      
      // Activation label
      const act = activations.find(a => a.id === activation);
      ctx.fillStyle = act?.color || '#5fd3c4';
      ctx.font = 'bold 12px "Space Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Activation: ${act?.name || activation.toUpperCase()} — ${act?.desc}`, arch.x, arch.y + arch.h + 55);
      
      // Hyperparams
      ctx.fillStyle = '#a49db8';
      ctx.font = '10px "Space Mono", monospace';
      ctx.fillText(`LR: ${lr.toFixed(2)}    Weight Decay: ${l2.toFixed(3)}`, arch.x, arch.y + arch.h + 80);
      ctx.fillText(`Depth: ${layers}    Width: ${width}`, arch.x, arch.y + arch.h + 95);
      
      // Spiral preview (simplified)
      ctx.save();
      ctx.translate(arch.x + arch.w - 150, arch.y + 20);
      ctx.scale(1, 1);
      
      // Draw spiral arms
      for (let arm = 0; arm < 2; arm++) {
        ctx.strokeStyle = arm === 0 ? '#ffb35c' : '#5fd3c4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let t = 0; t <= 4 * Math.PI; t += 0.1) {
          const r = t * 10;
          const x = Math.cos(t + arm * Math.PI) * r / (4 * Math.PI) * 60 + 75;
          const y = Math.sin(t + arm * Math.PI) * r / (4 * Math.PI) * 60 + 75;
          if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    
    // Controls
    const controls = mk('div', { style: { marginTop: '8px', textAlign: 'center' } });
    
    const layerSel = mk('select', { style: { marginRight: '8px', padding: '4px 8px', background: '#1c1a29', color: '#f2e9d8', border: '1px solid #3d3958' } });
    [2,3,4,5].forEach(v => layerSel.add(new Option(`${v} layers`, v)));
    layerSel.value = layers;
    layerSel.addEventListener('change', e => { layers = parseInt(e.target.value); draw(); });
    
    const widthSel = mk('select', { style: { marginRight: '8px', padding: '4px 8px', background: '#1c1a29', color: '#f2e9d8', border: '1px solid #3d3958' } });
    [8,14,24,32,64].forEach(v => widthSel.add(new Option(`${v} wide`, v)));
    widthSel.value = width;
    widthSel.addEventListener('change', e => { width = parseInt(e.target.value); draw(); });
    
    const actSel = mk('select', { style: { marginRight: '8px', padding: '4px 8px', background: '#1c1a29', color: '#f2e9d8', border: '1px solid #3d3958' } });
    activations.forEach(a => actSel.add(new Option(a.name, a.id)));
    actSel.value = activation;
    actSel.addEventListener('change', e => { activation = e.target.value; draw(); });
    
    controls.append(
      mk('span', { style: { color: '#a49db8', marginRight: '8px' } }, 'Depth: '), layerSel,
      mk('span', { style: { color: '#a49db8', marginRight: '8px' } }, 'Width: '), widthSel,
      mk('span', { style: { color: '#a49db8', marginRight: '8px' } }, 'Act: '), actSel
    );
    
    host.querySelector('.concept-body').appendChild(controls);
    
    draw();
  }
  
  renderSlide(0);
}

/* ---------- Original Lesson Code Below ---------- */
(function () {
  const W = 560, H = 400;
  const PLOT = { x: 20, y: 52, w: 286, h: 286 };
  const CHART = { x: 326, y: 236, w: 208, h: 96 };
  const ARCH = { x: 326, y: 62, w: 208, h: 140 };

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'forge',
    subtitle: 'Build it, train it, ship it',
    objectives: [
      { id: 'deep', label: 'Build a network with 2+ hidden layers' },
      { id: 'spiral', label: 'Reach 95% on the spiral' },
      { id: 'ship', label: 'Ship the model' }
    ],

    concept: forgeConcept,

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">No more training wheels. You are going to build a network, choose every hyperparameter, and train it from raw pixels to a decision boundary.</p>
        <div class="prose">
          <p>Everything you have touched so far — the line, the slope, the blame, the split, the kernel, the
          attention — comes together here. The dataset is a <em>spiral</em>: two interleaved arms that no
          straight line, and no shallow model, can separate.</p>
          <p>Your controls are the real ones:</p>
          <ul>
            <li><strong>Depth</strong> — how many hidden layers. More depth = more abstract features.</li>
            <li><strong>Width</strong> — neurons per layer. More width = more capacity.</li>
            <li><strong>Activation</strong> — tanh is smooth, ReLU is fast and sharp.</li>
            <li><strong>Learning rate &amp; weight decay</strong> — the two knobs that decide whether training works.</li>
          </ul>
        </div>
        <div class="callout"><span class="ic">🔥</span><span><b>Target: 95% accuracy on the spiral.</b>
        That is not a toy number — the same architecture, scaled up, is what reads this sentence.</span></div>
      `;

      guessWidget(host, {
        q: 'You add a second hidden layer but nothing improves. What is the most likely cause?',
        opts: [
          { label: 'Not enough data', ok: false, fb: 'Sometimes. But first check the boring things: learning rate, activation, and whether the loss is even moving.' },
          { label: 'The learning rate or activation is wrong', ok: true, fb: 'Usually it is a hyperparameter, not the architecture. A dead ReLU or an oversized step looks exactly like “depth does not help”.' },
          { label: 'Depth never helps', ok: false, fb: 'Depth helps a great deal — but only when the optimisation is actually working. Diagnose before you redesign.' }
        ]
      });
    },

    lab(host, api) {
      const { wrap, cv, ctx } = api.canvas(W, H, { tag: 'THE FORGE', hint: 'build · train · ship' });

      const st = {
        dataset: 'spiral',
        layers: 2,
        width: 14,
        act: 'tanh',
        lr: 0.30,
        l2: 0.0,
        training: false,
        epochs: 0,
        hist: [],
        acc: 0,
        shipped: false,
        boundary: null,
        lastBoundary: 0,
        points: [],
        sparkle: 0
      };

      let model = null;
      let data = null;

      function rebuild(newData = true) {
        if (newData || !data) data = Data[st.dataset](320);
        const sizes = [2];
        for (let i = 0; i < st.layers; i++) sizes.push(st.width);
        sizes.push(1);
        model = new MLP(sizes, st.act, Math.floor(Math.random() * 1e6));
        st.epochs = 0; st.hist = []; st.acc = 0; st.boundary = null;
        st.training = false;
        trainBtn.textContent = '▶ Train';
        sync();
      }

      /* controls */
      const dataSeg = mk('div', { class: 'seg' });
      const dataBtns = {};
      [['xor', 'XOR'], ['circles', 'CIRCLES'], ['moons', 'MOONS'], ['spiral', 'SPIRAL']].forEach(([k, l]) => {
        const b = mk('button', { text: l });
        b.addEventListener('click', () => {
          st.dataset = k;
          Object.entries(dataBtns).forEach(([kk, bb]) => bb.classList.toggle('on', kk === k));
          st.shipped = false;
          rebuild(true);
          Sound.sfx('click');
        });
        dataBtns[k] = b; dataSeg.appendChild(b);
      });

      const archSeg = mk('div', { class: 'seg' });
      const archBtns = {};
      [[1, '1 LAYER'], [2, '2 LAYERS'], [3, '3 LAYERS']].forEach(([n, l]) => {
        const b = mk('button', { text: l });
        b.addEventListener('click', () => {
          st.layers = n;
          Object.entries(archBtns).forEach(([kk, bb]) => bb.classList.toggle('on', +kk === n));
          st.shipped = false;
          rebuild(false);
          if (n >= 2) api.obj('deep');
          Sound.sfx('click');
        });
        archBtns[n] = b; archSeg.appendChild(b);
      });

      const actSeg = mk('div', { class: 'seg' });
      const actBtns = {};
      [['tanh', 'TANH'], ['relu', 'RELU']].forEach(([k, l]) => {
        const b = mk('button', { text: l });
        b.addEventListener('click', () => {
          st.act = k;
          Object.entries(actBtns).forEach(([kk, bb]) => bb.classList.toggle('on', kk === k));
          st.shipped = false;
          rebuild(false);
          Sound.sfx('click');
        });
        actBtns[k] = b; actSeg.appendChild(b);
      });

      const trainBtn = mk('button', { class: 'btn btn-sm btn-teal', text: '▶ Train' });
      const fastBtn = mk('button', { class: 'btn btn-sm', text: '+200 epochs' });
      const resetBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Reset' });
      const shipBtn = mk('button', { class: 'btn btn-sm btn-primary', text: '🚀 SHIP IT' });

      trainBtn.addEventListener('click', () => {
        st.training = !st.training;
        trainBtn.textContent = st.training ? '❚❚ Pause' : '▶ Train';
        Sound.sfx('click');
      });
      fastBtn.addEventListener('click', () => { Sound.sfx('click'); runEpochs(200); });
      resetBtn.addEventListener('click', () => { Sound.sfx('click'); st.shipped = false; rebuild(false); });
      shipBtn.addEventListener('click', () => {
        if (st.acc < 0.95) { Sound.sfx('err'); toast('Get to 95% on the spiral first.', 'warn', '!'); return; }
        st.shipped = true;
        st.training = false;
        trainBtn.textContent = '▶ Train';
        st.sparkle = 0;
        Sound.sfx('badge');
        setTimeout(() => Sound.sfx('level'), 300);
        api.obj('ship');
        toast('Deployed to prod. 12 users. No incidents. Yet.', 'ok', '🚀');
      });

      const lrLabel = mk('b', { text: '0.30' });
      const lrSlider = mk('input', { type: 'range', min: 1, max: 120, value: 30 });
      lrSlider.addEventListener('input', () => { st.lr = +lrSlider.value / 100; lrLabel.textContent = st.lr.toFixed(2); });

      const wLabel = mk('b', { text: '14' });
      const wSlider = mk('input', { type: 'range', min: 2, max: 24, value: 14 });
      wSlider.addEventListener('input', () => {
        st.width = +wSlider.value; wLabel.textContent = st.width;
        st.shipped = false;
        rebuild(false);
      });

      const l2Label = mk('b', { text: '0.000' });
      const l2Slider = mk('input', { type: 'range', min: 0, max: 100, value: 0 });
      l2Slider.addEventListener('input', () => { st.l2 = +l2Slider.value / 100 * 0.02; l2Label.textContent = st.l2.toFixed(3); });

      const sliders = mk('div', { class: 'grid2' },
        mk('div', {},
          mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'WIDTH' }), wLabel), wSlider),
          mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'LEARNING RATE' }), lrLabel), lrSlider)
        ),
        mk('div', {},
          mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'WEIGHT DECAY' }), l2Label), l2Slider)
        )
      );

      const col = mk('div', {}, wrap,
        mk('div', { class: 'rowflex mt1' }, dataSeg),
        mk('div', { class: 'rowflex' }, archSeg, actSeg),
        sliders,
        mk('div', { class: 'rowflex' }, trainBtn, fastBtn, resetBtn, shipBtn)
      );

      /* side */
      const accV = mk('span', { class: 'v', text: '—' });
      const epV = mk('span', { class: 'v', text: '0' });
      const parV = mk('span', { class: 'v', text: '—' });
      const noteEl = mk('p', { style: { fontSize: '.8rem', lineHeight: '1.55', color: 'var(--dim)' } });
      const panel = mk('div', { class: 'panel' },
        mk('h4', { text: 'Model card' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'accuracy' }), accV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'epochs' }), epV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'parameters' }), parV),
        mk('hr', { class: 'sep' }),
        noteEl
      );
      host.appendChild(mk('div', { class: 'lab' }, col, mk('div', { class: 'lab-side' }, panel)));

      function runEpochs(n) {
        if (!model) return;
        for (let i = 0; i < n; i++) {
          const l = model.epoch(data, st.lr, st.l2);
          if (i % 4 === 0) { st.hist.push(l); if (st.hist.length > 200) st.hist.shift(); }
          st.epochs++;
        }
        st.acc = model.accuracy(data);
        checkObjectives();
        sync();
      }

      function checkObjectives() {
        if (st.dataset === 'spiral' && st.acc >= 0.95) api.obj('spiral');
        if (st.layers >= 2) api.obj('deep');
      }

      function sync() {
        accV.textContent = st.epochs ? (st.acc * 100).toFixed(1) + '%' : '—';
        accV.style.color = st.acc >= 0.95 ? 'var(--lime)' : st.acc > 0.85 ? 'var(--amber)' : 'var(--rose)';
        epV.textContent = st.epochs;
        parV.textContent = model ? model.paramCount() : '—';

        if (st.shipped) noteEl.innerHTML = '<b style="color:var(--lime)">Shipped.</b> The model is live. You built the architecture, chose the hyperparameters, and trained it from random noise.';
        else if (st.acc >= 0.95 && st.dataset === 'spiral') noteEl.innerHTML = '<b style="color:var(--lime)">95%+. That is the target.</b> Press <b>SHIP IT</b> to deploy.';
        else if (st.epochs === 0) noteEl.innerHTML = 'Pick a dataset, then press <b>Train</b>. Watch the decision boundary bend — a shallow net will get stuck.';
        else if (st.acc < 0.7) noteEl.innerHTML = 'Still weak. Try more epochs, a wider layer, or a learning rate around 0.2–0.5.';
        else noteEl.innerHTML = 'Learning. Keep training — the spiral is the hard one.';
      }

      /* drawing */
      function drawArch() {
        const sizes = [2]; for (let i = 0; i < st.layers; i++) sizes.push(st.width); sizes.push(1);
        const maxN = Math.max(...sizes);
        const cols = sizes.length;
        const gap = ARCH.w / Math.max(cols, 1);
        ctx.save();
        sizes.forEach((n, li) => {
          const cx = ARCH.x + gap * (li + .5);
          const show = Math.min(n, 10);
          const spread = Math.min(ARCH.h - 20, show * 13);
          for (let i = 0; i < show; i++) {
            const y = ARCH.y + ARCH.h / 2 - spread / 2 + (show === 1 ? spread / 2 : i * (spread / (show - 1)));
            ctx.beginPath();
            ctx.arc(cx, y, 3, 0, TAU);
            ctx.fillStyle = li === 0 || li === cols - 1 ? '#ffb35c' : '#9b8cff';
            ctx.fill();
          }
          if (n > show) {
            ctx.font = '8px "Space Mono", monospace';
            ctx.fillStyle = '#6f6885';
            ctx.textAlign = 'center';
            ctx.fillText('+' + (n - show), cx, ARCH.y + ARCH.h / 2 + spread / 2 + 12);
          }
          // connect
          if (li < cols - 1) {
            ctx.strokeStyle = 'rgba(155,140,255,.12)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx + 3, ARCH.y + ARCH.h / 2);
            ctx.lineTo(ARCH.x + gap * (li + 1.5) - 3, ARCH.y + ARCH.h / 2);
            ctx.stroke();
          }
        });
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText('ARCHITECTURE', ARCH.x, ARCH.y - 12);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#4b4560';
        ctx.fillText(sizes.join(' → '), ARCH.x + ARCH.w, ARCH.y - 12);
        ctx.restore();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0e0c16'); bg.addColorStop(1, '#09080e');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // boundary
        ctx.save();
        ctx.beginPath(); ctx.rect(PLOT.x, PLOT.y, PLOT.w, PLOT.h); ctx.clip();
        if (st.boundary) {
          ctx.globalAlpha = .8;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(st.boundary, PLOT.x, PLOT.y, PLOT.w, PLOT.h);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = '#12101b'; ctx.fillRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
        }
        if (data) {
          for (const p of data) {
            const x = PLOT.x + (p.x[0] + 1) / 2 * PLOT.w;
            const y = PLOT.y + (p.x[1] + 1) / 2 * PLOT.h;
            ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU);
            ctx.fillStyle = p.y ? '#ffcf9a' : '#a9f0e7';
            ctx.fill();
          }
        }
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.14)';
        ctx.strokeRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText(st.dataset.toUpperCase() + ' · 320 POINTS', PLOT.x, PLOT.y - 12);
        ctx.restore();

        drawArch();

        // chart
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.08)';
        ctx.strokeRect(CHART.x, CHART.y, CHART.w, CHART.h);
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText('LOSS', CHART.x, CHART.y - 8);
        if (st.hist.length > 1) {
          const n = st.hist.length;
          const hi = Math.max(...st.hist, 0.3);
          ctx.beginPath();
          st.hist.forEach((v, i) => {
            const x = CHART.x + i / (n - 1) * CHART.w;
            const y = CHART.y + CHART.h - (v / hi) * CHART.h;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          });
          ctx.strokeStyle = '#ffb35c';
          ctx.lineWidth = 1.7;
          ctx.shadowColor = 'rgba(255,179,92,.7)'; ctx.shadowBlur = 8;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        ctx.restore();

        // ship overlay
        if (st.shipped) {
          st.sparkle += 0.016;
          ctx.save();
          ctx.fillStyle = 'rgba(10,9,16,.82)';
          ctx.fillRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
          ctx.strokeStyle = 'rgba(184,233,134,.5)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(PLOT.x + 14, PLOT.y + 40, PLOT.w - 28, 170);
          ctx.textAlign = 'center';
          ctx.font = '700 11px "Space Mono", monospace';
          ctx.fillStyle = '#b8e986';
          ctx.fillText('MODEL DEPLOYED', PLOT.x + PLOT.w / 2, PLOT.y + 70);
          ctx.font = '22px "Space Mono", monospace';
          ctx.fillStyle = '#f2e9d8';
          ctx.fillText((st.acc * 100).toFixed(1) + '%', PLOT.x + PLOT.w / 2, PLOT.y + 110);
          ctx.font = '9px "Space Mono", monospace';
          ctx.fillStyle = '#a49db8';
          ctx.fillText('accuracy · ' + model.paramCount() + ' params', PLOT.x + PLOT.w / 2, PLOT.y + 132);
          ctx.fillStyle = '#6f6885';
          ctx.fillText('EPOCH-1  v1.0.0', PLOT.x + PLOT.w / 2, PLOT.y + 154);
          ctx.fillText('status: serving', PLOT.x + PLOT.w / 2, PLOT.y + 170);
          // sparkles
          for (let i = 0; i < 14; i++) {
            const a = st.sparkle * 1.2 + i * 2.1;
            const r = 60 + (i % 5) * 26;
            const x = PLOT.x + PLOT.w / 2 + Math.cos(a) * r;
            const y = PLOT.y + 130 + Math.sin(a * 1.3) * r * 0.7;
            ctx.globalAlpha = .25 + .5 * Math.abs(Math.sin(a));
            ctx.fillStyle = i % 3 ? '#ffb35c' : '#b8e986';
            ctx.fillRect(x, y, 2, 2);
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }

      const stop = rafLoop((t, dt) => {
        if (api.step !== 'lab') return;
        if (st.training && !st.shipped) {
          st._acc = (st._acc || 0) + dt;
          if (st._acc > 0.045) { st._acc = 0; runEpochs(2); }
        }
        const now = performance.now();
        if (model && now - st.lastBoundary > 180) {
          st.lastBoundary = now;
          st.boundary = boundaryToCanvas(model, 46, [58, 108, 110], [150, 96, 52], [14, 12, 22]);
        }
        draw();
      });
      api.onCleanup(stop);

      Object.entries(dataBtns).forEach(([k, b]) => b.classList.toggle('on', k === st.dataset));
      Object.entries(archBtns).forEach(([k, b]) => b.classList.toggle('on', +k === st.layers));
      Object.entries(actBtns).forEach(([k, b]) => b.classList.toggle('on', k === st.act));
      rebuild(true);
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">That is a neural network. Not a metaphor — the actual thing.</p>
        <div class="prose">
          <p>You moved a line. You followed a slope. You split the blame backwards through a chain.
          You held data back to catch memorisation. You built a filter that sees edges. You placed words in
          space and let them look at each other. Then you assembled a deep network and trained it until it
          bent around a spiral.</p>
          <p>Everything else in this field — ResNets, diffusion models, GPT — is those seven ideas, scaled.</p>
        </div>
        <div class="grid2 mt2">
          <div class="card">
            <div class="tag amber mb1">WHAT YOU CAN NOW SAY</div>
            <p class="prose" style="font-size:.85rem">“A neuron is a weighted sum plus a nonlinearity.”
            “Training is gradient descent on a loss.” “Backprop is the chain rule on a graph.”
            “Generalisation is the only number that matters.” “Convolution is weight sharing.”
            “Attention is a soft lookup.”</p>
          </div>
          <div class="card">
            <div class="tag teal mb1">WHAT TO DO NEXT</div>
            <p class="prose" style="font-size:.85rem">Build <b>micrograd</b> from scratch (a 100-line
            autograd engine). Then train a character-level language model. Then read the GPT paper.
            In that order, it all clicks.</p>
          </div>
        </div>

        <h3 style="font-family:var(--f-body);font-size:1.1rem;margin:1.8rem 0 .3rem">The actual courses this game follows</h3>
        <p class="dim" style="font-size:.85rem;margin-bottom:1rem">EPOCH is an original game, but the curriculum is
        modelled on the two resources the field agrees on. Both are free.</p>
        <div style="display:grid;gap:.6rem">
          <a class="course" href="https://course.fast.ai/" target="_blank" rel="noopener">
            <div class="ci">🥇</div>
            <div><h4>Practical Deep Learning for Coders — fast.ai</h4>
            <p>The best free, top-down course. Train a state-of-the-art model in lesson one, understand why by lesson four. Vision, NLP, tabular, deployment.</p>
            <div class="cu">course.fast.ai</div></div>
          </a>
          <a class="course" href="https://karpathy.ai/zero-to-hero.html" target="_blank" rel="noopener">
            <div class="ci">🧠</div>
            <div><h4>Neural Networks: Zero to Hero — Andrej Karpathy</h4>
            <p>Build backprop from scratch, then a language model, then GPT. The most rigorous free deep learning course there is.</p>
            <div class="cu">karpathy.ai/zero-to-hero.html</div></div>
          </a>
          <a class="course" href="https://www.3blue1brown.com/topics/neural-networks" target="_blank" rel="noopener">
            <div class="ci">🎬</div>
            <div><h4>Neural Networks — 3Blue1Brown</h4>
            <p>The visual intuition for gradients, backprop and attention. Watch these when a formula stops making sense.</p>
            <div class="cu">3blue1brown.com</div></div>
          </a>
          <a class="course" href="https://cs231n.stanford.edu/" target="_blank" rel="noopener">
            <div class="ci">🎓</div>
            <div><h4>CS231n — Stanford</h4>
            <p>The rigorous computer-vision course. Convolutions, optimisation, architectures, from first principles.</p>
            <div class="cu">cs231n.stanford.edu</div></div>
          </a>
          <a class="course" href="https://d2l.ai/" target="_blank" rel="noopener">
            <div class="ci">📘</div>
            <div><h4>Dive into Deep Learning — d2l.ai</h4>
            <p>A free, executable textbook. Every concept with runnable PyTorch, JAX and TensorFlow code.</p>
            <div class="cu">d2l.ai</div></div>
          </a>
        </div>

        <div class="callout mt2"><span class="ic">☕</span><span><b>One last thing.</b> The gap between
        “I understand this” and “I can build this” is closed by typing the code yourself, badly, until it works.
        Pick one project — a classifier for something you care about — and ship it this week.</span></div>
      `;
    }
  });
})();
