/* ============================================================
   Tutor Animation System — real-time teaching with animated tutor
   Draws explanations like a human teacher: hand writes, gestures, highlights
   while a tutor avatar speaks. One continuous film per chapter.
   ============================================================ */
'use strict';

const TutorAnimation = (() => {
  // ─── Tutor Avatar ──────────────────────────────────────────
  const TUTOR = {
    name: 'Professor Epoch',
    // simple SVG tutor - can be replaced with sprite/three.js model
    svg: `
      <svg viewBox="0 0 200 280" xmlns="http://www.w3.org/2000/svg">
        <!-- Head -->
        <circle cx="100" cy="70" r="50" fill="#e8d5c4" stroke="#c4a88a" stroke-width="2"/>
        <!-- Hair -->
        <path d="M50 30 Q100 0 150 30 Q160 50 150 80 Q100 60 50 80" fill="#4a3728"/>
        <!-- Eyes -->
        <ellipse cx="85" cy="65" rx="8" ry="10" fill="#2d1b12"/>
        <ellipse cx="115" cy="65" rx="8" ry="10" fill="#2d1b12"/>
        <!-- Pupils (animated) -->
        <ellipse cx="87" cy="65" rx="3" ry="5" fill="#fff" class="tutor-pupil-left"/>
        <ellipse cx="117" cy="65" rx="3" ry="5" fill="#fff" class="tutor-pupil-right"/>
        <!-- Eyebrows -->
        <path d="M75 50 Q85 45 95 50" stroke="#4a3728" stroke-width="2" fill="none" class="tutor-brow-left"/>
        <path d="M105 50 Q115 45 125 50" stroke="#4a3728" stroke-width="2" fill="none" class="tutor-brow-right"/>
        <!-- Glasses -->
        <circle cx="85" cy="65" r="14" stroke="#3d2b1f" stroke-width="1.5" fill="none" opacity="0.3"/>
        <circle cx="115" cy="65" r="14" stroke="#3d2b1f" stroke-width="1.5" fill="none" opacity="0.3"/>
        <line x1="99" y1="65" x2="101" y2="65" stroke="#3d2b1f" stroke-width="1.5"/>
        <!-- Nose -->
        <path d="M100 70 Q103 80 100 85" stroke="#c4a88a" stroke-width="1.5" fill="none"/>
        <!-- Mouth (animated for speech) -->
        <ellipse cx="100" cy="95" rx="8" ry="4" fill="#8b5a3c" class="tutor-mouth"/>
        <!-- Body -->
        <path d="M50 130 Q50 180 70 230 Q80 250 100 250 Q120 250 130 230 Q150 180 150 130" fill="#2d4a3d" stroke="#1a3326" stroke-width="2"/>
        <!-- Lab coat -->
        <path d="M65 130 Q70 180 75 230 Q80 240 100 240 Q120 240 125 230 Q130 180 135 130" fill="#f5f5f0" stroke="#d0d0c8" stroke-width="1" fill-opacity="0.9"/>
        <!-- Arms -->
        <path d="M50 140 Q30 160 20 200" stroke="#e8d5c4" stroke-width="18" fill="none" stroke-linecap="round" class="tutor-arm-left"/>
        <path d="M150 140 Q170 160 180 200" stroke="#e8d5c4" stroke-width="18" fill="none" stroke-linecap="round" class="tutor-arm-right"/>
        <!-- Hands -->
        <circle cx="20" cy="200" r="14" fill="#e8d5c4" class="tutor-hand-left"/>
        <circle cx="180" cy="200" r="14" fill="#e8d5c4" class="tutor-hand-right"/>
        <!-- Pointer in right hand -->
        <path d="M180 188 L210 160" stroke="#ffb35c" stroke-width="4" stroke-linecap="round" class="tutor-pointer"/>
      </svg>
    `
  };

  // ─── Drawing Primitives ────────────────────────────────────
  const Draw = {
    // Hand-drawn line with natural variation
    line(ctx, x1, y1, x2, y2, opts = {}) {
      const { color = '#ffb35c', width = 3, roughness = 0.5, handShake = true } = opts;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (handShake && roughness > 0) {
        // Simulate hand tremor with small perpendicular offsets
        const steps = Math.max(5, Math.hypot(x2 - x1, y2 - y1) / 15);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const px = x1 + (x2 - x1) * t;
          const py = y1 + (y2 - y1) * t;
          const perpX = -(y2 - y1) / Math.hypot(x2 - x1, y2 - y1);
          const perpY = (x2 - x1) / Math.hypot(x2 - x1, y2 - y1);
          const shake = (Math.random() - 0.5) * roughness * 3;
          ctx.lineTo(px + perpX * shake, py + perpY * shake);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    },

    // Hand-drawn curve (quadratic bezier with shake)
    curve(ctx, x1, y1, cx, cy, x2, y2, opts = {}) {
      const { color = '#ffb35c', width = 3, roughness = 0.5 } = opts;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const steps = 20;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const mt = 1 - t;
        let px = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
        let py = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
        if (roughness > 0) {
          const angle = Math.atan2(2 * (mt * (cy - y1) + t * (y2 - cy)), 2 * (mt * (cx - x1) + t * (x2 - cx)));
          const perpX = -Math.sin(angle);
          const perpY = Math.cos(angle);
          const shake = (Math.random() - 0.5) * roughness * 2;
          px += perpX * shake;
          py += perpY * shake;
        }
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    },

    // Hand-drawn text (simulated with slight position jitter)
    text(ctx, str, x, y, opts = {}) {
      const { font = '18px "Space Mono", monospace', color = '#f2e9d8', align = 'left', baseline = 'alphabetic', jitter = 0.3 } = opts;
      ctx.save();
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;

      if (jitter > 0) {
        // Draw each character with slight variation
        let cursorX = x;
        for (const ch of str) {
          const chX = cursorX + (Math.random() - 0.5) * jitter;
          const chY = y + (Math.random() - 0.5) * jitter;
          ctx.fillText(ch, chX, chY);
          cursorX += ctx.measureText(ch).width;
        }
      } else {
        ctx.fillText(str, x, y);
      }
      ctx.restore();
    },

    // Circle/ellipse with hand-drawn feel
    circle(ctx, x, y, r, opts = {}) {
      const { color = '#ffb35c', width = 2, fill = null, roughness = 0.4 } = opts;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';

      const steps = 32;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const shake = roughness > 0 ? (Math.random() - 0.5) * roughness * 3 : 0;
        const px = x + Math.cos(angle) * (r + shake);
        const py = y + Math.sin(angle) * (r + shake);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
    },

    // Arrow with hand-drawn head
    arrow(ctx, x1, y1, x2, y2, opts = {}) {
      const { color = '#ffb35c', width = 3, headSize = 12, roughness = 0.5 } = opts;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const hx = x2 - Math.cos(angle) * headSize;
      const hy = y2 - Math.sin(angle) * headSize;

      // Line
      this.line(ctx, x1, y1, hx, hy, { color, width, roughness });

      // Arrowhead
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(hx + Math.cos(angle + 2.5) * headSize, hy + Math.sin(angle + 2.5) * headSize);
      ctx.lineTo(hx + Math.cos(angle - 2.5) * headSize, hy + Math.sin(angle - 2.5) * headSize);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },

    // Highlight box (animated growing)
    highlight(ctx, x, y, w, h, progress, opts = {}) {
      const { color = '#ffb35c', width = 2, cornerRadius = 8 } = opts;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([10, 5]);
      ctx.lineDashOffset = -Date.now() / 30;

      const cw = w * progress;
      const ch = h * progress;
      const cx = x + (w - cw) / 2;
      const cy = y + (h - ch) / 2;

      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, cornerRadius);
      ctx.stroke();
      ctx.restore();
    },

    // Pulse effect for emphasis
    pulse(ctx, x, y, baseR, progress, opts = {}) {
      const { color = '#ffb35c', maxScale = 2.5, alpha = 0.6 } = opts;
      const r = baseR + (maxScale - 1) * baseR * progress;
      const a = alpha * (1 - progress);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  // ─── Chapter Scripts ───────────────────────────────────────
  // Each chapter has a script: scenes with narration, drawing actions, tutor gestures
  const CHAPTERS = {
    neuron: {
      title: 'The Neuron: How One Cell Learns',
      duration: 180, // seconds
      tutorIntro: "Welcome. Today we're looking inside a single neuron — the fundamental unit of deep learning.",
      scenes: [
        {
          id: 'inputs',
          title: 'Inputs Arrive',
          narration: "A neuron receives feature values simultaneously. These are raw measurements — numbers, not concepts. For a house price model, features might be floor area and bedroom count.",
          duration: 25,
          drawings: [
            { t: 0, action: 'drawInputs', params: { x1: 120, y1: 110, x2: 120, y2: 270 } },
            { t: 3, action: 'label', params: { x: 120, y: 90, text: 'x₁ = 2', color: '#ffb35c' } },
            { t: 5, action: 'label', params: { x: 120, y: 295, text: 'x₂ = 1', color: '#ffb35c' } },
            { t: 8, action: 'pulse', params: { x: 120, y: 110, r: 42 } },
            { t: 10, action: 'pulse', params: { x: 120, y: 270, r: 42 } },
            { t: 12, action: 'gesture', params: { hand: 'right', target: 'inputs' } },
          ]
        },
        {
          id: 'weights',
          title: 'Weights Scale Influence',
          narration: "Every input has a weight — a learned multiplier. Positive weights push the sum up, negative push it down. A weight near zero means that input barely matters. These weights are what the neuron learns.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawWires', params: { from: { x: 120, y: 110 }, to: { x: 410, y: 180 }, from2: { x: 120, y: 270 }, to2: { x: 410, y: 180 } } },
            { t: 4, action: 'label', params: { x: 260, y: 145, text: 'w₁ = 3', color: '#5fd3c4' } },
            { t: 6, action: 'label', params: { x: 260, y: 245, text: 'w₂ = -1', color: '#ff6b8a' } },
            { t: 10, action: 'formula', params: { x: 480, y: 140, text: 'w₁x₁ + w₂x₂ = 6 + (-1) = 5', color: '#9b8cff' } },
            { t: 15, action: 'gesture', params: { hand: 'right', target: 'weights' } },
            { t: 18, action: 'highlight', params: { x: 100, y: 80, w: 350, h: 220 } },
          ]
        },
        {
          id: 'bias',
          title: 'Bias Shifts the Threshold',
          narration: "The bias is a trainable offset added after the weighted sum. It lets the neuron shift its decision boundary even when all inputs are zero. Without bias, the boundary must pass through the origin.",
          duration: 25,
          drawings: [
            { t: 0, action: 'drawNeuron', params: { x: 450, y: 180, r: 75 } },
            { t: 3, action: 'label', params: { x: 450, y: 190, text: 'Σ + b', color: '#f2e9d8', align: 'center' } },
            { t: 6, action: 'formula', params: { x: 450, y: 280, text: 'z = 5 + 1 = 6', color: '#ffb35c', align: 'center' } },
            { t: 10, action: 'gesture', params: { hand: 'left', target: 'bias' } },
            { t: 14, action: 'pulse', params: { x: 450, y: 180, r: 75 } },
          ]
        },
        {
          id: 'activation',
          title: 'Activation Creates Output',
          narration: "The activation function transforms the pre-activation value into the final output. Sigmoid squashes to 0-1 for probabilities. ReLU keeps positives, clips negatives. Nonlinearity is essential — without it, stacked layers collapse to one linear transform.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawOutput', params: { x: 800, y: 180, r: 52 } },
            { t: 3, action: 'label', params: { x: 800, y: 190, text: 'σ(z) = 0.997', color: '#b8e986', align: 'center' } },
            { t: 6, action: 'formula', params: { x: 650, y: 80, text: 'σ(z) = 1/(1+e⁻ᶻ)    ReLU(z) = max(0,z)', color: '#9b8cff' } },
            { t: 12, action: 'gesture', params: { hand: 'right', target: 'output' } },
            { t: 15, action: 'drawWire', params: { from: { x: 510, y: 180 }, to: { x: 750, y: 180 } } },
            { t: 20, action: 'highlight', params: { x: 500, y: 80, w: 450, h: 220 } },
          ]
        },
        {
          id: 'xor',
          title: 'The XOR Problem — Why We Need Hidden Layers',
          narration: "A single neuron draws a straight line. But XOR — exclusive or — needs a curved boundary. The red and blue dots can't be separated by one line. The solution: stack neurons. A hidden layer lets the network bend the boundary.",
          duration: 40,
          drawings: [
            { t: 0, action: 'clear', params: {} },
            { t: 1, action: 'drawXOR', params: { points: [[1,1],[1,0],[0,1],[0,0]] } },
            { t: 5, action: 'gesture', params: { hand: 'right', target: 'xor' } },
            { t: 8, action: 'drawLine', params: { x1: 100, y1: 300, x2: 500, y2: 100, color: '#ff6b8a', dashed: true } },
            { t: 12, action: 'label', params: { x: 300, y: 340, text: 'One line fails ✗', color: '#ff6b8a' } },
            { t: 16, action: 'drawHiddenLayer', params: { x: 350, y: 180, count: 2 } },
            { t: 20, action: 'label', params: { x: 350, y: 340, text: 'Hidden layer bends the boundary ✓', color: '#b8e986' } },
            { t: 25, action: 'gesture', params: { hand: 'left', target: 'hidden' } },
          ]
        }
      ],
      check: {
        q: 'A neuron has x₁ = 2, w₁ = 3 and bias b = 1. What is z before activation?',
        a: ['5', '6', '7', '8'],
        correct: 2,
        why: 'z = 3 × 2 + 1 = 7. Activation is applied after the weighted sum.'
      }
    },

    loss: {
      title: 'Loss & Gradient Descent: Learning from Mistakes',
      duration: 180,
      tutorIntro: "How does a model learn? It makes predictions, measures how wrong it is, and adjusts. Let's watch this happen.",
      scenes: [
        {
          id: 'prediction',
          title: 'Make a Prediction',
          narration: "The model uses current weights to predict. We compare with the true target. The difference is the error.",
          duration: 25,
          drawings: [
            { t: 0, action: 'drawAxes', params: { x: 100, y: 300, w: 750, h: 260, xLabel: 'WEIGHT →', yLabel: 'LOSS' } },
            { t: 3, action: 'drawCurve', params: { type: 'parabola', color: '#9b8cff' } },
            { t: 6, action: 'drawBall', params: { x: 240, y: 130, r: 20, color: '#ffb35c' } },
            { t: 8, action: 'label', params: { x: 240, y: 95, text: 'CURRENT PARAMETER', color: '#ffb35c' } },
            { t: 12, action: 'gesture', params: { hand: 'right', target: 'ball' } },
          ]
        },
        {
          id: 'gradient',
          title: 'Read the Slope',
          narration: "The gradient is the derivative — the slope of the loss curve at our position. It points uphill. Gradient descent moves opposite: downhill.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawTangent', params: { atX: 240, color: '#5fd3c4' } },
            { t: 4, action: 'drawArrow', params: { from: { x: 265, y: 145 }, to: { x: 360, y: 205 }, color: '#5fd3c4' } },
            { t: 8, action: 'label', params: { x: 300, y: 120, text: 'GRADIENT →', color: '#5fd3c4' } },
            { t: 12, action: 'formula', params: { x: 400, y: 100, text: 'g = ∂L/∂w = +0.8', color: '#5fd3c4' } },
            { t: 16, action: 'gesture', params: { hand: 'left', target: 'tangent' } },
          ]
        },
        {
          id: 'step',
          title: 'Step Downhill',
          narration: "Gradient descent subtracts a fraction of the gradient. The learning rate η controls step size. Too large overshoots; too small is slow.",
          duration: 30,
          drawings: [
            { t: 0, action: 'animateBall', params: { fromX: 240, toX: 192, duration: 20 } },
            { t: 5, action: 'formula', params: { x: 400, y: 140, text: 'wₜ₊₁ = wₜ - η·g = 2.0 - 0.1×0.8 = 1.92', color: '#b8e986' } },
            { t: 10, action: 'gesture', params: { hand: 'right', target: 'newpos' } },
            { t: 15, action: 'highlight', params: { x: 150, y: 100, w: 500, h: 180 } },
          ]
        },
        {
          id: 'loop',
          title: 'The Training Loop',
          narration: "Repeat: predict → loss → gradient → update. Mini-batches make gradient estimates efficient. The loop converges to lower loss.",
          duration: 30,
          drawings: [
            { t: 0, action: 'animateCurve', params: { showPath: true } },
            { t: 8, action: 'gesture', params: { hand: 'both', target: 'curve' } },
            { t: 12, action: 'formula', params: { x: 400, y: 180, text: 'w ← w - η·∂L/∂w  (repeat)', color: '#f2e9d8' } },
          ]
        }
      ],
      check: {
        q: 'A parameter has a positive gradient. Which way does gradient descent move it?',
        a: ['Increase it', 'Decrease it', 'Delete it', 'Keep it fixed'],
        correct: 1,
        why: 'The update subtracts η × gradient, so a positive gradient decreases the parameter.'
      }
    },

    backprop: {
      title: 'Backpropagation: Sending Credit Backward',
      duration: 180,
      tutorIntro: "When the network is wrong, who's to blame? Backpropagation traces responsibility backward through the chain rule.",
      scenes: [
        {
          id: 'forward',
          title: 'Forward Pass',
          narration: "Inputs flow left to right through layers. Each layer applies weights, biases, activations. The final output is the prediction.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawNetwork', params: { layers: [2, 4, 4, 1] } },
            { t: 5, action: 'animateForward', params: { speed: 1 } },
            { t: 10, action: 'label', params: { x: 480, y: 50, text: 'FORWARD PASS →', color: '#ffb35c' } },
            { t: 15, action: 'gesture', params: { hand: 'right', target: 'forward' } },
          ]
        },
        {
          id: 'loss',
          title: 'Calculate Loss',
          narration: "Compare prediction with target. One scalar loss value measures how poorly the network performed.",
          duration: 20,
          drawings: [
            { t: 0, action: 'drawLoss', params: { target: 1, pred: 0.7 } },
            { t: 5, action: 'formula', params: { x: 800, y: 100, text: 'L = (0.7 - 1)² = 0.09', color: '#ff6b8a' } },
            { t: 10, action: 'gesture', params: { hand: 'left', target: 'loss' } },
          ]
        },
        {
          id: 'chainrule',
          title: 'Apply the Chain Rule',
          narration: "Backprop starts at loss and moves right to left. At each operation, multiply incoming gradient by local derivative. Shared values accumulate gradients from all paths.",
          duration: 50,
          drawings: [
            { t: 0, action: 'animateBackward', params: { speed: 0.8 } },
            { t: 5, action: 'drawBackArrows', params: { color: '#ff6b8a' } },
            { t: 10, action: 'label', params: { x: 480, y: 300, text: '← GRADIENTS / CHAIN RULE', color: '#ff6b8a' } },
            { t: 15, action: 'formula', params: { x: 480, y: 330, text: '∂L/∂w = (∂L/∂a)(∂a/∂z)(∂z/∂w)', color: '#9b8cff' } },
            { t: 25, action: 'gesture', params: { hand: 'right', target: 'backward' } },
            { t: 30, action: 'pulse', params: { x: 780, y: 180, r: 42 } },
          ]
        },
        {
          id: 'update',
          title: 'Update Parameters',
          narration: "After gradients are computed, the optimizer updates weights. Backprop computes gradients; the optimizer uses them. Next forward pass uses updated weights.",
          duration: 30,
          drawings: [
            { t: 0, action: 'animateUpdate', params: {} },
            { t: 10, action: 'formula', params: { x: 480, y: 50, text: 'w ← w - η·∂L/∂w', color: '#b8e986' } },
            { t: 15, action: 'gesture', params: { hand: 'left', target: 'update' } },
          ]
        }
      ],
      check: {
        q: 'Which rule lets gradients pass backward through a chain of operations?',
        a: ['Product rule only', 'Chain rule', 'Bayes rule', 'Pythagorean theorem'],
        correct: 1,
        why: 'The chain rule multiplies local derivatives along the path from loss to each parameter.'
      }
    },

    data: {
      title: 'Train, Validate, Detect Overfitting',
      duration: 160,
      tutorIntro: "A model must generalize — perform well on unseen data. Let's see how to split, diagnose, and fix.",
      scenes: [
        {
          id: 'split',
          title: 'Split Before Training',
          narration: "Separate data into training, validation, and test sets before any fitting. Training teaches. Validation guides choices. Test gives final unbiased estimate.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawDataSplit', params: { train: 0.7, val: 0.15, test: 0.15 } },
            { t: 8, action: 'label', params: { x: 200, y: 100, text: 'TRAIN 70%', color: '#5fd3c4' } },
            { t: 10, action: 'label', params: { x: 500, y: 100, text: 'VAL 15%', color: '#ffb35c' } },
            { t: 12, action: 'label', params: { x: 800, y: 100, text: 'TEST 15%', color: '#9b8cff' } },
            { t: 15, action: 'gesture', params: { hand: 'right', target: 'split' } },
          ]
        },
        {
          id: 'underfit',
          title: 'Underfitting — Too Simple',
          narration: "Underfitting: model too simple or undertrained. Both training and validation error are high. Fix: more capacity, better features, train longer.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawCurves', params: { train: 'high-flat', val: 'high-flat', color: '#ff6b8a' } },
            { t: 8, action: 'label', params: { x: 400, y: 150, text: 'Training: HIGH  Validation: HIGH', color: '#ff6b8a' } },
            { t: 15, action: 'gesture', params: { hand: 'left', target: 'underfit' } },
          ]
        },
        {
          id: 'overfit',
          title: 'Overfitting — Memorizing Noise',
          narration: "Overfitting: training loss keeps dropping but validation loss rises. The model learns training-specific details, not general patterns. Widening gap is the warning.",
          duration: 40,
          drawings: [
            { t: 0, action: 'drawCurves', params: { train: 'falling', val: 'u-shape', colorTrain: '#b8e986', colorVal: '#ff6b8a' } },
            { t: 10, action: 'drawBestLine', params: { x: 480 } },
            { t: 15, action: 'label', params: { x: 480, y: 30, text: 'BEST CHECKPOINT', color: '#ffb35c' } },
            { t: 20, action: 'label', params: { x: 400, y: 150, text: 'Train ↓  Val ↑  → Overfitting', color: '#ffb35c' } },
            { t: 25, action: 'gesture', params: { hand: 'right', target: 'gap' } },
          ]
        },
        {
          id: 'fix',
          title: 'Improve Generalization',
          narration: "Early stopping saves the best checkpoint. Regularization: weight decay, dropout, data augmentation. Choose based on failure pattern.",
          duration: 30,
          drawings: [
            { t: 0, action: 'listFixes', params: { items: ['Early stopping', 'Weight decay', 'Dropout', 'Data augmentation', 'Simpler model'] } },
            { t: 10, action: 'gesture', params: { hand: 'both', target: 'list' } },
          ]
        }
      ],
      check: {
        q: 'Training loss decreases while validation loss increases. What is the likely issue?',
        a: ['Overfitting', 'Underfitting', 'Perfect generalization', 'A larger batch size'],
        correct: 0,
        why: 'The model fits training examples but performs worse on unseen validation data.'
      }
    },

    conv: {
      title: 'Convolution: How a 3×3 Kernel Sees an Image',
      duration: 160,
      tutorIntro: "Images are grids of numbers. Convolution slides a small learned filter across the image to detect patterns anywhere they appear.",
      scenes: [
        {
          id: 'grid',
          title: 'Read Image as Grid',
          narration: "A grayscale image has one intensity per pixel. Color has RGB channels. A convolution operates on local patches — the receptive field.",
          duration: 25,
          drawings: [
            { t: 0, action: 'drawImageGrid', params: { x: 100, y: 65, w: 300, h: 240, grid: true } },
            { t: 5, action: 'highlight', params: { x: 100, y: 65, w: 200, h: 160 } },
            { t: 10, action: 'label', params: { x: 250, y: 335, text: 'INPUT IMAGE', color: '#f2e9d8' } },
            { t: 15, action: 'gesture', params: { hand: 'right', target: 'image' } },
          ]
        },
        {
          id: 'kernel',
          title: 'Place a 3×3 Kernel',
          narration: "A kernel is a 3×3 matrix of learned weights. Place it over a patch. Each weight aligns with one pixel. The same kernel slides — weight sharing reduces parameters.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawKernel', params: { x: 100, y: 65, w: 200, h: 160 } },
            { t: 5, action: 'drawKernelValues', params: { matrix: [[-1,-1,-1],[-1,8,-1],[-1,-1,-1]] } },
            { t: 10, action: 'label', params: { x: 200, y: 48, text: '3 × 3 KERNEL WINDOW', color: '#ffb35c' } },
            { t: 15, action: 'gesture', params: { hand: 'left', target: 'kernel' } },
          ]
        },
        {
          id: 'multiply',
          title: 'Multiply and Sum',
          narration: "Multiply each pixel by the kernel weight above it. Sum the nine products. Add bias, apply activation. This dot product produces one output number.",
          duration: 30,
          drawings: [
            { t: 0, action: 'animateMultiply', params: {} },
            { t: 8, action: 'formula', params: { x: 480, y: 180, text: 'O(i,j) = ΣₘΣₙ I(i+m,j+n) · K(m,n)', color: '#9b8cff' } },
            { t: 15, action: 'gesture', params: { hand: 'right', target: 'compute' } },
          ]
        },
        {
          id: 'featuremap',
          title: 'Slide to Build Feature Map',
          narration: "Move kernel by stride. Repeat at each position. Outputs form a feature map. Many kernels learn different patterns — edges, textures, shapes.",
          duration: 35,
          drawings: [
            { t: 0, action: 'drawFeatureMap', params: { x: 610, y: 85, w: 240, h: 200 } },
            { t: 5, action: 'animateSlide', params: { from: 'kernel', to: 'featuremap' } },
            { t: 15, action: 'label', params: { x: 730, y: 315, text: 'FEATURE MAP', color: '#b8e986' } },
            { t: 20, action: 'highlight', params: { x: 690, y: 152, w: 80, h: 66 } },
            { t: 25, action: 'gesture', params: { hand: 'both', target: 'slide' } },
          ]
        }
      ],
      check: {
        q: 'A 3×3 kernel slides over an image and sums weighted pixel values. What does it produce?',
        a: ['A feature map', 'A label list', 'A learning rate', 'A validation split'],
        correct: 0,
        why: 'Each kernel position produces one response; all responses form a feature map.'
      }
    },

    token: {
      title: 'Attention: How Tokens Choose Context',
      duration: 180,
      tutorIntro: "Words become vectors. Attention lets each token gather info from other tokens using learned queries, keys, and values.",
      scenes: [
        {
          id: 'embedding',
          title: 'Tokens to Vectors',
          narration: "Text breaks into tokens. Each maps to an embedding vector — learned numbers. Positional encoding adds order information.",
          duration: 30,
          drawings: [
            { t: 0, action: 'drawTokens', params: { tokens: ['The', 'cat', 'sat', 'on', 'it'] } },
            { t: 8, action: 'drawEmbeddings', params: { dim: 512 } },
            { t: 15, action: 'label', params: { x: 145, y: 130, text: 'QUERY', color: '#ffb35c' } },
            { t: 18, action: 'gesture', params: { hand: 'right', target: 'tokens' } },
          ]
        },
        {
          id: 'qkv',
          title: 'Query, Key, Value',
          narration: "Learned projections create Q, K, V for each token. Query: what this token seeks. Key: what others offer to match. Value: info to pass along.",
          duration: 35,
          drawings: [
            { t: 0, action: 'drawQKV', params: {} },
            { t: 8, action: 'formula', params: { x: 500, y: 95, text: 'Q = XW_Q   K = XW_K   V = XW_V', color: '#9b8cff' } },
            { t: 15, action: 'gesture', params: { hand: 'left', target: 'qkv' } },
            { t: 20, action: 'highlight', params: { x: 390, y: 130, w: 220, h: 100 } },
          ]
        },
        {
          id: 'attention',
          title: 'Score and Normalize',
          narration: "Compare query with all keys via dot product. Scale by √dₖ, apply softmax. Weights are non-negative and sum to one. Causal mask blocks future tokens.",
          duration: 40,
          drawings: [
            { t: 0, action: 'drawAttention', params: { weights: [0.6, 0.1, 0.15, 0.1, 0.05] } },
            { t: 10, action: 'formula', params: { x: 500, y: 190, text: 'A = softmax(QKᵀ/√dₖ + mask)', color: '#9b8cff' } },
            { t: 18, action: 'label', params: { x: 500, y: 95, text: 'ATTENTION WEIGHTS', color: '#5fd3c4' } },
            { t: 22, action: 'gesture', params: { hand: 'right', target: 'softmax' } },
          ]
        },
        {
          id: 'context',
          title: 'Mix Values into Context',
          narration: "Weighted sum of values creates context-aware representation. Multi-head attention repeats with different projections. Residual connections stabilize deep stacks.",
          duration: 35,
          drawings: [
            { t: 0, action: 'animateContext', params: {} },
            { t: 10, action: 'formula', params: { x: 800, y: 188, text: 'V', color: '#b8e986' } },
            { t: 15, action: 'label', params: { x: 800, y: 265, text: 'CONTEXT', color: '#b8e986' } },
            { t: 20, action: 'gesture', params: { hand: 'both', target: 'output' } },
          ]
        }
      ],
      check: {
        q: 'In attention, what do the softmax weights control?',
        a: ['How values are mixed into context', 'The number of layers', 'The learning rate', 'The vocabulary size'],
        correct: 0,
        why: 'The weights determine how strongly each value contributes to the output.'
      }
    },

    forge: {
      title: 'The Forge: Build and Train a Network',
      duration: 200,
      tutorIntro: "Assemble a network from scratch. Choose architecture, train with discipline, evaluate honestly, then ship.",
      scenes: [
        {
          id: 'problem',
          title: 'Define Problem & Data',
          narration: "Define inputs, targets, metric. Choose architecture for the problem structure. The spiral challenge: two interleaved classes need a curved boundary — one line fails.",
          duration: 40,
          drawings: [
            { t: 0, action: 'drawSpiral', params: {} },
            { t: 8, action: 'drawLine', params: { x1: 100, y1: 300, x2: 500, y2: 100, dashed: true, color: '#ff6b8a' } },
            { t: 12, action: 'label', params: { x: 300, y: 340, text: 'One line fails ✗', color: '#ff6b8a' } },
            { t: 18, action: 'gesture', params: { hand: 'right', target: 'spiral' } },
            { t: 25, action: 'formula', params: { x: 400, y: 50, text: 'Dataset → X, y, metric', color: '#f2e9d8' } },
          ]
        },
        {
          id: 'architecture',
          title: 'Choose Layers & Activations',
          narration: "Hidden layers transform inputs. Nonlinear activations — ReLU, tanh, GELU — let the network model curves. Depth = layers, width = units per layer. More capacity helps but can overfit.",
          duration: 40,
          drawings: [
            { t: 0, action: 'drawNetworkArch', params: { layers: [2, 64, 64, 2] } },
            { t: 8, action: 'formula', params: { x: 465, y: 335, text: 'hₗ = φ(Wₗhₗ₋₁ + bₗ)', color: '#9b8cff' } },
            { t: 15, action: 'label', params: { x: 120, y: 325, text: 'INPUT FEATURES', color: '#f2e9d8' } },
            { t: 18, action: 'label', params: { x: 820, y: 250, text: 'OUTPUT', color: '#b8e986' } },
            { t: 22, action: 'gesture', params: { hand: 'left', target: 'hidden' } },
          ]
        },
        {
          id: 'training',
          title: 'Run the Optimization Loop',
          narration: "For each batch: forward pass → loss → backward → optimizer step. Repeat epochs. Monitor validation. Learning rate controls step size. Weight decay discourages large weights.",
          duration: 50,
          drawings: [
            { t: 0, action: 'animateTraining', params: { epochs: 100 } },
            { t: 10, action: 'formula', params: { x: 480, y: 50, text: 'forward → loss → backward → step()', color: '#5fd3c4' } },
            { t: 20, action: 'drawBoundary', params: { progress: 0.3 } },
            { t: 30, action: 'drawBoundary', params: { progress: 0.6 } },
            { t: 40, action: 'drawBoundary', params: { progress: 1.0 } },
            { t: 45, action: 'gesture', params: { hand: 'right', target: 'boundary' } },
          ]
        },
        {
          id: 'evaluate',
          title: 'Evaluate Before Shipping',
          narration: "Don't judge by training accuracy alone. Evaluate on held-out data. Inspect errors. Compare with baseline. Save model, preprocessing, dependencies, limitations.",
          duration: 35,
          drawings: [
            { t: 0, action: 'drawEvaluation', params: { accuracy: 0.95 } },
            { t: 8, action: 'formula', params: { x: 480, y: 50, text: 'Generalization = performance on unseen data', color: '#b8e986' } },
            { t: 15, action: 'gesture', params: { hand: 'both', target: 'final' } },
          ]
        }
      ],
      check: {
        q: 'Why does a deep network need nonlinear activation functions?',
        a: ['To model nonlinear patterns', 'To remove the loss function', 'To guarantee 100% accuracy', 'To avoid training data'],
        correct: 0,
        why: 'Without nonlinear activations, stacked linear layers collapse into one linear transformation.'
      }
    }
  };

  // ─── Main Player Class ─────────────────────────────────────
  class TutorPlayer {
    constructor(container, chapterId, options = {}) {
      this.container = container;
      this.chapterId = chapterId;
      this.chapter = CHAPTERS[chapterId];
      this.options = {
        autoplay: options.autoplay !== false,
        showTutor: options.showTutor !== false,
        showDrawings: options.showDrawings !== false,
        speed: options.speed || 1,
        onComplete: options.onComplete,
        onCheck: options.onCheck,
        ...options
      };

      this.canvas = null;
      this.ctx = null;
      this.tutorEl = null;
      this.currentScene = 0;
      this.sceneTime = 0;
      this.totalTime = 0;
      this.playing = false;
      this.animations = [];
      this.drawingState = {};
      this.startTime = 0;
      this.lastFrameTime = 0;
      this.rafId = null;

      this.init();
    }

    init() {
      if (!this.chapter) {
        console.error('Chapter not found:', this.chapterId);
        return;
      }

      this.buildUI();
      this.setupCanvas();
      this.bindEvents();
      this.precomputeTimings();

      if (this.options.autoplay) {
        this.play();
      }
    }

    buildUI() {
      const ch = this.chapter;
      this.container.innerHTML = '';

      // Main wrapper
      this.wrapper = document.createElement('div');
      this.wrapper.className = 'tutor-player';
      this.wrapper.style.cssText = `
        display: grid;
        grid-template-columns: 1fr 320px;
        gap: 1rem;
        height: 100%;
        max-width: 1400px;
        margin: 0 auto;
        background: linear-gradient(180deg, #17151f, #100e17);
        border: 1px solid var(--line2, #3a3548);
        border-radius: 16px;
        overflow: hidden;
        font-family: var(--f-mono, "Space Mono", monospace);
      `;

      // Left: Canvas area
      this.canvasArea = document.createElement('div');
      this.canvasArea.className = 'tutor-canvas-area';
      this.canvasArea.style.cssText = `
        position: relative;
        background: #0a0910;
        display: flex;
        flex-direction: column;
      `;

      // Canvas for drawings
      this.canvas = document.createElement('canvas');
      this.canvas.style.cssText = `
        width: 100%;
        height: 100%;
        display: block;
      `;
      this.canvasArea.appendChild(this.canvas);

      // Progress bar
      this.progressBar = document.createElement('div');
      this.progressBar.style.cssText = `
        height: 4px;
        background: var(--line2, #3a3548);
        position: relative;
      `;
      this.progressFill = document.createElement('div');
      this.progressFill.style.cssText = `
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #ffb35c, #5fd3c4);
        transition: width 0.1s linear;
      `;
      this.progressBar.appendChild(this.progressFill);
      this.canvasArea.appendChild(this.progressBar);

      // Right: Tutor + Controls
      this.sidebar = document.createElement('div');
      this.sidebar.className = 'tutor-sidebar';
      this.sidebar.style.cssText = `
        display: flex;
        flex-direction: column;
        padding: 1.5rem;
        overflow-y: auto;
        background: rgba(16, 14, 23, 0.8);
        border-left: 1px solid var(--line2, #3a3548);
      `;

      // Tutor avatar
      if (this.options.showTutor) {
        this.tutorEl = document.createElement('div');
        this.tutorEl.className = 'tutor-avatar';
        this.tutorEl.innerHTML = TUTOR.svg;
        this.tutorEl.style.cssText = `
          width: 100%;
          max-width: 280px;
          margin: 0 auto 1.5rem;
          filter: drop-shadow(0 8px 24px rgba(0,0,0,0.4));
        `;
        this.sidebar.appendChild(this.tutorEl);
      }

      // Scene info
      this.sceneInfo = document.createElement('div');
      this.sceneInfo.className = 'tutor-scene-info';
      this.sceneInfo.style.cssText = `
        margin-bottom: 1.5rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid var(--line2, #3a3548);
      `;
      this.sidebar.appendChild(this.sceneInfo);

      // Narration text (what tutor says)
      this.narrationEl = document.createElement('div');
      this.narrationEl.className = 'tutor-narration';
      this.narrationEl.style.cssText = `
        font-family: var(--f-sans, system-ui, sans-serif);
        font-size: 0.95rem;
        line-height: 1.7;
        color: #f2e9d8;
        margin-bottom: 1.5rem;
        padding: 1rem;
        background: rgba(255, 179, 92, 0.05);
        border-radius: 8px;
        border-left: 3px solid #ffb35c;
      `;
      this.sidebar.appendChild(this.narrationEl);

      // Controls
      this.controls = document.createElement('div');
      this.controls.className = 'tutor-controls';
      this.controls.style.cssText = `
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-top: auto;
      `;

      const btnStyle = `
        padding: 0.6rem 1rem;
        font-family: var(--f-mono, monospace);
        font-size: 0.8rem;
        border: 1px solid var(--line2, #3a3548);
        border-radius: 6px;
        background: rgba(255,255,255,0.03);
        color: #f2e9d8;
        cursor: pointer;
        transition: all 0.15s ease;
      `;

      this.btnPlay = this.createBtn('▶ Play', btnStyle, () => this.play());
      this.btnPause = this.createBtn('❚❚ Pause', btnStyle, () => this.pause());
      this.btnPrev = this.createBtn('← Prev', btnStyle, () => this.prevScene());
      this.btnNext = this.createBtn('Next →', btnStyle, () => this.nextScene());
      this.btnReplay = this.createBtn('↺ Replay', btnStyle, () => this.replay());
      this.btnSpeed = this.createBtn('1× Speed', btnStyle, () => this.cycleSpeed());

      this.controls.append(this.btnPlay, this.btnPause, this.btnPrev, this.btnNext, this.btnReplay, this.btnSpeed);
      this.sidebar.appendChild(this.controls);

      // Knowledge check (appears at end)
      this.checkEl = document.createElement('div');
      this.checkEl.className = 'tutor-check hidden';
      this.checkEl.style.cssText = `
        margin-top: 1.5rem;
        padding: 1.5rem;
        background: rgba(155, 140, 255, 0.05);
        border-radius: 12px;
        border: 1px solid rgba(155, 140, 255, 0.2);
      `;
      this.sidebar.appendChild(this.checkEl);

      this.wrapper.appendChild(this.canvasArea);
      this.wrapper.appendChild(this.sidebar);
      this.container.appendChild(this.wrapper);

      // Initial render
      this.resize();
      this.updateSceneUI();
    }

    createBtn(text, style, onClick) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = text;
      btn.style.cssText = style;
      btn.addEventListener('click', onClick);
      btn.addEventListener('mouseenter', () => btn.style.background = 'rgba(255,179,92,0.15)');
      btn.addEventListener('mouseleave', () => btn.style.background = 'rgba(255,255,255,0.03)');
      return btn;
    }

    setupCanvas() {
      this.ctx = this.canvas.getContext('2d');
      // Defer initial resize until the container is visible
      this.resize();
      window.addEventListener('resize', () => this.resize());
      // Also listen for visibility changes
      const observer = new ResizeObserver(() => this.resize());
      observer.observe(this.canvasArea);
      this._resizeObserver = observer;
    }

    resize() {
      const rect = this.canvasArea.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return; // Container hidden, skip
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.canvas.style.width = rect.width + 'px';
      this.canvas.style.height = rect.height + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.canvasWidth = rect.width;
      this.canvasHeight = rect.height;
    }

    bindEvents() {
      // Keyboard controls
      this.keyHandler = (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        switch (e.code) {
          case 'Space': e.preventDefault(); this.playing ? this.pause() : this.play(); break;
          case 'ArrowLeft': this.prevScene(); break;
          case 'ArrowRight': this.nextScene(); break;
          case 'KeyR': this.replay(); break;
        }
      };
      document.addEventListener('keydown', this.keyHandler);
    }

    precomputeTimings() {
      let total = 0;
      this.chapter.scenes.forEach((scene, i) => {
        scene.startTime = total;
        scene.endTime = total + scene.duration;
        total = scene.endTime;
      });
      this.totalTime = total;
    }

    play() {
      if (this.playing) return;
      this.playing = true;
      this.startTime = performance.now() - this.sceneTime * 1000;
      this.lastFrameTime = this.startTime;
      this.btnPlay.disabled = true;
      this.btnPause.disabled = false;
      this.animate();
    }

    pause() {
      this.playing = false;
      this.btnPlay.disabled = false;
      this.btnPause.disabled = true;
      if (this.rafId) cancelAnimationFrame(this.rafId);
    }

    replay() {
      this.currentScene = 0;
      this.sceneTime = 0;
      this.drawingState = {};
      this.animations = [];
      this.updateSceneUI();
      this.render();
      if (this.playing) {
        this.startTime = performance.now();
      }
    }

    prevScene() {
      if (this.currentScene > 0) {
        this.currentScene--;
        this.sceneTime = this.chapter.scenes[this.currentScene].startTime;
        this.drawingState = {};
        this.animations = [];
        this.updateSceneUI();
        this.render();
      }
    }

    nextScene() {
      if (this.currentScene < this.chapter.scenes.length - 1) {
        this.currentScene++;
        this.sceneTime = this.chapter.scenes[this.currentScene].startTime;
        this.drawingState = {};
        this.animations = [];
        this.updateSceneUI();
        this.render();
      }
    }

    cycleSpeed() {
      const speeds = [0.5, 1, 1.5, 2];
      const idx = speeds.indexOf(this.options.speed);
      this.options.speed = speeds[(idx + 1) % speeds.length];
      this.btnSpeed.textContent = this.options.speed + '× Speed';
    }

    animate() {
      // Ensure canvas is sized (in case pane was hidden)
      if (this.canvasWidth === 0 || this.canvasHeight === 0) {
        this.resize();
      }
      const now = performance.now();
      const dt = (now - this.lastFrameTime) / 1000 * this.options.speed;
      this.lastFrameTime = now;

      this.sceneTime += dt;

      // Check scene transition
      const scene = this.chapter.scenes[this.currentScene];
      if (this.sceneTime >= scene.endTime && this.currentScene < this.chapter.scenes.length - 1) {
        this.currentScene++;
        this.sceneTime = scene.endTime;
        this.drawingState = {};
        this.animations = [];
        this.updateSceneUI();
      }

      // End of film
      if (this.sceneTime >= this.totalTime) {
        this.sceneTime = this.totalTime;
        this.playing = false;
        this.showKnowledgeCheck();
        this.options.onComplete?.(this.chapterId);
      }

      this.updateProgress();
      this.render();

      if (this.playing) {
        this.rafId = requestAnimationFrame(() => this.animate());
      }
    }

    updateProgress() {
      const pct = (this.sceneTime / this.totalTime) * 100;
      this.progressFill.style.width = pct + '%';
    }

    updateSceneUI() {
      const scene = this.chapter.scenes[this.currentScene];
      const ch = this.chapter;

      // Scene info
      this.sceneInfo.innerHTML = `
        <span style="font-size:0.7rem;color:#5fd3c4;text-transform:uppercase;letter-spacing:.1em;">${ch.title}</span>
        <h3 style="margin:0.5rem 0;font-family:var(--f-display);font-size:1.1rem;color:#f2e9d8;">${scene.title}</h3>
        <div style="font-size:0.75rem;color:#888;margin-top:0.5rem;">
          Scene ${this.currentScene + 1} / ${ch.scenes.length} · ${Math.round(scene.duration)}s
        </div>
      `;

      // Narration
      this.narrationEl.textContent = scene.narration;

      // Tutor animation
      this.animateTutor(scene);
    }

    animateTutor(scene) {
      if (!this.tutorEl) return;

      // Eye movement - look at drawing targets
      const drawings = scene.drawings || [];
      const currentDrawing = drawings.find(d => d.t <= (this.sceneTime - scene.startTime) + 0.5);

      if (currentDrawing && currentDrawing.params) {
        // Animate tutor gaze toward drawing area
        const pupils = this.tutorEl.querySelectorAll('.tutor-pupil-left, .tutor-pupil-right');
        const brows = this.tutorEl.querySelectorAll('.tutor-brow-left, .tutor-brow-right');

        // Simple gaze animation based on target
        if (currentDrawing.params.x !== undefined) {
          const targetX = currentDrawing.params.x / this.canvasWidth; // 0-1
          pupils.forEach(p => {
            p.style.transform = `translateX(${(targetX - 0.5) * 4}px)`;
          });
        }

        // Brow raise for emphasis
        if (currentDrawing.action === 'gesture') {
          brows.forEach(b => b.style.transform = 'translateY(-3px)');
          setTimeout(() => brows.forEach(b => b.style.transform = ''), 1000);
        }

        // Hand gesture
        if (currentDrawing.action === 'gesture') {
          const hand = currentDrawing.params.hand;
          const handEl = this.tutorEl.querySelector(`.tutor-hand-${hand}`);
          const armEl = this.tutorEl.querySelector(`.tutor-arm-${hand}`);
          if (handEl) {
            handEl.style.transform = 'scale(1.2)';
            armEl.style.transform = 'translateY(-10px)';
            setTimeout(() => {
              handEl.style.transform = '';
              armEl.style.transform = '';
            }, 1500);
          }
        }

        // Mouth movement for speech (simple)
        const mouth = this.tutorEl.querySelector('.tutor-mouth');
        if (mouth && this.playing) {
          mouth.style.transform = `scaleY(${0.5 + Math.sin(Date.now() / 80) * 0.3})`;
        }
      }
    }

    render() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const w = this.canvasWidth;
      const h = this.canvasHeight;

      // Clear
      ctx.fillStyle = '#0a0910';
      ctx.fillRect(0, 0, w, h);

      // Get current scene
      const scene = this.chapter.scenes[this.currentScene];
      const sceneLocalTime = this.sceneTime - scene.startTime;

      // Process drawings for this scene
      const drawings = scene.drawings || [];
      drawings.forEach(d => {
        if (d.t <= sceneLocalTime) {
          const progress = Math.min(1, (sceneLocalTime - d.t) / (d.duration || 2));
          this.executeDrawing(d.action, d.params, progress);
        }
      });

      // Render ongoing animations
      this.animations.forEach((anim, i) => {
        anim.progress = Math.min(1, anim.progress + (1 / 60) / (anim.duration || 1));
        this.renderAnimation(anim);
        if (anim.progress >= 1) this.animations.splice(i, 1);
      });
    }

    executeDrawing(action, params, progress) {
      const ctx = this.ctx;
      const w = this.canvasWidth;
      const h = this.canvasHeight;

      // Scale coordinates to canvas
      const scaleX = w / 960;
      const scaleY = h / 360;
      const sx = (x) => x * scaleX;
      const sy = (y) => y * scaleY;

      switch (action) {
        case 'drawInputs':
          // Two input circles
          Draw.circle(ctx, sx(params.x1), sy(params.y1), 42 * scaleX, { color: '#ffb35c', width: 2 });
          Draw.circle(ctx, sx(params.x2), sy(params.y2), 42 * scaleX, { color: '#ffb35c', width: 2 });
          Draw.text(ctx, 'x₁', sx(params.x1), sy(params.y1) + 6, { font: '16px monospace', color: '#ffb35c', align: 'center' });
          Draw.text(ctx, 'x₂', sx(params.x2), sy(params.y2) + 6, { font: '16px monospace', color: '#ffb35c', align: 'center' });
          break;

        case 'drawWires':
          Draw.line(ctx, sx(params.from.x), sy(params.from.y), sx(params.to.x), sy(params.to.y), { color: '#5fd3c4', width: 2, roughness: 0.3 });
          Draw.line(ctx, sx(params.from2.x), sy(params.from2.y), sx(params.to2.x), sy(params.to2.y), { color: '#ff6b8a', width: 2, roughness: 0.3 });
          break;

        case 'drawNeuron':
          Draw.circle(ctx, sx(params.x), sy(params.y), params.r * scaleX, { color: '#9b8cff', width: 2 });
          break;

        case 'drawOutput':
          Draw.circle(ctx, sx(params.x), sy(params.y), params.r * scaleX, { color: '#b8e986', width: 2 });
          break;

        case 'drawWire':
          Draw.line(ctx, sx(params.from.x), sy(params.from.y), sx(params.to.x), sy(params.to.y), { color: '#b8e986', width: 2 });
          break;

        case 'drawXOR':
          const points = params.points;
          points.forEach((p, i) => {
            const x = sx(100 + p[0] * 200);
            const y = sy(100 + p[1] * 200);
            const color = (p[0] !== p[1]) ? '#ff6b8a' : '#5fd3c4';
            Draw.circle(ctx, x, y, 12 * scaleX, { color, fill: color + '40' });
          });
          Draw.text(ctx, 'XOR: red dots cannot be separated by one line', sx(300), sy(340), { color: '#ff6b8a', align: 'center' });
          break;

        case 'drawLine':
          Draw.line(ctx, sx(params.x1), sy(params.y1), sx(params.x2), sy(params.y2), {
            color: params.color || '#ffb35c',
            width: params.width || 2,
            roughness: 0.2
          });
          if (params.dashed) {
            ctx.setLineDash([10, 5]);
          }
          break;

        case 'drawHiddenLayer':
          // Draw 2 hidden neurons
          for (let i = 0; i < params.count; i++) {
            const x = sx(params.x);
            const y = sy(params.y + (i - 0.5) * 80);
            Draw.circle(ctx, x, y, 30 * scaleX, { color: '#9b8cff', fill: '#9b8cff20' });
            // Wires from inputs
            Draw.line(ctx, sx(120), sy(110), x, y, { color: '#5fd3c4', width: 1.5, roughness: 0.3 });
            Draw.line(ctx, sx(120), sy(270), x, y, { color: '#ff6b8a', width: 1.5, roughness: 0.3 });
            // Wire to output
            Draw.line(ctx, x, y, sx(800), sy(180), { color: '#b8e986', width: 1.5, roughness: 0.3 });
          }
          break;

        case 'drawAxes':
          Draw.line(ctx, sx(params.x), sy(params.y), sx(params.x), sy(params.y - params.h), { color: '#555', width: 1 });
          Draw.line(ctx, sx(params.x), sy(params.y), sx(params.x + params.w), sy(params.y), { color: '#555', width: 1 });
          Draw.text(ctx, params.xLabel, sx(params.x + params.w - 100), sy(params.y + 30), { color: '#888', font: '12px monospace' });
          Draw.text(ctx, params.yLabel, sx(params.x + 20), sy(params.y - params.h + 20), { color: '#888', font: '12px monospace' });
          break;

        case 'drawCurve':
          // Parabolic loss curve
          const cx = sx(params.x + 100);
          const cy = sy(params.y - 50);
          ctx.beginPath();
          ctx.strokeStyle = params.color;
          ctx.lineWidth = 3;
          for (let i = 0; i <= 50; i++) {
            const t = i / 50;
            const px = sx(params.x + 100 + t * 600);
            const py = sy(params.y - 50 + 200 * (t - 0.5) * (t - 0.5));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          break;

        case 'drawBall':
          Draw.circle(ctx, sx(params.x), sy(params.y), params.r * scaleX, { color: params.color, fill: params.color + '40' });
          // Pulse animation
          this.animations.push({ type: 'pulse', x: sx(params.x), y: sy(params.y), r: params.r * scaleX, color: params.color, progress: 0, duration: 2, loop: true });
          break;

        case 'drawTangent':
          // Tangent line at ball position
          const tx = sx(params.atX);
          const ty = sy(params.y - 50 + 200 * ((params.atX - sx(params.x)) / (sx(params.x + 700) - sx(params.x)) - 0.5) * 2);
          const slope = 2 * 200 * (((params.atX - sx(params.x)) / (sx(params.x + 700) - sx(params.x))) - 0.5) * (1 / (sx(params.x + 700) - sx(params.x))) * (h / 360) / (w / 960);
          const len = 150;
          Draw.line(ctx, tx - len, ty - slope * len, tx + len, ty + slope * len, { color: params.color, width: 2, roughness: 0.2 });
          break;

        case 'drawArrow':
          Draw.arrow(ctx, sx(params.from.x), sy(params.from.y), sx(params.to.x), sy(params.to.y), { color: params.color, width: 2 });
          break;

        case 'animateBall':
          this.animations.push({
            type: 'moveBall',
            fromX: sx(params.fromX), toX: sx(params.toX),
            y: sy(130), r: 20 * scaleX, color: '#ffb35c',
            progress: 0, duration: params.duration / 1000
          });
          break;

        case 'animateCurve':
          this.animations.push({ type: 'traceCurve', progress: 0, duration: 5 });
          break;

        case 'drawNetwork':
          // Simple network diagram
          const layerX = [120, 350, 580, 810];
          const layerSizes = params.layers;
          layerX.forEach((lx, li) => {
            const count = layerSizes[li];
            const spacing = 60;
            const startY = 180 - (count - 1) * spacing / 2;
            for (let n = 0; n < count; n++) {
              const x = sx(lx);
              const y = sy(startY + n * spacing);
              const r = 20 * scaleX;
              let color = '#9b8cff';
              if (li === 0) color = '#ffb35c';
              if (li === layerSizes.length - 1) color = '#b8e986';
              Draw.circle(ctx, x, y, r, { color, fill: color + '20' });
              if (li > 0) {
                // Wires from previous layer
                const prevCount = layerSizes[li - 1];
                const prevStartY = 180 - (prevCount - 1) * spacing / 2;
                for (let pn = 0; pn < prevCount; pn++) {
                  const px = sx(layerX[li - 1]);
                  const py = sy(prevStartY + pn * spacing);
                  Draw.line(ctx, px, py, x, y, { color: color + '60', width: 0.5, roughness: 0.2 });
                }
              }
            }
          });
          break;

        case 'animateForward':
          this.animations.push({ type: 'forwardPass', layers: params.layers, layerX, progress: 0, duration: 4, speed: params.speed });
          break;

        case 'drawLoss':
          Draw.text(ctx, `Target: ${params.target}`, sx(800), sy(100), { color: '#5fd3c4', align: 'right' });
          Draw.text(ctx, `Prediction: ${params.pred}`, sx(800), sy(130), { color: '#ff6b8a', align: 'right' });
          Draw.text(ctx, `Error: ${(params.pred - params.target).toFixed(2)}`, sx(800), sy(160), { color: '#ffb35c', align: 'right' });
          break;

        case 'drawBackArrows':
          // Backward arrows
          layerX.slice().reverse().forEach((lx, li) => {
            if (li < layerX.length - 1) {
              const x1 = sx(lx + 20);
              const x2 = sx(layerX[layerX.length - li - 1] - 20);
              Draw.arrow(ctx, x1, sy(180), x2, sy(180), { color: params.color, width: 2, headSize: 10 });
            }
          });
          break;

        case 'animateBackward':
          this.animations.push({ type: 'backwardPass', layerX, progress: 0, duration: 5, speed: params.speed });
          break;

        case 'animateUpdate':
          this.animations.push({ type: 'weightUpdate', progress: 0, duration: 2 });
          break;

        case 'drawDataSplit':
          const totalW = 700;
          const trainW = totalW * params.train;
          const valW = totalW * params.val;
          const testW = totalW * params.test;
          let cx2 = sx(130);
          Draw.circle(ctx, cx2 + trainW/2, sy(100), 40, { color: '#5fd3c4', fill: '#5fd3c440' });
          Draw.circle(ctx, cx2 + trainW + valW/2, sy(100), 40, { color: '#ffb35c', fill: '#ffb35c40' });
          Draw.circle(ctx, cx2 + trainW + valW + testW/2, sy(100), 40, { color: '#9b8cff', fill: '#9b8cff40' });
          Draw.arrow(ctx, cx2, sy(100), cx2 + trainW, sy(100), { color: '#5fd3c4' });
          Draw.arrow(ctx, cx2 + trainW, sy(100), cx2 + trainW + valW, sy(100), { color: '#ffb35c' });
          Draw.arrow(ctx, cx2 + trainW + valW, sy(100), cx2 + trainW + valW + testW, sy(100), { color: '#9b8cff' });
          break;

        case 'drawCurves':
          // Draw training/validation curves
          ctx.beginPath();
          ctx.strokeStyle = params.colorTrain || params.color;
          ctx.lineWidth = 3;
          for (let i = 0; i <= 50; i++) {
            const t = i / 50;
            const px = sx(130 + t * 690);
            let py;
            if (params.train === 'high-flat') py = sy(70 + 180);
            else if (params.train === 'falling') py = sy(70 + 180 * (1 - t * 0.8));
            else py = sy(70 + 180 * (1 - t));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.beginPath();
          ctx.strokeStyle = params.colorVal || '#ff6b8a';
          ctx.lineWidth = 3;
          for (let i = 0; i <= 50; i++) {
            const t = i / 50;
            const px = sx(130 + t * 690);
            let py;
            if (params.val === 'high-flat') py = sy(70 + 180);
            else if (params.val === 'u-shape') py = sy(70 + 180 * (0.5 + (t - 0.5) * (t - 0.5) * 4));
            else py = sy(70 + 180 * (1 - t));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          break;

        case 'drawBestLine':
          Draw.line(ctx, sx(params.x), sy(45), sx(params.x), sy(300), { color: '#ffb35c', width: 2 });
          break;

        case 'listFixes':
          params.items.forEach((item, i) => {
            Draw.text(ctx, `✓ ${item}`, sx(200), sy(100 + i * 40), { color: '#b8e986', font: '16px monospace' });
          });
          break;

        case 'drawImageGrid':
          // Image grid
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 1;
          for (let i = 0; i <= 10; i++) {
            const x = sx(params.x + i * 30);
            const y = sy(params.y + i * 24);
            ctx.beginPath(); ctx.moveTo(x, sy(params.y)); ctx.lineTo(x, sy(params.y + params.h)); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(sx(params.x), y); ctx.lineTo(sx(params.x + params.w), y); ctx.stroke();
          }
          // Random pixel intensities
          for (let gy = 0; gy < 10; gy++) {
            for (let gx = 0; gx < 10; gx++) {
              const alpha = 0.1 + Math.random() * 0.4;
              ctx.fillStyle = `rgba(242,233,216,${alpha})`;
              ctx.fillRect(sx(params.x + gx * 30 + 2), sy(params.y + gy * 24 + 2), 26, 22);
            }
          }
          break;

        case 'highlight':
          Draw.highlight(ctx, sx(params.x), sy(params.y), params.w * scaleX, params.h * scaleY, progress, { color: params.color || '#ffb35c' });
          break;

        case 'drawKernel':
          // Kernel window
          ctx.strokeStyle = params.color || '#ffb35c';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 4]);
          ctx.strokeRect(sx(params.x), sy(params.y), params.w * scaleX, params.h * scaleY);
          ctx.setLineDash([]);
          break;

        case 'drawKernelValues':
          const km = params.matrix;
          km.forEach((row, ry) => {
            row.forEach((val, rx) => {
              const x = sx(110 + rx * 66);
              const y = sy(85 + ry * 53);
              const color = val > 0 ? '#b8e986' : '#ff6b8a';
              Draw.text(ctx, val.toString(), x, y, { color, font: '20px monospace', align: 'center' });
            });
          });
          break;

        case 'animateMultiply':
          this.animations.push({ type: 'multiplyAnim', progress: 0, duration: 3 });
          break;

        case 'drawFeatureMap':
          // Feature map grid
          ctx.strokeStyle = '#444';
          ctx.lineWidth = 1;
          for (let i = 0; i <= 8; i++) {
            const x = sx(params.x + i * 30);
            const y = sy(params.y + i * 25);
            ctx.beginPath(); ctx.moveTo(x, sy(params.y)); ctx.lineTo(x, sy(params.y + params.h)); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(sx(params.x), y); ctx.lineTo(sx(params.x + params.w), y); ctx.stroke();
          }
          // Highlighted response
          this.animations.push({ type: 'featureResponse', x: sx(690), y: sy(152), w: 80 * scaleX, h: 66 * scaleY, progress: 0, duration: 4 });
          break;

        case 'animateSlide':
          this.animations.push({ type: 'kernelSlide', fromX: sx(100), toX: sx(610), y: sy(85), progress: 0, duration: 4 });
          break;

        case 'drawTokens':
          params.tokens.forEach((tok, i) => {
            const x = sx(70);
            const y = sy(85 + i * 120);
            Draw.circle(ctx, x + 75, y + 36, 40 * scaleX, { color: '#ffb35c', fill: '#ffb35c20' });
            Draw.text(ctx, tok, x + 75, y + 40, { color: '#f2e9d8', font: '14px monospace', align: 'center' });
            if (i === 1) {
              // Focus token
              ctx.strokeStyle = '#ffb35c';
              ctx.lineWidth = 3;
              ctx.strokeRect(sx(70), y, 150, 72);
            }
          });
          break;

        case 'drawEmbeddings':
          Draw.text(ctx, `Embedding dim: ${params.dim}`, sx(250), sy(130), { color: '#9b8cff' });
          break;

        case 'drawQKV':
          // Query box
          Draw.circle(ctx, sx(145), sy(130), 50 * scaleX, { color: '#ffb35c', fill: '#ffb35c20' });
          Draw.text(ctx, 'Q', sx(145), sy(135), { color: '#ffb35c', font: '18px monospace', align: 'center' });
          // Keys
          Draw.text(ctx, 'K₁  K₂  K₃  K₄  K₅', sx(145), sy(250), { color: '#5fd3c4', font: '14px monospace', align: 'center' });
          // Wires
          Draw.line(ctx, sx(220), sy(130), sx(390), sy(180), { color: '#9b8cff', width: 2 });
          Draw.line(ctx, sx(220), sy(240), sx(390), sy(180), { color: '#9b8cff', width: 2 });
          // Softmax box
          Draw.circle(ctx, sx(500), sy(180), 60 * scaleX, { color: '#5fd3c4', fill: '#5fd3c420' });
          Draw.text(ctx, 'softmax', sx(500), sy(185), { color: '#5fd3c4', font: '12px monospace', align: 'center' });
          // Output
          Draw.circle(ctx, sx(800), sy(180), 52 * scaleX, { color: '#b8e986', fill: '#b8e98620' });
          Draw.text(ctx, 'V', sx(800), sy(188), { color: '#b8e986', font: '18px monospace', align: 'center' });
          break;

        case 'drawAttention':
          params.weights.forEach((w, i) => {
            const x = sx(145);
            const y = sy(200 + i * 24);
            const barW = w * 300 * scaleX;
            ctx.fillStyle = `rgba(95,211,196,${0.3 + w * 0.7})`;
            ctx.fillRect(x, y - 8, barW, 16);
            Draw.text(ctx, `${(w*100).toFixed(0)}%`, x + barW + 10, y + 4, { color: '#5fd3c4', font: '12px monospace' });
          });
          break;

        case 'animateContext':
          this.animations.push({ type: 'contextMix', progress: 0, duration: 3 });
          break;

        case 'drawSpiral':
          // Two interleaved spirals
          const cx3 = sx(400), cy3 = sy(200);
          for (let arm = 0; arm < 2; arm++) {
            ctx.beginPath();
            ctx.strokeStyle = arm === 0 ? '#ff6b8a' : '#5fd3c4';
            ctx.lineWidth = 2;
            for (let i = 0; i < 100; i++) {
              const t = i / 100 * 4 * Math.PI;
              const r = t * 20;
              const x = cx3 + Math.cos(t + arm * Math.PI) * r;
              const y = cy3 + Math.sin(t + arm * Math.PI) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          break;

        case 'drawNetworkArch':
          const archX = [120, 350, 580, 820];
          const archSizes = params.layers;
          archX.forEach((lx, li) => {
            const count = archSizes[li];
            const spacing = count > 10 ? 10 : 40;
            const startY = 180 - (count - 1) * spacing / 2;
            for (let n = 0; n < count; n++) {
              const x = sx(lx);
              const y = sy(startY + n * spacing);
              const r = count > 10 ? 4 * scaleX : 15 * scaleX;
              let color = '#9b8cff';
              if (li === 0) color = '#ffb35c';
              if (li === archSizes.length - 1) color = '#b8e986';
              Draw.circle(ctx, x, y, r, { color, fill: color + '20' });
            }
          });
          break;

        case 'animateTraining':
          this.animations.push({ type: 'trainingLoop', epochs: params.epochs, progress: 0, duration: params.epochs / 10 });
          break;

        case 'drawBoundary':
          // Decision boundary evolving
          const bx = sx(400), by = sy(200);
          for (let arm = 0; arm < 2; arm++) {
            ctx.beginPath();
            ctx.strokeStyle = arm === 0 ? '#ff6b8a' : '#5fd3c4';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            for (let i = 0; i < 100; i++) {
              const t = i / 100 * 4 * Math.PI;
              const r = t * 20 * (1 - params.progress * 0.5);
              const x = bx + Math.cos(t + arm * Math.PI) * r;
              const y = by + Math.sin(t + arm * Math.PI) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
          }
          // Learned boundary
          ctx.beginPath();
          ctx.strokeStyle = '#b8e986';
          ctx.lineWidth = 3;
          for (let i = 0; i < 100; i++) {
            const t = i / 100 * 4 * Math.PI;
            const r = t * 20 * params.progress;
            const x = bx + Math.cos(t) * r;
            const y = by + Math.sin(t) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          break;

        case 'drawEvaluation':
          Draw.text(ctx, `Test Accuracy: ${(params.accuracy * 100).toFixed(1)}%`, sx(480), sy(180), { color: '#b8e986', font: '24px monospace', align: 'center' });
          Draw.text(ctx, 'Generalization ✓', sx(480), sy(220), { color: '#b8e986', font: '16px monospace', align: 'center' });
          break;

        case 'label':
          Draw.text(ctx, params.text, sx(params.x), sy(params.y), {
            color: params.color || '#f2e9d8',
            font: params.font || '14px monospace',
            align: params.align || 'left'
          });
          break;

        case 'formula':
          Draw.text(ctx, params.text, sx(params.x), sy(params.y), {
            color: params.color || '#9b8cff',
            font: params.font || '13px monospace',
            align: params.align || 'left'
          });
          break;

        case 'gesture':
          // Handled in animateTutor
          break;

        case 'pulse':
          this.animations.push({
            type: 'pulse', x: sx(params.x), y: sy(params.y),
            r: params.r * scaleX, color: params.color || '#ffb35c',
            progress: 0, duration: 1.5, loop: true
          });
          break;

        case 'clear':
          // Clear is implicit in render()
          break;
      }
    }

    renderAnimation(anim) {
      const ctx = this.ctx;
      switch (anim.type) {
        case 'pulse':
          Draw.pulse(ctx, anim.x, anim.y, anim.r, anim.progress, { color: anim.color });
          if (anim.loop) anim.progress = 0;
          break;
        case 'moveBall':
          const x = anim.fromX + (anim.toX - anim.fromX) * anim.progress;
          Draw.circle(ctx, x, anim.y, anim.r, { color: anim.color, fill: anim.color + '40' });
          break;
        case 'forwardPass':
          // Pulse traveling through layers
          break;
        case 'backwardPass':
          // Pulse traveling backward
          break;
        case 'weightUpdate':
          // Flash all neurons
          break;
        case 'multiplyAnim':
          // Animate multiply step
          break;
        case 'featureResponse':
          ctx.fillStyle = `rgba(184,233,134,${0.5 * anim.progress})`;
          ctx.fillRect(anim.x, anim.y, anim.w, anim.h);
          break;
        case 'kernelSlide':
          break;
        case 'contextMix':
          break;
        case 'trainingLoop':
          // Show epoch progress
          const epoch = Math.floor(anim.epochs * anim.progress);
          Draw.text(ctx, `Epoch ${epoch} / ${anim.epochs}`, sx(480), sy(50), { color: '#ffb35c', font: '18px monospace', align: 'center' });
          break;
      }
    }

    showKnowledgeCheck() {
      const check = this.chapter.check;
      this.checkEl.classList.remove('hidden');
      this.checkEl.innerHTML = `
        <h4 style="margin:0 0 1rem;font-family:var(--f-display);color:#9b8cff;">Knowledge Check</h4>
        <p style="margin:0 0 1.5rem;color:#f2e9d8;">${check.q}</p>
        <div style="display:flex;flex-direction:column;gap:0.5rem;">
          ${check.a.map((a, i) => `
            <button class="check-option" data-i="${i}" style="
              padding:0.8rem 1rem;font-family:var(--f-mono);font-size:0.9rem;
              border:1px solid var(--line2);border-radius:8px;
              background:rgba(255,255,255,0.03);color:#f2e9d8;
              cursor:pointer;text-align:left;transition:all 0.15s;
            ">${String.fromCharCode(65+i)}. ${a}</button>
          `).join('')}
        </div>
        <p class="check-feedback" style="margin-top:1rem;min-height:1.5em;font-size:0.9rem;"></p>
      `;

      this.checkEl.querySelectorAll('.check-option').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.i);
          const feedback = this.checkEl.querySelector('.check-feedback');
          if (i === check.correct) {
            btn.style.background = 'rgba(184,233,134,0.2)';
            btn.style.borderColor = '#b8e986';
            feedback.textContent = 'Correct! ' + check.why;
            feedback.style.color = '#b8e986';
            this.checkEl.querySelectorAll('.check-option').forEach(b => b.disabled = true);
            this.options.onCheck?.(true);
          } else {
            btn.style.background = 'rgba(255,107,138,0.2)';
            btn.style.borderColor = '#ff6b8a';
            feedback.textContent = 'Not quite. ' + check.why + ' Try again.';
            feedback.style.color = '#ff6b8a';
          }
        });
        btn.addEventListener('mouseenter', () => {
          if (!btn.disabled) btn.style.background = 'rgba(255,179,92,0.15)';
        });
        btn.addEventListener('mouseleave', () => {
          if (!btn.disabled) btn.style.background = 'rgba(255,255,255,0.03)';
        });
      });
    }

    destroy() {
      this.pause();
      document.removeEventListener('keydown', this.keyHandler);
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.container.innerHTML = '';
    }
  }

  // ─── Public API ────────────────────────────────────────────
  return {
    Player: TutorPlayer,
    CHAPTERS,
    TUTOR,
    Draw,
    // Helper to mount in lesson UI
    mount(host, chapterId, options = {}) {
      const player = new TutorPlayer(host, chapterId, options);
      // Return cleanup function for lesson-ui
      return () => player.destroy();
    },
    // Get chapter metadata
    getChapter(chapterId) {
      return CHAPTERS[chapterId];
    },
    listChapters() {
      return Object.keys(CHAPTERS);
    }
  };
})();

window.TutorAnimation = TutorAnimation;