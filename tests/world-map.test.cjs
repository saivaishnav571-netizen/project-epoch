const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const world = read('js/world.js');
const index = read('index.html');
const main = read('js/main.js');
const css = read('css/style.css');
const guild = read('js/guild.js');
const hub = read('js/hub.js');
const frontier = read('js/frontier-world.js');
const renderer = read('js/frontier-renderer.js');
const audio = read('js/audio.js');

test('overworld is wired into the boot flow before entering the lab', () => {
  assert.match(index, /id="world"/);
  assert.ok(index.indexOf('js/guild.js') > 0 && index.indexOf('js/guild.js') < index.indexOf('js/world.js'));
  assert.ok(index.indexOf('js/world.js') < index.indexOf('js/main.js'));
  assert.match(main, /enterLab\(\)/);
  assert.match(main, /Hub\.enterLabWorld\(\)/);
  assert.match(main, /enter-gradient-lab/);
  assert.match(main, /World\.isOpen/);
  assert.match(main, /Guild\.reset\(\)[\s\S]*World\.refresh\(\)/);
});

test('world map has five gated provinces and interactive mentor directions', () => {
  for (const id of ['origins','workshop','wilds','archives','citadel']) assert.ok(world.includes("id:'"+id+"'"));
  for (const name of ['Dr. Vela','Ada','Lin','Noor','The Forgekeeper']) assert.ok(world.includes(name));
  assert.match(world, /data-mentor/);
  assert.match(world, /data-region/);
  assert.match(world, /NEXT OBJECTIVE/);
  assert.match(world, /YOUR CURRENT QUEST/);
  assert.match(world, /lines\.push\(\{who:'vela'/);
  assert.match(world, /stage\?\.label/);
  assert.match(world, /regionUnlocked/);
  assert.match(world, /Guild\.open/);
  assert.match(world, /Guild\.nextUp/);
});

test('guild curriculum contains nine teach-before-boss quests with one-time proof rewards', () => {
  for (const topic of ['Python & maths','Data engineering for ML','Classical machine learning','Evaluation & responsible ML','Deep learning with PyTorch','Computer vision & sequence models','NLP, transformers & LLMs','RAG, agents & generative AI','Deployment, MLOps & capstone']) {
    assert.ok(guild.includes(topic), 'missing curriculum topic: '+topic);
  }
  for (const url of ['cs50.harvard.edu/python','developers.google.com/machine-learning/crash-course','huggingface.co/learn/llm-course','fullstackdeeplearning.com']) assert.ok(guild.includes(url));
  assert.equal((guild.match(/id:'[^']+'/g)||[]).length, 9, 'nine playable engineering quests must exist');
  assert.match(guild, /teach:\[/);
  assert.match(guild, /boss:\{/);
  assert.match(guild, /Your note is saved locally/);
  assert.match(guild, /Save\.addXp\(q\.reward,'guild:'/);
  assert.match(guild, /isUnlocked\(id\)/);
  assert.match(guild, /function reset\(\)/);
  assert.match(main, /Guild\.reset\(\)/);
});

test('overworld and guild UI are responsive and respect reduced motion', () => {
  assert.match(css, /\.world-map/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /\.world-curriculum-grid/);
  assert.match(css, /\.guild-modal/);
  assert.match(css, /\.guild-boss/);
});


test('full-world preview is session-only and cannot launch or reward locked quests', () => {
  assert.match(world, /let previewMode = false/);
  assert.match(world, /data-preview-toggle/);
  assert.match(world, /previewMode \|\| first <= 0/);
  assert.match(world, /PREVIEW · NOT CLEARED/);
  assert.match(world, /PREVIEW ONLY · QUESTS DISABLED/);
  assert.match(world, /if \(!previewMode\) root\.querySelectorAll\('\[data-guild-quest\]'\)/);
  assert.match(world, /previewMode=false/);
  assert.match(world, /does not unlock missions, award XP or change your saved progress/);
  assert.match(css, /\.world-preview-toggle/);
});


test('game starts in the lab and provides a connected explorable frontier with a live quest minimap',()=>{
 assert.match(main,/\$boot\.classList\.add\('hidden'\);\s*enterLab\(\)/);
 assert.match(main,/Hub\.toggleWorld\(\)/);
 assert.match(hub,/function enterWorld\(\)/);
 assert.match(hub,/function enterLabWorld\(\)/);
 assert.match(hub,/function drawWorld\(t\)/);
 assert.match(hub,/function drawMinimap\(\)/);
 assert.match(hub,/const worldNodes = Frontier\.QUESTS/);
 assert.match(hub,/openStation\(st\)/);
 assert.match(hub,/drawExitGate\(t\)/);
 assert.match(css,/\.world-minimap/);
});


test('Frontier Gate and return gate are physically reachable and visible',()=>{
 assert.match(hub,/dist\(P\.x,P\.y,578,300\)<42/);
 assert.match(hub,/function drawExitGate\(t\)/,'the lab must actually render the outer-world gate');
 assert.match(hub,/drawExitGate\(t\)/);
 assert.match(hub,/P\.x=Frontier\.SPAWN\.x;P\.y=Frontier\.SPAWN\.y/);
 assert.match(hub,/Frontier\.GATE\.x,Frontier\.GATE\.y-12/);
 assert.match(hub,/PRESS E · EXPLORE FRONTIER/);
 assert.match(hub,/PRESS E · RETURN TO GRADIENT LAB/);
});

test('living Frontier loads the pixel-art atlas, biomes, seeded props and ambient wildlife',()=>{
 assert.ok(index.indexOf('js/frontier-world.js')<index.indexOf('js/frontier-renderer.js'));
 assert.ok(index.indexOf('js/frontier-renderer.js')<index.indexOf('js/hub.js'));
 assert.match(frontier,/function generate\(seed=/);
 assert.match(frontier,/function updateWildlife/);
 assert.match(frontier,/function validate\(world\)/);
 for(const biome of ['ORIGIN VILLAGE','GRADIENT FOUNDRY','VISION WILDS','TOKEN ARCHIVES','MODEL CITADEL']){const needle=biome.toLowerCase();assert.ok(renderer.toLowerCase().includes(needle)||frontier.toLowerCase().includes(needle),'missing biome label: '+biome);}
 for(const place of ['village','foundry','wilds','archives','citadel'])assert.match(renderer,new RegExp('function '+place+'\\('));
 assert.match(renderer,/nature-atlas\.svg/);
 assert.match(renderer,/imageSmoothingEnabled=false/);
 assert.match(renderer,/drawMinimap/);
 assert.match(audio,/frontier:\s*\{/);
 assert.match(audio,/birdsong:/);
});
