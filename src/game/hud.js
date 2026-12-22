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

// HUD canvases keep their slots. Only repaint pixels when their icon changes.
var biteCells = document.querySelectorAll('#hud .bite');
var caughtFaces = document.querySelectorAll('#hud .caught');
function drawHudIcon(canvas, icon, color) {
  var key = icon + (color || '');
  if (canvas.dataset.icon === key) return;
  canvas.dataset.icon = key;
  var pen = Art.pen(canvas.getContext('2d'));
  pen.ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (icon) pen.sprite(Art.ICONS[icon], { '#': UI.panel, o: color, m: UI['hot-fill'] }, 0, 0);
}

function paintVerdict(box, icon, verdict) {
  var tone = TONE[verdict];
  box.style.color = UI[tone ? tone.ink : 'secondary'];
  var sign = tone && tone.sign || '';
  drawHudIcon(icon, sign, box.style.color);
  icon.classList.toggle('hidden', !sign);
}

function updateBiteCells(b, caught) {
  biteCells.forEach(function (cell, i) {
    var bite = b.bites[i];
    var burnt = bite && bite.verdict === 'burn';
    var current = !b.done && i === b.biteIndex && b.phase !== 'reveal';
    var cls = 'bite' + (bite ? ' eaten' : current ? ' current' : '');
    if (cell.className === cls) return;
    cell.className = cls;
    cell.style.setProperty('--gain', (burnt ? 100 : bite ? bite.points * 100 / 3 : 0) + '%');
    cell.style.setProperty('--gain-color', burnt ? UI['hot-fill'] : UI.primary);
    drawHudIcon(cell, burnt ? 'smallFlame' : bite && !bite.points ? 'dash' : '', burnt ? UI.text : UI.secondary);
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
  var count = n + '/' + PARAMS.bites + '입, ' + points + ', 성공 ' + PARAMS.pass + '점';
  if (hud.getAttribute('aria-label') !== count) hud.setAttribute('aria-label', count);

  if ($('score').textContent !== points) $('score').textContent = points;
  updateBiteCells(b, caught);
  hud.classList.toggle('chewing', waiting);
  hud.classList.toggle('revealed', b.phase === 'reveal' && !!G.res.points);
  hud.classList.toggle('first', G.firstBowl);
  hud.classList.toggle('passed', M.gradeOf(b) !== 'fail');
  $('bar').style.setProperty('--record', 100 * b.score / TOP_SCORE + '%');
  hud.style.setProperty('--pass', 100 * PARAMS.pass / TOP_SCORE);
  hud.style.setProperty('--best', 100 * PARAMS.best / TOP_SCORE);
  drawHudIcon($('star'), caught ? 'hollow' : 'star',
    caught ? UI.secondary : b.score >= PARAMS.best ? UI.primary : UI.text);

  updateOrder(live);

  var hint = '';
  if (canAdvance()) {
    hint = b.done ? '결과 보기' : '다음 입';
  } else if (G.firstBowl) {
    if (G.phase === 'pick') hint = '냄비를 눌렀다 떼서 면 들기';
    else if (G.phase === 'hold') hint = '꾹 눌러 면 풀고, 위로 끌어 먹기';
  }
  var hintEl = $('hint');
  if (hintEl.textContent !== hint) hintEl.textContent = hint;
}
