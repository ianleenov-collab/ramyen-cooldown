// one bowl from the first pick to the last verdict card.
function parseHash() {
  var m = /^#b(\d{5})(&|$)/.exec(location.hash || '');
  return m ? parseInt(m[1], 10) : 0;
}
function randomSeed() { return 10000 + Math.floor(Math.random() * 90000); }
function openBowl(sharedSeed) { newBowl(sharedSeed || randomSeed(), false); }
function writeHash(seed) {
  var extra = (/&.*$/.exec(location.hash || '') || [''])[0];
  try { history.replaceState(null, '', '#b' + seed + extra); } catch (e) { try { location.hash = 'b' + seed + extra; } catch (e2) {} }
}

function resetVisuals() {
  G.bundle.x = HOLD.x; G.bundle.y = POT_Y; G.bundle.vx = 0; G.bundle.vy = 0;
  G.sway.x = 0; G.sway.v = 0;
  G.fingers.clear(); G.grip = G.back = null; G.guardUntil = 0;
  G.pickId = G.finishId = G.dragId = null; G.autoLift = G.dragActive = false;
  G.blowIds = {}; G.blowCount = 0;
  G.space = false; G.kbDown = false; G.kbLastDir = 0;
  G.cardShown = false;
  Snd.loop('blow', false); Snd.loop('wind', false);
  G.shakeSm = 0; G.kbShake = 0;
  G.faceMode = 'idle'; G.res = null; G.preview = null; G.shakeT = 0;
  G.particles = []; G.falls = []; G.splashes = [];
  G.acc = { surf: 0, inner: 0, pot: 0, drop: 0 };
  G.dropAcc = 0; G.dropSide = 1;
  show('card', false);
}

function newBowl(seed, skipStart) {
  resetShare();
  G.seed = seed;
  G.bowl = M.createBowl(seed);
  writeHash(seed);
  resetVisuals();
  G.tableBits = [];
  $('chip').classList.remove('crossed');
  show('result', false);
  if (skipStart) {
    show('start', false);
    beginPick();
  } else {
    G.phase = 'start';
    $('s-comic').classList.remove('shown');
    drawComic();
    show('start', true);
    M.startPick(G.bowl);
    setBlowEnabled(false);
  }
  updateHud();
}

function beginPick() {
  M.startPick(G.bowl);
  G.phase = 'pick';
  G.kbDown = G.autoLift = G.cardShown = false;
  G.pickId = G.finishId = null;
  G.faceMode = 'idle';
  G.bundle.x = HOLD.x; G.bundle.y = POT_Y; G.bundle.vx = G.bundle.vy = 0;
  G.sway.x = G.sway.v = 0;
  setBlowEnabled(false);
  updateHud();
}

function setBlowEnabled(on) {
  var b = $('blow');
  b.disabled = !on;
  if (!on) {
    b.classList.remove('on', 'empty');
    G.blowIds = {}; G.blowCount = 0; G.space = false;
    G.bowl.lock = G.bowl.blowingNow = false; G.bowl.blowPower = 0;
    Snd.loop('blow', false);
  }
}

function doLift(id = null) {
  var b = G.bowl;
  // A tap can finish before the first simulation frame. Wind the full seeded bite.
  if (b.aTarget < b.size) {
    G.autoLift = true;
    G.finishId = id;
    return;
  }
  G.autoLift = false;
  G.pickId = G.finishId = null;
  M.liftBite(b);
  Snd.loop('wind', false);
  Snd.play('lift');
  G.phase = 'hold';
  G.lifting = true;
  G.bundle.x = L.liftStart.x; G.bundle.y = L.liftStart.y; G.bundle.vx = 0; G.bundle.vy = MOTION.lift.vy;
  G.sway.x = 0; G.sway.v = 0; G.sway.cycle = 0;
  G.shakeSm = 0; G.kbShake = 0;
  G.dragId = G.grip = G.back = null; G.dragActive = false;
  G.dropAcc = 0;
  G.swingDir = 0; G.swingTravel = 0; G.swingPeak = 0; G.lastShakeT = -1;
  G.eatFromY = HOLD.y;
  if (G.fingers.size) startGrip(G.fingers.keys().next().value, HOLD);
  setBlowEnabled(true);
  updateHud();
}

