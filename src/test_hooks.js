// only in dist/test.html: window.__ramen for scripted checks.
async function soundLevels() {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const rate = 48000;
  return Promise.all(Object.entries(SOUND_GROUP).map(async ([name, group]) => {
    const held = group === 'loop';
    const c = new Offline(1, rate * (held ? 1 : 2), rate);
    // Phone speakers give little below ~300 Hz: measure through a high-pass.
    const phone = c.createBiquadFilter();
    phone.type = 'highpass'; phone.frequency.value = 300; phone.Q.value = 0.707;
    phone.connect(c.destination);
    const mix = createSoundMix(c, true, phone);
    // Give the offline compressor the same lead-in for a short blip and a long take.
    playSound(mix, name, { variation: false, delay: 0.15 });
    const frames = (await c.startRendering()).getChannelData(0);
    let peak = 0, squares = 0, count = 0;
    for (const frame of frames) {
      const abs = Math.abs(frame);
      peak = Math.max(peak, abs);
      if (abs > 0.001) {
        squares += frame * frame;
        count++;
      }
    }
    // Loudest 100 ms window: closer to how loud a short sound feels.
    const win = rate / 10;
    let loud = 0;
    for (let i = 0; i + win <= frames.length; i += win / 4) {
      let sum = 0;
      for (let j = i; j < i + win; j++) sum += frames[j] * frames[j];
      loud = Math.max(loud, sum / win);
    }
    return { name, group, peakDb: 20 * Math.log10(peak), rmsDb: 10 * Math.log10(squares / count), loudDb: 10 * Math.log10(loud) };
  }));
}

function previewTemp(p, a, coreHot) {
  if (!Number.isFinite(p)) throw new Error('온도를 확인하세요.');
  var sample = Object.assign({}, G.bowl, { bites: [], S: p, C: p, a: a === undefined ? 0.22 : a });
  if (coreHot === true) {
    // Shift both temperatures equally to keep the requested felt temperature.
    sample.C += 12;
    var offset = M.perceived(sample) - p;
    sample.S -= offset;
    sample.C -= offset;
  }
  if (!G.preview) {
    G.preview = {
      phase: G.phase, faceMode: G.faceMode, res: G.res, fx: G.fx,
      revealT: G.revealT, cardShown: G.cardShown, shakeT: G.shakeT
    };
  }
  show('start', false);
  show('result', false);
  Snd.loop('wind', false);
  startReveal(M.eat(sample));
  render();
}

function exposeHooks() {
  window.__ramen = {
    get state() { return G.bowl; },
    get game() { return G; },
    pickType: windingType,
    PARAMS: PARAMS,
    layoutInfo: function () { return { ...layoutMetrics }; },
    get figure() { return { fig: FIG, mouth: MOUTH, hold: HOLD, blowTop: BLOW_TOP }; },
    soundLevels: soundLevels,
    setSeed: function (n) { newBowl(n, true); },
    // test only: run the loop for `sec` seconds in 1/60 steps (works when rAF is throttled)
    tick: function (sec) {
      if (G.paused) return G.phase;
      var n = Math.round((sec || 0) * 60);
      for (var i = 0; i < n; i++) update(1 / 60);
      render();
      return G.phase;
    },
    previewReaction: function (verdict, a) {
      var temps = { burn: 87, good: 77, ok: 69, cool: 60, cold: 45 };
      var p = temps[verdict];
      if (!Number.isFinite(p)) throw new Error('Unknown verdict');
      previewTemp(p, a);
    },
    stepOf: function (p) { return M.stepOf(p); },
    previewTemp: previewTemp,
    showCardPreview: showCardPreview,
    forceBite: function (o) {
      o = o || {};
      var b = G.bowl;
      G.preview = null;
      G.shakeT = 0;
      show('card', false);
      G.phase = 'pick';
      M.startPick(b);
      b.aTarget = b.size;
      doLift();
      if (o.a !== undefined) { b.R += b.a - o.a; b.a = o.a; }
      if (o.c !== undefined) {
        b.c = o.c;
        b.type = b.c >= 0.7 ? 'tangle' : b.c <= 0.375 ? 'loose' : 'mid';
      }
      b.S = b.Tb + PARAMS.surfOffset; b.C = b.Tb + PARAMS.coreOffset;
      return b;
    }
  };
}

function showCardPreview(steps) {
  var b = M.createBowl(G.seed);
  var temps = {
    hot2: 77, hot3: 84, hot4: 92, good: 69, cool1: 62, cool2: 57, cool3: 50, cool4: 40
  };
  if (!Array.isArray(steps) || steps.length > PARAMS.bites ||
      !steps.every(function (step) { return Number.isFinite(temps[step]); })) {
    throw new Error('Unknown preview steps');
  }
  steps.forEach(function (step) {
    b.a = 1 / PARAMS.bites;
    b.R = Math.max(0, b.R - b.a);
    b.S = b.C = temps[step];
    M.eat(b);
  });
  b.done = true;
  G.bowl = b;
  resetVisuals();
  show('start', false);
  Snd.loop('blow', false);
  Snd.loop('wind', false);
  showResult(true);
}

// Open dist/test.html?sheet to compare real game frames without writing image files.
function showSheet() {
  const sheet = document.createElement('main');
  sheet.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,360px);gap:12px;justify-content:safe center';
  document.body.style.cssText = 'overflow:auto;touch-action:pan-x pan-y';
  const snapshot = () => {
    const host = document.createElement('section');
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = document.querySelector('style').textContent +
      '* { animation:none!important; transition:none!important } #stage { position:relative; pointer-events:none }';
    const copy = stage.cloneNode(true);
    copy.style.cssText = '--table-y:' + L.tableY;
    const canvases = stage.querySelectorAll('canvas');
    copy.querySelectorAll('canvas').forEach((el, i) => el.getContext('2d').drawImage(canvases[i], 0, 0));
    root.append(style, copy);
    sheet.append(host);
  };
  G.firstBowl = true;
  for (const [temp, amount] of [[84, .2], [77, .2], [69, .2], [62, .2], [50, .2], [61, .02]]) {
    newBowl(10300, true);
    const b = window.__ramen.forceBite({ a: amount, c: .5 });
    b.S = b.C = temp;
    eatNow();
    window.__ramen.tick(MOTION.next);
    snapshot();
  }
  showCardPreview(['hot3', 'hot2', 'good', 'cool1', 'cool3']);
  snapshot();
  document.body.replaceChildren(sheet);
}
