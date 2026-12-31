// Compare the same successful filing history under each inspector.
// Usage: node scripts/inspectors.js < county-runs.jsonl
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectors } from "../src/records.js";
import { replay } from "./balance.js";

const histories = new Map();
for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
  const { county, government, inspector, win } = JSON.parse(line);
  if (!win) continue;
  const { state, measures } = replay(
    win.actions,
    government,
    county,
    inspector,
  );
  assert.equal(state.result, "Victory");
  assert.equal(state.turn, win.turn);
  assert.equal(state.scars, win.scars);
  assert.equal(state.meter, win.meter);
  for (const [k, v] of Object.entries(measures)) assert.deepEqual(v, win[k]);
  // A search can rediscover a route on several seeds and objectives.
  if (government !== "original" || win.flatCredit === 0) continue;
  histories.set(JSON.stringify([county, win.actions]), {
    county,
    actions: win.actions,
  });
}

for (const { county, actions } of histories.values()) {
  const visits = {};
  for (const inspector of Object.keys(inspectors)) {
    const { state, measures } = replay(actions, "censor", county, inspector);
    visits[inspector] = {
      result: state.result,
      turn: state.turn,
      merit: state.meter,
      incidents: measures.incidentsLeft,
      censure: state.scars,
      inspectionCensure: measures.inspectionCensure,
      towns: state.censor.inspections.map((v) => v.town),
    };
  }
  console.log(JSON.stringify({ county, actions, visits }));
}
