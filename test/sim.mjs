// How often each way of playing passes. A guard against a trick that always wins, not a measure of fun.
import M from '../src/model.js';

const P = M.PARAMS, DT = 1 / 60;
const BETWEEN = 1.2;           // seconds from one bite to the next pick: verdict card and tap
let seed = 1;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// play(t, bowl) returns { press, blow, eat } for this moment.
function playBite(bowl, play) {
  M.startPick(bowl);
  for (let i = 0; i < P.pickTime * 60 + 12; i++) M.updatePick(bowl, DT, true);
  M.liftBite(bowl);
  let t = 0, shake = 0;
  while (t < 25 && bowl.a >= 0.004) {
    const now = play(t, bowl);
    if (now.eat) break;
    const wanted = now.press ? Math.min(1.1, 0.95 * M.spillStart(bowl.c)) : 0;
    shake += (wanted - shake) * (1 - Math.exp(-DT / P.shakeTau));
    M.step(bowl, DT, { blowing: !!now.blow, shakeI: shake });
    t += DT;
  }
  M.eat(bowl);
  for (let s = 0; s < BETWEEN; s += DT) { M.coolBowl(bowl, DT); M.recoverBreath(bowl, DT); }
  return t;
}

function run(player, bowls = 300, from = 10000) {
  const sum = { score: 0, pass: 0, best: 0, burnt: 0, lost: 0, bites: 0, time: 0 };
  for (let i = 0; i < bowls; i++) {
    const bowl = M.createBowl(from + i);
    while (!bowl.done) sum.time += playBite(bowl, player(bowl)) + BETWEEN;
    const grade = M.gradeOf(bowl);
    sum.score += bowl.score;
    sum.pass += grade !== 'fail';
    sum.best += grade === 'best';
    sum.burnt += bowl.burns >= P.burnLimit;
    sum.lost += bowl.bites.filter((bite) => bite.verdict === 'lost').length;
    sum.bites += bowl.bites.length;
  }
  const part = (n, of = bowls) => (100 * n / of).toFixed(0).padStart(3) + '%';
  return { avg: sum.score / bowls, text: `평균 ${(sum.score / bowls).toFixed(1)}점 성공${part(sum.pass)} 대성공${part(sum.best)} 앗 뜨거 2번${part(sum.burnt)} 흘린 입${part(sum.lost, sum.bites)} 한 판 ${(sum.time / bowls).toFixed(0)}초` };
}

// Loosens first, then blows, and eats when the noodles feel like aim[order] give or take error °C.
function reader(aim, error, slow = 0) {
  return (bowl) => {
    const target = aim[bowl.orders[bowl.biteIndex]] + (random() * 2 - 1) * error;
    const looseEnough = 0.42 + random() * 0.15;
    let blow = true, decided = null;
    return (t, b) => {
      if (b.lock || b.B < 0.03) blow = false;
      else if (b.B > 0.5) blow = true;
      const press = b.c > looseEnough && t < 2.6 + slow;
      if (decided === null && t > 0.3 && M.perceived(b) <= target) decided = t;
      return decided !== null ? { eat: t >= decided + 0.35 } : { press, blow: !press && blow && t >= slow };
    };
  };
}
const show = (name, player) => { seed = 77; console.log(name, run(player).text); };
const ORDERED = { hot: 77, cool: 60 };
for (const error of [4, 7, 10]) show(`지시대로 ±${error}°C`, reader(ORDERED, error));
show('지시대로 ±7°C, 2초 늦게 시작', reader(ORDERED, 7, 2));
for (const [name, aim] of [['중간', 69], ['뜨겁게', 77], ['식혀서', 60]]) show(`지시 무시, 항상 ${name}`, reader({ hot: aim, cool: aim }, 7));

// Fixed timing without looking: search the best one, then score it on bowls the search did not use.
const rhythm = (loosen, blow, end) => () => {
  const slip = (random() - 0.5) * 0.3;
  return (t) => ({ press: t < loosen, blow: t >= loosen && t < loosen + blow + slip, eat: t >= end + slip });
};
function bestOf(options, make = rhythm) {
  let top = { avg: -1 };
  for (const o of options) { seed = 5; const r = run(make(...o), 60); if (r.avg > top.avg) top = { avg: r.avg, o }; }
  seed = 5;
  return top.o.map((n) => +n.toFixed(2)).join('/') + '초 ' + run(make(...top.o), 600, 20000).text;
}
// The same, but with one blowing time for each order. It takes a stopwatch, so it is watched, not blocked.
const twoTimes = (hot, cool) => (bowl) => {
  const end = 2.5 + (bowl.orders[bowl.biteIndex] === 'hot' ? hot : cool), late = 0.4 + random() * 0.8;
  let blow = true;
  return (t, b) => {
    if (b.lock || b.B < 0.03) blow = false;
    else if (b.B > 0.6) blow = true;
    return { press: t < 2.5 && b.c > 0.4, blow: t >= 2.5 && blow, eat: t >= end + late };
  };
};
const timings = [], waits = [], pairs = [];
for (let loosen = 0; loosen <= 2.5; loosen += 0.5) for (let blow = 0; blow <= 2.5; blow += 0.25) for (const rest of [0.2, 1.5, 3]) timings.push([loosen, blow, loosen + blow + rest]);
for (let end = 3; end < 20; end += 0.5) waits.push([0, 0, end], [2.5, 0, end]);
for (let hot = 1; hot <= 4; hot += 0.5) for (let cool = 4; cool <= 11; cool += 0.5) pairs.push([hot, cool]);
console.log('외운 박자', bestOf(timings));
console.log('주문마다 외운 시간', bestOf(pairs, twoTimes));
console.log('안 불고 기다리기', bestOf(waits));
