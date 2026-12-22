// plays the sounds of sounds.js: the mixer, one sound, and the switch.
const MINUS_6_DB = 10 ** (-6 / 20);

function createSoundMix(c, on, out) {
  const master = c.createGain();
  master.gain.value = on ? 1 : 0;
  const compressor = c.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.ratio.value = 4;
  compressor.knee.value = 0;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.15;
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.ratio.value = 20;
  limiter.knee.value = 0;
  limiter.attack.value = 0.001;
  // Cut what phone speakers cannot play, so headphones do not boom.
  const lowCut = c.createBiquadFilter();
  lowCut.type = 'highpass'; lowCut.frequency.value = 180; lowCut.Q.value = 0.707;
  master.connect(lowCut);
  lowCut.connect(compressor);
  compressor.connect(limiter);
  limiter.connect(out || c.destination);
  const buses = {};
  for (const group of Object.keys(SOUNDS)) {
    buses[group] = c.createGain();
    buses[group].connect(master);
  }
  const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const data = noise.getChannelData(0);
  let seed = 1234567;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[i] = seed / 2147483648 - 1;
  }
  return { c, master, buses, noise, duckUntil: 0 };
}

function playSound(mix, name, { variation = true, strength = 1, delay = 0, points = 1, step = 1 } = {}) {
  const { c, buses } = mix;
  const group = SOUND_GROUP[name];
  const loop = group === 'loop';
  const t = c.currentTime + delay;
  const pitch = variation ? rnd(0.94, 1.06) : 1;
  const volume = variation ? rnd(0.9, 1.1) : 1;
  const bus = c.createGain();
  const level = SOUND_GAIN[name] * volume * strength;
  bus.gain.value = level;
  const release = loop ? c.createGain() : null;
  if (release) {
    bus.connect(release);
    release.connect(buses[group]);
  } else bus.connect(buses[group]);
  const sources = [];
  let end = t;

  function finish(node, stopAt) {
    sources.push(node);
    node.onended = () => {
      sources.splice(sources.indexOf(node), 1);
      if (!sources.length) {
        bus.disconnect();
        if (release) release.disconnect();
      }
    };
    if (!loop) node.stop(stopAt);
  }

  const s = {
    source(type, from, to, dur, amount, delay = 0, bands = [], attack = 0.012) {
      const start = t + delay;
      const noise = type === 'noise';
      const node = noise ? c.createBufferSource() : c.createOscillator();
      if (noise) {
        node.buffer = mix.noise;
        node.loop = true;
        node.playbackRate.value = pitch;
      } else {
        node.type = type;
        node.frequency.setValueAtTime(from * pitch, start);
        if (!loop) node.frequency.exponentialRampToValueAtTime(to * pitch, start + dur);
      }
      const envelope = c.createGain();
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(amount, start + attack);
      if (!loop) envelope.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      envelope.connect(bus);
      if (!bands.length) node.connect(envelope);
      for (const [hz, target, q, shape = 'bandpass'] of bands) {
        const filter = c.createBiquadFilter();
        filter.type = shape;
        filter.Q.value = q;
        filter.frequency.setValueAtTime(hz * pitch, start);
        if (!loop) filter.frequency.exponentialRampToValueAtTime(target * pitch, start + dur);
        node.connect(filter);
        filter.connect(envelope);
      }
      if (noise) node.start(start, variation ? Math.random() : 0);
      else node.start(start);
      finish(node, start + dur + 0.01);
      end = Math.max(end, start + dur);
    },
    // A muted horn: the filter opens and closes `opens` times while the note sags.
    wah(from, to, dur, amount, delay, opens = 1) {
      const start = t + delay, node = c.createOscillator(), filter = c.createBiquadFilter(), envelope = c.createGain();
      node.type = 'sawtooth';
      node.frequency.setValueAtTime(from * pitch, start);
      node.frequency.exponentialRampToValueAtTime(to * pitch, start + dur);
      filter.type = 'bandpass'; filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(420, start);
      for (let i = 0; i < opens; i++) {
        const each = dur / opens;
        filter.frequency.exponentialRampToValueAtTime(1500 - 250 * i, start + (i + 0.35) * each);
        filter.frequency.exponentialRampToValueAtTime(420, start + (i + 1) * each);
      }
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.linearRampToValueAtTime(amount, start + 0.025);
      envelope.gain.setValueAtTime(amount, start + dur * 0.7);
      envelope.gain.linearRampToValueAtTime(0.0001, start + dur);
      node.connect(filter); filter.connect(envelope); envelope.connect(bus);
      node.start(start);
      finish(node, start + dur + 0.01);
      end = Math.max(end, start + dur);
    },
    wobble(hz, depth) {
      const oscillator = c.createOscillator();
      const gain = c.createGain();
      oscillator.frequency.value = hz;
      gain.gain.value = depth * level;
      oscillator.connect(gain);
      gain.connect(bus.gain);
      oscillator.start(t);
      finish(oscillator);
    }
  };

  soundTakes(s, points, step)[name]();

  if (group === 'react' || group === 'ending') {
    const gain = buses.loop.gain;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(MINUS_6_DB, t);
    mix.duckUntil = Math.max(mix.duckUntil, end);
    gain.setValueAtTime(MINUS_6_DB, mix.duckUntil);
    gain.linearRampToValueAtTime(1, mix.duckUntil + 0.3);
  }

  if (loop) {
    return () => {
      const now = c.currentTime;
      const stopAt = now + 0.045;
      release.gain.setValueAtTime(1, now);
      release.gain.linearRampToValueAtTime(0, stopAt);
      for (const node of sources) node.stop(stopAt);
    };
  }
}

