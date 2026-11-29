/* ============================================================
   nn.js — a tiny real neural network (forward + backprop) and
           the 2-D datasets the labs train on.
   ============================================================ */
'use strict';

const Act = {
  tanh: { f: z => Math.tanh(z), d: (z, a) => 1 - a * a, name: 'tanh' },
  relu: { f: z => z > 0 ? z : 0.02 * z, d: (z, a) => z > 0 ? 1 : 0.02, name: 'relu' },
  sigmoid: { f: z => 1 / (1 + Math.exp(-z)), d: (z, a) => a * (1 - a), name: 'sigmoid' }
};

class MLP {
  constructor(sizes, act = 'tanh', seed = 42) {
    this.sizes = sizes.slice();
    this.actName = act;
    this.act = Act[act] || Act.tanh;
    const rng = mulberry32(seed);
    this.W = []; this.b = []; this.dW = []; this.db = [];
    for (let l = 0; l < sizes.length - 1; l++) {
      const nin = sizes[l], nout = sizes[l + 1];
      const scale = Math.sqrt(2 / nin);
      const W = new Float64Array(nin * nout);
      for (let i = 0; i < W.length; i++) W[i] = (rng() * 2 - 1) * scale;
      this.W.push(W);
      this.b.push(new Float64Array(nout));
      this.dW.push(new Float64Array(nin * nout));
      this.db.push(new Float64Array(nout));
    }
    this.a = []; this.z = [];
    for (let l = 0; l < sizes.length; l++) { this.a.push(new Float64Array(sizes[l])); this.z.push(new Float64Array(sizes[l])); }
    this.L = sizes.length - 1;
    this.steps = 0;
  }

  forward(x) {
    const L = this.L;
    const a0 = this.a[0];
    for (let i = 0; i < this.sizes[0]; i++) a0[i] = x[i];
    for (let l = 0; l < L; l++) {
      const nin = this.sizes[l], nout = this.sizes[l + 1];
      const W = this.W[l], b = this.b[l], ain = this.a[l], zout = this.z[l + 1], aout = this.a[l + 1];
      const last = l === L - 1;
      for (let j = 0; j < nout; j++) {
        let s = b[j];
        for (let i = 0; i < nin; i++) s += ain[i] * W[i * nout + j];
        zout[j] = s;
        aout[j] = last ? 1 / (1 + Math.exp(-s)) : this.act.f(s);
      }
    }
    return this.a[L][0];
  }

  predict(x) { return this.forward(x); }

  zeroGrad() {
    for (let l = 0; l < this.L; l++) { this.dW[l].fill(0); this.db[l].fill(0); }
  }

  backward(y) {
    const L = this.L;
    // output layer: BCE + sigmoid => dz = p - y
    const dzOut = this.z[L];
    dzOut[0] = this.a[L][0] - y;

    for (let l = L - 1; l >= 0; l--) {
      const nin = this.sizes[l], nout = this.sizes[l + 1];
      const ain = this.a[l], dz = this.z[l + 1], W = this.W[l], dW = this.dW[l], db = this.db[l];
      for (let i = 0; i < nin; i++) {
        const ai = ain[i];
        for (let j = 0; j < nout; j++) dW[i * nout + j] += ai * dz[j];
      }
      for (let j = 0; j < nout; j++) db[j] += dz[j];

      if (l > 0) {
        const dzPrev = this.z[l];
        const prevA = this.a[l];
        for (let i = 0; i < nin; i++) {
          let s = 0;
          for (let j = 0; j < nout; j++) s += W[i * nout + j] * dz[j];
          dzPrev[i] = s * this.act.d(this.z[l][i], prevA[i]);
        }
      }
    }
  }

  step(lr, l2 = 0) {
    for (let l = 0; l < this.L; l++) {
      const W = this.W[l], dW = this.dW[l], b = this.b[l], db = this.db[l];
      for (let i = 0; i < W.length; i++) W[i] -= lr * (dW[i] + l2 * W[i]);
      for (let j = 0; j < b.length; j++) b[j] -= lr * db[j];
    }
    this.steps++;
  }

  bce(p, y) {
    p = Math.min(1 - 1e-7, Math.max(1e-7, p));
    return -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
  }

