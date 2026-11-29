/* ============================================================
   Chapter 5 — Convolution Corner
   Paint a 3×3 kernel, watch it see.
   ============================================================ */
'use strict';

/* ---------- Concept Card: Convolution Visualized ---------- */
function convConcept(host, api) {
  let slide = 0;
  const slides = [
    {
      title: 'The 3×3 Stamp',
      html: `
        <div class="prose">
          <p>A <strong>convolution</strong> slides a tiny kernel (3×3 numbers) across an image.</p>
          <p>At each position, it multiplies kernel × image patch and sums. The kernel <em>detects one pattern</em> everywhere.</p>
          <p><strong>Weight sharing:</strong> Same 9 numbers used at every position → massive parameter reduction.</p>
        </div>
        <div class="formula">Output[x,y] = Σᵢ Σⱼ Kernel[i,j] × Input[x+i, y+j]
          <small>Slide, multiply, sum. Repeat at every position.</small>
        </div>
      `
    },
    {
      title: 'Kernels Detect Features',
      html: `
        <div class="prose">
          <p>Different kernels = different detectors:</p>
          <ul>
            <li><strong>Vertical edges:</strong> [[-1,0,1],[-1,0,1],[-1,0,1]]</li>
            <li><strong>Horizontal edges:</strong> [[-1,-1,-1],[0,0,0],[1,1,1]]</li>
            <li><strong>Blur:</strong> All 1/9 (averages neighborhood)</li>
            <li><strong>Sharpen:</strong> Center 5, neighbors -1</li>
          </ul>
        </div>
        <div id="conv-concept-canvas" style="height:240px;"></div>
      `,
      interactive: true
    },
    {
      title: 'Stacking Builds Hierarchy',
      html: `
        <div class="prose">
          <p>One kernel → edges. Stack layers → edges become textures → textures become parts → parts become objects.</p>
          <p class="callout"><span class="ic">🔬</span><span>In the lab: paint your own kernel and watch what it sees. Then stack them!</span></p>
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
      initConvConceptCanvas();
    }
    
    host.querySelector('.concept-card').addEventListener('concept-prev', () => renderSlide(slide - 1));
    host.querySelector('.concept-card').addEventListener('concept-next', () => renderSlide(slide + 1));
  }

  function initConvConceptCanvas() {
    const cv = mk('canvas', { width: 560, height: 240 });
    host.querySelector('#conv-concept-canvas').appendChild(cv);
    const ctx = prepCanvas(cv, 560, 240);
    
    const kernels = {
      'Vertical Edges': [[-1,0,1],[-1,0,1],[-1,0,1]],
      'Horizontal Edges': [[-1,-1,-1],[0,0,0],[1,1,1]],
      'Blur': [[1/9,1/9,1/9],[1/9,1/9,1/9],[1/9,1/9,1/9]],
      'Sharpen': [[0,-1,0],[-1,5,-1],[0,-1,0]],
      'Diagonal': [[1,0,-1],[0,0,0],[-1,0,1]]
    };
    
    const inputs = {
      'Vertical Bars': () => {
        const g = []; for (let y=0;y<8;y++){g.push([]);for(let x=0;x<8;x++)g[y].push((x>=2&&x<=3)||(x>=5&&x<=6)?1:0);} return g;
      },
      'Horizontal Bars': () => {
        const g = []; for (let y=0;y<8;y++){g.push([]);for(let x=0;x<8;x++)g[y].push((y>=2&&y<=3)||(y>=5&&y<=6)?1:0);} return g;
      },
      'Checkerboard': () => {
        const g = []; for (let y=0;y<8;y++){g.push([]);for(let x=0;x<8;x++)g[y].push((x+y)%2);} return g;
      },
      'Noise': () => {
        const g = []; for (let y=0;y<8;y++){g.push([]);for(let x=0;x<8;x++)g[y].push(Math.random()<0.5?1:0);} return g;
      }
    };
    
    let currentKernel = 'Vertical Edges';
    let currentInput = 'Vertical Bars';
    let animating = false;
    
    function convolve(img, k) {
      const N = 8;
      const out = [];
      for (let y = 0; y < N; y++) {
        out.push([]);
        for (let x = 0; x < N; x++) {
          let s = 0;
          for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) {
            const iy = y + ky - 1, ix = x + kx - 1;
            if (iy >= 0 && iy < N && ix >= 0 && ix < N) s += img[iy][ix] * k[ky][kx];
          }
          out[y].push(s);
        }
      }
      return out;
    }
    
    function drawGrid(img, x, y, cell, label, color) {
      ctx.fillStyle = '#a49db8';
      ctx.font = '9px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + img[0].length * cell / 2, y - 5);
      
      img.forEach((row, ry) => {
        row.forEach((val, rx) => {
          const px = x + rx * cell;
          const py = y + ry * cell;
          ctx.fillStyle = val > 0 ? `rgba(${color[0]},${color[1]},${color[2]},${Math.min(1, val)})` : 'rgba(255,255,255,0.02)';
          ctx.fillRect(px, py, cell - 1, cell - 1);
        });
      });
    }
    
    function draw() {
      ctx.clearRect(0, 0, 560, 240);
      ctx.fillStyle = '#0a0910'; ctx.fillRect(0, 0, 560, 240);
      
      const img = inputs[currentInput]();
      const kernel = kernels[currentKernel];
      const out = convolve(img, kernel);
      const maxOut = Math.max(...out.flat().map(Math.abs));
      
      // Input
      drawGrid(img, 20, 30, 20, 'Input: ' + currentInput, [255, 233, 216]);
      
      // Kernel
      ctx.fillStyle = '#a49db8';
      ctx.font = '9px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Kernel: ' + currentKernel, 20 + 8*20/2, 30 + 8*20 + 15);
      
      kernel.forEach((row, ry) => {
        row.forEach((val, rx) => {
          const px = 20 + rx * 25;
          const py = 30 + 8*20 + 20 + ry * 25;
          ctx.fillStyle = val > 0 ? '#ffb35c' : (val < 0 ? '#5fd3c4' : '#3d3958');
          ctx.fillRect(px, py, 24, 24);
          ctx.fillStyle = '#f2e9d8';
          ctx.font = '10px "Space Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(val.toFixed(1), px + 12, py + 16);
        });
      });
      
      // Output
      drawGrid(out, 300, 30, 20, 'Output', maxOut > 1 ? [255, 179, 92] : [95, 211, 196]);
      
      // Legend
      ctx.fillStyle = '#6f6885';
      ctx.font = '8px "Space Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('White=positive, Teal=negative, Dark=zero', 300, 230);
    }
    
    // Kernel selector
    const kernelSel = mk('select', { class: 'btn btn-sm', style: { marginRight: '8px', background: '#1c1a29', color: '#f2e9d8', border: '1px solid #3d3958', padding: '4px 8px' } });
    Object.keys(kernels).forEach(k => kernelSel.add(new Option(k, k)));
    kernelSel.value = currentKernel;
    kernelSel.addEventListener('change', (e) => { currentKernel = e.target.value; draw(); });
    
    const inputSel = mk('select', { class: 'btn btn-sm', style: { marginRight: '8px', background: '#1c1a29', color: '#f2e9d8', border: '1px solid #3d3958', padding: '4px 8px' } });
    Object.keys(inputs).forEach(k => inputSel.add(new Option(k, k)));
    inputSel.value = currentInput;
    inputSel.addEventListener('change', (e) => { currentInput = e.target.value; draw(); });
    
    const controlDiv = mk('div', { style: { textAlign: 'center', marginTop: '8px' } }, 
      mk('span', { style: { color: '#a49db8', fontSize: '11px', marginRight: '8px' } }, 'Kernel: '), kernelSel,
      mk('span', { style: { color: '#a49db8', fontSize: '11px', marginRight: '8px' } }, 'Input: '), inputSel
    );
    host.querySelector('.concept-body').appendChild(controlDiv);
    
    draw();
  }
  
  renderSlide(0);
}

/* ---------- Original Lesson Code Below ---------- */
(function () {
  const W = 560, H = 380;
  const N = 8;
  const IN = { x: 20, y: 68, cell: 26, n: 8 };
  const KE = { x: 256, y: 88, cell: 30, n: 3 };
  const OU = { x: 378, y: 68, cell: 20, n: 8 };

  function bars(dir) {
    const g = [];
    for (let y = 0; y < N; y++) {
      g.push([]);
      for (let x = 0; x < N; x++) {
        const v = dir === 'v'
          ? ((x >= 2 && x <= 3) || (x >= 5 && x <= 6) ? 1 : 0)
          : ((y >= 2 && y <= 3) || (y >= 5 && y <= 6) ? 1 : 0);
        g[y].push(v);
      }
    }
    return g;
  }
  function diagonal() {
    const g = [];
    for (let y = 0; y < N; y++) {
      g.push([]);
      for (let x = 0; x < N; x++) g[y].push(Math.abs(x - y) <= 1 ? 1 : 0);
    }
    return g;
  }
  function noiseImg() {
    const g = [];
    for (let y = 0; y < N; y++) { g.push([]); for (let x = 0; x < N; x++) g[y].push(Math.random() < .45 ? 1 : 0); }
    return g;
  }
  function blank() {
    const g = [];
    for (let y = 0; y < N; y++) { g.push([]); for (let x = 0; x < N; x++) g[y].push(0); }
    return g;
  }

  const KERNELS = {
    identity: [[0, 0, 0], [0, 1, 0], [0, 0, 0]],
    blur: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]],
    sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
    vedges: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]],
    hedges: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]],
    sobel: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]
  };

  function convolve(img, k) {
    const out = [];
    for (let y = 0; y < N; y++) {
      out.push([]);
      for (let x = 0; x < N; x++) {
        let s = 0;
        for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) {
          const iy = y + ky - 1, ix = x + kx - 1;
          if (iy >= 0 && iy < N && ix >= 0 && ix < N) s += img[iy][ix] * k[ky][kx];
        }
        out[y].push(s);
      }
    }
    return out;
  }
  const maxAbs = o => Math.max(...o.flat().map(Math.abs));

  window.LESSONS = window.LESSONS || [];
  window.LESSONS.push({
    id: 'conv',
    subtitle: 'A 3×3 stamp that sees edges',
    objectives: [
      { id: 'vedge', label: 'Detect vertical edges only' },
      { id: 'hedge', label: 'Detect horizontal edges only' },
      { id: 'blur', label: 'Build a blur kernel' },
      { id: 'custom', label: 'Paint your own input' }
    ],

    concept: convConcept,

    brief(host, api) {
      host.innerHTML = `
        <p class="lead">A dense layer on an image is absurd: 8×8 pixels is 64 inputs, and every pixel gets its own weight. A 256×256 photo would need 65,000 weights per neuron.</p>
        <div class="prose">
          <p>Convolution fixes this with one tiny idea: <strong>use the same small filter everywhere</strong>.
          Take a 3×3 grid of numbers — the <strong>kernel</strong> — and slide it across the image. At each
          position, multiply the kernel by the pixels underneath and add them up. That single number goes
          into the output, the <strong>feature map</strong>.</p>
          <p>A kernel is a question you ask at every location. “Is there a horizontal edge here?”
          “Is there a blob?” The same 9 weights are reused at every position — that is
          <em>weight sharing</em>, and it is why CNNs are cheap.</p>
        </div>
        <div class="formula">out[y,x] = Σ<sub>i,j</sub> <span class="v">kernel[i,j]</span> · <span class="g">image[y+i, x+j]</span>
          <small>A dot product, repeated at every location. Nine weights, thousands of positions.</small>
        </div>
        <div class="callout"><span class="ic">🔍</span><span><b>Deep networks stack these.</b> Layer 1 finds
        edges. Layer 2 combines edges into corners and textures. Layer 3 combines those into eyes, wheels,
        letters. By layer 20 you have “cat”. Nobody designed those filters — gradient descent found them.</span></div>
      `;

      guessWidget(host, {
        q: 'A kernel is −1 on the left column, 0 in the middle, +1 on the right. What does it detect?',
        opts: [
          { label: 'Vertical edges (left–right changes)', ok: true, fb: 'Yes. It compares the left side to the right side. A vertical edge — a change as you move horizontally — lights it up.' },
          { label: 'Horizontal edges (top–bottom changes)', ok: false, fb: 'That would be −1 on the top row and +1 on the bottom. This one varies left-to-right, so it detects vertical edges.' },
          { label: 'Bright regions', ok: false, fb: 'A sum of all-positive weights would do that. Opposite signs cancel flat areas and fire only on change.' }
        ]
      });
    },

    lab(host, api) {
      const { wrap, cv, ctx } = api.canvas(W, H, { tag: 'CONVOLUTION', hint: 'click a kernel cell to cycle · drag it to fine-tune · hover the output' });

      const st = {
        img: bars('v'),
        mode: 'vbars',
        kernel: KERNELS.vedges.map(r => r.slice()),
        hoverOut: null,
        dragKernel: null,
        painting: false,
        painted: 0,
        t: 0
      };

      /* controls */
      const imgSeg = mk('div', { class: 'seg' });
      const imgBtns = {};
      [['vbars', 'VERT BARS'], ['hbars', 'HORIZ BARS'], ['diag', 'DIAGONAL'], ['noise', 'NOISE'], ['paint', 'PAINT ✎']].forEach(([k, label]) => {
        const b = mk('button', { text: label });
        b.addEventListener('click', () => setMode(k));
        imgBtns[k] = b; imgSeg.appendChild(b);
      });

      const kSeg = mk('div', { class: 'seg' });
      const kBtns = {};
      [['vedges', 'VERT EDGE'], ['hedges', 'HORIZ EDGE'], ['blur', 'BLUR'], ['sharpen', 'SHARPEN'], ['identity', 'IDENTITY']].forEach(([k, label]) => {
        const b = mk('button', { text: label });
        b.addEventListener('click', () => {
          st.kernel = KERNELS[k].map(r => r.slice());
          Sound.sfx('click');
          markKernel(k);
          sync();
        });
        kBtns[k] = b; kSeg.appendChild(b);
      });
      const clearBtn = mk('button', { class: 'btn btn-sm btn-ghost', text: 'Clear image' });
      clearBtn.addEventListener('click', () => {
        st.img = blank(); st.mode = 'paint'; st.painted = 0;
        Object.values(imgBtns).forEach(b => b.classList.remove('on'));
        imgBtns.paint.classList.add('on');
        Sound.sfx('click'); sync();
      });

      const col = mk('div', {}, wrap,
        mk('div', { class: 'rowflex mt1' }, imgSeg),
        mk('div', { class: 'rowflex' }, kSeg, clearBtn)
      );

      const resV = mk('span', { class: 'v', text: '—' });
      const sumV = mk('span', { class: 'v', text: '—' });
      const calcEl = mk('div', { class: 'mono', style: { fontSize: '.66rem', color: 'var(--dim)', lineHeight: '1.6', marginTop: '.4rem', minHeight: '2.6em' } });
      const noteEl = mk('p', { style: { fontSize: '.8rem', lineHeight: '1.55', color: 'var(--dim)' } });
      const panel = mk('div', { class: 'panel' },
        mk('h4', { text: 'Response' }),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'max |output|' }), resV),
        mk('div', { class: 'row' }, mk('span', { class: 'k', text: 'kernel sum' }), sumV),
        calcEl,
        mk('hr', { class: 'sep' }),
        noteEl
      );
      host.appendChild(mk('div', { class: 'lab' }, col, mk('div', { class: 'lab-side' }, panel)));

      function markKernel(k) {
        Object.entries(kBtns).forEach(([kk, b]) => b.classList.toggle('on', kk === k));
      }

      function setMode(k) {
        st.mode = k;
        Object.entries(imgBtns).forEach(([kk, b]) => b.classList.toggle('on', kk === k));
        if (k === 'vbars') st.img = bars('v');
        else if (k === 'hbars') st.img = bars('h');
        else if (k === 'diag') st.img = diagonal();
        else if (k === 'noise') st.img = noiseImg();
        else if (k === 'paint') { if (st.mode !== 'paint') st.img = blank(); st.painted = 0; }
        Sound.sfx('click');
        sync();
      }

      function sync() {
        const out = convolve(st.img, st.kernel);
        const mx = maxAbs(out);
        resV.textContent = fmt(mx, 2);
        resV.style.color = mx > 1.6 ? 'var(--amber)' : 'var(--cream)';
        const sum = st.kernel.flat().reduce((a, b) => a + b, 0);
        sumV.textContent = fmt(sum, 2);

        const kSum = st.kernel.flat();
        const allPos = kSum.every(v => v >= 0);
        if (allPos && Math.abs(sum - 1) < 0.15 && !api.isObj('blur')) api.obj('blur');

        const vResp = maxAbs(convolve(bars('v'), st.kernel));
        const hResp = maxAbs(convolve(bars('h'), st.kernel));
        if (vResp > 1.6 && hResp < 1.0) api.obj('vedge');
        if (hResp > 1.6 && vResp < 1.0) api.obj('hedge');
        if (st.mode === 'paint' && st.painted >= 10) api.obj('custom');

        if (st.hoverOut) {
          const { x, y } = st.hoverOut;
          let parts = [], total = 0;
          for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) {
            const iy = y + ky - 1, ix = x + kx - 1;
            const iv = (iy >= 0 && iy < N && ix >= 0 && ix < N) ? st.img[iy][ix] : 0;
            const kv = st.kernel[ky][kx];
            total += iv * kv;
            if (Math.abs(kv) > 0.001) parts.push(`${fmt(kv, 1)}×${fmt(iv, 0)}`);
          }
          calcEl.innerHTML = `at (${x},${y}): ` + (parts.length ? parts.join(' + ') : 'no weights here') + ` = <b style="color:var(--amber)">${fmt(total, 2)}</b>`;
        } else {
          calcEl.innerHTML = '<span style="color:#4b4560">hover an output cell to see its dot product</span>';
        }

        if (mx > 1.6) noteEl.innerHTML = 'Strong response — this kernel found what it is looking for. Check the other orientation: a good edge detector is <b>selective</b>.';
        else if (mx < 0.35) noteEl.innerHTML = 'Almost no response. The kernel is either cancelling itself out or this image has nothing it cares about.';
        else noteEl.innerHTML = 'A mild response. Try a kernel with opposite signs on either side — that is what makes an edge detector.';
        draw();
      }

      /* interaction */
      function inGrid(g, p) {
        return p.x >= g.x && p.x < g.x + g.cell * g.n && p.y >= g.y && p.y < g.y + g.cell * g.n;
      }
      function cellAt(g, p) {
        return { x: Math.floor((p.x - g.x) / g.cell), y: Math.floor((p.y - g.y) / g.cell) };
      }

      const detach = dragOn(cv, W, H, {
        down(p) {
          if (inGrid(KE, p)) {
            const c = cellAt(KE, p);
            st.dragKernel = { ...c, y0: p.y, v0: st.kernel[c.y][c.x], moved: 0 };
            Sound.sfx('tick');
          } else if (inGrid(IN, p) && st.mode === 'paint') {
            st.painting = true;
            paintAt(p);
          }
        },
        move(p) {
          if (st.dragKernel) {
            const d = st.dragKernel;
            const dy = d.y0 - p.y;
            d.moved = Math.max(d.moved, Math.abs(dy));
            st.kernel[d.y][d.x] = clamp(d.v0 + dy * 0.012, -1, 1);
            sync();
          } else if (st.painting) {
            paintAt(p);
          } else if (inGrid(OU, p)) {
            const c = cellAt(OU, p);
            if (!st.hoverOut || st.hoverOut.x !== c.x || st.hoverOut.y !== c.y) {
              st.hoverOut = c;
              sync();
            }
          } else if (st.hoverOut) {
            st.hoverOut = null; sync();
          }
        },
        up(p) {
          if (st.dragKernel) {
            if (st.dragKernel.moved < 3) {
              const c = st.dragKernel;
              const cycle = [-1, -0.5, 0, 0.5, 1];
              const cur = st.kernel[c.y][c.x];
              let i = cycle.findIndex(v => Math.abs(v - cur) < 0.01);
              if (i < 0) i = cycle.findIndex(v => v > cur);
              st.kernel[c.y][c.x] = cycle[(i + 1) % cycle.length];
              Sound.sfx('tick');
            }
            st.dragKernel = null;
            Object.values(kBtns).forEach(b => b.classList.remove('on'));
            sync();
          }
          st.painting = false;
        }
      });
      api.onCleanup(detach);

      function paintAt(p) {
        if (!inGrid(IN, p)) return;
        const c = cellAt(IN, p);
        if (st.img[c.y][c.x] !== 1) { st.img[c.y][c.x] = 1; st.painted++; Sound.sfx('tick'); }
        sync();
      }

      /* drawing */
      function draw() {
        ctx.clearRect(0, 0, W, H);
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0e0c16'); bg.addColorStop(1, '#09080e');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        const out = convolve(st.img, st.kernel);
        const mx = Math.max(0.4, maxAbs(out));

        ctx.save();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#6f6885';
        ctx.textAlign = 'left';
        ctx.fillText('INPUT 8×8', IN.x, IN.y - 10);
        ctx.fillText('KERNEL 3×3', KE.x, KE.y - 10);
        ctx.fillText('FEATURE MAP', OU.x, OU.y - 10);
        ctx.restore();

        // input
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const v = st.img[y][x];
          const px = IN.x + x * IN.cell, py = IN.y + y * IN.cell;
          ctx.fillStyle = `rgb(${20 + v * 235},${18 + v * 222},${30 + v * 190})`;
          ctx.fillRect(px, py, IN.cell - 1, IN.cell - 1);
        }
        // hover patch on input
        if (st.hoverOut) {
          const { x, y } = st.hoverOut;
          ctx.save();
          ctx.strokeStyle = '#5fd3c4'; ctx.lineWidth = 2;
          ctx.strokeRect(IN.x + (x - 1) * IN.cell, IN.y + (y - 1) * IN.cell, IN.cell * 3, IN.cell * 3);
          ctx.fillStyle = 'rgba(95,211,196,.08)';
          ctx.fillRect(IN.x + (x - 1) * IN.cell, IN.y + (y - 1) * IN.cell, IN.cell * 3, IN.cell * 3);
          ctx.restore();
        }
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.12)';
        ctx.strokeRect(IN.x, IN.y, IN.cell * N, IN.cell * N);
        ctx.restore();

        // arrow input -> kernel
        arrow(ctx, IN.x + IN.cell * N + 6, IN.y + IN.cell * N / 2, KE.x - 8, IN.y + IN.cell * N / 2, 'rgba(255,255,255,.18)', 1.5, 6);

        // kernel
        for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
          const v = st.kernel[y][x];
          const px = KE.x + x * KE.cell, py = KE.y + y * KE.cell;
          const t = (v + 1) / 2;
          const r = v > 0 ? lerp(22, 255, t) : lerp(22, 111, t + .5);
          const g = v > 0 ? lerp(20, 179, t) : lerp(20, 168, t + .5);
          const b = v > 0 ? lerp(30, 92, t) : lerp(30, 255, t + .5);
          ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
          ctx.fillRect(px, py, KE.cell - 2, KE.cell - 2);
          ctx.fillStyle = Math.abs(v) > .5 ? '#0b0a11' : '#8b84a3';
          ctx.font = '10px "Space Mono", monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(v === 0 ? '0' : (Math.abs(v) < 1 ? v.toFixed(1) : v.toFixed(0)), px + KE.cell / 2 - 1, py + KE.cell / 2 - 1);
        }
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.18)';
        ctx.strokeRect(KE.x, KE.y, KE.cell * 3, KE.cell * 3);
        ctx.restore();

        arrow(ctx, KE.x + KE.cell * 3 + 8, KE.y + KE.cell * 1.5, OU.x - 8, KE.y + KE.cell * 1.5, 'rgba(255,255,255,.18)', 1.5, 6);

        // output
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const v = out[y][x] / mx;
          const px = OU.x + x * OU.cell, py = OU.y + y * OU.cell;
          let r, g, b;
          if (v >= 0) { r = lerp(18, 255, v); g = lerp(16, 179, v); b = lerp(26, 92, v); }
          else { r = lerp(18, 111, -v); g = lerp(16, 168, -v); b = lerp(26, 255, -v); }
          ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
          ctx.fillRect(px, py, OU.cell - 1, OU.cell - 1);
        }
        if (st.hoverOut) {
          ctx.save();
          ctx.strokeStyle = '#f2e9d8'; ctx.lineWidth = 1.5;
          ctx.strokeRect(OU.x + st.hoverOut.x * OU.cell, OU.y + st.hoverOut.y * OU.cell, OU.cell - 1, OU.cell - 1);
          ctx.restore();
        }
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.12)';
        ctx.strokeRect(OU.x, OU.y, OU.cell * N, OU.cell * N);
        ctx.restore();

        // scale bar
        ctx.save();
        const bx = OU.x, by = OU.y + OU.cell * N + 12;
        ctx.font = '8px "Space Mono", monospace';
        ctx.fillStyle = '#4b4560';
        ctx.textAlign = 'left';
        ctx.fillText('−', bx, by + 8);
        ctx.fillText('+', bx + 92, by + 8);
        const grad = ctx.createLinearGradient(bx + 10, 0, bx + 90, 0);
        grad.addColorStop(0, '#6fa8ff'); grad.addColorStop(.5, '#12101b'); grad.addColorStop(1, '#ffb35c');
        ctx.fillStyle = grad; ctx.fillRect(bx + 12, by + 1, 78, 8);
        ctx.restore();

        // formula strip
        ctx.save();
        ctx.font = '9px "Space Mono", monospace';
        ctx.fillStyle = '#4b4560';
        ctx.textAlign = 'left';
        ctx.fillText('out = Σ (kernel × patch)', IN.x, IN.y + IN.cell * N + 18);
        ctx.restore();
      }

      const stop = rafLoop(() => { if (api.step === 'lab') draw(); });
      api.onCleanup(stop);

      setMode('vbars');
      markKernel('vedges');
      sync();
    },

    reflect(host, api) {
      host.innerHTML = `
        <p class="lead">You just built a hand-designed feature detector. In 1998 that was the state of the art.</p>
        <div class="prose">
          <p>LeNet-5 used exactly this idea to read handwritten digits. Then AlexNet (2012) showed something
          better: <strong>let gradient descent learn the kernels</strong>. The filters in the first layer of a
          trained CNN look remarkably like the ones you just made — Gabor-like edge detectors — but nobody
          wrote them down.</p>
          <ul>
            <li><strong>Weight sharing</strong> — 9 numbers instead of 65,000. Fewer parameters, less overfitting.</li>
            <li><strong>Translation equivariance</strong> — a cat in the corner activates the same filter as a cat in the middle.</li>
            <li><strong>Hierarchy</strong> — stack layers and the receptive field grows. Edges → shapes → objects.</li>
          </ul>
        </div>
        <div class="formula">Conv2d( in_channels=<span class="n">3</span>, out_channels=<span class="n">32</span>, kernel_size=<span class="n">3</span> )
          <small>One layer learns <b>32 different kernels</b>, each 3×3×3. Stack 20 of those layers and you have a
          modern vision backbone.</small>
        </div>
        <div class="codeblock"><span class="c"># the whole idea in one line</span>
conv = nn.<span class="f">Conv2d</span>(<span class="n">3</span>, <span class="n">32</span>, kernel_size=<span class="n">3</span>, padding=<span class="n">1</span>)
features = F.<span class="f">relu</span>(conv(image))     <span class="c"># [B, 32, H, W]</span>

<span class="c"># modern touches you will meet next</span>
<span class="c">#  stride=2      -> downsample as you go</span>
<span class="c">#  padding=1     -> keep the size</span>
<span class="c">#  BatchNorm2d   -> keep activations sane</span>
<span class="c">#  residual      -> add the input back, train very deep</span></div>
        <div class="callout"><span class="ic">👁</span><span><b>Field note.</b> A convolutional filter is a
        <i>local pattern matcher</i>. Attention (next chapter) is a <i>global</i> pattern matcher: instead of
        looking at a 3×3 neighbourhood, every token can look at every other token. Same question — “what is
        here?” — different reach.</span></div>
        <div class="callout tip"><span class="ic">☕</span><span><b>Next:</b> Token Arcade. Words have no pixels.
        So how do you convolve a sentence?</span></div>
      `;
    }
  });
})();
