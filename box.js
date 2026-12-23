// World 10: quadratics by completing the square with a box. Equations look like
// Ax^2 + Bx + C = right side, or (rx + q)^2 = right side, all whole numbers.
var Box = (function () {
  const minus = n => (n < 0 ? '−' + -n : String(n)), sum = a => a.reduce((p, q) => p + q, 0), root = n => Math.round(Math.sqrt(n));
  const isSquare = n => n >= 0 && root(n) ** 2 === n, uniq = a => a.filter((v, i) => a.indexOf(v) === i);
  const shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  let showWork = false, live = null;

  // ---------- Reading an equation ----------
  function parse(text) {
    const src = text.replace(/[\u2212\u2013\u2014]/g, '-').replace(/²/g, '^2').replace(/\s+/g, '').toLowerCase();
    const TRY = 'Try something like x^2 + 6x + 9 = 49 or (x + 2)^2 = 9.';
    const s = src.match(/^\((\d*)([a-z])([+-]\d+)\)\^2=(-?\d+)$/);
    const big = a => a.some(n => Math.abs(n) > 2000);
    if (s) {
      const r = +(s[1] || 1), q = +s[3], N = +s[4];
      if (!r || !q || big([r, q, N])) return { err: TRY };
      return { v: s[2], r, q, rs: [N], square: true };
    }
    const [left, right, extra] = src.split('=');
    if (!left || !right || extra !== undefined || !/^-?\d+$/.test(right)) return { err: 'Put the variable terms on the left and one number on the right. ' + TRY };
    const re = /([+-]?)(\d*)([a-z])(\^2)?|([+-]?)(\d+)/y, T = { A: 0, B: 0, C: 0 }, letters = [];
    re.lastIndex = 0;
    while (re.lastIndex < left.length) {
      const at = re.lastIndex, m = re.exec(left);
      if (!m || (at && !(m[1] || m[5]))) return { err: 'I couldn’t read “' + left.slice(at) + '”. ' + TRY };
      if (m[3]) { letters.push(m[3]); T[m[4] ? 'A' : 'B'] += (m[1] === '-' ? -1 : 1) * (m[2] === '' ? 1 : +m[2]); }
      else T.C += (m[5] === '-' ? -1 : 1) * +m[6];
    }
    if (uniq(letters).length !== 1) return { err: 'Use just one variable letter.' };
    if (!T.A) return { err: 'This world needs a squared term. ' + TRY };
    if (T.A < 0) return { err: 'Start with a positive squared term.' };
    if (big([T.A, T.B, T.C, +right])) return { err: 'Use numbers no bigger than 2000.' };
    return { v: letters[0], ...T, rs: [+right] };
  }

  // ---------- Playing ----------
  // o: {eq, title, back (button), head() (html above the board), next (html once solved), say, solved(), teach}
  function play(app, o) {
    const p = parse(o.eq), X = `<span class="v">${p.v}</span>`;
    // ----- written pieces -----
    const co = n => (n === 1 ? '' : n === -1 ? '−' : minus(n)), plus = (n, body) => (n < 0 ? ' − ' : ' + ') + body(Math.abs(n));
    const poly = (A, B, C) => co(A) + X + '<sup>2</sup>' + (B ? plus(B, n => (n === 1 ? '' : n) + X) : '') + (C ? plus(C, String) : '');
    const lin = (r, q) => co(r) + X + (q ? plus(q, String) : ''), rad = N => `√<span class="root">${N}</span>`;
    const over = (a, b) => `<span class="frac"><span class="ft">${a}</span><span class="fb">${b}</span></span>`;
    const quotient = (n, d) => { const f = Engine.frac(n, d); return f[1] === 1 ? minus(f[0]) : (f[0] < 0 ? '−' : '') + over(Math.abs(f[0]), f[1]); };
    const signedOp = n => (n < 0 ? '− ' : '+ ') + Math.abs(n);

    const fresh = p.square
      ? { ph: 'sq', r: p.r, q: p.q, rs: p.rs, root: {}, lines: [{ L: `(${lin(p.r, p.q)})<sup>2</sup>`, R: minus(p.rs[0]) }] }
      : { ph: 'eq', A: p.A, B: p.B, C: p.C, rs: p.rs, pend: null, root: {}, lines: [{ L: poly(p.A, p.B, p.C), R: minus(p.rs[0]) }] };
    let st = fresh, past = [], picked = null, msg = '', warn = false, cards = [], spots = [], told = false;

    // ----- tiles -----
    const num = n => `<span class="part ${n < 0 ? 'neg' : 'pos'} ${minus(n).length > 2 ? 'long' : ''}">${minus(n)}</span>`;
    const xt = `<span class="part xpart">${p.v}</span>`, x2 = `<span class="part xpart"><em>${p.v}<sup>2</sup></em></span>`;
    const withCo = (n, base) => (n === 1 ? '' : num(n)) + base;
    const card = (key, html, cls = '') => { cards.push(key); const i = cards.length - 1; return `<span class="qcard ${cls} ${picked === i ? 'picked' : ''}" data-card="${i}" role="button" aria-label="${key}">${html}</span>`; };
    const spot = (key, html, cls = '') => { spots.push(key); return `<span class="qspot ${cls}" data-spot="${spots.length - 1}" aria-label="${key}">${html}</span>`; };
    const need = key => `<span class="part fill" data-b="fill:${key}" role="button" aria-label="fill ${key}">?</span>`;
    const linTiles = (r, q) => `<span class="line">${withCo(r, xt)}</span>` + (q ? `<span class="plus">+</span>${num(q)}` : '');
    const rootTile = N => `<b class="sign">±√</b><span class="radical line">${num(N)}</span>`;
    const isWon = () => st.ph === 'none' || (st.ph === 'rows' && st.rows.every(finished));
    const finished = r => r.gone && (st.r === 1 || (r.L && r.R)) && r.vals.length < 2;

    // A term that can be multiplied, moved or combined.
    function term(key, n, base) {
      const w = st.pend, open = w && w.todo.includes(key), body = (w && !w.div && !open ? num(w.f) : '') + (base ? withCo(n, base) : num(n));
      const inside = w ? `<span class="qcard set">${open && !w.div ? need('mul:' + key) : ''}${body}</span>` : card('t:' + key, body);
      return `<span class="qterm">${spot('mul:' + key, inside)}${st.ph === 'eq' ? spot('div:' + key, w && w.div ? (open ? need('div:' + key) : num(w.f)) : '', 'beneath' + (w && w.div ? ' bar' : '')) : ''}</span>`;
    }
    const rights = () => (st.rs.length === 1 && !st.rs[0] ? '<span class="zero-text">0</span>' : st.rs.map((n, i) => term('r' + i, n)).join(''));
    const TERMS = () => [['x2', st.A, x2], ['x', st.B, xt], ['c', st.C, '']].filter(t => t[1]);

    function boxHTML() {
      const b = st.b, half = st.B / 2, full = b.cor && b.right;
      const lab = i => (b.lab[i] ? `<span class="line">${i ? num(st.q) : withCo(st.r, xt)}</span>` : spot('lab:' + i, b.x2 && b.x ? '?' : '', 'hole'));
      const cell = (i, on, html) => spot('cell:' + i, on ? `<span class="line">${html}</span>` : i === 3 && b.right ? need('cell:3') : '', 'cell');
      const loose = (b.x2 ? '' : card('t:x2', withCo(st.A, x2))) + (b.x ? '' : card('t:x', withCo(st.B, xt))) + (st.C && !b.cor ? card('t:c', num(st.C)) : '');
      return `<span class="qbox ${full ? 'full' : ''}" ${full ? 'data-b="square" role="button" aria-label="Write the box as a square"' : ''}><span></span>${lab(0)}${lab(1)}
        ${lab(0)}${cell(0, b.x2, withCo(st.A, x2))}${cell(1, b.x, withCo(half, xt))}
        ${lab(1)}${cell(2, b.x, withCo(half, xt))}${cell(3, b.cor, num(st.q * st.q))}</span>${loose ? `<span class="loose">${loose}</span>` : ''}`;
    }
    function rowHTML(r, i) {
      const under = (side, other) => (st.r > 1 && r.gone ? spot(`dv:${i}:${side}`, r[side] ? num(st.r) : r[other] ? need(`dv:${i}:${side}`) : '', 'beneath' + (r[side] || r[other] ? ' bar' : '')) : '');
      let L, R;
      if (finished(r)) {
        const f = r.root ? null : Engine.frac(r.vals[0], st.r);
        const frac = (a, b) => `<span class="qterm"><span class="line">${a}</span><span class="beneath bar">${num(b)}</span></span>`;
        L = `<span class="part xpart big">${p.v}</span>`;
        const top = (r.vals.length && r.vals[0] ? num(r.vals[0]) : '') + rootTile(st.N);
        R = r.root ? (st.r > 1 ? frac(top, st.r) : `<span class="line">${top}</span>`) : f[1] === 1 ? num(f[0]) : frac(num(f[0]), f[1]);
      } else {
        const x = `<span class="line">${withCo(st.r, xt)}</span>`;
        L = `<span class="qterm">${spot(`mu:${i}:L`, x)}${under('L', 'R')}</span>` + (r.gone ? '' : card('q:' + i, num(st.q)));
        const vals = r.vals.map((n, j) => spot(`v:${i}:${j}`, card(`v:${i}:${j}`, num(n)))).join('');
        R = `<span class="qterm">${spot(`mu:${i}:R`, `<span class="line gap">${vals}${r.root ? rootTile(st.N) : ''}</span>`)}${under('R', 'L')}</span>`;
      }
      return [L, R];
    }
    function sides() {
      if (st.ph === 'eq') {
        const L = TERMS().map(t => term(...t)).join('');
        return [st.root.L ? `<span class="line">${withCo(root(st.A), xt)}</span>` : (st.root.R ? need('L') : '') + L, st.root.R ? `<span class="line">${rootTile(st.rs[0])}</span>` : (st.root.L ? need('R') : '') + rights()];
      }
      if (st.ph === 'box') return [boxHTML(), rights() + (st.b.cor && !st.b.right ? need('R') : '')];
      const L = `<span class="group">${linTiles(st.r, st.q)}</span>`, N = sum(st.rs);
      return [st.root.L ? `<span class="line">${linTiles(st.r, st.q)}</span>` : (st.root.R ? need('L') : '') + `<span class="line">${L}<sup class="power">2</sup></span>`,
        st.root.R ? `<span class="line">${rootTile(N)}</span>` : (st.root.L ? need('R') : '') + rights()];
    }
    const NONE = '<button class="nope" data-b="none">No real answer</button>', ROOT = '<span class="part pos">√</span>';
    function tray() {
      const f = uniq([p.A > 1 ? p.A : 2, 2, 4]).map(n => card('f:' + n, num(n), 'loose-card')).join('');
      if (st.ph === 'eq') return f + (st.B ? card('box', '<span class="mini-box"><i></i><i></i><i></i><i></i></span>', 'loose-card') : card('root', ROOT, 'loose-card') + NONE);
      if (st.ph === 'box') {
        const b = st.b;
        if (!b.x2 || !b.x || (b.cor && b.right)) return '';
        if (!b.lab[0] || !b.lab[1]) return b.edges.map(([k, n]) => card(k + ':' + n, k === 'ex' ? withCo(n, xt) : num(n), 'loose-card')).join('');
        return b.corners.map(n => card('n:' + n, num(n), 'loose-card')).join('');
      }
      if (st.ph === 'sq') return card('root', ROOT, 'loose-card') + NONE;
      return st.rows.some(r => r.gone && !finished(r)) && st.r > 1 ? uniq([st.r, Math.abs(st.q) || 2]).sort((a, b) => a - b).map(n => card('f:' + n, num(n), 'loose-card')).join('') : '';
    }
    function say() {
      if (st.ph === 'none') return 'Right! Nothing real times itself makes a negative number.';
      if (isWon()) return st.rows.length > 1 ? 'Solved! Two answers, and both work. Here are your moves, written out.' : st.N ? 'Solved! The ± means there are two answers. Here are your moves, written out.' : 'Solved! Only 0 squares to 0, so there’s just one answer.';
      if (o.say && !told) return o.say;
      if (st.pend) return `${st.pend.div ? 'Divide' : 'Multiply'} every other term by ${st.pend.f} too. Fill each empty spot.`;
      if (st.rs.length > 1 && !(st.ph === 'box' && !(st.b.cor && st.b.right))) return 'Combine the numbers on the right side. Drag one onto the other.';
      if (st.root.L || st.root.R) return st.ph === 'rows' ? '' : 'Take the square root of the other side too.';
      if (st.ph === 'eq') return !st.B ? (st.C ? 'Get the squared term alone first.' : 'What times itself makes that number? Undo the square with a square root.') : 'Can you make a box? The first term needs to be a perfect square, and the middle term has to split in half evenly.';
      if (st.ph === 'box') {
        const b = st.b;
        if (!b.x2) return 'Put the squared term in the first corner of the box.';
        if (!b.x) return 'Split the middle term. Drop it in one of the corners beside the first.';
        if (!b.lab[0]) return 'What times itself makes the first corner? Put it on the edge.';
        if (!b.lab[1]) return 'What goes on the rest of the edge?';
        if (b.cor && b.right) return 'The square is complete! Tap the box to write it as something squared.';
        if (b.cor || b.right) return 'Keep it balanced: the other side needs the same tile.';
        return st.C ? `Does ${minus(st.C)} belong in the last corner? If it doesn’t, move it across.` : 'What completes the square?';
      }
      if (st.ph === 'sq') return 'Something squared equals the other side. How do you undo a square?';
      if (st.rows.some(r => !r.gone)) return st.rows.length > 1 ? 'Two numbers have that square, so there are two puzzles. Solve each one.' : `Now get ${X} alone.`;
      return st.rows.some(r => r.vals.length > 1) ? 'Combine the numbers on the right side.' : `What’s still multiplying ${X}? Drag it underneath to divide.`;
    }

    // ----- written work -----
    const line = l => (l.box ? `<div class="boxline"><table><tr><td></td><th>${lin(l.box.r, 0)}</th><th>${signedOp(l.box.q)}</th></tr><tr><th>${lin(l.box.r, 0)}</th><td>${poly(l.box.r ** 2, 0, 0)}</td><td>${lin(l.box.r * l.box.q, 0)}</td></tr><tr><th>${signedOp(l.box.q)}</th><td>${lin(l.box.r * l.box.q, 0)}</td><td>${l.box.q ** 2}</td></tr></table></div>`
      : l.end ? `<div class="answer"><span>${l.L}</span>${l.R === undefined ? '' : `<span>=</span><span>${l.R}</span>`}</div>`
      : ['L', 'R'].map(k => {
        const main = l.by ? `<span><span class="op">(${l.by})</span>${/[+−]/.test(l[k].slice(1)) ? `(${l[k]})` : l[k]}</span>` : `<span>${l[k]}</span>`;
        const frac = l[k].includes('class="frac"') ? 'tall' : '';
        return `<div class="${k === 'L' ? 'l' : 'r'} ${frac}"><span class="side">${main}${l.op ? `<span class="op">${l.op}</span>` : ''}${l.under ? `<span class="op under">${l.under}</span>` : ''}</span></div>`;
      }).join('<div class="eqs">=</div>') + (l.op ? '<hr>' : ''));
    const sheet = ls => `<div class="sheet">${ls.map(line).join('')}</div>`;
    const paper = () => `<aside class="paper quadwork"><h2>Your moves as written work</h2>${sheet(st.lines)}${st.ph === 'rows'
      ? `<div class="either">${st.rows.map(r => sheet(r.lines)).join('<b>or</b>')}</div>` : ''}</aside>`;

    // ----- moves -----
    const no = t => { msg = t; warn = true; };
    function commit(change) { past.push(st); st = { ...st, ...change }; msg = ''; warn = false; told = true; }
    // The last line gets a move written on it, and a new line follows.
    const then = (ls, move, next) => [...ls.slice(0, -1), { ...ls[ls.length - 1], ...move }, ...(next ? [next] : [])];
    const current = (A, B, C, rs) => ({ L: poly(A, B, C), R: minus(sum(rs)) });
    const put = (rs, n) => [...rs.filter(v => v), n];

    function multiply(f, key, div) {
      const w = st.pend;
      if (w && !w.div !== !div) return no(w.div ? 'You’re dividing. Drop it underneath each term.' : 'You’re multiplying. Drop it beside each term.');
      if (!w && div && [st.A, st.B, st.C, ...st.rs].some(n => n % f)) return no(`Not every term divides evenly by ${f}, so that would make fractions. Try multiplying.`);
      if (w && w.f !== f) return no(`Every term has to be ${div ? 'divided' : 'multiplied'} by the same thing: ${w.f}.`);
      if (w && !w.todo.includes(key)) return no('That one already has it. Fill the empty spots.');
      if (st.root.L || st.root.R) return no('Finish the square root first.');
      const all = [...TERMS().map(t => t[0]), ...st.rs.map((n, i) => (n ? 'r' + i : '')).filter(Boolean)];
      if (!w && !div && Math.max(st.A, Math.abs(st.B), Math.abs(st.C), ...st.rs.map(Math.abs)) * f > 9999) return no('Those numbers are getting huge. Try Undo, and think about what you need.');
      const todo = (w ? w.todo : all).filter(k => k !== key);
      if (todo.length) return commit({ pend: { f, todo, div } });
      const by = n => (div ? n / f : n * f), A = by(st.A), B = by(st.B), C = by(st.C), rs = st.rs.map(by);
      commit({ A, B, C, rs, pend: null, lines: then(st.lines, div ? { under: f } : { by: f }, current(A, B, C, rs)) });
    }
    function makeBox() {
      const r = root(st.A), half = st.B / 2;
      if (!isSquare(st.A)) return no(`${st.A} isn’t a perfect square, so it won’t fit a corner. What could you multiply every term by?`);
      if (half % 1) return no(`${Math.abs(st.B)} is odd, so the middle term won’t split evenly. Try multiplying every term by something that keeps the first term a perfect square.`);
      if (half % r) return no('The middle term won’t fit evenly along the edge. Try multiplying every term by 4.');
      const q = half / r;
      commit({ ph: 'box', r, q, b: { x2: 0, x: 0, lab: [0, 0], cor: 0, right: 0,
        edges: shuffle([['ex', r], ['ex', st.A !== r ? st.A : 2], ['en', q], ['en', -q], ...(half !== q || q ** 2 === st.B ? [] : [['en', st.B]])]), corners: shuffle(uniq([q * q, 2 * Math.abs(q), 4 * q * q])) } });
    }
    function moveC() {
      const rs = put(st.rs, -st.C);
      commit({ C: 0, rs, lines: then(st.lines, { op: signedOp(-st.C) }, current(st.A, st.B, 0, rs)) });
    }
    function takeRoot(side) {
      const N = sum(st.rs), eq = st.ph === 'eq';
      if (eq && st.C) return no('Get the squared term alone first. Drag the other number across.');
      if (st.rs.length > 1) return no('Combine the numbers on the right side first.');
      if (eq && !isSquare(st.A)) return no(`${st.A} isn’t a perfect square. What could you do to both sides?`);
      if (N < 0) return no('Can anything times itself be negative? Look at the tray.');
      if (st.root[side]) return no('That side is done. Take the square root of the other side.');
      const both = { ...st.root, [side]: 1 };
      if (!both.L || !both.R) return commit({ root: both });
      const r = eq ? root(st.A) : st.r, q = eq ? 0 : st.q, s = root(N);
      const row = (vals, R, rt) => ({ gone: !q, vals, root: rt, lines: [{ L: lin(r, q), R, end: !q && r === 1 }] });
      const rows = !N ? [row([0], '0')] : isSquare(N) ? [row([s], String(s)), row([-s], minus(-s))] : [row([], '±' + rad(N), true)];
      commit({ ph: 'rows', r, q, N, rows, root: {} });
    }
    function changeRow(i, change) { commit({ rows: st.rows.map((r, k) => (k === i ? { ...r, ...change } : r)) }); }
    function rowMove(c, s) {
      const [ck, ci, cj] = c.split(':'), [sk, si, sj] = s.split(':'), i = +si, r = st.rows[i];
      if (ck === 'f') {
        if (sk === 'v' || sk === 'mu') return no('Drop it underneath to divide.');
        if (sk !== 'dv') return no('Drop it underneath to divide, once the variable term is alone.');
        if (r.vals.length > 1) return no('Combine the numbers on the right side first.');
        if (+ci !== st.r) return no(`That isn’t what’s multiplying ${X}.`);
        if (r[sj]) return no('That side already has it.');
        const all = r.L || r.R, top = r.lines[r.lines.length - 1].R;
        return changeRow(i, { [sj]: 1, ...(all ? { lines: then(r.lines, { under: st.r }, { L: X, R: r.root ? over(top, st.r) : quotient(r.vals[0], st.r), end: true }) } : {}) });
      }
      if (ck === 'q') {
        if (!(sk === 'RR' || sk === 'v' || (sk === 'mu' && sj === 'R') || (sk === 'dv' && sj === 'R')) || i !== +ci) return i !== +ci ? no('Each puzzle is separate. Move it across its own equals sign.') : null;
        const vals = put(r.vals, -st.q), R = r.root ? minus(-st.q) + ' ± ' + rad(st.N) : minus(sum(vals));
        return changeRow(i, { gone: 1, vals, lines: then(r.lines, { op: signedOp(-st.q) }, { L: lin(st.r, 0), R, end: st.r === 1 }) });
      }
      if (ck === 'v') {
        if (+ci !== i) return no('Each puzzle is separate.');
        return sk === 'v' && sj !== cj ? changeRow(i, { vals: [sum(r.vals)] }) : null;
      }
    }
    function act(c, s) {
      const [ck, cv] = c.split(':'), [sk, si] = s.split(':'), right = s === 'R' || (si || '')[0] === 'r';
      if (st.ph === 'rows') return rowMove(c, s);
      if (ck === 't' && cv[0] === 'r') return si && si[0] === 'r' && si !== cv ? commit({ rs: [sum(st.rs)] }) : null;
      if (c === 'root') return takeRoot(right ? 'R' : 'L');
      if (ck === 't' && right) return st.pend ? no('First finish multiplying every term.') : st.root.L || st.root.R ? no('Finish the square root first.') : cv === 'c' ? moveC() : no(st.B ? 'Keep the variable terms on this side. They’re going in the box.' : 'Keep the squared term on this side.');
      if (st.ph === 'eq') {
        if (c === 'box') return st.pend ? no('First finish multiplying every term.') : right ? no('Build the box on the side with the variable.') : makeBox();
        if (ck === 'f') return sk === 'mul' || sk === 'div' ? multiply(+cv, si, sk === 'div') : no('Drop it right on a term to multiply.');
        return null;
      }
      if (st.ph !== 'box') return null;
      const b = st.b, set = change => commit({ b: { ...b, ...change } }), q2 = st.q ** 2;
      if (c === 't:x2') return s === 'cell:0' ? set({ x2: 1 }) : sk === 'cell' ? no('Squared terms go on the diagonal. Start with the first corner.') : null;
      if (c === 't:x') return s === 'cell:1' || s === 'cell:2' ? set({ x: 1 }) : sk === 'cell' ? no('The middle term is split between the two corners that aren’t squares.') : null;
      if (c === 't:c') {
        if (sk !== 'cell') return null;
        if (s !== 'cell:3') return no('A plain number goes in the last corner.');
        if (!b.lab[0] || !b.lab[1]) return no('Find the edges first. Then you’ll know what that corner has to be.');
        return st.C === q2 ? set({ cor: 1, right: 1 }) : no(`Look at the edges: ${minus(st.q)} times ${minus(st.q)} isn’t ${minus(st.C)}. Move it across, then add what you need.`);
      }
      if (ck === 'ex' || ck === 'en') {
        if (sk !== 'lab') return no('Put it on the edge of the box.');
        const okay = si === '0' ? ck === 'ex' && +cv === st.r : ck === 'en' && +cv === st.q;
        if (!okay) return no(si === '0' ? 'Multiply it by itself. Do you get the first corner?' : 'Multiply it by the other edge. Do you get the piece in that corner?');
        return set({ lab: b.lab.map((v, k) => (k === +si ? 1 : v)) });
      }
      if (ck === 'n') {
        const at = s === 'cell:3' ? 'cor' : right ? 'right' : '';
        if (!at) return no('Put it in the empty corner of the box.');
        if (+cv !== q2) return no('Look at the edges beside that corner. What do they multiply to?');
        if (st.C) return no(`The ${minus(st.C)} is still on this side. Move it across first.`);
        if (b[at]) return no('That side already has it.');
        const both = b.cor || b.right, rs = at === 'right' ? put(st.rs, q2) : st.rs;
        return commit({ rs, b: { ...b, [at]: 1 }, ...(both ? { C: q2, lines: then(st.lines, { op: signedOp(q2) }, current(st.A, st.B, q2, rs)) } : {}) });
      }
    }

    // ----- the teaching hand -----
    // The next move, and whether it's new in this lesson or something to show only if they're stuck.
    const NEW = { root: ['root'], group: ['root', 'shift'], box: ['box'], corner: ['corner'], times: [] };
    function nextMove() {
      const s = st, N = sum(s.rs), C = k => app.querySelector(`[data-card][aria-label="${k}"]`), P = k => app.querySelector(`[data-spot][aria-label="${k}"]`), fill = () => app.querySelector('.qbay .fill');
      const bay = i => { const r = app.querySelectorAll('.qbay')[i].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .8 }; };
      const go = (power, from, to, note) => ({ power, from: C(from), to, note });
      if (s.ph === 'rows') {
        const i = s.rows.findIndex(r => !finished(r)), r = s.rows[i];
        if (!r) return null;
        if (!r.gone) return { ...go('shift', 'q:' + i, bay(i * 2 + 1), 'Drag it through the wall'), becomes: num(-st.q) };
        if (r.vals.length > 1) return go('combine', `v:${i}:1`, P(`v:${i}:0`), 'Drag the numbers together');
        return go('divide', 'f:' + s.r, fill() || P(`dv:${i}:L`), 'Drag it underneath to divide');
      }
      if (s.pend) return go('fill', 'f:' + s.pend.f, fill(), 'Fill every empty spot');
      if (s.rs.length > 1 && !(s.ph === 'box' && !(s.b.cor && s.b.right))) return go('combine', 't:r1', P('mul:r0'), 'Drag the numbers together');
      if (s.ph === 'sq' || (s.ph === 'eq' && !s.B && !s.C && isSquare(s.A) && N >= 0)) return go('root', 'root', s.root.L ? fill() : app.querySelector('.qbay > *'), s.root.L ? 'Now the other side' : 'Drag √ on to undo the square');
      if (s.ph === 'eq') {
        if (!s.B) return null;
        const odd = !isSquare(s.A) ? s.A : (s.B / 2) % root(s.A) ? 4 : 0;
        return odd ? go('times', 'f:' + odd, P('mul:x2'), `Try multiplying every term by ${odd}`) : go('box', 'box', bay(0), 'Drag the box onto this side');
      }
      const b = s.b;
      if (!b.x2) return go('box', 't:x2', P('cell:0'), 'Drag the square to the first corner');
      if (!b.x) return go('box', 't:x', P('cell:1'), 'Drop it here to split it in half');
      if (!b.lab[0]) return go('box', 'ex:' + s.r, P('lab:0'), 'What times itself makes that corner?');
      if (!b.lab[1]) return go('box', 'en:' + s.q, P('lab:1'), 'What fits the rest of the edge?');
      if (b.cor && b.right) return { power: 'box', tap: app.querySelector('.qbox.full'), note: 'Tap to write it as a square' };
      if (s.C) return s.C === s.q ** 2 ? go('box', 't:c', P('cell:3'), 'It fits the last corner!') : { ...go('corner', 't:c', bay(1), 'It doesn’t fit the corner. Drag it across'), becomes: num(-s.C) };
      return go('corner', 'n:' + s.q ** 2, fill() || P('cell:3'), b.cor ? 'Now the same on this side' : 'This one completes the square');
    }
    const lesson = () => { const m = o.teach && !isWon() ? nextMove() : null; return m && { ...m, slow: !NEW[o.teach].includes(m.power) }; };

    // ----- screen -----
    function draw() {
      cards = []; spots = [];
      const won = isWon(), work = won || showWork;
      if (won) o.solved();
      const bay = (key, html) => { spots.push(key); return `<div class="bay qbay" data-spot="${spots.length - 1}">${html}</div>`; };
      const board = (l, r, kl, kr) => `<div class="board">${bay(kl, l)}<div class="equals">=</div>${bay(kr, r)}</div>`;
      const boards = st.ph === 'none' ? board(...st.shown, 'L', 'R') : st.ph === 'rows' ? st.rows.map((r, i) => board(...rowHTML(r, i), 'LL:' + i, 'RR:' + i)).join('<div class="orword">or</div>') : board(...sides(), 'L', 'R');
      const tr = won ? '' : tray();
      app.innerHTML = `${o.head ? o.head() : ''}<div class="bar">${o.back}<h2>${o.title}</h2>
          <button data-b="undo" ${past.length ? '' : 'disabled'}>Undo</button><button data-b="reset" ${past.length ? '' : 'disabled'}>Start over</button>
          ${won ? o.next || '' : `<button data-b="work" aria-pressed="${showWork}">${showWork ? 'Hide work' : 'Show work'}</button>`}</div>
        <div class="play"><div class="stage ${st.ph === 'rows' && st.rows.length > 1 ? 'two' : ''}">${boards}
          <div class="msg ${warn ? 'warn' : ''}" role="status"><span>${msg || say()}</span></div>
          ${won ? '' : `<div class="tray">${tr}</div>`}</div>${work ? paper() : ''}</div>`;
      const sheetEl = app.querySelector('.quadwork');
      if (sheetEl) sheetEl.scrollTop = sheetEl.scrollHeight;
      Coach.show(lesson);
    }
    live = { draw, state: () => st };
    Bonus.show({ app, picked: () => picked,
      drop(c, s) { const from = cards[c], to = spots[s]; picked = null; if (!isWon()) { msg = ''; warn = false; act(from, to); } draw(); },
      back() { picked = null; draw(); },
      tap(c) { picked = picked === c ? null : c; draw(); },
      click(b) {
        const [what, ...rest] = b.dataset.b.split(':'), key = rest.join(':');
        picked = null;
        if (what === 'undo') { st = past.pop(); msg = ''; warn = false; }
        if (what === 'reset') { st = fresh; past = []; msg = ''; warn = false; told = false; }
        if (what === 'work') showWork = !showWork;
        if (what === 'square') {
          if (st.rs.length > 1) no('Combine the numbers on the right side first.');
          else commit({ ph: 'sq', lines: [...st.lines, { box: { r: st.r, q: st.q } }, { L: `(${lin(st.r, st.q)})<sup>2</sup>`, R: minus(st.rs[0]) }] });
        }
        if (what === 'none') {
          if ((st.ph === 'eq' && st.C) || st.rs.length > 1) no('Get the square alone first. Then you can tell.');
          else if (st.rs[0] >= 0) no(`Something times itself can make ${st.rs[0]}. Try the square root.`);
          else { const shown = sides(); commit({ ph: 'none', shown, lines: [...st.lines, { L: 'No real answer', end: true }] }); }
        }
        if (what === 'fill') act(st.pend ? 'f:' + st.pend.f : key.startsWith('dv') ? 'f:' + st.r : st.ph === 'box' ? 'n:' + st.q ** 2 : 'root', key);
        draw();
      } });
    draw();
    if (o.power) Coach.announce(o.power);
  }
  return { parse, play, redraw: () => live.draw(), state: () => live.state() };
})();
