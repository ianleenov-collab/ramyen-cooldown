// wall, window, shelf, table and pot.
var parts = {};

// ------------------------------------------------------------------ room
parts.wall = function (p) {
  var r = LAYOUT.room;
  p.R(0, 0, W, H, PAL.wall.base);
  for (var x = 0; x < W; x += r.seamGap) p.R(x, 0, 1, TABLE_Y, PAL.wall.seam);
  p.R(0, r.railY, W, 1, PAL.wall.rail);
};
// Night window with a crescent moon (34 x 40), 12-22 redraw in the original colours.
var WINDOW = pix([
  'ffffffffffffffffffffffffffffffffff',
  'ffffffffffffffffffffffffffffffffff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggmmmgggggggggffggggggggggggggff',
  'ffgmmgggggggggggffggggggggggggggff',
  'ffgmmgggggggggggffggggggggggggggff',
  'ffgmmgggggggggggffggggggggggggggff',
  'ffggmmmgggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffffffffffffffffffffffffffffffffff',
  'ffffffffffffffffffffffffffffffffff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffggggggggggggggffggggggggggggggff',
  'ffffffffffffffffffffffffffffffffff',
  'ffffffffffffffffffffffffffffffffff',
  'ffffffffffffffffffffffffffffffffff'
]);
var WINDOW_KEY = { f: PAL.window.frame, g: PAL.window.glass, m: PAL.window.moon };
parts.window = function (p) {
  var w = LAYOUT.room.window;
  p.sprite(WINDOW, WINDOW_KEY, w.x, w.y);
};
// Shelf board with a jar and a mug, 38 wide, standing on LAYOUT.room.shelf. One colour per object.
var SHELF = pix([
  '......llllll..........................',
  '.....llllllll.........................',
  '......jjjjjj..........................',
  '.....jjjjjjjj.........................',
  '.....jjjjjjjj.....uuuuuuuu............',
  '.....jjjjjjjj.....uuuuuuuuuuu.........',
  '.....jjjjjjjj.....uuuuuuuu...u........',
  '.....jjjjjjjj.....uuuuuuuu...u........',
  '.....jjjjjjjj.....uuuuuuuu...u........',
  '.....jjjjjjjj.....uuuuuuuuuuu.........',
  '.....jjjjjjjj.....uuuuuuuu............',
  '......jjjjjj.......uuuuuu.............',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
]);
var SHELF_KEY = { l: PAL.shelf.lid, j: PAL.shelf.jar, u: PAL.shelf.mug, b: PAL.shelf.board };
parts.shelf = function (p) {
  var s = LAYOUT.room.shelf;
  p.sprite(SHELF, SHELF_KEY, s.x, s.y - 12);
};
parts.table = function (p) {
  var c = PAL.table;
  p.R(0, TABLE_Y, W, H - TABLE_Y, c.base);
  p.R(0, TABLE_Y, W, 3, c.edge);
  for (var gy = TABLE_Y + 14; gy < H; gy += 20) p.R(0, gy, W, 1, c.grain);
  // Highlight streaks: free positions, not tied to the grain.
  p.R(30, 250, 18, 1, c.light); p.R(120, 276, 24, 1, c.light); p.R(150, 300, 20, 1, c.light);
};
parts.room = function (p) {
  parts.wall(p); parts.window(p); parts.shelf(p); parts.table(p);
};
parts.tableBit = function (p, t) {
  p.R(t.x, t.y, t.len, 1, PAL.noodle.base); p.R(t.x + 1, t.y + 1, t.len - 1, 1, PAL.noodle.shade);
};

