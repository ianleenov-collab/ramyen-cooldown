// body, head, face parts and the table of expressions.
var FA = LAYOUT.face;
function eyeOf(side) { return side < 0 ? FA.eyeL : FA.eyeR; }

// Broad shoulders, neck and chest line, centred on mouth.x. They stay still during the nod.
// Shoulder rows [y, half width] run down to LAYOUT.body.bottom; the widest one is LAYOUT.body.
var SHOULDER_ROWS = [[100, 32], [104, 38], [110, 42]];
parts.shoulders = function (p, o) {
  var s = o.tint, mx = FA.mouth.x, bottom = LAYOUT.body.bottom;
  SHOULDER_ROWS.forEach(function (r) { p.mid(mx, r[1], r[0], bottom - r[0], s.base); });
  p.mid(mx, 21, 86, 18, s.shade);         // neck in the chin's shadow
  p.mid(mx, 21, 97, 7, s.base);
  p.pair(mx, 8, 105, 9, 2, s.shade);      // chest line
};
// White sleeveless undershirt: straps widen into the front panel.
parts.undershirt = function (p) {
  var c = PAL.undershirt, mx = FA.mouth.x;
  p.pair(mx, 21, 99, 9, 23, c.base);
  p.pair(mx, 17, 109, 6, 13, c.base);
  p.pair(mx, 11, 114, 8, 8, c.base);
  p.mid(mx, 11, 117, 5, c.base);
  p.pair(mx, 28, 99, 2, 23, c.shade);     // outer strap edge
};
// Swallow bump on the neck.
parts.gulp = function (p, o) {
  p.ellipse(FA.mouth.x, 96, o.size + 2, o.size, o.tint.base);
};
parts.ears = function (p, o) {
  [FA.earL, FA.earR].forEach(function (ear) {
    p.R(ear.x - 3, ear.y - 5, 6, 11, o.tint.base);
    p.R(ear.x - 1, ear.y - 2, 2, 5, o.tint.shade);
  });
};
// Shaved head as rows [y, half width, height] centred on mouth.x, then the shine.
// Only the crown rows follow FACE.top; the others are fixed heights.
var HEAD_ROWS = (function (top, hw) {
  return [[40, hw, 48], [88, 26, 3], [91, 22, 2], [top + 7, 25, 6], [top + 3, 21, 5], [top, 13, 4],
    [38, 26, 4], [92, 18, 3]];
})(FA.top.y, FA.headHalf);
parts.head = function (p, o) {
  var s = o.tint, mx = FA.mouth.x;
  p.rows(mx, HEAD_ROWS, s.base);
  p.R(mx - 16, 36, 8, 2, s.light);
  p.R(mx - 10, 34, 6, 2, s.light);
};
var CREASE_Y = { flat: 45, raised: 42 };
parts.crease = function (p, o) {
  if (!CREASE_Y[o.look]) return;
  p.R(FA.mouth.x - 10, CREASE_Y[o.look], 20, 2, o.tint.shade);
};
// Puffed cheeks at the head edge.
parts.cheekPuff = function (p, o) {
  var mx = FA.mouth.x, y = FA.mouth.y - 5;
  p.ellipse(mx - FA.headHalf, y, o.size, 9, o.tint.base);
  p.ellipse(mx + FA.headHalf, y, o.size, 9, o.tint.base);
};
parts.nose = function (p, o) {
  var mx = FA.mouth.x, my = FA.mouth.y;
  p.R(mx - 2, my - 15, 4, 5, o.tint.shade);
  p.R(mx - 4, my - 11, 8, 2, o.tint.shade);
};

// Cheek colour under one eye. o: look, side, fx (fx.k sizes the blush).
var CHEEKS = {
  blush: function (p, x, y, o) { p.ellipse(x, y + 13, Math.round(3 + 3 * o.fx.k), 3, PAL.cheek.blush); },
  glow: function (p, x, y, o) { p.ellipse(x, y + 13, Math.round(3 + 3 * o.fx.k) + 2, 4, PAL.cheek.glow); },
  flush: function (p, x, y) { p.R(x - 3, y + 12, 6, 3, PAL.cheek.flush); }
};
parts.cheek = function (p, o) {
  var draw = CHEEKS[o.look];
  if (!draw) return;
  var eye = eyeOf(o.side);
  draw(p, eye.x + o.side * 6, eye.y, o);
};

