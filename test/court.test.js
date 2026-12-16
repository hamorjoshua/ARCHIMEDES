import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initRun, simulateAction } from "../src/engine.js";
import { standard, standards, tierGoal } from "../src/atlas.js";
import { commission, memorialEntry } from "../src/court.js";
import { makeMemorial, ending } from "../src/play.js";

test("the commission presumes peace and each instruction has a separate rules explanation", () => {
  assert.match(
    commission,
    /His Majesty has restored peace throughout the realm/,
  );
  assert.match(commission, /accurate likeness of Sedgewater County/);
  const handbook = readFileSync(
    new URL("../index.html", import.meta.url),
    "utf8",
  );
  for (const [i, row] of standards.entries()) {
    assert.ok(handbook.includes(row.range + " Merit · " + row.name));
    assert.doesNotMatch(row.decree, /omit|conceal|overlook|hidden/i);
    for (const meter of [i * 6, i * 6 + 5]) {
      assert.equal(standard({ meter }), row);
      assert.ok(tierGoal({ meter }).includes(row.effect));
    }
  }
});

test("the recorded games pair each gain with a memorial and deliver each new instruction once", () => {
  const replays = JSON.parse(
    readFileSync(new URL("../docs/phase-2-replays.json", import.meta.url)),
  );
  const certificates = new Set();
  for (const replay of replays) {
    let state = initRun();
    const letters = [];
    for (const action of replay.actions) {
      const next = simulateAction(state, action);
      const before = structuredClone([state, next]);
      const entry = makeMemorial(state, action, next);
      assert.deepEqual([state, next], before);
      if (next.meter === state.meter) assert.equal(entry, null);
      else {
        assert.equal(entry.gain, next.meter - state.meter);
        assert.equal(entry.assessment, next.meter);
        const letter = memorialEntry(JSON.parse(JSON.stringify(entry)));
        assert.match(letter, /County register[\s\S]+Memorial to court/);
        assert.ok(letter.includes("+" + entry.gain + " Merit"));
        assert.doesNotMatch(letter, /undefined|null/);
        letters.push(letter);
      }
      state = next;
    }
    assert.equal(state.result, "Victory");
    certificates.add(ending(state));
    for (const row of standards.slice(1)) {
      assert.equal(
        letters.filter((letter) => letter.includes(row.decree)).length,
        state.meter >= 18 ? 1 : 0,
      );
    }
    if (state.meter === 18) {
      assert.match(
        letters.at(-1),
        /One riot moved from Reedbank to North Ford\./,
      );
      assert.match(
        letters.at(-1),
        /Public order has been restored at Reedbank\./,
      );
      assert.match(letters.at(-1), /\+3 Merit/);
      assert.ok(
        letters.some((letter) =>
          letter.includes("No change to unrest at Clay Bank."),
        ),
      );
    }
  }
  assert.equal(certificates.size, 1);
});

test("an evening order records its real effect even when Merit jumps over a threshold", () => {
  const state = { ...initRun(), phase: "Held", held: "F", meter: 5 };
  state.presence[4] = 2;
  state.threats[4] = [2, 2, 1];
  const action = ["Tile F", "N4", "Here"];
  const next = simulateAction(state, action);
  const entry = makeMemorial(state, action, next);
  assert.equal(entry.register, "2 riots removed at County Seat.");
  assert.equal(entry.assessment, 8);
  assert.match(memorialEntry(entry), /Evidence of Good Government/);
});

test("a collection award distinguishes blocked Outbreaks from cleared incidents", () => {
  const state = { ...initRun(), phase: "Threat", meter: 10 };
  state.threats[1] = [2];
  state.bonus = [1];
  state.shield[1] = 3;
  const action = ["Resolve threats"];
  const next = simulateAction(state, action);
  const entry = makeMemorial(state, action, next);
  assert.equal(entry.register, "One Outbreak prevented during collection.");
  assert.match(memorialEntry(entry), /Matters of Local Administration/);
  assert.deepEqual(next.threats[1], [2]);
});

test("older memorials preserve known transfers without inventing local outcomes", () => {
  const legacy = {
    turn: 2,
    subject: "Disperse bandits → Reedbank → North Ford",
    gain: 3,
    assessment: 6,
  };
  assert.match(
    memorialEntry(legacy),
    /One riot moved from Reedbank to North Ford/,
  );
  assert.match(memorialEntry(legacy), /Evidence of Good Government/);
  const unknown = memorialEntry({
    ...legacy,
    subject: "Arrest ringleaders → Clay Bank",
  });
  assert.match(unknown, /Arrest agitators · Clay Bank/);
  assert.doesNotMatch(unknown, /removed|No change/);
  assert.match(
    memorialEntry({ ...legacy, register: "<b>custom</b>" }),
    /&lt;b&gt;custom/,
  );
});
