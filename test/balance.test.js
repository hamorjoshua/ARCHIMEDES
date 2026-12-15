import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { replay, search } from "../scripts/balance.js";

const examples = JSON.parse(
  readFileSync(new URL("../docs/phase-2-replays.json", import.meta.url)),
);

test("paired morning and evening dispatches reach the same clean period-two victory", () => {
  for (const [index, example] of examples.slice(0, 2).entries()) {
    const { state, measures } = replay(example.actions);
    assert.equal(state.result, "Victory");
    assert.deepEqual(
      [state.turn, state.scars, state.meter, measures.incidentsLeft],
      [2, 0, 4, 0],
    );
    assert.equal(measures.removed, 4);
    assert.equal(measures.flatCredit, 2);
    assert.equal(measures.suppressionCredit, 2);
    assert.deepEqual(measures.dispatched, index ? { D: 1 } : {});
  }
});

test("moving a riot earns dispatch credit but no suppression credit", () => {
  const { state, measures } = replay(examples[2].actions);
  assert.deepEqual(
    [state.result, state.turn, state.scars, state.meter],
    ["Victory", 5, 2, 18],
  );
  assert.deepEqual(
    [
      measures.removed,
      measures.flatCredit,
      measures.suppressionCredit,
      measures.blockCredit,
    ],
    [0, 18, 0, 0],
  );
  assert.equal(measures.incidentsLeft, 10);
  assert.equal(measures.emptyFlatCredit, 4);
});

test("a requisition before a morning victory counts only as a reservation", () => {
  const actions = structuredClone(examples[2].actions);
  const selection = actions.findLast((a) => a.at(-1) === "Finish selection");
  selection[selection.indexOf("C")] = "Hold C";
  const { state, measures } = replay(actions);
  assert.equal(state.result, "Victory");
  assert.deepEqual(measures.paid, { C: 1 });
  assert.deepEqual(measures.dispatched, {});
});

test("clearance search reproduces a legal morning-only win on a fixed tie seed", () => {
  const settings = {
    profile: "clearance",
    allowHold: false,
    width: 32,
    tieSeed: 2,
  };
  const result = search(settings);
  assert.equal(result.win.turn, 2);
  assert.deepEqual(result.win.paid, {});
  assert.deepEqual(search(settings), result);
});
