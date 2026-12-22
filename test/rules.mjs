// The owner's fixed decisions, as checks. npm test runs this before every deploy.
// Change a rule here only when the owner changes the decision.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const text = (f) => readFileSync(src + f, 'utf8').replace(/\r\n/g, '\n');
const noTests = (s) => s.replace(/\/\* TEST-ONLY START \*\/[\s\S]*?\/\* TEST-ONLY END \*\//g, '');
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
const files = readdirSync(src, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js') && f !== 'test_hooks.js');
const js = Object.fromEntries(files.map((f) => [f, noComments(noTests(text(f)))]));
const allJs = Object.values(js).join('\n');
const html = text('index.html').replace(/<!--[\s\S]*?-->/g, '');
const css = text('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
const M = createRequire(import.meta.url)(src + 'model.js');
const P = M.PARAMS;

const failed = [];
let count = 0;
function rule(name, ok, detail = '') {
  count++;
  if (!ok) failed.push(name + (detail ? ': ' + detail : ''));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const number = (name) => Number((allJs.match(new RegExp(name + '\\s*[:=]\\s*([\\d.]+)')) || [])[1]);

// ---- 게임
rule('한 그릇 5입', P.bites === 5);
rule('15점 만점, 성공 8점(절반), 대성공 12점', P.points.hot.good * P.bites === 15 && P.pass === 8 && P.best === 12);
const grade = (score, burns) => M.gradeOf({ score, burns });
rule('앗 뜨거 2번은 점수가 높아도 실패, 대성공은 한 번도 안 데고',
  grade(9, 2) === 'fail' && grade(7, 0) === 'fail' && grade(8, 1) === 'pass' && grade(11, 0) === 'pass' && grade(12, 1) === 'pass' && grade(12, 0) === 'best');
rule('앗 뜨거는 81°C부터, 2번이면 실패', P.burnFrom === 81 && P.burnLimit === 2);
rule('뜨겁게 73~80, 식혀서 55~64', same(M.bandOf('hot'), [73, 80]) && same(M.bandOf('cool'), [55, 64]));
const bowls = Array.from({ length: 300 }, (_, i) => M.createBowl(10000 + i));
rule('뜨겁게 3번, 식혀서 2번, 첫 입은 뜨겁게',
  bowls.every((b) => b.orders[0] === 'hot' && b.orders.filter((o) => o === 'hot').length === 3 && b.orders.length === 5));
rule('같은 그릇은 같은 순서', bowls.every((b, i) => same(b.orders, M.createBowl(10000 + i).orders)));
function eatAt(temp, share, order) {
  const b = M.createBowl(10000);
  M.startPick(b);
  b.aTarget = b.size;
  M.liftBite(b);
  b.orders[0] = order;
  b.a = b.size * share;
  b.S = b.C = temp;
  return M.eat(b).points;
}
rule('점수는 온도 하나만, 반 넘게 흘린 입만 0점', [50, 60, 68, 77, 85].every((t) => ['hot', 'cool'].every((o) =>
  eatAt(t, 1, o) === eatAt(t, 0.5, o) && eatAt(t, 0.49, o) === 0)));
// Someone who loosens for 4 s and then keeps blowing: how long each order takes and lasts.
function follow(seed, index, order) {
  const b = M.createBowl(seed), [low, high] = M.bandOf(order), dt = 1 / 60;
  b.biteIndex = index;
  M.startPick(b); b.aTarget = b.size; M.liftBite(b);
  let t = 0, blow = true, from = null, share = 0, breaths = 0, blew = false;
  while (Math.round(M.perceived(b)) >= low && t < 40) {
    if (from === null && Math.round(M.perceived(b)) <= high) { from = t; share = b.a / b.size; }
    if (b.lock || b.B < 0.03) blow = false;
    else if (b.B > 0.6) blow = true;
    M.step(b, dt, { blowing: t >= 4 && blow, shakeI: t < 4 ? Math.min(1.1, 0.95 * M.spillStart(b.c)) : 0 });
    if (from === null && b.blowingNow && !blew) breaths++;
    blew = b.blowingNow;
    t += dt;
  }
  return { stay: t - from, share, breaths };
}
const followed = ['hot', 'cool'].map((o) => bowls.slice(0, 100).flatMap((_, i) => [0, 1, 2].map((n) => follow(10000 + i, n, o))));
const usual = (list) => list.map((r) => r.stay).sort((a, b) => a - b)[Math.floor(list.length / 2)];
rule('시킨 온도를 맞추는 동안 면이 저절로 흘러내리지 않음', followed.flat().every((r) => r.share > 0.9));
rule('계속 불어도 시킨 온도에 2초 넘게 머묾', followed.every((list) => usual(list) > 2), followed.map((list) => usual(list).toFixed(1)).join(' '));
rule('식혀서 온도까지 숨 세 번 안에 도달', followed[1].filter((r) => r.breaths <= 3).length >= followed[1].length * 0.9);
function held(hold, release) {
  const b = M.createBowl(10000), dt = 1 / 60;
  M.startPick(b); b.aTarget = b.size; M.liftBite(b);
  const start = M.perceived(b);
  let t = 0, first = 0;
  for (; t < hold; t += dt) { M.step(b, dt, { blowing: true, shakeI: 0 }); if (t < 1) first = start - M.perceived(b); }
  for (let r = 0; r < release; r += dt) M.step(b, dt, { blowing: false, shakeI: 0 });
  M.step(b, dt, { blowing: true, shakeI: 0 });
  return { blowing: b.blowingNow, first };
}
rule('불기 시작한 1초에 5°C 넘게 떨어지지 않음', held(1, 0).first < 5, held(1, 0).first.toFixed(1));
rule('숨 한 번은 3초 넘고 4초 안 됨', held(3, 0).blowing && !held(4, 0).blowing);
rule('숨을 다 쓰면 버튼을 뗐다 눌러야 다시 붊', !held(10, 0).blowing && held(10, 0.5).blowing);
rule('오래 기다려도 뜨겁게를 맞출 수 있음', bowls.every((b0, i) => {
  const b = M.createBowl(10000 + i);
  for (let t = 0; t < 600; t++) M.coolBowl(b, 1);
  M.startPick(b); b.aTarget = b.size; M.liftBite(b);
  return M.perceived(b) >= 73;
}));

// ---- 김: 양, 크기, 색을 바꾸지 않음
const steam = (S, C, c) => { const r = M.steamRates({ S, C, a: 0.2, c }); return [r.surf.heat, r.surf.rate, r.inner.heat, r.inner.rate].map((n) => +n.toFixed(2)); };
rule('김의 양 고정', same([90, 77, 69, 60, 50, 42].map((t) => steam(t, t, 0.5)).concat([steam(70, 90, 0.8)]), STEAM()), JSON.stringify([90, 77, 69, 60, 50, 42].map((t) => steam(t, t, 0.5)).concat([steam(70, 90, 0.8)])));
rule('김의 크기와 종류 고정', /size: heat > 0\.65 \? \(Math\.random\(\) < 0\.5 \? 4 : 3\) : \(heat > 0\.3 \? 3 : 2\)/.test(allJs) &&
  same([...new Set([...allJs.matchAll(/spawn\(\{[^}]*?k: '(\w+)'/g)].map((m) => m[1]))].sort(), ['inner', 'pot', 'surf']));
rule('김의 색 고정', /PAL\.steam = \{ base: '#f4f8ff', core: PAL\.white \}/.test(allJs));
function STEAM() {
  return [[1, 71, 0, 0], [0.78, 44.57, 0, 0], [0.62, 29.18, 0, 0], [0.44, 15.72, 0, 0], [0.24, 5.55, 0, 0], [0.15, 2.5, 0, 0], [0.64, 30.92, 0.36, 15.91]];
}

// ---- 손대지 않기로 한 그림과 조작: 코드 지문. 사용자가 바꾸라고 했을 때만 아래 값을 고침
const fn = (file, name) => { const s = js[file], i = s.indexOf(name); return i < 0 ? '' : s.slice(i, s.indexOf('\n}', i)); };
const mark = (...parts) => (parts.every(Boolean) ? createHash('sha256').update(parts.join('').replace(/\s+/g, '')).digest('hex').slice(0, 12) : 'missing');
const LOCKED = {
  '형님 얼굴과 몸': [mark(js['art/boss.js']), 'c1f05cd8fbe1'],
  '김': [mark(fn('game/particles.js', 'function emitSteam'), fn('game/particles.js', 'function updateParticles'), fn('game/draw.js', 'function drawParticles'),
    M.steamRates.toString()), '3fc5e3cf4766'],
  '젓가락 조작': [mark(...['toCanvas', 'startGrip', 'moveGrip', 'releaseGrip'].map((n) => fn('game/input.js', 'function ' + n)),
    fn('game/update.js', 'function moveBundle'), fn('art/noodles.js', 'parts.chopsticks')), 'd52716e85622']
};
for (const [name, [now, kept]] of Object.entries(LOCKED)) rule(name + ' 그대로', now === kept, now);

// ---- 화면
const outside = css.match(/#[0-9a-fA-F]{6}\b|rgba?\([^)]*\)/g) || [];
rule('화면 색은 색 목록에서만', outside.length === 0, outside.join(' '));
rule('테두리 바깥은 어두운 한 색', /html, body \{[^}]*background: var\(--panel\)/.test(css) && !/#wrap \{[^}]*background/.test(css) && !/letterbox|--split/.test(css + html + allJs));
const sizes = [...new Set([...css.matchAll(/font(?:-size)?:[^;]*?(\d+)px/g)].map((m) => +m[1]))].sort((a, b) => a - b);
rule('글자 크기 12·16·24·36·48', sizes.every((n) => [12, 16, 24, 36, 48].includes(n)), sizes.join(' '));
const pixelSizes = [...css.matchAll(/font: \d+ (\d+)px\/\d+px var\(--pixel\)/g)].map((m) => +m[1]);
rule('도트 글꼴은 24 이상 큰 글씨만', pixelSizes.length > 5 && pixelSizes.every((n) => n >= 24), pixelSizes.join(' '));
rule('금색은 점수만, 온도는 다른 색', !/ink: 'primary'/.test(allJs) && /good: \{ ink: 'warm' \}/.test(allJs));
rule('모서리 직각, 선 두께 하나', !/border-radius:\s*[1-9]/.test(css) && [...css.matchAll(/border:\s*(\d+)px solid/g)].every((m) => m[1] === '2'));
const card = (css.match(/\n#card \{([\s\S]*?)\}/) || [])[1] || '';
rule('판정 패널 264×124, 62%', /left: 48px; right: 48px; height: 124px/.test(card) && /62%, transparent/.test(card));
rule('형님 1.25배, 45칸 아래', number('FIG_SIZE') === 1.25 && number('FIG_OFF') === 45);
rule('누르는 버튼 44px 이상', [...css.matchAll(/\.btn[^{]*\{[^}]*min-height: (\d+)px/g)].length === 2 && [...css.matchAll(/\.btn[^{]*\{[^}]*min-height: (\d+)px/g)].every((m) => +m[1] >= 44) && /#blow \{[^}]*width: 48px; height: 48px/.test(css));

// ---- 그림
const paletteFile = files.find((f) => /PAL\.skin = /.test(js[f]));
const strayColours = files.filter((f) => f !== paletteFile).flatMap((f) => (js[f].match(/#[0-9a-fA-F]{6}\b/g) || []).map((c) => f + ' ' + c));
rule('그림 색은 팔레트 한 곳에만', strayColours.length === 0, strayColours.join(' '));
rule('그림을 늘리거나 줄여 붙이지 않음', !/drawImage/.test(allJs));
rule('빛 번짐 효과 없음', !/createLinearGradient|createRadialGradient|shadowBlur/.test(allJs));
const faces = allJs.slice(allJs.indexOf('FACES = {'), allJs.indexOf('};', allJs.indexOf('FACES = {')));
rule('콧수염은 모든 표정에', (faces.match(/crease:/g) || []).length > 9 && (faces.match(/tint: '\w+', crease: [^,]+, cheeks: [^,]+, brow/g) || []).length === (faces.match(/mustache:/g) || []).length);

// ---- 글자
const listed = readFileSync(new URL('./words.txt', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
const strip = (s) => s.replace(/^[\s\d·,/+~=→]+|[\s\d·,/+~=→]+$/g, '');
const shown = new Set();
const body = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '');
for (const m of body.matchAll(/>([^<>]*[가-힣][^<>]*)</g)) shown.add(strip(m[1].trim()));
const hidden = /setAttribute\('aria-label'|syllable\(|voice\(|vowel ===|showError|'오류 '|양은냄비|var count = /;
for (const f of files) {
  for (const line of js[f].split('\n')) {
    if (hidden.test(line)) continue;
    for (const m of line.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)) shown.add(strip(m[1]));
  }
}
const unlisted = [...shown].filter((w) => w && !listed.includes(w));
const unused = listed.filter((w) => !shown.has(w));
rule('목록에 없는 글자 없음', unlisted.length === 0, unlisted.join(' | '));
rule('안 쓰는 글자가 목록에 없음', unused.length === 0, unused.join(' | '));
const bad = [...shown].filter((w) => /·|→|=|합격|최상|시킨|습니다$|해요|세요|(?<!습니)다\.$|들킴|들키|판단|기준|흐름|눈치/.test(w) && w !== '형님, 라면 나왔습니다');
rule('쓰지 않기로 한 표현 없음', bad.length === 0, bad.join(' | '));

const say = html.replace(/\s+/g, ' ');
rule('화면에 적힌 숫자가 실제 규칙과 같음', say.includes('다섯 입에 ' + P.pass + '점 이상이면 성공') && say.includes('성공 ' + P.pass + '점') &&
  say.includes(['', '한', '두', '세'][P.burnLimit] + ' 번 데면 실패') && say.includes('온도에 먹으면 ' + P.points.hot.good + '점') &&
  (html.match(/class="bite"/g) || []).length === P.bites);

// ---- 코드
const names = (file, table) => {
  const s = js[file], from = s.indexOf('const ' + table + ' = {'), body = s.slice(from, s.indexOf('\n};', from));
  return [...body.matchAll(/^  (\w+):/gm)].map((m) => m[1]);
};
const takes = [...js['game/sounds.js'].slice(js['game/sounds.js'].indexOf('  return {')).matchAll(/^    (\w+):/gm)].map((m) => m[1]);
const sounds = [...js['game/sounds.js'].slice(js['game/sounds.js'].indexOf('const SOUNDS'), js['game/sounds.js'].indexOf('\n};')).matchAll(/(\w+): [\d.]+/g)].map((m) => m[1]);
rule('소리마다 크기와 내용이 하나씩', sounds.length > 30 && same([...sounds].sort(), [...takes].sort()), [...sounds.filter((n) => !takes.includes(n)), ...takes.filter((n) => !sounds.includes(n))].join(' '));
const used = (list, known) => list.filter((n) => !known.includes(n));
const played = [...allJs.matchAll(/(?:Snd\.(?:play|loop)\(|sound: )'(\w+)'/g)].map((m) => m[1]);
const cuts = names('game/ending.js', 'CUTS'), beats = names('game/beats.js', 'BEATS');
const wrong = [...used(played, sounds),
  ...used([...js['game/grades.js'].matchAll(/cuts: \[([^\]]*)\]/g)].flatMap((m) => m[1].match(/\w+/g)), cuts),
  ...used([...js['game/ending.js'].matchAll(/\[(?:[\w.]+(?: [-+] [\w.]+)?|at \+ [\d.]+), '(\w+)'/g)].map((m) => m[1]), beats)];
rule('부르는 소리, 장면, 순간이 모두 있음', played.length > 20 && cuts.length === 8 && beats.length > 10 && wrong.length === 0, wrong.join(' '));
rule('시작 화면에 패럴렉스 웹 게임톤 출품작 글자와 제출작 링크', /패럴렉스 웹 게임톤 출품작/.test(html) && /<a id="s-entry" href="https:\/\/hackathon\.parallax\.kr\/rounds\/\w+\/submissions\/\w+"/.test(html));
const caps = [...js['game/hud.js'].matchAll(/\['([^']+)', '([^']+)'\]/g)].map((m) => m[1] + ' ' + m[2]).concat([...html.matchAll(/>([^<>]+)<kbd>([^<]+)<\/kbd>/g)].map((m) => m[1] + ' ' + m[2]));
rule('키보드는 방향키와 Space만: ↓ 들기와 풀기, ↑ 먹기, Space 후, → 시작과 다음, Space 한 그릇 더', same(caps.sort(), ['꾹 눌러 면 풀고 ↓', '냄비를 눌렀다 떼서 면 들기 ↓', '위로 끌어 먹기 ↑', '다음 입 →', '결과 보기 →', '시작 →', '한 그릇 더 Space', '후 Space'].sort()) && !/'Enter'|'ArrowLeft'/.test(allJs), caps.join(' | '));
rule('링크 공유는 제출작 링크를 보냄', js['game/share.js'].includes("url = $('s-entry').href"));
rule('순위표나 바깥 전송 없음', !/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage/.test(allJs));
const once = files.flatMap((f) => [...js[f].matchAll(/function (\w+)\(/g)].map((m) => m[1]).filter((n) => (allJs.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length === 1).map((n) => f + ' ' + n));
rule('안 쓰는 함수 없음', once.length === 0, once.join(' '));
const layout = new Function(js['art/layout.js'] + '\nreturn LAYOUT;')();
const elsewhere = files.filter((f) => f !== 'art/layout.js').map((f) => js[f]).join('\n');
const idle = [];
(function look(part, path) {
  for (const key of Object.keys(part)) {
    if (/^\d+$/.test(key)) continue;
    if (!new RegExp('\\.' + key + '\\b').test(elsewhere)) idle.push(path + key);
    else if (part[key] && typeof part[key] === 'object') look(part[key], path + key + '.');
  }
})(layout, '');
rule('안 쓰는 배치 값 없음', idle.length === 0, idle.join(' '));
const core = js['game/core.js'], state = core.slice(core.indexOf('var G = {'), core.indexOf('\n};', core.indexOf('var G = {')));
const loose = [...new Set([...allJs.matchAll(/\bG\.(\w+)/g)].map((m) => m[1]))].filter((n) => !new RegExp('\\b' + n + ':').test(state));
rule('게임 상태는 core.js 한 곳에 선언', loose.length === 0, loose.join(' '));
const long = files.map((f) => [f, text(f).split('\n').length]).filter(([, n]) => n > 400);
rule('파일 하나 400줄 이하', long.length === 0, long.map((x) => x.join(' ')).join(', '));

for (const f of failed) console.log('어김  ' + f);
console.log(`규칙 ${count}개 중 ${count - failed.length}개 지킴`);
if (failed.length) process.exit(1);
