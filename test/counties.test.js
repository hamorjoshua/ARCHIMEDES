import test from "node:test";
import examples from "../docs/county-replays.json" with { type: "json" };
import { replay } from "../scripts/balance.js";
import assert from "node:assert/strict";
import { initRun, legalActions, simulateAction } from "../src/engine.js";
import { governments, reach, recorded } from "../src/rules.js";
import { counties, roll } from "../src/counties.js";
import { inspectors } from "../src/records.js";
import { townshipRegister, countyBoard, describe } from "../src/play.js";
import { appointment } from "../src/government.js";
import { arrange } from "../src/scenes.js";
import { comparison } from "../src/compare.js";

const districts = Object.keys(counties);
const later = districts.filter((key) => key !== "jianze");

test("each county has a connected tax roll, distinct geography and independent starting pieces", () => {
  assert.deepEqual(districts, ["jianze", "yanchi", "yunling", "shouguan"]);
  for (const key of ["roads", "calendar", "unrest", "wealth", "officials"])
    assert.equal(
      new Set(Object.values(counties).map((c) => JSON.stringify(c[key]))).size,
      districts.length,
    );
  assert.throws(() => initRun(1, "original", "missing"), /Unknown county/);
  assert.throws(
    () => initRun(1, "censor", "jianze", "unknown"),
    /Unknown inspector/,
  );
  for (const [key, c] of Object.entries(counties)) {
    const s = initRun(1, "censor", key);
    const seen = new Set([4]);
    for (const n of seen)
      for (const m of c.roads[n]) {
        assert.notEqual(n, m);
        assert.ok(c.roads[m].includes(n));
        seen.add(m);
      }
    assert.equal(seen.size, 9);
    for (const tier of [1, 2, 3]) {
      const all = { ...s, threats: c.names.map(() => [tier]) };
      const scenes = c.names.map((_, i) => arrange(all, i)[0].cast);
      for (const [n, row] of c.roads.entries())
        for (const m of row) assert.notEqual(scenes[n], scenes[m]);
    }
    assert.deepEqual(c.calendar.flat().sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(c.officials, s.presence);
    assert.deepEqual(c.unrest, s.threats);
    assert.equal(new Set(c.names).size, 9);
    assert.deepEqual([...s.ready, ...s.pool].sort(), [..."ABCDEFGH"]);
    for (let turn = 1; turn <= 10; turn++)
      for (let offset = 0; offset < 3; offset++)
        assert.deepEqual(
          roll({ ...s, turn }, offset),
          c.calendar[(turn + offset - 1) % 3],
        );
    if (key !== "jianze") {
      assert.ok(c.wealth.includes(1) && c.wealth.includes(-1));
      assert.ok(s.ready.includes("F"));
    }
    const gazetteer = townshipRegister(s);
    const atlas = countyBoard(s, "atlas");
    const register = countyBoard(s, "county");
    for (const name of c.names)
      for (const html of [gazetteer, atlas, register, comparison(s)])
        assert.ok(html.includes(name), name);
    assert.match(appointment(s), new RegExp('value="' + key + '" checked'));
    s.presence[0]++;
    s.threats[0].push(3);
    assert.notDeepEqual(s.presence, c.officials);
    assert.notDeepEqual(s.threats, c.unrest);
  }
});

// A revolt can only be removed with F, and it takes 18 Merit to omit one.
// With two starting revolts in separate towns, F must be used in period
// one and recovered in period two. Recovery cannot place more officials.
test("no later county can remove or conceal both revolts in the first two periods", () => {
  assert.equal(recorded(3, 17), true);
  const ceiling = { A: 2, B: 1, C: 1, D: 2, E: 3, F: 3, G: 2, H: 3 };
  for (const county of later) {
    const s = initRun(1, "original", county);
    const forts = s.threats.flatMap((tiers, i) =>
      tiers.includes(3) ? [i] : [],
    );
    assert.equal(forts.length, 2);
    // H can remove at most three petitions (one initial plus one spawn
    // each period, including a possible evening proclamation).
    assert.ok(s.threats.flat().filter((t) => t === 1).length <= 1);
    const openings = legalActions(s);
    for (const g of Object.keys(governments))
      assert.deepEqual(legalActions(initRun(1, g, county)), openings);
    for (const inspector of Object.keys(inspectors))
      assert.deepEqual(
        legalActions(initRun(1, "censor", county, inspector)),
        openings,
      );
    for (const a of openings) {
      const after = simulateAction(s, a);
      assert.ok(!forts.every((i) => after.presence[i] >= 2));
      for (const plan of legalActions(after)) {
        const maximum = plan
          .slice(0, -1)
          .reduce((v, t) => v + ceiling[t.at(-1)], 0);
        // Even four more orders at three Merit each cannot reach 18.
        assert.ok(maximum + 4 * Math.max(...Object.values(ceiling)) < 18);
      }
    }
  }
});

test("the pass controls staffing, range, transfers, proclamation and petition spread", () => {
  const s = initRun(1, "censor", "shouguan");
  const roads = counties.shouguan.roads;
  s.presence = [0, 0, 0, 0, 1, 0, 0, 0, 0];
  assert.deepEqual(reach(s.presence, "A", roads), [4, 5, 7]);
  assert.deepEqual(reach(s.presence, "G", roads), [2, 4, 5, 6, 7, 8]);
  assert.ok(!legalActions(s).some((a) => a[1]?.endsWith("N1")));
  s.phase = "Tiles";
  s.ready = ["C"];
  s.selected = ["C"];
  s.threats[4] = [1];
  assert.deepEqual(legalActions(s), [
    ["Tile C", "N4", "N5"],
    ["Tile C", "N4", "N7"],
  ]);
  s.ready = ["H"];
  s.selected = ["H"];
  s.threats[7] = [1];
  s.threats[5] = [1];
  const after = simulateAction(s, ["Tile H", "N4", "Here"]);
  assert.deepEqual(after.threats[2], [1]);
  for (const n of [4, 5, 7]) assert.deepEqual(after.threats[n], []);
  s.phase = "Threat";
  s.threats = s.threats.map((_, n) => (n === 4 ? [1] : []));
  const petition = simulateAction(s, ["Resolve threats"]);
  // N2 has no direct road to the seat. N5 is next in the petition group.
  assert.deepEqual(petition.threats[2], []);
  assert.deepEqual(petition.threats[5], [1]);
});

test("local taxation requires a staffed, safe town and pays emergency relief in roll order", () => {
  const s = initRun(1, "backed", "yanchi");
  s.phase = "Threat";
  s.presence[2] = 1;
  s.threats[6] = [2];
  const collect = ["Resolve threats"];
  const failed = simulateAction(s, collect);
  assert.equal(failed.currency, 0);
  assert.equal(failed.scars, 2);
  assert.equal(failed.archive.find((e) => e.town === 6).relief, 0);
  s.shield[2] = 2;
  const protectedTown = simulateAction(s, collect);
  assert.equal(protectedTown.currency, 0);
  assert.equal(protectedTown.meter, 2);
  assert.equal(protectedTown.scars, 1);
  assert.equal(protectedTown.archive.find((e) => e.town === 6).relief, 1);
  const notes = describe(s, collect, protectedTown).details.join(" ");
  assert.match(notes, /Haikou remitted 1 extra cash/);
  assert.match(notes, /Baisha.*Relief paid/);
  s.threats[6] = [];
  assert.equal(simulateAction(s, collect).currency, 1);
  s.presence[2] = 0;
  assert.equal(simulateAction(s, collect).currency, 0);
});

test("each later county has a verified winning line under all five appointments", () => {
  const seen = new Set();
  for (const row of examples) {
    const { county, government, inspector, actions } = row;
    const { state, measures } = replay(actions, government, county, inspector);
    assert.equal(state.result, "Victory");
    assert.deepEqual(
      [state.turn, state.meter, state.scars],
      [row.turn, row.merit, row.censure],
    );
    assert.deepEqual(
      [
        measures.incidentsLeft,
        measures.inspections,
        measures.inspectionCensure,
      ],
      [row.incidents, row.visits, row.inspectionCensure],
    );
    assert.equal(measures.recordedIncidents, 0);
    assert.ok(state.turn > 2);
    if (government === "backed") assert.equal(measures.incidentsLeft, 0);
    if (government === "censor") assert.ok(measures.inspections > 0);
    seen.add([county, inspector ?? government].join("/"));
  }
  for (const county of later)
    for (const role of ["original", "backed", ...Object.keys(inspectors)])
      assert.ok(seen.has([county, role].join("/")));
});
