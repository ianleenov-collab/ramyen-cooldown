// start comic, score chip, bite cells, order bubble.
function show(id, on) {
  $(id).classList.toggle('hidden', !on);
  if (id === 'card') {
    $('blow').classList.toggle('hidden', on);
  }
  if (id === 'start' || id === 'result') {
    stage.classList.toggle('screen-open',
      !$('start').classList.contains('hidden') || !$('result').classList.contains('hidden'));
  }
}
function showError(e) {
  try { $('err').textContent = '오류 ' + (e && e.message ? e.message : e); } catch (x) {}
}

// ------------------------------------------------------------------ start comic
// Four 80x68 panels: served, steam, the juniors ask, he thinks. Room, pots and people are
// drawn at panel size; the big face in panel 4 is the stage face at its original size, moved into the panel.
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
    } else if (i === 3) {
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
      if (i === 2) parts.drop(p, C.sweat);
      parts.comicSteam(p, { close: false });
    }
  }
}

// [grade, reason]
function resultGrade(bowl) {
  if (bowl.burns >= PARAMS.burnLimit) return ['실패', '앗 뜨거 ' + bowl.burns + '번'];
  if (bowl.score < GOAL.pass) return ['실패', (GOAL.pass - bowl.score) + '점 모자람'];
  if (bowl.score < GOAL.best) return ['합격', ''];
  return bowl.burns ? ['합격', '앗 뜨거 ' + bowl.burns + '번'] : ['최상', ''];
}

// HUD canvases keep their slots. Only repaint pixels when their icon changes.
var biteCells = document.querySelectorAll('#hud .bite');
var caughtFaces = document.querySelectorAll('#hud .caught');
var HUD_ICONS = {
  blank: [],
  flame: ['..o..', '.oo.o', 'ooooo', 'oo.oo', '.ooo.'],
  snow: ['o.o.o', '.ooo.', 'ooooo', '.ooo.', 'o.o.o'],
  dash: ['.....', '.....', 'ooooo', '.....', '.....'],
  flame7: ['...o...', '...oo..', '.o.oo.o', '.oooooo', 'ooooooo', 'ooo.ooo', '.oo.oo.'],
  snow7: ['o..o..o', '.o.o.o.', '..ooo..', 'ooooooo', '..ooo..', '.o.o.o.', 'o..o..o'],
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
  var palette = { '#': UI.panel, o: color, m: UI['hot-fill'] };
  HUD_ICONS[icon].forEach(function (row, y) {
    for (var x = 0; x < row.length; x++) {
      if (row[x] === '.') continue;
      pen.fillStyle = palette[row[x]];
      pen.fillRect(x, y, 1, 1);
    }
  });
}

function paintVerdict(box, icon, verdict) {
  var tone = TONE[verdict];
  box.style.color = UI[tone ? tone.ink : 'secondary'];
  drawHudIcon(icon, tone && tone.sign ? tone.sign + '7' : 'blank', box.style.color);
}

function updateBiteCells(b, caught) {
  biteCells.forEach(function (cell, i) {
    var bite = b.bites[i];
    var burnt = bite && bite.verdict === 'burn';
    var current = !b.done && i === b.biteIndex && b.phase !== 'reveal';
    var cls = 'bite' + (bite ? ' eaten p' + bite.points + (burnt ? ' burnt' : '') : current ? ' current' : '');
    if (cell.className === cls) return;
    cell.className = cls;
    cell.style.setProperty('--gain', (burnt ? 100 : bite ? bite.points * 100 / 3 : 0) + '%');
    cell.style.setProperty('--gain-color', burnt ? UI['hot-fill'] : UI.primary);
    drawHudIcon(cell, burnt ? 'flame' : bite && !bite.points ? 'dash' : 'blank', burnt ? UI.text : UI.secondary);
  });
  caughtFaces.forEach(function (face, j) {
    var used = j < caught;
    drawHudIcon(face, used ? 'caught' : 'face', used ? UI.hot : UI.text);
    // A persistent class starts the three blinks only on the first catch.
    face.classList.toggle('warn', j === 1 && caught === 1);
  });
}

var orderKey = '';
function updateOrder(b) {
  var asking = G.phase === 'pick' || G.phase === 'hold';
  var key = asking ? b.seed + '-' + b.biteIndex : '';
  if (key === orderKey) return;
  orderKey = key;
  show('order', asking);
  if (!asking) return;
  var name = b.orders[b.biteIndex];
  $('order').classList.toggle('cool', name === 'cool');
  $('o-say').textContent = ORDERS[name] + ' 드시죠';
  $('o-band').textContent = bandText(name);
  Snd.play(name === 'cool' ? 'askCool' : 'askHot', { delay: 0.1 });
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
  var points = b.score + '점';
  var count = n + '/' + PARAMS.bites + '입, ' + points + ', 합격 ' + GOAL.pass + '점';
  if (hud.getAttribute('aria-label') !== count) hud.setAttribute('aria-label', count);

  if ($('score').textContent !== points) $('score').textContent = points;
  updateBiteCells(b, caught);
  hud.classList.toggle('chewing', waiting);
  hud.classList.toggle('revealed', b.phase === 'reveal' && !!G.res.points);
  hud.classList.toggle('first', G.firstBowl);
  hud.classList.toggle('passed', b.score >= GOAL.pass);
  $('bar').style.setProperty('--record', 100 * b.score / TOP_SCORE + '%');
  hud.style.setProperty('--pass', 100 * GOAL.pass / TOP_SCORE);
  hud.style.setProperty('--best', 100 * GOAL.best / TOP_SCORE);
  drawHudIcon($('star'), caught ? 'hollow' : 'star',
    caught ? UI.secondary : b.score >= GOAL.best ? UI.primary : UI.text);

  updateOrder(live);

  var hint = '';
  if (G.cardShown && G.phase === 'reveal') {
    hint = b.done ? '결과 보기' : '다음 입';
  } else if (G.firstBowl) {
    if (G.phase === 'pick') hint = '냄비를 눌렀다 떼서 면 들기';
    else if (G.phase === 'hold') hint = '꾹 눌러 면 풀고, 위로 끌어 먹기';
  }
  var hintEl = $('hint');
  if (hintEl.textContent !== hint) {
    hintEl.textContent = hint;
    hintEl.dataset.phase = G.phase;
  }
}
