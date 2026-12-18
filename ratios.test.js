const test = require("node:test");
const assert = require("node:assert/strict");
const { proportion } = require("./docs/model");
test("proporcje dla części godziny", () => {
  assert.deepEqual(proportion(480,480,30,40), {expected:40,percent:75,missing:10});
  assert.equal(proportion(100,60,35,20).percent,105);
  assert.equal(proportion(100,60,33,20).missing,1);
});
test("zero sztuk i nieprawidłowy czas", () => {
  assert.equal(proportion(100,60,0,20).percent,0);
  assert.equal(proportion(100,60,40,0),null);
  assert.equal(proportion(100,0,40,20),null);
});
