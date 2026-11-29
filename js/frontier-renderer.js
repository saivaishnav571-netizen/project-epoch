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
      c.fillStyle=i%3===0?'rgba(151,174,107,.035)':'rgba(8,25,31,.035)';
      c.beginPath();c.ellipse(x,y,r*1.7,r,((i%9)-4)*.08,0,Math.PI*2);c.fill();
    }
    const tones=[['rgba(124,159,90,.26)',330,570,345],['rgba(183,119,76,.22)',720,420,330],
      ['rgba(35,111,92,.26)',1190,360,345],['rgba(96,92,142,.24)',1580,570,315],['rgba(112,116,147,.25)',1320,910,320]];
    for(const [color,x,y,r] of tones)for(let i=0;i<22;i++){
      const a=i*2.399,rr=r*(.22+(i%6)*.12);c.fillStyle=color;c.beginPath();
      c.ellipse(x+Math.cos(a)*rr*.62,y+Math.sin(a)*rr*.5,rr*.64,rr*.42,a*.13,0,Math.PI*2);c.fill();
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
    village(c,230,670);foundry(c,640,260);wilds(c,1050,545);archives(c,1710,620);citadel(c,1430,1030);
    for(const r of FW.REGIONS){
      c.fillStyle='rgba(9,17,25,.34)';c.fillRect(r.x-62,r.y-r.radius*.58-15,124,19);
      c.fillStyle='#e3d6b7';c.font='bold 9px "Space Mono"';c.textAlign='center';c.fillText(r.name,r.x,r.y-r.radius*.58-2);
    }
    const edge=c.createLinearGradient(0,0,WW,WH);edge.addColorStop(0,'rgba(9,17,26,.23)');
    edge.addColorStop(.18,'rgba(9,17,26,0)');edge.addColorStop(.82,'rgba(9,17,26,0)');
    edge.addColorStop(1,'rgba(9,17,26,.35)');c.fillStyle=edge;c.fillRect(0,0,WW,WH);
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
    const sway=tree?.012:.035;
    const angle=Math.sin(t*.0011+d.x*.013+d.y*.009)*sway;
    c.save();c.translate(d.x,d.y);c.rotate(angle);sprite(c,d.sprite,0,0,w,h);c.restore();
    if(d.sprite==='wildflower_patch'||d.sprite==='blue_butterflies'){
      c.save();c.globalAlpha=.18+.12*Math.sin(t*.003+d.x);c.fillStyle='#f5e6a8';
      c.beginPath();c.arc(d.x+Math.sin(t*.0015+d.y)*4,d.y-h*.72,2,0,Math.PI*2);c.fill();c.restore();
    }
  }
  function animal(c,a){
    const bob=a.species==='rabbit'?Math.abs(Math.sin(a.phase*3.5))*5:a.species==='songbird'?Math.sin(a.phase*2)*2:a.species==='owl'?(a.bob||0):a.species==='butterflies'?Math.sin(a.phase*3)*4:Math.sin(a.phase*2);
    const sizes={deer:[68,72],fox:[62,62],rabbit:[48,52],owl:[62,68],butterflies:[58,52],songbird:[49,52]};
    const sprites={deer:'spotted_deer',fox:'red_fox',rabbit:'white_rabbit',owl:'great_owl',butterflies:'blue_butterflies',songbird:'songbird'};
    const size=sizes[a.species]||[56,56];
    c.fillStyle='rgba(9,16,22,.2)';c.beginPath();c.ellipse(a.x,a.y+2,size[0]*.25,5,0,0,Math.PI*2);c.fill();
    sprite(c,sprites[a.species],a.x,a.y-bob,size[0],size[1]);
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
    const portal=.5+.5*Math.sin(t*.004);c.fillStyle='rgba(255,179,92,'+(.045+.055*portal)+')';c.fillRect(x-23,y-72,46,70);
    c.strokeStyle='rgba(255,224,171,'+(.16+.22*portal)+')';c.lineWidth=1;c.beginPath();c.ellipse(x,y-36,13+portal*4,25+portal*5,0,0,Math.PI*2);c.stroke();c.shadowBlur=0;
    c.fillStyle='#f1d7a9';c.font='bold 9px "Space Mono"';c.textAlign='center';c.fillText('FRONTIER GATE',x,y-107);
    c.fillStyle='#ffcf83';c.font='7px "Space Mono"';c.fillText('RETURN TO GRADIENT LAB',x,y+17);c.restore();
  }
  function effects(c,t){
    c.save();
    // Water catches the dusk light: slow, low-contrast moving ripples on the river.
    for(let i=0;i<18;i++){
      const u=(i*.173)%1,x=1290+u*510+Math.sin(t*.00035+i)*5,y=275+((i*97)%610);
      const pulse=.18+.18*(.5+.5*Math.sin(t*.0014+i*1.9));
      c.strokeStyle='rgba(151,224,216,'+pulse+')';c.lineWidth=1;
      c.beginPath();c.ellipse(x+((t*.012+i*17)%38)-19,y,5+(i%4)*2,1.4,Math.sin(i)*.12,0,Math.PI*2);c.stroke();
    }
    // Warm forge smoke and drifting ember motes.
    for(let i=0;i<7;i++){
      const rise=(t*.014+i*29)%84,x=748+i*6+Math.sin(t*.0008+i)*6;
      c.globalAlpha=.13*(1-rise/84);c.fillStyle=i%2?'#e9c7a0':'#ffbd70';
      c.beginPath();c.arc(x,159-rise,2+i%3,0,Math.PI*2);c.fill();
    }
    // Fireflies drift between the Wilds and the old archives instead of sitting still.
    for(let i=0;i<30;i++){
      const x=1010+(i*79)%690+Math.sin(t*.00042+i*2.1)*15;
      const y=210+(i*53)%560+Math.cos(t*.00055+i*1.4)*11;
      const glow=.14+.36*(.5+.5*Math.sin(t*.0017+i*1.73));
      c.globalAlpha=glow;c.fillStyle=i%4===0?'#c9e9ff':'#b7f5c1';
      c.shadowColor=c.fillStyle;c.shadowBlur=5;c.fillRect(Math.round(x),Math.round(y),2,2);
    }
    c.shadowBlur=0;c.globalAlpha=1;
    // A little pollen and drifting leaf-light keeps the meadow from feeling static.
    for(let i=0;i<12;i++){
      const x=150+(i*137)%850+Math.sin(t*.0003+i)*8;
      const y=270+(i*71)%650+Math.cos(t*.0004+i)*5;
      c.globalAlpha=.12+.12*(.5+.5*Math.sin(t*.001+i));
      c.fillStyle=i%2?'#f1d79d':'#d7edbd';c.fillRect(x,y,1.5,1.5);
    }
    c.globalAlpha=1;c.restore();
  }
  function guideSprite(c,g,t,near){
    const x=Math.round(g.x),y=Math.round(g.y),bob=Math.sin(t*.002+g.x)*1.4;
    const blink=(Math.sin(t*.0017+g.x*3.1)>.985)?0:2;
    c.save();c.fillStyle='rgba(5,12,16,.32)';c.beginPath();c.ellipse(x,y+2,13,4,0,0,Math.PI*2);c.fill();
    // Each mentor gets a readable silhouette detail, not just a different shirt colour.
    c.shadowColor=g.accent;c.shadowBlur=near?17:7;c.fillStyle=g.accent;c.fillRect(x-7,y-29+bob,14,13);
    c.shadowBlur=0;c.fillStyle='#30283a';c.fillRect(x-8,y-18+bob,16,10);
    c.fillStyle='#e9c39e';c.fillRect(x-6,y-39+bob,12,11);c.fillStyle='#352b35';c.fillRect(x-7,y-42+bob,14,5);
    c.fillStyle='#fff0d5';if(blink){c.fillRect(x-4,y-35+bob,2,blink);c.fillRect(x+2,y-35+bob,2,blink);}
    c.fillStyle='#262333';c.fillRect(x-6,y-8,4,7);c.fillRect(x+2,y-8,4,7);
    if(g.id==='vela'){c.fillStyle='#f2d8a8';c.fillRect(x-9,y-43+bob,18,2);c.fillRect(x-5,y-47+bob,10,4);}
    if(g.id==='ada'){c.fillStyle='#e8d9ff';c.fillRect(x+8,y-22+bob,5,9);c.fillStyle='#b6a2ff';c.fillRect(x+9,y-21+bob,3,6);}
    if(g.id==='lin'){c.fillStyle='#6d4936';c.fillRect(x-12,y-18+bob,5,8);c.fillStyle='#d49a68';c.fillRect(x-11,y-16+bob,3,3);}
    if(g.id==='noor'){c.fillStyle='#d8efb2';c.fillRect(x+7,y-32+bob,5,3);c.fillRect(x+10,y-35+bob,3,4);}
    if(g.id==='forgekeeper'){c.fillStyle='#f0a18f';c.fillRect(x-8,y-44+bob,16,4);c.fillStyle='#4b3438';c.fillRect(x-5,y-48+bob,10,4);}
    c.fillStyle='rgba(8,15,22,.9)';c.fillRect(x-54,y-59+bob,108,14);
    c.strokeStyle=g.accent;c.lineWidth=1;c.strokeRect(x-54,y-59+bob,108,14);
    c.fillStyle='#f3e8d4';c.font='bold 8px "Space Mono"';c.textAlign='center';c.fillText(g.name.toUpperCase(),x,y-49+bob);
    c.fillStyle=g.accent;c.font='6px "Space Mono"';c.fillText(g.role,x,y-38+bob);
    if(near){const pulse=.7+.3*Math.sin(t*.008);c.globalAlpha=pulse;c.fillStyle=g.accent;c.fillRect(x-5,y-72+bob,10,10);c.globalAlpha=1;c.fillStyle='#111';c.font='bold 7px "Space Mono"';c.fillText('E',x,y-65+bob);}
    c.restore();
  }
  function companionSprite(c,nova,t){
    if(!nova)return;const x=Math.round(nova.x),y=Math.round(nova.y),pulse=.7+.3*Math.sin(t*.006);
    c.save();c.fillStyle='rgba(7,12,20,.28)';c.beginPath();c.ellipse(x,y+2,8,3,0,0,Math.PI*2);c.fill();
    c.shadowColor='#7fe7ed';c.shadowBlur=12*pulse;c.fillStyle='#a5f4ec';c.beginPath();c.arc(x,y-13+Math.sin(t*.004)*2,6,0,Math.PI*2);c.fill();
    c.shadowBlur=0;c.fillStyle='#24495a';c.fillRect(x-3,y-15,2,2);c.fillRect(x+1,y-15,2,2);
    // Orbiting pixels make NOVA feel buoyant while keeping its footprint tiny.
    for(let i=0;i<3;i++){const a=t*.002+i*TAU/3,ox=x+Math.cos(a)*10,oy=y-13+Math.sin(a)*5;
      c.globalAlpha=.45+.35*Math.sin(t*.004+i);c.fillStyle='#c8fff2';c.fillRect(Math.round(ox),Math.round(oy),2,2);}
    c.globalAlpha=1;c.fillStyle='rgba(9,20,29,.8)';c.fillRect(x-13,y-29,26,9);c.fillStyle='#b6f5e9';c.font='bold 6px "Space Mono"';c.textAlign='center';c.fillText('NOVA',x,y-22);c.restore();
  }
  function draw(c,t,player,camera,layout,save,drawPlayer,companion,nearGuideId){
    c.save();c.imageSmoothingEnabled=false;c.translate(-camera.x,-camera.y);c.drawImage(base,0,0);effects(c,t);
    const left=camera.x-130,right=camera.x+W+130,top=camera.y-130,bottom=camera.y+H+130,items=[];
    for(const d of layout.decor)if(d.x>=left&&d.x<=right&&d.y>=top&&d.y<=bottom)items.push({y:d.y,fn:()=>decor(c,d,t)});
    for(const a of layout.wildlife)if(a.x>=left&&a.x<=right&&a.y>=top&&a.y<=bottom)items.push({y:a.y,fn:()=>animal(c,a)});
    for(const n of FW.QUESTS)items.push({y:n.y+2,fn:()=>beacon(c,n,t,save)});
    for(const g of FW.GUIDES)items.push({y:g.y,fn:()=>guideSprite(c,g,t,g.id===nearGuideId)});
    if(companion)items.push({y:companion.y,fn:()=>companionSprite(c,companion,t)});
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
    for(const g of FW.GUIDES){c.fillStyle=g.accent;c.beginPath();c.arc(g.x*sx,g.y*sy,3.1,0,Math.PI*2);c.fill();c.strokeStyle='#101722';c.lineWidth=1;c.stroke();}
    c.fillStyle='#ffb35c';c.beginPath();c.arc(FW.GATE.x*sx,FW.GATE.y*sy,3,0,Math.PI*2);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(player.x*sx,player.y*sy,4,0,Math.PI*2);c.fill();
    c.strokeStyle='#5fd3c4';c.lineWidth=1;c.stroke();
    c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1;c.strokeRect(camera.x*sx,camera.y*sy,W*sx,H*sy);
  }
  window.FrontierRenderer={draw,drawMinimap};
})();
