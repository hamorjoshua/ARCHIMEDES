import test from "node:test";
import assert from "node:assert/strict";
import cases from "../src/cases.json" with { type: "json" };
import examples from "../docs/phase-2-replays.json" with { type: "json" };
import { replay } from "../scripts/balance.js";
import { initRun, legalActions, simulateAction } from "../src/engine.js";
import { governments } from "../src/rules.js";
import { makeMemorial, view, describe } from "../src/play.js";
import { memorialEntry } from "../src/court.js";
import { docket, ledger } from "../src/government.js";

function ready(order, government = "censor") {
  const s = initRun(1, government);
  s.phase = "Tiles";
  s.selected = [order];
  s.ready = [order];
  return s;
}

test("both clean openings survive each government, including the evening order", () => {
  for (const government of Object.keys(governments))
    for (const line of examples.slice(0, 2)) {
      const { state, measures } = replay(line.actions, government);
      assert.deepEqual(
        [
          state.result,
          state.turn,
          state.scars,
          measures.incidentsLeft,
          measures.inspections,
        ],
        ["Victory", 2, 0, 0, 0],
      );
    }
  assert.throws(() => initRun(1, "missing"), /Unknown government/);
});

test("old positions still score as Original, and only the Censor opens files", () => {
  const s = ready("B", "original");
  delete s.government;
  const after = simulateAction(s, ["Tile B", "N4", "Here"]);
  assert.equal(after.meter, 1);
  assert.equal(after.censor, undefined);
  const { state, measures } = replay(examples[2].actions, "censor");
  assert.deepEqual(
    [
      state.result,
      state.meter,
      state.scars,
      measures.incidentsLeft,
      measures.recordedIncidents,
    ],
    ["Victory", 18, 3, 10, 0],
  );
  assert.deepEqual(
    state.censor.inspections.map((v) => [v.town, v.credit, v.censure]),
    [
      [8, 3, 0],
      [5, 4, 0],
      [1, 4, 1],
    ],
  );
});

test("no report bonuses or credit for transfers under Backed Reports", () => {
  const { state, measures } = replay(examples[2].actions, "backed");
  assert.equal(state.result, undefined);
  assert.equal(state.meter, 0);
  assert.equal(measures.recordedIncidents, 10);
  for (const order of "BCEFH") {
    const s = ready(order, "backed");
    if (order === "F") s.presence[4] = 2;
    s.threats[2] = [];
    assert.equal(simulateAction(s, ["Tile " + order, "N4", "Here"]).meter, 0);
    assert.doesNotMatch(
      view(s, legalActions(s), {}).prompt,
      /even if there is none/,
    );
  }
});

test("backed suppression pays per incident, including neighbouring petitions", () => {
  for (const [t, tiers, expected] of [
    ["B", [1], 1],
    ["D", [1, 1], 2],
    ["D", [2], 1],
    ["F", [3], 2],
    ["F", [2, 2], 2],
    ["H", [1], 2],
  ]) {
    const s = ready(t, "backed");
    s.presence[4] = 2;
    s.threats[4] = tiers;
    assert.equal(
      simulateAction(s, ["Tile " + t, "N4", "Here"]).meter,
      expected,
    );
  }
});

test("only actual blocks earn credit, once per town, with no inspection", () => {
  for (const mode of Object.keys(governments))
    for (const order of "AG")
      for (const power of [1, 2, 6]) {
        const s = ready(order, mode);
        s.threats[1] = Array(power).fill(1);
        const guarded = simulateAction(s, ["Tile " + order, "N1", "Here"]);
        assert.equal(guarded.meter, 0);
        const after = simulateAction(guarded, ["Resolve threats"]);
        assert.equal(
          after.meter,
          power === 2 && (order === "G" || mode === "backed") ? 2 : 0,
        );
        if (after.censor) assert.equal(after.censor.progress, 0);
      }
});

test("an evening transfer files at origin, breaks ties in register order and carries the excess", () => {
  const s = ready("E");
  Object.assign(s, { phase: "Held", held: "E", selected: [], meter: 5 });
  s.censor.progress = 5;
  s.censor.outstanding[8] = 3;
  s.censor.outstanding[2] = 2;
  const after = simulateAction(s, ["Tile E", "N0", "N1"]);
  assert.deepEqual(after.censor.inspections, [
    { turn: 1, town: 0, credit: 3, merit: 8, incidents: [], censure: 0 },
  ]);
  assert.deepEqual(after.censor.outstanding, [0, 0, 2, 0, 0, 0, 0, 0, 3]);
  assert.equal(after.censor.progress, 2);
  assert.equal(after.turn, 2);
  assert.equal(s.censor.inspections.length, 0);
});

test("suppression points are excluded even in mixed awards and unusable orders earn nothing", () => {
  const s = ready("F");
  const spent = simulateAction(s, ["Spend tile"]);
  assert.deepEqual(spent.censor, s.censor);
  s.presence[4] = 2;
  s.threats[4] = [3];
  s.censor.progress = 4;
  const after = simulateAction(s, ["Tile F", "N4", "Here"]);
  assert.equal(after.meter, 3);
  assert.equal(after.censor.progress, 5);
  assert.equal(after.censor.inspections.length, 0);
});

test("case files present real forks with identical Merit and different findings", () => {
  const forks = [
    [
      ["Tile C", "N1", "N0"],
      ["Tile C", "N2", "N1"],
    ],
    [
      ["Tile B", "N2", "Here"],
      ["Tile B", "N0", "Here"],
    ],
    [
      ["Tile E", "N7", "Here"],
      ["Tile E", "N0", "N1"],
    ],
  ];
  cases.forEach(({ actions }, i) => {
    const s = actions.reduce(simulateAction, initRun(1, "censor"));
    const [safe, risky] = forks[i];
    const clear = simulateAction(s, safe);
    const failed = simulateAction(s, risky);
    assert.equal(clear.meter, failed.meter);
    assert.equal(clear.scars, s.scars);
    assert.equal(failed.scars, s.scars + 1);
    assert.deepEqual(failed.presence, s.presence);
    assert.match(docket(s, failed), /Inspection on dispatch/);
    assert.match(ledger(s), /Credit/);
    assert.match(describe(s, risky, failed).summary, /\+1 Censure/);
    const entry = makeMemorial(s, risky, failed);
    const html = memorialEntry(JSON.parse(JSON.stringify(entry)));
    assert.match(
      html,
      /Notice of inspection[\s\S]*Yamen Register[\s\S]*Imperial Atlas/,
    );
    assert.match(html, /Entered as peaceful activity/);
    failed.threats[entry.inspection.town] = [];
    assert.equal(memorialEntry(entry), html);
    if (i === 2) {
      assert.match(html, /Certification is withheld/);
      assert.doesNotMatch(html, /Certification regardless/);
      assert.match(
        describe(s, risky, failed).details.join(" "),
        /bars Certification/,
      );
      assert.equal(failed.meter, 18);
      assert.equal(clear.result, "Victory");
      assert.equal(failed.result, "Defeat");
      assert.deepEqual(legalActions(failed), []);
    }
  });
});
