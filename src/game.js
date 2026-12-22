/* game.js - rules glue, input, timing, audio, screens for "라면 식히기".
 * Uses window.RamenModel (model.js) and window.RamenArt (art.js). Logical canvas 180x320.
 * Drawing goes through art parts with a pen; positions come from Art.LAYOUT.
 */
(function () {
  'use strict';

  var ENTRY_URL = '';
  var M = window.RamenModel;
  var PARAMS = M.PARAMS;
  var GOAL = { pass: 8, best: 12 };                        // points out of 15
  var TOP_SCORE = PARAMS.bites * PARAMS.points.good;
  var REVEAL_BEAT = 0.35;
  var Art = window.RamenArt, PAL = Art.PAL, L = Art.LAYOUT, parts = Art.parts;
  var W = L.W, H = L.H;
  // Boss size (Art.figure). Everything tied to his face follows it on the stage: the mouth
  // anchor, the hold point (the hold-to-mouth distance stays as drawn), the blow zone top,
  // the reaction bits. The comic panels and the result card keep the original size.
  // off moves him down (px); the hold point follows the mouth but never below HOLD_MAX_Y.
  // bodyAlpha < 1 lets the wall show through the shoulders and undershirt.
  var FIG_DEFAULT = 1.25, FIG_OFF = 45, HOLD_MAX_Y = 176;   // 45 px down: owner's pick (12-22)
  var FIG = null, MOUTH = { x: L.mouth.x, y: L.mouth.y, r: L.mouth.r }, HOLD = { x: L.hold.x, y: L.hold.y };
  var BLOW_TOP = L.blowZone.top;
  // Seated torso pose: 'a' arms at the sides, 'b' forearms and fists on the table.
  var TORSO_ARMS = 'a';
  // Steam look: 'bold' adds a 1 px blue-grey rim under every particle so the steam reads
  // over the white undershirt and the skin; 'base' is the old look. Counts, sizes, places,
  // timing and alpha are the same in both.
  var STEAM_STYLE = 'base';
  var STEAM_RIM = '#7f93ab';
  function setFigure(f, off, bodyAlpha) {
    off = off === undefined ? FIG_OFF : off;
    // He sits behind the table: its back edge stays at his chest (y 175 at 30 px down).
    Art.setTableY(175 + off - 30);
    FIG = Art.figure(f, L.face.top.y + off);
    FIG.body.s = f;                  // whole bust scaled alike; the table hides the rest
    FIG.bodyAlpha = bodyAlpha === undefined ? 1 : bodyAlpha;
    FIG.seat = false;
    FIG.arms = TORSO_ARMS;
    var m = Art.figurePoint(FIG, L.mouth);
    MOUTH.x = m.x; MOUTH.y = m.y;
    HOLD.x = L.hold.x + m.x - L.mouth.x;
    HOLD.y = Math.min(L.hold.y + m.y - L.mouth.y, HOLD_MAX_Y + off - 30);   // 54 px under the mouth
    BLOW_TOP = L.blowZone.top + m.y - L.mouth.y;
  }
  setFigure(FIG_DEFAULT);
  var POT_Y = L.potY;

  function $(id) { return document.getElementById(id); }
  var stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  var stagePen = Art.pen(ctx);
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}


  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + (b - a) * Math.random(); }

  // ------------------------------------------------------------------ state
  var G = {
    phase: 'start',        // start | pick | hold | reveal | result
    bowl: null, seed: 0, history: {},
    bowlsDone: 0, firstBowl: false,
    t: 0,
    bundle: { x: HOLD.x, y: POT_Y, vx: 0, vy: 0 },
    sway: { x: 0, v: 0, cycle: 0 },
    pickId: null, dragId: null, dragX: 0, dragY: 0, dragClientX: 0, prevClientX: 0, dragActive: false,
    dragSince: 0, dragTrail: [], keySince: 0,
    blowIds: {}, blowCount: 0, space: false, kbDown: false, kbShake: 0,
    kbLastDir: 0,
    shakeSm: 0,
    wasHolding: false,
    tipX: L.tipStart.x, tipY: L.tipStart.y,
    twirlA: 0,
    res: null, revealT: 0, cardShown: false,
    faceMode: 'idle',
    shakeT: 0,
    particles: [], falls: [], splashes: [], tableBits: [],
    acc: { surf: 0, inner: 0, pot: 0, drop: 0 },
    dropAcc: 0, dropSide: 1,
    paused: false,
    stageW: 360
  };
  var resultCard = null;

  // ------------------------------------------------------------------ audio

  const SOUND_GAIN = {
    wind: 0.537, blow: 0.232, lift: 2.282, shake: 2.242, eat: 1.673, drop: 5.086,
    hot4: 1.877, hot3: 7.488, hot2: 9.09, hot1: 76.038, perfect: 2.35, good: 11.478, cool1: 17.181,
    cool2: 12.512, cool3: 3.043, cool4: 2.623, core: 1.075, card: 0.778, again: 0.62
  };
  const SOUND_GROUPS = {
    ctrl: ['lift', 'shake', 'eat', 'drop'],
    loop: ['wind', 'blow'],
    react: ['hot4', 'hot3', 'hot2', 'hot1', 'perfect', 'good', 'cool1', 'cool2', 'cool3', 'cool4', 'core'],
    ui: ['card', 'again']
  };
  const SOUND_GROUP = Object.fromEntries(Object.entries(SOUND_GROUPS).flatMap(
    ([group, names]) => names.map(name => [name, group])
  ));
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
    for (const group of Object.keys(SOUND_GROUPS)) {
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

  // Selected takes from sound/board.html.
  function playSound(mix, name, { variation = true, strength = 1, small = false, delay = 0, coreHot = false } = {}) {
    const { c, buses } = mix;
    const group = SOUND_GROUP[name];
    const loop = group === 'loop';
    const t = c.currentTime + delay;
    const pitch = variation ? rnd(0.94, 1.06) : 1;
    const volume = variation ? rnd(0.9, 1.1) : 1;
    const bus = c.createGain();
    const level = SOUND_GAIN[name] * volume * strength;
    bus.gain.value = level * (small && group === 'react' ? MINUS_6_DB : 1);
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

    const tone = (type, from, to, dur, level, at = 0) => s.source(type, from, to, dur, level, at);
    const air = (from, to, dur, level, at = 0, q = 1, shape = 'bandpass', attack = 0.012) =>
      s.source('noise', 0, 0, dur, level, at, [[from, to, q, shape]], attack);
    const metal = (at = 0, level = 1) => {
      air(4100, 2900, 0.04, 0.12 * level, at, 1.2);
      tone('sine', 1220, 1190, 0.14, 0.08 * level, at);
      tone('sine', 2370, 2330, 0.085, 0.05 * level, at);
    };
    const splash = (at, level) => {
      air(1100, 420, 0.15, 0.29 * level, at, 0.8);
      tone('sine', 165, 480, 0.07, 0.12 * level, at + 0.025);
      tone('sine', 390, 680, 0.055, 0.08 * level, at + 0.08);
    };
    const bite = (at, level) => air(870, 220, 0.085, level, at, 0.8);
    const voice = (vowel, from, to, dur, level, at = 0) => {
      const formants = vowel === '우' ? [320, 770] : [690, 1190];
      s.source('square', from, to, dur, level, at,
        formants.map(hz => [hz, hz, 2.6]), 0.008);
      tone('triangle', from, to, dur, level * 0.4, at);
    };
    const syllable = (vowel, from, to, at = 0, level = 0.24) => voice(vowel, from, to, 0.1, level, at);
    const blip = (from, to, dur, at = 0, level = 0.13) => tone('triangle', from, to, dur, level, at);
    const scream = () => {
      syllable('아', 118, 305, 0, 0.4);
      syllable('우', 280, 145, 0.1, 0.36);
      syllable('아', 240, 102, 0.2, 0.34);
      tone('square', 1030, 1870, 0.18, 0.075, 0.06);
      blip(1870, 2390, 0.23, 0.24, 0.10);
    };
    const putDown = () => {
      // Offsets from the 0.35 s reaction cue.
      metal(0.05, 0.65);
      metal(0.11, 0.45);
      air(335, 185, 0.18, 0.36, 0.15, 0.8, 'bandpass', 0.055);
      air(145, 85, 0.09, 0.22, 0.24, 1, 'lowpass');
    };
    const takes = {
      wind: () => { air(330, 330, 1, 0.29, 0, 0.7, 'lowpass'); s.wobble(4.6, 0.19); },
      lift: () => { metal(0, 0.8); air(250, 960, 0.26, 0.3, 0.035, 0.7); splash(0.18, 0.44); },
      shake: () => { air(250, 1250, 0.21, 0.31, 0, 0.7, 'bandpass', 0.065); splash(0.085, 0.57); },
      blow: () => { air(810, 810, 1, 0.36, 0, 0.8, 'bandpass', 0.07); air(2050, 2050, 1, 0.10); s.wobble(1.8, 0.08); },
      eat: () => { air(380, 1700, 0.32, 0.65, 0, 1, 'lowpass', 0.065); tone('sine', 190, 75, 0.19, 0.11, 0.08); bite(0.29, 0.26); },
      drop: () => { tone('sine', 102, 53, 0.12, 0.3); air(490, 170, 0.08, 0.43, 0, 0.9, 'lowpass'); splash(0.03, 0.4); },
      hot3: () => { syllable('아', 172, 109); syllable('우', 151, 93, 0.16); syllable('아', 138, 81, 0.33, 0.19); },
      hot2: () => { syllable('우', 99, 119); syllable('우', 119, 83, 0.105, 0.19); },
      hot1: () => { syllable('아', 216, 126); air(2600, 3400, 0.16, 0.03, 0.07, 1.5, 'bandpass', 0.03); blip(410, 185, 0.06, 0, 0.09); },
      perfect: () => { syllable('우', 75, 123, 0, 0.29); syllable('아', 123, 113, 0.10); syllable('우', 113, 68, 0.20, 0.28); blip(470, 595, 0.15, 0.28, 0.082); },
      good: () => { syllable('우', 99, 122); syllable('우', 122, 101, 0.10, 0.19); },
      cool1: () => { syllable('우', 88, 129); syllable('아', 129, 168, 0.1, 0.15); },
      cool2: () => { syllable('우', 125, 102); syllable('우', 102, 68, 0.11, 0.15); },
      cool3: putDown,
      cool4: () => { putDown(); for (let i = 0; i < 8; i++) syllable(i % 2 ? '아' : '우', 123 - i * 8, 115 - i * 8, i * 0.103, 0.24 - i * 0.022); blip(165, 56, 0.73, 0.08, 0.05); },
      core: playHot => { if (playHot) scream(); else { blip(155, 84, 0.075); blip(133, 75, 0.075, 0.105); } },
      card: () => { blip(392, 392, 0.075); blip(523, 523, 0.075, 0.07); tone('square', 784, 784, 0.15, 0.085, 0.14); },
      again: () => { tone('square', 659, 494, 0.085, 0.1); blip(330, 330, 0.085, 0.08); blip(523, 659, 0.14, 0.16); },
      room: () => { blip(112, 112, 1, 0, 0.032); tone('square', 56, 56, 1, 0.014); s.wobble(1.3, 0.10); },
      hot4: scream
    };
    takes[name](coreHot);

    if (group === 'react') {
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
    mix: null, on: true, loops: {}, lastDrop: -Infinity,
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
    },
    play(name, options) {
      (G.soundLog || (G.soundLog = [])).push([Math.round(G.t * 100) / 100, name]);
      if (G.soundLog.length > 400) G.soundLog.shift();
      if (this.mix) return playSound(this.mix, name, options);
    },
    loop(name, held) {
      if (held && !this.loops[name]) this.loops[name] = this.play(name);
      else if (!held && this.loops[name]) {
        this.loops[name]();
        delete this.loops[name];
      }
    },
    drop() {
      if (!this.mix) return;
      const now = this.mix.c.currentTime;
      if (now - this.lastDrop < 0.08) return;
      this.lastDrop = now;
      this.play('drop');
    }
  };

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
      playSound(mix, name, { variation: false });
      if (name === 'core') playSound(mix, name, { variation: false, delay: 0.55, coreHot: true });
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

  // ------------------------------------------------------------------ DOM helpers
  function show(id, on) {
    $(id).classList.toggle('hidden', !on);
    if (id === 'card' && !on) $('c-warn').textContent = '';
    if (id === 'start' || id === 'result') {
      stage.classList.toggle('screen-open',
        !$('start').classList.contains('hidden') || !$('result').classList.contains('hidden'));
    }
  }
  function setScoreChip(score) {
    var text = score + '점';
    if ($('chip').textContent !== text) $('chip').textContent = text;
  }
  function showError(e) {
    try { $('err').textContent = '오류 ' + (e && e.message ? e.message : e); } catch (x) {}
  }

  // ------------------------------------------------------------------ start comic
  // Four 80x68 panels. Room, pots and people are drawn at panel size; the big face in
  // panel 3 is the stage face at its original size, moved into the panel.
  function drawComic() {
    var comic = $('s-comic'), panels = comic.querySelectorAll('canvas');
    var bubbles = comic.querySelectorAll('.bubble');
    comic.setAttribute('aria-label', [bubbles[0].textContent, '양은냄비에서 김이 오른다.',
      bubbles[1].textContent, bubbles[2].textContent].join('\n'));

    var C = L.comic;
    for (var i = 0; i < panels.length; i++) {
      var pc = panels[i].getContext('2d'), p = Art.pen(pc);
      pc.imageSmoothingEnabled = false;
      var table = C.horizon[i];
      parts.comicRoom(p, { horizon: table });
      if (i === 1) {
        parts.comicPot(p, { close: true, horizon: table });
        parts.comicSteam(p, { close: true });
      } else if (i === 2) {
        pc.save();
        pc.translate(C.bossShift.x, C.bossShift.y);
        drawFace(p, 'idle', 0, null);
        pc.restore();
        parts.drop(p, C.tear);
      } else {
        parts.miniBoss(p);
        parts.comicPot(p, { close: false, horizon: table });
        parts.junior(p, { left: true, serving: i === 0 });
        parts.junior(p, { left: false, serving: i === 0 });
        if (i === 3) parts.drop(p, C.sweat);
        parts.comicSteam(p, { close: false });
      }
    }
  }

  function resultGrade(bowl) {
    if (bowl.burns >= PARAMS.burnLimit) return '실패 · 들킴 ' + bowl.burns + '번';
    if (bowl.score < GOAL.pass) return '실패 · ' + (GOAL.pass - bowl.score) + '점 모자람';
    return bowl.score >= GOAL.best && bowl.burns === 0 ? '최상' : '합격';
  }

  function resultStory(bowl) {
    if (document.body.dataset.story !== 'b') return '';
    if (bowl.burns >= PARAMS.burnLimit) return '동생들이 다 알았다.';
    if (bowl.score < GOAL.pass) return '너무 식혀 먹었다.';
    return bowl.burns ? '동생 하나가 눈치챘다.' : '아무도 눈치 못 챘다.';
  }

  function refreshStory() {
    if (!$('start').classList.contains('hidden')) drawComic();
    if (!$('result').classList.contains('hidden')) redrawResult();
  }

  // HUD canvases keep their slots. Only repaint pixels when their icon changes.
  var biteCells = document.querySelectorAll('#hud .bite');
  var caughtFaces = document.querySelectorAll('#hud .caught');
  var HUD_ICONS = {
    blank: [],
    cross: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    face: [
      '...###...', '.##ooo##.', '.#ooooo#.', '#ooooooo#', '#o#ooo#o#',
      '#ooooooo#', '#o#####o#', '.#oomoo#.', '..#####..'
    ],
    caught: [
      '...###...', '.##ooo##.', '.#ooooo#.', '##o#o#o##', '#o#ooo#o#',
      '##o#o#o##', '#o#####o#', '.#oomoo#.', '..#####..'
    ],
    star: ['..o..', '.ooo.', 'ooooo', '.ooo.', 'o...o'],
    hollow: ['..o..', '.o.o.', 'o...o', '.o.o.', 'o...o']
  };
  function drawHudIcon(canvas, icon, color) {
    var key = icon + (color || '');
    if (canvas.dataset.icon === key) return;
    canvas.dataset.icon = key;
    var pen = canvas.getContext('2d');
    pen.clearRect(0, 0, canvas.width, canvas.height);
    var palette = { '#': '#1a1210', o: color, m: '#8b342c' };
    HUD_ICONS[icon].forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        pen.fillStyle = palette[row[x]];
        pen.fillRect(x, y, 1, 1);
      }
    });
  }

  function updateBiteCells(b, caught) {
    biteCells.forEach(function (cell, i) {
      var bite = b.bites[i];
      var burn = !!bite && bite.verdict === 'burn';
      var gain = bite ? Math.round(100 * bite.points / PARAMS.points.good) : 0;
      cell.classList.toggle('current', !b.done && i === b.biteIndex);
      cell.classList.toggle('eaten', !!bite);
      cell.classList.toggle('burn', burn);
      cell.classList.toggle('miss', !!bite && !burn && gain === 0);
      cell.style.setProperty('--gain', gain + '%');
      drawHudIcon(cell, burn ? 'cross' : 'blank');
    });
    caughtFaces.forEach(function (face, j) {
      var used = j < caught;
      drawHudIcon(face, used ? 'caught' : 'face', used ? '#e8473a' : '#f2c9a0');
      // A persistent class starts the three blinks only on the first catch.
      face.classList.toggle('warn', j === 1 && caught === 1);
    });
  }

  // M.eat appends to the live bowl immediately. Keep the last displayed view
  // until the card and the new view can be painted together.
  var hudView;
  function updateHud() {
    var live = G.bowl;
    if (!live) return;
    var waiting = G.phase === 'reveal' && !G.cardShown;
    if (!waiting) {
      hudView = {
        bites: live.bites.slice(), biteIndex: live.biteIndex,
        done: live.done, score: live.score, burns: live.burns, phase: G.phase
      };
    }
    var b = hudView, hud = $('hud'), caught = b.burns;
    var n = b.phase === 'reveal' || b.phase === 'result' ? b.biteIndex : Math.min(b.biteIndex + 1, PARAMS.bites);
    var count = n + '/' + PARAMS.bites + '입 · ' + b.score + '점 · 합격 ' + GOAL.pass + '점';
    if (hud.getAttribute('aria-label') !== count) hud.setAttribute('aria-label', count);

    setScoreChip(b.score);
    updateBiteCells(b, caught);
    hud.classList.toggle('chewing', waiting);
    hud.classList.toggle('revealed', b.phase === 'reveal');
    hud.classList.toggle('first', G.firstBowl);
    hud.classList.toggle('passed', b.score >= GOAL.pass);
    $('bar').style.setProperty('--record', 100 * b.score / TOP_SCORE + '%');
    hud.style.setProperty('--pass', 100 * GOAL.pass / TOP_SCORE);
    hud.style.setProperty('--best', 100 * GOAL.best / TOP_SCORE);
    drawHudIcon($('star'), caught ? 'hollow' : 'star',
      caught ? '#5e5a52' : b.score >= GOAL.best ? '#f3d46a' : '#fff');

    var hint = '';
    if (G.bowlsDone === 0) {
      if (G.phase === 'pick') hint = '냄비 누르면 면 말기 → 떼면 들기';
      else if (G.phase === 'hold') hint = '꾹 = 흔들어 풀기 · 후 = 식히기 · 입으로 = 먹기';
    }
    var hintEl = $('hint');
    if (hintEl.textContent !== hint) {
      hintEl.textContent = hint;
      hintEl.dataset.phase = G.phase;
    }
  }

  // ------------------------------------------------------------------ bowl flow
  function parseHash() {
    var m = /^#b(\d{5})(&|$)/.exec(location.hash || '');
    return m ? parseInt(m[1], 10) : 0;
  }
  function randomSeed() { return 10000 + Math.floor(Math.random() * 90000); }
  var bowlCount = 0;
  try {
    var savedCount = Number(window.localStorage.getItem('ramen.bowls'));
    if (Number.isSafeInteger(savedCount) && savedCount > 0) bowlCount = savedCount;
  } catch (e) {}

  function openBowl(sharedSeed) {
    var seed = sharedSeed || randomSeed();
    G.firstBowl = bowlCount === 0;
    bowlCount++;
    try { window.localStorage.setItem('ramen.bowls', String(bowlCount)); } catch (e) {}
    newBowl(seed, false);
  }
  function writeHash(seed) {
    var extra = (/&.*$/.exec(location.hash || '') || [''])[0];
    try { history.replaceState(null, '', '#b' + seed + extra); } catch (e) { try { location.hash = 'b' + seed + extra; } catch (e2) {} }
  }

  function resetVisuals() {
    G.bundle.x = HOLD.x; G.bundle.y = POT_Y; G.bundle.vx = 0; G.bundle.vy = 0;
    G.sway.x = 0; G.sway.v = 0;
    G.pickId = null; G.autoLift = false; G.dragId = null; G.dragActive = false;
    G.blowIds = {}; G.blowCount = 0;
    G.space = false; G.kbDown = false; G.kbLastDir = 0; G.wasHolding = false;
    G.shakeSm = 0; G.kbShake = 0;
    G.faceMode = 'idle'; G.res = null; G.preview = null; G.shakeT = 0;
    G.particles = []; G.falls = []; G.splashes = [];
    G.acc = { surf: 0, inner: 0, pot: 0, drop: 0 };
    G.dropAcc = 0; G.dropSide = 1;
    show('card', false);
  }

  function newBowl(seed, skipStart) {
    clearResultCard();
    G.seed = seed;
    G.bowl = M.createBowl(seed);
    writeHash(seed);
    resetVisuals();
    G.tableBits = [];
    show('result', false);
    if (skipStart) {
      show('start', false);
      beginPick();
    } else {
      G.phase = 'start';
      $('s-goal').textContent = PARAMS.bites + '입 ' + GOAL.pass + '점이면 합격 · 뜨겁게 먹을수록 높은 점수';
      $('s-bite').textContent = '앗 뜨거 = 들킴 · ' + PARAMS.burnLimit + '번이면 실패';
      $('s-comic').classList.remove('shown');
      drawComic();
      $('s-no').textContent = '그릇 No.' + seed;
      show('start', true);
      M.startPick(G.bowl);
      setBlowEnabled(false);
    }
    updateHud();
  }

  function beginPick() {
    M.startPick(G.bowl);
    G.phase = 'pick';
    G.kbDown = false;
    G.faceMode = 'idle';
    G.bundle.x = HOLD.x; G.bundle.y = POT_Y; G.bundle.vx = G.bundle.vy = 0;
    G.sway.x = G.sway.v = 0;
    setBlowEnabled(false);
    updateHud();
  }

  function setBlowEnabled(on) {
    var b = $('blow');
    b.disabled = !on;
    if (!on) { b.classList.remove('on'); G.blowIds = {}; G.blowCount = 0; }
  }

  function doLift() {
    var b = G.bowl;
    G.pickId = null;
    if (b.aTarget <= 0) return;
    // One bite has one size: after a short press the twirl finishes, then lifts.
    G.autoLift = b.aTarget < Math.min(b.R, PARAMS.biteSize) - 1e-6;
    if (G.autoLift) return;
    M.liftBite(b);
    Snd.loop('wind', false);
    Snd.play('lift');
    G.phase = 'hold';
    G.bundle.x = L.liftStart.x; G.bundle.y = L.liftStart.y; G.bundle.vx = 0; G.bundle.vy = -200;
    G.sway.x = 0; G.sway.v = 0; G.sway.cycle = 0;
    G.shakeSm = 0; G.kbShake = 0;
    G.dragId = null; G.dragActive = false;
    G.dropAcc = 0;
    G.swingDir = 0; G.swingTravel = 0; G.swingPeak = 0; G.lastShakeT = -1;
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
    G.dragId = null; G.dragActive = false; G.kbDown = false;
    G.faceMode = 'chew';
    setBlowEnabled(false);
    Snd.loop('blow', false);
    Snd.play('eat');
    if (G.fx.coreHot) Snd.play('core');
    updateHud();
  }

  function biteFaceFx(res) {
    var coreHot = res.cause.indexOf('속이 덜 식음') === 0;
    var reactionAt = coreHot ? 0.55 : 0.35;
    return {
      k: clamp(res.a / PARAMS.biteSize, 0.4, 1.4),
      coreHot: coreHot, reactionAt: reactionAt,
      cardAt: reactionAt + REVEAL_BEAT, nextAt: reactionAt + 2 * REVEAL_BEAT
    };
  }

  // Tell him where the next higher score starts, or where the burn line is.
  function nextStepText(verdict) {
    if (verdict === 'lost') return '절반 넘게 떨어지면 0점';
    if (verdict === 'cold') return PARAMS.coolFrom + '°C부터 1점';
    if (verdict === 'cool') return PARAMS.okFrom + '°C부터 2점';
    if (verdict === 'ok') return PARAMS.lo + '°C부터 3점';
    return PARAMS.burnFrom + '°C부터 앗 뜨거';
  }

  function showCard() {
    var r = G.res, b = G.bowl;
    G.cardShown = true;
    var cls = 'v-' + r.verdict;
    var t = $('c-temp');
    t.textContent = Math.round(r.P) + '°C';
    t.className = cls;
    var v = $('c-verdict');
    v.textContent = r.verdictText + (r.verdict === 'burn' ? ' · 들킴' : '');
    v.className = cls;
    var coreGap = Math.round(r.C) - Math.round(r.S) >= 8;
    $('c-sc').textContent = coreGap ? '겉 ' + Math.round(r.S) + '° · 속 ' + Math.round(r.C) + '°' : '';
    $('c-amt').textContent = r.points ? '+' + r.points + '점' : '0점';
    $('c-cause').textContent = r.cause || nextStepText(r.verdict);
    $('c-warn').textContent = r.verdict === 'burn' && b.burns < PARAMS.burnLimit ? '한 번 더 들키면 실패' : '';
    $('c-tap').textContent = b.done ? '눌러서 결과' : '눌러서 다음 입';
    show('card', true);
    updateHud();
  }

  function startReaction() {
    var r = G.res;
    // Timed mouth puffs are drawn separately from the continuous steam.
    G.faceMode = 'reaction';
    Snd.play(G.fx.coreHot ? 'core' : r.step, { coreHot: G.fx.coreHot });
    if (r.verdict === 'burn') {
      if (r.step === 'hot4' && !reduceMotion) G.fx.shakeDuration = 0.3 + 0.2 * G.fx.intensity;
      try { if (navigator.vibrate) navigator.vibrate([30, 40, 60]); } catch (e) {}
    }
  }

  function advanceReveal() {
    if (G.phase !== 'reveal' || !G.cardShown || G.revealT + 1e-9 < G.fx.nextAt) return;
    show('card', false);
    G.shakeT = 0;
    cv.style.translate = '';
    if (G.preview) {
      Object.assign(G, G.preview);
      G.preview = null;
      if (G.phase === 'reveal') {
        // Restore the actual bite without replaying its sound or vibration.
        if (G.cardShown) showCard();
        return;
      }
      show('start', G.phase === 'start');
      show('result', G.phase === 'result');
      refreshStory();
      setBlowEnabled(G.phase === 'hold');
      updateHud();
      return;
    }
    if (G.bowl.done) showResult();
    else { G.faceMode = 'idle'; beginPick(); }
  }

  function showResult(preview) {
    var b = G.bowl;
    G.phase = 'result';
    G.faceMode = 'idle';
    setBlowEnabled(false);
    var prev = G.history[G.seed];
    if (!preview) {
      G.history[G.seed] = b.score;
      G.bowlsDone += 1;
      G.firstBowl = false;
    }
    clearResultCard();
    resultCard = {
      seed: G.seed, bowl: b, grade: resultGrade(b),
      recordText: b.score + ' / ' + TOP_SCORE + '점',
      goalText: '합격 ' + GOAL.pass + '점 · 최상 ' + GOAL.best + '점',
      previous: prev === undefined ? '' : '지난 기록 ' + prev + '점'
    };
    show('result', true);
    var card = resultCard;
    card.buttonsTimer = setTimeout(function () {
      if (resultCard === card) $('r-btns').classList.remove('pending');
    }, 2000);
    renderCard(resultCard, !preview);
    updateHud();
  }

  function clearResultCard() {
    var img = $('r-card');
    img.onload = null;
    img.removeAttribute('src');
    $('r-btns').classList.add('pending');
    $('r-share').textContent = '링크 공유';
    $('r-share-link').textContent = '';
    if (resultCard) {
      clearTimeout(resultCard.buttonsTimer);
      clearTimeout(resultCard.shareTimer);
      if (resultCard.url) URL.revokeObjectURL(resultCard.url);
    }
    resultCard = null;
  }

  async function shareResult() {
    var card = resultCard;
    if (!card || card.sharing) return;
    var url = location.origin + location.pathname + '#b' + card.seed;
    var text = '라면 식히기 · 그릇 No.' + card.seed + ' · ' + card.bowl.score + '점';
    card.sharing = true;
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: '라면 식히기', text: text, url: url });
          return;
        } catch (e) {
          if (e.name === 'AbortError' || resultCard !== card) return;
        }
      }
      try {
        await navigator.clipboard.writeText(text + ' ' + url);
      } catch (e) {
        if (resultCard !== card) return;
        clearTimeout(card.shareTimer);
        $('r-share').textContent = '복사 실패';
        $('r-share-link').textContent = url;
        return;
      }
      if (resultCard !== card) return;
      $('r-share-link').textContent = '';
      $('r-share').textContent = '복사됨';
      clearTimeout(card.shareTimer);
      card.shareTimer = setTimeout(function () {
        $('r-share').textContent = '링크 공유';
      }, 1500);
    } finally {
      card.sharing = false;
    }
  }

  function preloadFonts() {
    if (!document.fonts) return;
    var sample = '라면 식히기 0123456789°C~-·/ 합격 최상 실패 모자람 들킴 번 점 지난 기록 동생들이 다 알았다. 너무 식혀 먹었다. 동생 하나가 눈치챘다. 아무도 눈치 못 챘다.';
    var fonts = ['12px Galmuri11', '24px Galmuri11', '700 24px Galmuri11', '700 36px Galmuri11', '700 48px Galmuri11',
      '15px Galmuri14', '36px Galmuri11', '72px Galmuri11', '700 144px Galmuri11',
      '500 12px "Pretendard Variable"', '600 15px "Pretendard Variable"', '700 36px "Pretendard Variable"'];
    // A result opened during font loading needs a fresh PNG once the faces arrive.
    Promise.all(fonts.map(function (font) {
      return document.fonts.load(font, sample).catch(function () {});
    })).then(redrawResult);
  }

  function redrawResult() {
    if (G.phase === 'result' && resultCard) renderCard(resultCard, false);
  }

  function renderCard(card, playCue) {
    var story = resultStory(card.bowl);
    var readout = card.bowl.bites.map(function (r) {
      return Math.round(r.P) + '° ' + r.points + '점';
    });
    while (readout.length < PARAMS.bites) readout.push('-');
    var canvas = drawCard(card, story);
    card.pendingRender = canvas;
    if (playCue) card.playCue = true;
    canvas.toBlob(function (blob) {
      if (resultCard !== card || card.pendingRender !== canvas || !blob) return;
      card.pendingRender = null;
      var previousUrl = card.url;
      card.url = URL.createObjectURL(blob);
      var img = $('r-card');
      img.alt = [card.grade, card.recordText, card.goalText, story]
        .concat(readout, card.previous).filter(Boolean).join(' · ');
      img.onload = function () {
        if (resultCard !== card) return;
        clearTimeout(card.buttonsTimer);
        $('r-btns').classList.remove('pending');
        if (card.playCue) {
          card.playCue = false;
          Snd.play('card');
        }
      };
      img.src = card.url;
      if (previousUrl) URL.revokeObjectURL(previousUrl);
    }, 'image/png');
  }

  function drawCard(card, story) {
    var C = L.card, F = C.faces;
    var png = document.createElement('canvas');
    png.width = C.w; png.height = C.h;
    var output = png.getContext('2d');
    var look = getComputedStyle(document.body);
    function token(name) { return look.getPropertyValue(name).trim(); }
    output.imageSmoothingEnabled = false;
    output.fillStyle = token('--panel');
    output.fillRect(0, 0, png.width, png.height);
    output.textAlign = 'center';
    output.textBaseline = 'middle';

    function line(value, size, ink, x, y, big, weight) {
      var family = token(big ? '--font-big' : '--font-small');
      output.font = (weight || token(big ? '--weight-big' : '--weight-small')) + ' ' + size + 'px ' + family;
      output.fillStyle = token(ink);
      output.fillText(value, x, y, png.width - 2 * F.x0);
    }

    // Space only the rows in this PNG, including the optional story and previous score.
    var failed = card.grade.startsWith('실패'), centerX = C.cx * C.scale;
    var heading = [
      [card.grade, failed ? 108 : 144, failed ? '--failure' : '--primary'],
      [card.recordText, 72, '--text'], [card.goalText, 42, '--text-2']
    ];
    if (story) heading.push([story, 36, '--text-2']);
    var notes = [card.previous].filter(Boolean);
    var used = heading.reduce(function (sum, row) { return sum + row[1]; }, F.h + 72 + 36 + notes.length * 36);
    var gap = (png.height - used) / (heading.length + notes.length + 4), y = gap;
    function rowCenter(height) {
      var center = y + height / 2;
      y += height + gap;
      return Math.round(center);
    }
    heading.forEach(function (row, index) {
      line(row[0], row[1], row[2], centerX, rowCenter(row[1]), index === 0, index === 0 ? 700 : 0);
    });
    var facesY = rowCenter(F.h) - F.h / 2, tempsY = rowCenter(72), pointsY = rowCenter(36);

    var verdictColors = { burn: '--hot', good: '--primary', ok: '--text', cool: '--cool', cold: '--cool', lost: '--muted' };
    for (var i = 0; i < PARAMS.bites; i++) {
      var r = card.bowl.bites[i];
      var x = (C.temps.x0 + i * C.temps.dx) * C.scale;
      line(r ? Math.round(r.P) + '°' : '-', 72, r ? verdictColors[r.verdict] : '--muted', x, tempsY, true);
      if (r) line(r.points + '점', 36, '--text-2', x, pointsY);
    }

    notes.forEach(function (note) { line(note, 36, '--text-2', centerX, rowCenter(36)); });

    // Each bite's face at 0.7 s, drawn on a stage-sized canvas and cropped.
    var face = document.createElement('canvas');
    face.width = W; face.height = H;
    var fp = Art.pen(face.getContext('2d')), crop = L.cardCrop;
    fp.ctx.imageSmoothingEnabled = false;
    for (var j = 0; j < PARAMS.bites; j++) {
      var bite = card.bowl.bites[j];
      var px = F.x0 + j * F.dx, py = facesY;
      output.fillStyle = token('--face-bg');
      output.fillRect(px, py, F.w, F.h);
      if (!bite) continue;
      fp.ctx.clearRect(0, 0, W, H);
      var pose = reactionPose(bite.step, 0.7, biteFaceFx(bite));
      drawReactionFace(fp, pose, 0.7);
      drawReactionBits(fp, pose);
      output.drawImage(face, crop.x, crop.y, crop.w, crop.h, px, py, F.w, F.h);
    }

    return png;
  }

  // ------------------------------------------------------------------ input
  function toCanvas(e) {
    var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }

  function holdingPick() { return G.pickId !== null || G.kbDown; }

  function cancelPick() {
    G.pickId = null; G.kbDown = false; G.wasHolding = false;
    beginPick();
    Snd.loop('wind', false);
  }

  function clearInput() {
    if (G.phase === 'pick' && holdingPick()) cancelPick();
    G.pickId = null; G.autoLift = false; G.dragId = null; G.dragActive = false;
    G.blowIds = {}; G.blowCount = 0; G.space = false; G.kbDown = false;
    G.kbShake = 0; G.kbLastDir = 0;
    Snd.loop('blow', false); Snd.loop('wind', false);
  }

  function stagePointerDown(e) {
    Snd.init();
    if (e.target.closest && e.target.closest('button')) return;
    if (G.phase === 'reveal') { advanceReveal(); return; }
    if (G.phase === 'pick') {
      if (G.pickId === null) {
        G.pickId = e.pointerId;
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      }
    } else if (G.phase === 'hold') {
      if (G.dragId === null) {
        G.dragId = e.pointerId; G.dragActive = true;
        G.swingDir = 0; G.swingTravel = 0; G.swingPeak = 0;
        var p = toCanvas(e);
        G.dragX = p.x; G.dragY = p.y - L.fingerLift;
        G.dragClientX = G.prevClientX = e.clientX;
        G.dragSince = G.t;
        G.dragTrail = [{ t: G.t, y: G.dragY }];
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      }
    }
    e.preventDefault();
  }
  function stagePointerMove(e) {
    if (e.pointerId === G.dragId) {
      var p = toCanvas(e);
      G.dragX = p.x; G.dragY = p.y - L.fingerLift;
      G.dragClientX = e.clientX;
    }
  }
  function stagePointerUp(e) {
    if (e.pointerId === G.pickId) {
      G.pickId = null;
      if (G.phase === 'pick') {
        if (e.type === 'pointercancel') cancelPick();
        else if (!G.kbDown) doLift();
      }
    }
    if (e.pointerId === G.dragId) {
      var p = toCanvas(e);
      if (e.type !== 'pointercancel') { G.dragX = p.x; G.dragY = p.y - L.fingerLift; }
      G.dragId = null; G.dragActive = false;
      if (G.phase === 'hold' && e.type !== 'pointercancel' && inMouthZone()) eatNow();
    }
  }
  function inMouthZone() {
    var d1 = Math.hypot(G.dragX - MOUTH.x, G.dragY - MOUTH.y);
    var d2 = Math.hypot(G.bundle.x - MOUTH.x, G.bundle.y - MOUTH.y);
    return Math.min(d1, d2) <= MOUTH.r;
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

  function onKeyDown(e) {
    Snd.init();
    var k = e.key;
    if ((k === 'Enter' || k === ' ' || k === 'Spacebar') &&
        e.target.closest && e.target.closest('button, a[href]')) return;
    if (G.phase === 'start') {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); startFromScreen(); }
      return;
    }
    if (G.phase === 'result') return;
    if (k === ' ' || k === 'Spacebar') {
      e.preventDefault();
      if (G.phase === 'reveal') { if (!e.repeat) advanceReveal(); return; }
      G.space = true; return;
    }
    if (G.phase === 'reveal') {
      if (k === 'Enter') { e.preventDefault(); if (!e.repeat) advanceReveal(); }
      return;
    }
    if ((G.phase === 'pick' || G.phase === 'hold') && k === 'ArrowDown') {
      e.preventDefault();
      if (!e.repeat) { G.kbDown = true; G.keySince = G.t; }
      return;
    }
    if (G.phase === 'hold') {
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        var dir = k === 'ArrowLeft' ? -1 : 1;
        if (!e.repeat && dir !== G.kbLastDir) {
          G.kbShake = Math.min(1.5, G.kbShake + 0.5);
          G.kbLastDir = dir;
          G.bundle.vx += dir * 120;
          Snd.play('shake', { strength: 0.96 + 0.08 * G.kbShake / 1.5 });
        }
      } else if (k === 'ArrowUp' || k === 'Enter') {
        e.preventDefault(); if (!e.repeat) eatNow();
      }
    }
  }
  function onKeyUp(e) {
    var k = e.key;
    if (k === ' ' || k === 'Spacebar') G.space = false;
    if (k === 'ArrowDown' && G.kbDown) {
      G.kbDown = false;
      if (G.phase === 'pick' && G.pickId === null) doLift();
    }
  }

  function startFromScreen() {
    Snd.init();
    show('start', false);
    beginPick();
  }

  // ------------------------------------------------------------------ particles
  function spawn(p) { if (G.particles.length < 280) G.particles.push(p); }

  function emitSteam(dt) {
    var b = G.bowl, bx = G.bundle.x, by = G.bundle.y, A = G.acc;
    var potHeat = clamp((b.Tb - 40) / 55, 0, 1);
    A.pot += 26 * potHeat * dt;
    while (A.pot >= 1) {
      A.pot -= 1;
      spawn({ x: rnd(L.potSteam.x0, L.potSteam.x1), y: rnd(L.potSteam.y0, L.potSteam.y1), vx: rnd(-3, 3), vy: rnd(-12, -22), life: 0, max: rnd(1.0, 1.8),
        size: Math.random() < 0.4 ? 2 : 1, a: 0.28 * potHeat + 0.05, k: 'pot' });
    }
    if (G.phase === 'hold') {
      var half = 3 + (1 - b.c) * 22;
      var rates = M.steamRates(b);
      var heat = rates.surf.heat;
      A.surf += rates.surf.rate * dt;
      while (A.surf >= 1) {
        A.surf -= 1;
        spawn({ x: bx + rnd(-half, half), y: by + rnd(4, 30 + b.a * 90), vx: rnd(-4, 4), vy: rnd(-14, -26), life: 0,
          max: rnd(0.8, 1.5), size: heat > 0.65 ? (Math.random() < 0.5 ? 4 : 3) : (heat > 0.3 ? 3 : 2),
          a: 0.18 + 0.6 * heat, k: 'surf' });
      }
      A.inner += rates.inner.rate * dt;
      while (A.inner >= 1) {
        A.inner -= 1;
        spawn({ x: bx + rnd(-1, 1), y: by + rnd(0, 6), vx: 0, vy: rnd(-26, -38), life: 0, max: rnd(1.0, 1.7),
          size: 1, a: 0.85, k: 'inner', ph: rnd(0, 6.28) });
      }
    }
  }

  function updateParticles(dt) {
    var blowing = G.phase === 'hold' && G.bowl.blowingNow;
    var bp = blowing ? G.bowl.blowPower : 0;
    var arr = G.particles, out = [];
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      p.life += dt;
      if (p.life >= p.max) continue;
      if (p.k === 'inner') p.x += Math.sin(p.life * 7 + p.ph) * 4 * dt;
      else p.x += Math.sin(p.life * 3 + p.y * 0.2) * 3 * dt;
      if (bp > 0 && p.y > BLOW_TOP && p.y < L.blowZone.bottom) {
        var side = p.x >= MOUTH.x ? 1 : -1;
        p.vy += 160 * bp * dt;
        p.vx += side * 70 * bp * dt;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      out.push(p);
    }
    G.particles = out;
  }

  // A fallen noodle arcs off the chopsticks and lands on the table beside or in front of the pot.
  function tableFall(x, y, side) {
    var tx, ty;
    var F = L.fall, edge = side > 0 ? F.right : F.left;
    if (Math.random() < 0.25) { tx = rnd(F.front.x0, F.front.x1); ty = rnd(F.front.y0, F.front.y1); }
    else { tx = rnd(edge.x0, edge.x1); ty = rnd(F.side.y0, F.side.y1); }
    var g = 260, vy = rnd(-60, -30);
    var T = (-vy + Math.sqrt(vy * vy + 2 * g * Math.max(10, ty - y))) / g;
    return { x: x, y: y, vx: (tx - x) / T, vy: vy, ty: ty, len: 5 };
  }

  function updateFalls(dt) {
    var out = [];
    for (var i = 0; i < G.falls.length; i++) {
      var f = G.falls[i];
      f.vy += 260 * dt; f.y += f.vy * dt; f.x += f.vx * dt;
      if (f.vy > 0 && f.y >= f.ty) {
        Snd.drop();
        if (G.tableBits.length < 160) G.tableBits.push({ x: Math.round(f.x), y: Math.round(f.ty), len: 3 + Math.floor(Math.random() * 4) });
        for (var j = 0; j < 2; j++) {
          G.splashes.push({ x: f.x, y: f.ty, vx: rnd(-14, 14), vy: rnd(-25, -45), life: 0, max: 0.25, col: PAL.soup.base });
        }
      } else out.push(f);
    }
    G.falls = out;
    var so = [];
    for (var k = 0; k < G.splashes.length; k++) {
      var s = G.splashes[k];
      s.life += dt; if (s.life >= s.max) continue;
      s.vy += 300 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      so.push(s);
    }
    G.splashes = so;
  }

  // ------------------------------------------------------------------ hold input
  function wantsLoosen() {
    var since = G.t - 0.15;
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

  function spillThreshold(c) {
    var grip = clamp((c - PARAMS.dropLoose) / (PARAMS.dropTight - PARAMS.dropLoose), 0, 1);
    return PARAMS.dropStart * grip;
  }

  function holdShake(dt, manual) {
    var c = G.bowl.c, pressed = wantsLoosen();
    var auto = pressed ? Math.min(1.1, 0.95 * spillThreshold(c)) : 0;
    var target = Math.max(manual, auto);
    G.shakeSm += (target - G.shakeSm) * (1 - Math.exp(-dt / PARAMS.shakeTau));
    G.shakeSm = clamp(G.shakeSm, 0, PARAMS.shakeMax);
    if (pressed && manual <= auto) {
      // M.step checks for spills AFTER loosening. Allow for this frame's decrease in c.
      var nextC = c - PARAMS.loosenRate * G.shakeSm ** 3 * dt;
      G.shakeSm = Math.min(G.shakeSm, spillThreshold(nextC));
    }

    var sw = G.sway;
    if (!pressed || manual > auto) { sw.cycle = 0; return 0; }
    var prev = sw.cycle;
    sw.cycle = (prev + dt * 2.5) % 1;
    var power = clamp((auto - 0.35) / 0.7, 0, 1);
    if (prev < 0.25 && sw.cycle >= 0.25) Snd.play('shake', { strength: 0.08 + 0.18 * power });
    // Drive the same spring as a drag. Its inertia eases the sticks back on release.
    return Math.sin(sw.cycle * 2 * Math.PI) * (reduceMotion ? 1 : 1.25 + 6.75 * power);
  }

  // ------------------------------------------------------------------ update
  function update(dt) {
    G.t += dt;
    var b = G.bowl;
    if (!b) return;

    // pick
    if (G.phase === 'pick') {
      var holding = holdingPick() || G.autoLift;
      M.updatePick(b, dt, holding);
      Snd.loop('wind', holding && b.aTarget > 0.001);
      if (G.autoLift && b.aTarget >= Math.min(b.R, PARAMS.biteSize) - 1e-6) { doLift(); return; }
      var tgt = holding ? L.pickTip : L.rest;
      G.tipX = lerp(G.tipX, tgt.x, 1 - Math.exp(-dt * 14));
      G.tipY = lerp(G.tipY, tgt.y, 1 - Math.exp(-dt * 14));
      if (holding) G.twirlA += dt * 10;
      G.wasHolding = holding;
    } else {
      Snd.loop('wind', false);
    }

    // hold
    if (G.phase === 'hold') {
      // shake intensity from pointer speed
      var raw = 0;
      if (G.dragActive) {
        var dxc = G.dragClientX - G.prevClientX;
        var vx = dxc / Math.max(dt, 0.001);
        G.prevClientX = G.dragClientX;
        var scale = G.stageW / 360;
        raw = Math.abs(vx) / (PARAMS.shakeSpeed * scale);
        const dir = Math.sign(vx);
        if (dir !== 0 && dir !== G.swingDir) {
          // Sound only at the turn of a real swing, not on finger tremor.
          if (G.swingDir !== 0 && G.swingTravel >= 14 && G.swingPeak >= 0.4 && G.t - G.lastShakeT >= 0.12) {
            G.lastShakeT = G.t;
            Snd.play('shake', { strength: 0.96 + 0.08 * clamp(G.swingPeak / PARAMS.shakeMax, 0, 1) });
          }
          G.swingDir = dir; G.swingTravel = 0; G.swingPeak = 0;
        }
        G.swingTravel += Math.abs(dxc) / scale;
        G.swingPeak = Math.max(G.swingPeak, raw);
      }
      G.kbShake *= Math.exp(-dt * 4.5);
      if (G.kbShake < 0.02) { G.kbShake = 0; }
      var swing = holdShake(dt, Math.max(raw, G.kbShake));

      var blowing = G.blowCount > 0 || G.space;
      M.step(b, dt, { blowing: blowing, shakeI: G.shakeSm });
      // Stretch the exposed end before releasing it into the pot.
      G.dropAcc += b.lastDrop;
      if (G.dropAcc >= 0.006) {
        var tip = edgeTip(G.bundle, b.a, b.c, G.dropSide, 1);
        G.falls.push(tableFall(tip.x, tip.y, G.dropSide));
        G.dropAcc -= 0.006;
        G.dropSide *= -1;
      }
      if (b.a < 0.004) {      // everything fell off: this bite is lost
        b.a = 0;
        eatNow();
        return;
      }
      // bundle spring
      var bd = G.bundle, tx, ty, k, d;
      if (G.dragActive || G.kbDown) {
        tx = clamp((G.dragActive ? G.dragX : HOLD.x) + swing, L.dragMargin, W - L.dragMargin);
        ty = G.dragActive ? clamp(G.dragY, L.dragMargin, H - L.dragMargin) : HOLD.y;
        k = 520; d = 36;
      } else {
        tx = HOLD.x + Math.sin(G.t * 1.7) * 0.8; ty = HOLD.y + Math.sin(G.t * 2.3) * 0.8;
        k = 160; d = 11;
      }
      var ax = k * (tx - bd.x) - d * bd.vx;
      var ay = k * (ty - bd.y) - d * bd.vy;
      bd.vx += ax * dt; bd.vy += ay * dt;
      bd.x += bd.vx * dt; bd.y += bd.vy * dt;
      // sway pendulum (inertia of strands)
      var sw = G.sway;
      var sa = -90 * sw.x - 6 * sw.v - ax * 0.05;
      sw.v += sa * dt; sw.x += sw.v * dt;
      sw.x = clamp(sw.x, -16, 16);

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
    } else {
      Snd.loop('blow', false);
      if (b) { $('blow').style.setProperty('--b', b.B.toFixed(3)); }
      G.shakeSm = 0;
    }

    // reveal
    if (G.phase === 'reveal') {
      G.revealT += dt;
      if (!G.preview) {
        M.coolBowl(b, dt);
        M.recoverBreath(b, dt);
      }
      if (G.faceMode === 'chew' && G.revealT + 1e-9 >= G.fx.reactionAt) startReaction();
      if (!G.cardShown && G.revealT + 1e-9 >= G.fx.cardAt) showCard();
    }

    // screen shake
    if (G.phase === 'reveal' && G.fx.shakeDuration) {
      G.shakeT = Math.max(0, G.fx.shakeDuration - (G.revealT - G.fx.reactionAt));
      var amp = G.shakeT > 0 ? 2 + 2 * G.fx.intensity : 0;
      cv.style.translate = amp ? Math.round(rnd(-amp, amp)) + 'px ' + Math.round(rnd(-amp, amp)) + 'px' : '';
    } else if (cv.style.translate) cv.style.translate = '';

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

  // ------------------------------------------------------------------ drawing
  // Helpers take a pen, so the stage, the comic panels and the result card share them.
  // The boss glances down at the pot while picking and holding.
  function lookDown() { return G.phase === 'hold' || G.phase === 'pick'; }

  // fig: the stage passes FIG; the comic and the result card leave it out (original size).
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
      dropSide: G.dropSide, dropStretch: Math.min(1, G.dropAcc / 0.006) });
  }

  // Steam look stays as tuned: fade in over the first 20 % of life, one pixel larger after half.
  function drawParticles(pn) {
    // 'bold': all rims first, then all particles, so the rims outline the cloud, not each dot.
    for (var pass = STEAM_STYLE === 'bold' ? 0 : 1; pass < 2; pass++) {
      for (var i = 0; i < G.particles.length; i++) {
        var p = G.particles[i];
        var f = p.life / p.max;
        var al = p.a * (f < 0.2 ? f / 0.2 : 1 - (f - 0.2) / 0.8);
        pn.ctx.globalAlpha = clamp(al, 0, 1);
        var s = p.size + (p.k === 'inner' ? 0 : (f > 0.5 ? 1 : 0));
        if (pass === 0) pn.R(p.x - 1, p.y - 1, s + 2, s + 2, STEAM_RIM);
        else pn.R(p.x, p.y, s, s, p.k === 'inner' ? PAL.steam.core : PAL.steam.base);
      }
    }
    pn.ctx.globalAlpha = 1;
  }

  function reactionPose(step, t, fx) {
    var age = t - fx.reactionAt, k = fx.k;
    var f = { step: step, mode: step, t: t, k: k, dy: 0, chew: 0, red: true, flood: 1, age: age };
    if (step === 'cool1') {
      // Hold the mouth still, then resume chewing at a slower pace.
      if ((t < 0.4 && age >= 0) || (t >= 0.65 && t < 1.4 && (t - 0.65) % 0.42 < 0.21)) f.chew = 2;
    } else if (step === 'cool2') {
      f.laidDown = clamp((t - 0.4) / 0.2, 0, 1);
      if (age >= 0 && t < 1.4 && age % 0.42 < 0.21) f.chew = 2;
    } else if (step === 'cool3' || step === 'cool4') {
      f.laidDown = clamp((t - 0.4) / 0.1, 0, 1);
      f.potOffset = Math.round(5 * clamp((t - 0.5) / 0.18, 0, 1));
    }
    // Surface heat freezes the wide-eyed face first. Hidden heat uses
    // that same beat for calm chewing, so both bursts start at 0.55 s.
    f.startled = fx.coreHot && age >= 0 && age < 0.08;
    f.burstAge = t - 0.55;
    if (step === 'good' || step === 'perfect') {
      if (t < 0.14) f.mode = 'open';
      else if (age < 0) {
        f.mode = 'chew';
        f.bulge = Math.round((1 + 4 * k) * Math.abs(Math.sin((t - 0.14) * Math.PI / 0.15)));
      } else if (age < 0.12) {
        f.mode = 'idle';
        f.gulp = Math.round(5 * k * Math.sin(age * Math.PI / 0.12));
      } else {
        if (step === 'perfect' && t < 0.65) f.mode = 'good';
        f.dy = Math.round((1 + k) * Math.sin(Math.PI * clamp((age - 0.12) / 0.36, 0, 1)));
      }
    } else if (age < 0) f.mode = 'chew';
    else if (step === 'hot4') {
      f.flood = clamp(f.burstAge / 0.12, 0, 1);
      f.red = f.flood === 1;
    } else if (step === 'hot3') {
      f.dy = -(k >= 1 ? 3 : 2);
      f.pant = age < 0.6 && age % 0.2 > 0.13;
    } else if (step === 'hot2') {
      f.bulge = Math.round(2 + 3 * k);
    } else if (step === 'hot1' && age >= 0.6) {
      f.mode = 'idle';
      f.gulp = Math.round(4 * k * Math.sin(Math.PI * clamp((age - 0.6) / 0.2, 0, 1)));
    }
    return f;
  }

  function render() {
    var b = G.bowl, p = stagePen;
    ctx.imageSmoothingEnabled = false;
    parts.room(p);
    var mode = G.faceMode;
    if (G.phase === 'start' || G.phase === 'result') mode = 'idle';
    var pose = G.phase === 'reveal' ? reactionPose(G.res.step, G.revealT, G.fx) : null;
    if (pose) drawReactionFace(p, pose, G.revealT, FIG);
    else drawFace(p, mode, G.t, null, FIG);
    parts.pot(p, { mound: potMound(), offset: pose && pose.potOffset });
    for (var j = 0; j < G.tableBits.length; j++) parts.tableBit(p, G.tableBits[j]);
    // pot-level steam behind the bundle
    if (b) {
      if (G.phase === 'pick') {
        drawParticles(p);
        drawPickScene(p);
      } else if (G.phase === 'hold') {
        drawBundle(p);
        parts.chopsticks(p, { x: G.bundle.x, y: G.bundle.y });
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

  // ------------------------------------------------------------------ layout
  var layoutMetrics;
  function layout() {
    try {
      var wrap = $('wrap');
      var cs = getComputedStyle(wrap);
      var left = parseFloat(cs.paddingLeft) || 0;
      var top = parseFloat(cs.paddingTop) || 0;
      var aw = window.innerWidth - left - (parseFloat(cs.paddingRight) || 0);
      var ah = window.innerHeight - top - (parseFloat(cs.paddingBottom) || 0);
      var dpr = window.devicePixelRatio || 1;
      var k = Math.floor(Math.min(aw / W, ah / H) * dpr);
      var integer = k / dpr >= 2;
      var w = integer ? W * k / dpr : 360;
      var h = integer ? H * k / dpr : 640;
      var u = w / W;
      var scale = integer ? 1 : Math.min(aw / w, ah / h);
      var stageLeft = left + (aw - w * scale) / 2;
      var stageTop = top + (ah - h * scale) / 2;
      if (integer) {
        stageLeft = Math.round(stageLeft * dpr) / dpr;
        stageTop = Math.round(stageTop * dpr) / dpr;
      }
      stage.style.left = stageLeft + 'px';
      stage.style.top = stageTop + 'px';
      stage.style.width = w + 'px';
      stage.style.height = h + 'px';
      stage.style.transform = integer ? '' : 'scale(' + scale + ')';
      stage.style.setProperty('--u', u + 'px');
      // The room continues past the stage: wall above the table line, table below.
      document.documentElement.style.setProperty('--split', (stageTop + Art.LAYOUT.tableY * u * scale) + 'px');
      stage.style.setProperty('--table-y', Art.LAYOUT.tableY);
      stage.style.setProperty('--comic-px', u + 'px');
      layoutMetrics = { w, h, u, dpr, k, integer, scale };
      G.stageW = w * scale;
    } catch (e) { showError(e); }
  }

  // ------------------------------------------------------------------ boot
  var lastT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    try {
      var dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
      lastT = now;
      if (G.paused) return;
      update(dt);
      render();
    } catch (e) { showError(e); }
  }

  function bindEvents() {
    stage.addEventListener('pointerdown', stagePointerDown);
    stage.addEventListener('pointermove', stagePointerMove);
    stage.addEventListener('pointerup', stagePointerUp);
    stage.addEventListener('pointercancel', stagePointerUp);
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ['gesturestart', 'gesturechange', 'dblclick'].forEach(function (n) {
      document.addEventListener(n, function (e) {
        if (e.target !== $('r-share-link')) e.preventDefault();
      }, { passive: false });
    });
    document.addEventListener('touchmove', function (e) {
      if (e.target !== $('r-share-link')) e.preventDefault();
    }, { passive: false });

    var bl = $('blow');
    bl.addEventListener('pointerdown', blowDown);
    bl.addEventListener('pointerup', blowUp);
    bl.addEventListener('pointercancel', blowUp);
    bl.addEventListener('lostpointercapture', blowUp);
    bl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    $('snd').addEventListener('click', function (e) {
      Snd.init();
      Snd.setOn(!Snd.on);
      $('snd').setAttribute('aria-label', Snd.on ? '소리 켬' : '소리 끔');
      $('snd').classList.toggle('off', !Snd.on);
    });
    $('snd').addEventListener('pointerdown', function (e) { e.stopPropagation(); });

    $('s-go').addEventListener('click', startFromScreen);
    if (ENTRY_URL) {
      var entry = $('s-entry');
      var link = document.createElement('a');
      link.href = ENTRY_URL;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = entry.textContent;
      link.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      entry.replaceChildren(link);
    }
    $('s-comic').addEventListener('click', function () { this.classList.add('shown'); });
    $('r-again').addEventListener('click', function () { Snd.init(); Snd.play('again'); newBowl(G.seed, true); });
    $('r-new').addEventListener('click', function () { Snd.init(); openBowl(); });
    $('r-share').addEventListener('click', shareResult);
    $('r-share-link').addEventListener('contextmenu', function (e) { e.stopPropagation(); });
    ['s-go', 's-comic', 'r-again', 'r-new', 'r-share', 'r-share-link'].forEach(function (id) {
      $(id).addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', layout);
    document.addEventListener('visibilitychange', function () {
      G.paused = document.hidden;
      if (document.hidden) clearInput();
      else lastT = performance.now();
    });
    window.addEventListener('blur', clearInput);
  }

  /* TEST-ONLY START */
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
      setFigure: function (f, off, a) { setFigure(f, off, a); layout(); },
      setTorso: function (arms) { TORSO_ARMS = arms === 'b' ? 'b' : 'a'; if (FIG) FIG.arms = TORSO_ARMS; },
      setSteam: function (style) { STEAM_STYLE = style === 'base' ? 'base' : 'bold'; },
      get figure() { return { fig: FIG, mouth: MOUTH, hold: HOLD, blowTop: BLOW_TOP }; },
      redrawResult: redrawResult,
      refreshStory: refreshStory,
      soundLevels: soundLevels,
      setSeed: function (n) { newBowl(n, true); },
      // test only: run the loop for `sec` seconds in 1/60 steps (works when rAF is throttled)
      tick: function (sec) {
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
        b.aTarget = Math.min(b.R, PARAMS.biteSize);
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

  /* TEST-ONLY END */

  function start() {
    try {
      preloadFonts();
      bindEvents();
      layout();
      /* TEST-ONLY START */
      exposeHooks();
      /* TEST-ONLY END */
      openBowl(parseHash());
      lastT = performance.now();
      requestAnimationFrame(frame);
    } catch (e) { showError(e); }
  }

  start();
})();
