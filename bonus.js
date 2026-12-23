// Bonus adventures: setting up percent problems, and the quadratic formula cards.
var Bonus = (function () {
  const shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const $ = s => document.querySelector(s);
  let view = null;            // {app, drop(card, spot), back(card), click(button)} for the screen showing now

  // ---------- Setting up percent / 100 = part / whole ----------
  function setup(app, v, play) {
    const cards = shuffle([0, 1, 2, 3]), names = ['percent', 'out of 100', 'part', 'whole'], at = [null, null, null, null];
    let picked = null, msg = 'Drag each tile to its place. {x} is what you’re trying to find.', warn = false;
    const card = c => `<div class="card num ${v.p[c] === 'x' ? 'isx' : ''} ${picked === c ? 'picked' : ''}" data-card="${c}" role="button" aria-label="${v.p[c]}">${v.p[c]}</div>`;
    const place = s => `<div class="place"><span>${v.labels ? names[s] : ''}</span><div class="spot" data-spot="${s}" role="button" aria-label="${v.labels ? names[s] : 'empty place'}">${at[s] === null ? '' : card(at[s])}</div></div>`;
    function draw() {
      const left = cards.filter(c => !at.includes(c));
      app.innerHTML = `<div class="bar"><button data-do="planet" data-w="${v.w}">Levels</button><h2>${v.title}</h2></div>
        <div class="setup"><p class="story">${v.q}</p>
          <div class="ratio"><div class="pair">${place(0)}<hr>${place(1)}</div><b>=</b><div class="pair">${place(2)}<hr>${place(3)}</div></div></div>
        <div class="msg ${warn ? 'warn' : ''}" role="status"><span>${msg.replace('{x}', '<span class="v">x</span>')}</span></div>
        <div class="pool">${left.length ? left.map(card).join('') : '<button class="go" data-b="check">Check my setup</button>'}</div>`;
    }
    const kind = c => ['the percent', 'the 100', 'the part', 'the whole'][c];
    view = { app,
      drop(c, s) {
        const from = at.indexOf(c), was = at[s];
        if (from >= 0) at[from] = was;
        at[s] = c; picked = null; warn = false;
        msg = at.includes(null) ? 'Drag each tile to its place. {x} is what you’re trying to find.' : 'Does it match the problem?';
        draw();
      },
      back(c) { const i = at.indexOf(c); if (i >= 0) at[i] = null; picked = null; draw(); },
      tap(c) { if (picked === c) picked = null; else if (at.includes(c)) return this.back(c); else picked = c; draw(); },
      picked: () => picked,
      click() {
        const wrong = at.findIndex((c, s) => c !== s);
        if (wrong < 0) { view = null; return play(); }
        const n = at.filter((c, s) => c !== s).length;
        warn = true;
        msg = at[1] !== 1 ? 'Percent means “out of 100.” Where should the 100 go?'
          : `Not quite. Read it again: ${v.labels ? `is ${v.p[at[wrong]]} ${kind(wrong)}?` : `${n === 2 ? 'two tiles need' : 'some tiles need'} to trade places. Which number is the whole?`}`;
        draw();
      } };
    draw();
  }

  // ---------- Quadratic formula ----------
  // Small notation: ^2 squares, R[..] a square root, F[top|bottom] a fraction, +- plus or minus.
  const math = t => `<span class="eqn">${t.replace(/\+-/g, '±').replace(/-/g, '−').replace(/\^2/g, '~').replace(/([a-z])/g, '<i>$1</i>')
    .replace(/~/g, '<sup>2</sup>').replace(/R\[([^\]]*)\]/g, '√<span class="root">$1</span>')
    .replace(/F\[([^|]*)\|([^\]]*)\]/g, '<span class="frac"><span class="ft">$1</span><span class="fb">$2</span></span>')}</span>`;
  const D = 'R[b^2 - 4ac]';
  const STEPS = [
    { eq: 'ax^2 + bx + c = 0', why: 'Quadratic equation in standard form' },
    { eq: '4a^2x^2 + 4abx + 4ac = 0', why: 'Multiply by 4a, so the first term is a perfect square and the linear coefficient is even',
      no: ['4a^2x^2 + bx + c = 0', '4a^2x^2 + 4abx + 4ac = 4a', '4a^2x^2 + 4bx + 4c = 0'] },
    { eq: '4a^2x^2 + 4abx = -4ac', why: 'Subtract 4ac from each side',
      no: ['4a^2x^2 + 4abx = 4ac', '4a^2x^2 + 4abx = 0', '4a^2x^2 = 4abx - 4ac'] },
    { eq: '4a^2x^2 + 4abx + b^2 = -4ac + b^2', why: 'Add b² to each side to complete the square',
      no: ['4a^2x^2 + 4abx + b^2 = -4ac', '4a^2x^2 + 4abx + b^2 = -4ac - b^2', '4a^2x^2 + 4abx + 2b = -4ac + b^2'] },
    { eq: '(2ax + b)^2 = -4ac + b^2', why: 'Rewrite the perfect square trinomial as the square of a binomial',
      no: ['(4ax + b)^2 = -4ac + b^2', '(2ax + 2b)^2 = -4ac + b^2', '(2ax + b)^2 = -4ac'] },
    { eq: '2ax + b = +-' + D, why: 'Take the square root of each side',
      no: ['2ax + b = ' + D, '2ax + b = +-R[b^2 + 4ac]', '2ax + b = b^2 - 4ac'] },
    { eq: '2ax = -b +- ' + D, why: 'Subtract b from each side',
      no: ['2ax = b +- ' + D, '2ax = +-R[b^2 - 4ac - b]', '2ax = -b +- R[b^2 + 4ac]'] },
    { eq: 'x = F[-b +- ' + D + '|2a]', why: 'Divide each side by 2a. These are the solutions!',
      no: ['x = -b +- F[' + D + '|2a]', 'x = F[-b +- ' + D + '|a]', 'x = F[b +- ' + D + '|2a]'] }
  ];
  const STAGES = [
    { name: 'Solve it with tiles', kind: 'tiles' },
    { name: 'Order the steps, with reasons', kind: 'order', reasons: 1, say: 'Drag each equation next to the reason it goes with.' },
    { name: 'Match the reasons', kind: 'reasons', say: 'The steps are in order. What happened to get each one?' },
    { name: 'Order the steps, no reasons', kind: 'order', say: 'Put the steps in order. Think about what changes from line to line.' },
    { name: 'What next? The move is given', kind: 'quiz', give: 'move', count: 3 },
    { name: 'What next? Choose the move', kind: 'quiz', ask: 'move', count: 4 },
    { name: 'What next? Choose the line', kind: 'quiz', count: 4 },
    { name: 'What next? Only the last line showing', kind: 'quiz', count: 4, only: 1 },
    { name: 'On your own', kind: 'paper' }
  ];
  // What the home screen needs to know about this adventure.
  const card = { name: 'Build the quadratic formula', about: 'Solve it with tiles, put the steps in order, then work through quizzes with less and less help', count: STAGES.length, names: STAGES.map(s => s.name) };

  const bar = (n, won, extra = '') => `<div class="bar"><button data-do="planet" data-w="11">Levels</button><h2>${n + 1}. ${STAGES[n].name}</h2>${extra}
    <button data-do="formula" data-n="${n}">Start over</button>
    ${won ? (n + 1 < STAGES.length ? `<button class="go" data-do="formula" data-n="${n + 1}">Next stage</button>` : '<button class="go" data-do="home">All planets</button>') : ''}</div>`;

  function formula(app, n, done) {
    const s = STAGES[n];
    scrollTo(0, 0);
    if (s.kind === 'tiles') return tiles(app, n, done);
    if (s.kind === 'quiz') return quiz(app, n, done);
    if (s.kind === 'paper') return paper(app, n, done);
    order(app, n, done);
  }

  // Stage 1: solve ax² + bx + c = 0 by moving tiles, completing the square with a box.
  function tiles(app, n, done) {
    let st = { a: 0, four: 0, merged: 0, moved: 0, pend: null, box: 0, in0: 0, in1: 0, lab: [0, 0], corner: 0, right: 0, square: 0, rootL: 0, rootR: 0, gone: 0, divL: 0, divR: 0, lines: [[STEPS[0].eq, '']] };
    let past = [], picked = null, msg = '', warn = false, cards = [], spots = [];
    const FACE = { x: 'x', x2: 'x<sup>2</sup>', a2: 'a<sup>2</sup>', b2: 'b<sup>2</sup>', '4b2': '4b<sup>2</sup>', neg4: '−4', negb: '−b', root: '√', box: '' };
    const one = k => `<span class="part ${k[0] === 'x' ? 'xpart' : k.startsWith('neg') ? 'neg' : 'pos'}"><em>${FACE[k] || k}</em></span>`;
    const row = ks => ks.map(one).join('');
    const card = (key, html, cls = '') => { cards.push(key); const i = cards.length - 1; return `<span class="qcard ${cls} ${picked === i ? 'picked' : ''}" data-card="${i}" role="button" aria-label="${key}">${html}</span>`; };
    const spot = (key, html, cls = '') => { spots.push(key); return `<span class="qspot ${cls}" data-spot="${spots.length - 1}" aria-label="${key}">${html}</span>`; };
    const need = key => `<span class="part fill" data-b="fill:${key}" role="button" aria-label="fill ${key}">?</span>`;

    // The tiles multiplied together in each of the three starting terms.
    const parts = i => {
      const w = st.pend && !st.pend.left.includes(i) ? st.pend.f : '', a = st.a || w === 'a', four = st.four || w === '4';
      return [...(four ? [i === 2 && st.moved ? 'neg4' : '4'] : []), ...(i === 0 ? (st.merged ? ['a2'] : a ? ['a', 'a'] : ['a']) : a ? ['a'] : []), ...[['x2'], ['b', 'x'], ['c']][i]];
    };
    const ready = () => st.a && st.four && st.merged && st.moved && !st.pend;
    const text = i => (st.four ? '4' : '') + (i ? (st.a ? 'a' : '') : st.a ? 'a^2' : 'a') + ['x^2', 'bx', 'c'][i];
    const equation = () => text(0) + ' + ' + text(1) + (st.moved ? ' = -' + text(2) : ' + ' + text(2) + ' = 0');

    function term(i) {
      let ks = parts(i), html;
      if (i === 2 && st.moved && ks[0] !== 'neg4') html = `<span class="part neg"><em>−${ks[0]}</em></span>` + row(ks.slice(1));
      else if (i === 0 && ks.filter(k => k === 'a').length === 2) {        // two a's that can be joined
        let k = 0;
        html = ks.map(p => (p === 'a' && !st.pend ? spot('join:' + k, card('join:' + k++, one('a')), 'tight') : one(p))).join('');
      } else html = row(ks);
      html = (st.pend && st.pend.left.includes(i) ? need('mul:' + i) : '') + html;
      const can = i === 2 ? !st.moved && !st.pend : true;
      return `<span class="qterm">${spot('mul:' + i, can ? card('term:' + i, html) : `<span class="qcard set">${html}</span>`)}${spot('div:' + i, '', 'beneath')}</span>`;
    }
    const inner = () => `<span class="group"><span class="line">${row(['2', 'a', 'x'])}</span><span class="plus">+</span>${one('b')}</span>`;
    const inRoot = () => `${row(['b2'])}<span class="plus">+</span><span class="line">${row(['neg4', 'a', 'c'])}</span>`;
    function board() {
      if (st.square) {
        const under = (side, on, other) => spot('div:' + side, on ? row(['2', 'a']) : other ? need('div:' + side) : '', 'beneath' + (on || other ? ' bar' : ''));
        const L = !st.rootL ? spot('L', inner() + '<sup class="power">2</sup>', 'line') : !st.gone ? row(['2', 'a', 'x']) : `<span class="qterm">${spot('mul:L', `<span class="line">${row(['2', 'a', 'x'])}</span>`)}${under('L', st.divL, st.divR)}</span>`;
        const root = `<span class="line"><b class="sign">±√</b><span class="radical line">${inRoot()}</span></span>`;
        const R = !st.rootR ? inRoot() : !st.gone ? root : `<span class="qterm">${spot('mul:R', `<span class="line">${one('negb')}${root}</span>`)}${under('R', st.divR, st.divL)}</span>`;
        if (st.divL && st.divR) return [one('x').replace('part', 'part big'), `<span class="qterm"><span class="line">${one('negb')}${root}</span><span class="beneath bar">${row(['2', 'a'])}</span></span>`];
        return [st.rootL && !st.gone ? `<span class="line">${L}</span>${card('b', one('b'))}` : L, st.rootL && !st.rootR ? `<span class="line">${need('R')}${R}</span>` : `<span class="line">${R}</span>`];
      }
      if (st.box) {
        const lab = i => (st.lab[i] ? `<span class="line">${row(i ? ['b'] : ['2', 'a', 'x'])}</span>` : spot('lab:' + i, st.in0 && st.in1 ? '?' : '', 'hole'));
        const cell = (i, on, ks) => spot('cell:' + i, on ? `<span class="line">${row(ks)}</span>` : i === 3 && st.right ? need('cell:3') : '', 'cell');
        const full = st.corner && st.right;
        const box = `<span class="qbox ${full ? 'full' : ''}" ${full ? 'data-b="square" role="button" aria-label="Write the box as a square"' : ''}><span></span>${lab(0)}${lab(1)}
          ${lab(0)}${cell(0, st.in0, ['4', 'a2', 'x2'])}${cell(1, st.in1, ['2', 'a', 'b', 'x'])}
          ${lab(1)}${cell(2, st.in1, ['2', 'a', 'b', 'x'])}${cell(3, st.corner, ['b2'])}</span>`;
        const loose = (st.in0 ? '' : card('term:0', row(['4', 'a2', 'x2']))) + (st.in1 ? '' : card('term:1', row(['4', 'a', 'b', 'x'])));
        return [box + (loose ? `<span class="loose">${loose}</span>` : ''), `<span class="line">${row(['neg4', 'a', 'c'])}</span>` + (st.right ? one('b2') : st.corner ? need('R') : '')];
      }
      return [term(0) + term(1) + (st.moved ? '' : term(2)), st.moved ? term(2) : '<span class="zero-text">0</span>'];
    }
    function tray() {
      if (st.divL && st.divR) return [];
      if (st.square) return st.gone ? ['2', 'b', '2a'] : ['root', '2a', 'b'];
      if (st.box) return !st.in0 || !st.in1 ? [] : !st.lab[0] || !st.lab[1] ? ['4ax', 'b', '2ax', '2b'] : st.corner && st.right ? [] : ['2b', 'b2', '4b2'];
      return ready() ? ['a', '4', 'box'] : ['a', 'b', 'c', '4'];
    }
    function say() {
      if (st.divL && st.divR) return 'That’s the quadratic formula. You solved every quadratic equation at once!';
      if (st.pend) return `Multiply every other term by ${st.pend.f} too. Fill each empty spot.`;
      if (st.square) {
        if (st.divL || st.divR) return 'Now divide the other side by the same thing.';
        if (st.gone) return 'What’s still multiplying x? Drag it underneath to divide.';
        if (st.rootL && st.rootR) return 'A square has two roots, one positive and one negative. That’s the ±. Now get x alone.';
        return st.rootL || st.rootR ? 'Take the square root of the other side too.' : 'Something squared equals the other side. How do you undo a square?';
      }
      if (st.box) {
        if (!st.in0) return 'Put the squared term in the first corner of the box.';
        if (!st.in1) return 'Now the x term. It gets split evenly, so drop it in one of the corners beside the first.';
        if (!st.lab[0]) return 'What times itself makes 4a²x²? Put it on the edge of the box.';
        if (!st.lab[1]) return 'What times 2ax makes 2abx? Put it on the other part of the edge.';
        if (!st.corner && !st.right) return 'One corner is missing! What completes the square?';
        return st.corner && st.right ? 'The square is complete! Tap the box to write it as something squared.' : 'Keep it balanced: the other side needs the same tile.';
      }
      if (ready()) return 'Everything’s set. Drag the box to the left side to build a square.';
      if (!st.a) return 'To build a square, the first term has to be a perfect square. x² is one already, but a isn’t. What could you multiply by?';
      if (!st.merged) return 'a times a is a². Drag one a onto the other to join them.';
      if (!st.four) return 'Now 4! Multiplying by 4 keeps the first term a perfect square, and makes the middle term easy to split in half.';
      return 'Only the x terms go in the box. Move the other term across.';
    }
    const commit = (change, line) => {
      past.push(st);
      st = { ...st, ...change };
      if (line) st.lines = [...st.lines, line === true ? [equation(), ''] : line];
      msg = ''; warn = false;
    };
    const no = t => { msg = t; warn = true; };

    function multiply(f, i) {
      if (st.pend) {
        if (st.pend.f !== f) return no(`Every term has to be multiplied by the same thing: ${st.pend.f}.`);
        if (!st.pend.left.includes(i)) return no('That one already has it. Fill the empty spots.');
        const left = st.pend.left.filter(k => k !== i);
        if (left.length) return commit({ pend: { f, left } });
        past.push(st);
        st = { ...st, pend: null, [f === 'a' ? 'a' : 'four']: 1 };
        st.lines = [...st.lines, [equation(), `Multiply each side by ${f}`]];
        msg = ''; warn = false;
        return;
      }
      if (f !== 'a' && f !== '4') return no(`Multiplying by ${f} won’t make the first term a perfect square. Try something else.`);
      if (f === 'a' ? st.a : st.four) return no(`You’ve already multiplied by ${f}.`);
      commit({ pend: { f, left: [0, 1, 2].filter(k => k !== i) } });
    }
    function act(c, s) {
      const [sk, si] = s.split(':');
      if (st.square) {
        const side = si || sk;
        if (c === 'root') {
          if (st.rootL && st.rootR) return no('You’ve already taken the square root.');
          if (!'LR'.includes(side) || st['root' + side]) return no('That side is done. Take the square root of the other side.');
          const both = st.rootL || st.rootR;
          return commit({ ['root' + side]: 1 }, both ? [STEPS[5].eq, STEPS[5].why] : null);
        }
        if (!st.rootL || !st.rootR) return no('Undo the square first. The square root goes on both sides.');
        if (!st.gone) return c === 'b' && side === 'R' && !cards.from ? commit({ gone: 1 }, [STEPS[6].eq, STEPS[6].why]) : no('First clear the b that’s being added. Drag it across to the other side.');
        if (sk !== 'div') return no('Drop it underneath to divide.');
        if (c === '2') return no('That leaves an a behind. Divide by everything that’s multiplying x.');
        if (c !== '2a') return no('That isn’t what’s multiplying x.');
        if (st['div' + side]) return no('That side already has it.');
        return commit({ ['div' + side]: 1 }, st.divL || st.divR ? [STEPS[7].eq, 'Divide each side by 2a'] : null);
      }
      if (st.box) {
        if (c === 'term:0') return s === 'cell:0' ? commit({ in0: 1 }) : no('Squared terms go on the diagonal. Start with the first corner.');
        if (c === 'term:1') return s === 'cell:1' || s === 'cell:2' ? commit({ in1: 1 }) : no('The x term is split between the two corners that aren’t squares.');
        if (!st.lab[0] || !st.lab[1]) {
          if (sk !== 'lab') return no('Put it on the edge of the box.');
          const want = ['2ax', 'b'][si];
          if (c !== want) return no(+si ? 'Multiply it by 2ax. Do you get 2abx?' : 'Multiply it by itself. Do you get 4a²x²?');
          return commit({ lab: st.lab.map((v, k) => (k === +si ? 1 : v)) });
        }
        const at = s === 'cell:3' ? 'corner' : s === 'R' ? 'right' : '';
        if (!at) return no('Put it in the empty corner of the box.');
        if (c !== 'b2') return no('Look at the edges of the box beside that corner. What’s b times b?');
        if (st[at]) return no('That side already has it.');
        return commit({ [at]: 1 }, st.corner || st.right ? [STEPS[3].eq, STEPS[3].why] : null);
      }
      if (c.startsWith('join')) return s.startsWith('join') && s !== c ? commit({ merged: 1 }) : no('Drag one a onto the other to make a².');
      if (c.startsWith('term')) {
        const right = s === 'R' || (st.moved && s.endsWith(':2'));
        if (st.pend) return no(say());
        if (!right) return draw();
        if (c !== 'term:2') return no('Keep both x terms on this side. They’re going in the box.');
        past.push(st);
        st = { ...st, moved: 1 };
        st.lines = [...st.lines, [equation(), `Subtract ${st.four ? '4' : ''}${st.a ? 'a' : ''}c from each side`]];
        msg = ''; warn = false;
        return;
      }
      if (c === 'box') return s !== 'R' && !s.endsWith(':2') ? commit({ box: 1 }) : no('Build the box on the side with the x terms.');
      if (sk === 'mul' || sk === 'join') return multiply(c, sk === 'join' ? 0 : +si);
      if (sk === 'div') return no('Dividing would make fractions. Drop it on a term to multiply instead.');
      no('Drop it right on a term to multiply.');
    }
    function draw() {
      cards = []; spots = [];
      const won = st.divL && st.divR, tr = tray();
      if (won) done.add('f-' + n);
      const [L, R] = board();
      const side = (k, html) => { spots.push(k); return `<div class="bay qbay" data-spot="${spots.length - 1}">${html}</div>`; };
      app.innerHTML = `${bar(n, won, `<button data-b="undo" ${past.length ? '' : 'disabled'}>Undo</button>`)}
        <div class="play"><div class="stage"><div class="board">${side('L', L)}<div class="equals">=</div>${side('R', R)}</div>
          <div class="msg ${warn ? 'warn' : ''}" role="status"><span>${msg || say()}</span></div>
          ${won ? '' : `<div class="tray">${tr.map(k => card(k, k === 'box' ? '<span class="mini-box"><i></i><i></i><i></i><i></i></span>' : k === '2ax' || k === '4ax' ? row([k[0], 'a', 'x']) : k === '2a' ? row(['2', 'a']) : k === '2b' ? row(['2', 'b']) : k === '4b2' ? row(['4', 'b2']) : one(k), 'loose-card')).join('')}</div>`}</div>
        ${won ? `<aside class="paper derived"><h2>Your moves as written work</h2>${st.lines.map(l => `<div class="ln">${math(l[0])}<small>${l[1]}</small></div>`).join('')}</aside>` : ''}</div>`;
    }
    view = { app, picked: () => picked,
      drop(c, s) { const from = cards[c]; cards.from = c < cards.length - tray().length ? null : from; picked = null; act(from, spots[s]); draw(); },
      back() { picked = null; draw(); },
      tap(c) { picked = picked === c ? null : c; draw(); },
      click(b) {
        const [what, a, i] = b.dataset.b.split(':');
        picked = null;
        if (what === 'undo') { st = past.pop(); msg = ''; warn = false; }
        if (what === 'square') commit({ square: 1 }, [STEPS[4].eq, STEPS[4].why]);
        if (what === 'fill') act(st.pend ? st.pend.f : st.square ? (a === 'div' ? '2a' : 'root') : 'b2', i ? a + ':' + i : a);
        draw();
      } };
    draw();
  }

  // Stages 2 to 4: every spot but the first starts empty.
  function order(app, n, done) {
    const s = STAGES[n], words = s.kind === 'reasons', ids = STEPS.map((_, i) => i), at = ids.map(() => null), pool = shuffle(ids.slice(1));
    at[0] = 0;
    let picked = null, msg = s.say, warn = false, won = false;
    const face = c => (words ? STEPS[c].why : math(STEPS[c].eq));
    const card = c => `<div class="card math ${words ? 'words' : ''} ${picked === c ? 'picked' : ''} ${c === 0 || won ? 'set' : ''}" ${c === 0 || won ? '' : `data-card="${c}" role="button"`}>${face(c)}</div>`;
    function draw() {
      const left = pool.filter(c => !at.includes(c));
      app.innerHTML = `${bar(n, won)}<div class="steps ${words ? 'tight' : ''}">${ids.map(i => `<div class="step"><b>${i + 1}</b>
          ${words ? `<div class="card math set">${math(STEPS[i].eq)}</div><span></span>` : ''}
          <div class="spot" ${i && !won ? `data-spot="${i}" role="button" aria-label="Place ${i + 1}"` : ''}>${at[i] === null ? '' : card(at[i])}</div>
          ${s.reasons || (won && !words) ? `<span class="why">${STEPS[i].why}</span>` : ''}</div>`).join('')}</div>
        <div class="msg ${warn ? 'warn' : ''}" role="status">${msg}</div>
        ${won ? '' : `<div class="pool">${left.length ? left.map(card).join('') : '<button class="go" data-b="check">Check</button>'}</div>`}`;
    }
    view = { app, picked: () => picked,
      drop(c, i) { const from = at.indexOf(c); if (from >= 0) at[from] = at[i]; at[i] = c; picked = null; warn = false; msg = s.say; draw(); },
      back(c) { const i = at.indexOf(c); if (i >= 0) at[i] = null; picked = null; draw(); },
      tap(c) { if (picked === c) picked = null; else if (at.includes(c)) return this.back(c); else picked = c; draw(); },
      click() {
        const wrong = ids.filter(i => at[i] !== i);
        won = !wrong.length; warn = !won;
        if (won) done.add('f-' + n);
        msg = won ? 'That’s it, the whole derivation!' : `${8 - wrong.length} of 8 are right. The others went back to the tray.`;
        wrong.forEach(i => { at[i] = null; });
        draw();
      } };
    draw();
  }

  // Stages 5 to 8: one step at a time.
  function quiz(app, n, done) {
    const s = STAGES[n];
    let i = 1, choices, tried = [], firstTry = 0, msg = '';
    const deal = () => {
      tried = [];
      const wrong = s.ask ? shuffle(STEPS.map((_, k) => k).filter(k => k && k !== i)).slice(0, s.count - 1).map(k => STEPS[k].why) : shuffle(STEPS[i].no).slice(0, s.count - 1);
      choices = shuffle([s.ask ? STEPS[i].why : STEPS[i].eq, ...wrong]);
    };
    function draw() {
      const won = i >= STEPS.length, lines = STEPS.slice(0, i).map((p, k) => ({ p, k })).filter(l => won || !s.only || l.k === i - 1);
      app.innerHTML = `${bar(n, won)}<div class="quiz"><div class="paper">${lines.map(l => `<div class="ln"><div>${math(l.p.eq)}${s.only && !won ? '' : `<small>${l.k ? l.p.why : ''}</small>`}</div></div>`).join('')}</div>
        <div class="choices">${won ? `<h3>You built it!</h3><p>${firstTry} of 7 on the first try.</p>`
          : `<h3>What next?</h3><p>${s.give ? STEPS[i].why + '.' : s.ask ? 'Choose the move.' : 'Choose the next line.'}</p>
            ${choices.map((c, k) => `<button class="pick ${s.ask ? 'words' : ''} ${tried.includes(k) ? 'no' : ''}" data-b="${k}" ${tried.includes(k) ? 'disabled' : ''}>${s.ask ? c : math(c)}</button>`).join('')}`}
          <p role="status">${msg}</p></div></div>`;
    }
    view = { app, click(b) {
      const k = +b.dataset.b;
      if (choices[k] !== (s.ask ? STEPS[i].why : STEPS[i].eq)) {
        tried.push(k);
        msg = s.ask ? 'Not that one. What does this line still need?' : 'Something’s off in that one. Check it against the last line.';
        return draw();
      }
      if (!tried.length) firstTry++;
      msg = '';
      if (++i < STEPS.length) deal(); else done.add('f-' + n);
      draw();
    } };
    deal();
    draw();
  }

  // Stage 9: do it on paper, uncovering one line at a time to check.
  function paper(app, n, done) {
    let shown = 1;
    function draw() {
      const won = shown >= STEPS.length;
      app.innerHTML = `${bar(n, won)}<div class="quiz"><div class="paper">${STEPS.slice(0, shown).map((p, k) => `<div class="ln"><div>${math(p.eq)}<small>${k ? p.why : ''}</small></div></div>`).join('')}</div>
        <div class="choices"><h3>${won ? 'You built it!' : 'Your turn'}</h3><p>${won ? 'Could you explain each step to a partner?' : 'Write the next line on paper. Then uncover it to check yours.'}</p>
        ${won ? '' : '<button class="go" data-b="next">Uncover the next line</button>'}</div></div>`;
    }
    view = { app, click() { if (++shown >= STEPS.length) done.add('f-' + n); draw(); } };
    draw();
  }

  // ---------- Dragging cards, or tapping a card and then a place ----------
  let drag = null;
  const live = e => view && view.app.contains(e.target);
  document.addEventListener('click', e => {
    const b = live(e) && e.target.closest('[data-b]');
    if (b && !b.disabled) view.click(b);
  });
  document.addEventListener('pointerdown', e => {
    if (!live(e) || drag || !view.drop) return;
    const el = e.target.closest('[data-card]'), spot = e.target.closest('[data-spot]');
    if (view.picked() !== null && spot) return view.drop(view.picked(), +spot.dataset.spot);
    if (!el) return;
    e.preventDefault();
    drag = { el, card: +el.dataset.card, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
  });
  const spotAt = e => { const hit = document.elementFromPoint(e.clientX, e.clientY); return hit && hit.closest('[data-spot]'); };
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.classList.add('ghost');
      drag.ghost.style.width = drag.el.offsetWidth + 'px';
      document.body.appendChild(drag.ghost);
      drag.el.classList.add('lift');
    }
    drag.ghost.style.transform = `translate(${e.clientX - drag.ghost.offsetWidth / 2}px, ${e.clientY - drag.ghost.offsetHeight / 2}px)`;
    const s = spotAt(e);
    view.app.querySelectorAll('.spot').forEach(q => q.classList.toggle('over-me', q === s));
  });
  function end(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    d.el.classList.remove('lift');
    if (cancelled || !view || !view.drop) return;
    if (!d.ghost) return view.tap(d.card);
    const s = spotAt(e);
    if (s) view.drop(d.card, +s.dataset.spot); else view.back(d.card);
  }
  window.addEventListener('pointerup', e => end(e, false));
  window.addEventListener('pointercancel', e => end(e, true));

  return { setup, formula, card, show: v => { view = v; } };
})();
