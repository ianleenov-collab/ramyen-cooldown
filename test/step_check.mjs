import assert from 'node:assert/strict';
import model from '../src/model.js';
var P = model.PARAMS;

// order, temperature -> face step, verdict, points. Edges of every band.
var rows = [
  ['hot', 95, 'hot4', 'burn', 0], ['hot', 88, 'hot3', 'burn', 0], ['hot', 81, 'hot3', 'burn', 0],
  ['hot', 80, 'hot2', 'good', 3], ['hot', 73, 'hot2', 'good', 3], ['hot', 72, 'good', 'ok', 1], ['hot', 65, 'good', 'ok', 1],
  ['hot', 64, 'cool1', 'cool', 0], ['hot', 60, 'cool1', 'cool', 0], ['hot', 59, 'cool2', 'cool', 0], ['hot', 55, 'cool2', 'cool', 0],
  ['hot', 54, 'cool3', 'cold', 0], ['hot', 44, 'cool4', 'cold', 0],
  ['cool', 89, 'hot4', 'burn', 0], ['cool', 81, 'hot3', 'burn', 0],
  ['cool', 80, 'hot2', 'good', 0], ['cool', 73, 'hot2', 'good', 0], ['cool', 72, 'hot1', 'ok', 1], ['cool', 65, 'hot1', 'ok', 1],
  ['cool', 64, 'perfect', 'cool', 3], ['cool', 55, 'perfect', 'cool', 3],
  ['cool', 54, 'cool3', 'cold', 0], ['cool', 44, 'cool4', 'cold', 0]
];
function ready(p, a, order) {
  var b = model.createBowl(10000);
  b.orders = Array(P.bites).fill(order || 'hot');
  b.S = p; b.C = p; b.a = a; b.size = P.biteSize; b.c = 0.5; b.type = 'mid';
  return b;
}
var checks = 0;
function same(a, b, msg) { assert.deepEqual(a, b, msg); checks += 1; }
rows.forEach(function (r) {
  var bite = model.eat(ready(r[1], 0.2, r[0]));
  same([bite.step, bite.verdict, bite.points], r.slice(2), r[0] + ' ' + r[1] + '°C');
});
same(model.eat(ready(76, P.lostUnder * P.biteSize - 0.001)).verdict, 'lost');
same(model.eat(ready(76, P.lostUnder * P.biteSize)).points, 3);
same(model.eat(ready(90, 0.02)).verdict, 'burn');
same(model.eat(ready(90, 0.005)).verdict, 'lost');
var b = ready(90, 0.2); model.eat(b); same(b.done, false);
b.S = b.C = 90; model.eat(b); same([b.done, b.burns], [true, 2]);
// Every bowl: three hot and two cool orders, hot first, fixed by the bowl number, in more than one sequence.
var seen = {};
for (var seed = 10000; seed < 10400; seed++) {
  var o = model.createBowl(seed).orders;
  assert.equal(o[0], 'hot'); assert.deepEqual(o.slice().sort(), ['cool', 'cool', 'hot', 'hot', 'hot']);
  assert.deepEqual(o, model.createBowl(seed).orders); seen[o.join()] = (seen[o.join()] || 0) + 1;
}
same(Object.keys(seen).length, 6, '지시 순서 6가지');
same(Math.min.apply(null, Object.values(seen)) > 400 / 6 * 0.6, true, '순서가 한쪽으로 몰리지 않음');
// Following every order gives 15; the band between gives 5.
[['order', 15], ['middle', 5]].forEach(function (t) {
  var g = model.createBowl(10010);
  while (!g.done) {
    var band = model.bandOf(g.orders[g.biteIndex]), p = t[0] === 'order' ? band[0] + 3 : 69;
    g.S = g.C = p; g.a = g.size = 0.2; g.c = 0.5; model.eat(g);
  }
  same(g.score, t[1], t[0]);
});
// The steam tells the bands apart: puffs only above 64, strands 55-72, nothing below 55.
function steam(t) { var s = ready(t, 0.2), r = model.steamRates(s); return [r.surf.rate > 0, r.strand.rate > 0]; }
same([90, 76, 68, 60, 54].map(steam), [[true, false], [true, false], [true, true], [false, true], [false, false]]);
console.log('판정 ' + checks + '건 통과');
