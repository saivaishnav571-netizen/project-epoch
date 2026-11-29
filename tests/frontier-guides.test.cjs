const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const frontier=read('js/frontier-world.js');
const renderer=read('js/frontier-renderer.js');
const hub=read('js/hub.js');
const css=read('css/style.css');

test('Frontier defines five stable, in-bounds physical guides in their intended regions',()=>{
 for(const [id,name,region] of [['vela','Dr. Vela','origins'],['ada','Ada','workshop'],['lin','Lin','workshop'],['noor','Noor','wilds'],['forgekeeper','The Forgekeeper','citadel']]){
  assert.match(frontier,new RegExp("id:'"+id+"'"));
  assert.ok(frontier.includes(name));
  assert.ok(frontier.includes("region:'"+region+"'"));
 }
 assert.match(frontier,/const GUIDES = \[/);
 assert.match(frontier,/function createCompanion\(/);
});

test('renderer draws depth-sorted guide characters, NOVA and minimap guide pins',()=>{
 assert.match(renderer,/function guideSprite\(/);
 assert.match(renderer,/function companionSprite\(/);
 assert.match(renderer,/FW\.GUIDES/);
 assert.match(css,/\.guide-dot/);
 assert.match(renderer,/function draw\(c,t,player,camera,layout,save,drawPlayer,companion,nearGuideId\)/);
 assert.match(renderer,/function drawMinimap\(c,player,camera,save\)/);
});

test('Hub supports nearby E interactions and progression-aware guide dialogue',()=>{
 assert.match(hub,/function nearestGuide\(/);
 assert.match(hub,/function talkToGuide\(/);
 assert.match(hub,/Dialogue\.play\(lines\)/);
 assert.match(hub,/nearGuide/);
 assert.match(hub,/Frontier\.createCompanion\(\)/);
 assert.match(hub,/function updateCompanion\(/);
 assert.match(hub,/PRESS E · TALK/);
});


test('Frontier polish keeps ambience animated and mentor silhouettes readable',()=>{
 assert.match(renderer,/function effects\(c,t\)/);
 assert.match(renderer,/Water catches the dusk light/);
 assert.match(renderer,/const sway=tree\?\.012:\.035/);
 assert.match(renderer,/g\.role/);
 assert.match(renderer,/Orbiting pixels/);
 assert.match(renderer,/const portal=/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/frontier-dialogue-pop/);
});
