/* ============================================================
   Chapter 2 — Loss Valley
   Gradient descent by hand, then by rule, then badly.
   ============================================================ */
'use strict';

(function () {
  /* ---------- Concept Card: Gradient Descent Visualized + Auto-Play Animations ---------- */
  function lossConcept(host, api) {
    let slide = 0;
    const slides = [
      {
        title: 'What is Loss?',
        html: `
          <div class="prose">
            <p><strong>Loss</strong> is a number that answers: "How wrong am I?"</p>
            <ul>
              <li>High loss = predictions are far from targets</li>
              <li>Low loss = predictions are close to targets</li>
              <li>Training = searching for weights that minimize loss</li>
            </ul>
          </div>
          <div class="formula">L(w) = ½(ŷ - y)²
            <small>For one prediction ŷ and target y. Squared so errors don't cancel, ½ for clean derivative.</small>
          </div>
          <div id="loss-canvas-1" style="height:200px;"></div>
        `,
        hasAnimation: true,
        animType: 'loss-intro'
      },
      {
        title: 'The Hillside Analogy',
        html: `
          <div class="prose">
            <p>Imagine standing on a foggy hillside. You can't see the valley, but you can feel the <strong>slope under your feet</strong>.</p>
            <p>Step in the direction that goes downhill. Repeat. That's <strong>gradient descent</strong> — the entire optimization story of deep learning.</p>
          </div>
          <div id="loss-concept-canvas" style="height:240px;"></div>
        `,
        interactive: true,
        hasAnimation: true,
        animType: 'gradient-descent'
      },
      {
        title: 'Learning Rate Matters',
        html: `
          <div class="prose">
            <p>The <strong>learning rate (η)</strong> controls step size:</p>
            <ul>
              <li><strong>Too small</strong> (η = 0.01): Crawls down, takes forever</li>
              <li><strong>Just right</strong> (η = 0.2): Smooth descent to bottom</li>
              <li><strong>Too large</strong> (η = 1.5): Overshoots, bounces, explodes</li>
            </ul>
            <p class="callout"><span class="ic">⚠</span><span>Press ▶ to see all three behaviors side by side!</span></p>
          </div>
          <div class="formula">w ← w − <span class="v">η</span> · <span class="g">dL/dw</span>
            <small><span class="v">η</span> = learning rate. <span class="g">dL/dw</span> = gradient (slope). Minus = go downhill.</small>
          </div>
          <div id="loss-canvas-3" style="height:240px;"></div>
        `,
        hasAnimation: true,
        animType: 'lr-comparison'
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
            <button class="btn btn-primary btn-sm" ${slide === slides.length - 1 ? 'disabled' : ''} onclick="this.closest('.pane').querySelector('.concept-card').dispatchEvent(new CustomEvent('concept-next'))">Next →</button>
          </div>
        </div>
      `;
      
      if (s.interactive) {
        initLossConceptCanvas();
      }
      
      const card = host.querySelector('.concept-card');
      card.addEventListener('concept-prev', () => renderSlide(slide - 1));
      card.addEventListener('concept-next', () => renderSlide(slide + 1));
      if (s.hasAnimation) {
        card.addEventListener('concept-animate', () => playAnimationForSlide(s.animType));
      }
    }

    // Animation implementations
    function playAnimationForSlide(type) {
      if (type === 'loss-intro') playLossIntroAnimation();
      else if (type === 'gradient-descent') playGradientDescentAnimation();
      else if (type === 'lr-comparison') playLRComparisonAnimation();
    }

    function playLossIntroAnimation() {
      const cv = host.querySelector('#loss-canvas-1');
      if (!cv || cv.hasChildNodes()) return;
      const canvas = mk('canvas', { width: 560, height: 200 });
      cv.appendChild(canvas);
      const ctx = prepCanvas(canvas, 560, 200);
      
      // Simple animated loss landscape
      let t = 0;
      const loss = w => 1 + 0.28 * (w - 1.35) ** 2 + 0.18 * Math.sin(1.9 * w) * Math.exp(-0.12 * w * w);
      const WMIN = -2.5, WMAX = 3.0, LMIN = 0, LMAX = 5;
      const PLOT = { x: 60, y: 10, w: 440, h: 180 };
      const wToX = w => PLOT.x + (w - WMIN) / (WMAX - WMIN) * PLOT.w;
      const lToY = l => PLOT.y + PLOT.h - (clamp(l, LMIN, LMAX) - LMIN) / (LMAX - LMIN) * PLOT.h;
      
      let animW = -1.95;
      let phase = 0; // 0: show curve, 1: animate point
      
      function draw() {
        ctx.clearRect(0, 0, 560, 200);
        ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 200);
        
        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,.04)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const x = PLOT.x + PLOT.w * i / 4;
          const y = PLOT.y + PLOT.h * i / 4;
          ctx.moveTo(x, PLOT.y); ctx.lineTo(x, PLOT.y + PLOT.h);
          ctx.moveTo(PLOT.x, y); ctx.lineTo(PLOT.x + PLOT.w, y);
        }
        ctx.stroke();
        
        // Axes
        ctx.strokeStyle = 'rgba(255,255,255,.12)';
        ctx.strokeRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
        
        // Loss curve
        ctx.strokeStyle = '#6f6885';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const ww = WMIN + (WMAX - WMIN) * i / 200;
          const ll = loss(ww);
          const xx = wToX(ww);
          const yy = lToY(ll);
          if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        
        // Animating point
        if (phase === 1) {
          const cx = wToX(animW);
          const cy = lToY(loss(animW));
          
          // Gradient arrow
          const grad = 0.56 * (animW - 1.35) + 0.18 * (1.9 * Math.cos(1.9 * animW) - 0.24 * animW * Math.sin(1.9 * animW)) * Math.exp(-0.12 * animW * animW);
          if (Math.abs(grad) > 0.01) {
            const arrowW = -Math.sign(grad) * 0.3;
            const ax = wToX(animW + arrowW);
            const ay = lToY(loss(animW + arrowW));
            ctx.strokeStyle = '#b8e986';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay); ctx.stroke();
            const ang = Math.atan2(ay - cy, ax - cx);
            ctx.fillStyle = '#b8e986';
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(ax - 10 * Math.cos(ang - 0.4), ay - 10 * Math.sin(ang - 0.4));
            ctx.lineTo(ax - 10 * Math.cos(ang + 0.4), ay - 10 * Math.sin(ang + 0.4));
            ctx.closePath(); ctx.fill();
          }
          
          // Orb
          ctx.fillStyle = '#ffb35c';
          ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 15;
          ctx.beginPath(); ctx.arc(cx, cy, 10, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 2; ctx.stroke();
        }
        
        // Caption
        ctx.font = '12px "Space Mono", monospace';
        ctx.fillStyle = phase === 0 ? '#a49db8' : '#b8e986';
        ctx.textAlign = 'center';
        ctx.fillText(phase === 0 ? 'Loss landscape: high = bad, low = good' : 'Gradient descent follows the slope downhill', 280, 190);
      }
      
      function animate() {
        draw();
        t += 1/60;
        
        if (phase === 0) {
          if (t > 2) { phase = 1; t = 0; animW = -1.95; }
        } else if (phase === 1) {
          // Gradient descent steps
          if (Math.floor(t * 2) > Math.floor((t - 1/60) * 2)) {
            const grad = 0.56 * (animW - 1.35) + 0.18 * (1.9 * Math.cos(1.9 * animW) - 0.24 * animW * Math.sin(1.9 * animW)) * Math.exp(-0.12 * animW * animW);
            animW = animW - 0.25 * grad;
            if (animW > 2.5) animW = -1.95; // reset
          }
          if (t > 8) { phase = 0; t = 0; }
        }
        
        requestAnimationFrame(animate);
      }
      animate();
    }

    function playGradientDescentAnimation() {
      const cv = host.querySelector('#loss-concept-canvas');
      if (!cv || cv.querySelector('canvas')) return;
      initLossConceptCanvas(); // This creates the canvas
      
      // Trigger auto animation after a short delay
      setTimeout(() => {
        const autoBtn = host.querySelector('.concept-body .btn-teal');
        if (autoBtn && autoBtn.textContent === '▶ Auto Step') {
          autoBtn.click();
        }
      }, 500);
    }

    function playLRComparisonAnimation() {
      const cv = host.querySelector('#loss-canvas-3');
      if (!cv || cv.hasChildNodes()) return;
      const canvas = mk('canvas', { width: 560, height: 240 });
      cv.appendChild(canvas);
      const ctx = prepCanvas(canvas, 560, 240);
      
      // Three side-by-side animations: small LR, good LR, large LR
      const lrs = [0.01, 0.25, 1.5];
      const labels = ['Too Small (η=0.01)', 'Just Right (η=0.25)', 'Too Large (η=1.5)'];
      const colors = ['#6fa8ff', '#b8e986', '#ff6b8a'];
      
      const loss = w => 1 + 0.28 * (w - 1.35) ** 2 + 0.18 * Math.sin(1.9 * w) * Math.exp(-0.12 * w * w);
      const dloss = w => 0.56 * (w - 1.35) + 0.18 * (1.9 * Math.cos(1.9 * w) - 0.24 * w * Math.sin(1.9 * w)) * Math.exp(-0.12 * w * w);
      const WMIN = -2.5, WMAX = 3.0, LMIN = 0, LMAX = 5;
      
      const plots = [
        { x: 10, y: 10, w: 170, h: 200 },
        { x: 195, y: 10, w: 170, h: 200 },
        { x: 380, y: 10, w: 170, h: 200 }
      ];
      
      const states = lrs.map(lr => ({
        w: -1.95, lr, trail: [], loss: loss(-1.95), grad: dloss(-1.95)
      }));
      
      const wToX = (w, plot) => plot.x + (w - WMIN) / (WMAX - WMIN) * plot.w;
      const lToY = (l, plot) => plot.y + plot.h - (clamp(l, LMIN, LMAX) - LMIN) / (LMAX - LMIN) * plot.h;
      
      let t = 0;
      
      function draw() {
        ctx.clearRect(0, 0, 560, 240);
        ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
        
        plots.forEach((plot, i) => {
          const state = states[i];
          const color = colors[i];
          
          // Plot background
          ctx.strokeStyle = 'rgba(255,255,255,.04)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let g = 0; g <= 3; g++) {
            const x = plot.x + plot.w * g / 3;
            const y = plot.y + plot.h * g / 3;
            ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.h);
            ctx.moveTo(plot.x, y); ctx.lineTo(plot.x + plot.w, y);
          }
          ctx.stroke();
          
          ctx.strokeStyle = 'rgba(255,255,255,.12)';
          ctx.strokeRect(plot.x, plot.y, plot.w, plot.h);
          
          // Loss curve
          ctx.strokeStyle = '#6f6885';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let j = 0; j <= 100; j++) {
            const ww = WMIN + (WMAX - WMIN) * j / 100;
            const ll = loss(ww);
            const xx = wToX(ww, plot);
            const yy = lToY(ll, plot);
            if (j === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
          }
          ctx.stroke();
          
          // Trail
          if (state.trail.length > 1) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            state.trail.forEach((tw, k) => {
              const xx = wToX(tw, plot);
              const yy = lToY(loss(tw), plot);
              if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
            });
            ctx.stroke();
            ctx.setLineDash([]);
          }
          
          // Current position
          const cx = wToX(state.w, plot);
          const cy = lToY(state.loss, plot);
          
          // Gradient arrow
          if (Math.abs(state.grad) > 0.01) {
            const arrowW = -Math.sign(state.grad) * 0.3;
            const ax = wToX(state.w + arrowW, plot);
            const ay = lToY(loss(state.w + arrowW), plot);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay); ctx.stroke();
            const ang = Math.atan2(ay - cy, ax - cx);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(ax - 8 * Math.cos(ang - 0.4), ay - 8 * Math.sin(ang - 0.4));
            ctx.lineTo(ax - 8 * Math.cos(ang + 0.4), ay - 8 * Math.sin(ang + 0.4));
            ctx.closePath(); ctx.fill();
          }
          
          // Orb
          ctx.fillStyle = color;
          ctx.shadowColor = color; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(cx, cy, 8, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 1.5; ctx.stroke();
          
          // Label
          ctx.font = '9px "Space Mono", monospace';
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.fillText(labels[i], plot.x + plot.w/2, plot.y - 5);
          
          // Stats
          ctx.font = '8px "Space Mono", monospace';
          ctx.fillStyle = '#a49db8';
          ctx.textAlign = 'left';
          ctx.fillText(`Loss: ${state.loss.toFixed(3)}`, plot.x + 5, plot.y + plot.h + 15);
          ctx.fillText(`Step: ${state.trail.length}`, plot.x + 5, plot.y + plot.h + 30);
        });
      }
      
      function stepAll() {
        states.forEach(s => {
          s.grad = dloss(s.w);
          s.w = s.w - s.lr * s.grad;
          s.loss = loss(s.w);
          s.trail.push(s.w);
          if (s.trail.length > 30) s.trail.shift();
        });
      }
      
      function animate() {
        draw();
        t += 1/60;
        
        if (Math.floor(t * 3) > Math.floor((t - 1/60) * 3)) {
          stepAll();
        }
        
        if (t < 20) {
          requestAnimationFrame(animate);
        } else {
          // Reset and repeat
          states.forEach(s => { s.w = -1.95; s.trail = []; s.loss = loss(-1.95); s.grad = dloss(-1.95); });
          t = 0;
          requestAnimationFrame(animate);
        }
      }
      animate();
    }

    function initLossConceptCanvas() {
      const cv = mk('canvas', { width: 560, height: 240 });
      host.querySelector('#loss-concept-canvas').appendChild(cv);
      const ctx = prepCanvas(cv, 560, 240);
      
      const PLOT = { x: 60, y: 20, w: 440, h: 200 };
      const WMIN = -2.5, WMAX = 3.0;
      const LMIN = 0, LMAX = 5;
      
      // Same loss function as the lab
      const loss = w => 1 + 0.28 * (w - 1.35) ** 2 + 0.18 * Math.sin(1.9 * w) * Math.exp(-0.12 * w * w);
      const dloss = w => 0.56 * (w - 1.35) + 0.18 * (1.9 * Math.cos(1.9 * w) - 0.24 * w * Math.sin(1.9 * w)) * Math.exp(-0.12 * w * w);
      
      let w = -1.95;
      let lr = 0.25;
      let trail = [];
      let animating = false;
      let animStep = 0;
      
      const xToW = x => (x - PLOT.x) / PLOT.w * (WMAX - WMIN) + WMIN;
      const wToX = w => PLOT.x + (w - WMIN) / (WMAX - WMIN) * PLOT.w;
      const lToY = l => PLOT.y + PLOT.h - (clamp(l, LMIN, LMAX) - LMIN) / (LMAX - LMIN) * PLOT.h;
      
      function draw() {
        ctx.clearRect(0, 0, 560, 240);
        ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
        
        // Grid
        ctx.strokeStyle = 'rgba(255,255,255,.04)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 4; i++) {
          const x = PLOT.x + PLOT.w * i / 4;
          const y = PLOT.y + PLOT.h * i / 4;
          ctx.moveTo(x, PLOT.y); ctx.lineTo(x, PLOT.y + PLOT.h);
          ctx.moveTo(PLOT.x, y); ctx.lineTo(PLOT.x + PLOT.w, y);
        }
        ctx.stroke();
        
        // Axes
        ctx.strokeStyle = 'rgba(255,255,255,.12)';
        ctx.strokeRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
        
        // Loss curve
        ctx.strokeStyle = '#6f6885';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const ww = WMIN + (WMAX - WMIN) * i / 200;
          const ll = loss(ww);
          const xx = wToX(ww);
          const yy = lToY(ll);
          if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        
        // Trail
        if (trail.length > 1) {
          ctx.strokeStyle = '#ffb35c';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          trail.forEach((tw, i) => {
            const xx = wToX(tw);
            const yy = lToY(loss(tw));
            if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
          });
          ctx.stroke();
          ctx.setLineDash([]);
        }
        
        // Current position
        const cx = wToX(w);
        const cy = lToY(loss(w));
        const grad = dloss(w);
        
        // Gradient arrow
        if (Math.abs(grad) > 0.01) {
          const arrowW = -Math.sign(grad) * 0.3; // step direction
          const ax = wToX(w + arrowW);
          const ay = lToY(loss(w + arrowW));
          ctx.strokeStyle = '#b8e986';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay); ctx.stroke();
          // Arrowhead
          const ang = Math.atan2(ay - cy, ax - cx);
          ctx.fillStyle = '#b8e986';
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - 10 * Math.cos(ang - 0.4), ay - 10 * Math.sin(ang - 0.4));
          ctx.lineTo(ax - 10 * Math.cos(ang + 0.4), ay - 10 * Math.sin(ang + 0.4));
          ctx.closePath(); ctx.fill();
        }
        
        // Orb
        ctx.fillStyle = '#ffb35c';
        ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 15;
        ctx.beginPath(); ctx.arc(cx, cy, 10, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#0b0a11'; ctx.lineWidth = 2; ctx.stroke();
        
        // Labels
        ctx.font = '12px "Space Mono", monospace';
        ctx.fillStyle = '#a49db8';
        ctx.textAlign = 'left';
        ctx.fillText(`w = ${fmt(w, 3)}`, PLOT.x, PLOT.y - 10);
        ctx.fillText(`Loss = ${fmt(loss(w), 3)}`, PLOT.x + 160, PLOT.y - 10);
        ctx.fillText(`Gradient = ${fmt(grad, 3)}`, PLOT.x + 320, PLOT.y - 10);
        ctx.fillText(`LR = ${lr.toFixed(2)}`, PLOT.x + PLOT.w - 80, PLOT.y - 10);
        
        // LR slider label
        ctx.fillText('Learning Rate:', 20, 120);
      }
      
      function step() {
        const grad = dloss(w);
        w = w - lr * grad;
        trail.push(w);
        if (trail.length > 20) trail.shift();
        draw();
      }
      
      let dragLR = false;
      const detach = dragOn(cv, 560, 240, {
        down(p) {
          // Check if clicking on LR slider area
          if (p.x > 20 && p.x < 180 && p.y > 130 && p.y < 160) {
            dragLR = true;
            updateLR(p);
          } else if (p.x > PLOT.x && p.x < PLOT.x + PLOT.w && p.y > PLOT.y && p.y < PLOT.y + PLOT.h) {
            // Drag the orb
            w = xToW(p.x);
            trail = [w];
            draw();
          }
        },
        move(p) {
          if (dragLR) updateLR(p);
        },
        up() { dragLR = false; }
      });
      
      function updateLR(p) {
        lr = clamp((p.x - 20) / 160, 0.01, 2.0);
        draw();
      }
      
      // Auto-step button
      const autoBtn = mk('button', { class: 'btn btn-sm btn-teal', text: '▶ Auto Step', style: { marginTop: '8px', display: 'block' } });
      autoBtn.addEventListener('click', () => {
        animating = !animating;
        autoBtn.textContent = animating ? '❚❚ Pause' : '▶ Auto Step';
        if (animating) runAuto();
      });
      host.querySelector('.concept-body').appendChild(autoBtn);
      
      function runAuto() {
        if (!animating) return;
        step();
        if (trail.length < 20 && loss(w) > 1.01) {
          setTimeout(runAuto, 300);
        } else {
          animating = false;
          autoBtn.textContent = '▶ Auto Step';
        }
      }
      
      api.onCleanup(detach);
      draw();
    }
    
    renderSlide(0);
  }

  /* ---------- Original Lesson Code Below ---------- */
  const W = 560, H = 380;
  const PLOT = { x: 62, y: 34, w: 462, h: 286 };
  const WMIN = -2.2, WMAX = 2.6;
  const LMIN = 0.85, LMAX = 4.9;

  const loss = w => 1 + 0.28 * (w - 1.35) ** 2 + 0.18 * Math.sin(1.9 * w) * Math.exp(-0.12 * w * w);
  const dloss = w => 0.56 * (w - 1.35) + 0.18 * (1.9 * Math.cos(1.9 * w) - 0.24 * w * Math.sin(1.9 * w)) * Math.exp(-0.12 * w * w);

  let MIN_W = 1.4, MIN_L = 0;
  (function findMin() {
    let best = Infinity;
    for (let w = WMIN; w <= WMAX; w += 0.001) {
      const l = loss(w);
      if (l < best) { best = l; MIN_W = w; MIN_L = l; }
    }
  })();

  const xToW = x => (x - PLOT.x) / PLOT.w * (WMAX - WMIN) + WMIN;
  const wToX = w => PLOT.x + (w - WMIN) / (WMAX - WMIN) * PLOT.w;
  const lToY = l => PLOT.y + PLOT.h - (clamp(l, LMIN, LMAX) - LMIN) / (LMAX - LMIN) * PLOT.h;

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'loss',
    subtitle: 'How wrong, and which way is down',
    objectives: [
      { id: 'manual', label: 'Roll to the bottom by hand' },
      { id: 'auto', label: 'Reach the bottom with the update rule' },
      { id: 'diverge', label: 'Blow it up with a huge learning rate' }
    ],

    concept: lossConcept,

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">You have a line. Now: how does the network find the <strong>right</strong> numbers on its own?</p>
        <div class="prose">
          <p>First we need a way to say “how wrong am I”. That number is the <strong>loss</strong>.
          Predict badly, loss is high. Predict well, loss is low. Training is a search for the weights
          that make loss small.</p>
          <p>Imagine standing on a hillside in fog. You cannot see the valley, but you can feel the slope
          under your feet. So you step in the direction that goes <strong>downhill</strong>. Repeat.
          That is gradient descent — the entire optimisation story of deep learning.</p>
        </div>
        <div class="formula">w ← w − <span class="v">η</span> · <span class="g">dL/dw</span>
          <small><span class="v">η</span> is the learning rate (how big a step). <span class="g">dL/dw</span> is the gradient
          — the slope of the loss at your current position. Minus, because we want to go down.</small>
        </div>
        <div class="callout"><span class="ic">⛰</span><span><b>Feel it first.</b> On the workbench, grab the orb
        and drag it down the valley by hand. Notice the slope changes as you move — that slope <i>is</i> the gradient.</span></div>
      `;

      guessWidget(host, {
        q: 'You set the learning rate far too high. What happens?',
        opts: [
          { label: 'It learns faster, then settles', ok: false, fb: 'Only up to a point. Past it, the step overshoots the valley and lands higher up the other side.' },
          { label: 'It overshoots and bounces — or explodes', ok: true, fb: 'Exactly. The step is bigger than the valley is wide, so each update throws you past the bottom and further up the far wall.' },
          { label: 'Nothing, the learning rate only affects speed', ok: false, fb: 'It affects <i>stability</i>, not just speed. Too large and the loss can grow without bound.' }
        ]
      });

      host.insertAdjacentHTML('beforeend', `<div class="prose mt2"><p class="dimmer" style="font-size:.86rem">
        Tip: try a tiny learning rate first. Then a sensible one. Then an absurd one.</p></div>`);
    },

    lab(host, api) {
      const { wrap, cv, ctx } = api.canvas(W, H, { tag: 'LOSS LANDSCAPE', hint: 'drag the orb · or let the rule drive' });

      const state = {
        w: -1.95,
        lr: 0.25,
        steps: 0,
        running: false,
        acc: 0,
        trail: [],
        drag: false,
        diverged: false,
        manualDone: false,
        autoDone: false,
        flash: 0
      };

      /* toolbar */
      const stepBtn = mk('button', { class: 'btn btn-sm', text: 'Step ▸' });
      const runBtn = mk('button', { class: 'btn btn-sm btn-teal', text: '▶ Run' });
      const resetBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Reset' });
      stepBtn.addEventListener('click', () => { Sound.sfx('step'); doStep(); });
      runBtn.addEventListener('click', () => {
        state.running = !state.running;
        runBtn.textContent = state.running ? '❚❚ Pause' : '▶ Run';
        Sound.sfx('click');
      });
      resetBtn.addEventListener('click', () => { Sound.sfx('click'); reset(); });

      const lrLabel = mk('b', { text: state.lr.toFixed(3) });
      const lrSlider = mk('input', { type: 'range', min: 0, max: 1000, value: lrToSlider(state.lr) });
      lrSlider.addEventListener('input', () => {
        state.lr = sliderToLr(+lrSlider.value);
        lrLabel.textContent = state.lr.toFixed(3);
        Sound.sfx('tick');
      });
      const lrRow = mk('div', { class: 'slider-row' },
        mk('label', {}, mk('span', { text: 'LEARNING RATE η' }), lrLabel),
        lrSlider
      );
      const toolbar = mk('div', { class: 'rowflex mt1' }, stepBtn, runBtn, resetBtn);
      const col = mk('div', {}, wrap, lrRow, toolbar);

      /* side */
      const lossV = mk('span', { class: 'v', text: '—' });
      const gradV = mk('span', { class: 'v', text: '—' });
      const stepV = mk('span', { class: 'v', text: '0' });
      const noteEl = mk('p', { style: { fontSize: '.8rem', lineHeight: '1.55', color: 'var(--dim)' } });
      const panel = mk('div', { class: 'panel' },
        mk('h4', { text: 'Instrument panel' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'loss L(w)' }), lossV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'gradient dL/dw' }), gradV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'updates' }), stepV),
        mk('hr', { class: 'sep' }),
        noteEl
      );
      const side = mk('div', { class: 'lab-side' }, panel);
      host.appendChild(mk('div', { class: 'lab' }, col, side));

      function lrToSlider(lr) { return Math.round(Math.log(lr / 0.004) / Math.log(1600 / 0.004) * 1000); }
      function sliderToLr(v) { return 0.004 * Math.pow(1600 / 0.004, v / 1000); }

      function doStep() {
        if (state.diverged) return;
        const g = dloss(state.w);
        state.w -= state.lr * g;
        state.steps++;
        state.trail.push(state.w);
        if (state.trail.length > 60) state.trail.shift();
        Sound.sfx('tick');
        if (Math.abs(state.w) > 6 || loss(state.w) > 60) {
          state.diverged = true;
          state.running = false;
          runBtn.textContent = '▶ Run';
          Sound.sfx('fail');
          toast('Diverged. The step was larger than the valley.', 'warn', '✖');
          api.obj('diverge');
        } else if (Math.abs(state.w - MIN_W) < 0.055) {
          if (!state.autoDone) {
            state.autoDone = true;
            api.obj('auto');
            Sound.sfx('ok');
          }
        }
        sync();
      }

      function reset() {
        state.w = -1.95; state.steps = 0; state.trail = [];
        state.running = false; state.diverged = false;
        runBtn.textContent = '▶ Run';
        sync();
      }

      function sync() {
        lossV.textContent = state.diverged ? '∞' : fmt(loss(state.w), 3);
        gradV.textContent = state.diverged ? '—' : fmt(dloss(state.w), 2);
        stepV.textContent = state.steps;
        if (state.diverged) {
          noteEl.innerHTML = '<b style="color:var(--rose)">Diverged.</b> With η too large, each update leaps over the valley and further up the far wall. Lower the rate and reset.';
        } else if (Math.abs(state.w - MIN_W) < 0.055) {
          noteEl.innerHTML = '<b style="color:var(--lime)">You are at the bottom.</b> The gradient is ≈ 0, so the updates stop on their own. This is what convergence looks like.';
        } else if (state.lr < 0.03) {
          noteEl.innerHTML = 'A tiny learning rate: every step is safe but the walk is glacial. Correct, but expensive.';
        } else if (state.lr > 1.8) {
          noteEl.innerHTML = 'A large learning rate: watch the orb jump past the bottom and oscillate. At some point it stops coming back.';
        } else {
          noteEl.innerHTML = 'Drag the orb to feel the slope. Or press <b>Run</b> and let the rule do it: <code>w ← w − η·gradient</code>.';
        }
      }

      /* drag */
      const detach = dragOn(cv, W, H, {
        down(p) {
          if (state.diverged) return;
          state.drag = true;
          state.running = false;
          runBtn.textContent = '▶ Run';
          setWFromPx(p.x);
        },
        move(p) { if (state.drag) setWFromPx(p.x); },
        up() { state.drag = false; }
      });
      api.onCleanup(detach);

      function setWFromPx(px) {
        state.w = clamp(xToW(px), WMIN, WMAX);
        state.steps++;
        state.trail.push(state.w);
        if (state.trail.length > 60) state.trail.shift();
        if (!state.manualDone && Math.abs(state.w - MIN_W) < 0.05) {
          state.manualDone = true;
          api.obj('manual');
          Sound.sfx('ok');
          toast('You found the bottom by feel. That slope you followed has a name: the gradient.', 'ok', '◆');
        }
        sync();
      }

      /* drawing */
      function draw() {
        ctx.clearRect(0, 0, W, H);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f0d18'); bg.addColorStop(1, '#0a0910');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // grid
        drawGrid(ctx, PLOT.x, PLOT.y, PLOT.w, PLOT.h, PLOT.h / 5, 'rgba(255,255,255,.035)');

        // area under curve
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(PLOT.x, PLOT.y + PLOT.h);
        for (let x = PLOT.x; x <= PLOT.x + PLOT.w; x += 2) {
          const w = xToW(x);
          ctx.lineTo(x, lToY(loss(w)));
        }
        ctx.lineTo(PLOT.x + PLOT.w, PLOT.y + PLOT.h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, PLOT.y, 0, PLOT.y + PLOT.h);
        grad.addColorStop(0, 'rgba(255,107,138,.16)');
        grad.addColorStop(1, 'rgba(255,107,138,.01)');
        ctx.fillStyle = grad; ctx.fill();
        ctx.restore();

        // curve
        ctx.save();
        ctx.beginPath();
        for (let x = PLOT.x; x <= PLOT.x + PLOT.w; x += 1.5) {
          const w = xToW(x);
          const y = lToY(loss(w));
          x === PLOT.x ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#ff6b8a';
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(255,107,138,.6)'; ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();

        // minimum marker
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(184,233,134,.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wToX(MIN_W), lToY(MIN_L)); ctx.lineTo(wToX(MIN_W), PLOT.y + PLOT.h);
        ctx.stroke();
        ctx.restore();
        label(ctx, 'true minimum', wToX(MIN_W), PLOT.y + PLOT.h + 14, 'rgba(184,233,134,.55)', 9);

        // axes labels
        label(ctx, 'weight  w', PLOT.x + PLOT.w / 2, PLOT.y + PLOT.h + 30, '#6f6885', 10);
        ctx.save();
        ctx.translate(PLOT.x - 34, PLOT.y + PLOT.h / 2);
        ctx.rotate(-Math.PI / 2);
        label(ctx, 'loss  L(w)', 0, 0, '#6f6885', 10);
        ctx.restore();

        // trail
        if (state.trail.length > 1) {
          state.trail.forEach((tw, i) => {
            const a = (i + 1) / state.trail.length;
            ctx.beginPath();
            ctx.arc(wToX(clamp(tw, WMIN, WMAX)), lToY(loss(tw)), 2.4, 0, TAU);
            ctx.fillStyle = `rgba(95,211,196,${a * .5})`;
            ctx.fill();
          });
        }

        // tangent
        if (!state.diverged) {
          const w = state.w, l = loss(w), g = dloss(w);
          const bx = wToX(w), by = lToY(l);
          const dW = 0.55;
          const ax = wToX(w - dW), ay = lToY(l - g * dW);
          const cx2 = wToX(w + dW), cy2 = lToY(l + g * dW);
          ctx.save();
          ctx.strokeStyle = 'rgba(95,211,196,.85)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx2, cy2); ctx.stroke();
          ctx.restore();

          // downhill arrow
          if (Math.abs(g) > 0.02) {
            const dir = g > 0 ? -1 : 1;
            const sx = bx, sy = by;
            const ex = wToX(w + dir * 0.5), ey = lToY(l - Math.abs(g) * 0.5 * (g > 0 ? 1 : 1));
            arrow(ctx, sx, sy, ex, lToY(l + g * (dir * 0.5)), '#5fd3c4', 2, 8);
          }

          // orb
          const pulse = 1 + Math.sin(performance.now() / 300) * 0.06;
          ctx.save();
          ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 26;
          const g2 = ctx.createRadialGradient(bx - 2, by - 3, 1, bx, by, 12);
          g2.addColorStop(0, '#fff3dd');
          g2.addColorStop(.5, '#ffb35c');
          g2.addColorStop(1, '#c9762f');
          ctx.fillStyle = g2;
          ctx.beginPath(); ctx.arc(bx, by, 10 * pulse, 0, TAU); ctx.fill();
          ctx.restore();

          // vertical guide
          ctx.save();
          ctx.setLineDash([2, 5]);
          ctx.strokeStyle = 'rgba(255,179,92,.28)';
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, PLOT.y + PLOT.h); ctx.stroke();
          ctx.restore();

          // readout near ball
          ctx.save();
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillStyle = '#f2e9d8';
          ctx.textAlign = bx > PLOT.x + PLOT.w - 80 ? 'right' : 'left';
          const tx = bx > PLOT.x + PLOT.w - 80 ? bx - 16 : bx + 16;
          ctx.fillText(`L = ${fmt(l, 3)}`, tx, by - 6);
          ctx.fillStyle = '#5fd3c4';
          ctx.fillText(`slope = ${fmt(g, 2)}`, tx, by + 8);
          ctx.restore();
        } else {
          ctx.save();
          ctx.font = '700 15px "Space Mono", monospace';
          ctx.fillStyle = '#ff6b8a';
          ctx.textAlign = 'center';
          ctx.fillText('DIVERGED — loss is exploding', W / 2, 26);
          ctx.restore();
        }

      }

      /* run loop */
      const stop = rafLoop((t, dt) => {
        if (api.step !== 'lab') return;
        if (state.running && !state.diverged) {
          state.acc += dt;
          const interval = 0.11;
          let guard = 0;
          while (state.acc > interval && guard++ < 4) {
            state.acc -= interval;
            doStep();
            if (state.diverged) break;
          }
        }
        draw();
      });
      api.onCleanup(stop);

      sync();
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">Gradient descent is four lines of code. Everything else is engineering.</p>
        <div class="codeblock"><span class="k">for</span> step <span class="k">in</span> <span class="f">range</span>(<span class="n">1000</span>):
    loss = <span class="f">loss_fn</span>(model(x), y)     <span class="c"># 1. how wrong?</span>
    loss.<span class="f">backward</span>()                  <span class="c"># 2. gradients for every weight</span>
    <span class="k">for</span> p <span class="k">in</span> model.<span class="f">parameters</span>():
        p.data -= lr * p.grad             <span class="c"># 3. step downhill</span>
    optimizer.<span class="f">zero_grad</span>()              <span class="c"># 4. clear the slate</span></div>
        <div class="prose">
          <p>That loop — forward, loss, backward, step — is the heartbeat of every model you have ever
          heard of. GPT-4 was trained by a bigger version of it.</p>
        </div>
        <div class="grid2 mt2">
          <div class="card">
            <div class="tag amber mb1">THE LEARNING RATE</div>
            <p class="prose" style="font-size:.86rem">Too small: correct but slow, and you may never
            arrive. Too large: you bounce, oscillate, or diverge. Real training often starts larger and
            <b>decays</b> the rate over time — big steps to find the neighbourhood, small steps to settle.</p>
          </div>
          <div class="card">
            <div class="tag teal mb1">WHY NOT JUST SOLVE IT?</div>
            <p class="prose" style="font-size:.86rem">For a line you could do the algebra. For 100 million
            weights there is no formula — but there is always a slope. Gradient descent scales to any
            number of parameters.</p>
          </div>
        </div>
        <div class="callout mt2"><span class="ic">◎</span><span><b>Field note.</b> Real training uses a
        <i>mini-batch</i>: the slope is estimated from 32–512 examples instead of the whole dataset. That is
        <b>SGD</b> (stochastic gradient descent). It is noisier, but the noise is useful — it shakes you out of
        bad spots. <b>Adam</b> is the same idea with a per-weight step size that adapts as it goes.</span></div>
        <div class="callout tip"><span class="ic">☕</span><span><b>Next:</b> The Blame Chain. You know how to walk
        downhill — but where do the gradients <i>come from</i> when the network is many layers deep?</span></div>
      `;
    }
  });
})();
