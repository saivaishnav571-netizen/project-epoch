/* ============================================================
   npcs.js — the folk of the Frontier: idle characters with
   progress-aware conversations and a nudge toward the next stop.
   ============================================================ */
'use strict';

const NPCs = (() => {
  const LIST = [
    {
      id: 'pip', name: 'PIP', title: 'Courier',
      x: 1040, y: 1092, color: '#ffcf83', accent: '#5fd3c4'
    },
    {
      id: 'mira', name: 'MIRA', title: 'Field Botanist',
      x: 392, y: 776, color: '#b8e986', accent: '#e8a0b8'
    },
    {
      id: 'lumen', name: 'LUMEN', title: 'Archivist',
      x: 1540, y: 620, color: '#b6a2ff', accent: '#7fd3e8'
    }
  ];

  const pad = n => String(n).padStart(2, '0');

  function nextLine() {
    const id = Save.nextUp();
    if (!id) return 'All seven chapters are behind you. The Forge is lit — go build something that ships.';
    const ch = CHAPTER[id];
    return 'Next on the trail: CH ' + pad(ch.num) + ' ' + ch.short + ' — ' + ch.blurb;
  }

  const TALKS = {
    pip() {
      return [
        { who: 'pip', text: 'Parcel for the new intern! **Dr. Vela** signed for you. You are officially on the Frontier.' },
        { who: 'pip', text: 'The lantern trail is the only path that matters out here. Follow it and every beacon is one chapter of the internship.' },
        { who: 'you', text: 'And the gate behind us?' },
        { who: 'pip', text: 'Warm light, big arch, says **FRONTIER GATE**. It takes you back to the lab when your legs need a break.' },
        { who: 'pip', text: nextLine() }
      ];
    },
    mira() {
      return [
        { who: 'mira', text: 'Careful where you step. Half these flowers are a dataset and the other half are a distraction.' },
        { who: 'mira', text: 'A model does not know the whole valley. It stands somewhere, feels the **slope** under its feet, and takes a step downhill. That slope is a gradient.' },
        { who: 'mira', text: 'The learning rate is the size of that step. Too small and you fossilise before lunch. Too large and you leap clean over the valley.' },
        { who: 'mira', text: Save.isDone('loss') ? 'You have already walked Loss Valley. Upstream, the Foundry is where blame starts travelling backwards.' : 'When you reach Loss Valley, look for the steepest way down — not the prettiest one.' }
      ];
    },
    lumen() {
      return [
        { who: 'lumen', text: 'Welcome to the Archives. Every word in here has a coordinate, and every shelf is a direction.' },
        { who: 'lumen', text: '**king** sits near **queen**; **man** and **woman** are a consistent step apart. Subtract the step and you get the missing word.' },
        { who: 'lumen', text: 'Attention is the reading lamp. When a sentence says **it**, attention asks which earlier noun should lend it meaning.' },
        { who: 'lumen', text: Save.isDone('token') ? 'You already know how to tune that lamp. The Citadel is waiting for a full network.' : 'Chapter 6 is where the lamp switches on. Bring a notebook.' }
      ];
    }
  };

  const RETURNS = {
    pip: 'Still here. Still delivering. The trail has not moved — north, then follow the beacons.',
    mira: 'The meadow is quiet. Good time to ask yourself: which way is downhill from where you are standing?',
    lumen: 'The shelves rearranged themselves while you were gone. They do that — words move whenever context changes.'
  };

  function get(id) { return LIST.find(n => n.id === id) || null; }

  function lines(id) {
    const npc = get(id);
    if (!npc) return [];
    const key = 'npc:' + id;
    const seen = Save.hasSeen(key);
    Save.markSeen(key);
    if (seen) {
      return [
        { who: id, text: RETURNS[id] || 'Good to see you again.' },
        { who: id, text: nextLine() }
      ];
    }
    return (TALKS[id] || TALKS.pip)();
  }

  function nearest(x, y, radius = 40) {
    let best = null, bd = radius;
    for (const n of LIST) {
      const d = Math.hypot(x - n.x, y - n.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  return { LIST, get, lines, nearest };
})();

window.NPCs = NPCs;
