// steam and falling noodles.
function spawn(p) { if (G.particles.length < 280) G.particles.push(p); }

function emitSteam(dt) {
  var b = G.bowl, bx = G.bundle.x, by = G.bundle.y, A = G.acc;
  var potHeat = clamp((b.Tb - 40) / 55, 0, 1);
  A.pot += 26 * potHeat * dt;
  while (A.pot >= 1) {
    A.pot -= 1;
    spawn({ x: rnd(L.potSteam.x0, L.potSteam.x1), y: rnd(L.potSteam.y0, L.potSteam.y1), vx: rnd(-3, 3), vy: rnd(-12, -22), life: 0, max: rnd(...MOTION.potLife),
      size: Math.random() < 0.4 ? 2 : 1, a: 0.28 * potHeat + 0.05, k: 'pot' });
  }
  if (G.phase === 'hold') {
    var half = Art.bundleHalf(b.c);
    var rates = M.steamRates(b);
    var heat = rates.surf.heat;
    A.surf += rates.surf.rate * dt;
    while (A.surf >= 1) {
      A.surf -= 1;
      spawn({ x: bx + rnd(-half, half), y: by + rnd(4, 30 + b.a * 90), vx: rnd(-4, 4), vy: rnd(-14, -26), life: 0,
        max: rnd(...MOTION.surfaceLife), size: heat > 0.65 ? (Math.random() < 0.5 ? 4 : 3) : (heat > 0.3 ? 3 : 2),
        a: 0.18 + 0.6 * heat, k: 'surf' });
    }
    A.inner += rates.inner.rate * dt;
    while (A.inner >= 1) {
      A.inner -= 1;
      spawn({ x: bx + rnd(-1, 1), y: by + rnd(0, 6), vx: 0, vy: rnd(-26, -38), life: 0, max: rnd(...MOTION.coreLife),
        size: 1, a: 0.85, k: 'inner', ph: rnd(0, 6.28) });
    }
  }
}

function updateParticles(dt) {
  var blowing = G.phase === 'hold' && G.bowl.blowingNow;
  var bp = blowing ? G.bowl.blowPower : 0;
  var arr = G.particles, out = [];
  for (var i = 0; i < arr.length; i++) {
    var p = arr[i];
    p.life += dt;
    if (p.life >= p.max) continue;
    if (p.k === 'inner') p.x += Math.sin(p.life * 7 + p.ph) * 4 * dt;
    else p.x += Math.sin(p.life * 3 + p.y * 0.2) * 3 * dt;
    if (bp > 0 && p.y > BLOW_TOP && p.y < L.blowZone.bottom) {
      var side = p.x >= MOUTH.x ? 1 : -1;
      p.vy += 160 * bp * dt;
      p.vx += side * 70 * bp * dt;
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    out.push(p);
  }
  G.particles = out;
}

// A fallen noodle arcs off the chopsticks and lands on the table beside or in front of the pot.
function tableFall(x, y, side) {
  var tx, ty;
  var F = L.fall, edge = side > 0 ? F.right : F.left;
  if (Math.random() < 0.25) { tx = rnd(F.front.x0, F.front.x1); ty = rnd(F.front.y0, F.front.y1); }
  else { tx = rnd(edge.x0, edge.x1); ty = rnd(F.side.y0, F.side.y1); }
  var g = MOTION.fall, vy = rnd(-60, -30);
  var T = (-vy + Math.sqrt(vy * vy + 2 * g * Math.max(10, ty - y))) / g;
  return { x: x, y: y, vx: (tx - x) / T, vy: vy, ty: ty, len: 5 };
}

function updateFalls(dt) {
  var out = [];
  for (var i = 0; i < G.falls.length; i++) {
    var f = G.falls[i];
    f.vy += MOTION.fall * dt; f.y += f.vy * dt; f.x += f.vx * dt;
    if (f.vy > 0 && f.y >= f.ty) {
      Snd.play('drop');
      if (G.tableBits.length < 160) G.tableBits.push({ x: Math.round(f.x), y: Math.round(f.ty), len: 3 + Math.floor(Math.random() * 4) });
      for (var j = 0; j < 2; j++) {
        G.splashes.push({ x: f.x, y: f.ty, vx: rnd(-14, 14), vy: rnd(-25, -45), life: 0, max: MOTION.splashTime, col: PAL.soup.base });
      }
    } else out.push(f);
  }
  G.falls = out;
  var so = [];
  for (var k = 0; k < G.splashes.length; k++) {
    var s = G.splashes[k];
    s.life += dt; if (s.life >= s.max) continue;
    s.vy += MOTION.splash * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    so.push(s);
  }
  G.splashes = so;
}