function eatNow() {
  if (G.phase !== 'hold') return;
  startReveal(M.eat(G.bowl));
}

function startReveal(res) {
  var over = clamp((res.P - PARAMS.burnFrom) / 10, 0, 1);
  var under = clamp((PARAMS.coolFrom - res.P) / 10, 0, 1);
  G.fx = biteFaceFx(res);
  G.fx.intensity = G.fx.k * (1 + over + under);
  G.shakeT = 0;
  cv.style.translate = '';
  show('card', false);
  G.res = res;
  G.phase = 'reveal';
  G.revealT = 0; G.cardShown = false;
  G.fingers.clear();
  G.dragId = G.grip = G.back = null; G.dragActive = G.kbDown = false;
  G.faceMode = 'chew';
  setBlowEnabled(false);
  Snd.play('eat');
  updateHud();
}

function biteFaceFx(res) {
  var coreHot = !!res.cause;
  var reactionAt = coreHot ? MOTION.burst : MOTION.reaction;
  return {
    // Absolute amount eaten relative to an average bite, including any spilled strands.
    k: clamp(res.a / PARAMS.biteSize, 0.4, 1.4),
    coreHot: coreHot, reactionAt: reactionAt,
    cardAt: MOTION.card, nextAt: MOTION.next
  };
}


function showCard(restore = false) {
  var r = G.res, b = G.bowl;
  G.cardShown = true;
  paintVerdict($('card'), $('c-sign'), r.verdict);
  $('c-temp').textContent = Math.round(r.P) + '°C';
  $('c-verdict').textContent = r.verdictText;
  var coreGap = Math.round(r.C) - Math.round(r.S) >= 8;
  $('c-sc').textContent = coreGap ? '겉 ' + Math.round(r.S) + '°C 속 ' + Math.round(r.C) + '°C' : '';
  $('c-amt').textContent = r.points ? '+' + r.points + '점' : '0점';
  $('c-amt').style.color = UI[pointInk(r)];
  $('c-cause').textContent = r.cause || '시킨 온도 ' + bandText(r.order);
  show('card', true);
  updateHud();
  if (!restore && r.points) {
    Snd.play('point', { points: r.points });
    if (!G.preview && b.score >= GOAL.pass && b.score - r.points < GOAL.pass) {
      $('chip').classList.add('crossed');
      Snd.play('pass', { delay: r.points * POINT_GAP + 0.02 });
    }
  }
}

function startReaction() {
  var r = G.res;
  // Timed mouth puffs are drawn separately from the continuous steam.
  G.faceMode = 'reaction';
  Snd.play(G.fx.coreHot ? 'core' : r.step);
  if (r.verdict === 'burn') {
    if (r.step === 'hot4' && !reduceMotion) G.fx.shakeDuration = MOTION.shake + MOTION.extraShake * G.fx.intensity;
    try { if (navigator.vibrate) navigator.vibrate([30, 40, 60]); } catch (e) {}
  }
}

function advanceReveal() {
  if (G.phase !== 'reveal' || !G.cardShown || G.revealT + 1e-9 < G.fx.nextAt) return;
  show('card', false);
  G.guardUntil = G.t + MOTION.guard;
  G.shakeT = 0;
  cv.style.translate = '';
  if (G.preview) {
    Object.assign(G, G.preview);
    G.preview = null;
    if (G.phase === 'reveal') {
      // Restore the actual bite without replaying its sound or vibration.
      if (G.cardShown) showCard(true);
      return;
    }
    show('start', G.phase === 'start');
    show('result', G.phase === 'result');
    setBlowEnabled(G.phase === 'hold');
    updateHud();
    return;
  }
  if (G.bowl.done) showResult();
  else { G.faceMode = 'idle'; beginPick(); }
}
