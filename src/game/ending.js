// What happens between the last bite and the result screen. A tap or a key skips it.
// Passed: he blows the soup cold and drinks it in one go. Failed: he hides behind the table.
// Each ending is a list of cuts. To change, reorder or drop one, edit ENDINGS.
const ENDINGS = {
  fail: ['hide'],
  pass: ['cool', 'raise', 'drink', 'lower', 'relief'],
  best: ['cool', 'raise', 'drink', 'toss', 'hat']
};
// How far the pot moves up from the table, in art pixels.
const POT_LIFT = {
  mouth: -(POT_Y - L.pot.rimRy - MOUTH.y - 2),   // its far rim meets the lower lip
  gulp: -12,                                     // tips this much further with every gulp
  away: -300
};
const GULP_AT = [0, 0.34, 0.64];
const DRUNK = POT_LIFT.mouth + GULP_AT.length * POT_LIFT.gulp;
const HAT_Y = 92, HAT_HIT = 0.28;
const HIDE = { from: 0.2, peek: 2, step: 27, eyes: 72 };   // seconds, then art pixels
function soft(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
// Hops after a landing, each [seconds, height].
function hops(t, list) {
  if (t < 0 || reduceMotion) return 0;
  for (const [time, height] of list) {
    if (t < time) return -Math.round(height * Math.sin(Math.PI * t / time));
    t -= time;
  }
  return 0;
}
// The smile of a perfect bite, from the moment after the swallow.
function smilePose(t) {
  return reactionPose('perfect', MOTION.reaction + MOTION.gulp + Math.max(0, t), { k: 1, reactionAt: MOTION.reaction, coreHot: false });
}
// Red when he burnt himself twice, glum when the points were short.
function failPose(t) {
  const burnt = G.bowl.burns >= PARAMS.burnLimit;
  return reactionPose(burnt ? 'hot4' : 'cool4', MOTION.burst + MOTION.flood + t, { k: 1, reactionAt: MOTION.reaction, coreHot: false });
}

// time: seconds. beats: [second, name in BEATS, step]. view(t, k): what to paint at t, k runs 0..1.
const CUTS = {
  cool: {
    time: 0.7, blowUntil: 0.58, beats: [],
    view: (t) => ({ face: t < 0.58 ? 'blow' : 'idle', wind: t < 0.58, pot: 'full', dy: 0, laid: clamp(t / 0.15, 0, 1) })
  },
  raise: {
    time: 0.34, beats: [[0.05, 'raise'], [0.17, 'slosh']],
    view: (t) => ({ face: 'open', pot: 'full', dy: t < 0.05 ? 1 : Math.round(POT_LIFT.mouth * soft((t - 0.05) / 0.27)) })
  },
  drink: {
    time: 1.15, beats: GULP_AT.map((at, i) => [at + 0.03, 'gulp', i + 1]),
    view(t) {
      const done = GULP_AT.filter((at) => t >= at).length - 1, k = soft((t - GULP_AT[done]) / 0.12);
      const nod = k < 1 ? 2 : 0;
      return { face: 'calm', nod, pot: 'tipped', dy: Math.round(POT_LIFT.mouth + POT_LIFT.gulp * (done + k)) - nod };
    }
  },
  lower: {
    time: 0.6, beats: [[0.2, 'table']],
    view(t) {
      const k = clamp(t / 0.2, 0, 1);
      return { face: 'calm', pot: k < 0.3 ? 'tipped' : 'empty', dy: Math.round(DRUNK * (1 - k * k)) + hops(t - 0.2, [[0.1, 4], [0.07, 2]]),
        stickHop: hops(t - 0.2, [[0.1, 3]]) };
    }
  },
  relief: {
    time: 1, beats: [[0.02, 'sigh']],
    view: (t) => ({ pose: smilePose(t), pot: 'empty', dy: 0 })
  },
  toss: {
    time: 0.28, beats: [[0.07, 'toss']],
    view(t) {
      const k = clamp((t - 0.07) / 0.2, 0, 1), crouch = t < 0.07 ? 3 : 0;
      return { face: 'calm', nod: crouch, pot: 'tipped', dy: Math.round(DRUNK + crouch + (POT_LIFT.away - DRUNK) * k * k) };
    }
  },
  hat: {
    time: 1.55, beats: [[HAT_HIT - 0.12, 'fall'], [HAT_HIT, 'head'], [HAT_HIT + 0.42, 'drip'], [HAT_HIT + 0.55, 'sigh']],
    view(t) {
      const after = t - HAT_HIT, pose = smilePose(after - 0.3);
      if (after < 0) return { face: 'calm', pot: 'hat', dy: HAT_Y - POT_Y - Math.round(1300 * -after) };
      // Both stop for an instant where they meet, then his head comes back up under the pot.
      const dip = Math.round(4 * (1 - soft((after - 0.05) / 0.12)));
      pose.dy += dip;
      const drip = after - 0.32;
      return { pose, pot: 'hat', dy: HAT_Y - POT_Y + pose.dy + hops(after - 0.05, [[0.14, 5], [0.09, 2]]),
        dx: after < 0.5 && !reduceMotion ? Math.round(2 * Math.sin(after * 42) * (1 - after / 0.5)) : 0,
        drip: drip > 0 && drip < 0.4 ? { x: L.pot.x + 38, y: HAT_Y + 4 + Math.round(330 * drip * drip) } : null };
    }
  },
  hide: {
    time: 2.4, beats: [[HIDE.from, 'fail'], ...WAH_AT.map((at) => [HIDE.from + at, 'sink']), [HIDE.peek, 'peek']],
    view(t) {
      const deep = WAH_AT.reduce((sum, at) => sum + HIDE.step * soft((t - HIDE.from - at) / 0.16), 0);
      return { pose: failPose(t), pot: 'left', dy: 0, laid: clamp(t / 0.15, 0, 1),
        sink: Math.round(lerp(deep, HIDE.eyes, soft((t - HIDE.peek) / 0.12))) };
    }
  }
};

function endBowl() { startEnding(ENDINGS[M.gradeOf(G.bowl)]); }

function startEnding(cuts) {
  G.phase = 'ending';
  Snd.ending(true);
  G.ending = { cuts, at: 0, t: 0, played: 0 };
  G.beats = [];
  G.firstBowl = false;
  $('blow').classList.add('hidden');
  updateHud();
}

function updateEnding(dt) {
  const e = G.ending, before = CUTS[e.cuts[e.at]];
  e.t += dt;
  updateBeats(dt);
  if (e.t >= before.time) { e.t -= before.time; e.at++; e.played = 0; }
  const cut = CUTS[e.cuts[e.at]];
  if (!cut) { finishEnding(); return; }
  if (cut.blowUntil) G.bowl.Tb = Math.max(PARAMS.Ta, G.bowl.Tb - 110 * dt);     // the pot stops steaming
  while (cut.beats[e.played] && e.t >= cut.beats[e.played][0]) {
    const [, name, step = 1] = cut.beats[e.played++];
    playBeat(name, step, POT_Y + cut.view(e.t, e.t / cut.time).dy);
  }
  Snd.loop('blow', e.t < (cut.blowUntil || 0));
}

function finishEnding() {
  Snd.loop('blow', false);
  cv.style.translate = '';
  showResult();
}

function skipEnding() { if (G.ending.at || G.ending.t > MOTION.guard) finishEnding(); }

function drawEndingBoss(p, v) {
  p.ctx.save();
  if (v.sink) {
    p.ctx.beginPath(); p.ctx.rect(0, 0, W, L.tableY); p.ctx.clip();      // the table hides him
    p.ctx.translate(0, v.sink);
  }
  if (v.pose) drawReactionFace(p, v.pose, G.t, FIG);
  else parts.face(p, v.face, { t: G.t, fx: { k: 1, dy: v.nod || 0 }, lookDown: v.pot === 'full', fig: FIG });
  if (v.pose && v.pose.step === 'hot4') drawReactionBits(p, v.pose, FIG);
  p.ctx.restore();
}

function drawEnding(p) {
  const e = G.ending, cut = CUTS[e.cuts[e.at]], v = cut.view(e.t, e.t / cut.time);
  drawEndingBoss(p, v);
  if (v.pot === 'left') parts.pot(p, { mound: potMound() });
  else {
    if (v.pot !== 'hat') parts.liftedShadow(p, v);
    if (v.pot === 'full' || v.pot === 'empty') parts.openPot(p, { dy: v.dy, full: v.pot === 'full' });
    else parts.tippedPot(p, { dy: v.dy, dx: v.dx, flip: v.pot === 'hat' });
  }
  for (const bit of G.tableBits) parts.tableBit(p, bit);
  if (v.pose && v.pose.step === 'perfect') drawReactionBits(p, v.pose, FIG);
  if (v.drip) p.R(v.drip.x, v.drip.y, 2, 4, PAL.soup.base);
  drawParticles(p);
  if (v.wind) parts.wind(p, { t: G.t, bundle: { x: L.pot.x, y: POT_Y - 10 }, power: 1, mouth: MOUTH });
  p.ctx.save();
  p.ctx.translate(0, v.stickHop || 0);
  parts.chopsticks(p, { x: L.rest.x, y: L.rest.y, laidDown: v.laid === undefined ? 1 : v.laid });
  p.ctx.restore();
  drawBeats(p);
}
