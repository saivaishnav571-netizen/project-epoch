'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

function fakeAudio() {
  class Param {
    constructor(v) { this.value = v; }
    setValueAtTime() {}
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime() {}
    setTargetAtTime(v) { this.value = v; }
  }
  class Node {
    constructor() {
      this.gain = new Param(1);
      this.delayTime = new Param(0);
      this.frequency = new Param(0);
      this.type = '';
    }
    connect() {}
  }
  class FakeAC {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 48000;
      this.state = 'running';
      this.destination = {};
    }
    createGain() { return new Node(); }
    createDelay() { return new Node(); }
    createBiquadFilter() { return new Node(); }
    createOscillator() {
      return { type: '', frequency: new Param(0), detune: new Param(0), connect() {}, start() {}, stop() {} };
    }
    createBufferSource() {
      return { buffer: null, playbackRate: new Param(1), connect() {}, start() {} };
    }
    createStereoPanner() { return { pan: new Param(0), connect() {} }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    decodeAudioData() { return Promise.resolve({}); }
  }

  const handlers = {};
  const document = {
    hidden: false,
    addEventListener(type, fn) { handlers[type] = fn; }
  };
  const window = { AudioContext: FakeAC };
  const sandbox = {
    window,
    document,
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {}
  };
  vm.runInNewContext(read('js/audio.js') + '\n;globalThis.__Sound = Sound;', sandbox);
  return { Sound: sandbox.__Sound, document, handlers };
}

test('the mixer boots running and ducks under spoken audio', () => {
  const { Sound } = fakeAudio();
  Sound.setVolumes({ master: 0.5, music: 0.4, sfx: 0.3 });
  Sound.boot();

  assert.equal(Sound.audioState, 'running');
  assert.equal(Sound.musicRunning, true, 'the bed starts on boot, not on the first toggle');
  assert.equal(Sound.volumes.master, 0.5);
  assert.equal(Sound.volumes.music, 0.4);
  assert.equal(Sound.volumes.sfx, 0.3);
  assert.equal(Sound.ducked, false);

  Sound.duckMusic(true);
  assert.equal(Sound.ducked, true);
  Sound.duckMusic(false);
  assert.equal(Sound.ducked, false);
});

test('a hidden tab suspends the audio context and a visible one resumes it', () => {
  const { Sound, document, handlers } = fakeAudio();
  Sound.boot();
  assert.equal(typeof handlers.visibilitychange, 'function');

  document.hidden = true;
  handlers.visibilitychange();
  assert.equal(Sound.audioState, 'suspended');

  document.hidden = false;
  handlers.visibilitychange();
  assert.equal(Sound.audioState, 'running');
  assert.equal(Sound.musicRunning, true);
});

test('the mixer API and step variation are wired in source', () => {
  const audio = read('js/audio.js');
  assert.match(audio, /musicDuck/);
  assert.match(audio, /function setVolumes/);
  assert.match(audio, /function setVolume/);
  assert.match(audio, /function duckMusic/);
  assert.match(audio, /ctx\.createStereoPanner/);
  assert.match(audio, /pan: stepSide \* 0\.14/);
  assert.match(audio, /rate: 0\.97 \+ Math\.random\(\) \* 0\.06/);
  assert.match(audio, /document\.addEventListener\('visibilitychange', onVisibility\)/);
  assert.match(audio, /if \(musicOn\) startMusic\(\);/);
});

test('dialogue and tutor narration duck the music bed', () => {
  const dialogue = read('js/dialogue.js');
  const tutor = read('js/tutor-animation.js');
  assert.match(dialogue, /Sound\.duckMusic\?\.\(true\)/);
  assert.match(dialogue, /Sound\.duckMusic\?\.\(false\)/);
  assert.match(tutor, /Sound\?\.duckMusic\?\.\(true\)/);
  assert.match(tutor, /Sound\?\.duckMusic\?\.\(false\)/);
  assert.match(tutor, /a\.volume = Math\.max\(0, Math\.min\(1, window\.Sound\?\.voiceVolume/);
});

test('the settings panel exposes live mixers and shake, and persists them', () => {
  const index = read('index.html');
  const main = read('js/main.js');
  const css = read('css/style.css');
  const state = read('js/state.js');

  for (const id of ['btnSettings', 'settingsPanel', 'volMaster', 'volMusic', 'volSfx', 'volShake']) {
    assert.ok(index.includes('id="' + id + '"'), id + ' must exist in the HUD');
  }
  assert.match(index, /aria-expanded="false" aria-controls="settingsPanel"/);
  assert.match(main, /Sound\.setVolumes\(/);
  assert.match(main, /Sound\.setVolume\('master'/);
  assert.match(main, /Sound\.setVolume\('music'/);
  assert.match(main, /Sound\.setVolume\('sfx'/);
  assert.match(main, /VFX\.setShakeStrength\(v \/ 100\)/);
  assert.match(main, /Save\.setSetting\(key, Number\(input\.value\)\)/);
  assert.match(main, /setSettingsOpen\(false\)/);
  assert.match(css, /\.settings-panel\{/);
  assert.match(css, /\.settings-row input\[type=range\]/);
  assert.match(state, /volMaster: 75, volMusic: 70, volSfx: 90/);
});

test('background animation work stops while the tab is hidden', () => {
  const util = read('js/util.js');
  assert.match(util, /if \(!document\.hidden\) fn\(t \/ 1000, dt\)/);
  assert.match(read('js/dialogue.js'), /if \(!typing \|\| document\.hidden\) return/);
  assert.match(read('js/dialogue.js'), /if \(!document\.hidden\) Portrait\.draw/);
});
