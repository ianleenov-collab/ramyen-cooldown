// small signs for the score board, the verdict and the result cells. One character is one pixel.
var ICONS = {
  smallFlame: pix(['..o..', '.oo.o', 'ooooo', 'oo.oo', '.ooo.']),
  dash: pix(['.....', '.....', 'ooooo', '.....', '.....']),
  flame: pix(['...o...', '...oo..', '.o.oo.o', '.oooooo', 'ooooooo', 'ooo.ooo', '.oo.oo.']),
  snow: pix(['o..o..o', '.o.o.o.', '..ooo..', 'ooooooo', '..ooo..', '.o.o.o.', 'o..o..o']),
  face: pix([
    '...###...', '.##ooo##.', '.#ooooo#.', '#ooooooo#', '#o#ooo#o#',
    '#ooooooo#', '#o#####o#', '.#oomoo#.', '..#####..'
  ]),
  caught: pix([
    '...###...', '.##ooo##.', '.#ooooo#.', '##o#o#o##', '#o#ooo#o#',
    '##o#o#o##', '#o#####o#', '.#oomoo#.', '..#####..'
  ]),
  star: pix(['..o..', '.ooo.', 'ooooo', '.ooo.', 'o...o']),
  hollow: pix(['..o..', '.o.o.', 'o...o', '.o.o.', 'o...o'])
};
