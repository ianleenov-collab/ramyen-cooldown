// where everything stands on the 180x320 canvas.
var W = 180, H = 320;
// The boss sits behind the table: its back edge is at his chest and hides the rest of him.
// PROP_Y is the line the resting chopsticks are placed from.
var TABLE_Y = 190, PROP_Y = 222;
var POT_Y = 238;                  // soup surface centre
var MOUTH = { x: 90, y: 80, r: 34 };
var HOLD = { x: 90, y: 150 };
var LAYOUT = {
  W: W, H: H, cx: W / 2,
  tableY: TABLE_Y,
  potY: POT_Y,
  mouth: MOUTH,
  face: {
    eyeL: { x: 77, y: 58 }, eyeR: { x: 103, y: 58 }, mouth: MOUTH,
    earL: { x: 60, y: 65 }, earR: { x: 120, y: 65 }, top: { x: 90, y: 29 },
    headHalf: 28                   // head spans mouth.x +/- 28 (62..118)
  },
  chestBottom: 122,              // the hot4 flush rises from here
  hold: HOLD,
  pot: { x: W / 2, y: POT_Y, bottom: 294, rimRx: 56, rimRy: 9 },
  // Input and play anchors.
  rest: { x: 124, y: PROP_Y + 4 },           // chopstick tips while not winding
  tipStart: { x: 118, y: PROP_Y + 6 },       // first frame only; not on any anchor
  pickTip: { x: HOLD.x, y: POT_Y - 2 },       // tips while winding
  liftStart: { x: HOLD.x + 4, y: POT_Y - 6 }, // bundle as it leaves the soup
  downLimit: 4,                               // travel below the hold point
  dragMargin: 6,                              // bundle stays this far inside the canvas
  openPad: 8,                                // mouth opens within mouth.r + this
  // Steam spawned over the soup (pot rim inner part).
  potSteam: { x0: 52, x1: 128, y0: POT_Y - 6, y1: POT_Y + 2 },
  // Blowing pushes steam down between these heights. 252 is not tied to an anchor.
  blowZone: { top: MOUTH.y + 10, bottom: 252 },
  // Fallen noodles land in front of the pot or beside it (sides mirror around W/2).
  fall: {
    front: { x0: 44, x1: 136, y0: 301, y1: 316 },
    left: { x0: 4, x1: 28 }, right: { x0: 152, x1: 176 },
    side: { y0: 244, y1: 314 }
  },
  // Reaction bits are clipped to this box; result portraits crop a slightly taller one.
  faceClip: { x: 40, y: 20, w: 100, h: 95 },
  portraitCrop: { y: 20, w: 100 },
  // Small picture on the result screen: head top, table line and pot opening of each ending.
  resultPicture: {
    scale: 0.54, duck: 8, sweat: { x: 18, y: 6 },
    fail: { head: 22, table: 44 }, pass: { head: 2, table: 54, pot: 38 }, best: { head: 17, table: 56, pot: 26 }
  },
  room: {
    seamGap: 30, railY: 150,
    window: { x: 8, y: 50 },
    shelf: { x: 138, y: 112 }
  },
  sticks: {
    // Held: [tip dx, end dx, end dy] for each stick, ends trail to the lower right.
    held: [[-1, 56, 130], [1, 66, 126]],
    fan: [20, 160],
    // Laid on the table right of the pot: [x0, y0, x1, y1].
    laid: [[151, 260, 170, 307], [156, 258, 175, 305]]
  },
  comic: {
    w: 80, h: 68,
    horizon: [48, 38, 48, 68],                // table line in each panel
    seams: [10, 40, 70],                      // wall seams, same 30 px gap as the stage
    // Top-left corner of each drawing in its panel; dy counts from the table line.
    window: { dx: 5, dy: -32 },
    shelf: { dx: 57, dy: -19 },
    potClose: { dx: 6, dy: -9 },
    potFar: { dx: 23, dy: -3 },
    bossShift: { x: -50, y: -21 },            // big face moved into the panel
    tear: { x: 19, y: 21 }, sweat: { x: 49, y: 17 },
    boss: { x: 40 }                           // mini boss is mirrored around this x
  }
};
