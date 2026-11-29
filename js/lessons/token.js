/* ============================================================
   Chapter 6 — Token Arcade
   Embeddings you can point at, and attention you can watch.
   ============================================================ */
'use strict';

/* ---------- Concept Card: Embeddings & Attention ---------- */
function tokenConcept(host, api) {
  let slide = 0;
  const slides = [
    {
      title: 'Words as Coordinates',
      html: `
        <div class="prose">
          <p>Pixels have neighbors. Words don't. The first job of an LLM: turn every word into a <strong>vector</strong> (list of numbers).</p>
          <p>Similar words end up close. <strong>Analogies become arithmetic:</strong></p>
        </div>
        <div class="formula">king − man + woman  ≈  <span class="v">queen</span>
          <small>In embedding space, "royalty" and "gender" are directions.</small>
        </div>
      `
    },
    {
      title: 'Attention = Soft Spotlight',
      html: `
        <div class="prose">
          <p>When processing "The cat sat on the mat <strong>because it</strong> was warm", how does the model know "it" refers to "cat"?</p>
          <p><strong>Attention</strong> computes relevance of every word to every other word. It's a <strong>softmax over dot products</strong> — a soft spotlight.</p>
        </div>
        <div id="token-concept-canvas" style="height:240px;"></div>
      `,
      interactive: true
    },
    {
      title: 'Temperature Controls Sharpness',
      html: `
        <div class="prose">
          <p>Attention weights come from softmax. <strong>Temperature (T)</strong> controls sharpness:</p>
          <ul>
            <li><strong>High T (1.0+):</strong> Soft, diffuse attention — everyone gets some weight</li>
            <li><strong>Low T (0.1):</strong> Sharp, one-hot attention — winner takes all</li>
          </ul>
          <p class="callout"><span class="ic">🎯</span><span>In the lab: lower temperature to make "it" attend sharply to "cat".</span></p>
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
      initTokenConceptCanvas();
    }
    
    host.querySelector('.concept-card').addEventListener('concept-prev', () => renderSlide(slide - 1));
    host.querySelector('.concept-card').addEventListener('concept-next', () => renderSlide(slide + 1));
  }

  function initTokenConceptCanvas() {
    const cv = mk('canvas', { width: 560, height: 240 });
    host.querySelector('#token-concept-canvas').appendChild(cv);
    const ctx = prepCanvas(cv, 560, 240);
    
    const words = [
      { w: 'the', x: 60, y: 180 },
      { w: 'cat', x: 140, y: 180 },
      { w: 'sat', x: 220, y: 180 },
      { w: 'on', x: 300, y: 180 },
      { w: 'the', x: 380, y: 180 },
      { w: 'mat', x: 460, y: 180 },
      { w: 'because', x: 60, y: 120 },
      { w: 'it', x: 140, y: 120 },
      { w: 'was', x: 220, y: 120 },
      { w: 'warm', x: 300, y: 120 }
    ];
    
    // Simple embeddings (4D projected to 2D for viz)
    const emb = {
      'the': [0.2, 0.1], 'cat': [0.9, 0.2], 'sat': [0.3, 0.8],
      'on': [0.1, 0.7], 'mat': [0.7, 0.7], 'because': [0.0, 0.8],
      'it': [0.85, 0.2], 'was': [0.2, 0.5], 'warm': [0.3, 0.5]
    };
    
    let temperature = 1.0;
    let showAttention = true;
    
    function softmax(arr, T) {
      const mx = Math.max(...arr);
      const ex = arr.map(v => Math.exp((v - mx) / T));
      const sum = ex.reduce((a, b) => a + b, 0);
      return ex.map(v => v / sum);
    }
    
    function dot(a, b) { return a[0]*b[0] + a[1]*b[1]; }
    
    function draw() {
      ctx.clearRect(0, 0, 560, 240);
      ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
      
      // Embedding space (left)
      ctx.save();
      ctx.translate(40, 30);
      ctx.strokeStyle = 'rgba(255,255,255,.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const x = i * 200 / 10;
        const y = i * 180 / 10;
        ctx.moveTo(x, 0); ctx.lineTo(x, 180);
        ctx.moveTo(0, y); ctx.lineTo(200, y);
      }
      ctx.stroke();
      
      // Word points in embedding space
      words.forEach(w => {
        const e = emb[w.w];
        if (!e) return;
        const px = e[0] * 200 + 100;
        const py = 180 - e[1] * 180;
        ctx.fillStyle = w.w === 'it' ? '#9b8cff' : (w.w === 'cat' ? '#ffb35c' : '#a49db8');
        ctx.beginPath(); ctx.arc(px, py, w.w === 'it' ? 10 : 8, 0, TAU); ctx.fill();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#f2e9d8';
        ctx.textAlign = 'center';
        ctx.fillText(w.w, px, py + 20);
      });
      
      ctx.restore();
      
      // Attention visualization (right)
      ctx.save();
      ctx.translate(320, 30);
      
      // Sentence
      const sent = ['the', 'cat', 'sat', 'on', 'the', 'mat', 'because', 'it', 'was', 'warm'];
      sent.forEach((w, i) => {
        const x = i * 45;
        const isQuery = w === 'it';
        ctx.fillStyle = isQuery ? '#9b8cff' : '#a49db8';
        ctx.font = 'bold 11px "Space Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(w, x + 20, 20);
      });
      
      if (showAttention) {
        // Compute attention from 'it' to all
        const q = emb['it'];
        const scores = sent.map(w => dot(q, emb[w] || [0,0]));
        const weights = softmax(scores, temperature);
        
        // Draw attention bars
        sent.forEach((w, i) => {
          const x = i * 45;
          const h = weights[i] * 150;
          ctx.fillStyle = i === 7 ? '#9b8cff' : (weights[i] > 0.15 ? '#ffb35c' : 'rgba(255,179,92,0.3)');
          ctx.fillRect(x + 10, 50 + 150 - h, 20, h);
          
          ctx.fillStyle = '#6f6885';
          ctx.font = '8px "Space Mono", monospace';
          ctx.fillText((weights[i]*100).toFixed(0)+'%', x + 20, 50 + 150 - h - 5);
        });
      }
      
      ctx.restore();
      
      // Temperature slider
      ctx.font = '10px "Space Mono", monospace';
      ctx.fillStyle = '#a49db8';
      ctx.textAlign = 'left';
      ctx.fillText(`Temperature: ${temperature.toFixed(1)}`, 320, 220);
    }
    
    let dragTemp = false;
    const detach = dragOn(cv, 560, 240, {
      down(p) {
        if (p.x > 320 && p.x < 520 && p.y > 220 && p.y < 240) {
          dragTemp = true;
        }
      },
      move(p) {
        if (dragTemp) {
          temperature = clamp(0.1 + (p.x - 320) / 200 * 1.9, 0.1, 2.0);
          draw();
        }
      },
      up() { dragTemp = false; }
    });
    
    api.onCleanup(detach);
    draw();
  }
  
  renderSlide(0);
}

/* ---------- Original Lesson Code Below ---------- */
(function () {
  const WA = 560, HA = 360;
  const WB = 560, HB = 340;

  const WORDS = [
    { w: 'man', x: -1.25, y: 0.55 },
    { w: 'woman', x: 1.18, y: 0.62 },
    { w: 'king', x: -1.15, y: 2.05 },
    { w: 'queen', x: 1.26, y: 2.02 },
    { w: 'prince', x: -0.62, y: 1.42 },
    { w: 'princess', x: 0.72, y: 1.38 },
    { w: 'boy', x: -1.02, y: -0.42 },
    { w: 'girl', x: 0.96, y: -0.38 },
    { w: 'cat', x: -2.35, y: -1.45 },
    { w: 'dog', x: -1.52, y: -1.92 },
    { w: 'kitten', x: -2.92, y: -2.18 },
    { w: 'puppy', x: -1.02, y: -2.52 },
    { w: 'pizza', x: 1.62, y: -2.62 },
    { w: 'pasta', x: 2.44, y: -2.18 },
    { w: 'bread', x: 2.30, y: -3.25 },
    { w: 'paris', x: 2.45, y: -0.35 },
    { w: 'france', x: 3.02, y: 0.32 },
    { w: 'rome', x: 3.00, y: -1.95 },
    { w: 'italy', x: 3.50, y: -1.00 }
  ];

  const TOKENS = ['the', 'cat', 'sat', 'on', 'the', 'mat', 'because', 'it', 'was', 'warm'];
  const EMB = {
    the: [0.20, 0.10, 0.00, 0.10],
    cat: [1.00, 0.20, 0.10, 0.20],
    sat: [0.30, 0.90, 0.10, 0.00],
    on: [0.10, 0.10, 0.80, 0.10],
    mat: [0.70, 0.10, 0.80, 0.10],
    because: [0.00, 0.20, 0.10, 0.90],
    it: [0.95, 0.25, 0.15, 0.25],
    was: [0.20, 0.60, 0.10, 0.20],
    warm: [0.30, 0.30, 0.10, 0.60]
  };

  // mean-centre the embeddings (real embeddings are roughly centred)
  const keys = Object.keys(EMB);
  const mean = [0, 0, 0, 0];
  for (const k of keys) for (let i = 0; i < 4; i++) mean[i] += EMB[k][i] / keys.length;
  const EC = {};
  for (const k of keys) EC[k] = EMB[k].map((v, i) => v - mean[i]);

  function softmax(scores, T) {
    const mx = Math.max(...scores);
    const ex = scores.map(s => Math.exp((s - mx) / T));
    const sum = ex.reduce((a, b) => a + b, 0);
    return ex.map(v => v / sum);
  }

  function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'token',
    subtitle: 'Words as coordinates, attention as a spotlight',
    objectives: [
      { id: 'analogy', label: 'Solve king − man + woman' },
      { id: 'attend', label: 'Find what “it” attends to' },
      { id: 'sharp', label: 'Sharpen attention past 45%' }
    ],

    concept: tokenConcept,

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">Pixels have neighbours. Words do not. So the first job of any language model is to turn words into <strong>points in space</strong>.</p>
        <div class="prose">
          <p>An <strong>embedding</strong> is a list of numbers — 768 of them in a small modern model, 12,288 in a big one.
          Each word becomes a direction. And directions turn out to be meaningful: similar words end up close,
          and <em>differences</em> between them become directions too.</p>
        </div>
        <div class="formula">king − man + woman  ≈  <span class="v">queen</span>
          <small>“Royalty” and “gender” are two independent directions in the space. Subtract the man, add the woman,
          and you land on the queen. Nobody programmed this — it fell out of training on text.</small>
        </div>
        <div class="prose">
          <p>Then comes the trick that made transformers work. A word’s meaning depends on context:
          “it” in <i>“the cat sat on the mat because it was warm”</i> means the mat — or the cat? The model
          decides with <strong>attention</strong>: each token produces a <em>query</em> (“what am I looking for?”)
          and every token offers a <em>key</em> (“what am I?”). Match them, and you get a weight.</p>
        </div>
        <div class="formula">Attention(Q,K,V) = softmax( <span class="v">Q·Kᵀ</span> / √d ) · <span class="g">V</span>
          <small>Every token looks at every other token. The softmax turns raw similarity into a budget that sums to 1.</small>
        </div>
        <div class="callout"><span class="ic">🎛</span><span><b>Why softmax?</b> Because it is a <i>soft</i> choice.
        A hard lookup picks one word and throws the rest away. Softmax says “70% cat, 20% mat, 10% everything else”
        — and that mixture becomes the new meaning of “it”.</span></div>
      `;

      guessWidget(host, {
        q: 'king − man + woman ≈ ?',
        opts: [
          { label: 'queen', ok: true, fb: 'Exactly. The “gender” direction is consistent across the space, so swapping it swaps the word.' },
          { label: 'princess', ok: false, fb: 'Princess is royal and female, but the magnitude is off — she is a different point on the royalty axis. Vector arithmetic lands on queen.' },
          { label: 'woman', ok: false, fb: 'That would need the royalty component to vanish. It does not — you only removed “man” and added “woman”.' }
        ]
      });
    },

    lab(host, api) {
      /* ---------------- canvas A : embedding map ---------------- */
      const A = api.canvas(WA, HA, { tag: 'EMBEDDING SPACE (2-D PROJECTION)', hint: 'hover a word to see its neighbours · click to answer' });
      const B = api.canvas(WB, HB, { tag: 'SELF-ATTENTION', hint: 'click any token to make it the query' });

      const PA = { x: 24, y: 22, w: 384, h: 316 };
      const RA = { minx: -4.4, maxx: 4.4, miny: -4.2, maxy: 4.2 };
      const ax = v => PA.x + (v - RA.minx) / (RA.maxx - RA.minx) * PA.w;
      const ay = v => PA.y + (RA.maxy - v) / (RA.maxy - RA.miny) * PA.h;

      const sa = { hover: null, solved: false, wrong: 0, reveal: false, t: 0 };
      const sb = { q: 7, T: 3, t: 0 };

      const target = {
        x: WORDS.find(w => w.w === 'king').x - WORDS.find(w => w.w === 'man').x + WORDS.find(w => w.w === 'woman').x,
        y: WORDS.find(w => w.w === 'king').y - WORDS.find(w => w.w === 'man').y + WORDS.find(w => w.w === 'woman').y
      };

      /* tabs */
      const tabSeg = mk('div', { class: 'seg' });
      const tabA = mk('button', { text: 'EMBEDDINGS', class: 'on' });
      const tabB = mk('button', { text: 'ATTENTION' });
      tabSeg.append(tabA, tabB);

      const paneA = mk('div', {}, A.wrap);
      const paneB = mk('div', { hidden: true }, B.wrap);

      /* side panels */
      const sideA = mk('div', { class: 'panel' },
        mk('h4', { text: 'Vector arithmetic' }),
        mk('div', { class: 'formula', style: { fontSize: '.78rem', margin: '.2rem 0 .6rem', padding: '.6rem .7rem' }, html: 'king − man + woman = <span class="v">?</span>' }),
        mk('p', { class: 'dim', style: { fontSize: '.8rem', lineHeight: '1.55' }, html: 'Click the word you think the result lands on. Hover any word to see its three nearest neighbours.' })
      );

      const tempLabel = mk('b', { text: '3.0' });
      const tempSlider = mk('input', { type: 'range', min: 10, max: 140, value: 30 });
      tempSlider.addEventListener('input', () => { sb.T = +tempSlider.value / 10; tempLabel.textContent = sb.T.toFixed(1); syncB(); });
      const topEl = mk('div', { class: 'mono', style: { fontSize: '.72rem', color: 'var(--amber)', marginTop: '.4rem' } });
      const sideB = mk('div', { class: 'panel', hidden: true },
        mk('h4', { text: 'Attention weights' }),
        mk('div', { class: 'slider-row' }, mk('label', {}, mk('span', { text: 'TEMPERATURE (sharpness)' }), tempLabel), tempSlider),
        topEl,
        mk('p', { class: 'dim', style: { fontSize: '.78rem', lineHeight: '1.5', marginTop: '.4rem' }, html: 'Low temperature = one clear winner. High temperature = a diffuse mix.' })
      );

      const col = mk('div', {}, tabSeg, mk('div', { class: 'mt1' }, paneA, paneB));
      const side = mk('div', { class: 'lab-side' }, sideA, sideB);
      host.appendChild(mk('div', { class: 'lab' }, col, side));

      function showTab(which) {
        tabA.classList.toggle('on', which === 'a');
        tabB.classList.toggle('on', which === 'b');
        paneA.hidden = which !== 'a';
        paneB.hidden = which !== 'b';
        sideA.hidden = which !== 'a';
        sideB.hidden = which !== 'b';
        Sound.sfx('click');
      }
      tabA.addEventListener('click', () => showTab('a'));
      tabB.addEventListener('click', () => showTab('b'));

      /* ---------------- A interaction ---------------- */
      function wordAt(p) {
        let best = null, bd = 18;
        for (const w of WORDS) {
          const d = dist(p.x, p.y, ax(w.x), ay(w.y));
          if (d < bd) { bd = d; best = w; }
        }
        return best;
      }

      const detachA = dragOn(A.cv, WA, HA, {
        down(p) {
          const w = wordAt(p);
          if (!w) return;
          Sound.sfx('click');
          const d = dist(w.x, w.y, target.x, target.y);
          if (w.w === 'queen' || d < 0.35) {
            if (!sa.solved) {
              sa.solved = true;
              sa.reveal = true;
              api.obj('analogy');
              Sound.sfx('ok');
              toast('king − man + woman lands exactly on queen. The geometry is real.', 'ok', '★');
            }
          } else {
            sa.wrong++;
            Sound.sfx('err');
            toast(sa.wrong >= 2
              ? 'Look at the directions: king→man is one arrow, woman→queen is the same arrow.'
              : 'Not that one. Try building the arrow first: king → man, then woman → ?', 'warn', '✕');
            if (sa.wrong >= 2) sa.reveal = true;
          }
        },
        move(p) {
          const w = wordAt(p);
          if ((w && w.w) !== (sa.hover && sa.hover.w)) { sa.hover = w; }
        }
      });
      api.onCleanup(detachA);

      /* ---------------- B interaction ---------------- */
      const detachB = dragOn(B.cv, WB, HB, {
        down(p) {
          const i = tokenAt(p);
          if (i < 0) return;
          sb.q = i;
          Sound.sfx('click');
          if (TOKENS[i] === 'it' && !api.isObj('attend')) {
            api.obj('attend');
            toast('“it” is looking hardest at “cat”. That is coreference — learned, not programmed.', 'ok', '◆');
          }
          syncB();
        }
      });
      api.onCleanup(detachB);

      const TX0 = 26, TSP = 54, TY = 108;
      function tokenAt(p) {
        if (p.y < TY - 20 || p.y > TY + 90) return -1;
        const i = Math.round((p.x - TX0) / TSP);
        if (i < 0 || i >= TOKENS.length) return -1;
        if (Math.abs(p.x - (TX0 + i * TSP)) > 26) return -1;
        return i;
      }

      /* ---------------- drawing A ---------------- */
      function drawA() {
        const ctx = A.ctx;
        ctx.clearRect(0, 0, WA, HA);
        const bg = ctx.createLinearGradient(0, 0, 0, HA);
        bg.addColorStop(0, '#0e0c16'); bg.addColorStop(1, '#09080e');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, WA, HA);

        // grid
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.035)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = PA.x; gx <= PA.x + PA.w; gx += 48) { ctx.moveTo(gx, PA.y); ctx.lineTo(gx, PA.y + PA.h); }
        for (let gy = PA.y; gy <= PA.y + PA.h; gy += 48) { ctx.moveTo(PA.x, gy); ctx.lineTo(PA.x + PA.w, gy); }
        ctx.stroke();
        ctx.restore();

        // neighbour lines
        if (sa.hover) {
          const near = WORDS.filter(w => w !== sa.hover)
            .map(w => ({ w, d: dist(w.x, w.y, sa.hover.x, sa.hover.y) }))
            .sort((a, b) => a.d - b.d).slice(0, 3);
          near.forEach((n, i) => {
            ctx.save();
            ctx.strokeStyle = `rgba(95,211,196,${.55 - i * .13})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(ax(sa.hover.x), ay(sa.hover.y));
            ctx.lineTo(ax(n.w.x), ay(n.w.y));
            ctx.stroke();
            ctx.restore();
          });
        }

        // construction
        if (sa.reveal) {
          const k = WORDS.find(w => w.w === 'king'), m = WORDS.find(w => w.w === 'man'),
            wo = WORDS.find(w => w.w === 'woman'), q = WORDS.find(w => w.w === 'queen');
          ctx.save();
          arrow(ctx, ax(k.x), ay(k.y), ax(m.x), ay(m.y), 'rgba(255,107,138,.85)', 2, 8);
          arrow(ctx, ax(wo.x), ay(wo.y), ax(q.x), ay(q.y), 'rgba(255,107,138,.85)', 2, 8);
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(255,179,92,.55)';
          ctx.beginPath();
          ctx.moveTo(ax(k.x), ay(k.y)); ctx.lineTo(ax(q.x), ay(q.y));
          ctx.moveTo(ax(m.x), ay(m.y)); ctx.lineTo(ax(wo.x), ay(wo.y));
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = '#ffb35c';
          ctx.lineWidth = 1.5;
          const tx = ax(target.x), ty = ay(target.y);
          ctx.beginPath();
          ctx.moveTo(tx - 10, ty); ctx.lineTo(tx + 10, ty);
          ctx.moveTo(tx, ty - 10); ctx.lineTo(tx, ty + 10);
          ctx.stroke();
          ctx.restore();
        }

        // words
        for (const w of WORDS) {
          const x = ax(w.x), y = ay(w.y);
          const hot = sa.hover === w || (sa.reveal && (w.w === 'king' || w.w === 'queen' || w.w === 'man' || w.w === 'woman'));
          ctx.save();
          ctx.beginPath(); ctx.arc(x, y, hot ? 5 : 3.2, 0, TAU);
          ctx.fillStyle = w.w === 'queen' && sa.reveal ? '#b8e986' : hot ? '#ffb35c' : 'rgba(242,233,216,.55)';
          if (hot) { ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 12; }
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.font = `${hot ? '700 ' : ''}11px "Space Mono", monospace`;
          ctx.fillStyle = hot ? '#f2e9d8' : 'rgba(164,157,184,.8)';
          ctx.textAlign = 'center';
          ctx.fillText(w.w, x, y - 12);
          ctx.restore();
        }

      }

      /* ---------------- drawing B ---------------- */
      function attn(qi) {
        const q = EC[TOKENS[qi]];
        const scores = TOKENS.map(t => dot(q, EC[t]) / 2);
        return softmax(scores, sb.T);
      }

      function syncB() {
        const w = attn(sb.q);
        let best = 0;
        for (let i = 0; i < w.length; i++) if (w[i] > w[best]) best = i;
        topEl.innerHTML = `query: <b>${TOKENS[sb.q]}</b> → top match <b>${TOKENS[best]}</b> (${(w[best] * 100).toFixed(0)}%)`;
        if (TOKENS[sb.q] === 'it' && w[best] >= 0.45) api.obj('sharp');
        drawB();
      }

      function drawB() {
        const ctx = B.ctx;
        ctx.clearRect(0, 0, WB, HB);
        const bg = ctx.createLinearGradient(0, 0, 0, HB);
        bg.addColorStop(0, '#0e0c16'); bg.addColorStop(1, '#09080e');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, WB, HB);

        const w = attn(sb.q);
        const xs = TOKENS.map((_, i) => TX0 + i * TSP);

        // arcs
        for (let i = 0; i < TOKENS.length; i++) {
          if (i === sb.q) continue;
          const a = w[i];
          if (a < 0.012) continue;
          const x1 = xs[sb.q], x2 = xs[i];
          const mid = (x1 + x2) / 2;
          const lift = 46 + Math.abs(x2 - x1) * 0.16;
          ctx.save();
          ctx.strokeStyle = `rgba(155,140,255,${Math.min(.95, .12 + a * 2.4)})`;
          ctx.lineWidth = 0.6 + a * 9;
          ctx.beginPath();
          ctx.moveTo(x1, TY - 14);
          ctx.quadraticCurveTo(mid, TY - lift, x2, TY - 14);
          ctx.stroke();
          ctx.restore();
        }
        // self arc
        ctx.save();
        ctx.strokeStyle = `rgba(184,233,134,${.25 + w[sb.q] * 1.4})`;
        ctx.lineWidth = 1 + w[sb.q] * 6;
        ctx.beginPath();
        ctx.arc(xs[sb.q], TY - 14, 12, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.restore();

        // bars
        for (let i = 0; i < TOKENS.length; i++) {
          const a = w[i];
          const bh = a * 110;
          const x = xs[i] - 15;
          ctx.save();
          ctx.fillStyle = 'rgba(255,255,255,.03)';
          ctx.fillRect(x, TY + 22, 30, 110);
          const g = ctx.createLinearGradient(0, TY + 132 - bh, 0, TY + 132);
          g.addColorStop(0, i === sb.q ? '#b8e986' : '#9b8cff');
          g.addColorStop(1, 'rgba(155,140,255,.15)');
          ctx.fillStyle = g;
          ctx.fillRect(x, TY + 132 - bh, 30, bh);
          ctx.restore();
          ctx.save();
          ctx.font = '8px "Space Mono", monospace';
          ctx.fillStyle = a > .08 ? '#cfc6e0' : '#4b4560';
          ctx.textAlign = 'center';
          ctx.fillText((a * 100).toFixed(0) + '%', xs[i], TY + 146);
          ctx.restore();
        }

        // tokens
        for (let i = 0; i < TOKENS.length; i++) {
          const sel = i === sb.q;
          ctx.save();
          if (sel) {
            ctx.fillStyle = 'rgba(184,233,134,.14)';
            roundRect(ctx, xs[i] - 25, TY - 14, 50, 30, 6); ctx.fill();
            ctx.strokeStyle = 'rgba(184,233,134,.6)';
            ctx.lineWidth = 1.5; ctx.stroke();
          }
          ctx.font = `${sel ? '700 ' : ''}11px "Space Mono", monospace`;
          ctx.fillStyle = sel ? '#b8e986' : '#c9c0d8';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(TOKENS[i], xs[i], TY);
          ctx.restore();
        }

        // caption
        ctx.save();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#4b4560';
        ctx.textAlign = 'left';
        ctx.fillText('“the cat sat on the mat because it was warm”', 26, 282);
        ctx.textAlign = 'right';
        ctx.fillText('weights sum to 100%', WB - 26, 282);
        ctx.restore();
      }

      const stop = rafLoop(() => {
        if (api.step !== 'lab') return;
        if (!paneA.hidden) drawA();
        if (!paneB.hidden) drawB();
      });
      api.onCleanup(stop);

      syncB();
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">You just used the two primitives that make a transformer.</p>
        <div class="grid2">
          <div class="card">
            <div class="tag violet mb1">EMBEDDING</div>
            <p class="prose" style="font-size:.86rem">A learned lookup table: token id → vector.
            Similar meanings end up as similar directions, and relationships become
            <b>directions you can add and subtract</b>.</p>
          </div>
          <div class="card">
            <div class="tag teal mb1">ATTENTION</div>
            <p class="prose" style="font-size:.86rem">Every token asks a question (query), every token
            advertises itself (key). The softmax of their dot products decides who contributes to the
            new representation — and by how much.</p>
          </div>
        </div>
        <div class="formula">head<sub>i</sub> = softmax( Q<sub>i</sub>K<sub>i</sub>ᵀ / √d<sub>k</sub> ) V<sub>i</sub>
multi-head  =  concat(head<sub>1</sub>, …, head<sub>h</sub>) W<sub>O</sub>
          <small>Many heads run in parallel, each learning a different relation — one tracks syntax,
          one tracks coreference, one tracks position. Their outputs are concatenated.</small>
        </div>
        <div class="callout"><span class="ic">🧱</span><span><b>The block.</b> A transformer layer is
        attention + a small MLP, each wrapped in a residual connection and layer norm:
        <code>x = x + attn(ln(x))</code>, then <code>x = x + mlp(ln(x))</code>. Stack 96 of those and you
        have GPT-4 class architecture. That is genuinely the whole shape of it.</span></div>
        <div class="codeblock"><span class="c"># one attention head, from scratch</span>
q, k, v = <span class="f">split</span>(proj(x), <span class="n">3</span>, dim=-<span class="n">1</span>)
att = (q @ k.<span class="f">transpose</span>(-<span class="n">2</span>, -<span class="n">1</span>)) / math.<span class="f">sqrt</span>(d)
att = att.<span class="f">masked_fill</span>(causal_mask, -<span class="f">inf</span>)   <span class="c"># can't see the future</span>
out = F.<span class="f">softmax</span>(att, dim=-<span class="n">1</span>) @ v</div>
        <div class="callout tip"><span class="ic">☕</span><span><b>Final station:</b> The Forge. No more
        dragging. You build the architecture, choose the hyperparameters, and train a network from
        scratch until it beats the spiral.</span></div>
      `;
    }
  });
})();
