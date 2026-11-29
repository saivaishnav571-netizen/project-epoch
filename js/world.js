/* EPOCH Overworld — mentor-led world map and mission routing. */
'use strict';
const World = (() => {
  const root = document.getElementById('world');
  if (!root) return { open(){}, close(){}, refresh(){} };
  const regions = [
    { id:'origins', name:'Origin Village', icon:'✦', chapters:['neuron','loss'], mood:'amber', lore:'Where every model begins: signals, weights and the first descent.' },
    { id:'workshop', name:'Gradient Foundry', icon:'⚙', chapters:['backprop','data'], mood:'violet', lore:'Learn how networks assign credit and how honest data earns trust.' },
    { id:'wilds', name:'Vision Wilds', icon:'◈', chapters:['conv'], mood:'green', lore:'Teach machines to see edges, shapes and visual structure.' },
    { id:'archives', name:'Token Archives', icon:'⌘', chapters:['token'], mood:'blue', lore:'Explore embeddings, attention and the language of transformers.' },
    { id:'citadel', name:'The Model Citadel', icon:'⬡', chapters:['forge'], mood:'rose', lore:'Bring the pieces together and forge a network from first principles.' }
  ];
  const mentors = [
    { id:'vela', name:'Dr. Vela', role:'Your field mentor', icon:'✧', color:'amber',
      lines:()=>['Welcome to the Frontier, researcher. The world is bigger than one lab. Every region represents a skill you will need as an AI engineer.','Follow the glowing route. I will explain the why; the experiments will teach you the how.','Tell me where you are in the route and I will point you to your next experiment.'] },
    { id:'ada', name:'Ada', role:'Mathematics cartographer', icon:'∑', color:'violet',
      lines:()=>['I map the mathematics beneath machine learning: vectors, matrices, probability and derivatives.','Do not memorise formulas in isolation. Ask what each quantity represents, then test it with numbers.','I can help you connect the equations to the experiment you are currently working on.'] },
    { id:'lin', name:'Lin', role:'Data ranger', icon:'⌁', color:'teal',
      lines:()=>['A model is only as trustworthy as the evidence it learns from.','You will learn data cleaning, splits, leakage, baselines, metrics and error analysis.','Bring me your validation strategy when you reach the data missions.'] },
    { id:'noor', name:'Noor', role:'Applied AI explorer', icon:'◉', color:'blue',
      lines:()=>['Computer vision and language models look different, but both learn useful representations from data.','In the Vision Wilds, kernels discover local patterns. In the Token Archives, attention connects context.','I can help you choose a vision or language experiment when those provinces become available.'] },
    { id:'forge', name:'The Forgekeeper', role:'Engineering guild master', icon:'⬡', color:'rose',
      lines:()=>['A notebook experiment is not yet an engineered system.','A real engineer tests assumptions, tracks experiments, packages a model, serves predictions, monitors drift and documents trade-offs.','The Citadel is your capstone. You will combine the foundations into a reproducible project and defend your decisions.'] }
  ];

  const guildPath = [
    {name:'01 · Python & maths',level:'FOUNDATION',goal:'Write clean Python; use NumPy; reason about vectors, matrices, probability and derivatives.',build:'A from-scratch NumPy linear regression with gradient descent; use the Mathematics for Machine Learning book for the maths spine.',course:'Harvard · CS50P Python',url:'https://cs50.harvard.edu/python/'},
    {name:'02 · Data engineering for ML',level:'DATA',goal:'SQL, pandas, cleaning, missing values, leakage-safe splits, reproducible pipelines and exploratory analysis.',build:'A documented data-quality and feature-engineering pipeline.',course:'Kaggle Learn · Pandas + Data Cleaning',url:'https://www.kaggle.com/learn'},
    {name:'03 · Classical machine learning',level:'CORE ML',goal:'Regression, classification, trees, random forests, boosting, clustering, feature engineering and baselines.',build:'A tabular prediction project with a baseline and tuned model.',course:'Google · Machine Learning Crash Course',url:'https://developers.google.com/machine-learning/crash-course'},
    {name:'04 · Evaluation & responsible ML',level:'TRUST',goal:'Cross-validation, metrics, calibration, imbalanced data, error analysis, fairness, explainability and uncertainty.',build:'An evaluation report with confusion matrix, precision/recall and model card.',course:'scikit-learn · User Guide',url:'https://scikit-learn.org/stable/user_guide.html'},
    {name:'05 · Deep learning with PyTorch',level:'DEEP LEARNING',goal:'Tensors, autograd, modules, optimizers, regularization, training loops, GPU workflows and experiment tracking.',build:'A reproducible PyTorch training pipeline with checkpoints.',course:'fast.ai · Practical Deep Learning for Coders',url:'https://course.fast.ai/'},
    {name:'06 · Computer vision & sequence models',level:'SPECIALIZATION',goal:'CNNs, transfer learning, augmentation, detection/segmentation concepts, sequence modelling and evaluation.',build:'A vision model with a clean test set and error gallery.',course:'PyTorch · Tutorials',url:'https://pytorch.org/tutorials/'},
    {name:'07 · NLP, transformers & LLMs',level:'LANGUAGE AI',goal:'Tokenization, embeddings, attention, transformer blocks, prompting, fine-tuning, inference and evaluation.',build:'A small transformer experiment plus an evaluated task-specific LLM workflow.',course:'Hugging Face · LLM Course',url:'https://huggingface.co/learn/llm-course'},
    {name:'08 · RAG, agents & generative AI',level:'GENAI',goal:'Retrieval, chunking, vector search, reranking, tool use, agent workflows, guardrails and evals.',build:'A grounded RAG assistant with citations and a regression evaluation set.',course:'Hugging Face · Agents Course',url:'https://huggingface.co/learn/agents-course'},
    {name:'09 · Deployment, MLOps & capstone',level:'PRODUCTION',goal:'APIs, Docker, CI/CD, model/version tracking, monitoring, drift, latency, cost and rollback.',build:'A deployed end-to-end ML product with tests, monitoring and technical documentation.',course:'Full Stack Deep Learning',url:'https://fullstackdeeplearning.com/'}
  ];
  let open = false;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function current() {
    const next = Save.nextUp();
    const chapter = next ? CHAPTER[next] : null;
    const region = regions.find(r => r.chapters.includes(next)) || null;
    return { next, chapter, region, done: Save.doneCount() };
  }
  function regionDone(r) { return r.chapters.every(id => Save.isDone(id)); }
  function regionUnlocked(r) {
    const first = ORDER.indexOf(r.chapters[0]);
    return first <= 0 || Save.doneCount() >= first;
  }
  function render() {
    const s = current();
    const percent = Math.round(s.done / ORDER.length * 100);
    const nextStage = s.chapter?.stages?.find(stage => !Save.objDone(s.next, stage.id));
    const quest = s.chapter
      ? '<div class="world-quest"><div class="world-quest-kicker">✦ YOUR ACTIVE QUEST</div><div class="world-quest-title">'+esc(s.chapter.title)+'</div><p>'+esc(s.chapter.blurb)+'</p><div class="world-next-objective"><small>NEXT OBJECTIVE</small><strong>'+esc(nextStage?.label || 'Review the chapter and claim your badge')+'</strong></div><div class="world-quest-meta"><span>REGION · '+esc(s.region?.name || 'THE FRONTIER')+'</span><span>REWARD · '+esc(s.chapter.xp)+' XP + badge</span></div><button class="btn btn-primary world-enter" data-enter>ENTER THE GRADIENT LAB →</button></div>'
      : '<div class="world-quest world-complete"><div class="world-quest-kicker">✦ FOUNDATIONS COMPLETE</div><div class="world-quest-title">The frontier is yours.</div><p>You have completed the original seven interactive labs. Your next guild path is advanced engineering: Python, data systems, classical ML, deployment and MLOps.</p><button class="btn btn-primary world-enter" data-enter>RETURN TO THE LAB →</button></div>';
    root.innerHTML = '<div class="world-sky"><div class="world-top"><div><div class="world-eyebrow">EPOCH · THE FRONTIER</div><h1>Beyond the Lab</h1><p>Explore. Meet your mentors. Follow the path to becoming an AI engineer.</p></div><div class="world-record"><strong>'+s.done+' / '+ORDER.length+'</strong><span>CORE LABS CLEARED</span><div class="world-progress"><i style="width:'+percent+'%"></i></div></div></div><div class="world-map-wrap"><div class="world-map-title">THE FIVE PROVINCES <span>Follow the lantern trail</span></div><div class="world-map"><svg class="world-trail" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true"><path d="M110 290 C160 210 220 210 290 250 S430 330 500 235 S650 110 730 185 S850 310 910 190" /><path class="world-trail-glow" d="M110 290 C160 210 220 210 290 250 S430 330 500 235 S650 110 730 185 S850 310 910 190" /></svg>'+regions.map((r,i)=>{const done=regionDone(r), unlocked=regionUnlocked(r);return '<button class="world-region '+r.mood+(done?' cleared':'')+(!unlocked?' locked':'')+'" data-region="'+r.id+'" style="--x:'+([11,30,50,73,91][i])+'%;--y:'+([69,59,56,31,46][i])+'%" '+(!unlocked?'disabled':'')+'><span class="world-region-orb">'+(done?'✓':r.icon)+'</span><strong>'+esc(r.name)+'</strong><small>'+(done?'REGION CLEARED':unlocked?'AVAILABLE':'LOCKED · COMPLETE THE ROUTE')+'</small><em>'+r.chapters.filter(id=>Save.isDone(id)).length+'/'+r.chapters.length+' missions</em></button>';}).join('')+'<div class="world-landmark landmark-one">✧<small>STARFALL LAKE</small></div><div class="world-landmark landmark-two">♧<small>OLD GROVE</small></div><div class="world-landmark landmark-three">⌁<small>DATA RIVER</small></div></div></div><div class="world-lower"><section class="world-mentors"><div class="world-section-head"><div><span>THE GUILD</span><h2>Meet your mentors</h2></div><small>Talk to them for directions</small></div><div class="world-mentor-grid">'+mentors.map(m=>'<button class="world-mentor '+m.color+'" data-mentor="'+m.id+'"><span class="world-mentor-avatar">'+m.icon+'</span><span><strong>'+esc(m.name)+'</strong><small>'+esc(m.role)+'</small></span><b>↗</b></button>').join('')+'</div></section>'+quest+'</div><section class="world-curriculum"><div class="world-section-head"><div><span>THE ENGINEERING GUILD</span><h2>Road to AI / ML Engineer</h2></div><small>9 proof-of-skill quests · curated learning path</small></div><p class="world-curriculum-intro">The seven Gradient Lab chapters are your neural-network foundation, not the finish line. Complete this broader path to build the practical skills expected of an AI/ML engineer. Each quest ends with a real artifact, not just a quiz.</p><div class="world-curriculum-grid">'+guildPath.map((p,i)=>'<article class="world-course"><div class="world-course-top"><span>'+esc(p.level)+'</span><b>'+String(i+1).padStart(2,'0')+'</b></div><h3>'+esc(p.name)+'</h3><p>'+esc(p.goal)+'</p><div class="world-course-proof"><small>PROOF OF SKILL</small><p>'+esc(p.build)+'</p></div><a href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">'+esc(p.course)+' ↗</a></article>').join('')+'</div></section><footer class="world-foot"><span>WASD / ARROWS · EXPLORE THE LAB AFTER ARRIVAL</span><span>PROGRESS SAVES AUTOMATICALLY · NO STREAK PENALTIES</span></footer></div>';
    root.querySelector('[data-enter]')?.addEventListener('click',()=>{Sound.sfx('open');close();window.dispatchEvent(new CustomEvent('enter-gradient-lab'));});
    root.querySelectorAll('[data-mentor]').forEach(btn=>btn.addEventListener('click',()=>talk(btn.dataset.mentor)));
    root.querySelectorAll('[data-region]').forEach(btn=>btn.addEventListener('click',()=>showRegion(btn.dataset.region)));
  }
  function talk(id) {
    const m=mentors.find(x=>x.id===id); if(!m)return;
    const lines=m.lines().map(text=>({who:'vela',name:m.name.toUpperCase(),color:'var(--'+m.color+')',text}));
    const s=current();
    if (s.chapter) {
      const stage=s.chapter.stages?.find(item=>!Save.objDone(s.next,item.id));
      lines.push({who:'vela',name:m.name.toUpperCase(),color:'var(--'+m.color+')',text:'YOUR CURRENT QUEST: **'+s.chapter.title+'**. Next objective: **'+(stage?.label || 'Review the chapter and claim your badge')+'**. '+s.chapter.blurb+' Enter the Gradient Lab and follow the amber quest marker.'});
    } else {
      lines.push({who:'vela',name:m.name.toUpperCase(),color:'var(--'+m.color+')',text:'You have cleared all seven foundation labs. Your next route is the nine-stage Engineering Guild path below: start with Python and maths, then data systems, classical ML, evaluation, deep learning, LLMs and production MLOps.'});
    }
    Dialogue.play(lines,()=>{ if(open) render(); });
  }
  function showRegion(id) {
    const r=regions.find(x=>x.id===id); if(!r)return;
    const next=r.chapters.find(cid=>!Save.isDone(cid));
    const text=regionDone(r)?'Every mission in this province is complete. Revisit its labs to improve your understanding.':next?CHAPTER[next].title+': '+CHAPTER[next].blurb:'This province is part of your next journey.';
    Dialogue.play([{who:'sys',text:'**'+r.name.toUpperCase()+'** — '+r.lore},{who:'vela',text:text},{who:'vela',text:'Talk to Dr. Vela or enter the Gradient Lab to continue your active mission.'}],()=>{if(open)render();});
  }
  function openWorld() { open=true; render(); root.classList.remove('hidden'); document.body.classList.add('world-open'); }
  function close() { open=false; root.classList.add('hidden'); document.body.classList.remove('world-open'); }
  function refresh() { if(open) render(); }
  return { open:openWorld, close, refresh, get isOpen(){return open;} };
})();
