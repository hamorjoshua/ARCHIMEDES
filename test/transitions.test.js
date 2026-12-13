import test from "node:test";
import assert from "node:assert/strict";
import { initRun, simulateAction, legalActions } from "../src/engine.js";
test("seeded runs replay exactly through JSON and only legal actions advance play", () => {
  for (const seed of [1, 19, 75]) {
    let original = initRun(seed),
      random = seed;
    assert.deepEqual(original, initRun(seed));
    assert.throws(() => simulateAction(original, ["invalid"]));
    for (let turn = 0; turn < 380 && !original.result; turn++) {
      const snapshot = JSON.stringify(original),
        actions = legalActions(original);
      assert.ok(actions.length, "nonterminal position has a move");
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const a = actions[random % actions.length],
        next = simulateAction(original, a);
      assert.equal(JSON.stringify(original), snapshot);
      assert.deepEqual(next, simulateAction(JSON.parse(snapshot), a));
      original = next;
    }
    assert.ok(["Victory", "Defeat"].includes(original.result));
    assert.deepEqual(legalActions(original), []);
  }
});

test("recover adds income before ordered tile selection", () => {
  const s = initRun();
  const grown = simulateAction(s, ["Recover"]);
  assert.equal(grown.currency, 3);
  const picked = simulateAction(grown, ["D", "Finish selection"]);
  assert.equal(picked.currency, 1);
  assert.equal(picked.phase, "Tiles");
  const hit = simulateAction(picked, ["Tile D", "N0", "Here"]);
  assert.deepEqual(hit.threats[0], []);
  assert.equal(hit.meter, 1);
  assert.deepEqual(hit.spent, ["D"]);
});
