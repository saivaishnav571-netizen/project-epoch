/* EPOCH Frontier renderer — a cached, scrolling pixel-art landscape. */
'use strict';

(() => {
  const W=640,H=360,FW=window.FrontierWorld,WW=FW.WIDTH,WH=FW.HEIGHT;
  const atlas=new Image();atlas.decoding='async';atlas.src='assets/world/nature-atlas.svg';
  const cells={
    oak_tree:[0,0],pine_tree:[1,0],moonwillow_tree:[2,0],autumn_tree:[3,0],
    berry_bush:[0,1],fern_cluster:[1,1],wildflower_patch:[2,1],golden_reeds:[3,1],
    mossy_boulder:[0,2],mushroom_cluster:[1,2],spotted_deer:[2,2],red_fox:[3,2],
    white_rabbit:[0,3],great_owl:[1,3],blue_butterflies:[2,3],songbird:[3,3]
  };
  const base=document.createElement('canvas');base.width=WW;base.height=WH;
  paintBase(base.getContext('2d'));

  /* Lanterns are spaced along the authored trail so the walk between chapters
     is lit. Positions are deterministic, so they never move between visits.
     Landmarks and quest clearings are skipped so nothing overlaps a building. */
  const lanterns=(()=>{
    const out=[],pts=FW.TRAIL,step=168,gap=46;
    const blocked=[[230,670,155],[640,260,170],[1050,545,140],[1710,620,155],[1430,1030,180]];
    let carry=0,side=1;
    for(let i=1;i<pts.length;i++){
      const ax=pts[i-1][0],ay=pts[i-1][1],bx=pts[i][0],by=pts[i][1];
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
      let d=carry;
      while(d<len){
        const x=ax+ux*d+nx*side*gap,y=ay+uy*d+ny*side*gap;
        const clear=x>44&&x<FW.WIDTH-44&&y>44&&y<FW.HEIGHT-44
          &&!FW.QUESTS.some(q=>Math.hypot(x-q.x,y-q.y)<96)
          &&!blocked.some(b=>Math.hypot(x-b[0],y-b[1])<b[2])
          &&Math.hypot(x-FW.GATE.x,y-FW.GATE.y)>132
          &&Math.hypot(x-FW.SPAWN.x,y-FW.SPAWN.y)>96;
        if(clear)out.push({x,y,seed:out.length*1.618+.37});
        side*=-1;d+=step;
      }
      carry=d-len;
    }
    /* a pair flanking the return gate, so the arrival point is always lit */
    out.push({x:FW.GATE.x-52,y:FW.GATE.y-18,seed:2.1});
    out.push({x:FW.GATE.x+52,y:FW.GATE.y-18,seed:4.7});
    return out;
  })();

  function traceTrail(c){
    const pts=FW.TRAIL;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length-1;i++){
      const mx=(pts[i][0]+pts[i+1][0])*.5,my=(pts[i][1]+pts[i+1][1])*.5;
      c.quadraticCurveTo(pts[i][0],pts[i][1],mx,my);
    }
    c.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
  }
  function paintBase(c){
    const g=c.createLinearGradient(0,0,WW,WH);
    g.addColorStop(0,'#355a4a');g.addColorStop(.34,'#3b5b4b');g.addColorStop(.68,'#354a4b');g.addColorStop(1,'#343449');
    c.fillStyle=g;c.fillRect(0,0,WW,WH);
    for(let i=0;i<620;i++){
      const x=(i*977+Math.sin(i*1.73)*181+WW)%WW,y=(i*613+Math.cos(i*.91)*123+WH)%WH,r=10+(i%7)*5;
      c.fillStyle=i%3===0?'rgba(151,174,107,.055)':'rgba(8,25,31,.05)';
      c.beginPath();c.ellipse(x,y,r*1.7,r,((i%9)-4)*.08,0,Math.PI*2);c.fill();
    }
    const tones=[['rgba(124,159,90,.26)',330,570,345],['rgba(183,119,76,.22)',720,420,330],
      ['rgba(35,111,92,.26)',1190,360,345],['rgba(96,92,142,.24)',1580,570,315],['rgba(112,116,147,.25)',1320,910,320]];
    for(const [color,x,y,r] of tones)for(let i=0;i<22;i++){
      const a=i*2.399,rr=r*(.22+(i%6)*.12);c.fillStyle=color;c.beginPath();
      c.ellipse(x+Math.cos(a)*rr*.62,y+Math.sin(a)*rr*.5,rr*.64,rr*.42,a*.13,0,Math.PI*2);c.fill();
    }
    /* quiet meadow scatter — tufts and tiny flowers keep the open ground from
       reading as one flat wash between the landmark clearings */
    const hs=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};
    for(let i=0;i<2800;i++){
      const x=hs(i*1.37)*WW,y=hs(i*2.71+9)*WH;
      if(x<20||y<20||x>WW-20||y>WH-20||FW.distanceToTrail(x,y)<36)continue;
      if(i%9<1){
        const tone=['rgba(232,160,184,.4)','rgba(240,201,114,.38)','rgba(191,164,226,.34)','rgba(226,224,207,.3)'][i%4];
        c.fillStyle=tone;
        c.fillRect(x,y-4,1,1);c.fillRect(x-2,y-2,1,1);c.fillRect(x+2,y-2,1,1);c.fillRect(x,y,1,1);
        c.strokeStyle='rgba(150,180,116,.28)';c.lineWidth=1;
        c.beginPath();c.moveTo(x,y);c.lineTo(x,y+3);c.stroke();
      }else{
        c.strokeStyle='rgba(166,198,136,'+(.13+(i%4)*.035).toFixed(3)+')';c.lineWidth=1;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y-2-(i%2));c.moveTo(x+2,y);c.lineTo(x+2,y-3);c.stroke();
      }
    }
    // copper outcrops in the Foundry
    for(let i=0;i<13;i++){
      const x=560+(i%5)*70,y=190+Math.floor(i/5)*70;
      c.fillStyle='rgba(73,53,47,.36)';c.beginPath();c.ellipse(x,y,34+(i%3)*12,19+(i%4)*5,-.3,0,Math.PI*2);c.fill();
      c.fillStyle='rgba(204,142,91,.16)';c.beginPath();c.ellipse(x-5,y-8,24,9,-.3,0,Math.PI*2);c.fill();
    }
    // winding blue river with a hand-built bridge on the main trail
    c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(1270,170);c.bezierCurveTo(1390,260,1330,390,1490,440);
    c.bezierCurveTo(1640,495,1690,420,1780,570);c.bezierCurveTo(1830,670,1710,790,1800,900);
    c.strokeStyle='rgba(22,43,50,.62)';c.lineWidth=112;c.stroke();c.strokeStyle='#2e7180';c.lineWidth=88;c.stroke();
    c.strokeStyle='rgba(111,190,184,.22)';c.lineWidth=48;c.stroke();
    c.save();c.translate(1450,424);c.rotate(.48);c.fillStyle='rgba(11,22,28,.36)';c.fillRect(-88,-23,176,48);
    c.fillStyle='#8a755d';c.fillRect(-84,-20,168,40);c.fillStyle='#c5a47a';
    for(let x=-74;x<78;x+=18)c.fillRect(x,-15,10,30);
    c.fillStyle='#544b4b';c.fillRect(-88,-26,176,5);c.fillRect(-88,21,176,5);c.restore();
    // three-layer path: dark edge, packed earth and warm worn centre
    traceTrail(c);c.strokeStyle='rgba(20,28,28,.36)';c.lineWidth=52;c.lineCap='round';c.stroke();
    traceTrail(c);c.strokeStyle='#796b58';c.lineWidth=42;c.stroke();
    traceTrail(c);c.strokeStyle='#b59a72';c.lineWidth=32;c.stroke();
    traceTrail(c);c.strokeStyle='rgba(231,204,151,.42)';c.lineWidth=2;c.setLineDash([3,16]);c.stroke();c.setLineDash([]);
    for(const p of [[540,400],[900,520],[1050,440],[1390,350],[1640,650],[1510,800],[820,940]]){
      c.fillStyle='rgba(24,27,33,.28)';c.beginPath();c.ellipse(p[0],p[1]+8,22,10,0,0,Math.PI*2);c.fill();
      c.strokeStyle='rgba(203,180,139,.27)';c.lineWidth=2;c.beginPath();c.ellipse(p[0],p[1],18,8,0,0,Math.PI*2);c.stroke();
    }
    // grass tufts and pebbles soften the hard path border all the way along
    for(let i=1;i<FW.TRAIL.length;i++){
      const ax=FW.TRAIL[i-1][0],ay=FW.TRAIL[i-1][1],bx=FW.TRAIL[i][0],by=FW.TRAIL[i][1];
      const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
      for(let d=10;d<len;d+=29){
        const k=i*97+d,side=(Math.floor(k/29)%2)?1:-1,off=25+((k*7)%13);
        const x=ax+ux*d+nx*side*off,y=ay+uy*d+ny*side*off;
        if((k*13)%10<5){
          c.strokeStyle='rgba(150,180,116,.34)';c.lineWidth=1;
          c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y-3);c.moveTo(x+2,y);c.lineTo(x+2,y-2);c.stroke();
        }else{
          c.fillStyle='rgba(216,199,164,.2)';c.beginPath();c.ellipse(x,y,1.6,1,0,0,Math.PI*2);c.fill();
        }
      }
    }
    village(c,230,670);foundry(c,640,260);wilds(c,1050,545);archives(c,1710,620);citadel(c,1430,1030);
    plaza(c,FW.SPAWN.x,FW.SPAWN.y,64);plaza(c,FW.GATE.x,FW.GATE.y-14,48);signpost(c,1104,1152);
    for(const r of FW.REGIONS){
      c.fillStyle='rgba(9,17,25,.34)';c.fillRect(r.x-62,r.y-r.radius*.58-15,124,19);
      c.fillStyle='#e3d6b7';c.font='bold 9px "Space Mono"';c.textAlign='center';c.fillText(r.name,r.x,r.y-r.radius*.58-2);
    }
    // large, soft light and shade pools so the ground never reads as flat colour
    for(let i=0;i<46;i++){
      const x=(i*1367+211)%WW,y=(i*911+97)%WH,r=110+(i%5)*72;
      const g2=c.createRadialGradient(x,y,0,x,y,r);
      g2.addColorStop(0,i%2===0?'rgba(13,33,29,.12)':'rgba(168,192,124,.075)');
      g2.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=g2;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    const edge=c.createLinearGradient(0,0,WW,WH);edge.addColorStop(0,'rgba(9,17,26,.23)');
    edge.addColorStop(.18,'rgba(9,17,26,0)');edge.addColorStop(.82,'rgba(9,17,26,0)');
    edge.addColorStop(1,'rgba(9,17,26,.35)');c.fillStyle=edge;c.fillRect(0,0,WW,WH);
  }
  function plaza(c,x,y,r){
    c.save();
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.7;
      c.fillStyle=i%2?'rgba(133,124,106,.42)':'rgba(110,104,91,.48)';
      c.beginPath();c.ellipse(px,py,8,4.2,a,0,Math.PI*2);c.fill();
      c.fillStyle='rgba(214,199,166,.1)';
      c.beginPath();c.ellipse(px,py-1.5,6,3,a,0,Math.PI*2);c.fill();
    }
    c.strokeStyle='rgba(231,204,151,.14)';c.lineWidth=1;
    c.beginPath();c.ellipse(x,y,r*.62,r*.44,0,0,Math.PI*2);c.stroke();
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2+.31,px=x+Math.cos(a)*(r+18),py=y+Math.sin(a)*(r*.7+13);
      const tone=i%3===0?'#e8a0b8':i%3===1?'#f0c972':'#a9d48a';
      c.strokeStyle='rgba(120,150,96,.5)';c.lineWidth=1;
      c.beginPath();c.moveTo(px,py+3);c.lineTo(px,py-2);c.stroke();
      c.fillStyle=tone;c.beginPath();c.arc(px,py-3,1.7,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function signpost(c,x,y){
    c.save();
    c.fillStyle='rgba(9,16,22,.3)';c.beginPath();c.ellipse(x,y+3,12,4,0,0,Math.PI*2);c.fill();
    c.fillStyle='#5b4838';c.fillRect(x-2,y-42,4,45);
    c.fillStyle='#8a6c4c';c.fillRect(x-2,y-33,10,3);
    c.fillStyle='#b99a6e';c.fillRect(x-50,y-35,52,14);c.fillRect(x+2,y-17,52,14);
    c.fillStyle='#8f7554';c.fillRect(x-50,y-23,52,2);c.fillRect(x+2,y-5,52,2);
    c.strokeStyle='rgba(58,47,38,.55)';c.lineWidth=1;
    c.strokeRect(x-50,y-35,52,14);c.strokeRect(x+2,y-17,52,14);
    c.fillStyle='#3a2f26';c.font='bold 5.5px "Space Mono"';c.textAlign='center';
    c.fillText('GRADIENT LAB',x-24,y-25);c.fillText('THE FRONTIER',x+28,y-7);
    c.restore();
  }
  function village(c,x,y){
    const house=(cx,cy,roof)=>{
      c.fillStyle='rgba(12,18,22,.35)';c.beginPath();c.ellipse(cx,cy+22,50,14,0,0,Math.PI*2);c.fill();
      c.fillStyle='#75624f';c.fillRect(cx-34,cy-16,68,38);c.fillStyle='#a38a68';c.fillRect(cx-30,cy-12,60,32);
      c.fillStyle=roof;c.beginPath();c.moveTo(cx-42,cy-14);c.lineTo(cx,cy-45);c.lineTo(cx+42,cy-14);c.closePath();c.fill();
      c.fillStyle='#493b3a';c.fillRect(cx-8,cy+1,16,22);c.fillStyle='#f0be73';c.fillRect(cx-25,cy-5,9,10);c.fillRect(cx+16,cy-5,9,10);
      c.fillStyle='#5e4a3c';c.fillRect(cx+19,cy-37,8,23);
    };
    house(x,y,'#a65e50');house(x+118,y+66,'#806c9b');
    c.strokeStyle='rgba(227,204,154,.62)';c.lineWidth=3;c.strokeRect(x-74,y+43,96,34);
    for(let i=0;i<7;i++){c.fillStyle=i%2?'#c2a66d':'#d5bd83';c.fillRect(x-68+i*14,y+46,7,29);}
    c.fillStyle='#ba8659';c.fillRect(x+56,y+110,54,5);
  }
  function foundry(c,x,y){
    c.fillStyle='rgba(10,17,22,.35)';c.beginPath();c.ellipse(x+32,y+110,150,24,0,0,Math.PI*2);c.fill();
    c.fillStyle='#584c4d';c.fillRect(x-84,y+4,232,94);c.fillStyle='#8b6856';c.fillRect(x-75,y+12,214,82);
    c.fillStyle='#bc8557';c.beginPath();c.moveTo(x-94,y+8);c.lineTo(x-36,y-44);c.lineTo(x+110,y-44);c.lineTo(x+160,y+8);c.closePath();c.fill();
    c.fillStyle='#443e48';c.fillRect(x+80,y-91,28,66);c.fillStyle='#a35f48';c.fillRect(x+75,y-100,38,12);
    c.fillStyle='#e5b074';c.fillRect(x-50,y+40,22,34);c.fillRect(x+7,y+40,22,34);
    c.strokeStyle='#3d3a43';c.lineWidth=5;c.beginPath();c.arc(x-115,y+60,29,0,Math.PI*2);c.stroke();
    c.strokeStyle='#d69a5e';c.lineWidth=3;for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(x-115+Math.cos(a)*12,y+60+Math.sin(a)*12);c.lineTo(x-115+Math.cos(a)*27,y+60+Math.sin(a)*27);c.stroke();}
  }
  function wilds(c,x,y){
    const pond=c.createRadialGradient(x,y,10,x,y,125);pond.addColorStop(0,'rgba(78,159,150,.48)');pond.addColorStop(1,'rgba(35,87,84,0)');
    c.fillStyle=pond;c.beginPath();c.ellipse(x,y,132,74,-.2,0,Math.PI*2);c.fill();
    c.strokeStyle='rgba(126,208,181,.25)';c.lineWidth=3;c.beginPath();c.ellipse(x,y,91,49,-.2,0,Math.PI*2);c.stroke();
    for(let i=0;i<8;i++){c.fillStyle='rgba(91,193,176,.38)';c.beginPath();c.ellipse(x-70+i*19,y+42+Math.sin(i)*8,5,14,.3,0,Math.PI*2);c.fill();}
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9;c.fillStyle='#68775d';c.beginPath();c.ellipse(x+Math.cos(a)*154,y+Math.sin(a)*78,14,9,a,0,Math.PI*2);c.fill();}
  }
  function archives(c,x,y){
    c.fillStyle='rgba(9,13,22,.3)';c.beginPath();c.ellipse(x,y+92,145,25,0,0,Math.PI*2);c.fill();
    for(let i=0;i<5;i++){const cx=x-104+i*52,cy=y+(i%2)*18;c.fillStyle='#605c72';c.fillRect(cx-12,cy-50,24,94);
      c.fillStyle='#9c91a0';c.fillRect(cx-8,cy-45,7,82);c.fillStyle='#b3a1a0';c.fillRect(cx-18,cy-55,36,10);
      c.fillStyle='#454554';c.fillRect(cx-18,cy+36,36,9);}
    c.strokeStyle='#8c829a';c.lineWidth=11;c.beginPath();c.moveTo(x-126,y-42);c.quadraticCurveTo(x,y-146,x+126,y-42);c.stroke();
    c.fillStyle='rgba(117,199,218,.2)';c.beginPath();c.ellipse(x,y+18,70,31,0,0,Math.PI*2);c.fill();
  }
  function citadel(c,x,y){
    for(let i=0;i<7;i++){const bx=x-170+i*48,by=y-76+(i%3)*17;c.fillStyle=['#57596f','#65677f','#77788b'][i%3];
      c.beginPath();c.moveTo(bx-36,by+44);c.lineTo(bx-22,by-8);c.lineTo(bx,by-48-(i%2)*17);c.lineTo(bx+24,by-6);c.lineTo(bx+39,by+44);c.closePath();c.fill();
      c.fillStyle='rgba(193,192,193,.22)';c.beginPath();c.moveTo(bx-22,by-8);c.lineTo(bx,by-48-(i%2)*17);c.lineTo(bx+7,by-2);c.closePath();c.fill();}
    c.fillStyle='#514b56';c.fillRect(x-46,y-38,100,88);c.fillStyle='#8b7681';c.beginPath();c.moveTo(x-58,y-38);c.lineTo(x+4,y-91);c.lineTo(x+66,y-38);c.closePath();c.fill();
    c.fillStyle='#302e3d';c.fillRect(x-8,y+3,24,47);c.fillStyle='#ffb35c';c.fillRect(x-3,y+8,14,34);
    c.fillStyle='rgba(255,179,92,.2)';c.fillRect(x-14,y-1,36,55);c.fillStyle='#aaa0a4';c.fillRect(x-72,y+49,154,9);
  }

  function sprite(c,name,x,y,w,h,alpha=1){
    const cell=cells[name];if(!cell||!atlas.complete||!atlas.naturalWidth)return;
    c.save();c.globalAlpha=alpha;c.drawImage(atlas,cell[0]*128,cell[1]*128,128,128,x-w/2,y-h,w,h);c.restore();
  }
  function decor(c,d,t){
    const tree=d.sprite.endsWith('_tree'),rock=d.sprite==='mossy_boulder',mush=d.sprite==='mushroom_cluster';
    const w=(tree?156:rock?82:mush?78:92)*d.scale,h=(tree?166:rock?74:mush?74:88)*d.scale;
    if(tree){c.fillStyle='rgba(11,20,22,.24)';c.beginPath();c.ellipse(d.x,d.y+1,25*d.scale,8*d.scale,0,0,Math.PI*2);c.fill();}
    sprite(c,d.sprite,d.x,d.y,w,h);
  }
  function animal(c,a){
    const bob=a.species==='rabbit'?Math.abs(Math.sin(a.phase*3.5))*5:a.species==='songbird'?Math.sin(a.phase*2)*2:a.species==='owl'?(a.bob||0):a.species==='butterflies'?Math.sin(a.phase*3)*4:Math.sin(a.phase*2);
    const sizes={deer:[68,72],fox:[62,62],rabbit:[48,52],owl:[62,68],butterflies:[58,52],songbird:[49,52]};
    const sprites={deer:'spotted_deer',fox:'red_fox',rabbit:'white_rabbit',owl:'great_owl',butterflies:'blue_butterflies',songbird:'songbird'};
    const size=sizes[a.species]||[56,56];
    c.fillStyle='rgba(9,16,22,.2)';c.beginPath();c.ellipse(a.x,a.y+2,size[0]*.25,5,0,0,Math.PI*2);c.fill();
    sprite(c,sprites[a.species],a.x,a.y-bob,size[0],size[1]);
  }
  function npc(c,n,t,player,save){
    const x=Math.round(n.x),y=Math.round(n.y);
    const near=!!player&&Math.hypot(player.x-n.x,player.y-n.y)<48;
    const seen=save&&save.hasSeen?save.hasSeen('npc:'+n.id):true;
    const bob=Math.sin(t*.0021+n.x*.017)*1.1,py=y+bob;
    c.save();
    /* contact shadow + a small personal pool of colour */
    if(near){c.strokeStyle=hexA(n.color,.55);c.lineWidth=1;c.beginPath();c.ellipse(x,y+2,15,6,0,0,Math.PI*2);c.stroke();}
    c.fillStyle='rgba(9,16,22,.34)';c.beginPath();c.ellipse(x,y+2,11,4,0,0,Math.PI*2);c.fill();
    const g=c.createRadialGradient(x,y-8,2,x,y-8,42);
    g.addColorStop(0,hexA(n.color,.15));g.addColorStop(1,hexA(n.color,0));
    c.fillStyle=g;c.beginPath();c.ellipse(x,y-5,42,19,0,0,Math.PI*2);c.fill();
    if(n.id==='pip'){
      /* floating courier drone with a parcel under one arm */
      c.fillStyle='rgba(127,211,232,.5)';c.fillRect(x-3,py-2,6,2);
      c.fillStyle='#245a5f';c.fillRect(x-1,py-15,2,3);
      c.fillStyle='#3c7f84';c.fillRect(x-11,py-13,22,10);
      c.fillStyle='#5aa4a9';c.fillRect(x-11,py-13,22,2);
      c.fillStyle='#27595d';c.fillRect(x-11,py-6,22,3);
      c.fillStyle='#0b1018';c.fillRect(x-7,py-11,14,4);
      c.fillStyle='#ffcf83';
      if((t*.0015|0)%2===0){c.fillRect(x-5,py-10,3,2);c.fillRect(x+2,py-10,3,2);}
      else{c.fillRect(x-5,py-9,10,1);}
      c.fillStyle='#ffcf83';c.fillRect(x-2,py-18,4,2);
      c.fillStyle='#c9a06a';c.fillRect(x+10,py-9,7,6);
      c.fillStyle='#e0c08a';c.fillRect(x+10,py-9,7,1);
      c.fillStyle='#8a6c4c';c.fillRect(x+13,py-9,1,6);
    }else{
      /* humanoid: legs, long coat, head, hat or hood */
      c.fillStyle='#241d31';c.fillRect(x-5,py-8,4,8);c.fillRect(x+1,py-8,4,8);
      c.fillStyle='#151020';c.fillRect(x-6,py-1,5,2);c.fillRect(x+1,py-1,5,2);
      if(n.id==='mira'){
        c.fillStyle='#3f6f4f';c.fillRect(x-6,py-17,12,10);
        c.fillStyle='#5d8f69';c.fillRect(x-6,py-17,12,2);
        c.fillStyle='#8a6c4c';c.fillRect(x-5,py-16,2,8);
        c.fillStyle='#a3805a';c.fillRect(x-8,py-11,4,4);
        c.fillStyle='#c98d63';c.fillRect(x-5,py-26,10,9);
        c.fillStyle='#d99c72';c.fillRect(x-5,py-26,10,1);
        c.fillStyle='#b08a4e';c.fillRect(x-9,py-28,18,2);
        c.fillStyle='#c9a05c';c.fillRect(x-6,py-33,12,5);
        c.fillStyle='#d8b271';c.fillRect(x-6,py-33,12,1);
        c.fillStyle='#2a1d12';c.fillRect(x-3,py-22,2,2);c.fillRect(x+1,py-22,2,2);
        c.fillStyle='#fff';c.fillRect(x-3,py-22,1,1);c.fillRect(x+1,py-22,1,1);
        c.fillStyle='#8fd46a';c.fillRect(x+4,py-31,3,1);c.fillRect(x+5,py-30,1,2);
      }else{
        c.fillStyle='#4a4370';c.fillRect(x-6,py-18,12,11);
        c.fillStyle='#655c92';c.fillRect(x-6,py-18,12,2);
        c.fillStyle='#cdc6e8';c.fillRect(x-1,py-16,1,9);
        c.fillStyle='#d8b08a';c.fillRect(x-5,py-26,10,8);
        c.fillStyle='#e7c3a1';c.fillRect(x-5,py-26,10,1);
        c.fillStyle='#5a5182';c.fillRect(x-7,py-30,14,4);c.fillRect(x-7,py-26,2,9);c.fillRect(x+5,py-26,2,9);
        c.fillStyle='#7268a3';c.fillRect(x-7,py-30,14,1);
        c.strokeStyle='#7fd3e8';c.lineWidth=1;c.strokeRect(x+1,py-24,4,4);
        c.fillStyle='#2a1d12';c.fillRect(x-3,py-24,2,2);c.fillRect(x+2,py-24,2,2);
        c.fillStyle='#fff';c.fillRect(x-3,py-24,1,1);c.fillRect(x+2,py-24,1,1);
      }
    }
    /* name and first-meeting marker (the bottom bar carries the E prompt) */
    const labelY = n.id === 'pip' ? y - 27 : y - 39;
    c.textAlign='center';c.font='bold 8px "Space Mono"';c.lineWidth=2.4;
    c.strokeStyle='rgba(9,16,21,.9)';
    c.strokeText(n.name,x,labelY);c.fillStyle=seen?'#e8dfcb':'#ffe0a3';c.fillText(n.name,x,labelY);
    if(!seen){
      const w=c.measureText(n.name).width;
      const mx=x+w/2+6,my=labelY-3;
      c.beginPath();c.fillStyle='#ffb35c';c.arc(mx,my,4.2,0,Math.PI*2);c.fill();
      c.strokeStyle='rgba(9,16,21,.9)';c.lineWidth=1;c.stroke();
      c.fillStyle='#221a12';c.font='bold 6px "Space Mono"';c.fillText('!',mx,my+2);
    }
    c.restore();
  }
  function beacon(c,n,t,save){
    const done=save.isDone(n.id),unlocked=save.unlocked(n.id),color=done?'#b8e986':unlocked?n.color:'#777487';
    c.save();c.fillStyle='rgba(9,15,22,.32)';c.beginPath();c.ellipse(n.x,n.y+5,17,7,0,0,Math.PI*2);c.fill();
    c.fillStyle='#756c62';c.fillRect(n.x-12,n.y-7,24,9);c.fillStyle=done?'#a6c98a':unlocked?'#a48f78':'#605e6a';c.fillRect(n.x-9,n.y-12,18,5);
    c.shadowColor=color;c.shadowBlur=unlocked?18:7;const beam=c.createLinearGradient(0,n.y-65,0,n.y-12);
    beam.addColorStop(0,'rgba(255,255,255,0)');beam.addColorStop(.45,color+'88');beam.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=beam;c.fillRect(n.x-3,n.y-66,6,54);c.translate(n.x,n.y-43+Math.sin(t*.003+n.x)*2);c.rotate(Math.PI/4);
    c.fillStyle=color;c.fillRect(-6,-6,12,12);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1;c.strokeRect(-6,-6,12,12);c.restore();
    c.save();c.textAlign='center';c.font='bold 8px "Space Mono"';c.lineWidth=3;c.strokeStyle='rgba(9,16,21,.82)';
    c.strokeText(n.short,n.x,n.y+22);c.fillStyle='#f4e8d0';c.fillText(n.short,n.x,n.y+22);c.font='6px "Space Mono"';
    c.fillStyle=done?'#b8e986':unlocked?'#e5c994':'#9d9aaa';c.fillText(done?'CLEARED':unlocked?'AVAILABLE':'LOCKED',n.x,n.y+32);c.restore();
  }
  function returnGate(c,t,gate){
    const x=gate.x,y=gate.y,pulse=.7+.2*Math.sin(t*.003);c.save();c.shadowColor='#ffb35c';c.shadowBlur=25;
    c.strokeStyle='rgba(255,190,110,'+pulse+')';c.lineWidth=6;c.beginPath();c.moveTo(x-29,y);c.lineTo(x-29,y-54);
    c.quadraticCurveTo(x-29,y-94,x,y-94);c.quadraticCurveTo(x+29,y-94,x+29,y-54);c.lineTo(x+29,y);c.stroke();
    c.fillStyle='rgba(255,179,92,.1)';c.fillRect(x-23,y-72,46,70);c.shadowBlur=0;
    c.fillStyle='#f1d7a9';c.font='bold 9px "Space Mono"';c.textAlign='center';c.fillText('FRONTIER GATE',x,y-107);
    c.fillStyle='#ffcf83';c.font='7px "Space Mono"';c.fillText('RETURN TO GRADIENT LAB',x,y+17);c.restore();
  }
  function lantern(c,l,t){
    const x=l.x,y=l.y;
    const f=.78+.2*Math.sin(t*2.2+l.seed*7)+.07*Math.sin(t*7.7+l.seed*2.3);
    const fy=y-51;
    /* warm pool of light on the grass, then the halo in the air */
    const gg=c.createRadialGradient(x,y-6,2,x,y-6,44);
    gg.addColorStop(0,'rgba(255,191,112,'+(.21*f)+')');
    gg.addColorStop(1,'rgba(255,176,96,0)');
    c.fillStyle=gg;c.beginPath();c.ellipse(x,y-6,44,19,0,0,Math.PI*2);c.fill();
    const g=c.createRadialGradient(x,fy,2,x,fy,58);
    g.addColorStop(0,'rgba(255,207,138,'+(.36*f)+')');
    g.addColorStop(.5,'rgba(255,176,96,'+(.13*f)+')');
    g.addColorStop(1,'rgba(255,176,96,0)');
    c.fillStyle=g;c.beginPath();c.arc(x,fy,58,0,Math.PI*2);c.fill();
    /* post, arm and a centred lamp head */
    c.fillStyle='rgba(9,16,22,.32)';c.beginPath();c.ellipse(x,y+2,8,3.2,0,0,Math.PI*2);c.fill();
    c.fillStyle='#332a24';c.fillRect(x-8,y-1,17,3);
    c.fillStyle='#3f342c';c.fillRect(x-2,y-45,4,45);
    c.fillStyle='#5d4b3a';c.fillRect(x-2,y-45,1.5,45);
    c.fillStyle='#3f342c';c.fillRect(x-8,y-47,16,3);
    c.fillStyle='#241d18';c.fillRect(x-8,y-61,16,3);
    c.fillStyle='#ffd896';
    c.fillRect(x-6,y-58,12,11);
    c.fillStyle='rgba(255,246,214,'+(.75+.25*f)+')';
    c.fillRect(x-4,y-56,8,7);
    c.fillStyle='#241d18';c.fillRect(x-7,y-62,14,2);
    c.fillStyle='#3f342c';c.fillRect(x-7,y-48,14,3);
    c.strokeStyle='rgba(36,29,24,.85)';c.lineWidth=1;
    c.strokeRect(x-6,y-58,12,11);
    c.fillStyle='rgba(255,242,205,'+(.7*f)+')';c.fillRect(x-1,fy-1,2,5);
    /* a pair of fireflies drifting around each lamp */
    for(let i=0;i<2;i++){
      const ph=l.seed*3+i*2.4,a=t*.00062+ph;
      const fx=x+Math.cos(a)*26+Math.sin(a*1.7)*9,fyy=fy+Math.sin(a*1.3)*14;
      const al=.22+.4*(.5+.5*Math.sin(t*.0024+ph*3));
      c.fillStyle='rgba(255,239,175,'+al.toFixed(3)+')';c.fillRect(fx,fyy,2,2);
    }
  }
  function effects(c,t,camera){
    c.save();c.strokeStyle='rgba(185,235,220,.2)';c.lineWidth=2;
    for(let i=0;i<7;i++){const x=1295+i*67+Math.sin(t*.0008+i)*7,y=296+i*28;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+22,y+7,x+44,y-1);c.stroke();}
    for(let i=0;i<4;i++){const rise=(t*.018+i*29)%72;c.globalAlpha=.15*(1-rise/72);c.fillStyle='#d8c5a9';c.beginPath();c.arc(748+i*6+Math.sin(t*.001+i)*4,159-rise,3+i*.7,0,Math.PI*2);c.fill();}
    for(let i=0;i<20;i++){const x=1030+(i*83)%390+Math.sin(t*.0007+i*2)*11,y=210+(i*57)%450+Math.cos(t*.0009+i)*8;
      c.fillStyle='rgba(177,246,194,'+(.15+.35*(.5+.5*Math.sin(t*.002+i*1.7)))+')';c.fillRect(x,y,2,2);}
    /* drifting motes across the whole visible window, hashed per world cell so
       they stay put as the camera moves instead of sliding with the view */
    if(camera){
      const cell=132,x0=Math.floor(camera.x/cell)-1,x1=Math.floor((camera.x+W)/cell)+1;
      const y0=Math.floor(camera.y/cell)-1,y1=Math.floor((camera.y+H)/cell)+1;
      for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){
        const k=gx*73.13+gy*191.77,h=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};
        if(h(k)>.46)continue;
        const bx=gx*cell+h(k+1.7)*cell,by=gy*cell+h(k+3.3)*cell,ph=h(k+5.1)*6.283;
        const x=bx+Math.sin(t*.00042+ph)*15,y=by+Math.cos(t*.00031+ph*1.7)*11-Math.sin(t*.0006+ph)*5;
        const a=.10+.26*(.5+.5*Math.sin(t*.0016+ph*2.3));
        c.fillStyle='rgba(214,240,205,'+a.toFixed(3)+')';c.fillRect(x,y,2,2);
      }
    }
    c.restore();
  }
  function draw(c,t,player,camera,layout,save,drawPlayer){
    c.save();c.imageSmoothingEnabled=false;c.translate(-camera.x,-camera.y);c.drawImage(base,0,0);effects(c,t,camera);
    const left=camera.x-130,right=camera.x+W+130,top=camera.y-130,bottom=camera.y+H+130,items=[];
    for(const d of layout.decor)if(d.x>=left&&d.x<=right&&d.y>=top&&d.y<=bottom)items.push({y:d.y,fn:()=>decor(c,d,t)});
    for(const l of lanterns)if(l.x>=left&&l.x<=right&&l.y>=top&&l.y<=bottom)items.push({y:l.y,fn:()=>lantern(c,l,t)});
    for(const a of layout.wildlife)if(a.x>=left&&a.x<=right&&a.y>=top&&a.y<=bottom)items.push({y:a.y,fn:()=>animal(c,a)});
    if(window.NPCs)for(const n of window.NPCs.LIST)if(n.x>=left&&n.x<=right&&n.y>=top&&n.y<=bottom)items.push({y:n.y,fn:()=>npc(c,n,t,player,save)});
    for(const n of FW.QUESTS)items.push({y:n.y+2,fn:()=>beacon(c,n,t,save)});
    items.push({y:FW.GATE.y,fn:()=>returnGate(c,t,FW.GATE)});
    items.push({y:player.y,fn:()=>drawPlayer(t)});
    items.sort((a,b)=>a.y-b.y);for(const item of items)item.fn();c.restore();
    c.fillStyle='rgba(7,13,21,.68)';c.fillRect(10,10,184,24);
    c.fillStyle='#f3e7d0';c.font='8px "Space Mono"';c.textAlign='left';c.fillText('THE FRONTIER  ·  LIVING WORLD',18,26);
  }
  function drawMinimap(c,player,camera,save){
    const sx=220/WW,sy=140/WH;c.clearRect(0,0,220,140);c.fillStyle='#101722';c.fillRect(0,0,220,140);
    c.strokeStyle='rgba(187,166,126,.62)';c.lineWidth=4;c.lineCap='round';c.beginPath();
    FW.TRAIL.forEach((p,i)=>i?c.lineTo(p[0]*sx,p[1]*sy):c.moveTo(p[0]*sx,p[1]*sy));c.stroke();
    for(const r of FW.REGIONS){c.fillStyle='rgba(255,255,255,.055)';c.beginPath();c.arc(r.x*sx,r.y*sy,10,0,Math.PI*2);c.fill();}
    for(const n of FW.QUESTS){c.fillStyle=save.isDone(n.id)?'#b8e986':save.unlocked(n.id)?'#ffbd70':'#777487';c.beginPath();c.arc(n.x*sx,n.y*sy,3.4,0,Math.PI*2);c.fill();}
    if(window.NPCs)for(const n of window.NPCs.LIST){c.fillStyle='#84d7bf';c.fillRect(n.x*sx-1.5,n.y*sy-1.5,3,3);c.strokeStyle='rgba(6,18,22,.8)';c.lineWidth=1;c.strokeRect(n.x*sx-1.5,n.y*sy-1.5,3,3);}
    c.fillStyle='#ffb35c';c.beginPath();c.arc(FW.GATE.x*sx,FW.GATE.y*sy,3,0,Math.PI*2);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(player.x*sx,player.y*sy,4,0,Math.PI*2);c.fill();
    c.strokeStyle='#5fd3c4';c.lineWidth=1;c.stroke();
    c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1;c.strokeRect(camera.x*sx,camera.y*sy,W*sx,H*sy);
  }
  window.FrontierRenderer={draw,drawMinimap};
})();
