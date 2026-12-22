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
    // test only: eat the whole bowl at these temperatures (hot ones and cool ones in turn), then end it
    finish: function (hot, cool) {
      newBowl(10013, true);
      var b = G.bowl, left = { hot: hot.slice(), cool: cool.slice() };
      while (!b.done) {
        M.startPick(b); b.aTarget = b.size; M.liftBite(b);
        b.S = b.C = left[b.orders[b.biteIndex]].shift();
        M.eat(b);
      }
      endBowl();
    },
    buzz: Buzz, result: function (sec) { drawResultPicture(resultT += sec); },
    // test only: run the loop for `sec` seconds in 1/60 steps (works when rAF is throttled)
    tick: function (sec) {
      if (G.paused) return G.phase;
      var n = Math.round((sec || 0) * 60);
      for (var i = 0; i < n; i++) update(1 / 60);
      render();
      return G.phase;
    },
    forceBite: function (o) {
      o = o || {};
      var b = G.bowl;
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
