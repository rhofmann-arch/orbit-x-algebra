// Screens, drawing and dragging. The math rules live in engine.js.
(function () {
  const E = Engine, app = document.getElementById('app');

  const ART = {
    star: '<path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="currentColor"/>',
    moon: '<path d="M26 4a17 17 0 1 0 10 25A15 15 0 0 1 26 4z" fill="currentColor"/>',
    comet: '<circle cx="13" cy="27" r="9" fill="currentColor"/><path d="M18 17L35 4M24 22L37 13M13 14L24 4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    planet: '<circle cx="20" cy="20" r="10" fill="currentColor"/><ellipse cx="20" cy="20" rx="18" ry="5" transform="rotate(-24 20 20)" fill="none" stroke="currentColor" stroke-width="3"/>',
    rocket: '<path fill-rule="evenodd" d="M20 2c7 5 9 13 8 20l5 6v7l-8-4H15l-8 4v-7l5-6C11 15 13 7 20 2zM20 12a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM16 33h8l-4 6z" fill="currentColor"/>',
    alien: '<path fill-rule="evenodd" d="M20 3c10 0 16 7 15 16-1 10-9 18-15 18S6 29 5 19C4 10 10 3 20 3zM9 18c0 5 4 8 9 8 0-5-4-8-9-8zM31 18c-5 0-9 3-9 8 5 0 9-3 9-8z" fill="currentColor"/>',
    saucer: '<path d="M11 17a9 10 0 0 1 18 0z" fill="currentColor"/><ellipse cx="20" cy="22" rx="18" ry="6" fill="currentColor"/><path d="M12 30l-3 6M20 31v6M28 30l3 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    satellite: '<path d="M15 13h10v14H15zM1 15h11v10H1zM28 15h11v10H28z" fill="currentColor"/><path d="M12 20h16M20 13V5M16 5h8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  };
  const svg = s => !ART[s] ? `<em>${s}</em>` : '<svg viewBox="0 0 40 40" aria-hidden="true">' + ART[s] + '</svg>';

  // ---------- Worlds and levels ----------
  // World 1 levels list their tiles: 'x' = the variable, 'star' / '-star' = pictures.
  // The others are typed equations. pics: play them with pictures instead of numbers.
  // tray: a fixed tray (otherwise the tray offers whatever fits the puzzle).
  // flip: false means tray tiles can't be flipped yet. say: the hint shown at the start.
  // teach: the new power this level's hand shows (see LESSONS).
  // extraLines: how many levels write out the "x + 0" and "1x" lines.
  const WORLDS = [
    { name: 'Making zeros', about: 'Solve by adding and subtracting', extraLines: 8, moves: { add: 1 }, sample: 'x + 3 = 8', levels: [
      { teach: 'zero', L: ['x', 'star', '-star'], R: ['moon'], tray: [], say: 'Get {x} alone! Drag the star onto its antimatter twin to make a black hole. That’s a zero, so tap it away.' },
      { L: ['moon', 'x', '-moon'], R: ['comet', '-star', 'star'], tray: [], say: 'Opposites make zero. Clean up both sides.' },
      { teach: 'add', L: ['x', 'star'], R: ['moon'], tray: ['-star'], flip: false, say: 'Drag a tile up from the tray. Whatever you do to one side, do to the other.' },
      { L: ['comet'], R: ['x', '-moon'], tray: ['moon'], flip: false, say: 'Which tile makes a zero with the one sharing {x}’s side?' },
      { teach: 'flip', L: ['x', 'comet'], R: ['star'], tray: ['comet', 'star'], say: 'New power: tap a tray tile to flip it to its opposite.' },
      { L: ['star'], R: ['x', '-comet', 'moon'], tray: ['comet', 'moon'], say: 'Two tiles to clear this time.' },
      { teach: 'numbers', L: ['x', 2], R: [6], tray: [2, 6], say: 'Numbers work the same way. When {x} is alone, combine the numbers on the other side.' },
      { L: ['x', 3], R: [8], tray: [3, 8] },
      { L: ['x', -4], R: [6], tray: [4, 6] },
      { L: [12], R: ['x', 5], tray: [5, 12] },
      { L: [-6, 'd'], R: [9], tray: [6, 9], say: 'The variable can be any letter.' },
      { L: [14], R: ['n', -3, 5], tray: [2, 3, 5], say: 'Last one! There’s more than one good way to start.' }] },
    { name: 'Making ones', about: 'Solve by multiplying and dividing', extraLines: 8, flip: false, moves: { mul: 1 }, sample: '4x = 12', levels: [
      { teach: 'one', eq: '2x/2 = 3', pics: 1, tray: [], say: 'The same tile on top and bottom makes a one. Drag the bottom star up onto the top one, then tap the glowing 1 away.' },
      { teach: 'divide', eq: '2x = 3', pics: 1, tray: [2], say: 'The star is multiplying {x}. To divide it away, drag a star underneath. Then every other tile needs one too.' },
      { teach: 'multiply', eq: 'x/2 = 3', pics: 1, tray: [2], say: 'Now the star is dividing {x}. To multiply, drag a star up beside {x}.' },
      { eq: '3 = 2x', pics: 1, say: 'Beside a tile multiplies. Underneath divides. Which do you need?' },
      { eq: 'x/4 = 2', pics: 1 },
      { eq: '3x/2 = 5', pics: 1, say: 'Two tiles to undo this time.' },
      { teach: 'simplify', eq: '4x = 12', say: 'Numbers work the same way. Tap a stacked number to simplify it.' },
      { eq: 'x/3 = 5' },
      { eq: '5x = 35' },
      { eq: '18 = 6n' },
      { eq: '7 = y/4' },
      { eq: '2x/3 = 8', say: 'Last one! Either tile can go first.' }] },
    { name: 'Two steps', about: 'Make zeros and ones together', extraLines: 4, moves: { add: 1, move: 1, mul: 1 }, sample: '2x + 3 = 11', levels: [
      { teach: 'across', eq: '2x + 3 = 4', pics: 1, say: 'New power: drag a tile right through the wall to the other side. It turns into its opposite. Why does that work?' },
      { eq: '5 = 2x - 3', pics: 1, say: 'Drag a tile through the wall, or use the tray: open space adds, beside multiplies, underneath divides.' },
      { eq: 'x/2 + 3 = 5', pics: 1 },
      { eq: '2x + 3 = 11', say: 'When you divide, every tile on both sides gets divided. What if you make a zero first?' },
      { eq: '3x - 4 = 11' },
      { eq: '17 = 5x + 2' },
      { eq: 'x/2 + 1 = 6' },
      { eq: 'x/4 - 3 = 2' },
      { eq: '10 = 4 + 3n' },
      { eq: '6x - 7 = 23' },
      { eq: '2x/3 + 1 = 7' },
      { teach: 'like', eq: '3x + 5 + 2x = 25', say: 'Two {x} tiles on the same side can combine. Drag one onto the other.' }] },
    { name: 'Parentheses', about: 'Use the distributive property', extraLines: 2, moves: { add: 1, move: 1, mul: 1 }, sample: '3(x + 2) = 15', levels: [
      { teach: 'distribute', eq: '2(x + 3) = 4', pics: 1, say: 'The star multiplies everything in the parentheses. Divide it away, or tap the parentheses to distribute it.' },
      { eq: '4 = 2(x - 3)', pics: 1, say: 'Solve it one way, then start over and try the other way.' },
      { eq: '3(x + 2) = 15', say: 'Tap the parentheses to distribute, or divide first. Both work!' },
      { eq: '2(x + 5) = 16' },
      { eq: '24 = 6(x - 1)' },
      { eq: '4(x - 3) = 20' },
      { eq: '5(n + 1) = 40' },
      { eq: '(x + 4)/3 = 5', say: 'This time the parentheses are being divided.' },
      { eq: '2(3x + 1) = 26' },
      { eq: '3(x + 2) + 4 = 19' },
      { eq: '4(2x - 3) - 5 = 15' },
      { eq: '2(x + 3) + 3(x - 1) = 28', say: 'Last one! Distribute both, then combine.' }] },
    { name: 'Both sides', about: 'Variables on each side', extraLines: 2, moves: { add: 1, move: 1, mul: 1, addX: 1 }, sample: '5x + 2 = 2x + 14', levels: [
      { teach: 'bothX', eq: '2x = x + 3', pics: 1, say: 'There’s an {x} on both sides! Use an {x} tile to make a zero on one side.' },
      { eq: '4x + 2 = 3x + 5', pics: 1 },
      { eq: '2x = x + 7' },
      { eq: '5x = 3x + 8' },
      { eq: '4x + 1 = 2x + 9' },
      { eq: '3x + 10 = 5x' },
      { eq: '5x + 2 = 2x + 14' },
      { eq: '7x - 3 = 4x + 12' },
      { eq: '2x + 15 = 6x - 5', say: 'Which {x} tile would you rather clear?' },
      { eq: '20 - 2x = 3x' },
      { eq: '3(x + 2) = x + 14' },
      { eq: '4(x - 1) = 2(x + 5)', say: 'Last one! Everything you know, all in one puzzle.' }] },
    { name: 'Like terms', about: 'Combine the variables, then solve', extraLines: 0, moves: { add: 1, move: 1, mul: 1, addX: 1 }, sample: '3x + 4 + 2x = 19', levels: [
      { teach: 'like', eq: '2x + 3x = 4', pics: 1, say: 'Both tiles have an {x}, so they’re like terms. Drag one onto the other and watch the numbers in front add.' },
      { eq: '2x + 3x = 15' },
      { eq: '5x - 2x = 12', say: 'One of these is negative. What will the numbers in front add up to?' },
      { eq: 'x + 4x = 20', say: 'There’s no number in front of the first {x}. How many {x}’s is that?' },
      { eq: '28 = 9n - 2n' },
      { eq: '3x + 4 + 2x = 19', say: 'Only like terms combine: {x}’s with {x}’s, numbers with numbers.' },
      { eq: '8x - 3 - 5x = 9' },
      { eq: '2x + 5x - 3x = 24' },
      { eq: '4n + 6 + 3n - 2 = 32' },
      { eq: '6x + 2x = 3x + 25', say: 'Combine what you can first. Then look at both sides.' },
      { eq: '7x - 4 - 2x = 3x + 8' },
      { eq: '5x + 3 + 2x = 4x + 12 + 2x', say: 'Last one! Tidy each side before you move anything across.' }] },
    { name: 'Variable underneath', about: 'Solve when the variable is in the denominator', extraLines: 0, moves: { add: 1, move: 1, mul: 1, addX: 1, overX: 1 }, sample: '12/x + 2 = 5', levels: [
      { teach: 'freeX', eq: '2/x = 3', pics: 1, say: '{x} is stuck underneath! Multiply every tile by {x} to get it out. Drag {x} from the tray up beside a tile.' },
      { eq: '12/x = 3' },
      { eq: '6 = 30/x' },
      { eq: '20/n = 4' },
      { eq: '24/(2x) = 3', say: 'There’s a number under there too. What could you do first?' },
      { eq: '12/x + 2 = 5', say: 'Make a zero first, or multiply everything by {x}? Try it both ways.' },
      { eq: '15/x - 1 = 4' },
      { eq: '7 = 24/x + 3' },
      { eq: '5/x + 3/x = 2', say: 'These are like terms too: they’re both over {x}.' },
      { eq: '10/x = 4 - 2/x', say: '{x} is underneath on both sides. One move can free them both.' },
      { eq: '9/n - 1 = 3/n' },
      { eq: '20/x - 3 = 8/x + 1', say: 'Last one! Everything gets multiplied, even the numbers with nothing underneath.' }] },
    { name: 'Factoring', about: 'Factor out the variable, the opposite of distributing', extraLines: 0, moves: { add: 1, move: 1, mul: 1, addX: 1, factor: 1 }, sample: 'ax + bx = c', levels: [
      { teach: 'factor', eq: '(ax + bx) = c', say: 'Both tiles in the parentheses have an {x}. Drag one {x} up to the empty spot, then drag the other {x} on top of it.' },
      { eq: '(ax + 3x) = b', say: 'Factor out the {x}. Then divide by everything in the parentheses.' },
      { teach: 'wrap', eq: 'ax + bx = c', say: 'No parentheses this time. Drag the ( ) tile from the tray onto the side you want to factor.' },
      { eq: 'c = nx + 5x' },
      { eq: 'ax - bx = c', say: 'One term is negative. What will be left in the parentheses?' },
      { eq: 'ax + x = b', say: 'When you take {x} out of plain {x}, what’s left?' },
      { eq: 'ax + bx + c = d', say: 'Which tile doesn’t have an {x}? Move it first.' },
      { eq: 'ax = c - bx', say: 'Get every {x} onto the same side, then factor.' },
      { eq: 'ax = bx + c' },
      { eq: '2ax + bx = c' },
      { eq: 'ax + c = bx + d' },
      { eq: 'a(x + b) = cx', say: 'Last one! You’ll need to distribute before you can factor.' }] },
    { name: 'Canceling parentheses', about: 'Factor algebraic fractions so the parentheses cancel', extraLines: 0, moves: { add: 1, move: 1, mul: 1, addX: 1, factor: 1 }, sample: '(ax + bx)/(a + b) = c', levels: [
      { teach: 'cancel', eq: 'x(a + b)/(a + b) = c', say: 'The same parentheses on top and bottom make a one. Tap the tile to cancel them.' },
      { eq: 'c = x(a - b)/(a - b)' },
      { eq: '5(x + 2)/(x + 2) + x = 12', say: 'What’s left after the parentheses cancel?' },
      { eq: 'x(x + 3)/(x + 3) = 7' },
      { eq: '(ax + bx)/(a + b) = c', say: 'These don’t match yet. Factor the top first.' },
      { teach: 'factor', eq: '(3x + 6)/(x + 2) + x = 8', say: 'You can factor out a number too. 6 has a 3 hiding in it: drag the 3 up, then drag the 6 onto it.' },
      { eq: 'ax + bx = 4a + 4b', say: 'Factor both sides. What do you notice?' },
      { eq: 'ax - bx = 3a - 3b' },
      { eq: '(4x + 8)/(x + 2) + 2x = 10' },
      { eq: '(ax + bx)/(a + b) + 2 = 9' },
      { eq: 'ax + 2x = 5a + 10' },
      { eq: '(ax + bx)/(a + b) = (3c + 3d)/(c + d)', say: 'Last one! Factor both tops.' }] },
    // Played by box.js.
    { name: 'Completing the square', about: 'Use a box to solve quadratic equations', quad: 1, extraLines: 0, moves: {}, sample: 'x^2 + 6x + 9 = 49', levels: [
      { teach: 'root', eq: 'x^2 = 9', say: 'What times itself makes 9? Drag the √ onto both sides to undo the square.' },
      { eq: 'x^2 = 17', say: '17 isn’t a perfect square, but it still has two square roots.' },
      { eq: 'x^2 + 5 = 30' },
      { teach: 'group', eq: '(x + 2)^2 = 9', say: 'This time a whole group is being squared. The same move undoes it.' },
      { eq: '(x - 3)^2 = 16' },
      { eq: '(x + 1)^2 = 5' },
      { teach: 'box', eq: 'x^2 + 6x + 9 = 49', say: 'It doesn’t look like a square yet. Drag the box onto the left side.' },
      { eq: 'x^2 + 12x + 36 = 100' },
      { eq: 'x^2 - 10x + 25 = 4' },
      { teach: 'corner', eq: 'x^2 + 4x + 7 = 84', say: 'Make a box. Will every piece fit this time?' },
      { eq: 'x^2 - 20x + 105 = 5' },
      { eq: 'x^2 + 6x + 13 = 4', say: 'Watch the right side in this one.' },
      { teach: 'times', eq: 'x^2 + 3x + 1 = 5', say: 'Try making a box. What goes wrong with the middle term?' },
      { eq: 'x^2 - 3x = 12' },
      { eq: 'x^2 + 5x + 6 = 2' },
      { teach: 'times', eq: '3x^2 + 4x - 4 = 0', say: 'The first term isn’t a perfect square. What could you multiply by to make it one?' },
      { eq: '3x^2 + 5x + 1 = 9', say: 'Two things are in the way here. Fix them one at a time.' },
      { eq: '2x^2 + x = 6', say: 'Last one! This works on every quadratic equation.' }] },
    // p: [percent, 100, part, whole]. q: a problem to set up first. labels: show what goes where.
    { name: 'Percent problems', about: 'Set up percent over 100 equals part over whole, then use cross products', bonus: 1, extraLines: 0, flip: false, moves: { mul: 1, cross: 1 }, levels: [
      { teach: 'cross', p: [50, 100, 'x', 30], say: 'Cross products: drag the 100 across to multiply the top of the other side. Then drag the other bottom tile across too.' },
      { p: [25, 100, 'x', 48], say: 'Drag each bottom tile across to the other side.' },
      { p: [20, 100, 9, 'x'], say: 'This time {x} is on the bottom. It crosses the same way.' },
      { p: ['x', 100, 12, 48] },
      { p: [15, 100, 12, 'x'] },
      { p: ['x', 100, 27, 36] },
      { p: [15, 100, 12, 'x'], labels: 1, q: '15% of a number is 12. What is the number?', ans: 'The number is 80.' },
      { p: [40, 100, 'x', 65], labels: 1, q: 'What is 40% of 65?', ans: '40% of 65 is 26.' },
      { p: ['x', 100, 18, 24], labels: 1, q: '18 is what percent of 24?', ans: '18 is 75% of 24.' },
      { p: [35, 100, 'x', 60], labels: 1, q: 'A $60 jacket is 35% off. How many dollars do you save?', ans: 'You save $21.' },
      { p: ['x', 100, 21, 30], q: 'There are 30 students in a class, and 21 of them play a sport. What percent play a sport?', ans: '70% play a sport.' },
      { p: [45, 100, 18, 'x'], q: 'A team won 18 games. That was 45% of the games they played. How many games did they play?', ans: 'They played 40 games.' },
      { p: [85, 100, 'x', 40], q: 'A quiz had 40 questions. Mia got 85% of them right. How many did Mia get right?', ans: 'Mia got 34 right.' },
      { p: ['x', 100, 16, 64], q: 'A jar holds 64 cookies, and 16 are chocolate chip. What percent are chocolate chip?', ans: '25% are chocolate chip.' }] }
  ];
  // What the "New power" banner calls each one.
  const POWERS = { zero: 'Make a zero', add: 'Add to both sides', flip: 'Flip a tile', numbers: 'Combine numbers', one: 'Make a one', divide: 'Divide', multiply: 'Multiply', simplify: 'Simplify',
    across: 'Go through the wall', like: 'Combine like terms', distribute: 'Open the parentheses', bothX: 'Move a variable', freeX: 'Multiply by the variable', factor: 'Factor', wrap: 'Add parentheses', cancel: 'Cancel parentheses', cross: 'Cross products',
    root: 'Square root', group: 'Undo a squared group', box: 'Build a box', corner: 'Fix the corner', times: 'Get ready for the box' };
  const title = w => (WORLDS[w].bonus ? WORLDS[w].name : 'World ' + (w + 1));
  const HINT = ['Get {x} alone.', 'Get {x} alone. What undoes the tile that’s with it?', 'Get {x} alone. What would you undo first?',
    'Get {x} alone. Distribute, or divide first?', 'Get all the {x} tiles onto one side.',
    'Combine like terms, then get {x} alone.', 'Get {x} out from underneath, then get it alone.',
    'Get every {x} on one side, then factor it out.', 'Factor to make matching parentheses, then cancel them.', '', 'Drag each bottom tile across to the other side.'];

  const HOW = ['Drag tiles from the tray to both sides. Tap a tray tile to flip its sign.',
    'Drag a tile beside another to multiply, or underneath to divide. Tap a tray tile to flip its sign.'];
  HOW[2] = HOW[3] = HOW[4] = HOW[5] = HOW[6] = HOW[7] = HOW[8] = 'Drop a tile in open space to add, beside a tile to multiply, or underneath to divide. Tap a tray tile to flip its sign.';
  // The letter this puzzle uses.
  const letter = () => { const all = [...g.hist[0].L, ...g.hist[0].R].flatMap(t => [t, ...(t.items || []), ...t.m, ...t.d]); return `<span class="v">${all.find(t => t.k === 'x').s}</span>`; };

  const done = new Set();       // resets when the app closes: no student profiles
  let g = null;                 // the puzzle being played
  let showWork = false;

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const setWorld = w => { document.documentElement.dataset.world = w; };

  // ---------- Home ----------
  // One planet per world. Each hints at its world: a hole for zeros, one ring for ones, ( ) canyons, and so on.
  const ball = (light, dark, inside, r = 42) => (id) => `<defs><radialGradient id="b${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
    <radialGradient id="s${id}" cx=".32" cy=".28" r=".85"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <clipPath id="c${id}"><circle cx="60" cy="60" r="${r}"/></clipPath></defs>
    <circle cx="60" cy="60" r="${r}" fill="url(#b${id})"/><g clip-path="url(#c${id})">${inside}</g><circle cx="60" cy="60" r="${r}" fill="url(#s${id})"/>`;
  const PLANETS = [
    ball('#8fc4ff', '#2458b8', '<g fill="none" stroke="#d8ecff" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M50 74a20 14 0 1 1 28-4"/><path d="M44 80a30 23 0 0 1 0-42"/><path d="M86 42a30 23 0 0 1-4 40"/></g><ellipse cx="65" cy="62" rx="10" ry="7" fill="#050a1c"/>'),
    id => '<path d="M8 74A56 15 -18 0 1 112 46" fill="none" stroke="#ffe08a" stroke-width="7"/>' + ball('#7ff0dc', '#11776f', '<path d="M10 44q30 12 100-6v10q-60 18-100 8zM10 78q50 14 100-8v7q-50 20-100 10z" fill="#d6fff6" opacity=".45"/>', 36)(id) + '<path d="M8 74A56 15 -18 0 0 112 46" fill="none" stroke="#ffe08a" stroke-width="7"/>',
    id => ball('#d0a6ff', '#5a2ca0', '<path d="M10 40h100v9H10zM10 58h100v14H10zM10 82h100v6H10z" fill="#f0dcff" opacity=".4"/>', 38)(id) + '<circle cx="103" cy="30" r="10" fill="#ffd9a0"/><circle cx="101" cy="28" r="3" fill="#c99455"/><circle cx="16" cy="92" r="7" fill="#a9e4ff"/>',
    ball('#ff9d7d', '#a52f2f', '<g fill="none" stroke="#5e1416" stroke-width="7" stroke-linecap="round"><path d="M46 34q-20 26 0 52M74 34q20 26 0 52"/></g><g fill="#ffd0b5" opacity=".6"><circle cx="60" cy="50" r="5"/><circle cx="55" cy="70" r="3"/><circle cx="67" cy="66" r="4"/></g>'),
    ball('#8fe08a', '#2c7a3c', '<path d="M62 0q-14 22 0 42t-4 40 6 40h70V0z" fill="#e9f7ff"/><path d="M22 44q14-8 20 4t-8 14-14-6zM34 82q12-6 16 2t-8 10z" fill="#1c5a2a"/><path d="M78 40q12-6 16 4M76 70q10 8 20 0" fill="none" stroke="#9cc6de" stroke-width="4" stroke-linecap="round"/>'),
    ball('#ffe39a', '#c07a18', '<path d="M8 32q52 10 104 0v10q-52 10-104 0zM8 54q52 12 104 0v13q-52 12-104 0zM8 80q52 10 104 0v8q-52 10-104 0z" fill="#a4540f" opacity=".55"/><ellipse cx="46" cy="63" rx="9" ry="6" fill="#fff3cf"/><ellipse cx="74" cy="63" rx="9" ry="6" fill="#fff3cf"/>'),
    ball('#bfe6ff', '#3b7fb8', '<path d="M8 74l18-7 12 8 14-9 14 10 16-9 14 7 16-5v50H8z" fill="#ff8a2a"/><path d="M8 86l20-6 16 7 18-8 18 8 32-6v40H8z" fill="#ffd44d"/><path d="M40 28l8 14-5 12M76 32l-6 12 8 12" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>'),
    id => '<g transform="translate(0 12) scale(.96)">' + ball('#6fe3c8', '#17675c', '<path d="M34 6l12 26 14-7 15 8L88 6z" fill="var(--deep)"/><path d="M26 58q14-9 26 0t26 0 22 2M30 78q18-7 30 0t30-2" fill="none" stroke="#d9fff4" stroke-width="4" opacity=".55" stroke-linecap="round"/>')(id) + '</g><path d="M39 9q20-10 42 0L74 25l-14-7-13 7z" fill="#8ff5dc" stroke="#d9fff4" stroke-width="2"/>',
    id => '<circle cx="74" cy="50" r="38" fill="#ffd873"/><circle cx="74" cy="50" r="44" fill="none" stroke="#ffd873" stroke-width="3" opacity=".5"/>' + '<g transform="translate(-9 9)">' + ball('#a99cff', '#3a2c96', '<g fill="#271c70" opacity=".6"><circle cx="44" cy="48" r="8"/><circle cx="70" cy="72" r="10"/><circle cx="50" cy="80" r="5"/><circle cx="72" cy="42" r="4"/></g>', 38)(id) + '</g>',
    id => `<defs><linearGradient id="b${id}" x2="1" y2="1"><stop offset="0" stop-color="#ffd1a8"/><stop offset="1" stop-color="#b4511f"/></linearGradient></defs><rect x="20" y="20" width="80" height="80" rx="16" fill="url(#b${id})"/><path d="M63 63h37v21a16 16 0 0 1-16 16H63z" fill="var(--deep)"/><path d="M60 20v80M20 60h80" stroke="#fff1e2" stroke-width="5"/><rect x="68" y="68" width="36" height="36" rx="9" fill="none" stroke="#fff1e2" stroke-width="4" stroke-dasharray="7 6"/><circle cx="40" cy="40" r="9" fill="#fff1e2" opacity=".55"/>`,
    id => ball('#ffb3e6', '#a03488', '<path d="M8 66q52-26 104-14v11q-54-10-104 14z" fill="#ffe6f7" opacity=".5"/>', 32)(id) + '<path d="M94 14L26 106" stroke="#ffe6f7" stroke-width="6" stroke-linecap="round"/><circle cx="26" cy="28" r="12" fill="#ffd873"/><circle cx="96" cy="92" r="12" fill="#ffd873"/>',
    () => '<path d="M60 12l42 22v50l-42 24-42-24V34z" fill="#8b9ab0"/><path d="M60 12l42 22-42 22-42-22z" fill="#d8e3f2"/><path d="M60 56l42-22v50l-42 24z" fill="#556479"/><path d="M39 45v50.500M18 59l42 23" stroke="#dfe9f7" stroke-width="3"/><path d="M39 23l42 22M81 23L39 45" stroke="#7d8ca3" stroke-width="3"/><path d="M81 45v51M60 82l42-23" stroke="#93a4bc" stroke-width="3"/>'
  ];
  const FORMULA = WORLDS.length;                         // the last planet belongs to the formula cards
  const placeInfo = i => (i === FORMULA ? { ...Bonus.card, bonus: 1 } : { ...WORLDS[i], count: WORLDS[i].levels.length });
  const mark = (i, n) => (i === FORMULA ? 'f' : i) + '-' + n;
  const solved = i => Array.from({ length: placeInfo(i).count }, (_, n) => n).filter(n => done.has(mark(i, n))).length;
  const planet = i => `<svg class="globe" viewBox="0 0 120 120" aria-hidden="true">${PLANETS[i](i)}</svg>`;

  function home() {
    g = null;
    Coach.show(null);
    setWorld(1);
    app.innerHTML = `
      <div class="top"><h1>Orbit X</h1><button data-do="sandbox">Teacher sandbox</button></div>
      <div class="galaxy">${PLANETS.map((_, i) => {
        const w = placeInfo(i), n = solved(i);
        return `<button class="planet" data-do="planet" data-w="${i}" style="--n:${i}">${planet(i)}<small>${w.bonus ? 'Bonus' : 'World ' + (i + 1)}</small><b>${w.name}</b><small class="score">${n ? (n === w.count ? 'All solved!' : n + ' of ' + w.count + ' solved') : ''}</small></button>`;
      }).join('')}</div>`;
    scrollTo(0, 0);
  }
  // One planet's levels.
  function visit(i) {
    g = null;
    Coach.show(null);
    setWorld(i + 1);
    const w = placeInfo(i);
    app.innerHTML = `<div class="bar"><button data-do="home">All planets</button></div>
      <div class="landing">${planet(i)}<h1>${w.bonus ? '' : `World ${i + 1}: `}${w.name}</h1><p>${w.about}</p>
        <div class="levels">${Array.from({ length: w.count }, (_, n) => {
          const d = done.has(mark(i, n));
          return `<button data-do="${i === FORMULA ? 'formula' : 'level'}" data-w="${i}" data-n="${n}" class="${d ? 'done' : ''}" aria-label="${i === FORMULA ? `Stage ${n + 1}: ${w.names[n]}` : `${title(i)}, level ${n + 1}`}${d ? ', solved' : ''}">${n + 1}</button>`;
        }).join('')}</div></div>`;
    scrollTo(0, 0);
  }

  // ---------- Starting a puzzle ----------
  function fresh(more) {
    g = { flip: true, dec: false, pics: false, picWork: null, fixed: null, custom: [], flips: new Set(), replay: null,
      seen: new Set(), pos: {}, size: {}, text: '', eq: '', error: '', editing: false, first: [], ...more };
    setWorld(g.w + 1);
    if (!g.fixed) g.first = tilesFor(now(), true);
    draw();
    scrollTo(0, 0);
    if (g.teach) Coach.announce(POWERS[g.teach]);
  }
  function worldOneTile(t) {
    if (typeof t === 'number') return E.term('n', t);
    const name = t.replace('-', '');
    return ART[name] ? E.term('p', t[0] === '-' ? -1 : 1, name) : E.term('x', 1, t);
  }
  function level(w, n) {
    const v = WORLDS[w].levels[n], base = { mode: 'level', w, n, flip: v.flip !== false && WORLDS[w].flip !== false, say: v.say || HINT[w], teach: v.teach };
    if (WORLDS[w].quad) {
      const last = n === WORLDS[w].levels.length - 1;
      g = null;
      setWorld(w + 1);
      scrollTo(0, 0);
      return Box.play(app, { eq: v.eq, say: v.say, teach: v.teach, title: title(w) + ', level ' + (n + 1), back: `<button data-do="planet" data-w="${w}">Levels</button>`, solved: () => done.add(w + '-' + n), power: v.teach && POWERS[v.teach],
        next: last ? '<button class="go" data-do="home">All planets</button>' : `<button class="go" data-do="level" data-w="${w}" data-n="${n + 1}">Next level</button>` });
    }
    if (v.L) {
      return fresh({ ...base, hist: [E.start(v.L.map(worldOneTile), v.R.map(worldOneTile))],
        fixed: v.tray.map(worldOneTile) });
    }
    if (v.p) {
      const make = n => (n === 'x' ? E.term('x', 1, 'x') : E.term('n', n)), [a, b, c, d] = v.p.map(make);
      const L = [{ ...a, d: [b] }], R = [{ ...c, d: [d] }], middle = { x: .5, y: .45 };
      const play = () => fresh({ ...base, hist: [E.start(L, R)], pos: { [a.id]: middle, [c.id]: middle }, say: v.say || HINT[w], ans: v.ans });
      if (!v.q) return play();
      g = null;
      Coach.show(null);
      setWorld(w + 1);
      return Bonus.setup(app, { w, title: title(w) + ', level ' + (n + 1), ...v }, play);
    }
    const p = E.read(v.eq), q = v.pics ? toPictures(p) : p;
    const fixed = v.tray && v.tray.map(n => (v.pics ? q.swap(E.term('n', n)) : E.term('n', n)));
    fresh({ ...base, pics: !!v.pics, hist: [E.start(q.L, q.R)], fixed });
  }

  // Swap each different number for its own picture; a number and its opposite share one.
  // With more than one variable tile, numbers multiplying things stay numbers, so those can still combine.
  function toPictures(p) {
    const names = Object.keys(ART), used = [];
    const varTiles = [...p.L, ...p.R].flatMap(t => t.items || [t]).filter(t => t.k === 'x').length;
    const swap = t => {
      if (t.k !== 'n' || E.isZero(t)) return t;
      const size = E.absText(t, false);
      if (!used.includes(size)) used.push(size);
      return E.term('p', t.v[0] < 0 ? -1 : 1, names[used.indexOf(size)]);
    };
    // -x and -(x + 2) keep their -1.
    const factor = f => (f.k !== 'n' || varTiles > 1 || E.absText(f, false) === '1' ? f : swap(f));
    const all = t => {
      if (t.k === 'n') return { ...swap(t), d: t.d };
      return { ...t, m: t.m.map(factor), d: t.d.map(factor), ...(t.items ? { items: t.items.map(all) } : {}) };
    };
    const L = p.L.map(all), R = p.R.map(all);
    if (used.length > names.length) return { err: 'That has too many different numbers to turn into pictures.' };
    if (!used.length) return { err: 'There are no numbers to turn into pictures in that one.' };
    if (E.status(E.start(L, R)) === 'won') return { err: 'The variable is already alone, so there’s nothing to solve with pictures.' };
    return { L, R, swap };
  }
  // Can world w's moves solve this? Returns a message if not.
  function wrongWorld(p, w) {
    const ok = w === 0 ? p.need === 1 : w === 1 ? p.need === 2 : p.need <= w + 1;
    return ok ? '' : `World ${w + 1}’s moves can’t solve this one. Tap World ${p.need} above to load it there.`;
  }
  // picWork: the finished picture round, shown beside the number round.
  function sandbox(text, { w = 0, pics = false, picWork = null } = {}) {
    if (WORLDS[w].quad) return quadSandbox(text, w);
    let p = E.read(text);
    if (p.err && !Box.parse(text).err) p = { err: `That one has a squared term. Tap World ${WORLDS.findIndex(q => q.quad) + 1} above to load it there.` };
    const dec = p.dec;
    let err = p.err || wrongWorld(p, w);
    if (!err && pics) { p = toPictures(p); err = p.err; }
    if (err) {
      if (!g || g.mode !== 'sandbox') return sandbox(WORLDS[w].sample, { w });
      g.error = err; g.text = text; g.editing = true;
      return draw();
    }
    fresh({ mode: 'sandbox', w, dec, pics, picWork, eq: text, text, hist: [E.start(p.L, p.R)],
      say: pics ? 'Get {x} alone, using pictures in place of the numbers.'
        : picWork ? 'Same puzzle, now with numbers. Do the same moves work?'
        : HOW[w] });
  }

  function quadSandbox(text, w) {
    const err = Box.parse(text).err;
    if (err && !(g && g.mode === 'quad')) return quadSandbox(WORLDS[w].sample, w);
    if (err) { g.error = err; g.text = text; return Box.redraw(); }
    g = { mode: 'quad', w, text, eq: text, error: '', pics: false, editing: false, size: {}, pos: {} };
    setWorld(w + 1);
    Box.play(app, { eq: text, title: 'Sandbox', back: '<button data-do="home">Home</button>', head: sandboxBar, solved: () => {} });
  }

  const now = () => g.hist[g.hist.length - 1];
  const shown = () => (g.replay === null ? now() : g.hist[g.replay]);

  // ---------- The tray ----------
  // Offers tiles that match what's on the xbox's side now, plus the puzzle's starting numbers.
  function tilesFor(st, atStart) {
    const can = WORLDS[g.w].moves, out = [];
    const varSides = [st.L, st.R].filter(s => s.some(E.hasVar)), both = varSides.length > 1;
    const low = [...st.L, ...st.R].filter(t => E.xs(t.d));
    if (can.cross && (st.pend || [...st.L, ...st.R].some(t => E.under(t).length)) && !atStart) return [];
    if (can.cross && atStart) return [];
    if (can.overX && low.length && !atStart) out.push(low[0].d.find(f => f.k === 'x'));
    const factors = t => [...t.m, ...t.d].filter(f => f.k !== 'x').forEach(f => {
      if (E.negative(f) || !(f.k === 'n' && f.v[0] === f.v[1])) out.push(E.abs(f));
    });
    for (const s of atStart ? [st.L, st.R] : varSides) for (const raw of s) {
      if (E.isZero(raw)) continue;
      const t = E.canon(raw);
      if (!E.hasVar(t)) {
        if (t.k === 'g') continue;                         // factor it on the board instead
        if (can.add) out.push(E.abs(t));
        else if (atStart && !t.m.length && !t.d.length && (t.k === 'p' || (t.v[1] === 1 && Math.abs(t.v[0]) > 1))) out.push(E.abs(t));
      } else {
        if (can.addX && both && !low.length && t.k === 'x') out.push(E.abs(t));
        if (can.mul && !both && s.filter(E.hasVar).length === 1) factors(t);
        // x(a + b): offer (a + b) to divide by
        if (can.factor && t.k === 'g' && t.m.length && !t.items.some(E.hasVar)) out.push(E.term('g', 1, '', { items: t.items }));
      }
    }
    return out;
  }
  function tray() {
    const stable = g.hist.filter(h => !h.pend).pop(), seen = new Set();
    const items = g.fixed || [...g.first, ...tilesFor(stable, false), ...g.custom];
    return items.filter(t => { const k = E.code(t); return !seen.has(k) && seen.add(k); })
      .map(t => ({ key: E.code(t), t: g.flips.has(E.code(t)) ? E.neg(t) : t }));
  }

  // ---------- Drawing tiles ----------
  const isFrac = t => t.k === 'n' && t.v[1] > 1 && !g.dec;
  const minus = t => (t.v[0] < 0 ? '−' : '');
  const name = t => (t.k === 'g' ? '(' + t.items.map(label).join(' + ') + ')' : t.k === 'p' && !ART[t.s] ? minus(t) + t.s : t.k === 'p' ? (t.v[0] < 0 ? 'antimatter ' : '') + t.s : t.k === 'x' ? t.s : minus(t) + E.absText(t, g.dec));
  // Plain-text name of any tile, for screen readers.
  function label(t) {
    if (E.isZero(t)) return 'zero';
    const own = t.k === 'x' ? t.s : t.k === 'g' ? '(' + t.items.map(label).join(' + ') + ')' : name(t);
    return (t.one ? '1' : '') + (t.k === 'x' && t.m.length === 1 ? name(t.m[0]) + own : [...t.m.map(name), own].join(' times ')) + (t.d.length ? ' over ' + t.d.map(name).join(' times ') : '');
  }
  const face = f => (ART[f.s] ? svg(f.s) : `<em>${minus(f)}${f.s}</em>`);
  function part(f, attrs = '') {
    if (f.k === 'x') return `<span class="part xpart" ${attrs}>${f.s}</span>`;
    if (f.k === 'g') return `<span class="group" ${attrs}>${f.items.map((i, j) => (j ? '<span class="plus">+</span>' : '') + stack(i)).join('')}</span>`;
    const txt = f.k === 'p' ? face(f) : minus(f) + E.absText(f, g.dec);
    return `<span class="part ${f.v[0] < 0 ? 'neg' : 'pos'} ${f.k === 'n' && txt.length > 2 ? 'long' : ''}" ${attrs}>${txt}</span>`;
  }
  const xbox = t => `<span class="xbox"><i class="orbit"></i><i class="orbit far"></i><b>${t.s}</b></span>`;
  const ONE = '<span class="one"><i></i><i class="two"></i><b>1</b></span>';
  const FILL = '<span class="part fill">?</span>';
  // Parentheses whose terms share a factor get an empty spot above them, and each tile inside can be lifted out.
  const roomAbove = t => t.k === 'g' && !t.one && WORLDS[g.w].moves.factor && (t.out || E.common(t));
  function bubble(t) {
    const inner = t.items.map((i, j) => {
      const waiting = t.out && t.out.left.includes(i.id), ps = [...i.m, i];
      const cells = ps.map((f, n) => {
        const bare = n < i.m.length ? f : { ...i, m: [], d: [] }, piece = E.abs(bare);
        const glow = waiting && (E.same(piece, t.out.f) || (piece.k === 'n' && t.out.f.k === 'n' && piece.v[0] % t.out.f.v[0] === 0));
        return part(bare, `data-fac="${i.id}:${n}"`).replace('class="', `class="${glow ? 'glow ' : ''}`);
      }).join('');
      const gave = t.out && !waiting && !(i.k === 'n' && !i.m.length && Math.abs(i.v[0]) === 1) ? '<span class="part gave">1</span>' : '';
      return (j ? '<span class="plus">+</span>' : '') + `<span class="line">${gave}${cells}</span>`;
    }).join('');
    return `<span class="bubble"><span class="lifted" data-out="1">${t.out ? part(t.out.f) : ''}</span><span class="group">${inner}</span></span>`;
  }
  function stack(t, wait) {           // a tile with other tiles multiplying or dividing it; wait = 'mul' or 'div' shows an empty spot
    const n = t.k === 'n' && isFrac(t);
    const own = t.k === 'x' ? xbox(t) : roomAbove(t) ? bubble(t) : t.k === 'g'
      ? `<span class="group">${t.items.map((i, j) => (j ? '<span class="plus">+</span>' : '') + stack(i)).join('')}</span>`
      : part(n ? E.term('n', t.v[0]) : t);
    const down = [...(n ? [E.term('n', t.v[1])] : []), ...t.d];
    return `<span class="stack"><span class="line">${wait === 'mul' ? FILL : ''}${t.one ? ONE : ''}${t.m.map(f => part(f)).join('')}${own}</span>${
      down.length || wait === 'div' ? `<span class="over"></span><span class="line">${down.map(f => part(f, 'data-den="1"')).join('')}${wait === 'div' ? FILL : ''}</span>` : ''}</span>`;
  }
  function tile(t, attrs, wait) {
    const about = `${attrs} role="img" aria-label="${label(t)}${wait ? ', needs a tile' : ''}"`;
    if (E.isZero(t)) return `<div class="tile zero" ${about}><i class="disk"></i><i class="disk two"></i><i class="orb"></i><i class="orb b"></i><i class="orb c"></i><b>0</b></div>`;
    const simple = !wait && !t.m.length && !t.d.length && !t.one && t.k !== 'g';
    if (simple && t.k === 'x') return `<div class="tile x" ${about}>${xbox(t)}</div>`;
    if (!simple || isFrac(t)) return `<div class="tile combo" ${about}>${stack(t, wait)}</div>`;
    const txt = t.k === 'p' ? face(t) : name(t);
    return `<div class="tile ${t.v[0] < 0 ? 'neg' : 'pos'} ${txt.length > 3 && t.k === 'n' ? 'long' : ''}" ${about}>${txt}</div>`;
  }
  // ---------- Written work ----------
  const factorText = f => (f.k === 'g' ? '(' + line(f.items) + ')' : f.k === 'p' && !ART[f.s] ? `<span class="v">${f.s}</span>` : f.k === 'p' ? `<span class="mini">${svg(f.s)}</span>` : f.k === 'x' ? `<span class="v">${f.s}</span>` : isFrac(f) ? over(Math.abs(f.v[0]), f.v[1]) : E.absText(f, g.dec));
  const over = (top, bottom) => `<span class="frac"><span class="ft">${top}</span><span class="fb">${bottom}</span></span>`;
  const signed = f => (f.v[0] < 0 ? '(−' + factorText(f) + ')' : factorText(f));
  // A term without its leading sign.
  function body(t) {
    const nums = t.m.filter(f => f.k === 'n'), pics = t.m.filter(f => f.k !== 'n');
    const lead = t.k === 'x' || t.k === 'g';           // the first factor's sign is written in front
    const show = f => (lead && f === t.m[0] ? factorText(f) : signed(f));
    let top = product(nums, show);
    const extra = pics.map(show).join('');
    if (t.one) top = '1';
    if (lead && t.m.length === 1 && t.m[0].k === 'n' && E.absText(t.m[0], g.dec) === '1' && !t.d.length) top = '';
    if (t.k === 'x' && t.m.some(f => f.k === 'x')) top += pics.filter(f => f.k === 'p').map(show).join('') + `<span class="v">${t.s}</span><sup>${t.m.filter(f => f.k === 'x').length + 1}</sup>`;
    else if (t.k === 'x') top += extra + `<span class="v">${t.s}</span>`;
    else if (t.k === 'g') top += extra + '(' + line(t.items) + ')';
    else if (t.k === 'p') top += extra + factorText(t);
    else {
      const own = isFrac(t) && t.d.length === 0 && !top ? '' : E.absText(t, g.dec);
      if (!own) return factorText(t);
      top = own + nums.map(paren).join('') + extra;
    }
    return t.d.length ? over(top, bottom(t.d)) : top;
  }
  const bottom = d => (d.length === 1 && d[0].k === 'g' ? line(d[0].items) : product(d, plainSign));      // no parentheses needed alone
  const paren = f => '(' + plainSign(f) + ')';
  const plainSign = f => minus(f) + factorText(f);
  // 2 times 3 is written 2(3).
  const product = (list, show) => list.map((f, i) => (i && f.k === 'n' ? paren(f) : show(f))).join('');
  function written(t, first) {
    const n = E.negative(t);
    return (first ? (n ? '−' : '') : (n ? '− ' : '+ ')) + body(t);
  }
  const line = side => side.map((t, i) => written(t, !i)).join(' ');

  // One term of a written line, with a parenthesis if it starts or ends a zero pair.
  function inLine(t, i, b) {
    if (b.open.includes(t.id)) return (i ? '+ ' : '') + '(' + written(t, true);
    return written(t, !i) + (b.close.includes(t.id) ? ')' : '');
  }
  function workSide(terms, b) {
    if (b.ops.length && b.ops[0].type === 'mul') {      // (3) in front of the whole side
      const wrap = terms.length > 1 || E.negative(terms[0]);
      return `<span class="side"><span><span class="op">${paren(b.ops[0].t)}</span>${wrap ? '(' + line(terms) + ')' : line(terms)}</span></span>`;
    }
    const cells = terms.map((t, i) => `<span style="grid-area:1/${i + 1}">${inLine(t, i, b)}</span>`);
    b.ops.forEach((o, r) => {
      if (o.type === 'div') return cells.push(`<span class="op under" style="grid-area:${r + 2}/1/auto/${terms.length + 1}">${bottom([o.t])}</span>`);
      const c = E.columnFor(terms, o.t);
      cells.push(`<span class="op" style="grid-area:${r + 2}/${(c < 0 ? terms.length : c) + 1}">${written(o.t, false)}</span>`);
    });
    return `<span class="side">${cells.join('')}</span>`;
  }
  function sheet(st) {
    const extra = g.mode === 'level' ? g.n < WORLDS[g.w].extraLines : !!(g.pics || g.picWork);
    const blocks = E.work(st, extra), won = E.status(st) === 'won';
    return `<div class="sheet">${blocks.map((b, i) => {
      if (won && i === blocks.length - 1 && !b.ops.length)
        return `<div class="answer"><span>${line(b.L)}</span><span>=</span><span>${line(b.R)}</span></div>`;
      const L = workSide(b.L, b), R = workSide(b.R, b), tall = (L + R).includes('class="frac"') ? 'tall' : '';
      const rule = b.ops.length && b.ops[0].type === 'add' ? '<hr>' : '';
      return `<div class="l ${tall}">${L}</div><div class="eqs ${tall}">=</div><div class="r ${tall}">${R}</div>${rule}`;
    }).join('')}</div>`;
  }
  function paper(st) {
    const both = g.picWork;
    return `<aside class="paper">${both ? '<h2>With pictures</h2>' + sheet(g.picWork) : ''}
      <h2>${both ? 'With numbers' : 'Your moves as written work'}</h2>${sheet(st)}</aside>`;
  }

  // ---------- Placing tiles ----------
  // Scatter tiles. Each tile keeps its own spot (as a fraction of its side) until
  // something would overlap it, so tiles don't jump around between moves.
  const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const keyOf = el => el.dataset.id || 'slot';
  function spotIn(bayEl, x, y) {
    const r = bayEl.getBoundingClientRect();
    return { x: (x - r.left) / r.width, y: (y - r.top) / r.height };
  }
  // 1 = just touching, more = apart. a and b have centres x, y and half-sizes rx, ry.
  const apart = (a, b) => Math.max(Math.abs(a.x - b.x) / (a.rx + b.rx), Math.abs(a.y - b.y) / (a.ry + b.ry));
  function place() {
    const full = Math.min(88, Math.max(62, innerWidth * .09));         // same as --tile in style.css
    app.querySelectorAll('.bay').forEach(b => {
      const w = b.clientWidth, h = b.clientHeight, els = [...b.querySelectorAll('.tile')], side = b.dataset.side;
      let best = null;
      b.style.removeProperty('--tile');
      // Crowded side: shrink its tiles a step at a time until nothing overlaps.
      for (let size = g.size[side] || 1; size > .35; size -= .1) {
        g.size[side] = size;
        if (size < 1) b.style.setProperty('--tile', full * size + 'px');
        best = arrange(els, w, h);
        if (best.fits) break;
      }
      best.set.forEach(p => {
        g.pos[keyOf(p.el)] = { x: p.x / w, y: p.y / h };
        p.el.style.left = p.x + 'px'; p.el.style.top = p.y + 'px';
      });
    });
  }
  // Try several whole arrangements and keep the roomiest; stop at the first good one.
  function arrange(els, w, h) {
    const sizes = els.map(el => ({ el, rx: el.offsetWidth / 2, ry: el.offsetHeight / 2 }));
    const inside = sizes.every(s => s.rx * 2 + 8 <= w && s.ry * 2 + 8 <= h);
    let best = null;
    for (let tries = 0; tries < 30 && !(best && best.room > 1.2); tries++) {
      const set = [];
      let room = 9, gap = 9;
      for (const s of sizes) {
        const ex = Math.min(s.rx + 6, w / 2), ey = Math.min(s.ry + 6, h / 2), old = g.pos[keyOf(s.el)];
        const clear = p => Math.min(9, ...set.map(q => apart({ ...s, ...p }, q)));
        const uneven = p => set.every(q => Math.abs(p.y - q.y) > 12 && Math.abs(p.x - q.x) > 12);
        let p = old && { x: Math.min(Math.max(old.x * w, ex), w - ex), y: Math.min(Math.max(old.y * h, ey), h - ey) };
        if (!p || clear(p) < .95) {
          let most = -99;
          for (let i = 0; i < 80; i++) {
            const c = { x: ex + Math.random() * (w - 2 * ex), y: ey + Math.random() * (h - 2 * ey) };
            const m = clear(c) - (uneven(c) ? 0 : 5);
            if (m > most) { most = m; p = c; }
            if (m > 1.25) break;
          }
          room = Math.min(room, most);
          gap = Math.min(gap, clear(p));
        }
        set.push({ ...s, ...p });
      }
      if (!best || room > best.room) best = { set, room, fits: inside && gap >= 1 };
    }
    return best;
  }
  window.addEventListener('resize', () => { if (g) { g.size = {}; place(); } });      // let shrunken tiles grow back

  // Short-lived effects drawn on top of the board.
  function effect(el, cls, at, from) {
    const c = el.cloneNode(true);
    c.className = el.className.replace(/fresh|lift/g, '') + ' fx ' + cls;
    c.removeAttribute('data-id');
    c.style.left = at.x + 'px'; c.style.top = at.y + 'px';
    if (from) { c.style.setProperty('--dx', from.x - at.x + 'px'); c.style.setProperty('--dy', from.y - at.y + 'px'); }
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 700);
  }

  // ---------- The play screen ----------
  function hint(st, state) {
    const all = [...st.L, ...st.R];
    if (state === 'won') return (g.ans || 'Solved!') + ' Here are your moves, written out.';
    if (state === 'pending') {
      const o = st.pend.op.type;
      if (o === 'cross') return WHY.cross2;
      if (o === 'factor') return WHY.factor2;
      return o === 'add' ? 'Now put the same tile on the other side.'
        : `Now ${o === 'mul' ? 'multiply' : 'divide'} every other tile by the same thing. Fill each empty spot, on both sides.`;
    }
    if (all.some(t => t.one)) return 'You made a one! One times anything is just itself, so tap the 1 away.';
    if (state === 'almost') return '{x} is alone! Now simplify what’s left on the other side.';
    if (g.hist.length > 1 && all.some(E.reducible)) return 'Tap a stacked tile to simplify it.';
    return g.say;
  }
  function bay(st, side) {
    const want = st.pend && st.pend.op.type === 'add' && st.pend.side === side, todo = (st.pend && st.pend.todo) || [];
    return `<div class="bay ${want ? 'want' : ''}" data-side="${side}">${st[side].map(t => tile(t, `data-id="${t.id}"`, todo.includes(t.id) && st.pend.op.type)).join('')}${
      want ? '<div class="tile slot" data-slot="1" role="button" aria-label="Do the same thing here">?</div>' : ''}</div>`;
  }
  function trayHTML(st) {
    const items = tray(), match = i => st.pend && st.pend.op.t && E.same(i.t, st.pend.op.t);
    return `<div class="tray ${st.pend ? 'locked' : ''}">
      ${WORLDS[g.w].moves.factor ? '<div class="tile wrapper" data-bubble="1" role="img" aria-label="Parentheses"><b>( )</b></div>' : ''}
      ${items.map((i, n) => tile(i.t, `data-tray="${n}"`).replace('class="tile', `class="${match(i) ? 'next ' : ''}tile`)).join('')}
      ${g.mode === 'sandbox' && !g.pics ? `<form class="row maker" data-form="maker"><input id="make" inputmode="text" autocomplete="off" aria-label="Number for a new tile" placeholder="7">
        <button>Add tile</button></form>` : ''}</div>`;
  }
  function draw(msg, warn) {
    const st = shown(), state = E.status(st), replaying = g.replay !== null, won = E.status(now()) === 'won';
    if (won && g.mode === 'level') done.add(g.w + '-' + g.n);
    const flat = [...st.ev[0].L, ...st.ev[0].R].flatMap(t => [t, ...(t.items || []), ...t.m, ...t.d]);
    const pics = flat.some(t => t.k === 'p' && ART[t.s]);
    const text = (msg || (replaying ? `Move ${g.replay} of ${g.hist.length - 1}. What happened? What comes next?` : hint(st, state))).replace(/{x}/g, letter());
    const last = g.mode === 'level' && g.n === WORLDS[g.w].levels.length - 1, end = last && (WORLDS[g.w].bonus || g.w === WORLDS.length - 1 || WORLDS[g.w + 1].bonus);
    app.style.setProperty('--t', -performance.now() / 1000 + 's');   // keeps orbits smooth across redraws
    app.innerHTML = `
      ${g.mode === 'sandbox' ? sandboxBar() : ''}
      <div class="bar">${g.mode === 'level' ? `<button data-do="planet" data-w="${g.w}">Levels</button>` : '<button data-do="home">Home</button>'}
        <h2>${g.mode === 'level' ? `${title(g.w)}, level ${g.n + 1}` : 'Sandbox'}</h2>
        ${replaying ? `<button data-do="step" data-n="-1" ${g.replay === 0 ? 'disabled' : ''}>Back</button>
          <button data-do="step" data-n="1" ${g.replay === g.hist.length - 1 ? 'disabled' : ''}>Next move</button>
          <button class="go" data-do="endreplay">Done</button>`
        : `<button data-do="undo" ${g.hist.length < 2 ? 'disabled' : ''}>Undo</button>
          <button data-do="reset" ${g.hist.length < 2 ? 'disabled' : ''}>Start over</button>
          ${won ? '<button data-do="replay">Replay moves</button>' : `<button data-do="work" aria-pressed="${showWork}">${showWork ? 'Hide work' : 'Show work'}</button>`}
          ${won && g.mode === 'sandbox' && g.pics ? '<button class="go" data-do="nums">Now with numbers</button>' : ''}
          ${won && g.mode === 'level' ? (end ? '<button class="go" data-do="home">All planets</button>' : `<button class="go" data-do="next">${last ? 'Next world' : 'Next level'}</button>`) : ''}`}
      </div>
      <div class="play"><div class="stage">
        <div class="caption">${pics || state === 'pending' ? '' : line(st.L) + ' = ' + line(st.R)}</div>
        <div class="board">${bay(st, 'L')}<div class="equals">=</div>${bay(st, 'R')}</div>
        <div class="msg ${warn ? 'warn' : ''}" role="status"><span>${text}</span></div>
        ${won || replaying || (g.fixed && !g.fixed.length) || (WORLDS[g.w].moves.cross && !tray().length) ? '' : trayHTML(st)}
      </div>${won || replaying || showWork ? paper(st) : ''}</div>`;
    app.querySelectorAll('.sheet').forEach(s => {       // shrink long lines to fit the paper
      for (let size = 1.65; size > .8 && s.scrollWidth > s.clientWidth; size -= .08) s.style.fontSize = size + 'rem';
    });
    place();
    app.querySelectorAll('.bay .tile[data-id]').forEach(el => {
      const look = el.dataset.id + el.getAttribute('aria-label');
      if (g.hooked === el.dataset.id) { el.classList.add('hooked'); g.hooked = null; g.seen.add(look); }
      if (!g.seen.has(look)) { el.classList.add('fresh'); g.seen.add(look); }
    });
    Coach.show(g.mode === 'level' && g.teach && !won && !replaying ? lesson : null);
  }
  function sandboxBar() {
    return `<div class="sandbox"><div class="row worlds"><span>Moves from:</span>${WORLDS.map((w, i) => w.bonus ? '' :
      `<button data-do="world" data-w="${i}" class="${i === g.w ? 'on' : ''}" aria-pressed="${i === g.w}" title="${w.name}">World ${i + 1}</button>`).join('')}<span class="about">${WORLDS[g.w].name}</span></div>
      ${g.pics && !g.editing ? `<div class="row"><button data-do="edit">Change equation</button><button data-do="nums">Use numbers</button></div>` : `
      <form class="row" data-form="eq"><input id="eq" value="${esc(g.text)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Equation">
      <button class="go">Load puzzle</button>
      ${WORLDS[g.w].quad ? '' : `<button type="button" data-do="${g.pics ? 'nums' : 'pics'}">${g.pics ? 'Use numbers' : 'Use pictures'}</button>`}</form>`}${g.error ? `<p class="error" role="alert">${esc(g.error)}</p>` : ''}</div>`;
  }

  // ---------- Teaching a new power ----------
  const tileEl = t => t && app.querySelector(`.bay .tile[data-id="${t.id}"]`);
  const bayEl = side => app.querySelector(`.bay[data-side="${side}"]`);
  const trayEl = test => { const n = tray().findIndex(i => test(i.t)); return n < 0 ? null : app.querySelector(`.tray [data-tray="${n}"]`); };
  const away = side => (side === 'L' ? 'R' : 'L');
  // The emptiest place on one side.
  function openSpot(side) {
    const r = bayEl(side).getBoundingClientRect(), tiles = [...bayEl(side).querySelectorAll('.tile')].map(el => el.getBoundingClientRect());
    let best = null;
    for (let i = 2; i <= 8; i++) for (let j = 2; j <= 8; j++) {
      const x = r.left + r.width * i / 10, y = r.top + r.height * j / 10;
      const room = Math.min(r.width / 3, ...tiles.map(q => Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)))) - Math.hypot(i - 5, j - 5);
      if (!best || room > best.room) best = { x, y, room };
    }
    return best;
  }
  const beside = el => { const r = el.getBoundingClientRect(); return { x: r.left - 8, y: r.top + r.height * .3 }; };
  const beneath = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom + 14 }; };
  const pairOn = (st, test) => { for (const s of ['L', 'R']) for (const a of st[s]) for (const b of st[s]) if (a !== b && test(a, b)) return { a, b, s }; };
  const termOn = (st, test) => { for (const s of ['L', 'R']) for (const t of st[s]) if (test(t, st[s], s)) return { t, s }; };

  // Moves that can come up anywhere. Each gives the move to show and which power it belongs to.
  function plainMove(st) {
    const o = st.pend && st.pend.op;
    if (o && o.type === 'add') return { power: 'other', from: trayEl(t => E.same(t, o.t)) || app.querySelector('.slot'), to: app.querySelector('.slot'), note: 'Now do the same thing to this side' };
    if (o && (o.type === 'mul' || o.type === 'div')) return { power: 'other', from: trayEl(t => E.same(t, o.t)), to: app.querySelector('.bay .fill'), note: 'Fill every empty spot' };
    if (o) return null;
    const zero = termOn(st, (t, side) => E.isZero(t) && side.length > 1);
    if (zero) return { power: 'clear', tap: tileEl(zero.t), note: 'Tap to clear the zero' };
    const one = termOn(st, t => t.one);
    if (one) return { power: 'clearOne', tap: tileEl(one.t).querySelector('.one'), note: 'Tap to clear the 1' };
    const twins = pairOn(st, (a, b) => !E.isZero(a) && E.opposite(a, b));
    if (twins) return { power: 'twins', from: tileEl(E.negative(twins.a) ? twins.b : twins.a), to: tileEl(E.negative(twins.a) ? twins.a : twins.b), note: 'Drag opposites together' };
    const stacked = g.hist.length > 1 && termOn(st, t => E.reducible(t));
    if (stacked) return { power: 'simplify', tap: tileEl(stacked.t), note: 'Tap to simplify' };
    const like = pairOn(st, (a, b) => !E.isZero(a) && !E.isZero(b) && E.canCombine(a, b));
    if (like) return { power: 'like', from: tileEl(like.b), to: tileEl(like.a), note: E.hasVar(like.a) ? 'Drag like terms together' : 'Drag the numbers together' };
    return undo(st);
  }
  // Nothing to tidy: undo whatever is still with the variable.
  function undo(st) {
    const can = WORLDS[g.w].moves, home = termOn(st, E.hasVar), both = ['L', 'R'].every(s => st[s].some(E.hasVar));
    const over = can.overX && termOn(st, t => E.xs(t.d)), extra = termOn(st, (t, side) => !E.hasVar(t) && side.some(E.hasVar));
    if (extra && can.move && !both) return { power: 'through', ...through(extra, 'Drag it through the wall') };
    if (extra && can.add) {
      const twin = trayEl(t => E.opposite(t, extra.t)), flat = trayEl(t => E.same(t, extra.t));
      return twin ? { power: 'add', from: twin, to: openSpot(extra.s), note: 'Drag up the opposite tile' } : { power: 'flip', tap: flat, note: 'Tap to flip it to its opposite' };
    }
    if (over) return { power: 'freeX', from: trayEl(t => t.k === 'x'), to: beside(tileEl(over.t)), note: 'Multiply by {x}' };
    if (both && can.move) { const f = termOn(st, (t, side) => E.hasVar(t) && side.length > 1) || home; return { power: 'through', ...through(f, 'Drag it through the wall') }; }
    if (!home || st[home.s].length > 1 || !can.mul) return null;
    const t = home.t, by = list => trayEl(u => list.some(f => E.same(u, E.abs(f))));
    if (t.d.length) return { power: 'multiply', from: by(t.d), to: beside(tileEl(t)), note: 'Drag it beside to multiply' };
    if (t.m.length) return { power: 'divide', from: by(t.m), to: beneath(tileEl(t)), note: 'Drag it underneath to divide' };
    return null;
  }
  // The powers whose moves are shown right away in each lesson, and the lesson's own first move.
  const start = st => !st.pend && g.hist.length === 1;
  const LESSONS = {
    zero: { now: ['twins', 'clear'], says: 'Get me alone!' },
    add: { now: ['other'], move: st => start(st) && { from: trayEl(() => true), to: openSpot(termOn(st, E.hasVar).s), note: 'Drag a tile up to add it' } },
    flip: { now: [], move: st => {
      if (!start(st)) return null;
      const home = termOn(st, E.hasVar).s, target = st[home].find(t => !E.hasVar(t)), twin = trayEl(t => E.opposite(t, target));
      return twin ? { from: twin, to: openSpot(home), note: 'Now it’s the opposite. Drag it up!' } : { tap: trayEl(t => E.same(t, E.abs(target))), note: 'Tap to flip it to its opposite' };
    } },
    numbers: { now: ['like'] },
    one: { now: ['clearOne'], move: st => {
      const f = start(st) && termOn(st, t => t.d.length), el = f && tileEl(f.t);
      return el && { from: el.querySelector('[data-den]'), to: el.querySelector('.stack > .line'), note: 'Drag the bottom tile onto its match' };
    } },
    divide: { now: ['other'], move: st => start(st) && { from: trayEl(() => true), to: beneath(tileEl(termOn(st, E.hasVar).t)), note: 'Drag it underneath to divide' } },
    multiply: { now: ['other'], move: st => start(st) && { from: trayEl(() => true), to: beside(tileEl(termOn(st, E.hasVar).t)), note: 'Drag it beside to multiply' } },
    simplify: { now: ['simplify'] },
    across: { now: [], move: st => {
      const f = start(st) && termOn(st, (t, side) => !E.hasVar(t) && side.some(E.hasVar));
      return f && through(f, 'Drag it through the wall. It flips to its opposite!');
    } },
    like: { now: ['like'] },
    distribute: { now: [], move: st => { const f = start(st) && termOn(st, t => t.k === 'g'); return f && { tap: tileEl(f.t), note: 'Tap to multiply everything inside' }; } },
    bothX: { now: ['like', 'twins'], move: st => {
      const f = start(st) && termOn(st, (t, side) => E.hasVar(t) && side.length > 1);
      return f && through(f, 'Drag {x} through the wall too');
    } },
    freeX: { now: ['other', 'simplify'], move: st => {
      const f = start(st) && termOn(st, t => E.xs(t.d));
      return f && { from: trayEl(t => t.k === 'x'), to: beside(tileEl(f.t)), note: 'Drag {x} beside to multiply by it' };
    } },
    factor: { now: [], move: st => {
      const f = termOn(st, t => t.k === 'g' && !t.one && (t.out || (E.common(t) && !t.m.length))), el = f && tileEl(f.t), up = el && el.querySelector('.lifted');
      if (up && !st.pend) {                                // the shared tile, up to the empty spot
        const works = f.t.items.flatMap(i => [...i.m, i].map((p, n) => [i, n, E.abs(n < i.m.length ? p : { ...i, m: [], d: [] })])).find(([i, , p]) => !E.takeOut(st, f.s, f.t.id, i.id, p).err);
        return works && { from: el.querySelector(`[data-fac="${works[0].id}:${works[1]}"]`), to: up, note: 'Both share this. Drag it up here' };
      }
      if (up) return { from: el.querySelector('.glow'), to: up, note: 'Drop its match on top' };
      const done = !st.pend && termOn(st, t => t.k === 'g' && t.m.length && !t.d.length);
      return done && { from: trayEl(t => t.k === 'g'), to: beneath(tileEl(done.t)), note: 'Divide by the parentheses' };
    } },
    wrap: { now: [], move: st => { const f = start(st) && pairOn(st, (a, b) => E.hasVar(a) && E.hasVar(b)); return !f ? LESSONS.factor.move(st) : { from: app.querySelector('.tray .wrapper'), to: Coach.middle(bayEl(f.s)), note: 'Drag parentheses onto this side' }; } },
    cancel: { now: [], move: st => { const f = start(st) && termOn(st, t => t.k === 'g' && t.d.length); return f && { tap: tileEl(f.t), note: 'Tap to cancel the matching parentheses' }; } },
    cross: { now: ['simplify'], move: st => {
      const f = (start(st) || (st.pend && st.pend.op.type === 'cross')) && termOn(st, t => E.under(t).length), el = f && tileEl(f.t);
      return el && { from: el.querySelector('[data-den]'), to: tileEl(st[away(f.s)][0]), note: st.pend ? 'Now the other bottom tile' : 'Drag the bottom tile across' };
    } }
  };
  const through = (f, note) => ({ from: tileEl(f.t), to: openSpot(away(f.s)), note, becomes: tile(E.neg(E.canon(f.t)), '') });
  function lesson() {
    if (!g || !g.teach) return null;
    const st = now(), l = LESSONS[g.teach], first = l.move && l.move(st);
    let m = first;
    if (!m) { m = plainMove(st); if (m) m.slow = !l.now.includes(m.power); }
    if (!m || !(m.tap || (m.from && m.to))) return null;
    const x = l.says && start(st) && tileEl(termOn(st, E.hasVar).t);
    return { ...m, note: m.note.replace(/{x}/g, letter()), says: x && { el: x, text: l.says } };
  }

  // ---------- Moves ----------
  const WHY = {
    pending: 'First do the same thing to the other side.',
    unlike: 'Those two can’t combine. Look for opposites, or for two of the same kind.',
    lastzero: 'Zero is all that’s left on this side, so it stays.',
    otherside: 'That side already has it. Do the same thing to the other side.',
    hasone: 'That one already has it. Fill the empty spots.',
    fill: 'Every tile needs one. Fill the empty spots.',
    nowhere: 'Drop it beside a tile to multiply, or underneath to divide.',
    under: 'Drop the parentheses underneath a tile to divide by them.',
    wrap: 'Parentheses go around two or more terms on the same side.',
    bubble: 'Drag the parentheses onto the side you want to factor.',
    lift: 'Drag it up to the empty spot above the parentheses.',
    notall: 'Every term in the parentheses needs to have that. Look for something they share.',
    gave: 'That term already gave one. Take it from a term that hasn’t.',
    match: 'It has to match the tile that’s already up there.',
    factor2: 'Now drag the matching tile from each other term on top of it.',
    square: 'That would make {x} times {x}. Try a different tile.',
    byx: 'Dividing by {x} won’t help here. Drop it beside a tile to multiply.',
    putx: 'Drop {x} beside a tile to multiply by it.',
    cross: 'Cross products need one fraction on each side.',
    cross2: 'Now do the other diagonal: drag the other bottom tile across.',
    different: 'It has to be the same tile on both sides.'
  };
  function apply(r) {
    if (r.err === 'pending' && now().pend.op.type === 'cross') r.err = 'cross2';
    if ((r.err === 'pending' || r.err === 'different') && now().pend && now().pend.op.type === 'factor') r.err = 'factor2';
    if (r.err === 'unlike' && WORLDS[g.w].moves.factor) return draw('Those aren’t like terms, so they can’t combine. Could you factor instead?', true);
    if (r.err) return WHY[r.err] ? draw(WHY[r.err], true) : draw();
    g.hist.push(r.st);
    draw();
  }
  // Where a tray tile would land: {kind, side, el}. kind = 'add', 'mul', 'div', or null for nowhere.
  function aim(x, y, t) {
    const st = now(), can = WORLDS[g.w].moves, bayAt = down => { const hit = document.elementFromPoint(x, y - down); return hit && hit.closest('.bay'); };
    const b = bayAt(0) || bayAt(50);                      // just below the edge still counts, for tiles near the bottom
    if (!b) return null;
    const side = b.dataset.side, open = { kind: can.add ? 'add' : null, side };
    if (st.pend && st.pend.op.type === 'factor') return { kind: null, side };
    if (st.pend && st.pend.side) return { kind: st.pend.op.type === 'add' ? 'add' : null, side };
    // While the variable is underneath something, its tile is for multiplying.
    const byX = t.k === 'x' && (st.pend || freeing(st));
    const byG = t.k === 'g' && !t.m.length;                 // (a + b) is for dividing
    if (byX || byG) open.kind = null;
    if (!can.mul || (t.k !== 'n' && t.k !== 'p' && !byX && !byG) || t.m.length || t.d.length) return st.pend ? { kind: null, side } : open;
    const near = [...b.querySelectorAll('.tile[data-id]')].map(el => ({ el, r: el.getBoundingClientRect(), t: st[side].find(u => u.id === +el.dataset.id) }))
      .filter(({ r, t: u }) => {
        const pad = Math.min(88, Math.max(62, innerWidth * .09)) * (g.size[side] || 1);
        const [left, right, above, below] = st.pend ? [.7, .7, .5, .8] : [.5, .3, .15, .6];      // empty spots are easier to hit
        return !E.isZero(u) && x > r.left - pad * left && x < r.right + pad * right && y > r.top - pad * above && y < r.bottom + pad * below;
      }).sort((p, q) => far(p.r, x, y) - far(q.r, x, y))[0];
    if (st.pend) return near ? { kind: st.pend.op.type, side, el: near.el } : { kind: null, side };
    // Dropping a tile right on its opposite means making a zero, not multiplying.
    if (!near || (can.add && E.opposite(near.t, t) && x > near.r.left && x < near.r.right && y > near.r.top && y < near.r.bottom)) return open;
    const bar = near.el.querySelector('.stack > .over'), split = bar ? bar.getBoundingClientRect().top : near.r.top + near.r.height * .62;
    return { kind: byG || (y > split && !byX) ? 'div' : 'mul', side, el: near.el };
  }
  const freeing = st => WORLDS[g.w].moves.overX && [...st.L, ...st.R].some(t => E.xs(t.d));
  const far = (r, x, y) => Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
  function showAim(a, t) {
    const marks = ['aim-mul', 'aim-div', 'aim-add', 'aim-beside', 'aim-fill'];
    app.querySelectorAll(marks.map(m => '.' + m).join()).forEach(el => el.classList.remove(...marks));
    if (!a || !a.kind) return;
    const spot = a.el && a.el.querySelector('.fill'), rows = a.el ? a.el.querySelectorAll('.stack > .line') : [];
    if (!a.el) app.querySelector(`.bay[data-side="${a.side}"]`).classList.add('aim-add');
    else if (spot) spot.classList.add('aim-fill');                                      // an empty spot is already waiting
    else if (a.kind === 'div' && a.el.querySelector('.stack > .over')) rows[rows.length - 1].classList.add('aim-beside');   // join the denominator
    else a.el.classList.add('aim-' + a.kind);
    const what = t.k === 'g' || (t.k === 'p' && ART[t.s]) || (t.k === 'x' && (t.m.length || t.d.length)) ? 'this' : name(t);
    if (WORLDS[g.w].moves.mul) app.querySelector('.msg').textContent = a.kind === 'add' ? `Let go to add ${what}.` : `Let go to ${a.kind === 'mul' ? 'multiply' : 'divide'} by ${what}.`;
  }
  function addAt(t, side, spot) {
    const r = E.add(now(), side, t);
    if (r.st) {
      const list = r.st[side];
      g.pos[list[list.length - 1].id] = spot;
      delete g.pos.slot;
    }
    apply(r);
  }
  function dropTile(t, x, y) {
    const a = aim(x, y, t), pend = now().pend;
    if (!a) return draw();
    if (!a.kind) return draw(pend ? ({ cross: WHY.cross2, factor: WHY.factor2 }[pend.op.type] || WHY.fill) : t.k === 'g' ? WHY.under : t.k === 'x' ? WHY.putx : WHY.nowhere, true);
    if (a.kind === 'add') return addAt(t, a.side, spotIn(app.querySelector(`.bay[data-side="${a.side}"]`), x, y));
    apply(E.scale(now(), a.side, +a.el.dataset.id, a.kind, t));
  }
  function tapTile(el, side) {
    const st = now(), id = +el.dataset.id, todo = st.pend && st.pend.todo;
    if (todo && todo.includes(id)) return apply(E.scale(st, side, id, st.pend.op.type, st.pend.op.t));      // tap to fill an empty spot
    const t = st[side].find(u => u.id === id);
    if (t && !st.pend && t.d.length && roomAbove(t)) return draw(WHY.lift);
    const r = E.tap(st, side, id);
    if (r.st) {
      const one = el.querySelector('.one');
      if (el.classList.contains('zero')) effect(el, 'collapse', centre(el));
      else if (one) effect(one, 'collapse', centre(one));
      // Tiles coming out of parentheses start near where the parentheses were.
      const was = g.pos[id];
      const out = r.st[side].filter(t => !st[side].some(u => u.id === t.id));
      out.forEach((t, i) => { g.pos[t.id] = { x: was.x + (i - (out.length - 1) / 2) * .4, y: was.y + (i % 2 ? .12 : -.12) }; });
    }
    apply(r);
  }

  const typed = () => { const el = document.getElementById('eq'); return el ? el.value : g.eq; };
  const actions = {
    home, planet: b => visit(+b.dataset.w), formula: b => { g = null; setWorld(12); Bonus.formula(app, +b.dataset.n, done); }, sandbox: () => sandbox(WORLDS[0].sample),
    level: b => level(+b.dataset.w, +b.dataset.n),
    next: () => (g.n + 1 < WORLDS[g.w].levels.length ? level(g.w, g.n + 1) : level(g.w + 1, 0)),
    undo: () => { g.hist.pop(); draw(); },
    reset: () => { g.hist.length = 1; draw(); },
    work: () => { showWork = !showWork; draw(); },
    replay: () => { g.replay = 0; draw(); },
    step: b => { g.replay += +b.dataset.n; draw(); },
    edit: () => { g.editing = true; draw(); },
    // Changing worlds keeps the typed equation if that world can solve it, and otherwise loads an example.
    world: b => {
      const w = +b.dataset.w, text = typed();
      if (WORLDS[w].quad) return quadSandbox(Box.parse(text).err ? WORLDS[w].sample : text, w);
      const p = E.read(text);
      const ok = !p.err && !wrongWorld(p, w);
      sandbox(ok ? text : WORLDS[w].sample, { w, pics: g.pics });
    },
    pics: () => sandbox(typed(), { w: g.w, pics: true }),
    nums: () => {
      const text = typed(), solved = g.pics && text === g.eq && E.status(now()) === 'won';
      sandbox(text, { w: g.w, picWork: solved ? now() : null });
    },
    endreplay: () => { g.replay = null; draw(); }
  };
  app.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b && !b.disabled) actions[b.dataset.do](b);
  });
  app.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.dataset.form === 'eq') return sandbox(typed(), { w: g.w, pics: g.pics });
    const p = E.parse('x+0=' + document.getElementById('make').value.replace(/^\s*\+/, ''));
    if (p.err || p.R.length !== 1 || p.R[0].k !== 'n' || E.isZero(p.R[0])) return draw('Type one number for the new tile, like 7.', true);
    const t = p.R[0];
    if (t.v[1] > 1) g.dec = p.dec && !g.eq.includes('/');      // show decimals or fractions, whichever was typed
    g.custom.push(E.abs(t));
    draw();
  });

  // ---------- Dragging ----------
  let drag = null;
  app.addEventListener('pointerdown', e => {
    const el = e.target.closest('.tile');
    if (!el || !g || drag || g.replay !== null || E.status(now()) === 'won') return;
    e.preventDefault();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // The bottom of a stacked tile can be dragged up onto the top by itself.
    const den = el.closest('.bay') && (!now().pend || now().pend.op.type === 'cross') && e.target.closest('[data-den]');
    const fac = el.closest('.bay') && (!now().pend || now().pend.op.type === 'factor') && e.target.closest('[data-fac]');
    drag = { el, den, fac, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id || drag.el.dataset.slot) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const from = drag.den || drag.fac || drag.el;
      drag.ghost = from.cloneNode(true);
      drag.ghost.classList.remove('fresh');
      drag.ghost.classList.add('ghost');
      drag.ghost.style.left = drag.ghost.style.top = 0;
      const home = from.closest('.bay');                   // keep a shrunken tile the same size while dragging
      if (home) drag.ghost.style.setProperty('--tile', home.style.getPropertyValue('--tile'));
      document.body.appendChild(drag.ghost);
      from.classList.add('lift');
    }
    drag.ghost.style.transform = `translate(${e.clientX - drag.ghost.offsetWidth / 2}px, ${e.clientY - drag.ghost.offsetHeight / 2}px) scale(1.08)`;
    if (drag.fac) app.querySelectorAll('.lifted').forEach(el => el.classList.toggle('near', drag.el.contains(el) && overSpot(drag, e)));
    if (carrying(drag)) {                               // over the other side, a term already shows its opposite
      const hit = document.elementFromPoint(e.clientX, e.clientY), to = hit && hit.closest('.bay'), home = drag.el.closest('.bay'), across = !!to && to !== home;
      if (across !== !!drag.across) {
        drag.across = across;
        const t = now()[home.dataset.side].find(u => u.id === +drag.el.dataset.id), show = document.createElement('div');
        show.innerHTML = tile(across ? E.neg(E.canon(t)) : t, '');
        const next = show.firstElementChild;
        next.classList.add('ghost');
        next.style.cssText = drag.ghost.style.cssText;
        drag.ghost.replaceWith(next);
        drag.ghost = next;
        app.querySelectorAll('.bay').forEach(b => b.classList.toggle('aim-add', across && b === to));
        app.querySelector('.msg').textContent = across ? 'Let go to move it here as its opposite.' : '';
      }
    }
    if (drag.den && WORLDS[g.w].moves.cross) {
      const hit = document.elementFromPoint(e.clientX, e.clientY), to = hit && hit.closest('.bay');
      app.querySelectorAll('.bay').forEach(b => b.classList.toggle('aim-add', b === to && b !== drag.el.closest('.bay')));
    }
    if (drag.el.dataset.tray !== undefined) { const t = tray()[+drag.el.dataset.tray].t; showAim(aim(e.clientX, e.clientY, t), t); }
  });
  // A whole nonzero term being dragged in a world with the shortcut.
  const carrying = d => WORLDS[g.w].moves.move && !d.den && !d.fac && d.el.dataset.id && !now().pend && !d.el.classList.contains('zero');
  // Lifting works anywhere above the parentheses, not just exactly on the spot.
  function overSpot(d, e) {
    const s = d.el.querySelector('.lifted').getBoundingClientRect(), r = d.el.getBoundingClientRect();
    return e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY < s.bottom + 8 && e.clientY > s.top - 90;
  }
  function lift(d, st, side) {
    const [item, n] = d.fac.dataset.fac.split(':').map(Number), id = +d.el.dataset.id, t = st[side].find(u => u.id === id), i = t.items.find(u => u.id === item);
    const r = E.takeOut(st, side, id, item, E.abs(n < i.m.length ? i.m[n] : { ...i, m: [], d: [] }));
    if (r.hooked) g.hooked = String(id);
    apply(r);
  }
  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    (d.den || d.fac || d.el).classList.remove('lift');
    if (cancelled) return draw();
    const st = now(), from = d.el.closest('.bay'), item = d.el.dataset.tray !== undefined && tray()[+d.el.dataset.tray];

    if (!d.ghost) {                                   // a tap
      if (d.el.dataset.bubble) return draw(WHY.bubble);
      if (d.fac && st.pend) return lift(d, st, from.dataset.side);
      if (d.el.dataset.slot) return addAt(st.pend.op.t, st.pend.side, g.pos.slot);
      if (item) {
        if (st.pend) return draw(WHY.pending, true);
        if (item.t.k === 'g') return draw(WHY.under);
        if (item.t.k === 'x' && freeing(st)) return draw(WHY.putx);
        if (!g.flip) return draw(WORLDS[g.w].moves.add ? 'Drag this tile up to one of the sides.' : WHY.nowhere);
        if (!g.flips.delete(item.key)) g.flips.add(item.key);
        return draw();
      }
      return tapTile(d.el, from.dataset.side);
    }
    const hit = document.elementFromPoint(e.clientX, e.clientY), to = hit && hit.closest('.bay');
    if (d.fac) return overSpot(d, e) ? lift(d, st, from.dataset.side) : draw(st.pend ? WHY.factor2 : WHY.lift);
    if (d.el.dataset.bubble) return to ? apply(E.wrap(st, to.dataset.side)) : draw();
    if (d.den && to && to !== from && WORLDS[g.w].moves.cross) return apply(E.cross(st, from.dataset.side));
    app.querySelectorAll('.aim-add').forEach(b => b.classList.remove('aim-add'));
    if (d.den) {                                      // bottom tile dropped on its own top
      const r = d.el.getBoundingClientRect(), s = d.den.getBoundingClientRect();
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < s.top) tapTile(d.el, from.dataset.side);
      return;
    }
    if (item) return dropTile(item.t, e.clientX, e.clientY);
    if (!to) return;
    const side = to.dataset.side, spot = spotIn(to, e.clientX, e.clientY);
    if (to !== from && WORLDS[g.w].moves.move) {
      const r = E.move(st, from.dataset.side, +d.el.dataset.id);
      if (r.moved) g.pos[r.moved.id] = spot;
      return apply(r);
    }
    if (to !== from) return draw('Tiles can’t jump across. Use the tray to do the same thing to both sides.', true);
    const half = el => ({ rx: el.offsetWidth / 2, ry: el.offsetHeight / 2 });
    let best = null, dist = .95;                      // forgiving: the closest tile it touches
    to.querySelectorAll('.tile[data-id]').forEach(el => {
      if (el === d.el) return;
      const k = apart({ x: e.clientX, y: e.clientY, ...half(d.el) }, { ...centre(el), ...half(el) });
      if (k < dist) { dist = k; best = el; }
    });
    if (!best) { g.pos[d.el.dataset.id] = spot; return draw(); }      // just moving a tile around
    const idA = +d.el.dataset.id, idB = +best.dataset.id, r = E.combine(st, side, idA, idB);
    if (r.st) {
      const merged = r.merged, at = centre(best);
      g.pos[merged.id] = g.pos[idB];
      const hadZero = [d.el, best].some(el => el.classList.contains('zero'));
      if (E.isZero(merged) && !hadZero) {
        effect(best, 'swallow', at, at);
        effect(d.el, 'swallow', at, { x: e.clientX, y: e.clientY });
      } else if (hadZero) effect(d.el.classList.contains('zero') ? d.el : best, 'collapse', at);
    }
    apply(r);
  }
  window.addEventListener('pointerup', e => endDrag(e, false));
  window.addEventListener('pointercancel', e => endDrag(e, true));

  home();
})();
