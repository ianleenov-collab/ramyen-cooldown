// every colour in the game, and the face colour swaps.
// Every canvas colour is written once here. Ramps run dark -> light.
// A role that reuses another role's colour points at it instead of repeating the code.
var PAL = {};
PAL.ink = '#2b2118';                                   // brows, mustache, eye lines
PAL.white = '#ffffff';
PAL.pupil = '#222222';
PAL.skin = { shade: '#d9a77c', base: '#f2c9a0', light: '#ffe7c8' };
PAL.mouth = { deep: '#3a0f0f', base: '#7a2a2a' };
PAL.tongue = { shade: '#e0506a', base: '#ff7f95', open: '#e57a8a', grin: '#ff8490' };
PAL.cheek = { blush: '#f47e79', glow: '#fa6672', flush: '#ff9480' };
PAL.undershirt = { shade: '#ccd9df', base: PAL.white };
PAL.night = { deep: '#101a28', dark: '#1a2430' };
PAL.wall = { base: '#22303f', seam: '#273748', rail: '#2a3b4d' };
PAL.window = { glass: PAL.night.deep, frame: PAL.night.dark, moon: '#e8e4c8' };
PAL.table = { shadow: '#4a2c18', edge: '#5c3520', grain: '#6b3f23', base: '#7a4a2b', light: '#8c5b38' };
PAL.shelf = { board: PAL.table.edge, jar: PAL.mouth.base, lid: PAL.table.edge, mug: PAL.table.grain };
PAL.pot = { dark: '#8a6420', dent: '#b8862a', shade: '#c99a30', base: '#e0b43c', light: '#f3d46a',
  hole: PAL.table.edge, scrape: PAL.table.edge };
PAL.soup = { deep: '#b04522', base: '#c9542b' };
PAL.noodle = { dark: '#c4922f', shade: '#d9a93f', mid: '#e8c050', base: '#f6d36b', light: '#fbe59a' };
PAL.chopstick = { shade: '#a07a50', base: '#c69c6d', light: '#d3ab7c' };
PAL.steam = { base: '#f4f8ff', core: PAL.white };
PAL.wind = { shade: '#cfe0f5', base: '#e9f2ff' };
PAL.zone = { idle: PAL.white, active: '#ffd24a' };
PAL.drop = { base: '#9fd3ff', glint: PAL.white };
PAL.puff = { base: PAL.white, sigh: '#a5a6aa' };
PAL.sparkle = { warm: '#ffea85', white: PAL.white };
PAL.junior = { hair: PAL.night.deep, shirt: PAL.night.dark };

// Face colour per mode: a swap of the whole skin ramp, not a separate drawing.
var RED_SHINE = '#ff9583';                              // head shine on a red face
var TINT = {
  base: PAL.skin,
  hot2: { shade: '#d68a6a', base: '#ffa69b', light: PAL.skin.light },
  hot3: { shade: '#c9402f', base: '#e8604c', light: RED_SHINE },
  hot4: { shade: '#ba3124', base: '#fa493d', light: RED_SHINE },
  cool3: { shade: '#99ae9c', base: '#c4d2bf', light: PAL.skin.light },
  cool4: { shade: '#b8b6b2', base: '#d6d4cf', light: PAL.skin.light }
};

// Keys also name the CSS properties used by the interface.
PAL.ui = {
  panel: '#141b24', 'panel-2': '#283440', line: '#c9b38c',
  text: '#fff4dc', secondary: '#e3d4ba', primary: PAL.pot.base,
  'primary-depth': PAL.pot.dark, 'secondary-depth': '#5e4f3e',
  hot: TINT.hot3.base, 'hot-fill': PAL.soup.deep,
  // Temperature runs hot, warm, text, cool, cold. Gold is for points only.
  warm: '#e8935a', cold: PAL.drop.base,
  cool: '#6fa3c7', 'cool-fill': '#47789e', 'cool-depth': '#2f6590',
  wall: PAL.wall.base, table: PAL.table.base, 'table-edge': PAL.table.edge
};
