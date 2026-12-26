"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../src/lib/erepo-results.js");

test("real-data counts add up and match what the pages say", () => {
  const rows = Object.values(R.table).flatMap((r) => Object.values(r));
  assert.equal(rows.reduce((a, b) => a + b, 0), R.included);
  assert.equal(R.included + R.excluded.retracted + R.excluded.noCodes + R.excluded.noAssertion, R.records);
  assert.equal(R.table.harmful.harmful + R.table.harmless.harmless, 10016);
  assert.equal(R.table.uncertain.harmless, 404);
  assert.deepEqual(R.split, { atMinusOne: 322, onlyBP4: 224 });
});
