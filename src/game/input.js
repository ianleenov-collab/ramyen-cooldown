// touch, mouse and keyboard.
function toCanvas(e) {
  var r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}

function holdingPick() { return G.pickId !== null || G.kbDown; }

function cancelPick() {
  beginPick();
  Snd.loop('wind', false);
}

function clearInput() {
  G.fingers.clear();
  if (G.phase === 'pick' && (holdingPick() || G.autoLift)) cancelPick();
  if (G.dragActive) releaseGrip();
  stopBlow();
  G.kbDown = false;
  G.bowl.blowingNow = false; G.bowl.blowPower = 0;
  $('blow').classList.remove('on');
  Snd.loop('wind', false);
}

function pause() {
  G.paused = true;
  clearInput();
  Snd.rest();
}
function resume() {
  if (G.paused && !document.hidden) {
    lastT = performance.now();
    G.paused = false;
    if (Snd.mix) Snd.init();
  }
}

// Retain client coordinates for all stage fingers, including a waiting second grip.
function startGrip(id, origin) {
  var p = toCanvas(G.fingers.get(id));
  G.dragId = id; G.dragActive = true;
  G.grip = { x: origin.x, y: origin.y, lastX: origin.x, lastY: origin.y, start: p, rebase: false };
  G.dragX = G.prevX = origin.x; G.dragY = origin.y;
  G.dragSince = G.t; G.dragTrail = [{ t: G.t, y: G.dragY }];
  G.swingDir = G.swingTravel = G.swingPeak = 0;
  var weight = G.back ? G.back.weight : 0;
  G.back = { x: p.x, y: p.y, weight, from: weight, since: G.t };
}

function moveGrip(e) {
  var g = G.grip;
  if (g.rebase) {
    // Rotation can change client coordinates as well as the CSS scale.
    startGrip(G.dragId, { x: G.dragX, y: G.dragY });
    return;
  }
  var p = toCanvas(e);
  G.back.x = p.x; G.back.y = p.y;
  G.dragX = clamp(g.x + p.x - g.start.x, L.dragMargin, W - L.dragMargin);
  // A strong pull stops at the mouth instead of flying past it.
  G.dragY = clamp(g.y + p.y - g.start.y, MOUTH.y, HOLD.y + L.downLimit);
}

function releaseGrip() {
  G.back.from = G.back.weight; G.back.since = G.t;
  G.dragId = G.grip = null; G.dragActive = false;
  G.dragTrail = [];
}

// The tap that skips the ending lifts over the result buttons. It must not press them as well.
var skipTap = false;
function stageClick(e) {
  if (skipTap && e.detail) { e.preventDefault(); e.stopPropagation(); }
  skipTap = false;
}

function stagePointerDown(e) {
  if (e.target.closest && e.target.closest('button')) return;
  Snd.init();
  if (G.phase === 'reveal') { advanceReveal(); return; }
  if (G.phase === 'ending') { skipEnding(); skipTap = G.phase === 'result'; return; }
  if (G.t + 1e-9 < G.guardUntil || (G.phase !== 'pick' && G.phase !== 'hold')) return;
  G.fingers.set(e.pointerId, e);
  try { stage.setPointerCapture(e.pointerId); } catch (x) {}
  if (G.phase === 'pick') {
    if (G.pickId === null) G.pickId = e.pointerId;
  } else if (!G.dragActive) {
    var origin = G.lifting ? HOLD : G.bundle;
    // A settled bundle stops bobbing at the exact point that was grabbed.
    if (!G.lifting) G.bundle.vx = G.bundle.vy = 0;
    G.eatFromY = origin.y;
    startGrip(e.pointerId, origin);
  }
  e.preventDefault();
}

function stagePointerMove(e) {
  if (!G.fingers.has(e.pointerId)) return;
  G.fingers.set(e.pointerId, e);
  if (e.pointerId === G.dragId) moveGrip(e);
}

function stagePointerUp(e) {
  var id = e.pointerId, cancelled = e.type !== 'pointerup';
  // A normal up also produces lostpointercapture. Only cancel an outstanding grip.
  if (!G.fingers.has(id)) {
    if (e.type === 'pointercancel' && G.autoLift && id === G.finishId && !holdingPick()) cancelPick();
    return;
  }
  if (!cancelled) stagePointerMove(e);
  G.fingers.delete(id);
  var next = G.fingers.size ? G.fingers.keys().next().value : null;
  if (id === G.pickId) {
    G.pickId = next;
    if (!holdingPick()) {
      if (cancelled) cancelPick();
      else doLift(id);
    }
  } else if (id === G.dragId) {
    if (next !== null) startGrip(next, { x: G.dragX, y: G.dragY });
    else {
      var eat = !cancelled && inMouthZone();
      releaseGrip();
      if (eat) eatNow();
    }
  }
}

function inMouthZone() {
  // The mouth radius alone also admits short upward slips.
  return G.dragActive && G.eatFromY - G.dragY >= 0.6 * (HOLD.y - MOUTH.y) &&
    Math.hypot(G.dragX - MOUTH.x, G.dragY - MOUTH.y) <= MOUTH.r;
}

function blowDown(e) {
  Snd.init();
  if ($('blow').disabled) return;
  G.blowIds[e.pointerId] = true;
  G.blowCount = Object.keys(G.blowIds).length;
  try { $('blow').setPointerCapture(e.pointerId); } catch (x) {}
  e.preventDefault(); e.stopPropagation();
}
function blowUp(e) {
  if (G.blowIds[e.pointerId]) {
    delete G.blowIds[e.pointerId];
    G.blowCount = Object.keys(G.blowIds).length;
  }
}

// Down lifts and loosens, up eats, Space blows. Right goes on (start, next bite, result),
// and Space on the result asks for one more bowl. Left does nothing.
// Tab with Enter or Space still presses the buttons, as on any page.
function onKeyDown(e) {
  Snd.init();
  var k = e.key;
  if (k === ' ' || k === 'Spacebar') {
    var button = e.target.closest && e.target.closest('button, a[href]');
    if (button && button !== $('blow')) return;
    e.preventDefault();
    if (e.repeat) return;
    // Pressed while the noodles still come up, it blows once they are up.
    if (G.phase === 'pick' || G.phase === 'hold') G.space = true;
    // Not on a press that was still hurrying the ending along.
    else if (G.phase === 'result' && performance.now() - G.resultSince > 600) $('r-new').click();
    return;
  }
  if (!/^Arrow/.test(k)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (G.phase === 'pick' || G.phase === 'hold') {
    if (k === 'ArrowDown') { G.kbDown = true; G.keySince = G.t; }
    else if (k === 'ArrowUp') eatNow();
  } else if (k === 'ArrowRight') goOn();
}
function goOn() {
  if (G.phase === 'start') startFromScreen();
  else if (G.phase === 'reveal') advanceReveal();
  else if (G.phase === 'ending') skipEnding();
}
function onKeyUp(e) {
  var k = e.key;
  if (k === ' ' || k === 'Spacebar') G.space = false;
  if (k === 'ArrowDown' && G.kbDown) {
    G.kbDown = false;
    if (G.phase === 'pick' && G.pickId === null) doLift();
  }
}
