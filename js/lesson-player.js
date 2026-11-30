/* EPOCH Lesson Player — reusable, data-driven tutor player (pilot: backprop + learning rate). */
'use strict';

const LessonPlayer = (() => {
  const TERMS = {
    'forward pass':'The calculation that carries inputs through the network to produce a prediction.',
    'loss':'A number that measures how poorly a model prediction matches the target under a chosen objective.',
    'gradient':'A derivative that describes how a small parameter change affects the loss.',
    'chain rule':'A calculus rule for finding how an output changes through a sequence of connected operations.',
    'backpropagation':'An efficient application of the chain rule that computes gradients from the loss back through a network.',
    'parameter':'A value, such as a weight or bias, that training is allowed to adjust.',
    'learning rate':'A setting that scales each optimizer update. It controls how far parameters move for a given gradient.',
    'optimizer':'The algorithm that uses gradients to update model parameters.',
    'epoch':'One complete pass through every example in the training dataset.',
    'batch':'A subset of examples processed together to estimate a gradient.',
    'iteration':'One optimizer update, usually after processing one batch.',
    'autograd':'A framework feature that records tensor operations and calculates gradients automatically.',
    'overshoot':'When an update jumps past a useful low-loss region instead of settling near it.',
    'validation':'Evaluation on held-out examples used to monitor generalization and compare training choices.'
  };


  const FILM = {
    backprop: {
      scenes: [
        {from:0,to:0,stage:'HOOK',camera:'wide',focus:'vela',line:'A network gives the wrong answer. How do we find which weights deserve a change?',action:'Dr. Vela steps beside a glowing network. The output node flickers with a wrong prediction.',sound:'soft-pulse'},
        {from:1,to:2,stage:'THE FORWARD JOURNEY',camera:'push',focus:'forward',line:'Watch the information travel. Each layer performs a small calculation and passes its result onward.',action:'A bright signal travels from input through two hidden layers to the output. The numeric labels appear beside each node.',sound:'signal-flow'},
        {from:3,to:3,stage:'THE MISMATCH',camera:'close',focus:'loss',line:'Our prediction is twelve, but the target is ten. The squared error is four. That single number is the loss.',action:'Prediction and target cards slide together; the gap becomes a glowing loss value.',sound:'reveal'},
        {from:4,to:6,stage:'TRACE THE CAUSE',camera:'track-back',focus:'backward',line:'Now follow the chain in reverse. The chain rule combines local sensitivities. If paths meet at one parameter, their contributions add.',action:'The loss glow branches backward along the network. Small derivative tags attach to each connection, then merge at shared weights.',sound:'reverse-flow'},
        {from:7,to:7,stage:'PREDICT THE STEP',camera:'hold',focus:'update',line:'Pause with me. If we double the learning rate but keep the gradient fixed, what happens to the update size?',action:'The weight marker waits above a two-step scale. The comparison stays visible while the learner predicts.',sound:'near-silence'},
        {from:8,to:8,stage:'TAKE THE STEP',camera:'pull',focus:'update',line:'The optimizer now uses the gradient. Backpropagation calculated the directions; the optimizer applies the update. Those are two different jobs.',action:'A parameter marker moves by the computed amount. The equation appears only after the movement is understood.',sound:'soft-confirm'},
        {from:9,to:9,stage:'THE CODE REVEAL',camera:'wide',focus:'all',line:'PyTorch automates the derivative bookkeeping, not the idea. The forward pass, loss, backward call and optimizer step follow the same story.',action:'The code lines appear in sequence beside the same network; each line lights up as Dr. Vela names it.',sound:'resolve'}
      ]
    },
    learningRate: {
      scenes: [
        {from:0,to:0,stage:'HOOK',camera:'wide',focus:'vela',line:'You know which direction is downhill. But how large should your next step be?',action:'Dr. Vela stands on a glowing loss landscape. A small marker waits at the current parameter position.',sound:'soft-pulse'},
        {from:1,to:2,stage:'DIRECTION AND STRIDE',camera:'push',focus:'tangent',line:'The gradient describes the local slope. Gradient descent walks against it. The learning rate chooses the stride length.',action:'A tangent arrow appears, then two stride markers extend from the same starting point.',sound:'signal-flow'},
        {from:3,to:3,stage:'ONE REAL UPDATE',camera:'close',focus:'update',line:'Start at 2.0. The gradient is positive 0.8. A learning rate of 0.1 gives a step of 0.08, so the new weight is 1.92.',action:'The numeric values populate the update line one by one; the marker moves from 2.00 to 1.92.',sound:'reveal'},
        {from:4,to:4,stage:'PREDICT BEFORE REVEAL',camera:'hold',focus:'ball',line:'Now predict: if the learning rate doubles to 0.2, what is the new weight?',action:'Two stride lengths glow beside the same starting point. The answer remains hidden until prediction.',sound:'near-silence'},
        {from:5,to:6,stage:'TOO FAR OR TOO SMALL',camera:'track',focus:'ball',line:'A stride that is too large may overshoot and oscillate. A stride that is tiny can make progress painfully slow.',action:'The marker first leaps across the valley, then resets and takes tiny steps toward the bottom.',sound:'motion-contrast'},
        {from:7,to:8,stage:'TUNE WITH EVIDENCE',camera:'push',focus:'curve',line:'The right learning rate depends on the model, data and optimizer. Watch the loss and validation behavior; change one setting at a time.',action:'Loss curves compare unstable, slow and stable paths. A PyTorch optimizer setting appears beside the best path.',sound:'steady-pulse'},
        {from:9,to:9,stage:'THE TAKEAWAY',camera:'wide',focus:'all',line:'Remember the distinction: gradient gives local direction and sensitivity; learning rate scales the step.',action:'Dr. Vela walks the marker down to the valley floor. The diagram resolves into the update rule.',sound:'resolve'}
      ]
    }
  };

  const LESSONS = {
    backprop: {
      id:'backprop', title:'Backpropagation, one careful step at a time', subtitle:'Follow the error backward, then update the weights',
      visual:'backprop',
      beats:[
        {caption:'How can a network know which weight caused a bad prediction?', narration:'Imagine a team building a bridge. The bridge is too low, and the team needs to work out which measurements contributed to the mistake. A neural network faces a similar question: its prediction is wrong, but which weights should change, and by how much?', analogy:'Think of a group project: the final result is shared, so we trace each contribution instead of blaming the last person who touched it.', visualAction:{focus:'output',motion:'reveal'},terms:['parameter','loss']},
        {caption:'A network is a chain of small calculations.', narration:'A neural network is a sequence of calculations. Each layer receives numbers, multiplies them by weights, adds biases and applies an activation. The output of one layer becomes the input to the next. We call this complete left-to-right calculation the forward pass.', analogy:'Like passing a parcel through stations: each station changes the parcel a little and passes it onward.',visualAction:{focus:'forward',motion:'flow'},terms:['forward pass']},
        {caption:'First calculate a prediction; do not change weights yet.', narration:'Suppose our tiny network receives x equals 2. Its first operation is h equals 3 times x, which gives 6. The next operation is y-hat equals 2 times h, which gives 12. This is only a prediction. The weights are still 3 and 2.', analogy:'A calculator follows the recipe exactly as written. It has not learned whether the answer is good yet.',visualAction:{focus:'forward',motion:'flow'},terms:['parameter']},
        {caption:'Compare the prediction with the target.', narration:'Now suppose the correct target is 10. Our prediction is 12, so the error is 2. With squared error, the loss is 12 minus 10, squared, which equals 4. Loss is one score for how wrong this prediction is under this objective.', analogy:'A teacher compares your answer with the answer key and gives one mark for the size of the mismatch.',visualAction:{focus:'loss',motion:'reveal'},terms:['loss']},
        {caption:'Backpropagation asks how the loss changes at each step.', narration:'We now work backward from the loss. The chain rule tells us to multiply the local sensitivities along a path. For this network, y-hat equals 2 times h and h equals 3 times x. The derivative of y-hat with respect to h is 2. The derivative of h with respect to the first weight is x, which is 2.', analogy:'Trace a ripple upstream: how much did each link amplify the change that reached the final result?',visualAction:{focus:'backward',motion:'reverse'},terms:['chain rule','gradient','backpropagation']},
        {caption:'A real numeric gradient tells us the direction and strength.', narration:'For squared loss L equals prediction minus target, squared, the derivative with respect to prediction is 2 times the error. Our error is 2, so that derivative is 4. For the second weight, multiply by h, which is 6: its gradient is 24. For the first weight, multiply 4 by the second weight 2 and by x 2: its gradient is 16.', analogy:'The gradient is a sensitivity report: it says which control has the strongest effect on the final error.',visualAction:{focus:'backward',motion:'reverse'},terms:['gradient','chain rule']},
        {caption:'Common mistake: gradients are not the same as weight updates.', narration:'If one parameter influences the loss through several paths, each path contributes a derivative and those contributions are added. This gives the parameter its gradient. A common mistake is to say that backpropagation has already changed the weight. It has not: backpropagation calculates the gradient; the optimizer performs the update afterward.', analogy:'Backpropagation writes the directions on a map. The optimizer is the walker who actually takes the step.',visualAction:{focus:'backward',motion:'reverse'},terms:['backpropagation','gradient','optimizer']},
        {caption:'Prediction: what if the learning rate doubles?', narration:'Pause and predict before we reveal the update. If the gradient stays the same and the learning rate doubles, the size of this gradient-based update doubles too. It does not mean the model becomes twice as accurate. It only means the parameter step is twice as large.', analogy:'If you double the length of every step on a path, you cover twice the distance per step—not necessarily in the correct direction.',visualAction:{focus:'update',motion:'pulse'},terms:['learning rate','gradient'],pauseForQuestion:true,question:{prompt:'The gradient stays at +0.5. If the learning rate changes from 0.1 to 0.2, what happens to the update magnitude?',options:['It doubles from 0.05 to 0.10','It becomes half as large','It stays 0.05','The gradient becomes zero'],correct:0,explanation:'The update magnitude is learning rate × absolute gradient. 0.1 × 0.5 = 0.05; 0.2 × 0.5 = 0.10.'}},
        {caption:'The optimizer uses gradients to update parameters.', narration:'Backpropagation calculates gradients; an optimizer uses them to change parameters. With gradient descent, the new weight equals the old weight minus learning rate times gradient. For the second weight, 2 minus 0.1 times 24 gives -0.4. This is a single update, not a guarantee that the loss is now lower for every possible setting.', analogy:'Backpropagation writes the directions on a map. The optimizer is the walker who takes the step.',visualAction:{focus:'update',motion:'pulse'},terms:['optimizer','learning rate']},
        {caption:'PyTorch makes the bookkeeping automatic; the idea stays the same.', narration:'In PyTorch, model outputs are computed in the forward pass, a loss tensor measures the mismatch, loss.backward asks autograd to calculate gradients, and optimizer.step applies the update. optimizer.zero_grad clears gradients from the previous iteration. The sequence is the same reasoning we just did by hand.', analogy:'A spreadsheet can calculate the arithmetic for you, but you still need to understand what each cell represents.',visualAction:{focus:'all',motion:'settle'},terms:['autograd','iteration','optimizer']}
      ],
      check:{prompt:'Which statement correctly separates backpropagation from the optimizer?',options:['Backpropagation computes gradients; the optimizer uses them to update parameters','Backpropagation changes the dataset; the optimizer calculates predictions','They are exactly the same operation','The optimizer computes the target labels'],correct:0,explanation:'Backpropagation computes derivatives of loss with respect to parameters. The optimizer applies an update rule using those derivatives.'}
    },
    learningRate: {
      id:'learningRate', title:'Learning rate: choose a sensible step', subtitle:'Same slope, different step sizes',
      visual:'loss',
      beats:[
        {caption:'Why can the same gradient produce very different training?',narration:'Imagine walking down a hill in fog. You know which direction slopes downward, but you still need to choose how long each step should be. In training, the gradient gives a direction and the learning rate scales the step.',analogy:'The gradient is your compass; the learning rate is your stride length.',visualAction:{focus:'ball',motion:'reveal'},terms:['gradient','learning rate']},
        {caption:'The gradient points toward increasing loss.',narration:'A gradient is the local slope of the loss with respect to a parameter. A positive gradient means increasing that parameter would increase loss nearby. To reduce loss, gradient descent moves in the opposite direction.',analogy:'On a hillside, the steepest uphill direction tells you which way to walk to go downhill: the opposite way.',visualAction:{focus:'tangent',motion:'reveal'},terms:['gradient','loss']},
        {caption:'The learning rate scales the gradient step.',narration:'The update rule subtracts the learning rate multiplied by the gradient. The learning rate is often written as eta. It does not change the gradient itself; it controls how much of that gradient is used in one update.',analogy:'Keep the compass direction fixed, but choose whether each stride is tiny, medium or huge.',visualAction:{focus:'ball',motion:'pulse'},terms:['learning rate','parameter']},
        {caption:'Work the update with real numbers.',narration:'Let the current weight be 2.0, the gradient be positive 0.8 and the learning rate be 0.1. Multiply 0.1 by 0.8 to get 0.08. Subtract that from 2.0. The new weight is 1.92.',analogy:'You start at position 2.0 and take a measured step of 0.08 toward smaller values, landing at 1.92.',visualAction:{focus:'update',motion:'pulse'},terms:['gradient','learning rate']},
        {caption:'Prediction: what changes if eta doubles?',narration:'Before revealing the answer, predict the arithmetic. If the gradient remains 0.8 and eta doubles from 0.1 to 0.2, the update magnitude doubles from 0.08 to 0.16. The new weight becomes 1.84. Only the step size changed.',analogy:'A stride twice as long moves you twice as far for this step, while the direction stays the same.',visualAction:{focus:'ball',motion:'pulse'},terms:['learning rate'],pauseForQuestion:true,question:{prompt:'w = 2.0 and gradient = +0.8. What is the new weight when the learning rate doubles from 0.1 to 0.2?',options:['1.84','1.92','2.16','1.60'],correct:0,explanation:'w_new = 2.0 − 0.2 × 0.8 = 2.0 − 0.16 = 1.84.'}},
        {caption:'A step that is too large can overshoot.',narration:'If the learning rate is too large, an update can jump past a low-loss region. The next update may jump back across it. The loss can oscillate or even grow instead of settling. A larger learning rate is not automatically better.',analogy:'Taking a running leap down a narrow path can send you past the safe landing spot.',visualAction:{focus:'ball',motion:'overshoot'},terms:['overshoot','loss']},
        {caption:'A step that is too small can make progress painfully slow.',narration:'If the learning rate is extremely small, updates may be safe but tiny. Training can need many more iterations to make useful progress. We want a step size that is large enough to learn efficiently and small enough to remain stable.',analogy:'A thousand tiny shuffles can reach the same destination, but they take much longer.',visualAction:{focus:'ball',motion:'settle'},terms:['iteration','learning rate']},
        {caption:'The best value depends on the model and training setup.',narration:'A sensible learning rate depends on the architecture, optimizer, batch size, data and schedule. Validation behavior is useful evidence. Watch the loss curve, check for instability, and change one setting at a time.',analogy:'The right stride depends on the terrain, your balance and how far you need to travel.',visualAction:{focus:'curve',motion:'settle'},terms:['optimizer','validation']},
        {caption:'PyTorch exposes the learning rate as an optimizer setting.',narration:'In PyTorch, an optimizer is commonly created with a learning rate, for example torch.optim.SGD(model.parameters(), lr=0.1). The lr value scales the gradient update. A scheduler can change it during training, but the basic update idea remains the same.',analogy:'The optimizer is the walking rule; lr is the stride setting you give it.',visualAction:{focus:'update',motion:'settle'},terms:['optimizer','learning rate']},
        {caption:'Remember: gradient gives direction; learning rate gives step size.',narration:'The gradient tells us how loss changes locally with a parameter. Gradient descent moves opposite that gradient. The learning rate scales the step. If training jumps around, the step may be too large; if it barely moves, it may be too small. Diagnose from evidence, not guesswork.',analogy:'Compass direction plus stride length: you need both to take a useful step.',visualAction:{focus:'all',motion:'settle'},terms:['gradient','learning rate']}
      ],
      check:{prompt:'A weight is 3.0, its gradient is −0.5 and the learning rate is 0.2. What is the updated weight?',options:['2.9','3.1','2.5','3.5'],correct:1,explanation:'w_new = 3.0 − 0.2 × (−0.5) = 3.0 + 0.1 = 3.1. A negative gradient makes the subtraction increase the weight.'}
    }
  };

  function validateLesson(lesson) {
    if (!lesson || typeof lesson.id !== 'string' || !Array.isArray(lesson.beats) || lesson.beats.length < 8 || lesson.beats.length > 12) return false;
    return lesson.beats.every(beat => typeof beat.caption === 'string' && beat.caption.trim() &&
      typeof beat.narration === 'string' && beat.narration.trim() &&
      beat.visualAction && typeof beat.visualAction.focus === 'string' &&
      Array.isArray(beat.terms) && beat.terms.every(term => Object.prototype.hasOwnProperty.call(TERMS, term)) &&
      (!beat.pauseForQuestion || (beat.question && typeof beat.question.prompt === 'string' &&
        Array.isArray(beat.question.options) && beat.question.options.length >= 2 &&
        Number.isInteger(beat.question.correct) && beat.question.correct >= 0 && beat.question.correct < beat.question.options.length &&
        typeof beat.question.explanation === 'string')));
  }
  function createTimeline(beats, start = 0) {
    return { index: Math.max(0, Math.min(beats.length - 1, start)), length: beats.length,
      previous() { this.index = Math.max(0, this.index - 1); return this.index; },
      next() { this.index = Math.min(this.length - 1, this.index + 1); return this.index; },
      replay() { return this.index; },
      atEnd() { return this.index === this.length - 1; } };
  }
  function normalizeSpeed(value) { const n=Number(value); return [0.75,1,1.25].includes(n)?n:1; }
  function narrationAvailable(targetWindow) { return !!(targetWindow && 'speechSynthesis' in targetWindow && 'SpeechSynthesisUtterance' in targetWindow); }
  function createNarrator(targetWindow) {
    const available = narrationAvailable(targetWindow);
    let utterance = null, muted = false, rate = 1, voice = null, speaking=false;
    return {
      available,
      setMuted(value) { muted=!!value; if(muted) this.stop(); },
      setRate(value) { rate=normalizeSpeed(value); },
      setVoice(value) { voice=value || null; },
      stop() { if(available) targetWindow.speechSynthesis.cancel(); speaking=false; utterance=null; },
      speak(text,onEnd,onUnavailable) {
        if(muted || !available) { onUnavailable?.(); return false; }
        this.stop();
        utterance = new targetWindow.SpeechSynthesisUtterance(text);
        utterance.rate = rate;
        if(voice) utterance.voice = voice;
        utterance.onend = () => { utterance=null; onEnd?.(); };
        utterance.onerror = () => { utterance=null; onUnavailable?.(); };
        targetWindow.speechSynthesis.speak(utterance);
        return true;
      }
    };
  }

  function mount(host, chapterId, onPass, legacyMount) {
    const original = legacyMount || window.LearningCoach?.mount;
    if(chapterId !== 'backprop' || !host) return original ? original(host,chapterId,onPass) : null;
    let playlist='backprop', timeline=createTimeline(LESSONS.backprop.beats), playing=false, replaying=false, captionsOn=true, alternate=false, passed={backprop:false,learningRate:false}, unlocked=false, sceneIndex=0;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    const narrator=createNarrator(window);
    const wrap=document.createElement('section'); wrap.className='lc-wrap lc-tutor';
    wrap.innerHTML=`
      <div class="lc-heading"><span class="tag teal">DR. VELA · GUIDED LESSON</span><span class="lc-count" data-count>10 BEATS · TAKE YOUR TIME</span></div>
      <h3 class="lc-title">Backpropagation and learning rate</h3>
      <p class="lc-summary">We will build the idea from intuition, calculate with real numbers, then connect it to PyTorch.</p>
      <div class="lc-tabs" role="tablist" aria-label="Pilot lessons">
        <button type="button" class="lc-tab active" role="tab" aria-selected="true" data-playlist="backprop">Backpropagation</button>
        <button type="button" class="lc-tab" role="tab" aria-selected="false" data-playlist="learningRate">Learning rate</button>
      </div>
      <div class="lc-video-frame lc-film-frame"><div class="lc-video-top"><span class="lc-video-live">● TUTOR VISUAL</span><span class="lc-video-step" data-step>BEAT 01 / 10</span></div>
        <div class="lc-stage lc-film-stage" data-stage data-chapter="backprop" data-step="0" role="img" aria-label="A continuous tutor-led animated lesson">
          <svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path class="lc-wire lc-forward" d="M120 180 H330 H540 H780"/><circle class="lc-node lc-input" cx="120" cy="180" r="42"/><circle class="lc-node lc-hidden" cx="330" cy="180" r="52"/><circle class="lc-node lc-hidden" cx="540" cy="180" r="52"/><circle class="lc-node lc-output" cx="780" cy="180" r="42"/>
            <text x="120" y="188">x</text><text x="330" y="188">h₁</text><text x="540" y="188">h₂</text><text x="780" y="188">ŷ</text>
            <path class="lc-backwire lc-backward" d="M780 270 H540 H330 H120"/><text class="lc-label" x="450" y="90">FORWARD PASS →</text><text class="lc-label" x="450" y="315">← GRADIENTS / CHAIN RULE</text>
            <circle class="lc-backpulse" cx="780" cy="270" r="12"/><text class="lc-label" x="480" y="40">LOSS → GRADIENTS → WEIGHT UPDATE</text>
          </svg>
        </div><div class="lc-video-progress"><i data-progress></i></div>
      </div>
      <div class="lc-explainer"><div class="lc-explainer-main">
        <span class="lc-scene-kicker" data-kicker>BEAT 01 · INTUITION</span><h4 class="lc-scene-title" data-title></h4>
        <p class="lc-narration" data-caption aria-live="polite"></p><p class="lc-fallback" data-fallback role="status"></p>
        <div class="lc-question-pause" data-question hidden></div>
      </div><aside class="lc-explainer-side">
        <span class="lc-side-label">WHAT DR. VELA IS SHOWING</span><p class="lc-analogy" data-analogy></p>
        <span class="lc-side-label">KEY IDEA</span><p class="lc-detail" data-detail></p>
        <span class="lc-side-label">FORMULA / CODE</span><code class="lc-formula" data-formula></code>
        <div class="lc-glossary" data-glossary></div>
      </aside></div>
      <div class="lc-controls">
        <button class="btn btn-teal btn-sm" type="button" data-play>▶ Play</button>
        <button class="btn btn-ghost btn-sm" type="button" data-prev>← Previous</button>
        <button class="btn btn-ghost btn-sm" type="button" data-next>Next →</button>
        <button class="btn btn-ghost btn-sm" type="button" data-replay>↺ Replay beat</button>
        <label class="lc-speed-label">Speed <select data-speed aria-label="Narration speed"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option></select></label>
        <label class="lc-voice-label">Voice <select data-voice aria-label="Narration voice"><option value="">System default</option></select></label>
        <button class="btn btn-ghost btn-sm" type="button" data-mute aria-pressed="false">Mute voice</button>
        <button class="btn btn-ghost btn-sm" type="button" data-captions aria-pressed="true">Captions on</button>
        <button class="btn btn-ghost btn-sm" type="button" data-explain>Explain differently</button>
      </div>
      <details class="lc-transcript"><summary>Open full transcript</summary><ol data-transcript></ol></details>
      <div class="lc-check"><div class="lc-heading"><span class="tag amber">CHECK YOUR UNDERSTANDING</span><span class="lc-count">NO PENALTY · RETRY ANYTIME</span></div>
        <h4 class="lc-question" data-check-title></h4><div class="lc-options" data-options></div><p class="lc-feedback" data-feedback role="status" aria-live="polite">Complete both pilot checks to unlock the workbench.</p>
      </div>`;
    host.append(wrap);
    const $=selector=>wrap.querySelector(selector), stage=$('[data-stage]'), caption=$('[data-caption]'), playButton=$('[data-play]');
    const backpropSvg=stage.innerHTML;
    const lossSvg='<svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path class="lc-axis" d="M100 35 V300 H860"/><path class="lc-curve" d="M130 65 C240 90 300 275 470 250 S690 70 820 60"/><path class="lc-tangent" d="M240 130 L440 255"/><circle class="lc-ball" cx="240" cy="130" r="20"/><path class="lc-arrow" d="M265 145 L360 205"/><text class="lc-label" x="120" y="28">LOSS</text><text class="lc-label" x="760" y="335">PARAMETER →</text><text class="lc-label" x="240" y="95">CURRENT WEIGHT</text><text class="lc-label" x="480" y="280">LOWER LOSS</text></svg>';
    const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function lesson(){return LESSONS[playlist];}
    function stop(){playing=false;replaying=false;narrator.stop();stage.classList.remove('is-playing');$('[data-tutor]')?.classList.remove('is-speaking');playButton.textContent='▶ Play';}
    function render(){
      const data=lesson(),beat=data.beats[timeline.index];
      if(stage.dataset.diagram!==playlist){stage.innerHTML=playlist==='learningRate'?lossSvg:backpropSvg;stage.dataset.diagram=playlist;}
      $('[data-step]').textContent='BEAT '+String(timeline.index+1).padStart(2,'0')+' / '+data.beats.length;
      $('[data-count]').textContent=data.beats.length+' BEATS · '+data.title.toUpperCase();
      $('[data-kicker]').textContent='BEAT '+String(timeline.index+1).padStart(2,'0')+' · DR. VELA';
      $('[data-title]').textContent=beat.caption;
      caption.textContent=captionsOn?beat.narration:'Captions are off. Turn them on or open the transcript to read the explanation.';
      $('[data-analogy]').textContent=alternate?beat.analogy:beat.narration;
      $('[data-detail]').textContent=beat.terms.map(term=>term+': '+TERMS[term]).join(' ');
      const formulaReady=playlist==='backprop'?timeline.index>=8:timeline.index>=3;
      $('[data-formula]').textContent=!formulaReady?'We will write the rule after the intuition and worked example.':playlist==='backprop'?(timeline.index===9?'loss.backward()  →  optimizer.step()':'w_new = w_old − η × ∂L/∂w'):'w_new = w_old − learning_rate × gradient';
      stage.dataset.step=String(timeline.index);stage.dataset.chapter=playlist==='learningRate'?'loss':'backprop';
      stage.dataset.focus=beat.visualAction.focus;stage.dataset.motion=reduced?'none':beat.visualAction.motion;
      stage.classList.toggle('is-playing',playing&&!reduced);
      $('[data-progress]').style.width=((timeline.index+1)/data.beats.length*100)+'%';
      $('[data-prev]').disabled=timeline.index===0; $('[data-next]').disabled=timeline.atEnd();
      $('[data-explain]').setAttribute('aria-pressed',String(alternate));
      $('[data-explain]').textContent=alternate?'Show original explanation':'Explain differently';
      $('[data-question]').hidden=!beat.pauseForQuestion;
      if(beat.pauseForQuestion){
        const q=beat.question;
        $('[data-question]').innerHTML='<strong>Pause and predict</strong><p>'+esc(q.prompt)+'</p><div class="lc-options">'+q.options.map((o,i)=>'<button class="lc-option" type="button" data-prediction="'+i+'">'+String.fromCharCode(65+i)+'. '+esc(o)+'</button>').join('')+'</div><p class="lc-feedback" data-prediction-feedback role="status" aria-live="polite">Choose a prediction. The explanation will follow.</p>';
        $('[data-question]').querySelectorAll('[data-prediction]').forEach(button=>button.addEventListener('click',()=>{const correct=Number(button.dataset.prediction)===q.correct; $('[data-prediction-feedback]').textContent=(correct?'Good prediction. ':'Let us reason it through. ')+q.explanation; $('[data-prediction-feedback]').classList.toggle('is-correct',correct);}));
      } else $('[data-question]').innerHTML='';
      const glossary=$('[data-glossary]');glossary.innerHTML='';
      beat.terms.forEach(term=>{const details=document.createElement('details');details.className='lc-term';const summary=document.createElement('summary');summary.textContent=term;const definition=document.createElement('p');definition.textContent=TERMS[term];details.append(summary,definition);glossary.append(details);});
      const transcript=$('[data-transcript]');transcript.innerHTML='';
      data.beats.forEach((item,i)=>{const li=document.createElement('li');li.textContent=(i+1)+'. '+item.caption+' — '+item.narration;transcript.append(li);});
      $('[data-check-title]').textContent=data.check.prompt;
      $('[data-options]').innerHTML=data.check.options.map((o,i)=>'<button class="lc-option" type="button" data-answer="'+i+'">'+String.fromCharCode(65+i)+'. '+esc(o)+'</button>').join('');
      $('[data-feedback]').textContent=passed[playlist]?'Check passed. '+data.check.explanation:'Answer the check to record this lesson as understood. You can retry without penalty.';
      if(passed[playlist]) $('[data-options]').querySelectorAll('button').forEach(button=>button.disabled=true);
      $('[data-options]').querySelectorAll('[data-answer]').forEach(button=>button.addEventListener('click',()=>grade(Number(button.dataset.answer))));
      const voices=window.speechSynthesis?.getVoices?.()||[];
      const voiceSelect=$('[data-voice]'),current=voiceSelect.value;voiceSelect.innerHTML='<option value="">System default</option>'+voices.map((v,i)=>'<option value="'+i+'">'+esc(v.name+' ('+v.lang+')')+'</option>').join('');
      voiceSelect.value=current;
    }
    function speakBeat(){
      const beat=lesson().beats[timeline.index]; if(!beat)return;
      const scene=FILM[playlist].scenes.find(item=>timeline.index>=item.from&&timeline.index<=item.to);
      const text=(scene?.line||beat.caption+'. '+beat.narration)+' '+beat.narration;
      const spoken=narrator.speak(text,()=>{if(!playing)return;if(replaying){stop();return;}if(beat.pauseForQuestion){stop();return;}if(timeline.atEnd()){stop();return;}timeline.next();render();speakBeat();},()=>{$('[data-fallback]').textContent='Voice narration is unavailable or muted. Captions and the transcript remain available; use Next to continue.';stop();},()=>{$('[data-tutor]').classList.add('is-speaking');});
      if(spoken){$('[data-fallback]').textContent='';playButton.textContent='Ⅱ Pause';stage.classList.add('is-playing');$('[data-tutor]').classList.add('is-speaking');}
    }
    function grade(choice){const data=lesson();if(choice===data.check.correct){passed[playlist]=true;$('[data-feedback]').textContent='Understood. '+data.check.explanation; $('[data-feedback]').classList.add('is-correct');$('[data-options]').querySelectorAll('button').forEach(b=>b.disabled=true);if(passed.backprop&&passed.learningRate&&!unlocked){unlocked=true;stop();onPass?.();$('[data-feedback]').textContent+=' Both pilot lessons are complete. The workbench is now unlocked.';}}else{$('[data-feedback]').textContent='Not quite. '+data.check.explanation+' Take your time and try again.';}}
    function switchPlaylist(id){stop();playlist=id;timeline=createTimeline(lesson().beats);alternate=false;wrap.querySelectorAll('[data-playlist]').forEach(b=>{const active=b.dataset.playlist===id;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});render();}
    playButton.addEventListener('click',()=>{if(playing){stop();return;}replaying=false;if(timeline.atEnd())timeline=createTimeline(lesson().beats);playing=true;render();speakBeat();});
    $('[data-prev]').addEventListener('click',()=>{stop();timeline.previous();render();});
    $('[data-next]').addEventListener('click',()=>{stop();timeline.next();render();});
    $('[data-replay]').addEventListener('click',()=>{stop();render();if(!narrator.available)$('[data-fallback]').textContent='Captions-only mode: reread this beat, then use Next to continue.';else{playing=true;replaying=true;speakBeat();}});
    $('[data-speed]').addEventListener('change',event=>{narrator.setRate(event.target.value);if(playing){stop();playing=true;speakBeat();}});
    $('[data-voice]').addEventListener('change',event=>{const voices=window.speechSynthesis?.getVoices?.()||[];narrator.setVoice(event.target.value===''?null:voices[Number(event.target.value)]||null);if(playing){stop();playing=true;speakBeat();}});
    $('[data-mute]').addEventListener('click',event=>{const muted=event.currentTarget.getAttribute('aria-pressed')!=='true';narrator.setMuted(muted);event.currentTarget.setAttribute('aria-pressed',String(muted));event.currentTarget.textContent=muted?'Voice muted':'Mute voice';if(muted)stop();});
    $('[data-captions]').addEventListener('click',event=>{captionsOn=!captionsOn;event.currentTarget.setAttribute('aria-pressed',String(captionsOn));event.currentTarget.textContent='Captions '+(captionsOn?'on':'off');render();});
    $('[data-explain]').addEventListener('click',()=>{alternate=!alternate;render();});
    wrap.querySelectorAll('[data-playlist]').forEach(button=>button.addEventListener('click',()=>switchPlaylist(button.dataset.playlist)));
    const onVoices=()=>{if(host.isConnected)render();};window.speechSynthesis?.addEventListener?.('voiceschanged',onVoices);
    render();
    return ()=>{stop();window.speechSynthesis?.removeEventListener?.('voiceschanged',onVoices);wrap.remove();};
  }

  function install(){
    if(!window.LearningCoach || window.LearningCoach.__lessonPlayerInstalled)return;
    const legacyMount=window.LearningCoach.mount.bind(window.LearningCoach);
    window.LearningCoach.mount=function(host,chapterId,onPass){return mount(host,chapterId,onPass,legacyMount);};
    window.LearningCoach.__lessonPlayerInstalled=true;
  }
  return {LESSONS,TERMS,FILM,validateLesson,createTimeline,normalizeSpeed,narrationAvailable,createNarrator,mount,install};
})();

window.LessonPlayer=LessonPlayer;
LessonPlayer.install();
