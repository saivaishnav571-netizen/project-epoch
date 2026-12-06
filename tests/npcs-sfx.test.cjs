'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

function loadNpcs() {
  const seen = new Set();
  const sandbox = {
    window: {},
    CHAPTER: {
      backprop: { num: 3, short: 'BACKPROP', blurb: 'Send the error backwards through the network.' }
    },
    Save: {
      hasSeen: k => seen.has(k),
      markSeen: k => seen.add(k),
      isDone: () => false,
      nextUp: () => 'backprop'
    }
  };
  vm.runInNewContext(read('js/npcs.js'), sandbox);
  return sandbox;
}

function loadFrontier() {
  const sandbox = { window: {} };
  vm.runInNewContext(read('js/frontier-world.js'), sandbox);
  return sandbox.window.FrontierWorld;
}

test('frontier folk stand clear of the gate, spawn, beacons and tree colliders', () => {
  const Frontier = loadFrontier();
  const layout = Frontier.generate(0x45504f43);
  const npcs = loadNpcs().window.NPCs.LIST;
  assert.equal(npcs.length, 3, 'the frontier should have three inhabitants');

  for (const npc of npcs) {
    assert.ok(npc.id && npc.name && npc.title, 'every NPC needs an id, name and role');
    assert.ok(npc.x > 52 && npc.x < Frontier.WIDTH - 52, npc.id + ' is inside the world bounds');
    assert.ok(npc.y > 52 && npc.y < Frontier.HEIGHT - 52, npc.id + ' is inside the world bounds');
    assert.ok(Math.hypot(npc.x - Frontier.GATE.x, npc.y - Frontier.GATE.y) > 90, npc.id + ' leaves the gate clear');
    assert.ok(Math.hypot(npc.x - Frontier.SPAWN.x, npc.y - Frontier.SPAWN.y) > 55, npc.id + ' leaves the arrival clear');
    for (const quest of Frontier.QUESTS) {
      assert.ok(Math.hypot(npc.x - quest.x, npc.y - quest.y) > 60, npc.id + ' leaves the ' + quest.id + ' beacon clear');
    }
    for (const d of layout.decor) {
      if (!d.solid) continue;
      assert.ok(Math.hypot(npc.x - d.x, npc.y - d.y) > 24, npc.id + ' must not stand inside a ' + d.sprite);
    }
  }
});

test('frontier conversations are contextual, remembered and point at the next chapter', () => {
  const sandbox = loadNpcs();
  const NPCs = sandbox.window.NPCs;

  assert.equal(NPCs.nearest(1040, 1092, 12).id, 'pip');
  assert.equal(NPCs.nearest(0, 0, 42), null);

  const first = NPCs.lines('pip');
  assert.ok(first.length >= 4, 'a first conversation should have some substance');
  assert.equal(first[0].who, 'pip');
  for (const line of first) {
    assert.ok(line.who && typeof line.text === 'string' && line.text.length > 10);
  }
  assert.ok(sandbox.Save.hasSeen('npc:pip'), 'talking marks the meeting');

  const again = NPCs.lines('pip');
  assert.equal(again.length, 2, 'a repeat visit is shorter');
  assert.match(again[1].text, /CH 03 BACKPROP/);

  sandbox.Save.nextUp = () => null;
  const finished = NPCs.lines('pip');
  assert.match(finished[1].text, /Forge is lit/, 'a finished intern is pointed at the Forge');
});

test('NPC portraits, speakers and world wiring exist', () => {
  const portrait = read('js/portrait.js');
  const dialogue = read('js/dialogue.js');
  const renderer = read('js/frontier-renderer.js');
  const hub = read('js/hub.js');
  const index = read('index.html');

  for (const id of ['pip', 'mira', 'lumen']) {
    assert.match(portrait, new RegExp(id + '\\(ctx'), id + ' needs a portrait face');
    assert.match(dialogue, new RegExp(id + ": \\{ name: '" + id.toUpperCase() + "'"), id + ' needs a dialogue speaker');
  }
  assert.match(renderer, /window\.NPCs/);
  assert.match(renderer, /npc\(c,n,t,player,save\)/);
  assert.match(renderer, /world-minimap|drawMinimap/);
  assert.match(hub, /NPCs\.nearest/);
  assert.match(hub, /TALK TO/);
  assert.match(hub, /Sound\.sfx\('gate'\)/, 'crossing the Frontier Gate uses the gate cue');
  assert.ok(index.indexOf('js/npcs.js') > 0, 'index must load the NPC data');
  assert.ok(index.indexOf('js/npcs.js') < index.indexOf('js/hub.js'), 'NPC data must load before the hub');
});

test('generated sound effects exist and the synth remains the fallback', () => {
  const audio = read('js/audio.js');
  const hub = read('js/hub.js');
  const files = [...new Set([...audio.matchAll(/assets\/sfx\/[a-z0-9-]+\.wav/g)].map(m => m[0]))];
  assert.ok(files.length >= 16, 'the sound palette should cover UI, progress, world and folk');

  for (const rel of files) {
    const abs = path.join(root, rel);
    assert.ok(fs.existsSync(abs), rel + ' must be committed');
    const bytes = fs.readFileSync(abs);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', rel + ' is a RIFF file');
    assert.equal(bytes.toString('ascii', 8, 12), 'WAVE', rel + ' is a WAVE file');
    assert.ok(bytes.length > 4000, rel + ' has audible content');
  }

  assert.match(audio, /level:\s*'assets\/sfx\/level-up\.wav'/);
  assert.match(audio, /levelUp:\s*'assets\/sfx\/level-up\.wav'/);
  assert.match(audio, /STEP_VARIANTS = \['step1', 'step2', 'step3'\]/, 'footsteps rotate through three takes');
  assert.match(audio, /name === 'step'/, 'the step name resolves to a rotating take');
  assert.match(audio, /stepLab: 'assets\/sfx\/step-lab\.wav'/, 'the lab has its own floor step');
  assert.match(audio, /step1: 'assets\/sfx\/step-earth-1\.wav'/, 'the frontier uses the chosen earth steps');
  assert.match(audio, /step1: 0\.42, step2: 0\.42, step3: 0\.42/, 'frontier steps are mixed under unity');
  assert.match(audio, /stepLab: 0\.5/, 'the lab tap is mixed under unity');
  assert.match(hub, /scene === 'world' \? 'step' : 'stepLab'/, 'walking picks earth in the frontier and a sole in the lab');
  assert.match(audio, /function playSample/);
  assert.match(audio, /preloadSamples/);
  assert.match(audio, /name === 'level' \? SFX\.levelUp : SFX\.click/);
  assert.match(audio, /talk: \(\) =>/, 'the synth still voices frontier talk');
  assert.match(audio, /gate: \(\) =>/, 'the synth still voices the gate');
  assert.ok(fs.existsSync(path.join(root, 'tools/generate-sfx.py')), 'the generator is part of the repository');
});