var ink = PAL.ink;
var BROWS = {
  wide: function (p, x, y) { p.R(x - 6, y - 11, 12, 2, ink); p.R(x - 4, y - 12, 8, 1, ink); },
  raised: function (p, x, y) { p.R(x - 8, y - 13, 16, 3, ink); p.R(x - 5, y - 15, 10, 2, ink); },
  level: function (p, x, y) { p.R(x - 6, y - 7, 12, 3, ink); },
  flat: function (p, x, y) { p.R(x - 6, y - 5, 12, 2, ink); },
  angry: function (p, x, y, side) {
    for (var b = -2; b <= 2; b++) p.R(x + side * b * 4 - 2, y - 5 - b * 2, 4, 4, ink);
  }
};
parts.brow = function (p, o) {
  var eye = eyeOf(o.side);
  BROWS[o.look](p, eye.x, eye.y, o.side);
};

function smileEye(w, tails) {
  return function (p, x, y) {
    p.R(x - w + 1, y, 2 * w - 2, 2, ink);
    p.R(x - w - 1, y + 1, 2, 2, ink); p.R(x + w - 1, y + 1, 2, 2, ink);
    if (tails) { p.R(x - w - 2, y + 3, 2, 1, ink); p.R(x + w, y + 3, 2, 1, ink); }
  };
}
function lineEye(half) {
  return function (p, x, y) { p.R(x - half, y + 1, half * 2, 2, ink); };
}
var EYES = {
  // Default glare; looks down at the pot while picking or holding.
  stare: function (p, x, y, side, o) {
    var down = o.lookDown;
    p.R(x - 6, y, 12, down ? 5 : 4, PAL.white);
    p.R(x - 2 - side, y + (down ? 2 : 0), 4, down ? 3 : 4, ink);
    p.R(x - 7, y - 1, 14, 2, ink);
    p.R(x + side * 5 - 3, y + 6, 6, 1, o.tint.shade);
  },
  wide: function (p, x, y) { p.ellipse(x, y + 1, 8, 8, PAL.white); p.R(x - 1, y, 2, 2, PAL.pupil); },
  squint: function (p, x, y, side) {
    for (var j = -3; j <= 3; j++) p.R(x - 1 + side * (2 * Math.abs(j) - 3), y + j, 3, 2, PAL.pupil);
  },
  smile: smileEye(3, false),
  smileBig: smileEye(5, true),
  droop: function (p, x, y, side) {
    p.R(x - 5, y + 1, 10, 4, PAL.white);
    p.R(x - 6, y, 12, 2, ink); p.R(x - 2 - side, y + 3, 4, 3, ink);
  },
  line: lineEye(3),
  lineLong: lineEye(6),
  clench: function (p, x, y, side) { p.R(x - 5, y + 2, 10, 2, ink); p.R(x - 4 + side * 3, y, 8, 2, ink); }
};
parts.eye = function (p, o) {
  var eye = eyeOf(o.side);
  EYES[o.look](p, eye.x, eye.y, o.side, o);
};

// One half of the mustache. Segments are the right half [dx, dy, w, h]; the left mirrors it.
var MUSTACHE_SEGS = [[1, -8, 9, 4], [8, -7, 6, 4], [13, -5, 3, 6]];
var MUSTACHES = {
  rest: { lift: 0, tilt: 0, droop: 0 },
  up: { lift: -3, tilt: 0, droop: 0 },      // both ends up
  tilt: { lift: 0, tilt: 2, droop: 0 },     // left end up, right end down
  droop: { lift: 0, tilt: 0, droop: 4 }     // ends hang down
};
parts.mustache = function (p, o) {
  var m = MUSTACHES[o.look], side = o.side, mx = FA.mouth.x, my = FA.mouth.y;
  var lift = m.lift + m.tilt * side, droop = m.droop;
  var sg = MUSTACHE_SEGS;
  function x(s) { return side > 0 ? mx + s[0] : mx - s[0] - s[2]; }
  p.R(x(sg[0]), my + sg[0][1] + lift, sg[0][2], sg[0][3], ink);
  p.R(x(sg[1]), my + sg[1][1] + lift + droop / 2, sg[1][2], sg[1][3], ink);
  p.R(x(sg[2]), my + sg[2][1] + lift + droop, sg[2][2], sg[2][3] + droop, ink);
};

