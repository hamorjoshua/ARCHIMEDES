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

test("a held tile is paid now, resolves after the threats, then the turn ends", () => {
  const s = simulateAction(initRun(), ["Recover"]);
  s.Capacity = 1;
  s.currency = 5;
  assert.ok(legalActions(s).some((a) => a.join() === "Hold D,Finish selection"));
  assert.ok(!legalActions(s).some((a) => a[0] === "Hold A" || a[0] === "Hold G"));
  const chosen = simulateAction(s, ["Hold D", "Finish selection"]);
  assert.equal(chosen.currency, 3);
  assert.equal(chosen.held, "D");
  assert.equal(chosen.phase, "Threat");
  const after = simulateAction(chosen, ["Resolve threats"]);
  assert.equal(after.phase, "Held");
  assert.equal(after.turn, chosen.turn);
  const target = legalActions(after).find((a) => a[0] === "Tile D");
  const done = simulateAction(after, target);
  assert.equal(done.phase, "Growth");
  assert.equal(done.turn, chosen.turn + 1);
  assert.equal(done.held, null);
  assert.deepEqual(done.spent, ["D"]);
});

test("shields placed before the threats still reset after a held tile", () => {
  const s = simulateAction(initRun(), ["Recover"]);
  s.Capacity = 2;
  s.currency = 5;
  const chosen = simulateAction(s, ["A", "Hold B", "Finish selection"]);
  const shielded = simulateAction(chosen, ["Tile A", "N4", "Here"]);
  assert.equal(shielded.shield[4], 2);
  const after = simulateAction(shielded, ["Resolve threats"]);
  assert.equal(after.shield[4], 2);
  const done = simulateAction(after, legalActions(after)[0]);
  assert.deepEqual(done.shield, Array(9).fill(0));
});
