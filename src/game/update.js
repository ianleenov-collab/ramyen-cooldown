// what moves in one time step.
function wantsLoosen() {
  var since = G.t - MOTION.trail;
  if (G.dragActive) {
    // A rolling window in art pixels ignores hand jitter, but stops on the way to the mouth.
    var trail = G.dragTrail;
    trail.push({ t: G.t, y: G.dragY });
    while (trail.length > 1 && trail[1].t <= since) trail.shift();
    return G.dragSince <= since + 1e-9 && !inMouthZone() &&
      !trail.some(function (point) { return point.y - G.dragY > 3; });
  }
  return G.kbDown && G.keySince <= since + 1e-9 &&
    Math.hypot(G.bundle.x - MOUTH.x, G.bundle.y - MOUTH.y) > MOUTH.r;
}

function holdShake(dt, manual) {
  var c = G.bowl.c, pressed = wantsLoosen();
  var auto = pressed ? Math.min(1.1, 0.95 * M.spillStart(c)) : 0;
  var target = Math.max(manual, auto);
  G.shakeSm += (target - G.shakeSm) * (1 - Math.exp(-dt / PARAMS.shakeTau));
  G.shakeSm = clamp(G.shakeSm, 0, PARAMS.shakeMax);
  if (pressed && manual <= auto) {
    // M.step checks for spills AFTER loosening. Allow for this frame's decrease in c.
    var nextC = c - PARAMS.loosenRate * G.shakeSm ** 3 * dt;
    G.shakeSm = Math.min(G.shakeSm, M.spillStart(nextC));
  }

  var sw = G.sway;
  if (!pressed || manual > auto) { sw.cycle = 0; return 0; }
  var prev = sw.cycle;
  sw.cycle = (prev + dt * MOTION.loosenHz) % 1;
  var power = clamp((auto - 0.35) / 0.7, 0, 1);
  if ((prev < 0.25 && sw.cycle >= 0.25) || (prev < 0.75 && sw.cycle >= 0.75)) {
    Snd.play('shake', { strength: 0.08 + 0.18 * power });
  }
  // Drive the same spring as a drag. Its inertia eases the sticks back on release.
  return Math.sin(sw.cycle * 2 * Math.PI) * (reduceMotion ? 1 : 1.25 + 6.75 * power);
}

function moveBundle(dt, swing) {
  var bd = G.bundle, sw = G.sway, idle = MOTION.idle;
  var held = G.dragActive || G.kbDown;
  var spring = held ? MOTION.hold : G.lifting ? MOTION.lift : MOTION.return;
  var tx = held ? clamp((G.dragActive ? G.dragX : HOLD.x) + swing, L.dragMargin, W - L.dragMargin)
    : HOLD.x + Math.sin(G.t * idle.x) * idle.amount;
  var ty = G.dragActive ? G.dragY : held ? HOLD.y : HOLD.y + Math.sin(G.t * idle.y) * idle.amount;
  var x = bd.x, y = bd.y;
  // Apply normal finger travel one-for-one. The spring handles the lift, swing and return.
  if (G.dragActive) {
    var g = G.grip;
    var travel = G.dragX - g.lastX;
    bd.x += travel;
    sw.v -= 0.05 * travel / dt;
    bd.y += G.dragY - g.lastY;
    g.lastX = G.dragX; g.lastY = G.dragY;
  }
  // Substep slow frames. Leave room for rounding both ends on the pixel grid.
  var count = Math.ceil(dt * 60), h = dt / count;
  for (var i = 0; i < count; i++) {
    var ax = spring.k * (tx - bd.x) - spring.d * bd.vx;
    var ay = spring.k * (ty - bd.y) - spring.d * bd.vy;
    bd.vx += ax * h; bd.vy += ay * h;
    bd.x += bd.vx * h; bd.y += bd.vy * h;
    sw.v -= (MOTION.sway.k * sw.x + MOTION.sway.d * sw.v + ax * 0.05) * h;
    sw.x = clamp(sw.x + sw.v * h, -16, 16);
  }
  var step = Math.hypot(bd.x - x, bd.y - y);
  if (step > MOTION.maxStep) {
    bd.x = lerp(x, bd.x, MOTION.maxStep / step);
    bd.y = lerp(y, bd.y, MOTION.maxStep / step);
  }
  if (held || (Math.abs(bd.y - HOLD.y) <= 1 && Math.abs(bd.vy) < 8)) G.lifting = false;
  bd.x = clamp(bd.x, L.dragMargin, W - L.dragMargin);
  // Only the initial trip out of the soup starts below the downward stop.
  bd.y = clamp(bd.y, L.dragMargin, Math.max(y, HOLD.y + L.downLimit));
  if (G.back) {
    var duration = G.dragActive ? MOTION.grip : MOTION.release;
    var progress = Math.min(1, (G.t - G.back.since + 1e-9) / duration);
    G.back.weight = lerp(G.back.from, G.dragActive ? 1 : 0, progress);
    if (!G.dragActive && progress === 1) G.back = null;
  }
}

