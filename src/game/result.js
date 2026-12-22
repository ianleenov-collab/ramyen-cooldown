// result screen and sharing.
const GRADE_NAME = { fail: '실패', pass: '성공', best: '대성공' };
// Why the grade is not higher; empty when the score already says it.
function gradeReason(bowl) {
  if (bowl.burns >= PARAMS.burnLimit || (bowl.burns && bowl.score >= PARAMS.best)) return '앗 뜨거 ' + bowl.burns + '번';
  return bowl.score < PARAMS.pass ? (PARAMS.pass - bowl.score) + '점 모자람' : '';
}
function showResult() {
  var b = G.bowl;
  G.phase = 'result';
  G.faceMode = 'idle';
  setBlowEnabled(false);
  var prev = G.history[G.seed];
  G.history[G.seed] = b.score;
  G.firstBowl = false;
  resetShare();
  resultShare = { seed: G.seed, score: b.score };
  var grade = M.gradeOf(b);
  $('r-grade').textContent = GRADE_NAME[grade];
  $('result').classList.toggle('failed', grade === 'fail');
  $('result').classList.toggle('best', grade === 'best');
  $('r-reason').textContent = gradeReason(b);
  $('r-value').textContent = b.score + '점';
  $('r-max').textContent = '/ ' + TOP_SCORE + '점';
  $('r-goal').textContent = '성공 ' + PARAMS.pass + '점, 대성공은 한 번도 안 데고 ' + PARAMS.best + '점';
  $('r-previous').textContent = prev === undefined ? '' : '지난번 ' + prev + '점';
  renderBites(b.bites);
  show('result', true);
  if (RESULT_SOUND[grade]) Snd.play(RESULT_SOUND[grade]);
  updateHud();
  drawResultPicture(resultT = reduceMotion ? 1 : 0);
}

// How the bowl ended, small: the pot on his head, the empty pot, or only his eyes over the table.
const RESULT_SOUND = { pass: 'card', best: 'best' };       // a failed bowl has had its sound
var resultT = 0;
function drawResultPicture(t) {
  var picture = $('r-picture'), p = Art.pen(picture.getContext('2d'));
  var w = picture.width, h = picture.height, grade = M.gradeOf(G.bowl), P = L.resultPicture;
  var place = { fail: P.fail, pass: P.pass, best: P.best }[grade], pose = grade === 'fail' ? failPose(1) : smilePose(1), dy = 0;
  if (grade === 'fail') dy = t % 2.6 > 2.2 ? P.duck : 0;
  else dy = hops(t % 1.3 - 0.5, [[0.2, 1]]);
  pose.dy = 0;
  p.R(0, 0, w, h, UI['panel-2']);
  p.ctx.save();
  p.ctx.beginPath(); p.ctx.rect(0, 0, w, place.table); p.ctx.clip();
  p.ctx.translate(w / 2 - L.cx, dy);
  var fig = Art.figure(P.scale, place.head);
  fig.body.s = P.scale;
  drawReactionFace(p, pose, 1, fig);
  p.ctx.restore();
  p.R(0, place.table, w, 1, PAL.table.edge);
  p.R(0, place.table + 1, w, h, PAL.table.base);
  if (grade === 'fail') parts.drop(p, { x: w / 2 + P.sweat.x, y: place.head + dy + P.sweat.y });
  else if (grade === 'pass') parts.smallPot(p, { x: w / 2, y: place.pot });
  else parts.smallPot(p, { x: w / 2, y: place.pot + dy + hops(t - 0.3, [[0.14, 3], [0.09, 1]]) - Math.round(260 * Math.max(0, 0.3 - t)), flip: true });
}

// Five permanent slots, including any unused bites after the second burn.
// Scale the geometry with the art pen, so each painted pixel stays on the stage grid.
function renderBites(bites) {
  var slots = $('result').getElementsByClassName('r-bite');
  var template = $('r-bite').content.firstElementChild;
  for (var i = 0; i < PARAMS.bites; i++) {
    if (!slots[i]) $('r-previous').before(template.cloneNode(true));
    var slot = slots[i], bite = bites[i];
    slot.className = 'r-bite' + (bite ? '' : ' uneaten');
    paintVerdict(slot, slot.querySelector('.r-sign'), bite && bite.verdict);
    slot.querySelector('.r-temp').textContent = bite ? Math.round(bite.P) + '°' : '';
    slot.querySelector('.r-order').textContent = bite ? ORDERS[bite.order] : '';
    slot.querySelector('.r-points').textContent = !bite ? '' : bite.verdict === 'lost' ? '흘림 0점' : bite.points + '점';
    slot.querySelector('.r-points').style.color = bite ? UI[pointInk(bite)] : '';

    var face = slot.querySelector('canvas:not(.r-sign)'), pen = Art.pen(face.getContext('2d'));
    pen.ctx.clearRect(0, 0, face.width, face.height);
    if (!bite) continue;
    var scale = face.width / L.portraitCrop.w;
    var fig = Art.figure(scale, Math.round((L.face.top.y - L.portraitCrop.y) * scale));
    fig.body.s = scale;
    var pose = reactionPose(bite.step, 0.7, biteFaceFx(bite));
    pose.dy = Math.round(pose.dy * scale);
    pen.ctx.save();
    pen.ctx.translate(face.width / 2 - L.cx, 0);
    drawReactionFace(pen, pose, 0.7, fig);
    drawReactionBits(pen, pose, fig);
    pen.ctx.restore();
  }
}

function resetShare() {
  $('r-share').textContent = '링크 공유';
  $('r-share-link').textContent = '';
  if (resultShare) clearTimeout(resultShare.shareTimer);
  resultShare = null;
}

async function shareResult() {
  var card = resultShare;
  if (!card || card.sharing) return;
  var url = location.origin + location.pathname + '#b' + card.seed;
  var text = '라면 식히기 ' + card.score + '점 / ' + TOP_SCORE + '점';
  card.sharing = true;
  try {
    if (navigator.share) {
      try {
        await navigator.share({ title: '라면 식히기', text: text, url: url });
        return;
      } catch (e) {
        if (e.name === 'AbortError' || resultShare !== card) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text + ' ' + url);
    } catch (e) {
      if (resultShare !== card) return;
      clearTimeout(card.shareTimer);
      $('r-share').textContent = '복사 실패';
      $('r-share-link').textContent = url;
      return;
    }
    if (resultShare !== card) return;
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
