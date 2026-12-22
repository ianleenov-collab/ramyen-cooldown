// how the boss moves: the face after a bite, his smile, his failure.
function biteFaceFx(res) {
  var coreHot = !!res.cause;
  var reactionAt = coreHot ? MOTION.burst : MOTION.reaction;
  return {
    // Reactions grow with the noodles left on the chopsticks, against an average bite.
    k: clamp(res.a / PARAMS.biteSize, 0.4, 1.4),
    coreHot: coreHot, reactionAt: reactionAt,
    cardAt: MOTION.card, nextAt: MOTION.next
  };
}

function reactionPose(step, t, fx) {
  var m = MOTION, age = t - fx.reactionAt, k = fx.k;
  var f = { step: step, mode: step, t: t, k: k, dy: 0, chew: 0, red: true, flood: 1, age: age };
  if (step === 'cool1') {
    // Hold the mouth still, then resume chewing at a slower pace.
    if ((t < m.setDown && age >= 0) || (t >= m.chewAgain && t < m.chewEnd && (t - m.chewAgain) % m.chew < m.chew / 2)) f.chew = 2;
  } else if (step === 'cool2') {
    f.laidDown = clamp((t - m.setDown) / m.slowLay, 0, 1);
    if (age >= 0 && t < m.chewEnd && age % m.chew < m.chew / 2) f.chew = 2;
  } else if (step === 'cool3' || step === 'cool4') {
    f.laidDown = clamp((t - m.setDown) / m.fastLay, 0, 1);
    f.potOffset = Math.round(5 * clamp((t - m.setDown - m.fastLay) / m.potSlide, 0, 1));
  }
  // Surface heat freezes the wide-eyed face first. Hidden heat uses
  // that same beat for calm chewing, so both bursts start at 0.55 s.
  f.startled = fx.coreHot && age >= 0 && age < m.startled;
  f.burstAge = t - m.burst;
  if (step === 'calm' || step === 'perfect') {
    if (t < m.open) f.mode = 'open';
    else if (age < 0) {
      f.mode = 'chew';
      f.bulge = Math.round((1 + 4 * k) * Math.abs(Math.sin((t - m.open) * Math.PI / m.bulge)));
    } else if (age < m.gulp) {
      f.mode = 'idle';
      f.gulp = Math.round(5 * k * Math.sin(age * Math.PI / m.gulp));
    } else {
      if (step === 'perfect' && t < m.chewAgain) f.mode = 'calm';
      f.dy = Math.round((1 + k) * Math.sin(Math.PI * clamp((age - m.gulp) / m.nod, 0, 1)));
    }
  } else if (age < 0) f.mode = 'chew';
  else if (step === 'hot4') {
    f.flood = clamp(f.burstAge / m.flood, 0, 1);
    f.red = f.flood === 1;
  } else if (step === 'hot3') {
    f.dy = -(k >= 1 ? 3 : 2);
    f.pant = age < m.pantEnd && age % m.pant > m.pantOpen;
  } else if (step === 'hot2') {
    f.bulge = Math.round(2 + 3 * k);
  } else if (step === 'hot1' && age >= m.pantEnd) {
    f.mode = 'idle';
    f.gulp = Math.round(4 * k * Math.sin(Math.PI * clamp((age - m.pantEnd) / m.slowLay, 0, 1)));
  }
  return f;
}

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
