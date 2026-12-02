/* EPOCH Frontier — deterministic world layout and ambient wildlife.
   Plain world data is generated separately from the Canvas renderer so seeds and
   navigation safety can be tested without a browser. */
'use strict';

(() => {
  const WIDTH = 1920, HEIGHT = 1280;
  const SPAWN = { x: 960, y: 1095 };
  const GATE = { x: 960, y: 1180 };
  const QUESTS = [
    { id:'neuron', x:320, y:610, region:'origins', name:'The First Spark', color:'#ffbd70', short:'NEURON' },
    { id:'loss', x:380, y:470, region:'origins', name:'The Meadow Signal', color:'#f0c16e', short:'LOSS' },
    { id:'backprop', x:760, y:360, region:'workshop', name:'Gradient Foundry', color:'#b6a2ff', short:'BACKPROP' },
    { id:'data', x:900, y:520, region:'workshop', name:'The Copper Archive', color:'#d49a68', short:'DATA' },
    { id:'conv', x:1190, y:330, region:'wilds', name:'Vision Wilds', color:'#b9e78e', short:'CONV' },
    { id:'token', x:1560, y:520, region:'archives', name:'Token Archives', color:'#7fd3e8', short:'TOKENS' },
    { id:'forge', x:1280, y:940, region:'citadel', name:'Model Citadel', color:'#ff8f86', short:'FORGE' }
  ];
  const REGIONS = [
    { id:'origins', name:'ORIGIN VILLAGE', x:330, y:570, radius:315, tone:'#7d9f61',
      trees:['oak_tree','autumn_tree'], plants:['berry_bush','wildflower_patch','golden_reeds','fern_cluster'] },
    { id:'workshop', name:'GRADIENT FOUNDRY', x:720, y:420, radius:310, tone:'#b47b54',
      trees:['autumn_tree','pine_tree','oak_tree'], plants:['mossy_boulder','golden_reeds','berry_bush','fern_cluster'] },
    { id:'wilds', name:'VISION WILDS', x:1190, y:360, radius:310, tone:'#4b8979',
      trees:['moonwillow_tree','pine_tree','oak_tree'], plants:['fern_cluster','mushroom_cluster','wildflower_patch','berry_bush'] },
    { id:'archives', name:'TOKEN ARCHIVES', x:1580, y:570, radius:292, tone:'#77749b',
      trees:['moonwillow_tree','pine_tree'], plants:['mossy_boulder','mushroom_cluster','wildflower_patch','golden_reeds'] },
    { id:'citadel', name:'MODEL CITADEL', x:1320, y:910, radius:300, tone:'#85869a',
      trees:['pine_tree','autumn_tree'], plants:['mossy_boulder','golden_reeds','fern_cluster','mushroom_cluster'] }
  ];
  // An authored route connects the arrival clearing to every chapter stop and back.
  const TRAIL = [
    [960,1095],[820,940],[610,810],[430,700],[320,610],[380,470],
    [560,400],[760,360],[900,520],[1050,440],[1190,330],[1390,350],
    [1560,520],[1640,650],[1510,800],[1280,940],[1200,1050]
  ];

  function distanceToSegment(px, py, ax, ay, bx, by) {
    const dx=bx-ax, dy=by-ay, len=dx*dx+dy*dy;
    const t=len ? Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/len)) : 0;
    return Math.hypot(px-(ax+t*dx), py-(ay+t*dy));
  }
  function distanceToTrail(x,y) {
    let best=Infinity;
    for(let i=1;i<TRAIL.length;i++){
      const a=TRAIL[i-1],b=TRAIL[i];
      best=Math.min(best,distanceToSegment(x,y,a[0],a[1],b[0],b[1]));
    }
    return best;
  }
  function makeRng(seed) {
    let a=seed>>>0;
    return function(){
      a=(a+0x6D2B79F5)>>>0;
      let t=a;
      t=Math.imul(t^(t>>>15),t|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function generate(seed=0x45504f43) {
    const rng=makeRng(seed);
    const decor=[];
    let nextId=0;
    const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
    function place(region, list, count, solid, size){
      let made=0, attempts=0;
      while(made<count && attempts<count*80){
        attempts++;
        const angle=rng()*Math.PI*2, radius=Math.sqrt(rng())*region.radius;
        const x=region.x+Math.cos(angle)*radius;
        const y=region.y+Math.sin(angle)*radius*.76;
        if(x<52||x>WIDTH-52||y<52||y>HEIGHT-52)continue;
        if(distanceToTrail(x,y)<(solid?72:24))continue;
        if(QUESTS.some(q=>dist(x,y,q.x,q.y)<(solid?92:54)))continue;
        if(dist(x,y,SPAWN.x,SPAWN.y)<130||dist(x,y,GATE.x,GATE.y)<132)continue;
        if(decor.some(d=>d.solid&&dist(x,y,d.x,d.y)<34))continue;
        const sprite=list[Math.floor(rng()*list.length)];
        decor.push({id:nextId++,sprite,x,y,scale:size[0]+rng()*(size[1]-size[0]),
          solid:!!solid,radius:solid?12:0,phase:rng()*Math.PI*2,region:region.id});
        made++;
      }
    }
    for(const region of REGIONS){
      place(region,region.trees,18,true,[.82,1.22]);
      place(region,region.plants,27,false,[.62,1.04]);
      place(region,['mossy_boulder','mushroom_cluster'],7,false,[.72,1.12]);
    }
    /* Edge planting along the route: the walk between chapters should never
       feel like an empty field, so every segment gets a little undergrowth. */
    const edgePlants=['fern_cluster','wildflower_patch','berry_bush','golden_reeds','mossy_boulder','mushroom_cluster'];
    for(let i=1;i<TRAIL.length;i++){
      const a=TRAIL[i-1],b=TRAIL[i];
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
      const nx=-dy/len,ny=dx/len,count=Math.max(2,Math.round(len/120));
      for(let k=0;k<count;k++)for(const side of [-1,1]){
        if(rng()>.58)continue;
        const t=(k+.5)/count+(rng()-.5)*.3;
        const off=(56+rng()*54)*side;
        const x=a[0]+dx*t+nx*off,y=a[1]+dy*t+ny*off;
        if(x<52||x>WIDTH-52||y<52||y>HEIGHT-52)continue;
        if(distanceToTrail(x,y)<44)continue;
        if(QUESTS.some(q=>dist(x,y,q.x,q.y)<58))continue;
        if(dist(x,y,SPAWN.x,SPAWN.y)<96||dist(x,y,GATE.x,GATE.y)<96)continue;
        decor.push({id:nextId++,sprite:edgePlants[Math.floor(rng()*edgePlants.length)],x,y,
          scale:.6+rng()*.42,solid:false,radius:0,phase:rng()*Math.PI*2,region:'trail'});
      }
    }
    const wildlife = [
      {id:'fawn-01',species:'deer',x:185,y:735,wander:48,speed:54,fear:122},
      {id:'hare-01',species:'rabbit',x:520,y:670,wander:34,speed:66,fear:84},
      {id:'fox-01',species:'fox',x:650,y:630,wander:58,speed:48,fear:96},
      {id:'owl-01',species:'owl',x:1330,y:255,wander:8,speed:0,fear:0},
      {id:'butterflies-01',species:'butterflies',x:1110,y:490,wander:34,speed:0,fear:0},
      {id:'songbird-01',species:'songbird',x:1665,y:410,wander:44,speed:24,fear:72},
      {id:'fawn-02',species:'deer',x:1450,y:850,wander:42,speed:52,fear:118},
      {id:'hare-02',species:'rabbit',x:1390,y:1030,wander:28,speed:64,fear:80}
    ].map((animal,i)=>({...animal,homeX:animal.x,homeY:animal.y,phase:rng()*Math.PI*2,
      state:'idle',timer:0,seed:rng(),fleeX:0,fleeY:0}));
    return {seed:seed>>>0,decor,wildlife};
  }
  function validate(world) {
    const problems=[];
    if(SPAWN.x<0||SPAWN.x>WIDTH||SPAWN.y<0||SPAWN.y>HEIGHT)problems.push('spawn outside bounds');
    if(GATE.x<0||GATE.x>WIDTH||GATE.y<0||GATE.y>HEIGHT)problems.push('gate outside bounds');
    for(const q of QUESTS){
      if(q.x<0||q.x>WIDTH||q.y<0||q.y>HEIGHT)problems.push(q.id+': quest outside bounds');
      if(distanceToTrail(q.x,q.y)>2)problems.push(q.id+': quest marker disconnected from authored path');
    }
    for(const d of world.decor){
      if(d.x<0||d.x>WIDTH||d.y<0||d.y>HEIGHT)problems.push('decoration outside bounds');
      if(d.solid && distanceToTrail(d.x,d.y)<64)problems.push('tree collision intrudes on main path');
      if(d.solid && QUESTS.some(q=>Math.hypot(d.x-q.x,d.y-q.y)<88))problems.push('tree collision crowds a quest');
      if(d.solid && Math.hypot(d.x-SPAWN.x,d.y-SPAWN.y)<126)problems.push('tree collision crowds arrival');
    }
    return problems;
  }
  // Ambient fauna uses a tiny, legible FSM: idle/wander -> flee -> return.
  // Perception is squared distance only; there is no omniscient chase or pathfinding.
  function updateWildlife(world, player, dt) {
    for(const a of world.wildlife){
      a.phase+=dt*(a.species==='butterflies'?2.0:0.72);
      if(a.species==='owl'){
        a.bob=Math.sin(a.phase*2.1)*1.4;
        continue;
      }
      if(a.species==='butterflies'){
        a.x=a.homeX+Math.cos(a.phase)*a.wander;
        a.y=a.homeY+Math.sin(a.phase*1.4)*a.wander*.55;
        continue;
      }
      const dx=a.x-player.x,dy=a.y-player.y,d2=dx*dx+dy*dy;
      const fear2=a.fear*a.fear;
      if(a.state!=='flee' && d2<fear2){
        const d=Math.max(1,Math.sqrt(d2));
        a.fleeX=dx/d;a.fleeY=dy/d;a.state='flee';a.timer=1.15;
      }
      if(a.state==='flee'){
        a.timer-=dt;
        a.x+=a.fleeX*a.speed*dt;a.y+=a.fleeY*a.speed*dt;
        if(a.timer<=0)a.state='return';
      }else if(a.state==='return'){
        const hx=a.homeX-a.x,hy=a.homeY-a.y,hd=Math.hypot(hx,hy);
        if(hd<8){a.x=a.homeX;a.y=a.homeY;a.state='idle';}
        else{const step=Math.min(hd,a.speed*.52*dt);a.x+=hx/hd*step;a.y+=hy/hd*step;}
      }else{
        const tx=a.homeX+Math.sin(a.phase)*a.wander*.36;
        const ty=a.homeY+Math.cos(a.phase*.77)*a.wander*.3;
        a.x+=(tx-a.x)*Math.min(1,dt*1.1);a.y+=(ty-a.y)*Math.min(1,dt*1.1);
      }
    }
  }

  window.FrontierWorld={
    WIDTH,HEIGHT,SPAWN,GATE,QUESTS,REGIONS,TRAIL,
    generate,validate,distanceToTrail,updateWildlife
  };
})();