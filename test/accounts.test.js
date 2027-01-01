import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initRun, simulateAction, legalActions } from "../src/engine.js";
import { governments } from "../src/rules.js";
import { counties, countyOf } from "../src/counties.js";
import { disposition, termAccount, memorialIndex } from "../src/accounts.js";
import { inspectors } from "../src/records.js";
import {
  promiseOf,
  openedDocument,
  undertakingChoices,
} from "../src/undertaking.js";
import { fileHistory, receipt, receiptLetter } from "../src/archive.js";
import { inspectionNotice } from "../src/government.js";
import { ending, makeMemorial, restoreArchive } from "../src/play.js";
import { readings, replayCase } from "../src/casebook.js";
import {
  compareWufeng,
  wufeng,
  wufengOrders,
  wufengStudy,
} from "../src/wufeng.js";
import { finalScroll, termJournal } from "../src/scroll.js";
import { plateEvidence, studies, countyPlates } from "../src/plates.js";
import runs from "../docs/county-replays.json" with { type: "json" };

function reading(item) {
  const { state, memorials } = replayCase(item);
  return {
    s: state,
    memorials,
    a: termAccount(state, memorials),
    html: finalScroll(state, memorials, "", item.name ? item : null),
  };
}

test("Wufeng copies differ in just one destination and expose the decisive inspection", () => {
  const { options, dismissed, copies } = compareWufeng();
  assert.deepEqual([options, dismissed], [15, 15]);
  const original = wufengOrders("filed"),
    reopened = wufengOrders("reopened");
  assert.deepEqual(original.slice(0, -1), wufeng.filed);
  original[0][1] = "N0";
  assert.deepEqual(original, reopened);
  const html = wufengStudy();
  assert.match(html, /Assistance to Zhulin/);
  assert.match(html, /Assistance to Wufeng/);
  for (const { version, rows, state, visit } of copies) {
    const { s, a, html } = reading({ ...wufeng, version });
    assert.deepEqual(s, state);
    assert.deepEqual(
      [
        s.turn,
        s.meter,
        a.incidents.length,
        a.suppressed.length,
        a.losses.length,
      ],
      [6, 18, 6, 8, 3],
    );
    assert.equal(a.largest.name, "Chaping");
    assert.deepEqual(a.largest.omitted, [2, 3, 3]);
    assert.equal(a.inspections.length, 2);
    const changed = version === "reopened";
    assert.deepEqual(
      [s.result, s.scars, visit.town, a.passed],
      changed ? ["Victory", 4, 2, 2] : ["Defeat", 5, 0, 1],
    );
    assert.deepEqual(
      [rows[0].priority, rows[0].credit, rows[2].priority, rows[2].credit],
      changed ? [1, 3, 1, 5] : [2, 2, 1, 5],
    );
    assert.ok(html.includes(ending(s)));
    assert.match(html, /Compare the two Wufeng endings/);
    assert.deepEqual(plateEvidence(s), [
      { town: 0, date: "Period 1", merit: 4, column: 1 },
      { town: 0, date: "Period 4", merit: 10, column: 2 },
    ]);
  }
});

