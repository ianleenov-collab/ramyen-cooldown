// draws whole pixels only: rectangles, lines, pixel maps, and the scaled figure.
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