function oMouth(rx) {
  return function (p, mx, my) {
    p.ellipse(mx, my, rx, 4, PAL.mouth.base);
    p.R(mx - 2, my - 2, 4, 1, PAL.white);
  };
}
function grinMouth(small, big) {
  return function (p, mx, my, o) {
    var M = PAL.mouth.base, width = o.fx.k >= 1 ? big : small;
    if (width >= 8) {
      p.R(mx - width, my - 3, width * 2, 3, M);
      p.R(mx - width + 2, my, width * 2 - 4, 3, M);
      p.R(mx - width + 4, my + 3, width * 2 - 8, 2, M);
      p.R(mx - width + 2, my - 3, width * 2 - 4, 2, PAL.white);
      p.R(mx - 4, my + 2, 8, 2, PAL.tongue.grin);
    } else {
      p.R(mx - 4, my, 8, 2, M);
      p.R(mx - 6, my - 2, 2, 2, M); p.R(mx + 4, my - 2, 2, 2, M);
    }
  };
}
var MOUTHS = {
  frown: function (p, mx, my, o) {
    p.R(mx - 8, my - 1, 16, 3, PAL.mouth.base);
    p.pair(mx, 8, my + 1, 3, 3, PAL.mouth.base);
    p.R(mx - 5, my + 6, 10, 2, o.tint.shade);
  },
  pucker: function (p, mx, my) {
    var M = PAL.mouth.base;
    p.R(mx - 3, my - 3, 6, 6, M); p.R(mx - 2, my - 4, 4, 1, M); p.R(mx - 2, my + 3, 4, 1, M);
    p.R(mx - 2, my - 2, 4, 4, PAL.mouth.deep);
  },
  open: function (p, mx, my) {
    var M = PAL.mouth.base;
    p.R(mx - 6, my - 3, 12, 9, M); p.R(mx - 5, my - 4, 10, 1, M);
    p.R(mx - 5, my - 3, 10, 2, PAL.white); p.R(mx - 3, my + 2, 6, 3, PAL.tongue.open);
  },
  // Opens and closes ten times a second.
  chew: function (p, mx, my, o) {
    var M = PAL.mouth.base;
    if (Math.floor(o.t * 10) % 2) { p.R(mx - 5, my - 2, 10, 4, M); p.R(mx - 4, my - 2, 8, 1, PAL.white); }
    else p.R(mx - 4, my, 8, 2, M);
  },
  pant: function (p, mx, my, o) {
    var h = o.fx.pant ? 3 : 6, mouthY = my + (o.fx.pant ? 0 : 1);
    p.ellipse(mx, mouthY, 9, h, PAL.mouth.base);
    p.R(mx - 5, mouthY - h + 1, 10, 2, PAL.white);
    p.ellipse(mx, mouthY + h, 5, 4, PAL.tongue.base); p.R(mx, mouthY + h, 1, 3, PAL.tongue.shade);
  },
  scream: function (p, mx, my) {
    p.ellipse(mx, my + 1, 6, 6, PAL.mouth.base); p.ellipse(mx, my + 4, 4, 2, PAL.tongue.base);
  },
  oSmall: oMouth(3),
  o: oMouth(4),
  grin: grinMouth(5, 8),
  grinBig: grinMouth(10, 12),
  chewSlow: function (p, mx, my, o) {
    var M = PAL.mouth.base;
    p.R(mx - 5, my - o.fx.chew, 9, 2 + o.fx.chew, M); p.R(mx + 4, my - 1, 2, 2, M);
  },
  flat: function (p, mx, my, o) {
    var M = PAL.mouth.base;
    p.R(mx - 5, my - 1, 10, 2 + o.fx.chew, M);
    p.R(mx - 7, my + 1, 2, 2, M); p.R(mx + 5, my + 1, 2, 2, M);
  },
  line: function (p, mx, my) { p.R(mx - 8, my, 16, 2, ink); }
};
parts.mouth = function (p, o) {
  MOUTHS[o.look](p, FA.mouth.x, FA.mouth.y, o);
};

// ------------------------------------------------------------------ face table
// mode -> part variants and tint. A pair [left, right] gives each side its own variant.
// puff: cheek puff size, a number or { base, perK } scaled by fx.k.
var FACES = {
  idle: { family: 'base', tint: 'base', crease: 'flat', cheeks: null, brow: 'angry', eyes: 'stare', mustache: 'rest', mouth: 'frown' },
  open: { family: 'base', tint: 'base', crease: 'flat', cheeks: null, brow: 'angry', eyes: 'stare', mustache: 'rest', mouth: 'open' },
  blow: { family: 'base', tint: 'base', crease: 'flat', cheeks: null, brow: 'angry', eyes: 'stare', mustache: 'rest', mouth: 'pucker', puff: 6 },
  chew: { family: 'base', tint: 'base', crease: 'flat', cheeks: null, brow: 'angry', eyes: 'stare', mustache: 'rest', mouth: 'chew' },
  hot1: { family: 'hot', tint: 'base', crease: 'flat', cheeks: null, brow: 'angry', eyes: ['squint', 'stare'], mustache: 'rest', mouth: 'oSmall' },
  hot2: { family: 'hot', tint: 'hot2', crease: 'flat', cheeks: 'blush', brow: 'angry', eyes: 'squint', mustache: 'rest', mouth: 'o' },
  hot3: { family: 'hot', tint: 'hot3', crease: 'raised', cheeks: 'flush', brow: 'angry', eyes: 'clench', mustache: 'rest', mouth: 'pant' },
  // Until the red flood reaches the face (fx.red false), hot4 keeps the normal skin.
  hot4: { family: 'hot', tint: 'hot4', crease: 'raised', cheeks: 'flush', brow: 'wide', eyes: 'wide', mustache: 'rest', mouth: 'scream',
    beforeFlood: { tint: 'base', crease: 'flat', cheeks: null } },
  good: { family: 'good', tint: 'base', crease: null, cheeks: 'blush', brow: 'level', eyes: 'smile', mustache: 'rest', mouth: 'grin' },
  perfect: { family: 'good', tint: 'base', crease: null, cheeks: 'glow', brow: 'level', eyes: 'smileBig', mustache: 'up', mouth: 'grinBig',
    puff: { base: 3, perK: 3 } },
  cool1: { family: 'cool', tint: 'base', crease: 'flat', cheeks: null, brow: ['raised', 'angry'], eyes: 'stare', mustache: 'tilt', mouth: 'chewSlow' },
  cool2: { family: 'cool', tint: 'base', crease: 'flat', cheeks: null, brow: 'level', eyes: 'line', mustache: 'droop', mouth: 'flat' },
  cool3: { family: 'cool', tint: 'cool3', crease: 'flat', cheeks: null, brow: 'flat', eyes: 'droop', mustache: 'rest', mouth: 'flat' },
  cool4: { family: 'cool', tint: 'cool4', crease: 'flat', cheeks: null, brow: 'flat', eyes: 'lineLong', mustache: 'rest', mouth: 'line' }
};
// Hidden-heat bite: the first beat freezes the eyes wide on any face.
var STARTLED = { brow: 'wide', eyes: 'wide' };

