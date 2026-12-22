// screen size, event wiring and start.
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
    var w = stage.offsetWidth, h = stage.offsetHeight, u = w / W;
    var fit = Math.min(aw / w, ah / h);
    var k = Math.floor(fit * u * dpr);
    var snapped = k / (u * dpr);
    var integer = snapped >= 0.9 * fit;
    var scale = integer ? snapped : fit;
    var stageLeft = left + (aw - w * scale) / 2;
    var stageTop = top + (ah - h * scale) / 2;
    if (integer) {
      stageLeft = Math.round(stageLeft * dpr) / dpr;
      stageTop = Math.round(stageTop * dpr) / dpr;
    }
    stage.style.left = stageLeft + 'px';
    stage.style.top = stageTop + 'px';
    stage.style.transform = 'scale(' + scale + ')';
    // Match the wall/table seam outside the stage to the scaled room.
    document.documentElement.style.setProperty('--split', (stageTop + L.tableY * u * scale) + 'px');
    document.documentElement.style.setProperty('--edge', 3 * u * scale + 'px');
    stage.style.setProperty('--table-y', L.tableY);
    layoutMetrics = { w, h, u, dpr, k, integer, scale };
    if (G.dragActive) {
      startGrip(G.dragId, { x: G.dragX, y: G.dragY });
      G.grip.rebase = true;
    }
  } catch (e) { showError(e); }
}

// ------------------------------------------------------------------ boot
var lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  try {
    var dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    // The start and result screens cover the stage: nothing to move or paint.
    if (G.paused || !dt || G.phase === 'start' || G.phase === 'result') return;
    update(dt);
    render();
  } catch (e) { showError(e); }
}

function bindEvents() {
  stage.addEventListener('pointerdown', stagePointerDown);
  stage.addEventListener('pointermove', stagePointerMove);
  stage.addEventListener('pointerup', stagePointerUp);
  stage.addEventListener('pointercancel', stagePointerUp);
  stage.addEventListener('lostpointercapture', stagePointerUp);
  stage.addEventListener('pointerdown', resume, true);
  for (const button of [$('snd'), $('blow')]) {
    button.addEventListener('pointerup', () => button.blur());
    button.addEventListener('click', e => { if (e.detail || e.pointerType) button.blur(); });
  }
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
  $('r-new').addEventListener('click', function () { Snd.init(); Snd.play('again'); openBowl(); });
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
    if (document.hidden) pause();
    else resume();
  });
  window.addEventListener('blur', pause);
  window.addEventListener('focus', resume);
}

function start() {
  try {
    Object.keys(UI).forEach(function (name) {
      document.documentElement.style.setProperty('--' + name, UI[name]);
    });
    /* TEST-ONLY START */
    exposeHooks();
    if (location.search === '?sheet') { showSheet(); return; }
    /* TEST-ONLY END */
    bindEvents();
    layout();
    openBowl(parseHash());
    lastT = performance.now();
    requestAnimationFrame(frame);
  } catch (e) { showError(e); }
}

start();
