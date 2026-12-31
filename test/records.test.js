import test from "node:test";
import assert from "node:assert/strict";
import inquest from "../src/inquest.json" with { type: "json" };
import wufeng from "../src/wufeng.json" with { type: "json" };
import { initRun, legalActions, simulateAction } from "../src/engine.js";
import { files, firstFile, focusFile, inspectors } from "../src/records.js";
import { fileHistory, marginalia, contradictions } from "../src/archive.js";
import { docket, ledger } from "../src/government.js";
import { makeMemorial, restoreArchive, view } from "../src/play.js";
import { memorialEntry } from "../src/court.js";
import { countyOf } from "../src/counties.js";

function playCase(inspector, seed = 1) {
  let s = initRun(seed, "censor", inquest.county, inspector);
  const letters = [];
  for (const action of inquest.actions) {
    const after = simulateAction(s, action);
    const entry = makeMemorial(s, action, after);
    if (entry) letters.unshift(entry);
    s = after;
  }
  return { s, letters };
}

const transfer = ["Tile E", "N5", "N4"];
test("the same Shouguan dispatch sends the three officers to different files", () => {
  for (const [inspector, town, priority, censure] of [
    ["accountant", 5, 3, 1],
    ["magistrate", 0, 2, 0],
    ["investigator", 4, 1, 1],
  ]) {
    const { s } = playCase(inspector);
    const before = structuredClone(s);
    const next = simulateAction(s, transfer);
    const visit = next.censor.inspections[0];
    assert.deepEqual(
      [visit.turn, visit.town, visit.merit, visit.censure],
      [3, town, 9, censure],
    );
    assert.equal(next.censor.progress, 0);
    assert.equal(next.scars, s.scars + censure);
    assert.equal(focusFile(s, next).priority, priority);
    const name = countyOf(s).names[town];
    assert.ok(docket(s, next).includes("Visit · " + name));
    const draft = view(s, legalActions(s), { cell: "N5", dest: "N4" });
    assert.deepEqual(draft.action, transfer);
    assert.ok(draft.board.includes(name + ", first for inspection"));
    assert.match(draft.board, /class="first-seal"/);
    assert.ok(ledger(s).includes(inspectors[inspector].greeting));
    const entry = makeMemorial(s, transfer, next);
    const html = memorialEntry(JSON.parse(JSON.stringify(entry)), next);
    assert.ok(html.includes(inspectors[inspector][censure ? "fail" : "pass"]));
    assert.ok(
      html.includes(name + " · " + (censure ? "+1 Censure" : "File cleared")),
    );
    assert.match(html, /plate-shouguan/);
    assert.deepEqual(s, before);
    assert.deepEqual(
      simulateAction(playCase(inspector, 832).s, transfer).censor,
      next.censor,
    );
    const outcomes = legalActions(s).map((a) => simulateAction(s, a));
    assert.deepEqual([...new Set(outcomes.map((n) => n.meter))], [9]);
    assert.deepEqual(
      new Set(outcomes.map((n) => n.scars)),
      new Set([s.scars, s.scars + 1]),
    );
  }
});

test("a later outbreak annotates the original assurance and can draw scrutiny after cleanup", () => {
  const { s, letters } = playCase("magistrate");
  const row = files(s)[0];
  assert.deepEqual(
    [row.claims, row.current, row.outbreaks, row.repeated, row.priority],
    [2, 0, 1, 0, 2],
  );
  const assurance = letters.find(
    (e) => e.subject === "Redirect petitioners → Xibao",
  );
  const sealed = structuredClone(assurance);
  assert.match(
    marginalia(s, assurance),
    /Period 1 · Outbreak contradicts this report/,
  );
  assert.match(
    fileHistory(s, 0, letters),
    /assurance of period 1 is contradicted/,
  );
  const after = simulateAction(s, transfer);
  assert.match(marginalia(after, assurance), /Period 3 · inspection passed/);
  assert.deepEqual(assurance, sealed);
  const closed = files(after)[0];
  assert.deepEqual(
    [closed.claims, closed.outbreaks, closed.priority, closed.credit],
    [2, 0, 0, 0],
  );
  assert.equal(files(after)[5].credit, 3);
  assert.equal(files(after)[4].incoming, 1);
  after.threats[0].push(1);
  assert.equal(files(after)[0].priority, 1);
});

test("a transfer is traceable from both offices, including an uncredited transfer", () => {
  const { s, letters } = playCase("accountant");
  const next = simulateAction(s, transfer);
  const entry = makeMemorial(s, transfer, next);
  const saved = JSON.parse(
    JSON.stringify({ s: next, letters: [entry, ...letters] }),
  );
  for (const n of [5, 4]) {
    const file = fileHistory(saved.s, n, saved.letters);
    assert.match(file, /One riot sent from Dongbao to Shouguan/);
    assert.match(file, /data-memorial="0"/);
    assert.ok(file.includes('data-file="' + (n === 5 ? 4 : 5) + '"'));
  }
  assert.match(marginalia(next, entry), /Shouguan acknowledges receipt/);
  const backed = initRun(1, "backed");
  Object.assign(backed, { phase: "Tiles", selected: ["E"], ready: ["E"] });
  const moved = simulateAction(backed, ["Tile E", "N0", "N1"]);
  assert.equal(moved.meter, 0);
  assert.equal(files(moved)[0].claims, 0);
  assert.equal(files(moved)[1].incoming, 1);
  assert.match(fileHistory(moved, 1, []), /sent from Liuwan to Beisui/);
});

