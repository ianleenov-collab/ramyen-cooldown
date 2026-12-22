// paints one frame from G.
// Helpers take a pen, so the stage, the comic panels and the result card share them.
// The boss glances down at the pot while picking and holding.
function lookDown() { return G.phase === 'hold' || G.phase === 'pick'; }

// The comic uses the original geometry. Stage and result portraits pass their own figures.
function drawFace(p, mode, t, fx, fig) { parts.face(p, mode, { t: t, fx: fx, lookDown: lookDown(), fig: fig }); }

function drawReactionFace(p, f, t, fig) {
  parts.reactionFace(p, f, { t: t, lookDown: lookDown(), fig: fig });
}

function drawReactionBits(p, f, fig) { parts.reactionBits(p, f, { large: true, fig: fig }); }

// Noodles still in the soup. While winding, the share on the chopsticks has left the pot.
function potMound() {
  var b = G.bowl;
  return G.phase === 'pick' ? Math.max(0, b.R - b.aTarget) : Math.max(0, b.R);
}

function windingType() {
  var b = G.bowl;
  return G.phase === 'pick' && (holdingPick() || G.autoLift) && b.aTarget > 0 ? M.pickType(b) : null;
}

function drawPickScene(p) {
  var type = windingType();
  // While winding, the bundle grows in the soup and the tips twirl with it.
  var tip = type ? parts.windingNoodles(p, { type: type, amount: G.bowl.aTarget, ang: G.twirlA })
    : { x: G.tipX, y: G.tipY };
  parts.chopsticks(p, { x: tip.x, y: tip.y });
}

function edgeTip(bd, a, c, side, stretch) { return Art.bundleTip(bd, a, c, side, stretch, G.sway.x); }

function drawBundle(p) {
  var b = G.bowl, bd = G.bundle;
  parts.bundle(p, { x: bd.x, y: bd.y, a: b.a, c: b.c, shake: G.shakeSm, t: G.t, sway: G.sway.x,
    dropSide: G.dropSide, dropStretch: Math.min(1, G.dropAcc / STRAND) });
}

// Steam look stays as tuned: fade in over the first 20 % of life, one pixel larger after half.
function drawParticles(pn) {
  for (var i = 0; i < G.particles.length; i++) {
    var p = G.particles[i];
    var f = p.life / p.max;
    var al = p.a * (f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8);
    pn.ctx.globalAlpha = clamp(al, 0, 1);
    var s = p.size + (p.k === 'inner' ? 0 : (f > 0.5 ? 1 : 0));
    pn.R(p.x, p.y, s, s, p.k === 'inner' ? PAL.steam.core : PAL.steam.base);
  }
  pn.ctx.globalAlpha = 1;
}

function render() {
  var b = G.bowl, p = stagePen;
  ctx.imageSmoothingEnabled = false;
  parts.room(p);
  if (G.phase === 'ending') { drawEnding(p); return; }
  var mode = G.faceMode;
  if (G.phase === 'start' || G.phase === 'result') mode = 'idle';
  var pose = G.phase === 'reveal' ? reactionPose(G.res.step, G.revealT, G.fx) : null;
  if (pose) drawReactionFace(p, pose, G.revealT, FIG);
  else drawFace(p, mode, G.t, null, FIG);
  parts.pot(p, { mound: potMound(), offset: pose && pose.potOffset });
  for (var j = 0; j < G.tableBits.length; j++) parts.tableBit(p, G.tableBits[j]);
  // Steam lies behind the noodles while they are wound, and in front once they are lifted.
  if (b) {
    if (G.phase === 'pick') {
      drawParticles(p);
      drawPickScene(p);
    } else if (G.phase === 'hold') {
      drawBundle(p);
      parts.chopsticks(p, { x: G.bundle.x, y: G.bundle.y, back: G.back });
      drawParticles(p);
      if (b.blowingNow) parts.wind(p, { t: G.t, bundle: G.bundle, power: b.blowPower, mouth: MOUTH });
      parts.mouthZone(p, { t: G.t, inside: G.dragActive && inMouthZone(), mouth: MOUTH });
    } else {
      if (pose) drawReactionBits(p, pose, FIG);
      drawParticles(p);
      parts.chopsticks(p, { x: L.rest.x, y: L.rest.y, laidDown: pose && pose.laidDown });
    }
  }
  for (var i = 0; i < G.falls.length; i++) parts.fallingNoodle(p, G.falls[i]);
  for (var k = 0; k < G.splashes.length; k++) parts.splash(p, G.splashes[k]);
}
