// Run: node _tests/mww-calc.test.js
// Checks the calculator math against the agreed test cases.
// Descent rule: 1.5 percent of the starting weight per week, pro-rated by day (matches the iOS app).
var assert = require('assert');
var mww = require('../assets/js/mww-calc.js');

function check(name, weight, fat, sex, want) {
  var r = mww.calculate(weight, fat, sex);
  assert.strictEqual(mww.fmt(r.lean), want.lean, name + ': lean mass');
  assert.strictEqual(mww.fmt(r.minimum), want.minimum, name + ': minimum');
  assert.strictEqual(r.atOrUnder, !!want.atOrUnder, name + ': at-or-under flag');
  assert.deepStrictEqual(r.rows.map(function (x) { return mww.fmt(x.weight); }), want.weights, name + ': weekly weights');
  assert.deepStrictEqual(r.rows.map(function (x) { return x.week; }), want.weeks, name + ': week numbers');
  assert.strictEqual(r.days, want.days, name + ': days to minimum');
  console.log('ok  ' + name);
}

check('Girl, 130 lb, 24%', 130, 24, 'girls', {
  lean: '98.8', minimum: '122.0',
  weights: ['128.1', '126.1', '124.2', '122.2', '122.0'], weeks: [1, 2, 3, 4, 5], days: 29
});
check('Boy, 150 lb, 12%', 150, 12, 'boys', {
  lean: '132.0', minimum: '141.9',
  weights: ['147.8', '145.5', '143.3', '141.9'], weeks: [1, 2, 3, 4], days: 26
});
check('Boy, 150 lb, 6%', 150, 6, 'boys', {
  lean: '141.0', minimum: '150.0', atOrUnder: true, weights: [], weeks: [], days: 0
});
// At the floor exactly counts as at-or-under.
check('Girl, 120 lb, 19%', 120, 19, 'girls', {
  lean: '97.2', minimum: '120.0', atOrUnder: true, weights: [], weeks: [], days: 0
});

// Halves round up even when the float lands just under.
assert.strictEqual(mww.fmt(130 * 0.985), '128.1');
assert.strictEqual(mww.fmt(128.04), '128.0');
console.log('ok  rounding');
