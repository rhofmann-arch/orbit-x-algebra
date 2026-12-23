// Math rules only: no drawing here, so every rule can be tested by itself.
//
// A term is {id, k, s, v, m, d}:
//   k = 'n' number (v is its value), 'p' picture (v is 1 or -1),
//       'x' the variable, 'g' parentheses (with items inside)
//   m = tiles multiplying it, d = tiles dividing it. 4x/3 is k:'x', m:[4], d:[3].
//   The variable can also be one of the tiles in d: 12/x is k:'n', v:12, d:[x].
//   one = true when a matching top and bottom have just become a glowing 1.
// All values are fractions [top, bottom]; negative means "antimatter".
var Engine = (function () {
  let nextId = 1;
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  function frac(n, d = 1) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d) || 1;
    return [n / g || 0, d / g];
  }
  const addF = (a, b) => frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  const mulF = (a, b) => frac(a[0] * b[0], a[1] * b[1]);
  const inv = a => frac(a[1], a[0]);
  const eqF = (a, b) => a[0] === b[0] && a[1] === b[1];
  const term = (k, v, s = '', more = {}) => ({ id: nextId++, k, s, v: Array.isArray(v) ? v : frac(v), m: [], d: [], ...more });
  const isZero = t => t.k === 'n' && t.v[0] === 0;
  const xs = list => list.filter(f => f.k === 'x').length;
  const hasVar = t => t.k === 'x' || [...t.m, ...t.d].some(hasVar) || (t.k === 'g' && t.items.some(hasVar));

  // ---------- Comparing and simplifying terms ----------
  const code = t => [t.k, t.s, t.v.join('/'), t.m.map(code).sort().join('*'), t.d.map(code).sort().join('*'),
    t.items ? t.items.map(code).sort().join('+') : ''].join('|');
  const same = (a, b) => code(a) === code(b);

  // Multiply out the numbers and cancel matching pictures.
  const sameItems = (a, b) => a.items.map(code).sort().join() === b.items.map(code).sort().join();
  function canon(t) {
    if (t.k === 'g') {                                   // (a + b) over (a + b)
      const i = t.d.findIndex(f => f.k === 'g' && sameItems(f, t));
      if (i >= 0) return canon({ ...t, k: 'n', s: '', v: [1, 1], items: undefined, d: t.d.filter((_, j) => j !== i) });
    }
    const low = t.d.filter(f => f.k === 'g');            // other parentheses stay underneath
    let q = [1, 1], split = true, net = 0, letter = t.k === 'x' ? t.s : '';      // net = variables on top minus on the bottom
    const up = [], down = [];
    const eat = (f, top) => {
      if (f.k === 'x') { net += top ? 1 : -1; letter = f.s; return; }
      if (f.k === 'p') { if (f.v[0] < 0) q = frac(-q[0], q[1]); (top ? up : down).push(f.s); return; }
      if (f.v[1] !== 1) split = false;
      q = mulF(q, top ? f.v : inv(f.v));
    };
    if (t.k === 'p' || t.k === 'x') eat(t, true);
    t.m.forEach(f => eat(f, true));
    t.d.forEach(f => { if (f.k !== 'g') eat(f, false); });
    for (let i = down.length - 1; i >= 0; i--) {
      const j = up.lastIndexOf(down[i]);
      if (j >= 0) { up.splice(j, 1); down.splice(i, 1); }
    }
    const pic = s => term('p', 1, s), under = Array.from({ length: Math.max(0, -net) }, () => term('x', 1, letter));
    let out = { ...t, one: false };
    if (t.k === 'n') q = mulF(q, t.v);
    if (t.k !== 'g' && net <= 0) {
      if (!up.length && under.length && q[0]) return { ...out, k: 'n', s: '', v: frac(q[0]), m: [], d: [...(q[1] > 1 ? [term('n', q[1])] : []), ...down.map(pic), ...under, ...low] };
      if (!up.length) return { ...out, k: 'n', s: '', v: q, m: [], d: q[0] ? [...down.map(pic), ...low] : [] };
      const n = Math.abs(q[0]);
      return { ...out, k: 'p', s: up[0], v: frac(Math.sign(q[0])), m: [...(n > 1 ? [term('n', n)] : []), ...up.slice(1).map(pic)],
        d: [...(q[1] > 1 ? [term('n', q[1])] : []), ...down.map(pic), ...under, ...low] };
    }
    if (t.k !== 'g') out = { ...out, k: 'x', s: letter, v: [1, 1] };
    const m = [...up.map(pic), ...Array.from({ length: Math.max(0, t.k === 'g' ? net : net - 1) }, () => term('x', 1, letter))],
      d = [...down.map(pic), ...(t.k === 'g' ? under : []), ...low];
    if (!split) { if (!eqF(q, [1, 1])) m.unshift(term('n', q)); return { ...out, m, d }; }
    if (q[0] === -1 && up.length) m[0] = term('p', -1, m[0].s);
    else if (q[0] !== 1) m.unshift(term('n', q[0]));
    if (q[1] !== 1) d.unshift(term('n', q[1]));
    return { ...out, m, d };
  }
  const reducible = t => !t.one && !same(t, canon(t));
  const neg = t => (t.k === 'n' || t.k === 'p') ? { ...t, v: frac(-t.v[0], t.v[1]) } : canon({ ...t, m: [term('n', -1), ...t.m] });
  const opposite = (a, b) => same(canon(a), canon(neg(b)));
  const negative = t => (t.k === 'n' || t.k === 'p') ? t.v[0] < 0 : t.m.length > 0 && t.m[0].v[0] < 0;
  const abs = t => (negative(t) ? neg(t) : t);
  const plain = t => [...t.m, ...t.d].every(f => f.k === 'n' || f.k === 'x');
  function coef(t) {
    let q = t.k === 'n' ? t.v : [1, 1];
    t.m.forEach(f => { q = mulF(q, f.v); });
    t.d.forEach(f => { q = mulF(q, inv(f.v)); });      // a variable's v is 1, so it doesn't change this
    return q;
  }

  // ---------- Moves ----------
  function start(L, R) {
    return { L, R, pend: null, ev: [{ t: 'start', L, R }] };
  }
  const log = (st, e) => ({ ...st, ev: [...st.ev, { ...e, L: st.L, R: st.R }] });

  function canCombine(a, b) {
    if (isZero(a) || isZero(b)) return true;
    if (a.k !== b.k || a.k === 'g') return false;
    if (a.k !== 'p' && plain(a) && plain(b) && xs(canon(a).d) === xs(canon(b).d)) return true;
    return opposite(a, b);
  }
  // Merge tile a into tile b. Both must be on the same side.
  function combine(st, side, idA, idB) {
    if (st.pend) return { err: 'pending' };
    const a = st[side].find(t => t.id === idA), b = st[side].find(t => t.id === idB);
    if (!a || !b || a === b) return { err: 'missing' };
    if (!canCombine(a, b)) return { err: 'unlike' };
    let out;
    if (isZero(a)) out = { ...b };
    else if (isZero(b)) out = { ...a };
    else if (opposite(a, b)) out = term('n', 0);
    else {
      const sum = addF(coef(a), coef(b));
      if (a.k === 'n') out = canon(term('n', sum, '', { d: canon(a).d.filter(f => f.k === 'x') }));
      else {
        const whole = [...a.m, ...b.m].every(f => f.v[1] === 1);
        out = canon(term('x', 1, a.s, whole ? { m: [term('n', sum[0])], d: [term('n', sum[1])] } : { m: [term('n', sum)] }));
      }
    }
    // The result is written where the first of the two was: 5x + 2 - 2x becomes 3x + 2.
    const first = st[side].find(t => t === a || t === b);
    const list = st[side].flatMap(t => (t === first ? [out] : t === a || t === b ? [] : [t]));
    const e = isZero(a) || isZero(b) ? { t: 'zero' } : { t: 'combine', pair: isZero(out) ? { side, ids: [a.id, b.id] } : null };
    return { st: log({ ...st, [side]: list }, e), merged: out };
  }
  function clearZero(st, side, id) {
    if (st.pend) return { err: 'pending' };
    if (st[side].length < 2) return { err: 'lastzero' };
    return { st: log({ ...st, [side]: st[side].filter(t => t.id !== id) }, { t: 'zero' }) };
  }
  // What a tap does: clear a 0 or a 1, simplify a stacked tile, or distribute.
  function tap(st, side, id) {
    const t = st[side].find(u => u.id === id);
    if (!t) return { err: 'missing' };
    if (isZero(t)) return clearZero(st, side, id);
    const swap = list => ({ ...st, [side]: st[side].flatMap(u => (u === t ? list : [u])) });
    if (st.pend) return { err: t.one || t.k === 'g' || reducible(t) ? 'pending' : 'nothing' };
    if (t.one) return { st: log(swap(t.k === 'g' ? t.items : [{ ...t, one: false }]), { t: 'one' }) };
    if (reducible(t)) {
      const c = canon(t), one = (c.k === t.k || c.k === 'x') && (t.k === 'x' || t.k === 'g') && !c.m.length && !c.d.length;
      return { st: log(swap([{ ...c, one }]), { t: 'simplify', one: one ? { side, id, items: c.items } : null }) };
    }
    if (t.k === 'g' && !t.m.length && !t.d.length) return { st: swap(t.items), items: t.items };      // just open the parentheses
    if (t.k === 'g') {
      const items = t.items.map(i => canon({ ...i, m: [...t.m, ...i.m], d: [...t.d, ...i.d] }));
      return { st: log(swap(items), { t: 'distribute' }), items };
    }
    return { err: 'nothing' };
  }
  // Add a tile to one side; the same tile must then go on the other side.
  // pend = {op, side} while the other side is waiting for it.
  function add(st, side, t) {
    const list = [...st[side], { ...t, id: nextId++ }], op = { type: 'add', t };
    if (!st.pend) return { st: { ...st, [side]: list, pend: { op, side: side === 'L' ? 'R' : 'L' } } };
    if (st.pend.op.type !== 'add' || !same(t, st.pend.op.t)) return { err: 'different' };
    if (side !== st.pend.side) return { err: 'otherside' };
    return { st: log({ ...st, [side]: list, pend: null }, { t: 'op', op }) };
  }
  // Multiply (type 'mul') or divide (type 'div') one term by f. The same tile must then
  // go on every other term, on both sides: pend = {op, todo: [ids still waiting]}.
  function scale(st, side, id, type, f) {
    const t = st[side].find(u => u.id === id);
    if (!t || isZero(t) || isZero(f)) return { err: 'missing' };
    if (st.pend) {
      if (st.pend.op.type !== type || !same(f, st.pend.op.t)) return { err: 'different' };
      if (!st.pend.todo.includes(id)) return { err: 'hasone' };
    }
    if (f.k === 'x') {
      if (type === 'div') return { err: 'byx' };
      if (!st.pend && [...st.L, ...st.R].some(u => u.k === 'g' || (u.k === 'x' && !xs(u.d)))) return { err: 'square' };
    }
    const key = type === 'mul' ? 'm' : 'd';
    let u = { ...t, one: false, [key]: [...t[key], f] };
    if (t.k === 'n') {
      // 11 over 4 is already the fraction 11/4, so there is nothing to tap.
      const looksDone = type === 'div' && !t.m.length && !t.d.length && f.k === 'n' && f.v[1] === 1 && f.v[0] > 1 && gcd(t.v[0], f.v[0]) === 1;
      if (t.v[1] !== 1 || looksDone) u = canon(u);
    }
    if (f.k === 'x' && !xs(t.d)) u = canon(u);           // x beside 3 is simply 3x
    const op = { type, t: f }, next = { ...st, [side]: st[side].map(x => (x === t ? u : x)) };
    const todo = (st.pend ? st.pend.todo : [...st.L, ...st.R].filter(x => !isZero(x)).map(x => x.id)).filter(x => x !== id);
    return { st: todo.length ? { ...next, pend: { op, todo } } : log({ ...next, pend: null }, { t: 'op', op }) };
  }

  // Shortcut: carry a term to the other side, where it becomes its opposite. The log still
  // records adding the opposite to both sides, so the written work shows why it's allowed.
  function move(st, from, id) {
    if (st.pend) return { err: 'pending' };
    const to = from === 'L' ? 'R' : 'L', t = st[from].find(u => u.id === id);
    if (!t || isZero(t)) return { err: 'missing' };
    const op = neg(canon(t)), here = { ...op, id: nextId++ }, there = { ...op, id: nextId++ };
    const gone = st[to].filter(u => !isZero(u)), rest = st[from].filter(u => u !== t), hole = term('n', 0);
    let r = log({ ...st, [from]: [...st[from], here], [to]: [...gone, there] }, { t: 'op', op: { type: 'add', t: op } });
    r = log({ ...r, [from]: st[from].map(u => (u === t ? hole : u)) }, { t: 'combine', pair: { side: from, ids: [id, here.id] } });
    return { st: rest.length ? log({ ...r, [from]: rest }, { t: 'zero' }) : r, moved: there };
  }

  // ---------- Factoring ----------
  // Put parentheses around the variable terms on a side (or around everything, if fewer than two have one).
  function wrap(st, side) {
    if (st.pend) return { err: 'pending' };
    const all = st[side].filter(t => !isZero(t)), v = all.filter(hasVar), items = v.length > 1 ? v : all;
    if (items.length < 2 || items.length > 4 || items.some(t => t.k === 'g' || t.one)) return { err: 'wrap' };
    const g = term('g', 1, '', { items });
    return { st: { ...st, [side]: st[side].flatMap(t => (t === items[0] ? [g] : items.includes(t) ? [] : [t])) }, group: g };
  }
  // The tiles multiplied together in a term, and what's left when one is taken out (null if it can't be).
  const pieces = t => [...t.m, t.k === 'x' ? term('x', 1, t.s) : { ...t, m: [], d: [] }].map(abs).filter(f => f.k !== 'n' || (f.v[1] === 1 && f.v[0] > 1));
  function without(t, f) {
    const c = canon({ ...t, d: [...t.d, f] });
    return c.d.length === canon(t).d.length && c.v[1] === 1 ? { ...c, id: t.id } : null;
  }
  const common = t => t.k === 'g' && t.items.some(i => pieces(i).some(f => t.items.every(j => without(j, f))));
  // Lift tile f out of one term in parentheses. Every other term has to give one too:
  // t.out = {f, left: [ids still waiting]}.
  function takeOut(st, side, id, itemId, f) {
    const t = st[side].find(u => u.id === id);
    if (!t || !t.items) return { err: 'missing' };
    if (st.pend && (st.pend.op.type !== 'factor' || st.pend.id !== id)) return { err: 'pending' };
    if (t.out) {
      if (!t.out.left.includes(itemId)) return { err: 'gave' };
      const g = t.out.f;
      if (!same(g, f) && !(g.k === 'n' && f.k === 'n' && f.v[0] % g.v[0] === 0)) return { err: 'match' };
      f = g;
    } else if (!t.items.every(i => without(i, f))) return { err: 'notall' };
    const items = t.items.map(i => (i.id === itemId ? without(i, f) : i)), left = (t.out ? t.out.left : t.items.map(i => i.id)).filter(i => i !== itemId);
    const u = left.length ? { ...t, items, out: { f, left } } : { ...t, items, m: [...t.m, f], out: undefined };
    const next = { ...st, [side]: st[side].map(x => (x === t ? u : x)), pend: left.length ? { op: { type: 'factor' }, id } : null };
    return { st: left.length ? next : log(next, { t: 'factor' }), hooked: !left.length };
  }

  // Cross products: the denominator on one side moves across to multiply the other side's top.
  // Both diagonals have to be done: pend = {op, side} while the second one is waiting.
  const under = t => (t.d.length ? t.d : t.k === 'n' && t.v[1] > 1 ? [term('n', t.v[1])] : []);
  function cross(st, from) {
    const to = from === 'L' ? 'R' : 'L', [a] = st[from], [b] = st[to];
    if (st.pend && (st.pend.op.type !== 'cross' || st.pend.side !== from)) return { err: 'pending' };
    if (st[from].length !== 1 || st[to].length !== 1 || a.k === 'g' || b.k === 'g') return { err: 'cross' };
    const down = under(a);
    if (!down.length) return { err: 'missing' };
    const top = { ...a, one: false, v: a.k === 'n' && !a.d.length ? frac(a.v[0]) : a.v, d: [] };
    let other = { ...b, one: false, m: [...b.m, ...down] };
    const v = down.find(f => f.k === 'x');
    if (v && b.k === 'n') {                              // x beside 15 is simply 15x
      const m = [...(eqF(b.v, [1, 1]) ? [] : [term('n', b.v[0])]), ...b.m, ...down.filter(f => f !== v)];
      other = { ...b, one: false, k: 'x', s: v.s, v: [1, 1], m, d: b.d.length ? b.d : under(b) };
    }
    const next = { ...st, [from]: [top], [to]: [other] }, op = { type: 'cross' };
    if (!st.pend && under(b).length) return { st: { ...next, pend: { op, side: to } } };
    return { st: log({ ...next, pend: null }, { t: 'cross' }) };
  }

  const isAlone = side => side.length === 1 && side[0].k === 'x' && !side[0].m.length && !side[0].d.length && !side[0].one;
  function simplified(side) {
    if (side.some(t => t.k === 'g' || t.one || reducible(t))) return false;
    return !side.some((a, i) => side.some((b, j) => j > i && canCombine(a, b)));
  }
  function status(st) {
    if (st.pend) return 'pending';
    const [a, b] = isAlone(st.L) ? [st.L, st.R] : [st.R, st.L];
    if (!isAlone(a) || b.some(hasVar)) return 'playing';
    return simplified(b) ? 'won' : 'almost';
  }

  // ---------- Written work ----------
  // Returns [{L, R, ops, open, close}]: each block is an equation plus the moves under it.
  // open/close hold the ids that get parentheses around a zero pair.
  const clean = side => {
    const s = side.filter(t => !isZero(t)).flatMap(t => (t.k === 'g' && !t.m.length && !t.d.length ? t.items : [t.one ? { ...t, one: false } : t]));
    return s.length ? s : [term('n', 0)];
  };
  // Opposites already sitting in an equation are written as a pair, then as zero:
  //   x + (3 - 3) = 8,  x + 0 = 8,  x = 8.
  // With extraLines, moves on both sides also get their "x + 0" or "1x" line.
  function work(st, extraLines) {
    const mk = e => ({ L: clean(e.L), R: clean(e.R), ops: [], open: [], close: [] });
    const blocks = [mk(st.ev[0])];
    const cur = () => blocks[blocks.length - 1];
    let last = st.ev[0], dirty = false, pairs = [], ones = [];
    function writeResult(atEnd) {
      if (!dirty) return;
      const b = cur();
      const inLine = b.ops.length ? [] : pairs.filter(p => p.ids.every(id => b[p.side].some(t => t.id === id)));
      if (inLine.length) {
        const grouped = { ...b, open: [], close: [] }, zeros = { ...b, open: [], close: [] };
        let moved = false;
        for (const { side, ids } of inLine) {
          const list = grouped[side], at = t => ids.includes(t.id);
          const i = list.findIndex(at), pair = list.filter(at);
          if (list[i + 1] !== pair[1]) moved = true;
          grouped[side] = [...list.slice(0, i), ...pair, ...list.slice(i).filter(t => !at(t))];
          grouped.open.push(pair[0].id);
          grouped.close.push(pair[1].id);
          zeros[side] = zeros[side].filter(t => t.id !== pair[1].id).map(t => (t.id === pair[0].id ? term('n', 0) : t));
        }
        if (moved) blocks.push(grouped); else blocks[blocks.length - 1] = grouped;
        blocks.push(zeros);
      }
      const next = mk(last);
      let stacked = false;
      if (!inLine.length && (extraLines || !b.ops.length)) {
        const line = mk(last);
        for (const { side, id, items } of ones) {
          // The variable (or parentheses) that just became 1x, unless it has changed since.
          const i = line[side].findIndex(t => t.id === id && t.k === 'x' && !t.m.length && !t.d.length);
          if (i >= 0) { line[side][i] = { ...line[side][i], one: true }; stacked = true; continue; }
          const j = items ? line[side].findIndex(t => t.id === items[0].id) : -1;
          if (j >= 0 && items.every((t, n) => line[side][j + n] && line[side][j + n].id === t.id)) {
            line[side].splice(j, items.length, term('g', 1, '', { items, one: true }));
            stacked = true;
          }
        }
        for (const { side, ids } of extraLines && b.ops.length ? pairs : []) {
          const i = b[side].findIndex(t => ids.includes(t.id));
          if (i < 0 || next[side].every(isZero)) continue;
          // The 0 goes where the cancelled term was: after whatever is left from before it.
          const before = b[side].slice(0, i).map(t => t.id);
          let at = 0;
          line[side].forEach((t, j) => { if (before.includes(t.id)) at = j + 1; });
          line[side].splice(at, 0, term('n', 0));
          stacked = true;
        }
        if (stacked) blocks.push(line);
      }
      const holeLeft = ['L', 'R'].some(s => last[s].some(t => t.one || (last[s].length > 1 && isZero(t))));
      const repeat = ['L', 'R'].every(s => next[s].length === cur()[s].length && next[s].every((t, i) => same(t, cur()[s][i]) && !cur()[s][i].one));
      if (!(inLine.length || stacked) || !(repeat || (atEnd && holeLeft))) blocks.push(next);
      dirty = false; pairs = []; ones = [];
    }
    for (const e of st.ev.slice(1)) {
      if (e.t === 'combine' || e.t === 'simplify') {
        dirty = true;
        if (e.pair) pairs.push(e.pair);
        if (e.one) ones.push(e.one);
      }
      if (e.t === 'distribute' || e.t === 'cross' || e.t === 'factor') { writeResult(false); blocks.push(mk(e)); }
      if (e.t === 'op') {
        writeResult(false);
        // Moves only share a line when they are all adding or subtracting.
        if (cur().ops.length && (e.op.type !== 'add' || cur().ops.some(o => o.type !== 'add'))) blocks.push(mk(last));
        cur().ops.push(e.op);
      }
      last = e;
    }
    writeResult(true);
    return blocks;
  }
  // Which term a move is written beneath (-1 = in its own column at the end).
  function columnFor(side, op) {
    let i = side.findIndex(t => opposite(t, op));
    if (i < 0) i = side.findIndex(t => t.k === op.k && t.s === op.s);
    return i;
  }

  // ---------- Reading a typed equation ----------
  function num(v, dec) {
    const [n, d] = v;
    return d === 1 ? String(n) : dec ? String(+(n / d).toFixed(6)) : n + '/' + d;
  }
  const absText = (t, dec) => num([Math.abs(t.v[0]), t.v[1]], dec);
  let known = {};                 // what letters like a and b stand for, when checking an equation
  function value(t, x) {
    const worth = f => (f.k === 'x' ? x : f.k === 'g' ? (f.m.length || f.d.length ? value(f, x) : f.items.reduce((s, i) => addF(s, value(i, x)), [0, 1])) : f.k === 'p' ? mulF(f.v, known[f.s] || [1, 1]) : f.v);
    let q = worth({ ...t, m: [], d: [] });
    t.m.forEach(f => { q = mulF(q, worth(f)); });
    t.d.forEach(f => { q = mulF(q, inv(worth(f))); });
    return q;
  }
  function readNumber(s) {
    if (s.includes('/')) { const [a, b] = s.split('/').map(Number); return b ? frac(a, b) : null; }
    const p = 10 ** (s.split('.')[1] || '').length;
    return frac(Math.round(+s * p), p);
  }
  const HELP = ' Try something like x + 3 = 8 or 3(x + 2) = 15.';
  function readSide(s, inside) {
    const terms = [], re = /([+-]?)(\d+\/\d+|\d*\.\d+|\d+)?\*?([a-z]|\([^()]*\))?(?:\/(\d*\.\d+|\d+|[a-z]|\(\d*[a-z]\)))?/iy;
    re.lastIndex = 0;
    while (re.lastIndex < s.length) {
      const at = re.lastIndex, r = re.exec(s);
      if (!r || !r[0] || (!r[2] && !r[3]) || (at > 0 && !r[1])) throw 'I couldn’t read “' + s.slice(at) + '”.' + HELP;
      const sign = r[1] === '-' ? -1 : 1, c = r[2] ? readNumber(r[2]) : [1, 1], low = r[4] ? r[4].replace(/[()]/g, '').match(/^([\d.]*)([a-z]?)$/i) : ['', '', ''],
        over = low[1] ? readNumber(low[1]) : [1, 1];
      if (!c || !over[0]) throw 'A fraction can’t have 0 on the bottom.';
      if ([c[0], c[1], over[0]].some(n => Math.abs(n) > 1e6)) throw 'That number is too big for a tile.';
      if (low[2]) {
        if (r[3]) throw 'That one has a variable on the top and the bottom of the same fraction. Use it in just one place.';
        if (!c[0]) throw 'A 0 on top makes that fraction disappear. Try another number.';
        terms.push(term('n', [sign * c[0], c[1]], '', { d: [...(eqF(over, [1, 1]) ? [] : [term('n', over)]), term('x', 1, low[2].toLowerCase())] }));
        continue;
      }
      if (!r[3]) { terms.push(term('n', mulF([sign * c[0], c[1]], inv(over)))); continue; }
      if (!c[0]) throw 'A 0 in front of the variable makes that part disappear. Try another number.';
      let m = [], d = [];
      if (r[2] && r[2].includes('/')) { const [a, b] = r[2].split('/').map(Number); m = [term('n', sign * a)]; d = [term('n', b)]; }
      else m = [term('n', [sign * c[0], c[1]])];
      if (eqF(m[0].v, [1, 1])) m = [];
      if (r[4] && !eqF(over, [1, 1])) d.push(term('n', over));
      if (r[3][0] !== '(') { terms.push(term('x', 1, r[3].toLowerCase(), { m, d })); continue; }
      if (inside) throw 'Parentheses inside parentheses won’t fit.';
      const items = readSide(r[3].slice(1, -1), true);
      if (!items.length) throw 'There’s nothing inside those parentheses.';
      if (items.length > 3) throw 'Use 3 or fewer terms inside parentheses.';
      if (!m.length && !d.length) terms.push(...items);
      else terms.push(term('g', 1, '', { m, d, items }));
    }
    return terms;
  }
  // Equations with letters standing for numbers, like ax + bx = c. Always solved for x.
  function readLetters(src) {
    let i = 0;
    const bad = () => { throw 'I couldn’t read “' + src.slice(i) + '”.'; };
    function side(inside) {
      const terms = [];
      while (i < src.length && src[i] !== '=' && src[i] !== ')') {
        let sign = 1;
        if (src[i] === '+' || src[i] === '-') { if (src[i] === '-') sign = -1; i++; } else if (terms.length) bad();
        terms.push(product(sign, inside));
      }
      if (!terms.length) bad();
      return terms;
    }
    function atoms(inside) {
      const n = src.slice(i).match(/^\d+/);
      if (n) { i += n[0].length; if (+n[0] > 1e6 || !+n[0]) throw 'Use numbers from 1 to 1,000,000 in this one.'; return [term('n', +n[0])]; }
      if (/[a-z]/.test(src[i] || '')) { const c = src[i++]; return [c === 'x' ? term('x', 1, 'x') : term('p', 1, c)]; }
      if (src[i] !== '(' || inside) bad();
      i++;
      const items = side(true);
      if (src[i++] !== ')') bad();
      if (items.length === 1) { const t = items[0]; if (t.d.length || negative(t)) bad(); return [...t.m, { ...t, m: [] }]; }
      if (items.length > 4) throw 'Use 4 or fewer terms inside parentheses.';
      return [term('g', 1, '', { items })];
    }
    function product(sign, inside) {
      const up = [], down = [];
      while (i < src.length && !'+-=)'.includes(src[i])) {
        if (src[i] === '*') i++;
        if (src[i] === '/') { i++; down.push(...atoms(inside)); } else up.push(...atoms(inside));
      }
      const of = k => up.filter(f => f.k === k), groups = of('g'), x = of('x'), p = of('p');
      if (!up.length) bad();
      if (groups.length > 1) throw 'Use one set of parentheses in each term.';
      let c = sign * of('n').reduce((a, f) => a * f.v[0], 1), base;
      if (groups.length) base = groups[0]; else if (x.length) base = x.pop(); else if (p.length) base = p.shift();
      else { const n = term('n', c, '', { d: down }); return down.every(f => f.k === 'n') ? canon(n) : n; }
      if (c < 0 && base.k === 'p') { base = neg(base); c = -c; }
      if (c === -1 && p.length) { p[0] = neg(p[0]); c = 1; }
      return { ...base, m: [...(c === 1 ? [] : [term('n', c)]), ...p, ...x], d: down };
    }
    const L = side();
    if (src[i++] !== '=') bad();
    const R = side();
    if (i < src.length) bad();
    return { L, R };
  }
  function parseLetters(text) {
    const src = text.replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00d7\u00b7]/g, '*').replace(/\u00f7/g, '/').replace(/\s+/g, '').toLowerCase();
    let p;
    try { p = readLetters(src); } catch (e) { if (typeof e !== 'string') throw e; return { err: e }; }
    if (![...p.L, ...p.R].some(hasVar)) return { err: 'Use x for the variable to solve for.' };
    // Try it with numbers in place of the letters: it should be a straight-line equation in x.
    const was = known, primes = [7, 13, 19, 29, 37, 43, 53, 61, 71];
    known = {};
    [...new Set(src.replace(/[^a-wyz]/g, ''))].forEach((c, n) => { known[c] = [primes[n % 9] + n, 1]; });
    const gap = x => { const sum = l => l.reduce((q, t) => addF(q, value(t, [x, 1])), [0, 1]), r = sum(p.R); return addF(sum(p.L), [-r[0], r[1]]); };
    const [a, b, c] = [2, 3, 4].map(gap), less = (u, v) => addF(u, [-v[0], v[1]]);
    known = was;
    if (!eqF(less(b, a), less(c, b)) || !less(b, a)[0]) return { err: 'That one can’t be solved for x with these moves.' };
    if (p.L.length > 6 || p.R.length > 6) return { err: 'That’s too many terms to fit. Use 6 or fewer on each side.' };
    if (status(start(p.L, p.R)) === 'won') return { err: 'That one is already solved!' };
    return { ...p, dec: false, need: [...p.L, ...p.R].some(t => t.d.some(f => f.k === 'g')) ? 9 : 8, letters: true };
  }
  // Plain equations first; if that fails, see whether it reads as one with letters.
  function read(text) {
    const p = parse(text);
    if (!p.err) return p;
    const q = parseLetters(text);
    return q.err ? (new Set(text.toLowerCase().replace(/[^a-z]/g, '')).size > 1 ? q : p) : q;
  }
  // Returns {L, R, dec, need} or {err}. need = the first world whose moves can solve it.
  function parse(text) {
    const src = text.replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00d7\u00b7]/g, '*').replace(/\u00f7/g, '/').replace(/\s+/g, '')
      .replace(/\((\d+\/\d+)\)(?=[a-z(])/gi, '$1');
    const sides = src.split('=');
    if (sides.length !== 2 || !sides[0] || !sides[1]) return { err: 'Type an equation with one equals sign, like x + 3 = 8.' };
    let L, R;
    try { L = readSide(sides[0]); R = readSide(sides[1]); }
    catch (e) { if (typeof e !== 'string') throw e; return { err: e }; }
    if (L.length > 6 || R.length > 6) return { err: 'That’s too many terms to fit. Use 6 or fewer on each side.' };
    const flat = [...L, ...R].flatMap(t => (t.k === 'g' ? t.items : [t])), vars = flat.filter(t => t.k === 'x'),
      low = flat.filter(t => xs(t.d)), letters = new Set([...vars, ...low.flatMap(t => t.d.filter(f => f.k === 'x'))].map(t => t.s));
    if (!letters.size) return { err: 'The equation needs a variable, like x.' };
    if (letters.size > 1) return { err: 'Use just one variable letter.' };
    const gap = x => {
      const total = side => side.reduce((s, t) => addF(s, value(t, x)), [0, 1]), r = total(R);
      return addF(total(L), [-r[0], r[1]]);
    };
    if (low.length) {
      if (vars.length) return { err: 'With a variable on the bottom of a fraction, keep it off the top everywhere else.' };
      // Multiplying through by x makes it an ordinary equation: a + bx = 0.
      const at = n => mulF([n, 1], gap([n, 1])), b1 = addF(at(2), mulF([-1, 1], at(1))), b0 = addF(at(1), mulF([-1, 1], b1));
      if (!b1[0] || !b0[0]) return { err: b1[0] || b0[0] ? 'No number makes that one true, so it can’t be solved.' : 'Every number makes that one true, so there’s nothing to solve.' };
      return { L, R, dec: src.includes('.') && !src.includes('/'), need: 7, answer: frac(-b0[0] * b1[1], b0[1] * b1[0]) };
    }
    const b = gap([0, 1]), a = addF(gap([1, 1]), [-b[0], b[1]]);
    if (!a[0]) return { err: b[0] ? 'No number makes that one true, so it can’t be solved.' : 'Every number makes that one true, so there’s nothing to solve.' };
    if (status(start(L, R)) === 'won') return { err: 'That one is already solved!' };
    const groups = [...L, ...R].some(t => t.k === 'g'), xSide = L.some(hasVar) ? L : R;
    const bare = vars.length === 1 && !vars[0].m.length && !vars[0].d.length;
    const need = L.some(hasVar) && R.some(hasVar) ? 5 : groups ? 4 : bare ? 1 : xSide.some(t => t.k === 'n' && !isZero(t)) ? 3 : 2;
    return { L, R, dec: src.includes('.') && !src.includes('/'), need, answer: frac(-b[0] * a[1], b[1] * a[0]) };
  }

  return { frac, term, neg, abs, negative, isZero, hasVar, same, code, canon, reducible, opposite, canCombine, start, combine, clearZero, tap, add, scale, cross, under, xs, move, wrap, pieces, common, takeOut, read, parseLetters, know: k => { known = k; },
    status, work, columnFor, num, absText, value, parse };
})();
