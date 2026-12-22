// the four start panels (80x68), drawn at their own size.
// Comic room and pots drawn at panel size (12-22 redraw), flat like the stage parts.
var CO = LAYOUT.comic;
parts.comicRoom = function (p, o) {
  var y = o.horizon, c = PAL.table;
  p.R(0, 0, CO.w, Math.min(y, CO.h), PAL.wall.base);
  CO.seams.forEach(function (x) { p.R(x, 0, 1, Math.min(y, CO.h), PAL.wall.seam); });
  if (y < CO.h) {
    p.R(0, y, CO.w, CO.h - y, c.base);
    p.R(0, y, CO.w, 3, c.edge);
    if (y + 14 < CO.h) p.R(0, y + 14, CO.w, 1, c.grain);
  }
  parts.comicWindow(p, { x: CO.window.dx, y: y + CO.window.dy });
  parts.comicShelf(p, { x: CO.shelf.dx, y: y + CO.shelf.dy });
};
var COMIC_WINDOW = pix([
  'fffffffffffffffff',
  'fgggggggfgggggggf',
  'fggmmgggfgggggggf',
  'fgmmggggfgggggggf',
  'fgmmggggfgggggggf',
  'fggmmgggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fffffffffffffffff',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fgggggggfgggggggf',
  'fffffffffffffffff',
  'fffffffffffffffff',
  'fffffffffffffffff'
]);
parts.comicWindow = function (p, o) { p.sprite(COMIC_WINDOW, WINDOW_KEY, o.x, o.y); };
var COMIC_SHELF = pix([
  '..ll...............',
  '.jjjj..............',
  '.jjjj....uuu.......',
  '.jjjj....uuuu......',
  '.jjjj....uuu.u.....',
  '..jj.....uuuu......',
  'bbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbb'
]);
parts.comicShelf = function (p, o) { p.sprite(COMIC_SHELF, SHELF_KEY, o.x, o.y); };
var CPOT = { body: pix([
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss',
  'bsbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss',
  '.ssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss.',
  '.ssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.',
  '.bbllsssssssssssbbbbbbbbbbbbbbbbbbbbbbbbsssssssssssssss.',
  '.bbllbbbbssssssssssssssssssssssssssssssssssssssbbbsssss.',
  '.bbllbbbbbbbbbbbssssssssssssssssssssssssbbbbbbbbbbsssss.',
  '.bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss.',
  '.bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss.',
  '..bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss..',
  '..bbllbblbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss..',
  '..bbllbbbbsbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss..',
  '..bbllbbbssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss..',
  '..bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss..',
  '..bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss..',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '...bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss...',
  '....bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss....',
  '....bbllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss....',
  '....ssslbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssss....',
  '....sssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssssss....',
  '.....ssssssssssssssssssssssssssssssssssssssssssssss.....',
  '.......ssssssssssssssssssssssssssssssssssssssssss.......',
  '...........ssssssssssssssssssssssssssssssssss...........'
]), rim: pix([
  '................llllllllllllllllllllllll................',
  '.........llllllllllllllllllllllllllllllllllllll.........',
  '.....llllllllllllllllllllllllllllllllllllllllllllll.....',
  '..llllllllllllllllllllllllllllllllllllllllllllllllllll..',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  '..llllllllllllllllllllllllllllllllllllllllllllllllllll..',
  '.....llllllllllllllllllllllllllllllllllllllllllllll.....',
  '.........llllllllllllllllllllllllllllllllllllll.........',
  '................llllllllllllllllllllllll................',
  '........................................................'
]), handle: pix([
  '.ddd...',
  'ddddeee',
  'dtddeee',
  'dtddeee',
  'ddddeee',
  '.ddd...'
]) };
var FPOT = { body: pix([
  'bbbbbbbbbbbbbbbbbbbbbbbbbsss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbsss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbsss',
  'bsssssbbbbbbbbbbbbbbbbssssss',
  '.ssssssssssssssssssssssssss.',
  '.llbbbssssssssssssssssbbsss.',
  '.llbbbbbbbbbbbbbbbbbbbbbsss.',
  '.llbbbbbbbbbbbbbbbbbbbbbsss.',
  '.llbbbbbbbbbbbbbbbbbbbbbsss.',
  '.llbbbbbbbbbbbbbbbbbbbbbsss.',
  '..llbbbbbbbbbbbbbbbbbbbsss..',
  '..llbbbbbbbbbbbbbbbbbbbsss..',
  '..llbbbbbbbbbbbbbbbbbbbsss..',
  '..ssssssssssssssssssssssss..',
  '...ssssssssssssssssssssss...'
]), rim: pix([
  '......llllllllllllllll......',
  '.llllllllllllllllllllllllll.',
  'llllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllll',
  '.llllllllllllllllllllllllll.',
  '......llllllllllllllll......',
  '............................'
]), handle: pix([
  'ddd.',
  'dtdd',
  'ddd.'
]) };
var NOODLE_KEY = { o: PAL.noodle.base, O: PAL.noodle.light, n: PAL.noodle.dark, r: PAL.soup.base, R: PAL.soup.deep };
var CPOT_TOP = pix([
  '.....rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr.....',
  '..rrrooOOOOoooooOOOoooonnooooOOOOooooonnnoooorrr..',
  '.rroooOOOooonnnoooOOOOOoooonnnoooOOOOooonnooooorr.',
  '.rroonnnooooOOOOooonnnooooOOOooonnnoooOOoooooorrr.',
  '..rrroooooOOoooonnnoooooOOOooooonnoooooooorrrRRr..',
  '.....rrrrRRRRRRrrrrrrrrrrrrrrrrrrrrRRRRRRrrrr.....'
]);
var FPOT_TOP = pix([
  '..rrrrrrrrrrrrrrrrrrrr..',
  'rrooOOoonnooOOoonnooOOrr',
  '..rrRRrrrrrrrrrrrrRRrr..'
]);
// Small pots drawn at their own size; o.close picks the close-up (panel 2) or the far one.
parts.comicPot = function (p, o) {
  var r = o.close ? CO.potClose : CO.potFar, x = r.dx, y = o.horizon + r.dy, c = PAL.table.shadow;
  if (o.close) {
    p.ellipse(x + 34, y + 34, 31, 2, c);
    p.sprite(CPOT.body, POT_KEY, x + 6, y + 5);
    p.mirrored(CPOT.handle, POT_KEY, x, y + 6, x + 34);
    p.sprite(CPOT.rim, POT_KEY, x + 6, y);
    p.sprite(CPOT_TOP, NOODLE_KEY, x + 9, y + 3);
  } else {
    p.ellipse(x + 17, y + 17, 15, 1, c);
    p.sprite(FPOT.body, POT_KEY, x + 3, y + 3);
    p.mirrored(FPOT.handle, POT_KEY, x, y + 3, x + 17);
    p.sprite(FPOT.rim, POT_KEY, x + 3, y + 1);
    p.sprite(FPOT_TOP, NOODLE_KEY, x + 5, y + 2);
  }
};