test("the same proclamation and promise can accompany true clearance or ten outstanding incidents", () => {
  const clean = reading(readings.first),
    paper = reading(readings.second);
  assert.equal(ending(clean.s), ending(paper.s));
  assert.equal(
    ending(clean.s),
    "The entry for Jianze Xian has been received and certified.\n\nThe people are content. The roads are safe. The fields are tended.\n\nThus is the wisdom of His Majesty’s government recorded for posterity.",
  );
  assert.deepEqual(
    [promiseOf(clean.s).kept, promiseOf(paper.s).kept],
    [true, false],
  );
  assert.match(clean.html, /Undertaking kept/);
  assert.match(paper.html, /Undertaking unfulfilled/);
  assert.deepEqual(clean.a.suppressed, [2, 1, 2, 1]);
  assert.deepEqual(clean.a.merit, {
    dispatch: 2,
    suppression: 2,
    protection: 0,
  });
  assert.deepEqual(paper.a.merit, {
    dispatch: 18,
    suppression: 0,
    protection: 0,
  });
  assert.equal(clean.a.largest, undefined);
  assert.match(clean.html, /Both paintings show a quiet county/);
  const { a, s } = paper;
  assert.deepEqual(
    [
      a.incidents.length,
      a.omitted.length,
      a.transfers.length,
      a.suppressed.length,
    ],
    [10, 10, 6, 0],
  );
  assert.deepEqual(
    [a.outbreaks.length, a.contradictions.length, a.losses.length],
    [2, 1, 1],
  );
  assert.deepEqual(
    a.repeated.map((t) => t.name),
    ["Beisui", "Luojia", "Taxia"],
  );
  assert.deepEqual(
    a.repeatedProsperity.map((t) => t.name),
    ["Luojia", "Taxia"],
  );
  assert.match(paper.html, /Luojia · 2 reports/);
  assert.match(
    paper.html,
    /The inhabitants have returned to their customary occupations/,
  );
  assert.doesNotMatch(paper.html, /Beisui · 2 reports/);
  assert.equal(a.largest.name, "Liuwan");
  assert.deepEqual(a.largest.omitted, [1, 3, 1, 1]);
  const i = a.contradictions[0];
  assert.match(
    receipt(s, s.archive[i], i),
    /assurance of period .* contradicted/,
  );
  assert.ok(a.vulnerable.length);
  for (const t of a.vulnerable) assert.ok(t.incidents.length && !t.officials);
});

test("an Outbreak links to its own earlier claim even when another town earns Merit at collection", () => {
  const s = initRun(1, "backed");
  Object.assign(s, { phase: "Tiles", ready: ["B"], selected: ["B"] });
  s.threats[1] = [1, 2];
  s.threats[3] = [2];
  s.shield[3] = 2;
  const order = ["Tile B", "N1", "Here"];
  const filed = simulateAction(s, order);
  const collection = ["Resolve threats"];
  const after = simulateAction(filed, collection);
  const letters = [
    makeMemorial(filed, collection, after),
    makeMemorial(s, order, filed),
  ];
  const account = termAccount(after, letters);
  const i = account.contradictions[0];
  assert.equal(after.archive[i].town, 1);
  assert.equal(after.archive[account.protections[0]].town, 3);
  assert.match(
    receiptLetter(after, letters, i),
    /data-memorial="1">Read earlier assurance/,
  );
  assert.match(
    receiptLetter(after, letters, account.protections[0]),
    /data-memorial="0"/,
  );
  assert.match(receiptLetter(after, letters.slice(0, 1), i), /unavailable/);
  assert.doesNotMatch(receiptLetter(after, letters, i), /data-memorial="0"/);
});

test("dismissal, the last post and period ten each retain their own disposition and evidence", () => {
  for (const [town, kept] of [
    [8, true],
    [1, false],
  ]) {
    const { s, a, html } = reading({ ...readings.garrison, undertaking: town });
    assert.equal(disposition(s), "Dismissal");
    assert.equal(promiseOf(s).kept, kept);
    assert.deepEqual(
      [s.scars, a.incidents.length, a.omitted.length],
      [5, 11, 0],
    );
    assert.match(html, /court has dismissed you/);
    assert.ok(html.includes(openedDocument(s)));
  }
  const expired = reading(readings.expiration);
  assert.deepEqual(
    [expired.s.turn, expired.s.scars, expired.s.meter, disposition(expired.s)],
    [10, 0, 9, "Term expired"],
  );
  assert.match(expired.html, /Your term has expired/);
  assert.equal(expired.a.incidents.length, 5);
  const vacant = reading({
    government: "original",
    actions: Array.from({ length: 3 }, () => [
      ["Recover"],
      ["Finish selection"],
      ["Resolve threats"],
    ]).flat(),
  });
  assert.equal(disposition(vacant.s), "Loss of office");
  assert.match(vacant.html, /Your last official is gone/);
  assert.equal(vacant.a.losses.length, 1);
  assert.equal(vacant.a.memorialCount, 0);
  assert.equal(openedDocument(vacant.s), "");
  for (const item of [vacant, expired, reading(readings.garrison)])
    audit(item.s);
});

