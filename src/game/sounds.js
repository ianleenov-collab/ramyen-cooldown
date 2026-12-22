// what every sound is: its group, its loudness, and the tones and noise it is made of. No audio files.
// To add one, name it here twice: once in SOUNDS, once in soundTakes. Playing it is in sound.js.
const SOUNDS = {
  ctrl: {
    lift: 2.282, shake: 2.242, eat: 1.673, drop: 5.086, empty: 4.25
  },
  loop: {
    wind: 0.537, blow: 0.232
  },
  react: {
    hot4: 1.877, hot3: 7.488, hot2: 9.09, hot1: 76.038, perfect: 2.35, calm: 11.478, cool1: 17.181,
    cool2: 12.512, cool3: 3.043, cool4: 2.623, core: 1.075
  },
  ending: {
    scrape: 1.45, slosh: 0.98, gulp: 0.68, thud: 1.42, toss: 1.18, fall: 0.72, head: 1.4, drip: 0.85,
    relief: 1.5, fail: 0.76, peek: 1.03
  },
  ui: {
    card: 0.778, again: 0.62, point: 1.18, pass: 0.953, star: 0.9, best: 0.84, askHot: 0.8, askCool: 0.8
  }
};
const SOUND_GROUP = {}, SOUND_GAIN = {};
for (const [group, sounds] of Object.entries(SOUNDS)) {
  for (const [name, gain] of Object.entries(sounds)) { SOUND_GROUP[name] = group; SOUND_GAIN[name] = gain; }
}
const POINT_GAP = 0.09;
const WAH_AT = [0, 0.3, 0.6, 0.9];

// Every sound of the game, built from tones and filtered noise.
function soundTakes(s, points, step) {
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
  // Thin aluminium: a few tones that do not fit together, the high ones gone first.
  const ring = (list) => list.forEach(([hz, dur, level]) => tone('sine', hz, hz * 0.985, dur, level));
  const putDown = () => {
    // Offsets from the 0.35 s reaction cue.
    metal(0.05, 0.65);
    metal(0.11, 0.45);
    air(335, 185, 0.18, 0.36, 0.15, 0.8, 'bandpass', 0.055);
    air(145, 85, 0.09, 0.22, 0.24, 1, 'lowpass');
  };
  return {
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
    askHot: () => { blip(392, 392, 0.06); blip(587, 587, 0.09, 0.08); },
    askCool: () => { blip(587, 587, 0.06); blip(392, 392, 0.09, 0.08); },
    calm: () => { syllable('우', 99, 122); syllable('우', 122, 101, 0.10, 0.19); },
    cool1: () => { syllable('우', 88, 129); syllable('아', 129, 168, 0.1, 0.15); },
    cool2: () => { syllable('우', 125, 102); syllable('우', 102, 68, 0.11, 0.15); },
    cool3: putDown,
    cool4: () => { putDown(); for (let i = 0; i < 8; i++) syllable(i % 2 ? '아' : '우', 123 - i * 8, 115 - i * 8, i * 0.103, 0.24 - i * 0.022); blip(165, 56, 0.73, 0.08, 0.05); },
    core: scream,
    empty: () => { syllable('우', 168, 78, 0, 0.22); tone('triangle', 315, 105, 0.16, 0.085); },
    point: () => {
      for (let i = 0; i < points; i++) {
        const hz = [523, 659, 784][i];
        blip(hz, hz * 1.06, 0.075, i * POINT_GAP, 0.13 / Math.sqrt(points));
      }
    },
    pass: () => { blip(784, 880, 0.085); blip(1047, 1175, 0.14, 0.10); },
    card: () => { blip(392, 392, 0.075); blip(523, 523, 0.075, 0.07); tone('square', 784, 784, 0.15, 0.085, 0.14); },
    again: () => { tone('square', 659, 494, 0.085, 0.1); blip(330, 330, 0.085, 0.08); blip(523, 659, 0.14, 0.16); },
    star: () => { blip(1047, 1047, 0.07); blip(1319, 1319, 0.07, 0.07); blip(1568, 1661, 0.2, 0.14); },
    best: () => {
      [392, 523, 659, 784].forEach((hz, i) => blip(hz, hz, 0.08, i * 0.075));
      tone('square', 1047, 1047, 0.12, 0.07, 0.3); tone('square', 784, 784, 0.12, 0.05, 0.3);
      [523, 784, 1047, 1319].forEach((hz) => blip(hz, hz, 0.5, 0.46, 0.075));
    },
    // The ending, in the order it is heard.
    scrape: () => { air(420, 950, 0.16, 0.34, 0, 1.4); metal(0.02, 0.5); },
    slosh: () => splash(0, 1),
    gulp: () => {
      const up = 1.14 ** (step - 1);
      tone('triangle', 240 * up, 480 * up, 0.07, 0.24); air(900 * up, 420 * up, 0.05, 0.16, 0.06, 1.6);
      tone('sine', 520 * up, 225 * up, step === 3 ? 0.15 : 0.09, 0.26, 0.075);
    },
    thud: () => {
      tone('triangle', 245, 190, 0.09, 0.3); air(620, 260, 0.07, 0.4, 0, 0.8, 'bandpass', 0.003);
      metal(0, 0.8); metal(0.1, 0.45); metal(0.17, 0.25);
    },
    toss: () => { air(420, 2100, 0.16, 0.36, 0, 0.9); tone('sine', 320, 900, 0.14, 0.1); },
    fall: () => tone('sine', 1150, 560, 0.12, 0.1),
    head: () => {
      air(3900, 2300, 0.04, 0.45, 0, 0.9, 'bandpass', 0.002); tone('triangle', 345, 260, 0.1, 0.3);
      ring([[1085, 0.42, 0.2], [1890, 0.3, 0.13], [2720, 0.16, 0.08]]);
      metal(0.15, 0.5); metal(0.24, 0.25);
    },
    drip: () => { tone('sine', 640, 1500, 0.05, 0.2); tone('sine', 1500, 1250, 0.05, 0.08, 0.05); },
    // Voices sit above 180 Hz where a phone still plays them.
    relief: () => {
      air(2600, 1500, 0.1, 0.34, 0, 0.9); voice('아', 235, 190, 0.5, 0.24, 0.08); air(1500, 850, 0.42, 0.12, 0.16);
    },
    // Wah, wah, wah, and a long one that sags. He sinks a step with each (WAH_AT).
    fail: () => {
      s.wah(330, 322, 0.26, 0.3, WAH_AT[0]); s.wah(311, 303, 0.26, 0.3, WAH_AT[1]); s.wah(294, 285, 0.26, 0.3, WAH_AT[2]);
      s.wah(277, 196, 0.95, 0.32, WAH_AT[3], 3);
    },
    peek: () => { blip(330, 560, 0.07); },
    hot4: scream
  };
}