function sideOf(v, i) { return Array.isArray(v) ? v[i] : v; }
function faceLook(mode, fx) {
  var look = FACES[mode] || FACES.idle;
  if (look.beforeFlood && !(fx && fx.red)) look = Object.assign({}, look, look.beforeFlood);
  if (fx && fx.startled) look = Object.assign({}, look, STARTLED);
  return look;
}
function puffSize(puff, fx) {
  if (typeof puff === 'number') return puff;
  if (puff) return Math.round(puff.base + puff.perK * fx.k);
  return fx && fx.bulge;
}

// o: t (seconds, for chewing), fx (reaction pose or null), lookDown, fig (figure() or null).
parts.face = function (p, mode, o) {
  o = o || {};
  var fx = o.fx || null, fig = o.fig || null;
  var hp = fig ? scaledPen(p, fig.head) : p, bp = fig ? scaledPen(p, fig.body) : p;
  var look = faceLook(mode, fx), tint = TINT[look.tint];
  var po = { tint: tint, fx: fx, t: o.t || 0, lookDown: !!o.lookDown };
  parts.shoulders(bp, po);
  parts.undershirt(bp, po);
  if (fx && fx.gulp) parts.gulp(bp, { size: fx.gulp, tint: tint });
  p.ctx.save();
  p.ctx.translate(0, fx ? fx.dy : 0);
  parts.ears(hp, po);
  parts.head(hp, po);
  parts.crease(hp, { look: look.crease, tint: tint });
  var puff = puffSize(look.puff, fx);
  if (puff) parts.cheekPuff(hp, { size: puff, tint: tint });
  parts.nose(hp, po);
  for (var i = 0; i < 2; i++) {
    var side = i ? 1 : -1;
    parts.cheek(hp, { look: sideOf(look.cheeks, i), side: side, fx: fx });
    parts.brow(hp, { look: sideOf(look.brow, i), side: side });
    parts.eye(hp, { look: sideOf(look.eyes, i), side: side, tint: tint, lookDown: po.lookDown });
    parts.mustache(hp, { look: look.mustache, side: side });
  }
  parts.mouth(hp, { look: look.mouth, tint: tint, fx: fx, t: po.t });
  p.ctx.restore();
};

// Reaction face. While fx.flood is between 0 and 1 the red skin rises from the shoulders.
parts.reactionFace = function (p, fx, o) {
  var fig = o.fig || null;
  parts.face(p, fx.mode, { t: o.t, fx: fx, lookDown: o.lookDown, fig: fig });
  if (fx.flood > 0 && fx.flood < 1) {
    var B = LAYOUT.body;
    var bottom = fig ? figY(fig.body, B.bottom) : B.bottom, top = fig ? figY(fig.head, FA.top.y) : FA.top.y;
    var height = Math.round((bottom - top) * fx.flood);
    p.ctx.save();
    p.ctx.beginPath();
    p.ctx.rect(fig ? 0 : B.x, bottom - height, fig ? W : B.w, height);
    p.ctx.clip();
    parts.face(p, fx.mode, { t: 0, fx: Object.assign({}, fx, { red: true }), lookDown: o.lookDown, fig: fig });
    p.ctx.restore();
  }
};