// ------------------------------------------------------------------ comic people (80x68 panel space)
// Small boss at the table, mirrored around LAYOUT.comic.boss.x.
parts.miniBoss = function (p) {
  var s = PAL.skin, cx = LAYOUT.comic.boss.x, R = p.R;
  p.mid(cx, 7, 35, 6, s.shade);                                        // neck
  p.rows(cx, [[40, 10, 8], [42, 13, 6], [44, 14, 4]], s.base);         // shoulders
  p.pair(cx, 6, 39, 3, 9, PAL.white); p.mid(cx, 7, 44, 4, PAL.white);  // undershirt
  p.mid(cx, 5, 44, 2, s.base);
  p.rows(cx, [[16, 4, 1], [17, 7, 2], [18, 8, 2], [20, 9, 16], [36, 7, 1], [37, 5, 1]], s.base);  // head
  R(cx - 6, 19, 3, 1, s.light); R(cx - 4, 18, 2, 1, s.light);
  p.mid(cx, 3, 21, 1, s.shade); p.mid(cx, 1, 28, 2, s.shade);          // crease, nose
  for (var side of [-1, 1]) {
    R(cx - 1 + 10 * side, 26, 2, 4, s.base);
    for (var i = 0; i < 3; i++) R(cx - 1 + (3 + 2 * i) * side, 25 - i, 2, 2, ink);
    R(cx - 2 + 4 * side, 27, 4, 1, PAL.white); R(cx - 1 + 4 * side, 27, 2, 1, ink);
    R(cx - 2 + 3 * side, 30, 4, 2, ink); R(cx - 1 + 5 * side, 31, 2, 2, ink);
  }
  p.mid(cx, 3, 33, 1, PAL.mouth.base); p.mid(cx, 2, 35, 1, s.shade);  // mouth, chin
};

