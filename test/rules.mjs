// The owner's fixed decisions, as checks. npm test runs this before every deploy.
// Change a rule here only when the owner changes the decision.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const text = (f) => readFileSync(src + f, 'utf8').replace(/\r\n/g, '\n');
const noTests = (s) => s.replace(/\/\* TEST-ONLY START \*\/[\s\S]*?\/\* TEST-ONLY END \*\//g, '');
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
const files = readdirSync(src, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js') && f !== 'test_hooks.js');
const js = Object.fromEntries(files.map((f) => [f, noComments(noTests(text(f)))]));
const allJs = Object.values(js).join('\n');
const html = text('index.html').replace(/<!--[\s\S]*?-->/g, '');
const css = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '');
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
const goal = allJs.match(/GOAL = \{ pass: (\d+), best: (\d+) \}/) || [];
rule('한 그릇 5입', P.bites === 5);
rule('15점 만점, 합격 8점(절반), 최상 12점', P.points.hot.good * P.bites === 15 && goal[1] === '8' && goal[2] === '12');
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
rule('점수는 온도 하나만(양은 무관)', [50, 60, 68, 77, 85].every((t) => ['hot', 'cool'].every((o) => eatAt(t, 1, o) === eatAt(t, 0.6, o))));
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

// ---- 화면
const outside = css.match(/#[0-9a-fA-F]{6}\b|rgba?\([^)]*\)/g) || [];
rule('화면 색은 색 목록에서만', outside.length === 0, outside.join(' '));
const sizes = [...new Set([...css.matchAll(/font(?:-size)?:[^;]*?(\d+)px/g)].map((m) => +m[1]))].sort((a, b) => a - b);
rule('글자 크기 12·16·24·36·48', sizes.every((n) => [12, 16, 24, 36, 48].includes(n)), sizes.join(' '));
const pixelSizes = [...css.matchAll(/font: \d+ (\d+)px\/\d+px var\(--pixel\)/g)].map((m) => +m[1]);
rule('도트 글꼴은 24 이상 큰 글씨만', pixelSizes.length > 5 && pixelSizes.every((n) => n >= 24), pixelSizes.join(' '));
rule('금색은 점수만, 온도는 다른 색', !/ink: 'primary'/.test(allJs) && /good: \{ ink: 'warm' \}/.test(allJs));
rule('모서리 직각, 선 두께 하나', !/border-radius:\s*[1-9]/.test(css) && [...css.matchAll(/border:\s*(\d+)px solid/g)].every((m) => m[1] === '2'));
const card = (css.match(/\n  #card \{([\s\S]*?)\}/) || [])[1] || '';
rule('판정 패널 264×124, 62%', /left: 48px; right: 48px; height: 124px/.test(card) && /62%, transparent/.test(card));
rule('형님 1.25배, 45칸 아래', number('FIG_SIZE') === 1.25 && number('FIG_OFF') === 45);
rule('누르는 버튼 44px 이상', [...css.matchAll(/\.btn[^{]*\{[^}]*min-height: (\d+)px/g)].length === 2 && [...css.matchAll(/\.btn[^{]*\{[^}]*min-height: (\d+)px/g)].every((m) => +m[1] >= 44) && /#blow \{[^}]*width: 48px; height: 48px/.test(css));

// ---- 그림
const paletteFile = files.find((f) => /PAL\.skin = /.test(js[f]));
const strayColours = files.filter((f) => f !== paletteFile).flatMap((f) => (js[f].match(/#[0-9a-fA-F]{6}\b/g) || []).map((c) => f + ' ' + c));
rule('그림 색은 팔레트 한 곳에만', strayColours.length === 0, strayColours.join(' '));
rule('빛 번짐 효과 없음', !/createLinearGradient|createRadialGradient|shadowBlur/.test(allJs));
const faces = allJs.slice(allJs.indexOf('FACES = {'), allJs.indexOf('};', allJs.indexOf('FACES = {')));
rule('콧수염은 모든 표정에', (faces.match(/family:/g) || []).length > 9 && (faces.match(/family:/g) || []).length === (faces.match(/mustache:/g) || []).length);

// ---- 글자
const listed = readFileSync(new URL('./words.txt', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
const strip = (s) => s.replace(/^[\s\d·,/+~=→()]+|[\s\d·,/+~=→()]+$/g, '');
const shown = new Set();
const body = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '');
for (const m of body.matchAll(/>([^<>]*[가-힣][^<>]*)</g)) shown.add(strip(m[1].trim()));
const hidden = /setAttribute\('aria-label'|syllable\(|vowel ===|showError|'오류 '|양은냄비|var count = /;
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
const bad = [...shown].filter((w) => /·|→|=|습니다$|해요|세요|(?<!습니)다\.$|들킴|들키|판단|기준|흐름|눈치/.test(w) && w !== '형님, 라면 나왔습니다');
rule('쓰지 않기로 한 표현 없음', bad.length === 0, bad.join(' | '));

// ---- 코드
const once = files.flatMap((f) => [...js[f].matchAll(/function (\w+)\(/g)].map((m) => m[1]).filter((n) => (allJs.match(new RegExp('\\b' + n + '\\b', 'g')) || []).length === 1).map((n) => f + ' ' + n));
rule('안 쓰는 함수 없음', once.length === 0, once.join(' '));
const long = files.map((f) => [f, text(f).split('\n').length]).filter(([, n]) => n > 400);
rule('파일 하나 400줄 이하', long.length === 0, long.map((x) => x.join(' ')).join(', '));

for (const f of failed) console.log('어김  ' + f);
console.log(`규칙 ${count}개 중 ${count - failed.length}개 지킴`);
if (failed.length) process.exit(1);
