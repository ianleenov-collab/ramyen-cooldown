// What is heard, seen and felt at one moment of the ending, kept together so they stay in step.
// drops: soup that flies off the rim. knock: strokes beside a hit. breath: puffs from the mouth.
// push: art pixels the picture jumps down. buzz: milliseconds, see Buzz.
const BEATS = {
  raise: { sound: 'scrape', buzz: 12 },
  slosh: { sound: 'slosh', drops: 8 },
  gulp:  { sound: 'gulp', drops: 4, buzz: 15 },
  table: { sound: 'thud', drops: 6, push: 4, buzz: 28 },
  toss:  { sound: 'toss', drops: 10 },
  fall:  { sound: 'fall' },
  head:  { sound: 'head', knock: true, push: 8, buzz: 50 },
  drip:  { sound: 'drip' },
  sigh:  { sound: 'relief', breath: true },
  fail:  { sound: 'fail' },
  sink:  { push: 2, buzz: 20 },
  peek:  { sound: 'peek' }
};

// step: which gulp. y: height of the rim. The third gulp sounds higher and spills more than the first.
function playBeat(name, step, y) {
  const beat = BEATS[name];
  if (beat.sound) Snd.play(beat.sound, { step });
  if (beat.buzz) Buzz.hit(beat.buzz);
  G.beats.push({ beat, y, age: 0 });
  for (let i = 0; i < (beat.drops || 0) * step; i++) {
    const side = i % 2 ? 1 : -1;
    G.splashes.push({ x: L.pot.x + side * rnd(38, 54), y, vx: side * rnd(6, 34), vy: rnd(-70, -25), life: 0, max: rnd(0.4, 0.65),
      size: 2, col: i % 3 ? PAL.soup.base : PAL.soup.deep });
  }
}

function updateBeats(dt) {
  G.beats.forEach((b) => { b.age += dt; });
  G.beats = G.beats.filter((b) => b.age < 1);
}

// A hit pushes the picture down once; it comes back in smaller steps.
function beatPush() {
  if (Buzz.still()) return 0;
  return G.beats.reduce((sum, b) => sum + (b.beat.push || 0) * ([1, -0.5, 0.25][Math.floor(b.age / 0.035)] || 0), 0);
}

function drawBeats(p) {
  for (const { beat, y, age } of G.beats) {
    if (beat.knock) parts.knock(p, { x: L.pot.x, y, half: L.pot.rimRx + 12, age, size: 6 });
    if (beat.breath) for (const side of [-1, 1]) {
      parts.puff(p, { age: age * 0.7, x: MOUTH.x + side * 9, y: MOUTH.y + 9, dx: side * 26, dy: 9, count: 18, spread: 8 });
    }
  }
  for (const s of G.splashes) parts.splash(p, s);
}
