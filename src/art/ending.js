// The pot away from its place on the table, and what flies when it knocks against something.
// o.dy, o.dx: how far it moved from the table. o.flip turns it upside down around the soup line.
function movedPot(p, o, draw) {
  p.ctx.save();
  p.ctx.translate(o.dx || 0, o.dy + (o.flip ? 2 * POT.y : 0));
  if (o.flip) p.ctx.scale(1, -1);
  draw();
  p.ctx.restore();
}
// Its shadow stays on the table and shrinks as the pot goes up.
parts.liftedShadow = function (p, o) {
  var k = Math.max(0, 1 + o.dy / 90);
  if (k > 0.1) p.ellipse(POT.x, POT.bottom + 4, (POT.rimRx + 6) * k, 4 * k, PAL.table.shadow);
};
// The tipped pot shows its near lip and its underside.
parts.tippedPot = function (p, o) {
  var c = PAL.pot;
  movedPot(p, o, function () {
    p.ellipse(POT.x, POT.y, POT.rimRx, POT.rimRy, c.light);
    p.ellipse(POT.x, POT.y + 3, POT.rimRx, POT.rimRy, c.base);
    parts.potBody(p);
    // Seen from below it is in shade; upside down it is the top.
    p.ellipse(POT.x, POT.bottom - 6, 42, 6, o.flip ? c.light : c.shade);
    p.ellipse(POT.x, POT.bottom - 6, 34, 4, o.flip ? c.base : c.dent);
    parts.potDents(p);
    parts.potHandles(p);
  });
};
parts.openPot = function (p, o) {
  movedPot(p, o, function () {
    parts.potBody(p); parts.potDents(p); parts.potHandles(p); parts.potRim(p);
    if (o.full) { parts.soup(p); return; }
    p.ellipse(POT.x, POT.y + 1, 52, 7, PAL.pot.shade);
    p.ellipse(POT.x, POT.y + 3, 40, 4, PAL.pot.dent);
  });
};
// Three short strokes on each side of a knock. They move outward and are gone in 0.16 s.
parts.knock = function (p, o) {
  var u = o.age / 0.16;
  if (u >= 1) return;
  var far = o.half + 5 + Math.round(6 * u), len = Math.round(o.size * (1 - u / 2));
  for (var side = -1; side <= 1; side += 2) {
    for (var row = -1; row <= 1; row++) {
      for (var i = 0; i < len; i++) {
        p.R(o.x + side * (far + i * 2) - 1, o.y + row * (6 + i), 2, 2, row ? PAL.sparkle.warm : PAL.sparkle.white);
      }
    }
  }
};
// The pot at the size of the faces on the result screen. x, y: middle of its opening.
parts.smallPot = function (p, o) {
  var c = PAL.pot, dir = o.flip ? -1 : 1;
  function row(half, i, col, shift) { p.R(o.x - half + (shift || 0), o.y + dir * i, shift ? 5 : half * 2, 1, col); }
  if (!o.flip) p.ellipse(o.x, o.y, 24, 4, c.light);
  for (var i = 0; i < 24; i++) {
    var half = 24 - Math.floor(i / 6) - (i > 21 ? 3 : 0);
    row(half, i, i < 2 || (o.flip && i > 21) ? c.light : c.base);
    row(half, i, c.shade, half * 2 - 5);
    if (i > 2 && i < 21) p.R(o.x - half + 3, o.y + dir * i, 2, 1, c.light);
  }
  for (var side = -1; side <= 1; side += 2) p.R(o.x + side * 27 - 3, o.y + dir * 4 - 1, 6, 3, c.dent);
  p.R(o.x - 13, o.y + dir * 11, 5, 2, c.dent); p.R(o.x + 6, o.y + dir * 16, 6, 2, c.dent);
  if (!o.flip) { p.ellipse(o.x, o.y, 21, 2, c.shade); }
};
