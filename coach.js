// The teaching hand: shows a new move on the student's own puzzle, then waits for them to try it.
// A lesson is a function that looks at the board now and returns the move to show, or nothing:
//   { tap: element, note }  or  { from: element, to: element or {x, y}, note, becomes: html }
// says: { el, text } is a speech bubble from that tile.
// slow: a move they've already learned, so only show it if they seem stuck.
var Coach = (function () {
  const QUICK = 800, STUCK = 8000, LOOP = 3000;
  const HAND = `<svg viewBox="0 0 56 76"><path d="M17 9a6.500 6.500 0 0 1 13 0v18l14 3.500a8 8 0 0 1 6 9L48 53a9 9 0 0 1-9 8H25a12 12 0 0 1-9-4L4 43a5.500 5.500 0 0 1 8-7.500l5 4.500z" fill="#fffdf5" stroke="#1b2440" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 28v9M37.500 30v8" stroke="#1b2440" stroke-width="2.500" stroke-linecap="round"/><rect x="18" y="60" width="29" height="12" rx="5" fill="#ff8b73" stroke="#1b2440" stroke-width="3"/></svg>`;
  let lesson = null, timer = 0, layer = null, started = 0;
  let banner = null, until = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const middle = p => { if (!p.getBoundingClientRect) return p; const r = p.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const ready = m => m && (m.tap || (m.from && m.to)) ? m : null;
  const now = () => (lesson ? ready(lesson()) : null);

  function hide() { clearTimeout(timer); if (layer) layer.remove(); layer = null; }
  function wait() {
    hide();
    const m = now();
    if (m) timer = setTimeout(play, Math.max(m.slow ? STUCK : QUICK, until - performance.now()));
  }
  function show(fn) { lesson = fn; if (!fn && banner) { banner.remove(); banner = null; } wait(); }
  // "New power" across the top for a moment, before the hand starts.
  function announce(name) {
    if (banner) banner.remove();
    const el = banner = document.createElement('div');
    el.className = 'newpower';
    el.innerHTML = `<i></i><div role="status"><small>New power</small><b>${name}</b></div>`;
    document.body.appendChild(el);
    until = performance.now() + 2100;
    setTimeout(() => { el.remove(); if (banner === el) banner = null; }, 2300);
    wait();
  }

  function copy(el, size) {
    const c = el.cloneNode(true);
    ['data-id', 'data-card', 'data-tray', 'data-fac', 'data-den', 'role', 'aria-label'].forEach(a => c.removeAttribute(a));
    c.classList.remove('fresh', 'lift', 'glow', 'hooked', 'picked');
    c.classList.add('ghost');
    c.style.cssText = `left:0;top:0;--tile:${size}`;
    return c;
  }
  // Put the note close to the action without covering tiles.
  function placeNote(note, a, b) {
    const w = note.offsetWidth, h = note.offsetHeight, things = [...document.querySelectorAll('#app .bay .tile, #app .bay .part, #app .qbox, #app .tray .tile, #app .tray .qcard, #app .msg span, #app .caption, #app .bar button, .coach .says')].filter(e => e !== note).map(e => e.getBoundingClientRect());
    let best = null;
    for (const [p, far] of [[b, 0], [a, 40]]) for (const dy of [-95, 105, -140, 150, -190, 200]) for (const dx of [0, -110, 110, -200, 200]) {
      const x = Math.min(Math.max(p.x + dx - w / 2, 10), innerWidth - w - 10), y = Math.min(Math.max(p.y + dy - h / 2, 10), innerHeight - h - 10);
      const cover = things.reduce((sum, r) => sum + Math.max(0, Math.min(r.right, x + w) - Math.max(r.left, x)) * Math.max(0, Math.min(r.bottom, y + h) - Math.max(r.top, y)), 0);
      const hand = Math.max(0, Math.min(p.x + 50, x + w) - Math.max(p.x - 25, x)) * Math.max(0, Math.min(p.y + 75, y + h) - Math.max(p.y - 10, y));
      const score = cover + hand + Math.hypot(dx, dy) + far;
      if (!best || score < best.score) best = { x, y, score };
    }
    note.style.left = best.x + 'px'; note.style.top = best.y + 'px';
    note.classList.toggle('below', best.y > a.y);
    note.style.setProperty('--tail', Math.min(Math.max(a.x - best.x, 24), w - 24) + 'px');
  }
  function play() {
    const m = now();
    if (!m) return;
    const a = middle(m.tap || m.from), b = m.tap ? a : middle(m.to);
    layer = document.createElement('div');
    layer.className = 'coach';
    layer.innerHTML = `<div class="ring"></div><div class="hand">${HAND}</div><p class="note" role="status">${m.note}</p>`;
    document.body.appendChild(layer);
    const [ring, hand, note] = layer.children, run = (el, frames) => el.animate(frames, { duration: LOOP, iterations: Infinity, easing: 'linear' });
    if (m.says) {
      const p = document.createElement('p'), x = middle(m.says.el);
      p.className = 'note says';
      p.textContent = m.says.text;
      layer.appendChild(p);
      placeNote(p, x, x);
    }
    placeNote(note, a, b);
    const at = (p, s = 1) => `translate(${p.x}px, ${p.y}px) scale(${s})`, ease = still.matches ? 'steps(1)' : 'ease-in-out';
    if (m.tap) {
      const off = { x: a.x + 26, y: a.y + 34 };
      run(hand, [{ transform: at(off), opacity: 0 }, { transform: at(off), opacity: 1, offset: .1, easing: ease }, { transform: at(a), offset: .3 }, { transform: at(a, .88), offset: .37 }, { transform: at(a), offset: .45 },
        { transform: at(a), offset: .55 }, { transform: at(a, .88), offset: .62 }, { transform: at(a), offset: .7, easing: ease }, { transform: at(off), opacity: 1, offset: .88 }, { transform: at(off), opacity: 0 }]);
      run(ring, [{ transform: at(a, .3), opacity: 0 }, { transform: at(a, .3), opacity: 0, offset: .36 }, { transform: at(a, .4), opacity: 1, offset: .37 }, { transform: at(a, 1.3), opacity: 0, offset: .54 },
        { transform: at(a, .3), opacity: 0, offset: .61 }, { transform: at(a, .4), opacity: 1, offset: .62 }, { transform: at(a, 1.3), opacity: 0, offset: .8 }, { transform: at(a, .3), opacity: 0 }]);
      return;
    }
    run(hand, [{ transform: at(a), opacity: 0 }, { transform: at(a), opacity: 1, offset: .1 }, { transform: at(a, .88), offset: .18, easing: ease }, { transform: at(b, .88), offset: .68 },
      { transform: at(b, .88), offset: .76 }, { transform: at(b), opacity: 1, offset: .82 }, { transform: at(b), opacity: 0, offset: .92 }, { transform: at(b), opacity: 0 }]);
    run(ring, [{ transform: at(a, .3), opacity: 0 }, { transform: at(a, .3), opacity: 0, offset: .17 }, { transform: at(a, .4), opacity: 1, offset: .18 }, { transform: at(a, 1.2), opacity: 0, offset: .34 }, { transform: at(a, 1.2), opacity: 0 }]);
    // The see-through copy; one that turns into its opposite swaps halfway across.
    const size = getComputedStyle(m.from).getPropertyValue('--tile'), first = copy(m.from, size), all = [first];
    if (m.becomes) { const box = document.createElement('div'); box.innerHTML = m.becomes; all.push(copy(box.firstElementChild, size)); }
    all.forEach((el, i) => {
      layer.insertBefore(el, ring);
      const w = el.offsetWidth / 2, h = el.offsetHeight / 2, to = p => `translate(${p.x - w}px, ${p.y - h}px)`, half = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, seen = .85;
      const from = i ? 0 : seen, after = all.length > 1 && !i ? 0 : seen;
      run(el, [{ transform: to(a), opacity: 0 }, { transform: to(a), opacity: 0, offset: .16 }, { transform: to(a), opacity: from, offset: .18, easing: still.matches ? ease : 'ease-in' }, { transform: to(half), opacity: from, offset: .43 },
        { transform: to(half), opacity: after, offset: .431, easing: still.matches ? ease : 'ease-out' }, { transform: to(b), opacity: after, offset: .68 }, { transform: to(b), opacity: after, offset: .82 }, { transform: to(b), opacity: 0, offset: .92 }, { transform: to(b), opacity: 0 }]);
    });
  }
  // Get out of the way as soon as they touch the screen; come back if the move didn't happen.
  window.addEventListener('pointerdown', () => { started++; hide(); }, true);
  const up = () => { const n = started; setTimeout(() => { if (n === started) wait(); }, 0); };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('resize', wait);
  window.addEventListener('scroll', wait, { passive: true });
  return { show, announce, now, middle, visible: () => !!layer };
})();