  epoch(points, lr, l2 = 0, shuffle = true) {
    const arr = shuffle ? shuffleInPlace(points.slice()) : points;
    this.zeroGrad();
    let loss = 0;
    for (const pt of arr) {
      const p = this.forward(pt.x);
      loss += this.bce(p, pt.y);
      this.backward(pt.y);
    }
    const n = arr.length || 1;
    // average grads
    for (let l = 0; l < this.L; l++) {
      const dW = this.dW[l], db = this.db[l];
      for (let i = 0; i < dW.length; i++) dW[i] /= n;
      for (let j = 0; j < db.length; j++) db[j] /= n;
    }
    this.step(lr, l2);
    return loss / n;
  }

  lossOn(points) {
    let s = 0;
    for (const pt of points) s += this.bce(this.forward(pt.x), pt.y);
    return s / (points.length || 1);
  }

  accuracy(points) {
    let ok = 0;
    for (const pt of points) {
      const p = this.forward(pt.x);
      if ((p > 0.5 ? 1 : 0) === pt.y) ok++;
    }
    return ok / (points.length || 1);
  }

  paramCount() {
    let n = 0;
    for (let l = 0; l < this.L; l++) n += this.W[l].length + this.b[l].length;
    return n;
  }
}

function shuffleInPlace(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- datasets ---------------- */
const Data = {
  xor(n = 260, noise = 0.18) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      let x = Math.random() * 2 - 1;
      let y = Math.random() * 2 - 1;
      x += (Math.random() - .5) * noise;
      y += (Math.random() - .5) * noise;
      const lab = (x > 0) !== (y > 0) ? 1 : 0;
      pts.push({ x: new Float64Array([x, y]), y: lab });
    }
    return pts;
  },
  moons(n = 280, noise = 0.13) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2;
      const t = Math.random() * Math.PI;
      let x, y;
      if (c === 0) { x = Math.cos(t) * 0.85 - 0.28; y = Math.sin(t) * 0.85 - 0.2; }
      else { x = Math.cos(t + Math.PI) * 0.85 + 0.28; y = Math.sin(t + Math.PI) * 0.85 + 0.2; }
      x += (Math.random() - .5) * noise * 2;
      y += (Math.random() - .5) * noise * 2;
      pts.push({ x: new Float64Array([x, y]), y: c });
    }
    return pts;
  },
  circles(n = 280, noise = 0.1) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2;
      const r = c === 0 ? 0.36 : 0.86;
      const t = Math.random() * Math.PI * 2;
      const rr = r + (Math.random() - .5) * noise * 2;
      pts.push({ x: new Float64Array([Math.cos(t) * rr, Math.sin(t) * rr]), y: c });
    }
    return pts;
  },
  spiral(n = 320, noise = 0.055) {
    const pts = [];
    const per = Math.floor(n / 2);
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < per; i++) {
        const r = i / per;
        const t = 1.75 * (i / per) * Math.PI * 2 + c * Math.PI;
        let x = r * Math.sin(t) + (Math.random() - .5) * noise;
        let y = r * Math.cos(t) + (Math.random() - .5) * noise;
        pts.push({ x: new Float64Array([x, y]), y: c });
      }
    }
    return shuffleInPlace(pts);
  },
  split(pts, frac = 0.7) {
    const a = shuffleInPlace(pts.slice());
    const k = Math.round(a.length * frac);
    return { train: a.slice(0, k), val: a.slice(k) };
  }
};

/* ---------------- decision-boundary rendering ---------------- */
const _boundaryCanvas = document.createElement('canvas');
function boundaryToCanvas(model, res, colA, colB, base) {
  const cv = _boundaryCanvas;
  cv.width = res; cv.height = res;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(res, res);
  const d = img.data;
  const x = new Float64Array(2);
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      x[0] = (i / (res - 1)) * 2 - 1;
      x[1] = ((res - 1 - j) / (res - 1)) * 2 - 1;
      const p = model.forward(x);
      const t = clamp(p, 0, 1);
      const k = (j * res + i) * 4;
      if (base) {
        // confidence shading: full class colour only where the net is sure,
        // fading to the plot background near the 50/50 decision boundary.
        // Avoids the muddy olive you get from mixing teal and amber in RGB.
        const s = Math.pow(Math.abs(t - 0.5) * 2, 0.7);
        const col = t >= 0.5 ? colB : colA;
        d[k] = base[0] + (col[0] - base[0]) * s;
        d[k + 1] = base[1] + (col[1] - base[1]) * s;
        d[k + 2] = base[2] + (col[2] - base[2]) * s;
      } else {
        d[k] = colA[0] + (colB[0] - colA[0]) * t;
        d[k + 1] = colA[1] + (colB[1] - colA[1]) * t;
        d[k + 2] = colA[2] + (colB[2] - colA[2]) * t;
      }
      d[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
