import test from "node:test";
import assert from "node:assert/strict";
import { initRun, legalActions } from "../src/engine.js";
import { observed } from "../src/facades.js";
import { view, ending } from "../src/play.js";

test("the inspector overlooks incidents by strength at the three assessment thresholds", () => {
  const actual = [2, 1, 3, 2];
  for (const [meter, visible] of [
    [5, actual],
    [6, [2, 3, 2]],
    [11, [2, 3, 2]],
    [12, [3]],
    [17, [3]],
    [18, []],
  ]) {
    assert.deepEqual(observed(actual, meter), visible);
  }
  assert.deepEqual(actual, [2, 1, 3, 2]);
});

test("inspection shows only the current report and preserves pending appointments", () => {
  const s = initRun();
  s.meter = 12;
  s.threats[0] = [2, 3];
  const draft = {
    mode: "Grow & draft",
    first: "Output N2",
    posted: true,
    tile: "E",
  };
  const render = (layer) => view(s, legalActions(s), draft, layer);
  const county = render("county");
  assert.match(county.board, /class="smoke"/);
  assert.match(county.board, /1 to be appointed/);
  const report = render("inspector");
  assert.match(report.board, /Reedbank, inspector sees 1 revolt/);
  assert.match(report.board, /class="standard"/);
  assert.doesNotMatch(report.board, /class="smoke"|data-plan=|to be appointed/);
  assert.deepEqual(render("calendar").action, county.action);
  assert.deepEqual(render("county"), county);
});

test("hidden riots still tear the facade and cost officials during collection", () => {
  const s = initRun();
  s.phase = "Threat";
  s.meter = 12;
  s.threats[1] = [2];
  s.presence[1] = 1;
  const actions = legalActions(s);
  const report = view(s, actions, {}, "inspector");
  assert.match(report.board, /North Ford, inspector sees quiet/);
  assert.doesNotMatch(report.board, /class="tear"/);
  const actual = view(s, actions, {});
  assert.match(actual.board, /class="tear"/);
  assert.match(actual.board, /North Ford[^"]*one official lost/);
  assert.equal((actual.board.match(/class="event-tag /g) || []).length, 8);
});

test("victory text distinguishes an empty register from a misleading memorial", () => {
  const s = { ...initRun(), result: "Victory", meter: 12 };
  assert.match(ending(s), /1 petition and 2 riots/);
  s.threats = s.threats.map(() => []);
  assert.match(ending(s), /quiet streets/);
});

test("eruption previews stop when the first eruption ends the term", () => {
  const s = initRun();
  s.phase = "Threat";
  s.scars = 4;
  s.threats[1] = s.threats[3] = s.threats[5] = [2];
  const { board } = view(s, legalActions(s), {});
  assert.equal((board.match(/class="tear"/g) || []).length, 1);
  assert.match(board, /North Ford[^"]*breaks through/);
  assert.doesNotMatch(board, /West Weir[^"]*breaks through/);
});
