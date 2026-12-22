// reaction bits, wind and the mouth ring. Ends with what the game may use.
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
  var duration = (step === 'calm' || step === 'perfect') ? 0.14 : 0.35;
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

root.RamenArt = {
  PAL: PAL, LAYOUT: LAYOUT, parts: parts, pen: pen,
  figure: figure, figurePoint: figPoint, bundleTip: bundleTip, bundleHalf: bundleHalf, pix: pix, ICONS: ICONS
};
