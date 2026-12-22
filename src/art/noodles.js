// chopsticks, the held bundle and falling noodles.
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

// Half the width of the held noodles: a tight knot is narrow, a loose fan wide.
function bundleHalf(c) { return 3 + (1 - c) * 22; }
function bundleLength(a, c) { return (30 + a * 95) * (1 - 0.5 * knotAmount(c)); }

// End of an outer strand; also where a dropped noodle starts.
function bundleTip(bd, a, c, side, stretch, sway) {
  return {
    x: bd.x + side * bundleHalf(c) + sway,
    y: bd.y + bundleLength(a, c) + 14 * stretch * (1 - c)
  };
}

// o: x, y (bundle top), a (amount), c (cohesion), shake, t, sway,
//    dropSide, dropStretch (0..1 progress to the next dropped strand).
parts.bundle = function (p, o) {
  var bd = o, a = o.a, c = o.c, shakeI = o.shake, t = o.t, N = PAL.noodle;
  var n = Math.min(40, Math.round(6 + a * 60));
  var half = bundleHalf(c), len = bundleLength(a, c), knot = knotAmount(c);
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
parts.splash = function (p, s) { p.R(s.x, s.y, s.size || 1, s.size || 1, s.col); };