const Snd = {
  mix: null, on: true, loops: {}, last: {}, playedAt: {},
  init() {
    try {
      if (!this.mix) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.mix = createSoundMix(new AC(), this.on);
      }
      const c = this.mix && this.mix.c;
      if (c && c.state !== 'running') c.resume().catch(() => {});
    } catch (e) {}
  },
  setOn(on) {
    this.on = on;
    if (this.mix) this.mix.master.gain.value = on ? 1 : 0;
    // Held sounds stop here; the next frame starts them again if they are still wanted.
    Object.keys(this.loops).forEach((name) => this.loop(name, false));
  },
  // Leaving the page cuts every sound at once, also one that has just begun.
  rest() {
    const c = this.mix && this.mix.c;
    if (c && c.state === 'running') c.suspend().catch(() => {});
  },
  // Off cuts what is left of the scene when it is skipped, and lets the held sounds back up.
  ending(on) {
    if (!this.mix) return;
    const { c, buses } = this.mix, now = c.currentTime;
    buses.ending.gain.setTargetAtTime(on ? 1 : 0, now, 0.012);
    if (on) return;
    this.mix.duckUntil = now;
    buses.loop.gain.cancelScheduledValues(now);
    buses.loop.gain.setTargetAtTime(1, now, 0.05);
  },
  play(name, options = {}) {
    const when = G.t + (options.delay || 0);
    if (when - this.last[name] < 0.08 - 1e-9) return;
    this.last[name] = when;
    /* TEST-ONLY START */
    (G.soundLog || (G.soundLog = [])).push([+when.toFixed(4), name, options.points || options.strength || 1]);
    if (G.soundLog.length > 400) G.soundLog.shift();
    /* TEST-ONLY END */
    if (this.mix && this.on) {
      // A stalled frame can compress game time into a much shorter audio interval.
      const now = this.mix.c.currentTime + (options.delay || 0);
      if (now - this.playedAt[name] < 0.08) return;
      this.playedAt[name] = now;
      return playSound(this.mix, name, options);
    }
    if (SOUND_GROUP[name] === 'loop') return () => {};
  },
  loop(name, held) {
    if (held && !this.loops[name]) this.loops[name] = this.play(name);
    else if (!held && this.loops[name]) {
      this.loops[name]();
      delete this.loops[name];
    }
  }
};
