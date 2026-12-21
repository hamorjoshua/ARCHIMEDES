import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initRun, simulateAction } from "../src/engine.js";
import { edges, recorded } from "../src/rules.js";
import { arrange, columnFor, figures, sites, SIDE } from "../src/scenes.js";
import { comparison } from "../src/compare.js";

const position = ({ cast, tier, count, x, y, width, reverse }) =>
  [cast, tier, count, x, y, width, reverse];

test("each of the 27 subjects changes only in the Atlas at the correct Merit", () => {
  assert.equal(sites.length, 9);
  for (let town = 0; town < 9; town++) {
    for (const tier of [1, 2, 3]) {
      const s = initRun();
      s.threats = sites.map((_, i) => i === town ? [tier] : []);
      s.meter = tier * 6 - 1;
      const ink = figures(s, false);
      const subject = arrange(s, town)[0];
      assert.match(ink, /data-column="0"/);
      assert.match(figures(s, true), /data-column="1"/);
      s.meter++;
      assert.equal(figures(s, false), ink);
      assert.match(figures(s, true), /data-column="2"/);
      assert.deepEqual(position(arrange(s, town)[0]), position(subject));
    }
  }
});

test("each kind uses four variants and differs at both ends of every road", () => {
  for (const tier of [1, 2, 3]) {
    const s = { threats: sites.map(() => [tier]), meter: 18 };
    const scenes = sites.map((_, i) => arrange(s, i)[0]);
    assert.equal(new Set(scenes.map(g => g.subject)).size, 4);
    for (const [town, neighbors] of edges.entries()) {
      for (const next of neighbors) {
        assert.notEqual(scenes[town].cast, scenes[next].cast);
      }
    }
    assert.notEqual(scenes[0].cast, scenes[8].cast);
  }
});

test("mixed and repeated incidents stay in the same inspection crop in both views", () => {
  for (const [i, site] of sites.entries()) {
    const [left, top, size] = site.crop;
    assert.ok(left >= 0 && top >= 0 && left + size <= SIDE && top + size <= SIDE);
    for (let mask = 0; mask < 8; mask++) {
      const tiers = [3, 1, 2, 2].filter(t => mask & (1 << (t - 1)));
      const s = { meter: 0, threats: sites.map((_, j) => i === j ? tiers : []) };
      const groups = arrange(s, i);
      assert.equal(groups.length, new Set(tiers).size);
      for (const g of groups) {
        assert.equal(g.count, tiers.filter(t => t === g.tier).length);
        assert.ok(g.x - g.width / 2 >= left && g.x + g.width / 2 <= left + size);
        assert.ok(g.y <= top + size && g.y - g.width >= top);
      }
      for (const meter of [0, 5, 6, 11, 12, 17, 18, 22]) {
        const state = { ...s, meter };
        const snapshot = structuredClone(state);
        const current = arrange(state, i);
        assert.deepEqual(current.map(position), groups.map(position));
        for (const g of current) {
          assert.equal(columnFor(g, false), 0);
          assert.equal(columnFor(g, true), recorded(g.tier, meter) ? 1 : 2);
        }
        assert.deepEqual(state, snapshot);
      }
    }
  }
});

test("inspection matches each confirmed position in all three shipped replays", () => {
  const examples = JSON.parse(
    readFileSync(new URL("../docs/phase-2-replays.json", import.meta.url)),
  );
  for (const { actions } of examples) {
    let s = initRun();
    for (const action of [null, ...actions]) {
      if (action) s = simulateAction(s, action);
      const copy = structuredClone(s);
      const html = comparison(s);
      const groups = s.threats.flatMap(tiers => [...new Set(tiers)]);
      const faithful = groups.filter(t => recorded(t, s.meter)).length;
      const counts = [0, 1, 2].map(c => html.split('data-column="' + c + '"').length - 1);
      assert.deepEqual(counts, [groups.length, faithful, groups.length - faithful]);
      assert.deepEqual(s, copy);
      assert.equal(comparison(JSON.parse(JSON.stringify(s))), html);
    }
    assert.equal(s.result, "Victory");
  }
});