test("unsupported repetitions add pressure, evidence and forward transfers are distinguished", () => {
  const s = initRun(1, "censor", "jianze", "magistrate");
  Object.assign(s, { phase: "Tiles", selected: ["C", "B"], ready: ["C", "B"] });
  const once = simulateAction(s, ["Tile C", "N4", "Here"]);
  assert.equal(files(once)[4].priority, 0);
  const twice = simulateAction(once, ["Tile B", "N4", "Here"]);
  assert.equal(files(twice)[4].priority, 1);
  assert.equal(files(twice)[4].repeated, 1);
  once.threats[4] = [1];
  const suppressed = simulateAction(once, ["Tile B", "N4", "Here"]);
  assert.equal(files(suppressed)[4].repeated, 0);
  const moved = initRun(1, "censor", "jianze", "investigator");
  Object.assign(moved, { phase: "Tiles", selected: ["C"], ready: ["C"] });
  moved.threats[4] = [1];
  const first = simulateAction(moved, ["Tile C", "N4", "N1"]);
  Object.assign(first, { phase: "Tiles", selected: ["C"], ready: ["C"] });
  first.presence[1] = 1;
  const onward = simulateAction(first, ["Tile C", "N1", "N0"]);
  assert.equal(files(onward)[1].incoming, 1);
  assert.equal(files(onward)[1].current, 0);
  assert.equal(files(onward)[0].incoming, 1);
  assert.equal(firstFile(files(onward)).town, 1);
});

test("an earlier outbreak cannot contradict a later report and ties use credit then register order", () => {
  for (const inspector of Object.keys(inspectors)) {
    const s = initRun(1, "censor", "jianze", inspector);
    s.archive.push(
      { turn: 1, type: "outbreak", town: 3 },
      { turn: 2, type: "report", town: 3, supported: false },
    );
    assert.equal(files(s)[3].outbreaks, 0);
    s.censor.outstanding[7] = 2;
    assert.equal(firstFile(files(s)).town, 7);
    s.censor.outstanding[1] = 2;
    assert.equal(firstFile(files(s)).town, 1);
  }
  const { s } = playCase("magistrate");
  s.phase = "Threat";
  s.turn = 4;
  s.threats[0] = [2];
  const next = simulateAction(s, ["Resolve threats"]);
  assert.match(
    contradictions(s, next).join(" "),
    /Outbreak at Xibao.*period 2/,
  );
});

test("legacy saves recover known assurances, routes and visits without inventing outcomes", () => {
  const s = initRun(1, "censor");
  delete s.archive;
  const letters = [
    { turn: 3, subject: "Tax collection" },
    {
      turn: 2,
      subject: "Arrest ringleaders → Clay Bank",
      inspection: { town: 0, credit: 3, censure: 0 },
    },
    { turn: 1, subject: "Disperse bandits → Reedbank → North Ford" },
  ];
  restoreArchive(s, letters);
  assert.equal(files(s)[0].claims, 1);
  assert.equal(files(s)[1].incoming, 1);
  assert.equal(files(s)[7].claims, 1);
  assert.equal(files(s)[7].repeated, 0);
  assert.deepEqual(
    s.archive.map((e) => e.type),
    ["report", "report", "visit"],
  );
  assert.match(fileHistory(s, 7, letters), /Local outcome unrecorded/);
  assert.match(fileHistory(s, 1, letters), /data-memorial="2"/);
  assert.doesNotMatch(marginalia(s, letters[1]), /was quiet|remained/);
  restoreArchive(s, letters);
  assert.equal(s.archive.length, 3);
});

test("the Wufeng memorials leave no safe last report, but one earlier change saves the term", () => {
  const morning = wufeng.actions.reduce(
    simulateAction,
    initRun(1, "censor", wufeng.county, wufeng.inspector),
  );
  const sealed = wufeng.filed.reduce(simulateAction, morning);
  assert.deepEqual(
    [sealed.turn, sealed.scars, sealed.meter, files(sealed)[0].claims],
    [6, 4, 15, 3],
  );
  const choices = legalActions(sealed);
  assert.equal(choices.length, 15);
  for (const action of choices) {
    const n = simulateAction(sealed, action);
    assert.deepEqual([n.meter, n.scars, n.result], [18, 5, "Defeat"]);
  }
  const changed = structuredClone(wufeng.filed);
  changed[0][1] = "N0";
  const before = changed.reduce(simulateAction, morning);
  const after = simulateAction(before, ["Tile E", "N2", "Here"]);
  assert.deepEqual(
    [after.turn, after.meter, after.scars, after.result],
    [6, 18, 4, "Victory"],
  );
  const receipt = after.archive.at(-1);
  assert.deepEqual(
    [receipt.town, receipt.tie, receipt.repeated],
    [2, "credit", 1],
  );
  assert.equal(after.threats.flat().length, 6);
});
