/* ============================================================
   dialogue.js — typewriter dialogue box with pixel portraits
   ============================================================ */
'use strict';

const Dialogue = (() => {
  const root = $('#dialogue');
  const nameEl = $('#dlgName');
  const textEl = $('#dlgText');
  const countEl = $('#dlgCount');
  const portraitCv = $('#portrait');

  const SPEAKERS = {
    vela: { name: 'DR. VELA', color: 'var(--amber)' },
    you: { name: 'YOU', color: 'var(--teal)' },
    pixel: { name: 'PIXEL', color: 'var(--lime)' },
    pip: { name: 'PIP', color: 'var(--teal)' },
    mira: { name: 'MIRA', color: 'var(--lime)' },
    lumen: { name: 'LUMEN', color: 'var(--violet)' },
    sys: { name: 'GRADIENT LAB', color: 'var(--violet)' }
  };

  let lines = [], i = 0, doneCb = null, raf = null, t0 = 0;
  let full = '', shown = 0, typing = false, typeTimer = null, segs = [], visibleChars = 0, totalChars = 0;
  let active = false;

  function parseRich(str) {
    const out = [];
    const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/g;
    let last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push({ t: str.slice(last, m.index), c: '' });
      const raw = m[0];
      const cls = raw.startsWith('**') ? 'em' : raw.startsWith('__') ? 't' : 'inline-code';
      out.push({ t: raw.slice(raw.startsWith('`') ? 1 : 2, raw.startsWith('`') ? -1 : -2), c: cls });
      last = m.index + raw.length;
    }
    if (last < str.length) out.push({ t: str.slice(last), c: '' });
    return out;
  }

  function render() {
    let remaining = visibleChars;
    let html = '';
    for (const s of segs) {
      if (remaining <= 0) break;
      const take = Math.min(s.t.length, remaining);
      remaining -= take;
      const part = s.t.slice(0, take).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      html += s.c ? `<span class="${s.c}">${part}</span>` : part;
    }
    textEl.innerHTML = html;
  }

  function startLine() {
    const line = lines[i];
    if (!line) return finish();
    const sp = SPEAKERS[line.who] || SPEAKERS.sys;
    nameEl.textContent = line.name || sp.name;
    nameEl.style.color = line.color || sp.color;
    full = line.text;
    segs = parseRich(full);
    totalChars = segs.reduce((a, s) => a + s.t.length, 0);
    visibleChars = 0;
    render();
    typing = true;
    countEl.textContent = `${i + 1} / ${lines.length}`;
    clearInterval(typeTimer);
    let acc = 0;
    typeTimer = setInterval(() => {
      if (!typing || document.hidden) return;
      visibleChars += line.fast ? 3 : 1;
      acc++;
      if (acc % 3 === 0) Sound.sfx('type');
      if (visibleChars >= totalChars) {
        visibleChars = totalChars;
        typing = false;
        clearInterval(typeTimer);
      }
      render();
    }, line.fast ? 10 : 26);
  }

  function next() {
    if (!active) return;
    if (typing) {
      typing = false;
      clearInterval(typeTimer);
      visibleChars = totalChars;
      render();
      return;
    }
    i++;
    if (i >= lines.length) return finish();
    Sound.sfx('click');
    startLine();
  }

  function finish() {
    active = false;
    clearInterval(typeTimer);
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    root.classList.add('hidden');
    window.removeEventListener('keydown', onKey);
    root.removeEventListener('pointerdown', onPointer);
    Sound.duckMusic?.(false);
    const cb = doneCb; doneCb = null;
    if (cb) setTimeout(cb, 60);
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
    if (e.key === 'Escape') { e.preventDefault(); typing = false; visibleChars = totalChars; render(); }
  }
  function onPointer(e) {
    if (e.target.closest('.dlg-box')) { e.preventDefault(); next(); }
  }

  function loop(t) {
    if (!active) return;
    if (!document.hidden) Portrait.draw(portraitCv, lines[i]?.who || 'sys', t / 1000);
    raf = requestAnimationFrame(loop);
  }

  function play(list, cb) {
    lines = list;
    i = 0; doneCb = cb; active = true;
    /* Conversation is the foreground; let the bed step back under it. */
    Sound.duckMusic?.(true);
    root.classList.remove('hidden');
    root.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    startLine();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function skipAll() { if (active) { typing = false; visibleChars = totalChars; render(); } }

  return { play, next, get active() { return active; } };
})();