test("the largest omission uses only discounted incidents, then strength and register order", () => {
  const s = initRun();
  s.meter = 12;
  s.threats = [[1, 1, 3, 3], [2, 2], [2, 2], [], [], [], [], [], []];
  let a = termAccount(s);
  assert.equal(a.largest.town, 1);
  assert.deepEqual(a.largest.omitted, [2, 2]);
  s.threats[0].push(1);
  a = termAccount(s);
  assert.equal(a.largest.town, 0);
  assert.deepEqual(a.largest.omitted, [1, 1, 1]);
  s.meter = 1;
  s.archive.push({
    type: "report",
    town: 2,
    turn: 1,
    order: "B",
    credit: 1,
    gain: 1,
    supported: false,
  });
  a = termAccount(s);
  assert.equal(a.largest, undefined);
  assert.equal(a.unsettledClaim.town, 2);
  assert.deepEqual(a.omitted, []);
  s.threats[2] = [];
  assert.equal(termAccount(s).unsettledClaim, undefined);
});

// A published clearance line for each county. Some governments certify
// partway through the witness. The promise must already be kept then.
test("each of eight undertakings can be kept with Certification under all five appointments, without affecting play", () => {
  const appointments = [
    ["original"],
    ["backed"],
    ...Object.keys(inspectors).map((i) => ["censor", i]),
  ];
  let proofs = 0;
  for (const [key, c] of Object.entries(counties)) {
    const routes =
      key === "jianze"
        ? [readings.first]
        : runs.filter((r) => r.county === key);
    const choices = undertakingChoices(key);
    assert.equal(choices.match(/name="undertaking"/g).length, 3);
    assert.equal(new Set(c.undertakings).size, 2);
    const quiet = c.unrest.findIndex((x) => x.length === 0);
    assert.throws(
      () => initRun(1, "original", key, "accountant", quiet),
      /undertaking/,
    );
    for (const town of c.undertakings) {
      assert.ok(c.unrest[town].length);
      assert.ok(choices.includes(c.names[town]));
      for (const [government, inspector] of appointments) {
        const witness = routes.find(
          (r) =>
            key === "jianze" ||
            (key === "shouguan"
              ? r.inspector === "investigator"
              : r.government === "backed"),
        );
        const base = initRun(1, government, key, inspector);
        const given = initRun(1, government, key, inspector, town);
        assert.equal(promiseOf(given).kept, null);
        assert.match(fileHistory(given, town, []), /class="tied"/);
        assert.doesNotMatch(fileHistory(given, quiet, []), /class="tied"/);
        const play = (start) =>
          witness.actions.reduce(
            (s, a) => (s.result ? s : simulateAction(s, a)),
            start,
          );
        const state = play(given);
        assert.deepEqual({ ...state, undertaking: null }, play(base));
        assert.equal(state.result, "Victory");
        assert.equal(
          promiseOf(JSON.parse(JSON.stringify(state))).kept,
          true,
          c.names[town],
        );
        proofs++;
      }
    }
  }
  assert.equal(proofs, 40);
});

// Audit the result without invoking the rules. Start with the county roll
// and apply each receipt exactly once to its named town.
function audit(s) {
  const c = countyOf(s);
  const staffed = [...c.officials],
    unrest = structuredClone(c.unrest);
  const remove = (town, tier) => {
    const i = unrest[town].indexOf(tier);
    assert.notEqual(i, -1, c.names[town]);
    unrest[town].splice(i, 1);
  };
  let marks = 0;
  for (const e of s.archive) {
    if (e.type === "posting") staffed[e.town]++;
    if (e.type === "outbreak") {
      assert.equal(e.lost, staffed[e.town] ? 1 : 0);
      staffed[e.town] -= e.lost;
      marks++;
    }
    if (e.type === "visit") marks += e.censure;
    if (["escalation", "petition"].includes(e.type))
      unrest[e.town].push(e.tier);
    for (const tier of e.suppressed ?? []) remove(e.town, tier);
    if (e.to != null) {
      remove(e.town, e.tier);
      unrest[e.to].push(e.tier);
    }
  }
  assert.deepEqual(unrest, s.threats);
  assert.deepEqual(staffed, s.presence);
  assert.equal(marks, s.scars);
}

