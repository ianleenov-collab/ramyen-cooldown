// the start screen: the four panel comic and the first bite.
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

function startFromScreen() {
  Snd.init(); Snd.play('again');
  show('start', false);
  beginPick();
}
