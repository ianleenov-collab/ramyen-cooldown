import assert from 'node:assert/strict';
import model from '../src/model.js';
var P = model.PARAMS;

// temperature -> face step, verdict, points. Edges of every band.
var rows = [
  [95, 'hot4', 'burn', 0], [89, 'hot4', 'burn', 0], [88, 'hot3', 'burn', 0], [81, 'hot3', 'burn', 0],
  [80, 'hot2', 'good', 3], [77, 'hot2', 'good', 3], [76, 'hot2', 'good', 3], [73, 'hot2', 'good', 3],
  [72, 'good', 'ok', 2], [69, 'good', 'ok', 2], [65, 'good', 'ok', 2],
  [64, 'cool1', 'cool', 1], [60, 'cool1', 'cool', 1], [59, 'cool2', 'cool', 1], [55, 'cool2', 'cool', 1],
  [54, 'cool3', 'cold', 0], [45, 'cool3', 'cold', 0], [44, 'cool4', 'cold', 0], [25, 'cool4', 'cold', 0]
];
function ready(p, a) {
  var b = model.createBowl(10000);
  b.S = p; b.C = p; b.a = a; b.size = P.biteSize; b.c = 0.5; b.type = 'mid';
  return b;
}
rows.forEach(function (r) {
  var bite = model.eat(ready(r[0], 0.2));
  assert.deepEqual([bite.step, bite.verdict, bite.points], r.slice(1), r[0] + '°C');
});
assert.equal(model.eat(ready(76, P.lostUnder * P.biteSize - 0.001)).verdict, 'lost');
assert.equal(model.eat(ready(76, P.lostUnder * P.biteSize)).points, 3);
assert.equal(model.eat(ready(90, 0.02)).verdict, 'burn');
assert.equal(model.eat(ready(90, 0.005)).verdict, 'lost');
var b = ready(90, 0.2); model.eat(b); assert.equal(b.done, false);
b.S = b.C = 90; model.eat(b); assert.equal(b.done, true); assert.equal(b.burns, 2);
var g = ready(76, 0.2);
for (var i = 0; i < 5; i++) { assert.equal(g.done, false); g.S = g.C = 76; g.a = g.size = 0.2; model.eat(g); }
assert.equal(g.done, true); assert.equal(g.score, 15);
console.log('판정 ' + (rows.length + 7) + '건 통과');