// ------------------------------------------------------------------ pot
var POT = LAYOUT.pot;
parts.potShadow = function (p) {
  p.ellipse(POT.x, POT.bottom + 4, POT.rimRx + 6, 4, PAL.table.shadow);
};
// Pot body (x 34..145 from POT.y), rim and handles from the 12-22 redraw, flat like the
// original pot: light stripe left, base, shade stripe right, no outline. The dents are
// the original ones (parts.potDents) drawn on top.
var POT_BODY_MAP = pix([
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss',
  'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss',
  '.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.',
  '.ssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.',
  '.ssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.',
  '.bbsssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.',
  '.bbblssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssssssss.',
  '.bbblllbssssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssssssssssssssss.',
  '.bbblllbbbbbbsssssssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssssssssssssbbbbssssssss.',
  '..bbblllbbbbbbbbbbssssssssssssssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssssssssssssssssbbbbbbbbssssssss..',
  '..bbblllbbbbbbbbbbbbbbbbbbssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssbbbbbbbbbbbbbbbbssssssss..',
  '..bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssssssssssssssssssssssssssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss..',
  '..bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss..',
  '..bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss..',
  '..bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss..',
  '..bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss..',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '...bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss...',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '.....bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.....',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '.......bbblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss.......',
  '........ssblllbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss........',
  '........ssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssss........',
  '........ssssssssssssssbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbssssssssssssss........',
  '........ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss........',
  '..........ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss..........',
  '..............ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss..............',
  '......................ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss......................'
]);
var RIM_MAP = pix([
  '......................................llllllllllllllllllllllllllllllllllll......................................',
  '..........................llllllllllllllllllllllllllllllllllllllllllllllllllllllllllll..........................',
  '..................llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll..................',
  '.............llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll.............',
  '........llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll........',
  '.....llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll.....',
  '...llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll...',
  '.llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll.',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  'bbbllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllsss',
  '.bbbbllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllssss.',
  '...bbbbbllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllsssss...',
  '.....bbbbbbbbllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllssssssss.....',
  '........bbbbbbbbbbllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllssssssssss........',
  '.............bbbbbbbbbbbbbllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllsssssssssssss.............',
  '..................bbbbbbbbbbbbbbbbbbbbllllllllllllllllllllllllllllllllllllbsssssssssssssssssss..................',
  '..........................bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbsssssssssss..........................',
  '......................................bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb......................................',
  '................................................................................................................'
]);
var POT_HANDLE = pix([
  '.dddd...........',
  'ddddd...........',
  'dddddeeeeeeeeee.',
  'dddtdeeeeeeeeee.',
  'dddtdeeeeeeeeee.',
  'dddtdeeeeeeeeee.',
  'dddddeeeeeeeee..',
  'ddddd.eeeeeeee..',
  '.dddd...........'
]);
var POT_KEY = { d: PAL.pot.dark, e: PAL.pot.dent, s: PAL.pot.shade, b: PAL.pot.base, l: PAL.pot.light, t: PAL.pot.hole };
parts.potBody = function (p) { p.sprite(POT_BODY_MAP, POT_KEY, 34, POT.y); };
parts.potDents = function (p) {
  // Hand-placed dents on the body; not tied to an anchor.
  var c = PAL.pot;
  p.R(52, 262, 10, 4, c.dent); p.R(53, 261, 8, 1, c.dent);
  p.R(100, 274, 12, 5, c.dent); p.R(120, 256, 6, 4, c.dent);
  p.R(70, 281, 8, 3, c.dent); p.R(46, 278, 3, 3, c.dent);
  p.R(54, 262, 3, 1, c.light); p.R(102, 274, 4, 1, c.light);
};
parts.potHandles = function (p) { p.mirrored(POT_HANDLE, POT_KEY, 21, POT.y + 3); };
parts.potRim = function (p) { p.sprite(RIM_MAP, POT_KEY, 34, POT.y - POT.rimRy); };
parts.soup = function (p) {
  p.ellipse(POT.x, POT.y + 1, 52, 7, PAL.soup.base);
  p.ellipse(POT.x, POT.y + 2, 40, 4, PAL.soup.deep);
};
// o.mound: share of noodles left in the soup, 0..1.
parts.noodleMound = function (p, o) {
  var mound = o.mound, c = PAL.noodle;
  var n = Math.round(mound * 34);
  if (mound > 0.02) {
    var mw = 10 + 26 * Math.sqrt(mound), mh = 1 + 4 * mound;
    p.ellipse(POT.x, POT.y, mw, mh, c.base);
    p.ellipse(POT.x, POT.y + 1, Math.max(1, mw - 3), Math.max(1, mh - 2), c.mid);
  }
  for (var i = 0; i < n; i++) {
    var px = POT.x + (hash(i) - 0.5) * 2 * (10 + 32 * Math.sqrt(mound));
    var py = POT.y + (hash(i + 50) - 0.5) * 2 * (1 + 4 * mound);
    var len = 4 + Math.floor(hash(i + 90) * 5);
    p.R(px, py, len, 1, i % 3 ? c.light : c.base);
    p.R(px + 1, py + 1, len - 2, 1, c.dark);
  }
};
// o.mound as above; o.offset pushes the pot back after a cold bite.
parts.pot = function (p, o) {
  o = o || {};
  var offset = o.offset;
  if (offset) {
    // Leave the scrape marks at the old rim, behind the moving pot.
    p.R(72, POT.y - 7, 1, offset, PAL.pot.scrape);
    p.R(91, POT.y - 8, 1, offset, PAL.pot.scrape);
    p.R(109, POT.y - 7, 1, offset, PAL.pot.scrape);
    p.ctx.save();
    p.ctx.translate(0, offset);
  }
  parts.potShadow(p);
  parts.potBody(p);
  parts.potDents(p);
  parts.potHandles(p);
  parts.potRim(p);
  parts.soup(p);
  parts.noodleMound(p, { mound: o.mound || 0 });
  if (offset) p.ctx.restore();
};
