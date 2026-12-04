/* ============================================================
   portrait.js — hand-drawn 24×24 pixel avatars for dialogue
   ============================================================ */
'use strict';

const Portrait = (() => {
  const G = 8; // 24 grid * 8 = 192

  function bg(ctx, c1, c2) {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, 24, 24);
    ctx.fillStyle = c2;
    for (let y = 0; y < 24; y++) {
      if (y % 2 === 0) ctx.fillRect(0, y, 24, 1);
    }
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(0, 20, 24, 4);
  }

  function r(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  const FACES = {
    vela(ctx, t, blink) {
      bg(ctx, '#221d33', 'rgba(255,255,255,.02)');
      // coat
      r(ctx, 2, 19, 20, 5, '#e6e1d6');
      r(ctx, 2, 19, 20, 1, '#fffaf0');
      r(ctx, 10, 18, 4, 3, '#d8d1c4');
      r(ctx, 11, 19, 2, 3, '#b9b2a5');
      // neck
      r(ctx, 10, 16, 4, 3, '#b87a52');
      r(ctx, 10, 16, 4, 1, '#a26b47');
      // head
      r(ctx, 7, 6, 10, 10, '#c98d63');
      r(ctx, 7, 6, 10, 1, '#d99c72');
      r(ctx, 16, 7, 1, 9, '#b47a52');
      // hair
      r(ctx, 6, 4, 12, 5, '#3b3057');
      r(ctx, 5, 7, 2, 9, '#3b3057');
      r(ctx, 17, 7, 2, 9, '#3b3057');
      r(ctx, 6, 4, 12, 1, '#4d4070');
      r(ctx, 15, 2, 5, 3, '#3b3057');
      r(ctx, 15, 2, 5, 1, '#4d4070');
      // earring
      r(ctx, 18, 14, 1, 1, '#5fd3c4');
      // glasses
      ctx.fillStyle = '#ffb35c';
      ctx.fillRect(7, 9, 5, 1); ctx.fillRect(7, 9, 1, 4); ctx.fillRect(11, 9, 1, 4); ctx.fillRect(7, 12, 5, 1);
      ctx.fillRect(13, 9, 5, 1); ctx.fillRect(13, 9, 1, 4); ctx.fillRect(17, 9, 1, 4); ctx.fillRect(13, 12, 5, 1);
      ctx.fillRect(12, 10, 1, 1);
      // eyes
      if (blink) { r(ctx, 9, 11, 2, 1, '#2a1d12'); r(ctx, 15, 11, 2, 1, '#2a1d12'); }
      else { r(ctx, 9, 10, 2, 2, '#2a1d12'); r(ctx, 15, 10, 2, 2, '#2a1d12'); }
      // mouth
      r(ctx, 11, 14, 3, 1, '#8a4a3a');
      // pen in coat pocket
      r(ctx, 4, 20, 1, 3, '#ffb35c');
      r(ctx, 4, 20, 1, 1, '#ffd9a8');
    },
    you(ctx, t, blink) {
      bg(ctx, '#152028', 'rgba(255,255,255,.02)');
      // hoodie
      r(ctx, 2, 18, 20, 6, '#2f5f6d');
      r(ctx, 2, 18, 20, 1, '#3d7686');
      r(ctx, 9, 18, 6, 3, '#27505c');
      // lanyard
      r(ctx, 10, 18, 1, 6, '#ffb35c');
      r(ctx, 13, 18, 1, 6, '#ffb35c');
      r(ctx, 11, 20, 2, 3, '#e9e2d2');
      r(ctx, 11, 21, 2, 1, '#9b8cff');
      // neck
      r(ctx, 10, 16, 4, 3, '#d8a87e');
      // head
      r(ctx, 7, 6, 10, 10, '#e8bb90');
      r(ctx, 7, 6, 10, 1, '#f3cba3');
      r(ctx, 16, 7, 1, 9, '#cf9f76');
      // hair
      r(ctx, 6, 4, 12, 4, '#2b2436');
      r(ctx, 5, 6, 2, 5, '#2b2436');
      r(ctx, 17, 6, 2, 5, '#2b2436');
      r(ctx, 7, 3, 3, 2, '#2b2436');
      r(ctx, 13, 3, 3, 2, '#2b2436');
      r(ctx, 6, 4, 12, 1, '#3a3149');
      // headphones
      ctx.fillStyle = '#ffb35c';
      ctx.fillRect(5, 8, 1, 5); ctx.fillRect(18, 8, 1, 5);
      ctx.fillRect(5, 7, 14, 1);
      r(ctx, 4, 10, 2, 3, '#ffb35c');
      r(ctx, 18, 10, 2, 3, '#ffb35c');
      // eyes
      if (blink) { r(ctx, 9, 11, 2, 1, '#241a12'); r(ctx, 14, 11, 2, 1, '#241a12'); }
      else { r(ctx, 9, 10, 2, 2, '#241a12'); r(ctx, 14, 10, 2, 2, '#241a12'); }
      r(ctx, 9, 10, 1, 1, '#fff');
      r(ctx, 14, 10, 1, 1, '#fff');
      // mouth (small confident smile)
      r(ctx, 10, 14, 3, 1, '#a8654a');
      r(ctx, 12, 13, 1, 1, '#a8654a');
    },
    pixel(ctx, t, blink) {
      bg(ctx, '#2b211a', 'rgba(255,255,255,.02)');
      // body
      r(ctx, 4, 20, 16, 4, '#d9853f');
      r(ctx, 4, 20, 16, 1, '#efa257');
      // ears
      r(ctx, 5, 5, 4, 4, '#d9853f');
      r(ctx, 15, 5, 4, 4, '#d9853f');
      r(ctx, 6, 6, 2, 2, '#e8a0a8');
      r(ctx, 16, 6, 2, 2, '#e8a0a8');
      r(ctx, 5, 4, 3, 1, '#efa257');
      r(ctx, 16, 4, 3, 1, '#efa257');
      // head
      r(ctx, 5, 8, 14, 12, '#e8934f');
      r(ctx, 5, 8, 14, 1, '#f5a862');
      r(ctx, 5, 9, 1, 11, '#f5a862');
      r(ctx, 18, 9, 1, 11, '#c9762f');
      // stripes
      r(ctx, 9, 8, 1, 3, '#c9762f');
      r(ctx, 12, 8, 1, 2, '#c9762f');
      r(ctx, 15, 8, 1, 3, '#c9762f');
      r(ctx, 6, 17, 12, 1, '#c9762f');
      // eyes
      if (blink) {
        r(ctx, 8, 13, 3, 1, '#3a2415'); r(ctx, 14, 13, 3, 1, '#3a2415');
      } else {
        r(ctx, 8, 11, 3, 3, '#f6f1e4'); r(ctx, 14, 11, 3, 3, '#f6f1e4');
        r(ctx, 9, 12, 2, 2, '#2f6b52'); r(ctx, 15, 12, 2, 2, '#2f6b52');
        r(ctx, 9, 12, 1, 1, '#fff'); r(ctx, 15, 12, 1, 1, '#fff');
      }
      // nose + mouth
      r(ctx, 11, 15, 2, 1, '#e88f9a');
      r(ctx, 11, 16, 1, 1, '#a8654a');
      r(ctx, 12, 16, 1, 1, '#a8654a');
      r(ctx, 12, 17, 1, 1, '#a8654a');
      // whiskers
      ctx.fillStyle = '#f6e3cf';
      ctx.fillRect(2, 14, 3, 1); ctx.fillRect(2, 17, 3, 1);
      ctx.fillRect(19, 14, 3, 1); ctx.fillRect(19, 17, 3, 1);
    },
    mira(ctx, t, blink) {
      bg(ctx, '#1d2a22', 'rgba(255,255,255,.02)');
      // coat and satchel
      r(ctx, 2, 19, 20, 5, '#3f6f4f');
      r(ctx, 2, 19, 20, 1, '#5d8f69');
      r(ctx, 9, 18, 6, 3, '#335c40');
      r(ctx, 5, 19, 2, 5, '#8a6c4c');
      r(ctx, 4, 21, 5, 3, '#a3805a');
      // neck
      r(ctx, 10, 16, 4, 3, '#b87a52');
      // head
      r(ctx, 7, 6, 10, 10, '#c98d63');
      r(ctx, 7, 6, 10, 1, '#d99c72');
      r(ctx, 16, 7, 1, 9, '#b47a52');
      // hair and bun
      r(ctx, 6, 4, 12, 5, '#4a3326');
      r(ctx, 5, 7, 2, 8, '#4a3326');
      r(ctx, 17, 7, 2, 8, '#4a3326');
      r(ctx, 6, 4, 12, 1, '#5f4433');
      r(ctx, 16, 2, 4, 4, '#4a3326');
      r(ctx, 16, 2, 4, 1, '#5f4433');
      // leaf pin
      r(ctx, 18, 9, 2, 1, '#8fd46a');
      r(ctx, 19, 10, 1, 2, '#6faf50');
      // freckles
      ctx.fillStyle = '#a8654a';
      ctx.fillRect(8, 13, 1, 1); ctx.fillRect(10, 14, 1, 1); ctx.fillRect(15, 13, 1, 1);
      // eyes
      if (blink) { r(ctx, 9, 11, 2, 1, '#2a1d12'); r(ctx, 14, 11, 2, 1, '#2a1d12'); }
      else {
        r(ctx, 9, 10, 2, 2, '#2a1d12'); r(ctx, 14, 10, 2, 2, '#2a1d12');
        r(ctx, 9, 10, 1, 1, '#d8ecc0'); r(ctx, 14, 10, 1, 1, '#d8ecc0');
      }
      // smile
      r(ctx, 10, 14, 1, 1, '#8a4a3a'); r(ctx, 11, 15, 2, 1, '#8a4a3a'); r(ctx, 13, 14, 1, 1, '#8a4a3a');
    },
    lumen(ctx, t, blink) {
      bg(ctx, '#1e1a30', 'rgba(255,255,255,.02)');
      // robe, trim and a closed book
      r(ctx, 2, 18, 20, 6, '#4a4370');
      r(ctx, 2, 18, 20, 1, '#655c92');
      r(ctx, 9, 18, 6, 3, '#3c3760');
      r(ctx, 10, 18, 1, 6, '#cdc6e8');
      r(ctx, 3, 20, 6, 4, '#8a6d55');
      r(ctx, 4, 20, 4, 3, '#e6dfc9');
      // neck
      r(ctx, 10, 16, 4, 3, '#d8b08a');
      // head
      r(ctx, 7, 6, 10, 10, '#d8b08a');
      r(ctx, 7, 6, 10, 1, '#e7c3a1');
      r(ctx, 16, 7, 1, 9, '#c09a78');
      // hood
      r(ctx, 5, 4, 14, 4, '#5a5182');
      r(ctx, 4, 7, 3, 10, '#5a5182');
      r(ctx, 17, 7, 3, 10, '#5a5182');
      r(ctx, 5, 4, 14, 1, '#7268a3');
      r(ctx, 12, 2, 6, 3, '#5a5182');
      // monocle
      ctx.fillStyle = '#7fd3e8';
      ctx.fillRect(13, 9, 5, 1); ctx.fillRect(13, 9, 1, 4); ctx.fillRect(17, 9, 1, 4); ctx.fillRect(13, 12, 5, 1);
      // eyes
      if (blink) { r(ctx, 8, 11, 2, 1, '#2a1d12'); r(ctx, 14, 11, 2, 1, '#2a1d12'); }
      else {
        r(ctx, 8, 10, 2, 2, '#2a1d12'); r(ctx, 14, 10, 2, 2, '#2a1d12');
        r(ctx, 8, 10, 1, 1, '#fff'); r(ctx, 14, 10, 1, 1, '#bff0fb');
      }
      // mouth
      r(ctx, 10, 14, 3, 1, '#8a4a3a');
    },
    pip(ctx, t, blink) {
      bg(ctx, '#13232a', 'rgba(255,255,255,.02)');
      // body and arms
      r(ctx, 5, 16, 14, 6, '#2f6f74');
      r(ctx, 5, 16, 14, 1, '#4f9aa0');
      r(ctx, 7, 20, 10, 2, '#27595d');
      r(ctx, 3, 17, 2, 5, '#2f6f74'); r(ctx, 19, 17, 2, 5, '#2f6f74');
      // parcel under one arm
      r(ctx, 17, 20, 5, 4, '#c9a06a'); r(ctx, 17, 21, 5, 1, '#e0c08a'); r(ctx, 19, 20, 1, 4, '#8a6c4c');
      // feet
      r(ctx, 6, 22, 4, 2, '#122a2e'); r(ctx, 14, 22, 4, 2, '#122a2e');
      // neck
      r(ctx, 10, 14, 4, 2, '#245a5f');
      // head
      r(ctx, 5, 5, 14, 10, '#3c7f84');
      r(ctx, 5, 5, 14, 1, '#5aa4a9');
      r(ctx, 5, 6, 1, 8, '#5aa4a9');
      r(ctx, 18, 6, 1, 8, '#245a5f');
      // visor and scanline
      r(ctx, 7, 7, 10, 6, '#0b1018');
      ctx.fillStyle = '#ffcf83';
      if ((t * 1.5 | 0) % 2 === 0) { ctx.fillRect(9, 9, 2, 2); ctx.fillRect(13, 9, 2, 2); }
      else { ctx.fillRect(8, 10, 6, 1); }
      ctx.fillStyle = 'rgba(255,207,131,.16)';
      ctx.fillRect(7, 7, 10, 1);
      // antenna
      r(ctx, 11, 3, 2, 3, '#245a5f');
      r(ctx, 10, 1, 4, 2, '#ffcf83');
      r(ctx, 11, 1, 2, 1, '#ffe8b0');
    },
    sys(ctx, t) {
      bg(ctx, '#101018', 'rgba(255,255,255,.015)');
      // monitor
      r(ctx, 4, 5, 16, 12, '#1f1c2e');
      r(ctx, 5, 6, 14, 10, '#0b1018');
      r(ctx, 5, 6, 14, 1, '#1b2b33');
      r(ctx, 10, 17, 4, 2, '#2a2740');
      r(ctx, 7, 19, 10, 1, '#2a2740');
      // glow text
      const blink = (t * 2 | 0) % 2 === 0;
      ctx.fillStyle = '#5fd3c4';
      ctx.fillRect(7, 9, 2, 1); ctx.fillRect(7, 10, 1, 1); ctx.fillRect(8, 11, 2, 1); ctx.fillRect(7, 12, 1, 1);
      if (blink) { ctx.fillStyle = '#ffb35c'; ctx.fillRect(11, 12, 5, 1); }
      ctx.fillStyle = 'rgba(95,211,196,.14)';
      ctx.fillRect(5, 6, 14, 10);
    }
  };

  function draw(canvas, who, t) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const blink = (t % 4.2) < 0.14;
    ctx.save();
    ctx.scale(G, G);
    const fn = FACES[who] || FACES.sys;
    fn(ctx, t, blink);
    ctx.restore();
    // soft inner border
    ctx.strokeStyle = 'rgba(0,0,0,.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
  }

  return { draw };
})();