// A junior at the left or right edge; o.serving holds the bowl out.
parts.junior = function (p, o) {
  var left = o.left, serving = o.serving, R = p.R, ctx = p.ctx;
  var s = PAL.skin, hair = PAL.junior.hair, shirt = PAL.junior.shirt;
  var top = left ? 18 : 23;
  var y = top + (serving ? 2 : 0);
  ctx.save();
  if (!left) { ctx.translate(LAYOUT.comic.w, 0); ctx.scale(-1, 1); }
  if (!serving) ctx.translate(3, 0);
  // Shoulders, collar and a short crop. Both faces turn toward the centre.
  R(6, top + 18, 14, 2, shirt);
  R(4, top + 20, 18, 28 - top, shirt);
  R(10, top + 15, 7, 4, s.shade); R(12, top + 19, 4, 1, s.shade);
  R(7, y + 4, 14, 11, s.base); R(10, y + 15, 10, 2, s.base);
  R(6, y + 2, 15, 5, hair); R(8, y, 11, 3, hair);
  R(6, y + 6, 5, 5, hair); R(11, y + 6, 3, 2, hair);
  R(8, y + 2, left ? 5 : 8, 1, shirt);
  R(6, y + 10, 3, 3, s.base); R(7, y + 11, 1, 1, s.shade);
  for (var eye of [11, 17]) {
    R(eye, y + 8, 4, 1, ink);
    R(eye, y + 9, 4, serving ? 2 : 4, PAL.white);
    R(eye + 2, y + (serving ? 10 : 9), 2, serving ? 1 : 2, PAL.pupil);
  }
  R(15, y + 14, 4, left ? 2 : 1, PAL.mouth.base);
  if (serving) {
    R(9, 44, 7, 6, shirt); R(12, 48, 6, 4, shirt);
    R(13, 46, 6, 2, hair); R(16, 48, 3, 3, hair);
    R(18, 48, 6, 4, s.base); R(22, 47, 4, 2, s.base); R(21, 51, 5, 2, s.shade);
    R(22, 51, 4, 1, s.base);
  }
  ctx.restore();
};

// A fixed still, identical for both bowls and independent of live heat.
parts.comicSteam = function (p, o) {
  var close = o.close;
  for (var i = 0; i < (close ? 36 : 12); i++) {
    var age = hash(i + 42);
    var x = 40 + (hash(i + 3) - 0.5) * (close ? 44 : 22);
    var y = close ? 31 - age * 27 : 45 - age * 10;
    var size = (close ? 2 : 1) + (age > 0.5 ? 1 : 0);
    p.ctx.globalAlpha = 0.28 * (1 - age);
    p.R(x, y, size, size, PAL.steam.base);
  }
  p.ctx.globalAlpha = 1;
};
