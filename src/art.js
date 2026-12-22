/*
 * art.js - pixel parts for the ramen game. The original art with the 12-22 choices:
 * pot body, rim and handles, the night window, the shelf props, the noodles in the pot,
 * the chopsticks, the winding and lifted noodles and the comic room are the redrawn
 * parts (art_fine.js) in the original colours and flat look: no outlines, no lit
 * edges, no more tones per material than the original. The boss can be drawn bigger
 * by geometry (figure()).
 */
(function (root) {
  'use strict';

  // ------------------------------------------------------------------ palette
  // Every canvas colour is written once here. Ramps run dark -> light.
  // A role that reuses another role's colour points at it instead of repeating the code.
  var PAL = {};
  PAL.ink = '#2b2118';                                   // brows, mustache, eye lines
  PAL.white = '#ffffff';
  PAL.pupil = '#222222';
  PAL.skin = { shade: '#d9a77c', base: '#f2c9a0', light: '#ffe7c8' };
  PAL.mouth = { deep: '#3a0f0f', base: '#7a2a2a' };
  PAL.tongue = { shade: '#e0506a', base: '#ff7f95', open: '#e57a8a', grin: '#ff8490' };
  PAL.cheek = { blush: '#f47e79', glow: '#fa6672', flush: '#ff9480' };
  PAL.undershirt = { shade: '#ccd9df', base: PAL.white };
  PAL.night = { deep: '#101a28', dark: '#1a2430' };
  PAL.wall = { base: '#22303f', seam: '#273748', rail: '#2a3b4d' };
  PAL.window = { glass: PAL.night.deep, frame: PAL.night.dark, moon: '#e8e4c8' };
  PAL.table = { shadow: '#4a2c18', edge: '#5c3520', grain: '#6b3f23', base: '#7a4a2b', light: '#8c5b38' };
  PAL.shelf = { board: PAL.table.edge, jar: PAL.mouth.base, lid: PAL.table.edge, mug: PAL.table.grain };
  PAL.pot = { dark: '#8a6420', dent: '#b8862a', shade: '#c99a30', base: '#e0b43c', light: '#f3d46a',
    hole: PAL.table.edge, scrape: PAL.table.edge };
  PAL.soup = { deep: '#b04522', base: '#c9542b' };
  PAL.noodle = { dark: '#c4922f', shade: '#d9a93f', mid: '#e8c050', base: '#f6d36b', light: '#fbe59a' };
  PAL.chopstick = { shade: '#a07a50', base: '#c69c6d', light: '#d3ab7c' };
  PAL.steam = { base: '#f4f8ff', core: PAL.white };
  PAL.wind = { shade: '#cfe0f5', base: '#e9f2ff' };
  PAL.zone = { idle: PAL.white, active: '#ffd24a' };
  PAL.drop = { base: '#9fd3ff', glint: PAL.white };
  PAL.puff = { base: PAL.white, sigh: '#a5a6aa' };
  PAL.sparkle = { warm: '#ffea85', white: PAL.white };
  PAL.junior = { hair: PAL.night.deep, shirt: PAL.night.dark };

  // Face colour per mode: a swap of the whole skin ramp, not a separate drawing.
  var RED_SHINE = '#ff9583';                              // head shine on a red face
  var TINT = {
    base: PAL.skin,
    hot2: { shade: '#d68a6a', base: '#ffa69b', light: PAL.skin.light },
    hot3: { shade: '#c9402f', base: '#e8604c', light: RED_SHINE },
    hot4: { shade: '#ba3124', base: '#fa493d', light: RED_SHINE },
    cool3: { shade: '#99ae9c', base: '#c4d2bf', light: PAL.skin.light },
    cool4: { shade: '#b8b6b2', base: '#d6d4cf', light: PAL.skin.light }
  };

  PAL.steam.rim = '#7f93ab';
  // Keys also name the CSS properties used by the interface.
  PAL.ui = {
    panel: '#141b24', 'panel-2': '#283440', line: '#c9b38c',
    text: '#fff4dc', secondary: '#e3d4ba', primary: PAL.pot.base,
    'primary-depth': PAL.pot.dark, 'secondary-depth': '#5e4f3e',
    hot: TINT.hot3.base, 'hot-fill': PAL.soup.deep,
    cool: '#6fa3c7', 'cool-fill': '#47789e', 'cool-depth': '#2f6590',
    wall: PAL.wall.base, table: PAL.table.base
  };

  // ------------------------------------------------------------------ layout
  var W = 180, H = 320;
  // Back edge of the table, at his chest: the bust (size 1.25, 30 px down) ends on it, so he
  // sits behind the table without a drawn torso (12-22). TABLE_Y_OLD keeps the old props in place.
  var TABLE_Y = 175, TABLE_Y_OLD = 222;
  var POT_Y = 238;                  // soup surface centre
  var MOUTH = { x: 90, y: 80, r: 34 };
  var HOLD = { x: 90, y: 150 };
  var LAYOUT = {
    W: W, H: H, cx: W / 2,
    tableY: TABLE_Y,
    potY: POT_Y,
    mouth: MOUTH,
    face: {
      eyeL: { x: 77, y: 58 }, eyeR: { x: 103, y: 58 }, mouth: MOUTH,
      earL: { x: 60, y: 65 }, earR: { x: 120, y: 65 }, top: { x: 90, y: 29 },
      headHalf: 28                   // head spans mouth.x +/- 28 (62..118)
    },
    // Shoulder box. The hot4 flush rises inside it.
    body: { x: 48, w: 84, bottom: 122 },
    hold: HOLD,
    pot: { x: W / 2, y: POT_Y, bottom: 294, rimRx: 56, rimRy: 9, baseRx: 48 },
    // Input and play anchors.
    rest: { x: 124, y: TABLE_Y_OLD + 4 },           // chopstick tips while not winding
    tipStart: { x: 118, y: TABLE_Y_OLD + 6 },       // first frame only; not on any anchor
    pickTip: { x: HOLD.x, y: POT_Y - 2 },       // tips while winding
    liftStart: { x: HOLD.x + 4, y: POT_Y - 6 }, // bundle as it leaves the soup
    downLimit: 4,                               // travel below the hold point
    dragMargin: 6,                              // bundle stays this far inside the canvas
    openPad: 8,                                // mouth opens within mouth.r + this
    // Steam spawned over the soup (pot rim inner part).
    potSteam: { x0: 52, x1: 128, y0: POT_Y - 6, y1: POT_Y + 2 },
    // Blowing pushes steam down between these heights. 252 is not tied to an anchor.
    blowZone: { top: MOUTH.y + 10, bottom: 252 },
    // Fallen noodles land in front of the pot or beside it (sides mirror around W/2).
    fall: {
      front: { x0: 44, x1: 136, y0: 301, y1: 316 },
      left: { x0: 4, x1: 28 }, right: { x0: 152, x1: 176 },
      side: { y0: 244, y1: 314 }
    },
    // Reaction bits are clipped to this box; the card crops a slightly taller one.
    faceClip: { x: 40, y: 20, w: 100, h: 95 },
    cardCrop: { x: 40, y: 20, w: 100, h: 106 },
    room: {
      seamGap: 30, railY: 150,
      window: { x: 8, y: 50, w: 34, h: 40 },
      shelf: { x: 138, y: 112, w: 38 }
    },
    sticks: {
      // Held: [tip dx, end dx, end dy] for each stick, ends trail to the lower right.
      held: [[-1, 56, 130], [1, 66, 126]],
      fan: [20, 160],
      // Laid on the table right of the pot: [x0, y0, x1, y1].
      laid: [[151, 260, 170, 307], [156, 258, 175, 305]]
    },
    comic: {
      w: 80, h: 68,
      horizon: [48, 38, 68, 48],                // table line in each panel
      seams: [10, 40, 70],                      // wall seams, same 30 px gap as the stage
      // Pot cut-out of the shared scene: handles to handles, from the table line down.
      potCut: { x: 22, y: TABLE_Y_OLD, w: 136 },
      // Source rectangles in the 180x320 scene; d* are panel positions (dy from the horizon).
      wall: { sx: W / 2 - 40, sy: 0, w: 80 },
      window: { dx: 5, dy: -32, dw: 17, dh: 20 },
      shelf: { sy: 112 - 13, sh: 16, dx: 57, dy: -19, dw: 19, dh: 8 },  // jar top 100 minus one row
      potClose: { sy: POT_Y - 9, sh: 74, dx: 6, dy: -9, dw: 68, dh: 37 },   // sy = rim top
      potFar: { sy: POT_Y - 10, sh: 76, dx: 23, dy: -3, dw: 34, dh: 19 },
      bossShift: { x: -50, y: -21 },            // big face moved into the panel
      tear: { x: 19, y: 21 }, sweat: { x: 49, y: 17 },
      boss: { x: 40 }                           // mini boss is mirrored around this x
    },
    card: {
      w: 1080, h: 1350, scale: 3, cx: 180,
      text: { subtitle: 56, title: 112, record: 168, story: 218, details: 368, previous: 394, signature: 432 },
      temps: { x0: 40, dx: 70, y: 326 },
      faces: { x0: 20, dx: 210, y: 708, w: 200, h: 212 }
    }
  };

  // ------------------------------------------------------------------ pen
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(i) {
    var x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // ------------------------------------------------------------------ pixel maps
  // A map is rows of characters, one per pixel; '.' is empty. A key turns each
  // character into a colour, so the same map takes another skin ramp or palette.
  // Maps compile once into runs [x, y, length, char].
  function pix(rows) {
    var w = rows[0].length, runs = [];
    rows.forEach(function (row, y) {
      if (row.length !== w) throw new Error('pixel map row ' + y + ' is ' + row.length + ' wide, not ' + w);
      for (var x = 0; x < w;) {
        var ch = row[x], n = 1;
        while (row[x + n] === ch) n++;
        if (ch !== '.') runs.push([x, y, n, ch]);
        x += n;
      }
    });
    return { w: w, h: rows.length, runs: runs, rows: rows };
  }
  // Rows hold the left half; the right half is their mirror image.
  function pen(ctx) {
    function R(x, y, w, h, col) {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    function ellipse(cx, cy, rx, ry, col) {
      ctx.fillStyle = col;
      for (var dy = -ry; dy <= ry; dy++) {
        var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.5))));
        ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
      }
    }
    // Mirrored pair around cx: right copy first, then left.
    function pair(cx, d, y, w, h, col) {
      R(cx + d, y, w, h, col);
      R(cx - d - w, y, w, h, col);
    }
    // Bar centred on cx, half width `half`.
    function mid(cx, half, y, h, col) { R(cx - half, y, half * 2, h, col); }
    // Rows [y, half width, height] centred on cx, in order.
    function rows(cx, list, col) {
      for (var i = 0; i < list.length; i++) mid(cx, list[i][1], list[i][0], list[i][2], col);
    }
    // One-pixel line with a shade pixel on its right; doubles after 55 % of its length.
    function line(x0, y0, x1, y1, col, shadeCol) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
      var total = Math.max(dx, dy), i = 0;
      while (true) {
        var wide = i / total > 0.55 ? 2 : 1;
        R(x0, y0, wide, 1, col);
        R(x0 + wide, y0, 1, 1, shadeCol);
        if (x0 === x1 && y0 === y1) break;
        var e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
        i++;
        if (i > 400) break;
      }
    }
    // Pixel map at (x, y), its top-left corner. flip mirrors it left-right in place.
    // Characters missing from the key are skipped, so one map can be split into parts.
    function sprite(m, key, x, y, flip) {
      x = Math.round(x); y = Math.round(y);
      for (var i = 0; i < m.runs.length; i++) {
        var r = m.runs[i], col = key[r[3]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(flip ? x + m.w - r[0] - r[2] : x + r[0], y + r[1], r[2], 1);
      }
    }
    // Left-side map at x and its mirror image around cx (the face centre line by default).
    function mirrored(m, key, x, y, cx) {
      cx = cx === undefined ? W / 2 : cx;
      sprite(m, key, x, y, false);
      sprite(m, key, 2 * cx - x - m.w, y, true);
    }
    return { ctx: ctx, R: R, ellipse: ellipse, pair: pair, mid: mid, rows: rows, line: line, sprite: sprite, mirrored: mirrored };
  }


  // ------------------------------------------------------------------ figure size
  // The boss drawn bigger by geometry, not by scaling a picture: every rectangle and
  // ellipse of his drawing is scaled from the chin line (y FIG_CHIN) and the centre line
  // (x W / 2), then rounded to whole pixels. Head parts scale by f, shoulders and
  // undershirt by 1 + (f - 1) / 2. Rounding is symmetric around the centre line, so the
  // two sides stay mirror images; 1 px lines stay 1 px. figure(1) draws the original.
  var FIG_CHIN = 95, FIG_AXIS = W / 2;
  function figure(f, top) {
    f = f || 1;
    top = top === undefined ? LAYOUT.face.top.y : top;          // head top stays here
    var dy = top - FIG_CHIN - Math.round((LAYOUT.face.top.y - FIG_CHIN) * f);
    return { f: f, dy: dy, head: { s: f, dy: dy }, body: { s: 1 + (f - 1) / 2, dy: dy } };
  }
  function sround(v) { return v < 0 ? -Math.round(-v) : Math.round(v); }
  function figY(t, y) { return FIG_CHIN + t.dy + Math.round((y - FIG_CHIN) * t.s); }
  function figPoint(fig, pt) {
    return { x: FIG_AXIS + sround((pt.x - FIG_AXIS) * fig.head.s), y: figY(fig.head, pt.y) };
  }
  function spanX(x0, x1, s) {
    var a = x0 - FIG_AXIS, b = x1 - FIG_AXIS, l;
    if (b - a === 1) {
      var c = (a + b) / 2 * s;
      l = c >= 0 ? Math.floor(c) : -Math.floor(-c) - 1;
      return [FIG_AXIS + l, FIG_AXIS + l + 1];
    }
    l = sround(a * s);
    return [FIG_AXIS + l, FIG_AXIS + Math.max(l + 1, sround(b * s))];
  }
  // A 1 px row stays 1 px; a single dot grows with the scale so dotted strands stay joined.
  function spanY(t, y0, y1, dot) {
    if (y1 - y0 === 1 && !dot) {
      var c = FIG_CHIN + t.dy + Math.floor((y0 + 0.5 - FIG_CHIN) * t.s);
      return [c, c + 1];
    }
    var top = figY(t, y0);
    return [top, Math.max(top + 1, figY(t, y1))];
  }
  function scaledPen(p, t) {
    function R(x, y, w, h, col) {
      var x0 = Math.round(x), y0 = Math.round(y), w0 = Math.round(w), h0 = Math.round(h);
      if (w0 <= 0 || h0 <= 0) return;
      var sx = spanX(x0, x0 + w0, t.s), sy = spanY(t, y0, y0 + h0, w0 === 1 && h0 === 1);
      p.R(sx[0], sy[0], sx[1] - sx[0], sy[1] - sy[0], col);
    }
    function ellipse(cx, cy, rx, ry, col) {
      p.ellipse(FIG_AXIS + sround((cx - FIG_AXIS) * t.s), figY(t, cy),
        Math.max(1, Math.round(rx * t.s)), Math.max(1, Math.round(ry * t.s)), col);
    }
    function pair(cx, d, y, w, h, col) { R(cx + d, y, w, h, col); R(cx - d - w, y, w, h, col); }
    function mid(cx, half, y, h, col) { R(cx - half, y, half * 2, h, col); }
    function rows(cx, list, col) {
      for (var i = 0; i < list.length; i++) mid(cx, list[i][1], list[i][0], list[i][2], col);
    }
    return { ctx: p.ctx, R: R, ellipse: ellipse, pair: pair, mid: mid, rows: rows, line: p.line };
  }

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

  // ------------------------------------------------------------------ chopsticks and noodles
  // Tips together at (tx, ty). o.laidDown 0..1 moves them onto the table.
  parts.chopsticks = function (p, o) {
    var tx = o.x, ty = o.y, laidDown = o.laidDown, S = LAYOUT.sticks, c = PAL.chopstick;
    for (var i = 0; i < 2; i++) {
      var h = S.held[i], ex = tx + h[1], ey = ty + h[2];
      if (o.back) {
        // Keep the first shaft under the finger, with the second just beside it.
        var dx = h[1] - h[0], dy = h[2], length = Math.hypot(dx, dy);
        var angle = Math.atan2(o.back.y - ty, o.back.x - tx);
        if (angle < -Math.PI / 2) angle += 2 * Math.PI;
        var rad = Math.PI / 180;
        angle = clamp(angle, S.fan[0] * rad, S.fan[1] * rad);
        var rest = Math.atan2(dy, dx);
        // The second shaft splays slightly, staying inside the same fan.
        if (i) angle = Math.max(S.fan[0] * rad, angle - 4 * rad);
        angle = lerp(rest, angle, o.back.weight === undefined ? 1 : o.back.weight);
        ex = tx + h[0] + length * Math.cos(angle);
        ey = ty + length * Math.sin(angle);
      }
      if (laidDown) {
        var l = S.laid[i];
        p.line(lerp(tx + h[0], l[0], laidDown), lerp(ty, l[1], laidDown),
          lerp(ex, l[2], laidDown), lerp(ey, l[3], laidDown), c.base, c.shade);
      } else p.line(tx + h[0], ty, ex, ey, c.base, c.shade);
    }
  };

  // Bundle growing in the soup while winding. Returns where the chopstick tips go.
  parts.windingNoodles = function (p, o) {
    var c = PAL.noodle, ang = o.ang, type = o.type;
    var ox = Math.cos(ang) * 9, oy = Math.sin(ang) * 3;
    var size = 3 + o.amount * 38;
    var loose = type === 'loose', tight = type === 'tangle';
    var cx = POT.x + ox * 0.4, cy = POT.y + oy * 0.4;
    var rx = size * (loose ? 1.12 : tight ? 0.76 : 1);
    var ry = Math.max(2, size * (loose ? 0.34 : tight ? 0.62 : 0.5));
    p.ellipse(cx, cy, rx, ry, loose ? c.light : c.base);
    p.ellipse(cx, cy + 1, Math.max(1, rx - 2), Math.max(1, ry * 0.7), tight ? c.dark : loose ? c.base : c.mid);
    for (var i = 0; i < (tight ? 8 : 6); i++) {
      var a2 = ang * 1.3 + i * 1.05;
      if (tight) {
        p.R(cx + Math.cos(a2) * rx * 0.48, cy + Math.sin(a2) * ry * 0.55, 2, 2, c.mid);
      } else if (loose) {
        var endX = Math.cos(a2) * (rx + 2), endY = Math.sin(a2) * (ry + 1);
        p.line(cx + endX * 0.45, cy + endY * 0.45, cx + endX, cy + endY, c.light, c.dark);
      } else {
        p.R(POT.x + Math.cos(a2) * size * 0.8, POT.y + Math.sin(a2) * size * 0.35, 3, 2, c.dark);
      }
    }
    return { x: POT.x + ox, y: POT.y - 4 + oy };
  };

  function knotAmount(c) { return clamp((c - 0.60) / 0.20, 0, 1); }

  // End of an outer strand; also where a dropped noodle starts.
  function bundleTip(bd, a, c, side, stretch, sway) {
    return {
      x: bd.x + side * (3 + (1 - c) * 22) + sway,
      y: bd.y + (30 + a * 95) * (1 - 0.5 * knotAmount(c)) + 14 * stretch * (1 - c)
    };
  }

  // o: x, y (bundle top), a (amount), c (cohesion), shake, t, sway,
  //    dropSide, dropStretch (0..1 progress to the next dropped strand).
  parts.bundle = function (p, o) {
    var bd = o, a = o.a, c = o.c, shakeI = o.shake, t = o.t, N = PAL.noodle;
    var n = Math.min(40, Math.round(6 + a * 60));
    var half = 3 + (1 - c) * 22;
    var knot = knotAmount(c);
    var len = (30 + a * 95) * (1 - 0.5 * knot);
    var segs = 10, segLen = len / segs;
    var sway = o.sway;
    // strands
    for (var i = 0; i < n; i++) {
      var u = (hash(i * 3.1) - 0.5) * 2;
      var lf = 0.7 + hash(i * 5.7) * 0.5;
      var ph = hash(i * 9.3) * 6.28;
      var col = i % 3 === 0 ? N.mid : N.base;
      var px = bd.x, py = bd.y;
      for (var k = 1; k <= segs; k++) {
        var tt = k / segs;
        if (tt * len * lf > len * 1.1) break;
        var x = bd.x + u * half * (0.35 + 0.65 * tt)
          + sway * tt * tt * (0.8 + 0.4 * hash(i))
          + Math.sin(t * 17 + ph + k * 0.9) * shakeI * 2.2 * tt;
        var y = bd.y + 2 + k * segLen * lf * (1 - 0.1 * Math.abs(u) * (1 - c) * tt);
        p.line(px, py, x, y, col, i % 3 === 0 ? N.dark : N.light);
        px = x; py = y;
      }
    }
    for (var side = -1; side <= 1; side += 2) {
      var stretch = side === o.dropSide ? o.dropStretch : 0;
      var tip = bundleTip(bd, a, c, side, stretch * Math.min(1, shakeI * 2), sway);
      var elbow = bd.x + side * half * 0.85 + sway * 0.4;
      p.line(bd.x, bd.y, elbow, bd.y + len * 0.6, N.base, N.dark);
      p.line(elbow, bd.y + len * 0.6, tip.x, tip.y, N.base, N.dark);
    }
    var density = clamp((c - 0.25) / 0.20, 0, 1);
    if (!density) return;
    var wadW = (6 + a * c * 64 + knot * 6) * density;
    var wadH = (4 + a * c * 44 + knot * 7) * density;
    p.ellipse(bd.x + sway * 0.1, bd.y + 2 + wadH * 0.4, wadW / 2, wadH / 2, N.base);
    p.ellipse(bd.x + sway * 0.1, bd.y + 3 + wadH * 0.45, Math.max(1, wadW / 2 - 1), Math.max(1, wadH / 2 - 1), N.mid);
    for (var j = 0; j < 4; j++) {
      p.R(bd.x - wadW / 2 + 2 + j * (wadW / 4), bd.y + 2 + hash(j) * wadH * 0.8, Math.max(2, wadW / 4), 1, N.dark);
    }
    // Interlocking loops shrink as the knot opens.
    for (var loop = 0; loop < Math.round(8 * knot); loop++) {
      var cx = bd.x + (hash(loop + 7) - 0.5) * wadW * 0.65;
      var cy = bd.y + 2 + (0.2 + hash(loop + 21) * 0.55) * wadH;
      for (var angle = 0; angle < 6.29; angle += 0.12) {
        var lx = cx + Math.cos(angle) * wadW * 0.22;
        var ly = cy + Math.sin(angle) * wadH * 0.19 + Math.cos(angle) * (loop % 2 ? 2 : -2);
        p.R(lx, ly + 1, 2, 2, N.dark);
        p.R(lx, ly, 2, 1, N.light);
      }
    }
  };

  parts.fallingNoodle = function (p, f) {
    p.R(f.x, f.y, 1, f.len, PAL.noodle.base); p.R(f.x + 1, f.y + 1, 1, f.len - 1, PAL.noodle.shade);
  };
  parts.splash = function (p, s) { p.R(s.x, s.y, 1, 1, s.col); };

  // ------------------------------------------------------------------ boss: body and head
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

  // ------------------------------------------------------------------ seated torso (stage only)
  // Drawn at its final size on the 1 px grid, not scaled from the small bust. Boxes are the
  // left half [d0, d1, y0, y1, colour]: d is the distance from the centre line, y counts rows
  // below the chin (first row under the chin = 0), 'E' = the table line. The right half
  // mirrors it. Sizes are px at f = 1.25 (head 70 wide, shoulders 132); the neck keeps the
  // bust's neck/head ratio (half 21 x f). Colours: b/s skin base/shade (tint), w/v undershirt.
  var TORSO = {
    // Trapezius in even 3 x 6 steps from the neck to the armpit line (d 44).
    body: [[26, 32, 6, 'E', 'b'], [32, 38, 9, 'E', 'b'], [38, 44, 12, 'E', 'b']],
    // Undershirt: straps on the trapezius, deep scoop neck, armholes opening to the side.
    shirt: [[26, 32, 6, 'E', 'w'], [32, 36, 9, 'E', 'w'], [36, 40, 20, 'E', 'w'], [40, 44, 25, 'E', 'w'],
      [20, 26, 18, 'E', 'w'], [14, 20, 24, 'E', 'w'], [0, 14, 28, 'E', 'w'],
      [34, 36, 9, 20, 'v'], [38, 40, 20, 25, 'v'], [36, 38, 20, 22, 'v'], [42, 44, 25, 'E', 'v'], [40, 42, 25, 27, 'v']],
    chest: [[10, 21, 13, 15, 's']],
    // Shoulder cap: the trapezius steps continue, then the rounded deltoid; to row 32.
    cap: [[44, 50, 15, 32, 'b'], [50, 56, 18, 32, 'b'], [56, 61, 20, 32, 'b'], [61, 64, 23, 32, 'b'], [64, 66, 27, 32, 'b']],
    // A: arms hang at the sides, hands below the table line.
    a: [[44, 64, 32, 'E', 'b'], [64, 66, 32, 48, 'b'], [44, 46, 30, 'E', 's'], [54, 64, 40, 42, 's']],
    // B: forearm and fist on the table, rows below the table line (fist d 56..76, beside the pot).
    bTable: [[62, 82, 0, 6, 'b'], [82, 84, 0, 4, 'b'], [58, 74, 2, 16, 'b'], [56, 76, 4, 14, 'b'],
      [61, 62, 7, 13, 's'], [66, 67, 7, 13, 's'], [71, 72, 7, 13, 's']],
    bShadow: [[58, 74, 16, 18]]
  };
  // B upper arm: 22 wide, moving out 2 px every 5 rows from the shoulder cap to the elbow.
  var ARM_B = { inner: 44, w: 22, y0: 32, step: [2, 5], line: [10, 20, 40, 42] };
  function torsoBoxes(arms, end) {
    var list = TORSO.body.concat(TORSO.cap);
    if (arms !== 'b') return list.concat(TORSO.a);
    for (var y = ARM_B.y0, k = 0; y < end; y += ARM_B.step[1], k++) {
      var d0 = ARM_B.inner + k * ARM_B.step[0], L = ARM_B.line;
      list.push([d0, d0 + ARM_B.w, y, Math.min(end, y + ARM_B.step[1]), 'b']);
      if (y <= L[2] && L[2] < y + ARM_B.step[1]) list.push([d0 + L[0], d0 + L[1], L[2], L[3], 's']);
    }
    return list;
  }
  // o: tint, fig (figure() with seat), arms 'a' or 'b'.
  parts.torso = function (p, o) {
    var fig = o.fig, s = o.tint, u = PAL.undershirt, k = fig.f / 1.25;
    var C = figY(fig.head, FIG_CHIN), end = TABLE_Y - C, cx = FIG_AXIS;
    var col = { b: s.base, s: s.shade, w: u.base, v: u.shade };
    function q(v) { return v === 'E' ? end : Math.round(v * k); }
    function box(bx) {
      var d0 = q(bx[0]), d1 = q(bx[1]), y0 = Math.min(q(bx[2]), end), y1 = Math.min(q(bx[3]), end);
      if (y1 <= y0) return;
      p.pair(cx, d0, C + y0, d1 - d0, y1 - y0, col[bx[4]]);
    }
    // Neck and the chest in the scoop, then the chin shadow (3 rows, as on the bust).
    var neck = Math.round(21 * fig.f);
    p.mid(cx, neck, C - q(12), q(12) + end, s.base);
    p.mid(cx, neck, C - q(12), q(12) + q(3), s.shade);
    torsoBoxes(o.arms, end).forEach(box);
    TORSO.shirt.forEach(box);
    TORSO.chest.forEach(box);
    if (o.arms === 'b') {
      TORSO.bTable.forEach(function (bx) {
        p.pair(cx, q(bx[0]), TABLE_Y + q(bx[2]), q(bx[1]) - q(bx[0]), q(bx[3]) - q(bx[2]), col[bx[4]]);
      });
    }
  };
  // Cleared offscreen copy of the target canvas (same size and transform) for the torso.
  var BODY_LAYER = null;
  function bodyLayer(ctx) {
    var c = ctx.canvas;
    var lcv = BODY_LAYER && BODY_LAYER.ctx.canvas;
    if (!lcv || lcv.width !== c.width || lcv.height !== c.height) {
      var cv = document.createElement('canvas');
      cv.width = c.width; cv.height = c.height;
      BODY_LAYER = pen(cv.getContext('2d'));
    }
    var lc = BODY_LAYER.ctx;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, c.width, c.height);
    lc.setTransform(ctx.getTransform());
    lc.imageSmoothingEnabled = false;
    return BODY_LAYER;
  }
  // Contact shadow under the B fists, on the table (drawn opaque, like the pot shadow).
  parts.torsoShadow = function (p, o) {
    if (o.arms !== 'b') return;
    var k = o.fig.f / 1.25;
    TORSO.bShadow.forEach(function (bx) {
      var d0 = Math.round(bx[0] * k), d1 = Math.round(bx[1] * k);
      p.pair(FIG_AXIS, d0, TABLE_Y + Math.round(bx[2] * k), d1 - d0, Math.round((bx[3] - bx[2]) * k), PAL.table.shadow);
    });
  };

  // o: t (seconds, for chewing), fx (reaction pose or null), lookDown, fig (figure() or null).
  parts.face = function (p, mode, o) {
    o = o || {};
    var fx = o.fx || null, fig = o.fig || null;
    var hp = fig ? scaledPen(p, fig.head) : p, bp = fig ? scaledPen(p, fig.body) : p;
    var look = faceLook(mode, fx), tint = TINT[look.tint];
    var po = { tint: tint, fx: fx, t: o.t || 0, lookDown: !!o.lookDown };
    var ba = fig && fig.bodyAlpha < 1 ? fig.bodyAlpha : 1, seat = !!(fig && fig.seat);
    if (seat) {
      // The torso is drawn opaque on its own layer, then laid on at bodyAlpha in one step, so
      // the skin under the undershirt never shows through it.
      var to = { tint: tint, fig: fig, arms: fig.arms };
      parts.torsoShadow(p, to);
      var lp = ba < 1 ? bodyLayer(p.ctx) : p;
      parts.torso(lp, to);
      if (fx && fx.gulp) parts.gulp(scaledPen(lp, fig.head), { size: fx.gulp, tint: tint });
      if (lp !== p) {
        p.ctx.save(); p.ctx.setTransform(1, 0, 0, 1, 0, 0); p.ctx.globalAlpha *= ba;
        p.ctx.drawImage(lp.ctx.canvas, 0, 0); p.ctx.restore();
      }
    } else {
      if (ba < 1) { p.ctx.save(); p.ctx.globalAlpha *= ba; }
      parts.shoulders(bp, po); parts.undershirt(bp, po);
      if (fx && fx.gulp) parts.gulp(bp, { size: fx.gulp, tint: tint });
      if (ba < 1) p.ctx.restore();
    }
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

  // Reaction face. While fx.flood is between 0 and 1 the red skin rises from the shoulders
  // (seated: from the table line, or from under the fists in pose B).
  parts.reactionFace = function (p, fx, o) {
    var fig = o.fig || null;
    parts.face(p, fx.mode, { t: o.t, fx: fx, lookDown: o.lookDown, fig: fig });
    if (fx.flood > 0 && fx.flood < 1) {
      var B = LAYOUT.body, seatBottom = fig && fig.seat ? (fig.arms === 'b' ? TABLE_Y + Math.round(16 * fig.f / 1.25) : TABLE_Y) : 0;
      var bottom = seatBottom || (fig ? figY(fig.body, B.bottom) : B.bottom), top = fig ? figY(fig.head, FA.top.y) : FA.top.y;
      var height = Math.round((bottom - top) * fx.flood);
      p.ctx.save();
      p.ctx.beginPath();
      p.ctx.rect(fig ? 0 : B.x, bottom - height, fig ? W : B.w, height);
      p.ctx.clip();
      parts.face(p, fx.mode, { t: 0, fx: Object.assign({}, fx, { red: true }), lookDown: o.lookDown, fig: fig });
      p.ctx.restore();
    }
  };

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

  // ------------------------------------------------------------------ effects
  // Burst sampled at its age, independent of frame rate.
  parts.puff = function (p, o) {
    var u = o.age / 0.35;
    if (u < 0 || u >= 1) return;
    p.ctx.save();
    p.ctx.globalAlpha = 0.85 * (1 - u);
    for (var i = 0; i < o.count; i++) {
      var angle = hash(i + 1) * Math.PI * 2;
      var radius = o.spread * (0.1 + u) * hash(i + 13);
      var size = 1 + i % 3;
      p.R(o.x + o.dx * u + Math.cos(angle) * radius, o.y + o.dy * u + Math.sin(angle) * radius,
        size, size, o.color || PAL.puff.base);
    }
    p.ctx.restore();
  };
  function puff(p, age, x, y, dx, dy, count, spread, color) {
    parts.puff(p, { age: age, x: x, y: y, dx: dx, dy: dy, count: count, spread: spread, color: color });
  }

  parts.drop = function (p, o) {
    var x = o.x, y = o.y;
    p.R(x - 1, y, 2, 4, PAL.drop.base); p.R(x - 2, y + 3, 4, 3, PAL.drop.base);
    p.R(x - 1, y + 3, 1, 2, PAL.drop.glint);
  };

  // Steam from both ears and a sweat drop.
  parts.burn = function (p, o) {
    var age = o.age, k = o.k;
    if (age < 0 || age > 0.85) return;
    for (var side = -1; side <= 1; side += 2) {
      var ear = side < 0 ? FA.earL : FA.earR;
      for (var i = 0; i < 4; i++) {
        puff(p, age - i * 0.11, ear.x, ear.y, side * 13, -25 - 3 * i, Math.round(18 + 14 * k), 5 + 3 * k);
      }
    }
    parts.drop(p, { x: FA.eyeR.x + 5, y: FA.eyeR.y + 8 + 20 * age / 0.85 });
  };

  parts.sparkle = function (p, o) {
    var x = FA.top.x + 36, y = FA.top.y + 8, size = o.size;
    p.R(x - size, y, size * 2 + 1, 1, PAL.sparkle.warm);
    p.R(x, y - size, 1, size * 2 + 1, PAL.sparkle.white);
  };

  // Noodle ends at the mouth and the step's burst. Clipped to the face box.
  // f: reaction pose; o.large: big reactions on.
  parts.reactionBits = function (p, f, o) {
    var C = LAYOUT.faceClip, fig = o.fig || null;
    p.ctx.save();
    p.ctx.beginPath();
    if (fig) {
      var cx = spanX(C.x, C.x + C.w, fig.head.s), cy = spanY(fig.head, C.y, C.y + C.h, false);
      p.ctx.rect(cx[0], cy[0], cx[1] - cx[0], cy[1] - cy[0]);
    } else p.ctx.rect(C.x, C.y, C.w, C.h);
    p.ctx.clip();
    // With a figure the bits, drops and puffs follow the head scale; the nod moves them as drawn.
    if (fig) { p.ctx.translate(0, f.dy); p = scaledPen(p, fig.head); }
    var m = FA.mouth, x = m.x, y = m.y + (fig ? 0 : f.dy);
    var age = f.age, k = f.k, step = f.step;
    var duration = (step === 'good' || step === 'perfect') ? 0.14 : 0.35;
    var hanging = step === 'cool4';
    var count = hanging ? 3 : 2 + Math.round(3 * k);
    for (var i = 0; i < count; i++) {
      var len = (8 + 10 * k + i * 3 % 5) * (hanging ? 1 : Math.max(0, 1 - f.t / duration));
      for (var j = 0; j < len; j++) {
        p.R(x + (i - (count - 1) / 2) * (hanging ? 4 : 2) + Math.sin(j * 0.45 + i) * 0.7,
          y + 2 + j, 1, 1, i % 2 ? PAL.noodle.shade : PAL.noodle.base);
      }
    }
    if (o.large && age >= 0) {
      if (step === 'hot4') {
        parts.burn(p, { age: f.burstAge, k: k });
      } else if (step === 'hot3') {
        for (var n = 0; n < 3; n++) puff(p, age - n * 0.2, x, y + 3, n % 2 ? -24 : 24, -8, 14, 6 * k);
      } else if (step === 'hot2') {
        puff(p, age, x, y, -18, -12, 10, 5 * k);
        puff(p, age - 0.3, x, y, 18, -12, 10, 5 * k);
      } else if (step === 'hot1') {
        puff(p, age, x, y, 13, -8, 6, 3 * k);
        if (age < 0.6) parts.drop(p, { x: FA.eyeR.x + 11, y: FA.eyeR.y - 8 + 46 * age });
      } else if (step === 'cool4') {
        puff(p, age - 0.32, x + 6, y, 19, 15, 9, 4 * k, PAL.puff.sigh);
      } else if (step === 'perfect' && age >= 0.35 && age < 0.75) {
        parts.sparkle(p, { size: Math.round(3 * Math.sin((age - 0.35) * Math.PI / 0.4)) });
      }
    }
    p.ctx.restore();
  };

  // Breath from just below the mouth to 10 px below the bundle top. o: t, bundle {x, y}, power 0..1,
  // mouth (default MOUTH).
  parts.wind = function (p, o) {
    var M0 = o.mouth || MOUTH, sx = M0.x, sy = M0.y + 8;
    var dx = o.bundle.x - sx, dy = (o.bundle.y + 10) - sy;
    p.ctx.globalAlpha = 0.45 + 0.4 * o.power;
    for (var j = 0; j < 6; j++) {
      var f = ((o.t * 1.6 + j / 6) % 1);
      var spread = (j % 3 - 1) * 9 * f;
      var x = sx + dx * f * 0.85 + spread, y = sy + dy * f * 0.85;
      p.R(x, y, 1, 4, PAL.wind.base);
      if (j % 2) p.R(x + 1, y + 2, 1, 3, PAL.wind.shade);
    }
    p.ctx.globalAlpha = 1;
  };

  // Dotted ring that shows where to bring the bundle. o: t, inside, mouth (centre, default MOUTH).
  parts.mouthZone = function (p, o) {
    p.ctx.globalAlpha = o.inside ? 0.7 : 0.28;
    var col = o.inside ? PAL.zone.active : PAL.zone.idle, M0 = o.mouth || MOUTH;
    for (var i = 0; i < 40; i++) {
      var a = i / 40 * 6.283 + o.t * 0.3;
      if (i % 2) continue;
      p.R(M0.x + Math.cos(a) * MOUTH.r, M0.y + Math.sin(a) * MOUTH.r, 1, 1, col);
    }
    p.ctx.globalAlpha = 1;
  };

  function paletteCodes() {
    var seen = {};
    (function walk(o) {
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === 'string') seen[v.toLowerCase()] = true; else walk(v);
      });
    })(PAL);
    return Object.keys(seen);
  }

  root.RamenArt = {
    PAL: PAL, TINT: TINT, LAYOUT: LAYOUT, FACES: FACES, STARTLED: STARTLED,
    figure: figure, figurePoint: figPoint, figureY: function (fig, part, y) { return figY(fig[part], y); },
    paletteCodes: paletteCodes, pix: pix,
    setTableY: function (y) { TABLE_Y = y; LAYOUT.tableY = y; },
    variants: { brow: BROWS, eyes: EYES, mouth: MOUTHS, cheeks: CHEEKS, mustache: MUSTACHES, crease: CREASE_Y },
    parts: parts, pen: pen, hash: hash,
    knotAmount: knotAmount, bundleTip: bundleTip, faceLook: faceLook
  };
})(window);
