import test from "node:test";
import assert from "node:assert/strict";
import { initRun, legalActions } from "../src/engine.js";
import { observed, painting } from "../src/atlas.js";
import { view, ending } from "../src/play.js";

test("the Atlas omits incidents by strength at all three Merit thresholds", () => {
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

test("the Atlas shows only the current report and preserves pending appointments", () => {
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
  assert.match(county.board, /data-column="0" data-tier="2"/);
  assert.match(county.board, /1 to be appointed/);
  const report = render("atlas");
  assert.match(report.board, /Reedbank, Silk market, 1 revolt/);
  assert.match(report.board, /data-column="1" data-tier="3"/);
  assert.doesNotMatch(report.board, /data-column="0"|data-plan=|to be appointed/);
  assert.deepEqual(render("calendar").action, county.action);
  assert.deepEqual(render("county"), county);
});

test("omitted riots still cause Outbreaks and cost officials during collection", () => {
  const s = initRun();
  s.phase = "Threat";
  s.meter = 12;
  s.threats[1] = [2];
  s.presence[1] = 1;
  const actions = legalActions(s);
  const report = view(s, actions, {}, "atlas");
  assert.match(report.board, /North Ford, Grain delivery/);
  assert.doesNotMatch(report.board, /class="rupture"|data-column="1" data-tier="2"/);
  const actual = view(s, actions, {});
  assert.match(actual.board, /class="rupture"/);
  assert.match(actual.board, /North Ford[^"]*one official lost/);
  assert.equal((actual.board.match(/class="event-tag /g) || []).length, 8);
});

test("the same certificate is issued for every victory", () => {
  const s = { ...initRun(), result: "Victory", meter: 18 };
  s.threats[0].push(3);
  const certificate = ending(s);
  assert.match(
    certificate,
    /The entry for Sedgewater County has been received and certified\./,
  );
  assert.match(
    certificate,
    /The people are content\. The roads are safe\. The fields are tended\./,
  );
  assert.match(certificate, /recorded for posterity\.$/);
  assert.equal(
    ending({ ...s, meter: 4, threats: s.threats.map(() => []) }),
    certificate,
  );
});

test("Outbreak previews stop when the first Outbreak ends the term", () => {
  const s = initRun();
  s.phase = "Threat";
  s.scars = 4;
  s.threats[1] = s.threats[3] = s.threats[5] = [2];
  const { board } = view(s, legalActions(s), {});
  assert.equal((board.match(/class="rupture"/g) || []).length, 1);
  assert.match(board, /North Ford[^"]*breaks through/);
  assert.doesNotMatch(board, /West Weir[^"]*breaks through/);
});

test("the painting shows local scenes without counters or game pieces", () => {
  const s = initRun();
  s.threats[0] = [3, 1, 2, 2];
  const art = painting(s);
  assert.equal((art.match(/role="img"/g) || []).length, 9);
  assert.doesNotMatch(art, /button|badge|station|class="roads"|data-plan/);
  assert.match(art, /Reedbank, 1 petition, 2 riots, 1 revolt/);
  assert.equal((art.match(/data-column="1" data-tier="2"/g) || []).length, 2);
  assert.equal((art.match(/data-column="1" data-tier="1"/g) || []).length, 2);
  assert.equal((art.match(/data-column="1" data-tier="3"/g) || []).length, 1);
  s.meter = 6;
  assert.doesNotMatch(painting(s), /petition/);
  assert.match(painting(s), /Reedbank, Rice distribution, 2 riots, 1 revolt/);
  s.meter = 12;
  assert.doesNotMatch(painting(s), /petition|riot/);
  assert.match(painting(s), /Reedbank, Rice distribution, Silk market, 1 revolt/);
  s.meter = 18;
  const certified = painting(s);
  assert.doesNotMatch(certified, /data-column="1"|petition|riot|revolt/);
  assert.equal((certified.match(/data-column="2"/g) || []).length, 5);
  assert.notEqual(
    certified,
    painting({ ...s, meter: 4, threats: s.threats.map(() => []) }),
  );
});

test("the Atlas does not paint the forecast while an order is being aimed", () => {
  const s = { ...initRun(), phase: "Tiles", selected: ["E"], meter: 3 };
  const draft = { cell: "N0", dest: "N1" };
  const report = view(s, legalActions(s), draft, "atlas");
  assert.match(report.board, /Reedbank, 1 riot/);
  assert.match(report.board, /North Ford, quiet/);
  assert.match(report.board, /Pine Gate, 1 petition/);
  const county = view(s, legalActions(s), draft);
  assert.deepEqual(county.action, ["Tile E", "N0", "N1"]);
  assert.match(county.board, /North Ford[^"]*after this order: 1 riot/);
});
