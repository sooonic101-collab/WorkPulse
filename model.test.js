const test = require("node:test");
const assert = require("node:assert/strict");
const {
  holidays,
  required,
  calculate,
  achieved,
  removeRate,
  net,
} = require("./docs/model");
const rates = [480, 720, 960].map((qty) => ({ qty, min: 480 }));

test("usunięcie normy zachowuje powiązania zmian, historii i zdarzeń", () => {
  const plan = {
    rates: [...rates],
    shifts: {
      1: { rows: [[0, 60], [1, 0]], events: [{ row: 1 }] },
      2: { rows: [[2, 0]] },
    },
    history: [[1, 8], [2, 4]],
  };
  const before = structuredClone(plan);
  assert.equal(removeRate(plan, 1), false);
  assert.equal(removeRate(plan, 1, 1), false);
  assert.deepEqual(plan, before);
  assert.equal(removeRate(plan, 1, 2), true);
  assert.deepEqual(plan.rates, [rates[0], rates[2]]);
  assert.deepEqual(plan.shifts[1], before.shifts[1]);
  assert.deepEqual(plan.shifts[2].rows, [[1, 0]]);
  assert.deepEqual(plan.history, [[1, 8], [1, 4]]);
});

test("nieużywana norma nie wymaga zamiennika, ostatnia zostaje", () => {
  const plan = { rates: rates.slice(0, 2), shifts: {}, history: [[1, 3]] };
  assert.equal(removeRate(plan, 0), true);
  assert.deepEqual(plan.history, [[0, 3]]);
  assert.equal(removeRate(plan, 0), false);
  assert.deepEqual(plan.rates, [rates[1]]);
});
test("równe zmiany", () => assert.equal(required(95, 101, 10 * 480, 12 * 480), 106));
test("nadgodziny", () => {
  const pct = required(85, 95, 10 * 480, 36 * 60);
  const a = {
    hours: 12,
    delta: 0,
    pause: 0,
    rows: [
      [0, 180],
      [1, 180],
      [2, 0],
    ],
  };
  assert.deepEqual(
    calculate(a, rates, pct).map((b) => b.qty),
    [211, 317, 844],
  );
  assert.equal(net({ ...a, pause: 30, delta: -5 }), 685);
});
test("różne normy", () =>
  assert.equal(
    achieved(
      [
        [0, 240],
        [1, 360],
      ],
      rates,
      480,
    ),
    100,
  ));
test("brak czasu i przekroczony cel", () => {
  assert.equal(required(85, 95, 480, 0), null);
  assert.equal(required(120, 90, 4800, 480), 0);
});
test("święta", () => {
  const h = holidays(2026);
  assert.equal(h["4-6"], "Poniedziałek Wielkanocny");
  assert.equal(h["6-4"], "Boże Ciało");
  assert.equal(h["12-24"], "Wigilia");
});
