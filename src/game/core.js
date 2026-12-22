// rules of the round, timing, and the one state object G.
var M = window.RamenModel;
var PARAMS = M.PARAMS;
var TOP_SCORE = PARAMS.bites * PARAMS.points.hot.good;
var STRAND = 0.006;               // this much lost noodle shows as one falling strand
// Scene times in seconds. Springs use stiffness and damping, in art pixels.
const MOTION = {
  grip: 0.10, release: 0.15, trail: 0.15, guard: 0.20,
  tipRate: 14, twirlRate: 10, loosenHz: 2.5,
  lift: { k: 160, d: 11, vy: -200 }, hold: { k: 520, d: 36 },
  // Long throws can cross the anchor a third time with the lift damping.
  return: { k: 160, d: 14 }, sway: { k: 90, d: 6 },
  maxStep: 10.5, idle: { x: 1.7, y: 2.3, amount: 0.8 },
  fall: 260, splash: 300, splashTime: 0.25,
  potLife: [1, 1.8], surfaceLife: [0.8, 1.5], coreLife: [1, 1.7],
  card: 0.35, next: 0.7, reaction: 0.35, burst: 0.55,
  shake: 0.3, extraShake: 0.2, startled: 0.08, flood: 0.12,
  chew: 0.42, chewEnd: 1.4, chewAgain: 0.65, setDown: 0.4,
  slowLay: 0.2, fastLay: 0.1, potSlide: 0.18,
  open: 0.14, bulge: 0.15, gulp: 0.12, nod: 0.36,
  pant: 0.2, pantEnd: 0.6, pantOpen: 0.13
};
var Art = window.RamenArt, PAL = Art.PAL, L = Art.LAYOUT, parts = Art.parts;
var UI = PAL.ui, W = L.W, H = L.H;
// What the juniors say before a bite.
const ORDERS = {
  hot: '뜨겁게',
  cool: '식혀서'
};
function bandText(order) { return M.bandOf(order).join('~') + '°C'; }
// Text and sign show the temperature. Points, cells and bar show the score:
// gold for a full bite, plain for 1, grey for 0.
const TONE = {
  burn: { ink: 'hot', sign: 'flame' },
  good: { ink: 'warm' },
  ok:   { ink: 'text' },
  cool: { ink: 'cool' },
  cold: { ink: 'cold', sign: 'snow' },
  lost: { ink: 'secondary' }
};
function pointInk(bite) {
  return bite.verdict === 'burn' ? 'hot' : bite.points === 3 ? 'primary' : bite.points ? 'text' : 'secondary';
}
// The boss is drawn 1.25 times larger and 45 px lower than his face parts are written
// (owner's pick, 12-22). The mouth, the hold point and the blow zone move with him.
var FIG_SIZE = 1.25, FIG_OFF = 45;
var FIG = Art.figure(FIG_SIZE, L.face.top.y + FIG_OFF);
var MOUTH = Art.figurePoint(FIG, L.mouth);
MOUTH.r = L.mouth.r;
var HOLD = { x: L.hold.x + MOUTH.x - L.mouth.x, y: Math.min(L.hold.y + MOUTH.y - L.mouth.y, 191) };
var BLOW_TOP = L.blowZone.top + MOUTH.y - L.mouth.y;
var POT_Y = L.potY;

function $(id) { return document.getElementById(id); }
var stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
var stagePen = Art.pen(ctx);
var reduceMotion = false;
try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}


function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function rnd(a, b) { return a + (b - a) * Math.random(); }

// ------------------------------------------------------------------ state
var G = {
  phase: 'start',        // start | pick | hold | reveal | ending | result
  bowl: null, seed: 0, history: {},
  firstBowl: true,       // hints and labels show until one bowl is finished
  t: 0,
  bundle: { x: HOLD.x, y: POT_Y, vx: 0, vy: 0 },
  sway: { x: 0, v: 0, cycle: 0 },
  fingers: new Map(), pickId: null, autoLift: false, finishId: null, guardUntil: 0,
  dragId: null, dragActive: false, dragX: 0, dragY: 0, prevX: 0, grip: null,
  dragSince: 0, dragTrail: [], keySince: 0, back: null, lifting: false,
  eatFromY: HOLD.y, swingDir: 0, swingTravel: 0, swingPeak: 0, lastShakeT: -1,
  blowIds: {}, blowCount: 0, space: false, kbDown: false,
  shakeSm: 0,
  tipX: L.tipStart.x, tipY: L.tipStart.y,
  twirlA: 0,
  res: null, fx: null, revealT: 0, cardShown: false,
  ending: null,          // see startEnding
  resultSince: 0,        // when the result came up, in page time
  faceMode: 'idle',
  shakeT: 0,
  particles: [], falls: [], splashes: [], tableBits: [], beats: [],
  acc: { surf: 0, inner: 0, pot: 0 },
  dropAcc: 0, dropSide: 1,
  paused: false
};
