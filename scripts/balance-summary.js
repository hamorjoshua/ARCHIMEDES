// Usage: node scripts/balance-summary.js < runs.jsonl
import { readFileSync } from "node:fs";

const runs = readFileSync(0, "utf8")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
if (!runs.length)
  throw new Error("Supply the JSON lines from scripts/balance.js on stdin");
const profiles = ["open", "clearance", "paper"];
const rows = new Set();
const paired = new Map();
const rank = (a, b) =>
  a.win.turn - b.win.turn ||
  a.win.scars - b.win.scars ||
  a.win.strength - b.win.strength ||
  profiles.indexOf(a.profile) - profiles.indexOf(b.profile);

for (const run of runs) {
  const group = [run.width, run.tieSeed, run.allowHold].join("/");
  const key = group + "/" + run.profile;
  if (rows.has(key)) throw new Error("Duplicate run " + key);
  rows.add(key);
  if (!paired.has(group)) paired.set(group, []);
  paired.get(group).push(run);
}

function describe(runs) {
  const wins = runs.map((r) => r.win).filter(Boolean);
  const turns = {},
    paid = {},
    dispatched = {};
  let selections = 0,
    eligible = 0,
    anyHold = 0;
  for (const win of wins) {
    turns[win.turn] = (turns[win.turn] || 0) + 1;
    selections += win.selections;
    eligible += win.eligible;
    if (Object.keys(win.paid).length) anyHold++;
    for (const tile of Object.keys(win.paid))
      paid[tile] = (paid[tile] || 0) + win.paid[tile];
    for (const tile of Object.keys(win.dispatched))
      dispatched[tile] = (dispatched[tile] || 0) + win.dispatched[tile];
  }
  return {
    runs: runs.length,
    wins: wins.length,
    turns,
    thresholdWins: wins.filter((w) => w.meter >= 18).length,
    selections,
    eligible,
    anyHold,
    paid,
    dispatched,
  };
}

for (const allowHold of [true, false]) {
  const subset = runs.filter((r) => r.allowHold === allowHold);
  for (const profile of profiles) {
    const selected = subset.filter((r) => r.profile === profile);
    if (selected.length)
      console.log(
        JSON.stringify({ profile, allowHold, ...describe(selected) }),
      );
  }
  // Only grids with all three objectives can enter the best-of-three cohort.
  const best = [...paired.values()]
    .filter(
      (group) =>
        group[0].allowHold === allowHold && group.length === profiles.length,
    )
    .map((group) => group.filter((r) => r.win).sort(rank)[0] || group[0]);
  if (best.length)
    console.log(
      JSON.stringify({
        profile: "best of three",
        allowHold,
        ...describe(best),
      }),
    );
}