test("all fifteen published outcomes reconcile to township receipts and memorials, including after reload", () => {
  const study = readFileSync(
    new URL("../docs/last-word.md", import.meta.url),
    "utf8",
  );
  assert.equal(runs.length, 15);
  for (const r of runs) {
    const { s, a, memorials, html } = reading(r);
    audit(s);
    assert.deepEqual(
      [
        s.result,
        s.meter,
        s.turn,
        s.scars,
        a.inspections.length,
        a.incidents.length,
      ],
      ["Victory", r.merit, r.turn, r.censure, r.visits, r.incidents],
    );
    assert.equal(a.passed, r.visits - r.inspectionCensure);
    const row = [
      countyOf(s).name,
      s.censor
        ? inspectors[s.inspector].title.replace(/^The /, "")
        : governments[s.government],
      s.turn,
      s.meter,
      s.scars,
      a.memorialCount,
      s.censor ? a.passed + "/" + a.inspections.length : "—",
      a.suppressed.length,
      a.transfers.length,
      a.incidents.length,
    ].join(" | ");
    assert.ok(study.includes("| " + row + " |"), row);
    assert.equal(a.omitted.length, r.incidents);
    assert.equal(a.memorialCount, memorials.length);
    for (const i of a.claims) assert.ok(memorialIndex(memorials, i) >= 0);
    const reloaded = JSON.parse(JSON.stringify(s));
    restoreArchive(reloaded, memorials);
    assert.deepEqual(termAccount(reloaded, memorials), a);
    assert.equal(html, finalScroll(reloaded, memorials, ""));
    assert.equal((html.match(/class="inscription"/g) ?? []).length, 18);
    assert.ok(html.indexOf(ending(s)) < html.indexOf("The County Account"));
    assert.match(html, /id="county-account" hidden/);
    assert.doesNotMatch(
      html + termJournal(s, memorials),
      /undefined|NaN|null|[Uu]navailable/,
    );
    assert.deepEqual(legalActions(s), []);
  }
});

test("genuine work, neighbouring work, flat bonuses and transfers are not interchangeable", () => {
  function dispatch(government, order, tiers, to = "Here") {
    const s = initRun(1, government);
    Object.assign(s, { phase: "Tiles", ready: [order], selected: [order] });
    s.presence[4] = 2;
    s.threats[4] = tiers;
    const action = ["Tile " + order, "N4", to];
    const next = simulateAction(s, action);
    const m = makeMemorial(s, action, next);
    return termAccount(next, m ? [m] : []);
  }
  const help = dispatch("original", "F", [2, 2, 1]);
  assert.deepEqual(help.suppressed, [2, 2]);
  assert.deepEqual(dispatch("original", "F", [2, 3]).suppressed, [3]);
  const uncredited = dispatch("original", "D", [1, 1]);
  assert.deepEqual(uncredited.suppressed, [1, 1]);
  assert.equal(uncredited.memorialCount, 0);
  const neighbours = dispatch("backed", "H", [1]);
  assert.deepEqual(neighbours.suppressed, [1, 1]);
  assert.equal(neighbours.claims.length, 1);
  const empty = dispatch("original", "E", []);
  assert.equal(empty.unsupported.length, 1);
  assert.deepEqual(empty.transfers, []);
  assert.deepEqual(empty.suppressed, []);
  for (const government of ["original", "backed", "censor"]) {
    const moved = dispatch(government, "C", [1], "N0");
    assert.equal(moved.transfers.length, 1);
    assert.equal(moved.memorialCount, government === "backed" ? 0 : 1);
    assert.deepEqual(moved.towns[0].incoming, moved.towns[4].outgoing);
    assert.deepEqual(moved.suppressed, []);
  }
});