// ------------------------------------------------------------------ update
// Each phase returns true when it has just ended and this frame is over.
function updatePick(dt) {
  var b = G.bowl;
  var holding = holdingPick() || G.autoLift;
  M.updatePick(b, dt, holding);
  Snd.loop('wind', holding);
  if (G.autoLift && b.aTarget >= b.size) { doLift(); return true; }
  var tgt = holding ? L.pickTip : L.rest;
  G.tipX = lerp(G.tipX, tgt.x, 1 - Math.exp(-dt * MOTION.tipRate));
  G.tipY = lerp(G.tipY, tgt.y, 1 - Math.exp(-dt * MOTION.tipRate));
  if (holding) G.twirlA += dt * MOTION.twirlRate;
}

// Shake strength from pointer speed and arrow keys.
function swingInput(dt) {
  var raw = 0;
  if (G.dragActive) {
    // shakeSpeed and swingTravel are in the 360-wide interface coordinate system.
    var dxc = (G.dragX - G.prevX) * 2;
    var vx = dxc / Math.max(dt, 0.001);
    G.prevX = G.dragX;
    raw = Math.abs(vx) / PARAMS.shakeSpeed;
    const dir = Math.sign(vx);
    if (dir !== 0 && dir !== G.swingDir) {
      // Sound only at the turn of a real swing, not on finger tremor.
      if (G.swingDir !== 0 && G.swingTravel >= 14 && G.swingPeak >= 0.4 && G.t - G.lastShakeT >= 0.12) {
        G.lastShakeT = G.t;
        Snd.play('shake', { strength: 0.96 + 0.08 * clamp(G.swingPeak / PARAMS.shakeMax, 0, 1) });
      }
      G.swingDir = dir; G.swingTravel = 0; G.swingPeak = 0;
    }
    G.swingTravel += Math.abs(dxc);
    G.swingPeak = Math.max(G.swingPeak, raw);
  }
  G.kbShake *= Math.exp(-dt * MOTION.keyDecay);
  if (G.kbShake < 0.02) { G.kbShake = 0; }
  return Math.max(raw, G.kbShake);
}

function updateHold(dt) {
  var b = G.bowl;
  var swing = holdShake(dt, swingInput(dt));

  var blowing = G.blowCount > 0 || G.space;
  var locked = b.lock;
  M.step(b, dt, { blowing: blowing, shakeI: G.shakeSm });
  if (!locked && b.lock) Snd.play('empty');
  // The end strand stretches before it falls on the table.
  G.dropAcc += b.lastDrop;
  if (G.dropAcc >= STRAND) {
    var tip = edgeTip(G.bundle, b.a, b.c, G.dropSide, 1);
    G.falls.push(tableFall(tip.x, tip.y, G.dropSide));
    G.dropAcc -= STRAND;
    G.dropSide *= -1;
  }
  if (b.a < 0.004) {      // everything fell off: this bite is lost
    b.a = 0;
    eatNow();
    return true;
  }
  moveBundle(dt, swing);
  var bd = G.bundle;

  // face
  if (blowing && b.blowingNow) G.faceMode = 'blow';
  else if (Math.hypot(bd.x - MOUTH.x, bd.y - MOUTH.y) < MOUTH.r + L.openPad && G.dragActive) G.faceMode = 'open';
  else G.faceMode = 'idle';

  // blow button visuals
  var bb = $('blow');
  bb.style.setProperty('--b', b.B.toFixed(3));
  bb.classList.toggle('on', b.blowingNow);
  bb.classList.toggle('empty', b.lock);
  Snd.loop('blow', G.phase === 'hold' && b.blowingNow);
}

function updateReveal(dt) {
  var b = G.bowl, waiting = !canAdvance();
  G.revealT += dt;
  M.coolBowl(b, dt);
  M.recoverBreath(b, dt);
  if (G.faceMode === 'chew' && G.revealT + 1e-9 >= G.fx.reactionAt) startReaction();
  if (!G.cardShown && G.revealT + 1e-9 >= G.fx.cardAt) showCard();
  if (waiting && canAdvance()) updateHud();
}

function shakeScreen() {
  if (G.phase === 'ending') cv.style.translate = '0 ' + 2 * Math.round(beatPush()) + 'px';
  else if (G.phase === 'reveal' && G.fx.shakeDuration) {
    G.shakeT = Math.max(0, G.fx.shakeDuration - (G.revealT - G.fx.reactionAt));
    var amp = G.shakeT > 0 ? 1 + G.fx.intensity : 0;       // art pixels, two screen pixels each
    var jolt = function () { return 2 * Math.round(rnd(-amp, amp)) + 'px'; };
    cv.style.translate = amp ? jolt() + ' ' + jolt() : '';
  } else if (cv.style.translate) cv.style.translate = '';
}

function update(dt) {
  G.t += dt;
  var b = G.bowl;
  if (!b) return;

  if (G.phase !== 'pick') Snd.loop('wind', false);
  else if (updatePick(dt)) return;

  if (G.phase === 'hold') {
    if (updateHold(dt)) return;
  } else {
    if (G.phase !== 'ending') Snd.loop('blow', false);
    $('blow').style.setProperty('--b', b.B.toFixed(3));
    G.shakeSm = 0;
  }

  if (G.phase === 'reveal') updateReveal(dt);
  if (G.phase === 'ending') updateEnding(dt);
  shakeScreen();
  emitSteam(dt);
  updateParticles(dt);
  updateFalls(dt);
  updateHudSlow(dt);
}

var hudClock = 0;
function updateHudSlow(dt) {
  hudClock += dt;
  if (hudClock > 0.1) { hudClock = 0; updateHud(); }
}
