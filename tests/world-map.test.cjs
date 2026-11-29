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
const guildIndex = index.indexOf('js/guild.js');

test('overworld is wired into the boot flow before entering the lab', () => {
  assert.match(index, /id="world"/);
  assert.match(index, /js\/world\.js/);
  assert.ok(index.indexOf('js/world.js') < index.indexOf('js/main.js'));
  assert.match(main, /World\.open\(\)/);
  assert.match(main, /enter-gradient-lab/);
  assert.match(main, /World\.isOpen/);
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
  assert.match(world, /stage\\?\.label|stage\?\.label/);
  assert.match(world, /regionUnlocked/);
  assert.match(world, /Guild\\.open/);
});

test('career guild curriculum covers the full AI/ML engineering lifecycle', () => {
  for (const topic of ['Python & maths','Data engineering for ML','Classical machine learning','Evaluation & responsible ML','Deep learning with PyTorch','Computer vision & sequence models','NLP, transformers & LLMs','RAG, agents & generative AI','Deployment, MLOps & capstone']) {
    assert.ok(world.includes(topic), 'missing curriculum topic: '+topic);
  }
  for (const url of ['cs50.harvard.edu/python','developers.google.com/machine-learning/crash-course','huggingface.co/learn/llm-course','fullstackdeeplearning.com']) assert.ok(world.includes(url));
  assert.equal((guild.match(/id:'[^']+'/g)||[]).length, 9, 'nine playable engineering quests must exist');
  assert.match(guild, /teach:\[/);
  assert.match(guild, /boss:\{/);
  assert.match(guild, /proof note is saved locally/);
  assert.match(guild, /Save\.addXp\(q\.reward,'guild:'/);
  assert.match(guild, /isUnlocked\(id\)/);
});

test('overworld is responsive and respects reduced motion', () => {
  assert.match(css, /\.world-map/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /\.world-curriculum-grid/);
});
