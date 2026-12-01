/* ============================================================
   tutor-scripts.js — the lecture scripts for every chapter
   Each scene builds a chalkboard with the tiny DSL provided by
   tutor-animation.js. Coordinates are in the 1280×720 stage.
   Board content lives roughly inside x 334–1206, y 150–612.
   ============================================================ */
'use strict';

window.TutorScripts = {

  /* ==========================================================
     CH 01 — THE NEURON
     ========================================================== */
  neuron: {
    title: 'The Neuron',
    label: 'CH 01 · THE NEURON',
    check: {
      q: 'A neuron has x₁ = 2, w₁ = 3 and bias b = 1. What is z before activation?',
      a: ['5', '6', '7', '8'],
      correct: 2,
      why: 'z = 3 × 2 + 1 = 7. The activation is applied after the weighted sum.'
    },
    scenes: [
      {
        title: 'One cell, one decision',
        narration: 'Every neuron does the same small job. It gathers inputs, weights each one, adds a bias, then squashes the total through an activation. That output is the decision — and this one tiny machine is what all of deep learning is built from.',
        build(B) {
          B.text(360, 196, 'inputs', { size: 15, color: '#9a93ad', mono: false });
          B.node(430, 290, 'x₁', { color: '#ffb35c' });
          B.node(430, 430, 'x₂', { color: '#ffb35c' });
          B.text(452, 290, '2', { size: 16, color: '#ffb35c' });
          B.text(452, 430, '1', { size: 16, color: '#ffb35c' });

          B.wire(468, 302, 690, 348, { color: '#ffb35c', width: 3 });
          B.wire(468, 418, 690, 372, { color: '#ffb35c', width: 3 });
          B.text(560, 300, 'w₁', { size: 18, color: '#5fd3c4', hand: true });
          B.text(560, 424, 'w₂', { size: 18, color: '#ff6b8a', hand: true });

          B.node(730, 360, 'Σ', { color: '#9b8cff', r: 46, labelSize: 28 });
          B.text(730, 418, 'weighted sum', { size: 13, color: '#9a93ad', align: 'center', mono: false });

          B.node(730, 520, 'b', { color: '#5fd3c4', r: 28, labelSize: 18 });
          B.text(730, 562, 'bias', { size: 13, color: '#9a93ad', align: 'center', mono: false });
          B.arrow(730, 488, 730, 412, { color: '#5fd3c4', width: 2 });

          B.arrow(778, 360, 900, 360, { color: '#f2e9d8', width: 2.4 });
          B.node(950, 360, 'σ', { color: '#5fd3c4', r: 40, labelSize: 26 });
          B.text(950, 414, 'activation', { size: 13, color: '#9a93ad', align: 'center', mono: false });
          B.arrow(992, 360, 1100, 360, { color: '#f2e9d8', width: 2.4 });
          B.node(1140, 360, 'ŷ', { color: '#b8e986', r: 34, labelSize: 22 });
          B.text(1140, 410, 'prediction', { size: 13, color: '#9a93ad', align: 'center', mono: false });

          B.hl(678, 308, 104, 104, { color: '#9b8cff' });
          B.eq(360, 585, 'z = w₁x₁ + w₂x₂ + b        ŷ = σ(z)', { size: 22, color: '#f2e9d8' });
        }
      },
      {
        title: 'Weights are learned importance',
        narration: 'Weights decide how much each input matters. A large positive weight amplifies an input, a negative weight votes against it, and a weight near zero means the neuron mostly ignores it. Learning is nothing more than finding good weights.',
        build(B) {
          B.text(370, 210, 'strong +3 vote', { size: 20, color: '#5fd3c4', mono: false });
          B.node(420, 288, 'x₁', { color: '#ffb35c', r: 34 });
          B.wire(456, 288, 760, 288, { color: '#5fd3c4', width: 9 });
          B.text(566, 266, 'w₁ = +3', { size: 18, color: '#5fd3c4', hand: true });
          B.text(822, 288, '3 × 2 = +6', { size: 20, color: '#5fd3c4' });

          B.text(370, 400, 'weak −1 vote', { size: 20, color: '#ff6b8a', mono: false });
          B.node(420, 470, 'x₂', { color: '#ffb35c', r: 34 });
          B.wire(456, 470, 760, 470, { color: '#ff6b8a', width: 2.5, dash: [7, 6] });
          B.text(566, 448, 'w₂ = −1', { size: 18, color: '#ff6b8a', hand: true });
          B.text(822, 470, '−1 × 1 = −1', { size: 20, color: '#ff6b8a' });

          B.node(900, 380, 'z = 5', { color: '#9b8cff', r: 58, labelSize: 20 });
          B.arrow(960, 340, 1010, 300, { color: '#9b8cff', width: 2 });
          B.note(1000, 214, 194, 92, 'Weights are found by training, not written by hand.', { color: '#ffb35c', size: 15 });
          B.stamp(700, 588, 'importance, learned', { size: 18, color: '#9b8cff' });
        }
      },
      {
        title: 'Bias shifts the threshold',
        narration: 'The bias is a trainable offset. It moves the decision boundary without touching any input. Without it, every boundary would be forced through the origin — the neuron could only make decisions that start at zero.',
        build(B) {
          B.text(360, 210, 'the weighted sum lands here', { size: 18, color: '#9a93ad', mono: false });
          B.wire(370, 330, 1160, 330, { color: '#6f6885', width: 2 });
          for (let i = 0; i <= 8; i++) {
            const x = 380 + i * 96;
            B.wire(x, 322, x, 338, { color: '#6f6885', width: 1.5, glow: false });
            B.text(x, 360, String(i), { size: 13, color: '#6f6885', align: 'center' });
          }
          B.node(572, 330, '', { color: '#ffb35c', r: 12, width: 3, glow: 12 });
          B.text(572, 288, 'sum = 5', { size: 18, color: '#ffb35c', align: 'center' });
          B.arrow(600, 330, 668, 330, { color: '#5fd3c4', width: 2.6 });
          B.text(626, 300, '+ b = 1', { size: 17, color: '#5fd3c4', align: 'center' });
          B.node(668, 330, '', { color: '#5fd3c4', r: 12, width: 3, glow: 12 });
          B.text(668, 392, 'z = 6', { size: 20, color: '#5fd3c4', align: 'center' });

          B.axes(900, 560, 260, 190, { xLabel: 'z', yLabel: 'σ(z)' });
          const sig = [];
          for (let i = 0; i <= 40; i++) {
            const u = i / 40;
            const z = -6 + u * 12;
            sig.push({ x: 900 + ((z + 6) / 12) * 260, y: 560 - (1 / (1 + Math.exp(-z))) * 170 });
          }
          B.path(sig, { color: '#5fd3c4', width: 2.6, dur: 1.2 });
          B.text(1030, 330, 'threshold moved', { size: 14, color: '#5fd3c4', align: 'center', mono: false });

          B.eq(360, 585, 'bias lets the boundary move without inputs', { size: 20, color: '#f2e9d8' });
        }
      },
      {
        title: 'Activation bends the line',
        narration: 'The activation function adds the bend. Sigmoid squashes any number into zero to one — useful for probabilities. ReLU keeps positives and clips negatives. Without a nonlinearity, stacking layers would collapse into one straight line.',
        build(B) {
          B.axes(410, 520, 290, 240, { xLabel: 'z', yLabel: 'σ(z)' });
          const sig = [];
          for (let i = 0; i <= 48; i++) {
            const u = i / 48;
            const z = -7 + u * 14;
            sig.push({ x: 410 + u * 290, y: 520 - (1 / (1 + Math.exp(-z))) * 220 });
          }
          B.path(sig, { color: '#5fd3c4', width: 3, dur: 1.4 });
          B.text(555, 206, 'SIGMOID', { size: 16, color: '#5fd3c4', align: 'center' });
          B.text(555, 585, '0 … 1  (probability)', { size: 14, color: '#9a93ad', align: 'center', mono: false });

          B.axes(820, 520, 290, 240, { xLabel: 'z', yLabel: 'ReLU(z)' });
          B.path([{ x: 820, y: 520 }, { x: 965, y: 520 }, { x: 1110, y: 300 }], { color: '#ffb35c', width: 3, dur: 1.2, wobble: 0.3 });
          B.text(965, 206, 'RELU', { size: 16, color: '#ffb35c', align: 'center' });
          B.text(965, 585, 'max(0, z)', { size: 14, color: '#9a93ad', align: 'center', mono: false });

          B.eq(360, 614, 'no activation  →  depth is a lie', { size: 19, color: '#ff6b8a' });
        }
      },
      {
        title: 'Why one line fails',
        narration: 'Here is the wall that stopped early AI. XOR needs a boundary that a single line cannot draw. Stack neurons into a hidden layer and the space bends: two lines in, a curve out. Depth is what turns lines into shapes.',
        build(B) {
          B.axes(420, 560, 420, 340, { xLabel: 'x₁', yLabel: 'x₂' });
          B.dots([
            { x: 480, y: 300, color: '#ff6b8a', label: '(0,1)' },
            { x: 780, y: 300, color: '#5fd3c4', label: '(1,1)' },
            { x: 480, y: 510, color: '#5fd3c4', label: '(0,0)' },
            { x: 780, y: 510, color: '#ff6b8a', label: '(1,0)' }
          ], { r: 11 });
          B.path([{ x: 440, y: 540 }, { x: 820, y: 250 }], { color: '#ff6b8a', width: 2.4, dash: [8, 7] });
          B.cross(856, 236, { color: '#ff6b8a' });
          B.text(420, 610, 'one line fails', { size: 18, color: '#ff6b8a', mono: false });

          B.node(990, 300, '', { color: '#9b8cff', r: 34 });
          B.node(990, 420, '', { color: '#9b8cff', r: 34 });
          B.text(990, 246, 'hidden layer', { size: 14, color: '#9b8cff', align: 'center', mono: false });
          B.arrow(870, 340, 946, 320, { color: '#9b8cff', width: 2, bend: 20 });
          B.arrow(870, 470, 946, 400, { color: '#9b8cff', width: 2, bend: -20 });

          B.text(1136, 300, 'two lines in', { size: 15, color: '#9b8cff', mono: false });
          B.text(1136, 420, 'a curve out', { size: 15, color: '#b8e986', mono: false });
          B.arrow(1030, 360, 1110, 360, { color: '#b8e986', width: 2 });
          B.stamp(990, 560, 'depth ✓', { size: 22, color: '#b8e986' });
        }
      }
    ]
  },

  /* ==========================================================
     CH 02 — LOSS
     ========================================================== */
  loss: {
    title: 'Loss & Gradient Descent',
    label: 'CH 02 · LOSS',
    check: {
      q: 'A parameter has a positive gradient. Which way does gradient descent move it?',
      a: ['Increase it', 'Decrease it', 'Delete it', 'Keep it fixed'],
      correct: 1,
      why: 'The update subtracts η × gradient, so a positive gradient decreases the parameter.'
    },
    scenes: [
      {
        title: 'Predict, compare, measure',
        narration: 'Learning starts with a guess. The model turns inputs into a prediction, we compare that with the true target, and the gap becomes the loss. A loss is just a number that says how wrong we are — smaller is better.',
        build(B) {
          B.box(380, 250, 180, 130, { color: '#9b8cff', fill: '#9b8cff22', radius: 16 });
          B.text(470, 320, 'MODEL', { size: 20, color: '#9b8cff', align: 'center' });
          B.text(470, 352, 'weights + bias', { size: 12, color: '#9a93ad', align: 'center', mono: false });

          B.arrow(566, 315, 646, 315, { color: '#f2e9d8', width: 2.4 });
          B.box(654, 268, 200, 92, { color: '#9b8cff', fill: '#9b8cff14' });
          B.text(754, 300, 'prediction  ŷ = 0.3', { size: 17, color: '#9b8cff', align: 'center' });

          B.box(654, 402, 200, 92, { color: '#5fd3c4', fill: '#5fd3c414' });
          B.text(754, 434, 'target  y = 1.0', { size: 17, color: '#5fd3c4', align: 'center' });

          B.wire(754, 360, 754, 402, { color: '#ff6b8a', width: 3, dash: [7, 5] });
          B.text(832, 382, 'error = 0.7', { size: 19, color: '#ff6b8a' });

          B.eq(380, 560, 'L = (ŷ − y)² = 0.49', { size: 26, color: '#ffb35c' });
          B.note(950, 220, 230, 108, 'The loss turns wrongness into a single number we can minimise.', { color: '#ff6b8a', size: 15 });
        }
      },
      {
        title: 'The loss landscape',
        narration: 'Plot loss against a weight and you get a valley. At any point the slope tells you which way is uphill. That slope is the gradient — the single most important number in training.',
        build(B) {
          B.axes(420, 520, 700, 300, { xLabel: 'weight →', yLabel: 'loss' });
          const curve = [];
          for (let x = 440; x <= 1100; x += 12) curve.push({ x, y: 460 - 0.0015 * Math.pow(x - 770, 2) });
          B.path(curve, { color: '#9b8cff', width: 3.2, dur: 1.5, wobble: 0.6 });
          B.text(770, 488, 'the valley', { size: 14, color: '#9b8cff', align: 'center', mono: false });

          B.node(600, 416, '', { color: '#ffb35c', r: 14, width: 3, glow: 18 });
          B.text(600, 378, 'current w', { size: 15, color: '#ffb35c', align: 'center' });
          B.path([{ x: 500, y: 365 }, { x: 700, y: 467 }], { color: '#5fd3c4', width: 2.2, dash: [9, 6] });
          B.arrow(600, 416, 520, 375, { color: '#5fd3c4', width: 2.6 });
          B.text(432, 338, 'slope = ∂L/∂w', { size: 18, color: '#5fd3c4' });

          B.eq(420, 592, 'gradient points uphill  →  we step the other way', { size: 19, color: '#f2e9d8' });
        }
      },
      {
        title: 'Take a step downhill',
        narration: 'Gradient descent subtracts a small multiple of the gradient. The learning rate controls the step size: too small and training crawls, too large and it overshoots the valley. The update rule is one line — repeat it and the model improves.',
        build(B) {
          B.axes(420, 500, 700, 280, { xLabel: 'weight →', yLabel: 'loss' });
          const curve = [];
          for (let x = 440; x <= 1100; x += 12) curve.push({ x, y: 450 - 0.0015 * Math.pow(x - 770, 2) });
          B.path(curve, { color: '#6f6885', width: 2.4, dur: 1.0 });

          B.node(580, 396, '', { color: '#ffb35c', r: 12, width: 3, glow: 14 });
          B.text(580, 362, 'start', { size: 14, color: '#ffb35c', align: 'center' });
          B.travel([{ x: 580, y: 396 }, { x: 660, y: 430 }, { x: 730, y: 447 }], { color: '#b8e986', r: 10, dur: 1.8 });
          B.node(730, 447, '', { color: '#b8e986', r: 12, width: 3, glow: 14 });
          B.text(780, 414, 'new w', { size: 14, color: '#b8e986', align: 'center' });

          B.node(960, 396, '', { color: '#ff6b8a', r: 12, width: 3, glow: 12 });
          B.text(1000, 358, 'η too big → overshoots', { size: 15, color: '#ff6b8a' });

          B.eq(420, 572, 'w ← w − η · ∂L/∂w', { size: 26, color: '#ffb35c' });
          B.note(900, 218, 280, 92, 'η is the learning rate: how far you trust the slope.', { color: '#5fd3c4', size: 15 });
        }
      },
      {
        title: 'The training loop',
        narration: 'Training is a loop: predict, measure the loss, compute gradients, update the weights — then do it again on the next batch. Each pass nudges the parameters downhill. Thousands of tiny corrections become a model that works.',
        build(B) {
          const cx = 760, cy = 390, r = 132;
          const at = (a) => ({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
          const p1 = at(-Math.PI / 2), p2 = at(0), p3 = at(Math.PI / 2), p4 = at(Math.PI);
          B.node(p1.x, p1.y, 'predict', { color: '#ffb35c', r: 46, labelSize: 14 });
          B.arrow(p1.x + 34, p1.y + 26, p2.x - 20, p2.y - 34, { color: '#ffb35c', width: 2, bend: -18 });
          B.node(p2.x, p2.y, 'loss', { color: '#ff6b8a', r: 46, labelSize: 14 });
          B.arrow(p2.x - 26, p2.y + 34, p3.x + 20, p3.y - 26, { color: '#ff6b8a', width: 2, bend: -18 });
          B.node(p3.x, p3.y, 'gradient', { color: '#5fd3c4', r: 46, labelSize: 13 });
          B.arrow(p3.x - 34, p3.y - 26, p4.x + 20, p4.y + 34, { color: '#5fd3c4', width: 2, bend: -18 });
          B.node(p4.x, p4.y, 'update', { color: '#9b8cff', r: 46, labelSize: 14 });
          B.arrow(p4.x + 26, p4.y - 34, p1.x - 20, p1.y + 26, { color: '#9b8cff', width: 2, bend: -18 });

          B.text(cx, cy - 8, 'repeat', { size: 26, color: '#f2e9d8', align: 'center' });
          B.text(cx, cy + 24, 'every batch', { size: 14, color: '#9a93ad', align: 'center', mono: false });
          B.note(360, 250, 210, 92, 'Mini-batches make each step fast and noisy — but good enough.', { color: '#ffb35c', size: 14 });
          B.stamp(760, 596, 'convergence', { size: 18, color: '#b8e986' });
        }
      }
    ]
  },

  /* ==========================================================
     CH 03 — BACKPROPAGATION
     ========================================================== */
  backprop: {
    title: 'Backpropagation',
    label: 'CH 03 · BACKPROP',
    check: {
      q: 'Backpropagation uses which rule to assign blame to each weight?',
      a: ['The chain rule', 'The product rule', 'Bayes rule', 'The golden rule'],
      correct: 0,
      why: 'Backprop multiplies local derivatives layer by layer — that is exactly the chain rule.'
    },
    scenes: [
      {
        title: 'The forward pass',
        narration: 'Data flows forward. Each layer multiplies by its weights, adds a bias, and applies an activation. By the last layer we have a prediction — but no idea which weights deserve credit, or blame.',
        build(B) {
          const layers = [3, 4, 2, 1];
          const xs = [430, 630, 830, 1030];
          const ys = layers.map(c => { const a = []; for (let i = 0; i < c; i++) a.push(380 + (i - (c - 1) / 2) * 72); return a; });
          for (let L = 0; L < layers.length; L++) {
            for (let i = 0; i < layers[L]; i++) {
              const col = L === 0 ? '#ffb35c' : L === layers.length - 1 ? '#b8e986' : '#9b8cff';
              B.node(xs[L], ys[L][i], '', { color: col, r: 21, width: 2, glow: 8 });
            }
          }
          for (let L = 0; L < layers.length - 1; L++) {
            for (let i = 0; i < layers[L]; i++) {
              for (let j = 0; j < layers[L + 1]; j++) {
                B.wire(xs[L] + 21, ys[L][i], xs[L + 1] - 21, ys[L + 1][j], { color: 'rgba(155,140,255,.35)', width: 1.2, glow: false, wobble: 0.3 });
              }
            }
          }
          B.text(430, 240, 'input', { size: 14, color: '#ffb35c' });
          B.text(1030, 300, 'ŷ', { size: 20, color: '#b8e986', align: 'center' });
          B.stamp(760, 590, 'FORWARD  →', { size: 22, color: '#ffb35c' });
        }
      },
      {
        title: "Who's to blame?",
        narration: 'The loss tells us how wrong the output is. Backpropagation asks a sharper question: how much did each weight contribute to that error? It answers by walking backward, applying the chain rule at every step.',
        build(B) {
          const xs = [430, 630, 830, 1030];
          const layers = [3, 3, 2, 1];
          const ys = layers.map(c => { const a = []; for (let i = 0; i < c; i++) a.push(380 + (i - (c - 1) / 2) * 80); return a; });
          for (let L = 0; L < layers.length; L++) {
            for (let i = 0; i < layers[L]; i++) {
              const col = L === layers.length - 1 ? '#ff6b8a' : L === 0 ? '#ffb35c' : '#9b8cff';
              B.node(xs[L], ys[L][i], '', { color: col, r: 22, width: 2, glow: 8 });
            }
          }
          B.text(1030, 300, 'L = 0.7', { size: 20, color: '#ff6b8a', align: 'center' });

          B.arrow(1000, 360, 860, 430, { color: '#ff6b8a', width: 2.4, bend: 24 });
          B.arrow(800, 430, 660, 430, { color: '#ff6b8a', width: 2.4, bend: 24 });
          B.arrow(600, 430, 470, 430, { color: '#ff6b8a', width: 2.4, bend: 24 });
          B.text(760, 566, '←  credit flows backward', { size: 19, color: '#ff6b8a', align: 'center', mono: false });

          B.eq(360, 610, '∂L/∂w = ∂L/∂ŷ · ∂ŷ/∂z · ∂z/∂w', { size: 21, color: '#f2e9d8' });
        }
      },
      {
        title: 'Local gradients multiply',
        narration: 'Each layer knows only its local derivative. The chain rule multiplies them together, layer by layer, until the error reaches the weight that caused it. That product is the gradient used for the update.',
        build(B) {
          B.box(360, 300, 190, 110, { color: '#5fd3c4', fill: '#5fd3c414' });
          B.text(455, 336, '∂L/∂ŷ', { size: 21, color: '#5fd3c4', align: 'center' });
          B.text(455, 372, '0.60', { size: 18, color: '#f2e9d8', align: 'center' });

          B.text(584, 356, '×', { size: 30, color: '#9a93ad', align: 'center' });
          B.box(620, 300, 190, 110, { color: '#9b8cff', fill: '#9b8cff14' });
          B.text(715, 336, '∂ŷ/∂z', { size: 21, color: '#9b8cff', align: 'center' });
          B.text(715, 372, '0.25', { size: 18, color: '#f2e9d8', align: 'center' });

          B.text(844, 356, '×', { size: 30, color: '#9a93ad', align: 'center' });
          B.box(880, 300, 190, 110, { color: '#ffb35c', fill: '#ffb35c14' });
          B.text(975, 336, '∂z/∂w', { size: 21, color: '#ffb35c', align: 'center' });
          B.text(975, 372, '2.00', { size: 18, color: '#f2e9d8', align: 'center' });

          B.wire(550, 356, 584, 356, { color: '#6f6885', width: 2 });
          B.wire(810, 356, 844, 356, { color: '#6f6885', width: 2 });

          B.arrow(715, 424, 715, 486, { color: '#b8e986', width: 2.4 });
          B.stamp(715, 528, '∂L/∂w = 0.30', { size: 28, color: '#b8e986' });

          B.note(380, 540, 300, 78, 'Many small numbers multiply — that is why good activations matter.', { color: '#ffb35c', size: 14 });
        }
      },
      {
        title: 'Update, then repeat',
        narration: 'Once every weight has a gradient, the optimiser takes a small step. Then the next forward pass begins with slightly better weights. Forward, backward, update — the heartbeat of deep learning.',
        build(B) {
          B.text(760, 190, 'forward', { size: 17, color: '#ffb35c', align: 'center' });
          B.arrow(600, 220, 920, 220, { color: '#ffb35c', width: 2.4 });
          B.text(760, 268, 'backward', { size: 17, color: '#ff6b8a', align: 'center' });
          B.arrow(920, 298, 600, 298, { color: '#ff6b8a', width: 2.4 });
          B.text(760, 346, 'update', { size: 17, color: '#9b8cff', align: 'center' });
          B.arrow(600, 376, 920, 376, { color: '#9b8cff', width: 2.4 });

          B.eq(390, 470, 'w ← w − η · ∂L/∂w', { size: 27, color: '#f2e9d8' });
          B.text(760, 540, 'repeat for every batch and epoch', { size: 17, color: '#9a93ad', align: 'center', mono: false });
          B.stamp(760, 600, 'the heartbeat', { size: 16, color: '#5fd3c4' });
        }
      }
    ]
  },

  /* ==========================================================
     CH 04 — DATA
     ========================================================== */
  data: {
    title: 'Data & Generalization',
    label: 'CH 04 · DATA',
    check: {
      q: 'You tune hyperparameters while watching validation loss. When should you touch the test set?',
      a: ['After every epoch', 'When validation looks good', 'Once, at the very end', 'Never'],
      correct: 2,
      why: 'The test set is your final honest estimate. Peek repeatedly and it becomes another validation set.'
    },
    scenes: [
      {
        title: 'Split before you peek',
        narration: 'A model must be judged on data it has never seen. So we split the dataset first: most for training, a slice for validation during development, and a locked-away test set for the final honest score.',
        build(B) {
          B.text(380, 240, 'the dataset', { size: 18, color: '#9a93ad', mono: false });
          B.box(380, 300, 760, 80, { color: '#6f6885', radius: 8, fill: '#ffffff05' });
          B.box(380, 300, 532, 80, { color: '#5fd3c4', radius: 8, fill: '#5fd3c433' });
          B.box(912, 300, 114, 80, { color: '#ffb35c', radius: 8, fill: '#ffb35c33' });
          B.box(1026, 300, 114, 80, { color: '#9b8cff', radius: 8, fill: '#9b8cff33' });
          B.text(646, 340, 'TRAIN · 70%', { size: 20, color: '#5fd3c4', align: 'center' });
          B.text(969, 340, 'VAL · 15%', { size: 15, color: '#ffb35c', align: 'center' });
          B.text(1083, 340, 'TEST · 15%', { size: 15, color: '#9b8cff', align: 'center' });

          B.arrow(646, 386, 646, 438, { color: '#5fd3c4', width: 2 });
          B.text(646, 466, 'learn the weights', { size: 15, color: '#5fd3c4', align: 'center', mono: false });
          B.arrow(969, 386, 969, 438, { color: '#ffb35c', width: 2 });
          B.text(969, 466, 'choose settings', { size: 15, color: '#ffb35c', align: 'center', mono: false });
          B.arrow(1083, 386, 1083, 438, { color: '#9b8cff', width: 2 });
          B.text(1083, 466, 'open once', { size: 15, color: '#9b8cff', align: 'center', mono: false });

          B.note(380, 520, 330, 74, 'Split first, then do everything else. Never the reverse.', { color: '#ff6b8a', size: 15 });
        }
      },
      {
        title: 'Normalize the inputs',
        narration: 'Features live on different scales — age in years, income in thousands. Normalizing centers and scales them so no feature dominates just because its numbers are bigger. Training gets faster and more stable.',
        build(B) {
          B.axes(400, 500, 290, 210, { xLabel: 'raw value' });
          B.path([{ x: 400, y: 490 }, { x: 470, y: 360 }, { x: 560, y: 320 }, { x: 660, y: 470 }, { x: 690, y: 495 }], { color: '#ff6b8a', width: 3, dur: 1.3 });
          B.text(545, 546, 'wide, offset', { size: 15, color: '#ff6b8a', align: 'center', mono: false });

          B.axes(860, 500, 290, 210, { xLabel: 'normalized' });
          B.path([{ x: 860, y: 495 }, { x: 950, y: 380 }, { x: 1010, y: 360 }, { x: 1075, y: 470 }, { x: 1150, y: 495 }], { color: '#5fd3c4', width: 3, dur: 1.3 });
          B.text(1005, 546, 'centered, scaled', { size: 15, color: '#5fd3c4', align: 'center', mono: false });

          B.arrow(700, 390, 846, 390, { color: '#f2e9d8', width: 2.4 });
          B.text(773, 362, 'normalize', { size: 16, color: '#f2e9d8', align: 'center' });
          B.eq(400, 604, "x' = (x − μ) / σ", { size: 24, color: '#f2e9d8' });
        }
      },
      {
        title: 'Overfit, underfit, fit',
        narration: 'Watch training and validation loss together. Underfitting: both are high. Overfitting: training keeps falling while validation turns upward. The sweet spot is where validation is lowest — stop there.',
        build(B) {
          B.axes(410, 520, 700, 310, { xLabel: 'training time →', yLabel: 'loss' });
          B.path([{ x: 430, y: 230 }, { x: 560, y: 300 }, { x: 700, y: 360 }, { x: 850, y: 408 }, { x: 1000, y: 442 }, { x: 1120, y: 462 }], { color: '#b8e986', width: 3, dur: 1.4 });
          B.text(1110, 440, 'train', { size: 15, color: '#b8e986', align: 'right' });
          B.path([{ x: 430, y: 250 }, { x: 560, y: 322 }, { x: 690, y: 388 }, { x: 790, y: 402 }, { x: 900, y: 360 }, { x: 1010, y: 300 }, { x: 1120, y: 250 }], { color: '#ff6b8a', width: 3, dur: 1.6 });
          B.text(1110, 230, 'validation', { size: 15, color: '#ff6b8a', align: 'right' });

          B.wire(800, 210, 800, 520, { color: '#ffb35c', width: 2, dash: [7, 6] });
          B.text(800, 190, 'best checkpoint', { size: 14, color: '#ffb35c', align: 'center' });
          B.cross(560, 250, { color: '#ff6b8a' });
          B.text(540, 556, 'underfit', { size: 15, color: '#ff6b8a', align: 'center', mono: false });
          B.text(1060, 556, 'overfit', { size: 15, color: '#ff6b8a', align: 'center', mono: false });
          B.check(800, 470, { color: '#b8e986' });
          B.text(820, 470, 'fit', { size: 15, color: '#b8e986', mono: false });
        }
      },
      {
        title: 'Leakage is a lie',
        narration: 'The most common way to fool yourself is leakage: letting information from the test set sneak into training. Fit every scaler, selector and imputer on the training data only. Otherwise your score is fiction.',
        build(B) {
          const y = 330, h = 96;
          B.box(360, y, 160, h, { color: '#5fd3c4' });
          B.text(440, y + 48, 'raw data', { size: 17, color: '#5fd3c4', align: 'center' });
          B.arrow(526, y + 48, 586, y + 48, { color: '#f2e9d8', width: 2 });
          B.box(592, y, 160, h, { color: '#ffb35c' });
          B.text(672, y + 48, 'split', { size: 17, color: '#ffb35c', align: 'center' });
          B.arrow(758, y + 48, 818, y + 48, { color: '#f2e9d8', width: 2 });
          B.box(824, y - 66, 160, h, { color: '#9b8cff' });
          B.text(904, y - 18, 'fit scaler', { size: 17, color: '#9b8cff', align: 'center' });
          B.box(824, y + 66, 160, h, { color: '#ff6b8a' });
          B.text(904, y + 114, 'test set', { size: 17, color: '#ff6b8a', align: 'center' });

          B.arrow(984, y + 114, 1080, y - 10, { color: '#ff6b8a', width: 2.6, bend: 26 });
          B.cross(1054, 30 + y - 26, { color: '#ff6b8a' });
          B.text(1080, y - 58, 'leak!', { size: 18, color: '#ff6b8a' });
          B.text(1080, y + 66, 'fit on train only', { size: 15, color: '#b8e986', mono: false });
          B.check(1064, y + 40, { color: '#b8e986' });
          B.note(360, 500, 500, 78, 'Fit on train, then transform validation and test. Never fit on everything.', { color: '#ff6b8a', size: 15 });
        }
      }
    ]
  },

  /* ==========================================================
     CH 05 — CONVOLUTIONS
     ========================================================== */
  conv: {
    title: 'Convolutional Networks',
    label: 'CH 05 · CONV',
    check: {
      q: 'Why does a convolution share the same kernel across the whole image?',
      a: ['To use less memory', 'To detect a pattern anywhere in the image', 'To avoid activation functions', 'To normalise pixels'],
      correct: 1,
      why: 'A shared kernel is a pattern detector that can fire at any location — that is translation invariance.'
    },
    scenes: [
      {
        title: 'Images are grids of numbers',
        narration: 'To a computer, an image is a grid of numbers — brightness values, or colour channels. A convolution slides a tiny filter across that grid, looking for local patterns instead of treating every pixel as unrelated.',
        build(B) {
          const vals = [];
          for (let j = 0; j < 10; j++) {
            const row = [];
            for (let i = 0; i < 10; i++) row.push((i + j) % 5 === 0 ? 0.9 : Math.min(0.85, 0.15 + 0.6 * hashv(i * 3 + j * 7)));
            vals.push(row);
          }
          B.grid(400, 200, 10, 10, 30, { values: vals, pos: '#5fd3c4', neg: '#ff6b8a', radius: 2 });
          B.text(400, 536, '28 × 28 pixels', { size: 15, color: '#9a93ad', mono: false });
          B.text(400, 566, 'each cell = one number', { size: 15, color: '#9a93ad', mono: false });

          B.note(760, 240, 320, 100, 'Nearby pixels matter more than distant ones — convolution encodes that.', { color: '#5fd3c4', size: 15 });
          B.eq(760, 400, 'local patterns, shared weights', { size: 20, color: '#f2e9d8' });
        }
      },
      {
        title: 'A kernel is a tiny detector',
        narration: 'The kernel is a small matrix of learned weights. At each position it multiplies the patch under it, sums the results, and writes one number into a feature map. The same kernel slides everywhere — that is weight sharing.',
        build(B) {
          const vals = [];
          for (let j = 0; j < 8; j++) { const row = []; for (let i = 0; i < 8; i++) row.push(0.2 + 0.6 * hashv(i * 5 + j * 3)); vals.push(row); }
          B.grid(380, 210, 8, 8, 34, { values: vals, pos: '#5fd3c4', neg: '#ff6b8a', radius: 3 });
          B.box(414, 244, 102, 102, { color: '#ffb35c', width: 3, radius: 4 });
          B.text(465, 372, '3 × 3 kernel', { size: 14, color: '#ffb35c', align: 'center', mono: false });

          B.arrow(540, 300, 640, 300, { color: '#f2e9d8', width: 2.4 });
          B.text(590, 272, 'dot product', { size: 14, color: '#9a93ad', align: 'center', mono: false });
          B.box(646, 250, 150, 100, { color: '#b8e986', fill: '#b8e98618' });
          B.text(721, 300, '+4.2', { size: 28, color: '#b8e986', align: 'center' });

          B.arrow(820, 300, 900, 300, { color: '#9b8cff', width: 2.4 });
          B.grid(910, 236, 6, 6, 22, { values: vals.slice(0, 6).map(r => r.slice(0, 6)), pos: '#9b8cff', neg: '#ff6b8a', radius: 2 });
          B.text(1030, 372, 'feature map', { size: 14, color: '#9b8cff', align: 'center', mono: false });

          B.eq(380, 580, 'output = Σ (patch × kernel)', { size: 23, color: '#f2e9d8' });
        }
      },
      {
        title: 'Many filters, many features',
        narration: 'One kernel finds vertical edges; another finds horizontals; a third finds colour blobs. Stack their feature maps and the network sees many different descriptions of the same image at once.',
        build(B) {
          const vals = [];
          for (let j = 0; j < 6; j++) { const row = []; for (let i = 0; i < 6; i++) row.push((i * 2 + j) % 4 === 0 ? 0.8 : 0.18); vals.push(row); }
          const vals2 = [];
          for (let j = 0; j < 6; j++) { const row = []; for (let i = 0; i < 6; i++) row.push((j % 2 === 0) ? 0.75 : 0.2); vals2.push(row); }
          B.grid(430, 300, 6, 6, 26, { values: vals, pos: '#5fd3c4', neg: '#ff6b8a', radius: 2 });
          B.grid(474, 254, 6, 6, 26, { values: vals2, pos: '#ffb35c', neg: '#ff6b8a', radius: 2 });
          B.grid(518, 208, 6, 6, 26, { values: vals.map((r, j) => r.map((v, i) => (i > 2 && j < 3) ? 0.85 : 0.2)), pos: '#9b8cff', neg: '#ff6b8a', radius: 2 });
          B.text(500, 396, 'three feature maps', { size: 15, color: '#f2e9d8', align: 'center', mono: false });
          B.text(500, 426, 'edges · corners · blobs', { size: 14, color: '#9a93ad', align: 'center', mono: false });

          B.arrow(660, 300, 760, 300, { color: '#f2e9d8', width: 2.4 });
          B.text(710, 272, 'stack', { size: 14, color: '#9a93ad', align: 'center', mono: false });

          B.note(790, 230, 330, 150, 'Channels are parallel descriptions of the same image — the network keeps all of them.', { color: '#9b8cff', size: 15 });
          B.eq(790, 430, 'depth = number of filters', { size: 19, color: '#f2e9d8' });
        }
      },
      {
        title: 'The hierarchy of features',
        narration: 'Stack convolution layers and the features grow abstract. Early layers see edges, middle layers see textures and parts, deep layers see objects. This hierarchy is why convolutional networks dominated vision.',
        build(B) {
          const stages = [
            { x: 380, t: 'EDGES', c: '#5fd3c4' },
            { x: 590, t: 'TEXTURES', c: '#ffb35c' },
            { x: 800, t: 'PARTS', c: '#9b8cff' },
            { x: 1010, t: 'OBJECTS', c: '#b8e986' }
          ];
          stages.forEach((s, i) => {
            B.box(s.x, 260, 150, 170, { color: s.c, radius: 14, fill: s.c + '12' });
            B.text(s.x + 75, 410, s.t, { size: 14, color: s.c, align: 'center' });
            if (i === 0) {
              B.wire(s.x + 40, 310, s.x + 110, 310, { color: s.c, width: 3 });
              B.wire(s.x + 40, 340, s.x + 110, 340, { color: s.c, width: 3, dash: [6, 4] });
              B.wire(s.x + 40, 370, s.x + 110, 370, { color: s.c, width: 3 });
            } else if (i === 1) {
              for (let k = 0; k < 5; k++) B.wire(s.x + 32, 300 + k * 14, s.x + 118, 320 + k * 10, { color: s.c, width: 1.6, glow: false });
            } else if (i === 2) {
              B.node(s.x + 75, 330, '', { color: s.c, r: 30, width: 2 });
              B.node(s.x + 40, 360, '', { color: s.c, r: 12, width: 2 });
              B.node(s.x + 110, 360, '', { color: s.c, r: 12, width: 2 });
            } else {
              B.node(s.x + 75, 335, '◉', { color: s.c, r: 44, labelSize: 24 });
            }
            if (i < stages.length - 1) B.arrow(s.x + 156, 345, s.x + 204, 345, { color: '#6f6885', width: 2 });
          });
          B.text(760, 470, 'each layer composes the previous one', { size: 17, color: '#9a93ad', align: 'center', mono: false });
        }
      }
    ]
  },

  /* ==========================================================
     CH 06 — TOKENS
     ========================================================== */
  token: {
    title: 'Tokens & Attention',
    label: 'CH 06 · TOKENS',
    check: {
      q: 'In self-attention, what does the softmax over Q·Kᵀ produce?',
      a: ['The output vectors', 'A set of attention weights', 'The token embeddings', 'The loss'],
      correct: 1,
      why: 'Softmax turns query–key scores into weights that sum to one; those weights mix the values.'
    },
    scenes: [
      {
        title: 'Text becomes tokens',
        narration: 'Language models do not read words — they read tokens. Text is chopped into chunks, each chunk becomes an integer id, and those ids are what the network actually processes.',
        build(B) {
          const words = ['The', 'cat', 'sat', 'on', 'the', 'mat'];
          const ids = ['464', '3797', '3332', '319', '262', '2603'];
          words.forEach((w, i) => {
            const x = 380 + i * 132;
            B.box(x, 250, 116, 56, { color: '#ffb35c', radius: 10, fill: '#ffb35c12' });
            B.text(x + 58, 278, w, { size: 19, color: '#ffb35c', align: 'center' });
            B.arrow(x + 58, 312, x + 58, 366, { color: '#6f6885', width: 1.6 });
            B.text(x + 58, 392, ids[i], { size: 16, color: '#9b8cff', align: 'center' });
          });
          B.text(380, 450, 'tokens', { size: 13, color: '#9a93ad', mono: false });
          B.text(380, 476, 'ids', { size: 13, color: '#9a93ad', mono: false });

          B.note(380, 520, 400, 74, 'A token is a chunk of text — whole word, piece of a word, or punctuation.', { color: '#ffb35c', size: 15 });
          B.eq(840, 540, 'text → tokens → ids', { size: 22, color: '#f2e9d8' });
        }
      },
      {
        title: 'Embeddings place meaning',
        narration: 'Each token id becomes a vector — a point in a high-dimensional space. Training arranges these points so that words used in similar ways end up close together. Meaning becomes geometry.',
        build(B) {
          B.axes(410, 540, 660, 330, { xLabel: 'dimension 1', yLabel: 'dimension 2' });
          B.dots([
            { x: 560, y: 300, color: '#5fd3c4' }, { x: 600, y: 322, color: '#5fd3c4' }, { x: 585, y: 268, color: '#5fd3c4' },
            { x: 860, y: 430, color: '#9b8cff' }, { x: 900, y: 452, color: '#9b8cff' }, { x: 890, y: 408, color: '#9b8cff' },
            { x: 760, y: 250, color: '#ffb35c' }, { x: 800, y: 270, color: '#ffb35c' }
          ], { r: 9 });
          B.text(560, 396, 'animals', { size: 15, color: '#5fd3c4', align: 'center', mono: false });
          B.text(880, 490, 'cities', { size: 15, color: '#9b8cff', align: 'center', mono: false });
          B.text(780, 222, 'verbs', { size: 15, color: '#ffb35c', align: 'center', mono: false });

          B.note(880, 220, 240, 110, 'Similar context → nearby vectors. That is the whole trick.', { color: '#5fd3c4', size: 15 });
          B.eq(410, 600, 'meaning becomes geometry', { size: 19, color: '#f2e9d8' });
        }
      },
      {
        title: 'Attention weighs context',
        narration: 'Attention lets every token look at every other token and decide who matters. It compares a query with each key, turns the scores into weights, and mixes the values accordingly. Context changes the meaning of a word.',
        build(B) {
          B.node(430, 330, 'Q', { color: '#ffb35c', r: 36, labelSize: 22 });
          B.text(430, 386, 'query', { size: 14, color: '#ffb35c', align: 'center', mono: false });
          const keys = ['K₁', 'K₂', 'K₃', 'K₄'];
          keys.forEach((k, i) => {
            B.node(620, 190 + i * 78, k, { color: '#5fd3c4', r: 26, labelSize: 14 });
          });
          B.text(620, 150, 'keys', { size: 14, color: '#5fd3c4', align: 'center', mono: false });
          keys.forEach((k, i) => B.wire(468, 330, 590, 190 + i * 78, { color: 'rgba(155,140,255,.4)', width: 1.4, glow: false }));

          const w = [0.55, 0.25, 0.15, 0.05];
          w.forEach((v, i) => {
            const y = 190 + i * 78;
            B.box(760, y - 12, 260 * v + 8, 24, { color: '#9b8cff', radius: 6, fill: '#9b8cff66' });
            B.text(760 + 260 * v + 20, y, (v * 100).toFixed(0) + '%', { size: 14, color: '#9b8cff' });
          });
          B.text(760, 150, 'attention weights', { size: 14, color: '#9b8cff', mono: false });
          B.arrow(1050, 330, 1110, 330, { color: '#b8e986', width: 2.4 });
          B.node(1140, 330, 'V', { color: '#b8e986', r: 26, labelSize: 18 });

          B.eq(430, 540, 'softmax(QKᵀ / √d) · V', { size: 24, color: '#f2e9d8' });
          B.text(430, 590, 'who matters  →  mix their values', { size: 16, color: '#9a93ad', mono: false });
        }
      },
      {
        title: 'Transformers stack attention',
        narration: 'A transformer stacks attention with feed-forward layers and residual connections. Dozens of blocks later, each token carries a context-rich representation. That is the engine behind modern language models.',
        build(B) {
          const blocks = [
            ['MULTI-HEAD ATTENTION', '#9b8cff'],
            ['ADD & NORM', '#6f6885'],
            ['FEED FORWARD', '#5fd3c4'],
            ['ADD & NORM', '#6f6885']
          ];
          blocks.forEach((b, i) => {
            B.box(470, 180 + i * 84, 360, 58, { color: b[1], radius: 10, fill: b[1] + '14' });
            B.text(650, 209 + i * 84, b[0], { size: 16, color: b[1], align: 'center' });
            if (i < blocks.length - 1) B.wire(650, 238 + i * 84, 650, 180 + (i + 1) * 84, { color: '#6f6885', width: 2 });
          });
          B.text(650, 152, 'one transformer block', { size: 14, color: '#9a93ad', align: 'center', mono: false });
          B.text(850, 300, '× N blocks', { size: 24, color: '#ffb35c' });
          B.arrow(900, 340, 980, 340, { color: '#b8e986', width: 2.4 });
          B.node(1020, 340, 'context', { color: '#b8e986', r: 52, labelSize: 13 });
          B.note(860, 410, 250, 96, 'Residuals and norms are what make deep stacks trainable.', { color: '#ffb35c', size: 15 });
          B.eq(470, 570, 'attention + depth = context', { size: 20, color: '#f2e9d8' });
        }
      }
    ]
  },

  /* ==========================================================
     CH 07 — THE FORGE
     ========================================================== */
  forge: {
    title: 'The Forge',
    label: 'CH 07 · THE FORGE',
    check: {
      q: 'Which checkpoint should you ship?',
      a: ['The last epoch', 'The lowest training loss', 'The best validation score', 'The fastest to train'],
      correct: 2,
      why: 'Training loss keeps improving while overfitting. Validation is the honest signal for generalisation.'
    },
    scenes: [
      {
        title: 'Define the problem',
        narration: 'Before choosing layers, define the task: inputs, targets, and the metric that matters. Our spiral challenge has two tangled classes — no straight line can separate them, so the architecture must bend.',
        build(B) {
          const arms = [[], []];
          const cx = 700, cy = 380;
          for (let i = 0; i < 120; i++) {
            const t = i / 120 * 3.4 * Math.PI;
            const r = 14 + t * 13;
            arms[0].push({ x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r });
            arms[1].push({ x: cx + Math.cos(t + Math.PI) * r, y: cy + Math.sin(t + Math.PI) * r });
          }
          B.path(arms[0], { color: '#5fd3c4', width: 2.2, dur: 1.6, wobble: 0.3 });
          B.path(arms[1], { color: '#ff6b8a', width: 2.2, dur: 1.6, wobble: 0.3 });
          B.dots(arms[0].filter((_, i) => i % 10 === 0), { r: 5, color: '#5fd3c4', dur: 0.6 });
          B.dots(arms[1].filter((_, i) => i % 10 === 0), { r: 5, color: '#ff6b8a', dur: 0.6 });

          B.path([{ x: 440, y: 560 }, { x: 980, y: 210 }], { color: '#ffb35c', width: 2.2, dash: [9, 7] });
          B.cross(1000, 200, { color: '#ffb35c' });
          B.text(420, 600, 'one straight line fails', { size: 16, color: '#ffb35c', mono: false });

          B.note(370, 210, 230, 120, 'Inputs, targets, metric. Decide all three before touching the architecture.', { color: '#5fd3c4', size: 14 });
        }
      },
      {
        title: 'Choose architecture',
        narration: 'Pick the smallest network that can express the boundary. Two inputs, two hidden layers of eight, two outputs. Big enough to bend, small enough to train with the data you have.',
        build(B) {
          const layers = [2, 8, 8, 2];
          const xs = [430, 660, 890, 1120];
          const ys = layers.map(c => { const a = []; for (let i = 0; i < c; i++) a.push(380 + (i - (c - 1) / 2) * (c > 5 ? 34 : 74)); return a; });
          for (let L = 0; L < layers.length; L++) {
            for (let i = 0; i < layers[L]; i++) {
              const col = L === 0 ? '#5fd3c4' : L === layers.length - 1 ? '#ffb35c' : '#9b8cff';
              B.node(xs[L], ys[L][i], '', { color: col, r: L === 0 || L === 3 ? 20 : 13, width: 2, glow: 6 });
            }
          }
          for (let L = 0; L < layers.length - 1; L++) {
            for (let i = 0; i < layers[L]; i++) {
              for (let j = 0; j < layers[L + 1]; j++) {
                B.wire(xs[L] + 14, ys[L][i], xs[L + 1] - 14, ys[L + 1][j], { color: 'rgba(155,140,255,.22)', width: 0.8, glow: false, wobble: 0.2 });
              }
            }
          }
          B.text(430, 246, 'in', { size: 14, color: '#5fd3c4', align: 'center' });
          B.text(660, 246, 'hidden · 8', { size: 14, color: '#9b8cff', align: 'center' });
          B.text(890, 246, 'hidden · 8', { size: 14, color: '#9b8cff', align: 'center' });
          B.text(1120, 246, 'out', { size: 14, color: '#ffb35c', align: 'center' });
          B.eq(430, 560, '≈ 100 weights — enough to bend, small enough to train', { size: 19, color: '#f2e9d8' });
          B.note(430, 548, 400, 60, 'Capacity should match the problem, not your ego.', { color: '#ffb35c', size: 15 });
          B.stamp(980, 570, '2 → 8 → 8 → 2', { size: 20, color: '#9b8cff' });
        }
      },
      {
        title: 'Train with discipline',
        narration: 'Train with a fixed split, a sane learning rate, and early stopping. Watch loss fall and accuracy rise. Save the checkpoint with the best validation score — not the last one.',
        build(B) {
          B.axes(420, 500, 700, 300, { xLabel: 'epoch →', yLabel: 'loss' });
          B.path([{ x: 440, y: 210 }, { x: 560, y: 300 }, { x: 700, y: 372 }, { x: 840, y: 410 }, { x: 980, y: 432 }, { x: 1100, y: 444 }], { color: '#5fd3c4', width: 3, dur: 1.5 });
          B.text(1110, 422, 'loss', { size: 15, color: '#5fd3c4', align: 'right' });

          B.axes(420, 604, 700, 120, {});
          B.path([{ x: 440, y: 594 }, { x: 560, y: 560 }, { x: 700, y: 520 }, { x: 840, y: 500 }, { x: 980, y: 494 }, { x: 1100, y: 492 }], { color: '#b8e986', width: 2.6, dur: 1.5 });
          B.text(1110, 476, 'accuracy', { size: 14, color: '#b8e986', align: 'right' });

          B.wire(840, 180, 840, 500, { color: '#ffb35c', width: 2, dash: [7, 6] });
          B.text(840, 160, 'save here', { size: 15, color: '#ffb35c', align: 'center' });
          B.check(840, 540, { color: '#b8e986' });
          B.text(870, 540, 'best validation', { size: 14, color: '#b8e986', mono: false });
          B.note(360, 240, 220, 96, 'Early stopping is a free regulariser. Use it.', { color: '#ffb35c', size: 15 });
        }
      },
      {
        title: 'Evaluate honestly, then ship',
        narration: 'Finally, open the test set once. Compare against a baseline, inspect the confusion matrix, and write down the failure cases. If the numbers hold, ship it — and keep monitoring in the real world.',
        build(B) {
          B.text(440, 230, 'TEST ACCURACY', { size: 16, color: '#9a93ad' });
          B.stamp(440, 300, '94.2%', { size: 54, color: '#b8e986' });
          B.text(440, 360, 'vs baseline 61%', { size: 16, color: '#9a93ad', mono: false });

          B.grid(750, 210, 2, 2, 56, { values: [[0.9, 0.1], [0.08, 0.92]], pos: '#b8e986', neg: '#ff6b8a', radius: 6, showValues: false });
          B.text(806, 342, 'confusion matrix', { size: 14, color: '#9a93ad', align: 'center', mono: false });

          B.text(440, 440, 'ship checklist', { size: 16, color: '#ffb35c' });
          B.check(450, 476, { color: '#b8e986' }); B.text(472, 476, 'test opened once', { size: 15, color: '#f2e9d8', mono: false });
          B.check(450, 512, { color: '#b8e986' }); B.text(472, 512, 'failure cases written down', { size: 15, color: '#f2e9d8', mono: false });
          B.check(450, 548, { color: '#b8e986' }); B.text(472, 548, 'monitoring in place', { size: 15, color: '#f2e9d8', mono: false });
          B.stamp(1000, 500, 'SHIP IT', { size: 30, color: '#ffb35c' });
        }
      }
    ]
  }
};

/* deterministic hash used by a couple of scripts for pixel values */
function hashv(n) {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}
