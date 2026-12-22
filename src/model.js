/* model.js - pure game model for "라면 식히기". No DOM.
 * Browser: window.RamenModel   Node: module.exports
 */
(function (root) {
  'use strict';

  // All tunable constants live here.
  var PARAMS = {
    Ta: 22,
    bites: 5,
    // Temperature bands: burn 81+, good 73-80, ok 65-72, cool 55-64, cold below.
    burnFrom: 81, lo: 73, hi: 80, okFrom: 65, coolFrom: 55,
    // Each bite follows one order from the juniors: the ordered band 3, the band between 1, else 0.
    // Scores add up; nothing multiplies.
    points: {
      hot: { burn: 0, good: 3, ok: 1, cool: 0, cold: 0, lost: 0 },
      cool: { burn: 0, good: 0, ok: 1, cool: 3, cold: 0, lost: 0 }
    },
    orders: ['hot', 'hot', 'hot', 'cool', 'cool'],   // same mix in every bowl, first bite always hot
    burnLimit: 2,
    // bowl
    TbStart: 98, TbJitter: 1, TbFall: 0.10, TbFloor: 93,
    // pick (twirl)
    // bites differ in size (seen on the chopsticks); size changes cooling, never the score
    biteSize: 0.2, sizeSpread: 0.4, pickTime: 0.6, lostUnder: 0.5,
    // every bite comes up from a different spot of the pot
    heatSpread: 19, tangleOdds: [0.34, 0.70],
    // clump
    clumpRanges: { loose: [0.15, 0.30], mid: [0.45, 0.60], tangle: [0.80, 0.92] },
    clumpFloor: 0.12, loosenRate: 0.19,
    // start temps
    surfOffset: -2, coreOffset: 1,
    // breath
    breathUse: 0.38, breathRecover: 0.55,
    blowBase: 0.25, blowGain: 0.75,
    // shake
    shakeSpeed: 600, shakeMax: 1.5, shakeTau: 0.15,
    // heat exchange
    sizeBase: 1.6, sizePerA: 3, sizeMin: 0.7, sizeMax: 1.4,
    airBase: 0.008, airBlow: 0.46, airShake: 0.002,
    scBase: 0.005, scGain: 0.76,
    scToSurf: 0.6, coreAir: 0.08,
    // losses
    dropStart: 1.3, dropLoose: 0.30, dropTight: 0.60, dropRate: 0.9,
    fatigueStart: 8, fatigueRate: 0.25,
    // perception
    wBase: 0.72, wGain: 0.6, wHalf: 0.08, wMin: 0.1, wMax: 0.8
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function rand(rng, lo, hi) { return lo + (hi - lo) * rng(); }

  function drawOrders(seed) {
    var rng = mulberry32(seed * 17 + 5), list = PARAMS.orders.slice();
    for (var i = list.length - 1; i > 1; i -= 1) {
      var j = 1 + Math.floor(rng() * i), t = list[i];
      list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  function createBowl(seed) {
    var P = PARAMS;
    var rng = mulberry32(seed);
    return {
      orders: drawOrders(seed),
      seed: seed,
      Tb: P.TbStart + rand(rng, -P.TbJitter, P.TbJitter),
      R: 1,
      spilled: 0,         // noodles that fell off the chopsticks: lost on the table
      biteIndex: 0,
      bites: [],
      score: 0,
      burns: 0,
      done: false,
      phase: 'pick',
      holdT: 0, aTarget: 0,
      type: null, a: 0, c: 0.5, S: 0, C: 0,
      B: 1, lock: false, blowPower: 0, blowingNow: false,
      shakeI: 0, rng: null, lastDrop: 0, time: 0
    };
  }

  function startPick(s) {
    var P = PARAMS;
    s.phase = 'pick';
    s.type = null;
    s.holdT = 0; s.aTarget = 0; s.a = 0;
    s.shakeI = 0; s.blowPower = 0; s.blowingNow = false;
    s.rng = mulberry32(s.seed * 31 + s.biteIndex);
    s.tangleRoll = s.rng();
    s.heatRoll = s.rng();
    s.size = P.biteSize * rand(s.rng, 1 - P.sizeSpread, 1 + P.sizeSpread);
  }

  // The floor keeps every order possible, however long the player waits.
  function coolBowl(s, dt) { s.Tb = Math.max(PARAMS.TbFloor, s.Tb - PARAMS.TbFall * dt); s.time += dt; }

  function recoverBreath(s, dt) {
    s.B = Math.min(1, s.B + PARAMS.breathRecover * dt);
  }

  function updatePick(s, dt, holding) {
    var P = PARAMS;
    dt = Math.min(dt, 0.05);
    coolBowl(s, dt);
    recoverBreath(s, dt);
    if (holding) {
      s.holdT += dt;
      s.aTarget = s.size * Math.min(1, s.holdT / P.pickTime);
    }
  }

  function pickType(s) {
    var odds = PARAMS.tangleOdds;
    return s.tangleRoll < odds[0] ? 'loose' : s.tangleRoll < odds[1] ? 'mid' : 'tangle';
  }

  function liftBite(s) {
    var P = PARAMS;
    s.type = pickType(s);
    var a = s.size;
    s.R = Math.max(0, s.R - P.biteSize);
    s.a = a;
    s.spill = 0;
    var range = P.clumpRanges[s.type];
    s.c = rand(s.rng, range[0], range[1]);
    var heat = s.Tb - P.heatSpread * s.heatRoll;
    s.S = heat + P.surfOffset;
    s.C = heat + P.coreOffset;
    s.phase = 'hold';
    s.holdT = 0;
    return a;
  }

  // input = { blowing: bool, shakeI: number 0..shakeMax }
  function step(s, dt, input) {
    var P = PARAMS;
    dt = Math.min(dt, 0.05);
    var want = !!input.blowing;
    if (!want) s.lock = false;
    var blowing = want && !s.lock && s.B > 0;
    if (blowing) {
      s.B -= P.breathUse * dt;
      if (s.B <= 0) { s.B = 0; s.lock = true; blowing = false; }
    } else {
      recoverBreath(s, dt);
    }
    s.blowingNow = blowing;
    s.blowPower = blowing ? P.blowBase + P.blowGain * s.B : 0;
    var shakeI = clamp(input.shakeI || 0, 0, P.shakeMax);
    s.shakeI = shakeI;

    var sizeF = clamp(P.sizeBase - P.sizePerA * s.a, P.sizeMin, P.sizeMax);
    var kAir = (P.airBase + P.airBlow * s.blowPower + P.airShake * shakeI) * sizeF;
    var one = 1 - s.c;
    var kSC = P.scBase + P.scGain * one * one;
    var S = s.S, C = s.C;
    s.S = S + (-kAir * (S - P.Ta) + P.scToSurf * kSC * (C - S)) * dt;
    s.C = C + (-kSC * (C - S) - P.coreAir * kAir * one * (C - P.Ta)) * dt;
    s.c = Math.max(P.clumpFloor, s.c - P.loosenRate * shakeI * shakeI * shakeI * dt);

    // A fan sheds strands immediately. A tight knot resists even a strong shake.
    var grip = clamp((s.c - P.dropLoose) / (P.dropTight - P.dropLoose), 0, 1);
    var dropStartEff = P.dropStart * grip;
    var drop = Math.max(0, shakeI - dropStartEff) * P.dropRate * s.a * dt;
    s.holdT += dt;
    var slip = P.fatigueRate * Math.max(0, s.holdT - P.fatigueStart) * s.a * dt;
    var lost = Math.min(s.a, drop + slip);
    s.a -= lost; s.spill += lost; s.spilled += lost;   // fallen noodles land on the table and are lost
    s.lastDrop = drop + slip;   // all visible losses (shake drop + slip)
    coolBowl(s, dt);
  }

  // Steam is the only temperature clue, so every band looks different:
  // clouds above 80, puffs that thin out down to 65, single strands down to 55, nothing below.
  var STEAM = [[54, 0], [64, 0], [68, 14], [72, 25], [76, 40], [81, 60], [92, 78]];
  function ramp(points, x) {
    for (var i = 1; i < points.length; i += 1) {
      if (x <= points[i][0]) {
        var a = points[i - 1], b = points[i];
        return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1);
      }
    }
    return points[points.length - 1][1];
  }
  function steamRates(s) {
    var gap = clamp((s.C - s.S - 3) / 47, 0, 1), size = 0.6 + 2 * s.a;
    return {
      surf: { heat: clamp((s.S - 50) / 40, 0, 1), rate: ramp(STEAM, s.S) * size },
      strand: { rate: s.S < PARAMS.coolFrom ? 0 : ramp([[55, 1.1], [64, 2.2], [68, 1.2], [73, 0]], s.S) },
      inner: { heat: gap, rate: 55 * gap * s.c }
    };
  }

  function perceived(s) {
    var P = PARAMS;
    var w = clamp(P.wBase + P.wGain * s.c * (s.a / (s.a + P.wHalf)), P.wMin, P.wMax);
    return s.S + (s.C - s.S) * w;
  }

  // Face step by temperature and order. Eating cool on request is the one bite he enjoys.
  function stepOf(p, order) {
    var P = PARAMS;
    if (p >= P.burnFrom) return p >= P.burnFrom + 8 ? 'hot4' : 'hot3';
    if (p >= P.lo) return 'hot2';   // red face, holding it in
    if (p >= P.okFrom) return order === 'cool' ? 'hot1' : 'good';
    if (p >= P.coolFrom) return order === 'cool' ? 'perfect' : p >= P.coolFrom + 5 ? 'cool1' : 'cool2';
    return p >= P.coolFrom - 10 ? 'cool3' : 'cool4';
  }
  // The temperatures an order asks for.
  function bandOf(order) {
    var P = PARAMS;
    return order === 'cool' ? [P.coolFrom, P.okFrom - 1] : [P.lo, P.hi];
  }

  function verdictOf(p, a, size) {
    var P = PARAMS;
    if (a < 0.01) return 'lost';           // empty chopsticks cannot burn him
    if (p >= P.burnFrom) return 'burn';
    if (a < P.lostUnder * size) return 'lost';
    return p >= P.lo ? 'good' : p >= P.okFrom ? 'ok' : p >= P.coolFrom ? 'cool' : 'cold';
  }
  var VERDICT_TEXT = {
    hot: { burn: '앗 뜨거', good: '겨우 참음', ok: '조금 식음', cool: '미지근함', cold: '다 식음', lost: '면을 흘림' },
    cool: { burn: '앗 뜨거', good: '아직 뜨거움', ok: '조금 뜨거움', cool: '딱 좋음', cold: '다 식음', lost: '면을 흘림' }
  };

  function causeOf(s, p) {
    if (p < PARAMS.burnFrom || s.C - s.S <= 8 || s.c <= 0.45) return '';
    return '면이 덜 풀림';
  }

  function eat(s) {
    var P = PARAMS;
    var p = Math.round(perceived(s));   // judge the same integer the screen shows
    var v = verdictOf(p, s.a, s.size), order = s.orders[s.biteIndex];
    var res = {
      type: s.type, P: p, S: s.S, C: s.C, a: s.a, c: s.c, points: P.points[order][v], order: order, spill: s.spill || 0,
      step: v === 'lost' ? 'cool2' : stepOf(p, order), verdict: v, verdictText: VERDICT_TEXT[order][v], cause: causeOf(s, p)
    };
    s.bites.push(res);
    s.score += res.points;
    if (v === 'burn') s.burns += 1;
    s.biteIndex += 1;
    s.phase = 'reveal';
    s.done = s.biteIndex >= P.bites || s.burns >= P.burnLimit;
    return res;
  }

  var api = {
    PARAMS: PARAMS, mulberry32: mulberry32, createBowl: createBowl, startPick: startPick,
    updatePick: updatePick, pickType: pickType, liftBite: liftBite, step: step, perceived: perceived, steamRates: steamRates,
    eat: eat, stepOf: stepOf, bandOf: bandOf, coolBowl: coolBowl, recoverBreath: recoverBreath, VERDICT_TEXT: VERDICT_TEXT
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RamenModel = api;
})(typeof window !== 'undefined' ? window : this);
