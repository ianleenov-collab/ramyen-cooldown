// the result screen.
// Why the grade is not higher; empty when the score already says it.
function gradeReason(bowl) {
  if (bowl.burns >= PARAMS.burnLimit || (bowl.burns && bowl.score >= PARAMS.best)) return '앗 뜨거 ' + bowl.burns + '번';
  return bowl.score < PARAMS.pass ? (PARAMS.pass - bowl.score) + '점 모자람' : '';
}
function showResult() {
  var b = G.bowl;
  G.phase = 'result';
  G.resultSince = performance.now();
  G.faceMode = 'idle';
  setBlowEnabled(false);
  var prev = G.history[G.seed];
  G.history[G.seed] = b.score;
  G.firstBowl = false;
  resetShare();
  resultShare = { score: b.score };
  var name = M.gradeOf(b), grade = GRADES[name];
  $('r-grade').textContent = grade.name;
  $('result').classList.toggle('failed', name === 'fail');
  $('result').classList.toggle('best', name === 'best');
  $('r-reason').textContent = gradeReason(b);
  $('r-value').textContent = b.score + '점';
  $('r-max').textContent = '/ ' + TOP_SCORE + '점';
  $('r-goal').textContent = '성공 ' + PARAMS.pass + '점, 대성공은 한 번도 안 데고 ' + PARAMS.best + '점';
  $('r-previous').textContent = prev === undefined ? '' : '지난번 ' + prev + '점';
  renderBites(b.bites);
  show('result', true);
  if (grade.sound) Snd.play(grade.sound);
  updateHud();
  drawResultPicture(resultT = reduceMotion ? 1 : 0);
}

// How the bowl ended, small: the pot on his head, the empty pot, or only his eyes over the table.
var resultT = 0;
function drawResultPicture(t) {
  var picture = $('r-picture'), p = Art.pen(picture.getContext('2d'));
  var w = picture.width, h = picture.height, grade = M.gradeOf(G.bowl), P = L.resultPicture;
  var place = GRADES[grade].picture, pose = GRADES[grade].pose(1), dy = 0;
  if (grade === 'fail') dy = t % 2.6 > 2.2 ? P.duck : 0;
  else dy = hops(t % 1.3 - 0.5, [[0.2, 1]]);
  pose.dy = 0;
  p.R(0, 0, w, h, UI['panel-2']);
  p.ctx.save();
  p.ctx.beginPath(); p.ctx.rect(0, 0, w, place.table); p.ctx.clip();
  p.ctx.translate(w / 2 - L.cx, dy);
  var fig = Art.figure(P.scale, place.head);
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
    var pose = reactionPose(bite.step, 0.7, biteFaceFx(bite));
    pose.dy = Math.round(pose.dy * scale);
    pen.ctx.save();
    pen.ctx.translate(face.width / 2 - L.cx, 0);
    drawReactionFace(pen, pose, 0.7, fig);
    drawReactionBits(pen, pose, fig);
    pen.ctx.restore();
  }
}
