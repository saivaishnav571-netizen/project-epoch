'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const sandbox={window:{}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'..','js','frontier-world.js'),'utf8'),sandbox);
const Frontier=sandbox.window.FrontierWorld;

test('frontier map generation is deterministic and seed-sensitive',()=>{
 const a=Frontier.generate(0x45504f43),b=Frontier.generate(0x45504f43),other=Frontier.generate(0x45504f44);
 assert.equal(JSON.stringify(a),JSON.stringify(b));
 assert.notEqual(JSON.stringify(a.decor.slice(0,25)),JSON.stringify(other.decor.slice(0,25)));
 assert.ok(a.decor.length>=120,'map should contain enough dressing to feel alive');
});

test('200 generated seeds keep the authored route and all quest beacons reachable',()=>{
 const signatures=new Set();
 for(let seed=1;seed<=200;seed++){
  const world=Frontier.generate(seed);
  const problems=Array.from(Frontier.validate(world));
  assert.deepEqual(problems,[], 'seed '+seed+' has layout problems: '+problems.join('; '));
  signatures.add(world.decor.slice(0,20).map(d=>d.sprite+':'+Math.round(d.x)+':'+Math.round(d.y)).join('|'));
 }
 assert.ok(signatures.size>=190,'seed sweep should produce varied decoration layouts');
});

test('tree collision circles never invade the trail, quest clearings or arrival gate',()=>{
 const world=Frontier.generate(44);
 const trees=world.decor.filter(d=>d.solid);
 assert.ok(trees.length>=30);
 for(const tree of trees){
  assert.ok(Frontier.distanceToTrail(tree.x,tree.y)>=64);
  for(const q of Frontier.QUESTS)assert.ok(Math.hypot(tree.x-q.x,tree.y-q.y)>=88);
  assert.ok(Math.hypot(tree.x-Frontier.SPAWN.x,tree.y-Frontier.SPAWN.y)>=126);
 }
});

test('wildlife FSM flees from a nearby player while passive creatures keep their ambient motion',()=>{
 const world=Frontier.generate(12);
 const deer=world.wildlife.find(a=>a.species==='deer');
 const owl=world.wildlife.find(a=>a.species==='owl');
 const butterflies=world.wildlife.find(a=>a.species==='butterflies');
 const beforeDeer=[deer.x,deer.y],beforeOwl=[owl.x,owl.y],beforeButterflies=[butterflies.x,butterflies.y];
 Frontier.updateWildlife(world,{x:deer.x+20,y:deer.y},.1);
 assert.equal(deer.state,'flee');
 assert.ok(deer.x<beforeDeer[0] || deer.y<beforeDeer[1],'deer should move away from the player');
 assert.deepEqual([owl.x,owl.y],beforeOwl,'perched owl should not wander');
 assert.notDeepEqual([butterflies.x,butterflies.y],beforeButterflies,'butterflies should drift');
});

test('nature atlas is an optimized transparent 512px indexed PNG',()=>{
 const file=require('node:path').join(__dirname,'..','assets','world','nature-atlas.png');
 const png=fs.readFileSync(file);
 assert.deepEqual(Array.from(png.subarray(0,8)),[137,80,78,71,13,10,26,10]);
 assert.equal(png.readUInt32BE(16),512);
 assert.equal(png.readUInt32BE(20),512);
 assert.equal(png[24],8,'expected 8-bit palette PNG');
 assert.equal(png[25],3,'expected indexed-color PNG');
 const chunks=new Set();let offset=8;
 while(offset+12<=png.length){
   const length=png.readUInt32BE(offset),type=png.toString('ascii',offset+4,offset+8);
   chunks.add(type);offset+=12+length;
   if(type==='IEND')break;
 }
 assert.ok(chunks.has('PLTE'),'palette is present');
 assert.ok(chunks.has('tRNS'),'real transparency is present');
 assert.ok(chunks.has('IDAT'),'image data is present');
 assert.ok(chunks.has('IEND'),'PNG stream is complete');
});