test("collection counts two protected towns and one memorial, and stops at the last actual receipt", () => {
  const s = initRun(1, "backed");
  s.phase = "Threat";
  for (const n of [1, 3]) {
    s.threats[n] = [2];
    s.shield[n] = 2;
  }
  const action = ["Resolve threats"];
  const next = simulateAction(s, action);
  const m = makeMemorial(s, action, next);
  const a = termAccount(next, [m]);
  assert.deepEqual(
    [m.gain, a.protections.length, a.claims.length, a.memorialCount],
    [4, 2, 2, 1],
  );
  assert.deepEqual(a.merit, { dispatch: 0, suppression: 0, protection: 4 });
  assert.deepEqual(a.suppressed, []);
  s.shield[1] = 0;
  s.scars = 4;
  const end = simulateAction(s, action);
  assert.deepEqual(
    end.archive.map((e) => e.type),
    ["outbreak"],
  );
  assert.deepEqual(termAccount(end).losses, []);
});

test("missing evidence in old appointments stays unavailable, including after a second reload", () => {
  const { s, memorials } = reading(readings.second);
  delete s.archiveVersion;
  delete s.undertaking;
  for (const e of s.archive) {
    delete e.lost;
    delete e.suppressed;
  }
  restoreArchive(s, memorials);
  const partial = termAccount(s, memorials);
  assert.equal(partial.suppressed, null);
  assert.equal(partial.losses, null);
  assert.equal(partial.transfers.length, 6);
  assert.equal(partial.incidents.length, 10);
  assert.equal(partial.memorialCount, 10);
  delete s.archive;
  const surviving = memorials.slice(0, 2);
  restoreArchive(s, surviving);
  for (let pass = 0; pass < 2; pass++) {
    const a = termAccount(s, surviving);
    assert.equal(a.memorialCount, null);
    assert.equal(a.outbreaks, null);
    assert.equal(a.contradictions, null);
    assert.equal(a.transfers, null);
    assert.equal(a.repeatedProsperity, null);
    assert.equal(a.incidents.length, 10);
    assert.equal(promiseOf(s), undefined);
    const html = finalScroll(s, surviving, "");
    assert.match(html, /Unavailable/);
    assert.doesNotMatch(
      html,
      /Undertaking kept|unfulfilled|No township received/,
    );
    restoreArchive(s, surviving);
  }
});

test("the inspector's county study follows the sealed visit and is absent for a quiet inspection", () => {
  const { s } = reading(
    runs.find((r) => r.county === "yunling" && r.inspector === "investigator"),
  );
  const [first, second] = s.censor.inspections;
  const notice = (visit) =>
    inspectionNotice(visit, {
      county: s.county,
      inspector: s.inspector,
      file: s.archive.find((e) => e.type === "visit" && e.turn === visit.turn),
    });
  assert.equal(first.merit, 8);
  assert.match(notice(first), /Examine the gathering · 8 Merit/);
  assert.match(notice(first), /Embellished Atlas/);
  assert.doesNotMatch(notice(first), /Faithful Atlas/);
  assert.match(notice(first), /marginal-scene investigator/);
  assert.doesNotMatch(notice(second), /Examine the gathering/);
});

test("county plates follow the recorded tier and Merit at the time, never today's treatment for a vanished gathering", () => {
  for (const key of Object.keys(counties)) {
    const s = initRun(1, "original", key);
    const tier = key === "shouguan" ? 3 : 1;
    const samples = studies(key);
    assert.equal(samples.match(/class="narrative"/g).length, 3);
    s.threats = s.threats.map(() => []);
    s.archiveVersion = 0;
    assert.equal(countyPlates(s), "");
    s.threats[0] = [tier];
    for (const meter of [0, tier * 6 - 1, tier * 6, 18]) {
      s.meter = meter;
      assert.equal(plateEvidence(s)[0].column, meter >= tier * 6 ? 2 : 1);
    }
    s.threats[0] = [];
    s.archive.push({
      town: 0,
      turn: 2,
      type: tier === 1 ? "petition" : "escalation",
      tier,
      merit: 3,
    });
    const html = countyPlates(s);
    assert.match(html, /Period 2/);
    assert.match(html, /Faithful Atlas/);
    assert.doesNotMatch(html, /Embellished Atlas|At the close/);
  }
});
