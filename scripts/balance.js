// Search each government using the same legal actions as the player.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import {
  choices,
  initial,
  resolve,
  HELD_RANGE_FROM,
  dispatchCredit,
  governments,
  recorded,
} from "../src/rules.js";
import { counties, roll } from "../src/counties.js";
import { inspectors, files } from "../src/records.js";
import { legalActions, simulateAction } from "../src/engine.js";

const profiles = ["open", "clearance", "paper"];
const stages = [
  "Growth",
  "Select",
  "Tiles4",
  "Tiles3",
  "Tiles2",
  "Tiles1",
  "Threat",
  "Held",
];
const stageOf = (s) =>
  s.phase === "Tiles" ? "Tiles" + s.selected.length : s.phase;

const sum = (values) => values.reduce((a, b) => a + b, 0);
const holds = (action) => action.some((part) => part.startsWith("Hold "));
const orderPhase = (s) => s.phase === "Tiles" || s.phase === "Held";

function incidentTotals(s) {
  const tiers = [0, 0, 0, 0];
  for (const township of s.threats) for (const tier of township) tiers[tier]++;
  return {
    tiers,
    count: tiers[1] + tiers[2] + tiers[3],
    strength: tiers[1] + 2 * tiers[2] + 3 * tiers[3],
  };
}

function urgency(s) {
  if (s.phase === "Held" || s.county === "jianze") return 0;
  // Penalize likely Outbreaks, including ones caused by the next escalation.
  let risk = 0;
  for (const n of roll(s)) {
    if (sum(s.threats[n]) - s.shield[n] >= 2)
      risk += 4 + (s.presence[n] ? 1 : 0);
  }
  for (const n of roll(s, 1)) if (s.threats[n].length) risk += 2;
  // A second official gives the garrison a chance to remove a revolt.
  for (const [i, tiers] of s.threats.entries()) {
    if (tiers.includes(3)) risk += 1.5 * Math.max(0, 2 - s.presence[i]);
  }
  return risk;
}
function score(s, profile, board) {
  // Give paid, pending orders some of their prospective value so planning
  // doesn't immediately favour skipping, or resolving an order before evening.
  const pending = s.held ? [...s.selected, s.held] : s.selected;
  const projected =
    s.meter +
    (s.government === "backed"
      ? 0
      : sum(pending.map((t) => dispatchCredit[t] || 0)));
  const resources =
    1.1 * Math.min(s.Output, 3) +
    1.6 * Math.min(s.Capacity, 3) +
    0.35 * Math.min(s.currency, 6) +
    0.18 * s.ready.length;
  if (profile === "paper")
    return (
      4 * projected + resources + 3 * Number(s.ready.includes("E")) - s.scars
    );
  const ignored = Math.min(2, Math.floor(projected / 6));
  const unresolved = sum(board.tiers.slice(ignored + 1));
  const suppressionOrders = pending.filter((t) =>
    ["B", "D", "F", "H"].includes(t),
  ).length;
  const boardValue = 4 * unresolved + 0.65 * board.strength;
  const positional = resources + suppressionOrders - 2 * s.scars;
  if (profile === "clearance") {
    // A recovered militia sweep can decide a nearly quiet board. Value orders
    // that can actually be fielded together at the next requisition.
    let dispatch = suppressionOrders;
    if (s.phase === "Select") {
      const readyCosts = [
        s.ready.includes("B") && 1,
        s.ready.includes("D") && 2,
        s.ready.includes("H") && 2,
        s.ready.includes("F") && 3,
      ].filter(Boolean);
      let budget = s.currency;
      const slots = [1, 2, 2, 3, 4][s.Capacity];
      for (const cost of readyCosts.slice(0, slots)) {
        if (cost > budget) break;
        budget -= cost;
        dispatch++;
      }
    }
    return positional + 2.5 * dispatch + 0.5 * projected - boardValue;
  }
  return positional + 2 * projected - 0.65 * boardValue;
}

// A deterministic path hash breaks ties without favouring the rules' listing
// of morning orders before held equivalents. This seed never enters the game.
function pathTie(parentTie, action) {
  let hash = parentTie;
  for (const part of action) {
    for (let i = 0; i < part.length; i++)
      hash = Math.imul(hash ^ part.charCodeAt(i), 16777619);
    hash = Math.imul(hash ^ 255, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  return (hash ^ (hash >>> 13)) >>> 0;
}
const bestFirst = (a, b) => b.score - a.score || b.tie - a.tie;

// Keep a few spatial alternatives to each economic and tactical plan. Without
// this quota, dozens of nearly identical postings can crowd out an entire
// opening (for example, every draft of a new measure) before it is played.
function position(s) {
  // Different prose histories can leave the same live cases. Preserve every
  // field the appointed inspector can consult on a later turn.
  const archive =
    s.inspector === "magistrate"
      ? files(s).map((r) => [!!r.claims, r.outbreaks, r.repeated])
      : s.inspector === "investigator"
        ? files(s).map((r) => r.incoming)
        : undefined;
  return JSON.stringify({ ...s, archive });
}

function family(s) {
  return [
    s.Output,
    s.Capacity,
    s.currency,
    s.meter,
    s.scars,
    [...s.ready].sort().join(""),
    s.selected.join(""),
    s.held,
    incidentTotals(s).tiers.join(","),
  ].join("/");
}

class Beam {
  constructor(width) {
    this.width = width;
    this.nodes = new Map();
    this.cutoff = null;
  }
  offer(node) {
    if (this.cutoff && bestFirst(node, this.cutoff) > 0) return;
    const key = position(node.state);
    const prior = this.nodes.get(key);
    if (!prior || bestFirst(node, prior) < 0) this.nodes.set(key, node);
    if (this.nodes.size >= 4 * this.width) {
      const keep = this.ranked();
      this.nodes = new Map(keep.map((node) => [position(node.state), node]));
      this.cutoff = keep.length === this.width ? keep.at(-1) : null;
    }
  }
  ranked() {
    const counts = new Map(),
      keep = [];
    const quota = Math.max(2, Math.ceil(this.width / 12));
    for (const node of [...this.nodes.values()].sort(bestFirst)) {
      const key = family(node.state),
        count = counts.get(key) || 0;
      if (count >= quota) continue;
      counts.set(key, count + 1);
      keep.push(node);
      if (keep.length === this.width) break;
    }
    return keep;
  }
}

function pathTo(node) {
  const actions = [];
  for (; node.parent; node = node.parent) actions.push(node.action);
  return actions.reverse();
}

export function replay(
  actions,
  government = "original",
  county = "jianze",
  inspector = "accountant",
) {
  let state = initial(1, government, county, inspector);
  const paid = {},
    dispatched = {};
  let selections = 0,
    eligible = 0,
    removed = 0,
    suppressionCredit = 0,
    blockCredit = 0;
  let flatCredit = 0,
    emptyFlatCredit = 0;
  for (const action of actions) {
    if (state.result) break;
    const next = simulateAction(state, action);
    const gain = next.meter - state.meter;
    if (state.phase === "Select") {
      selections++;
      if (legalActions(state).some(holds)) eligible++;
      if (next.held) paid[next.held] = (paid[next.held] || 0) + 1;
    }
    if (orderPhase(state)) {
      if (state.phase === "Held")
        dispatched[state.held] = (dispatched[state.held] || 0) + 1;
      const before = incidentTotals(state),
        after = incidentTotals(next);
      removed += before.count - after.count;
      const credit =
        (government === "backed" ? before.tiers[1] - after.tiers[1] : 0) +
        before.tiers[2] -
        after.tiers[2] +
        2 * (before.tiers[3] - after.tiers[3]);
      suppressionCredit += credit;
      flatCredit += gain - credit;
      if (JSON.stringify(state.threats) === JSON.stringify(next.threats))
        emptyFlatCredit += gain - credit;
    }
    if (state.phase === "Threat") blockCredit += gain;
    state = next;
  }
  assert.equal(flatCredit + suppressionCredit + blockCredit, state.meter);
  const assurances = new Set();
  let unsupportedReports = 0,
    repeatedReports = 0,
    contradictedOutbreaks = 0,
    transfers = 0;
  for (const event of state.archive) {
    if (event.to != null) transfers++;
    if (event.type === "outbreak" && assurances.has(event.town))
      contradictedOutbreaks++;
    if (event.type === "report") {
      if (!event.supported) {
        unsupportedReports++;
        if (assurances.has(event.town)) repeatedReports++;
      }
      assurances.add(event.town);
    }
  }
  return {
    state,
    measures: {
      selections,
      eligible,
      paid,
      dispatched,
      removed,
      recordedIncidents: state.threats
        .flat()
        .filter((t) => recorded(t, state.meter)).length,
      inspections: state.censor?.inspections.length ?? 0,
      inspectionCensure: sum(
        state.censor?.inspections.map((i) => i.censure) ?? [],
      ),
      incidentsLeft: incidentTotals(state).count,
      flatCredit,
      emptyFlatCredit,
      suppressionCredit,
      blockCredit,
      unsupportedReports,
      repeatedReports,
      contradictedOutbreaks,
      transfers,
    },
  };
}

export function search({
  government = "original",
  county = "jianze",
  inspector = "accountant",
  profile = "open",
  allowHold = true,
  width = 32,
  tieSeed = 1,
} = {}) {
  if (!profiles.includes(profile) || !Number.isSafeInteger(width) || width < 1)
    throw new Error("Unknown profile or invalid beam width");
  const opening = new Beam(width);
  opening.offer({
    state: initial(1, government, county, inspector),
    score: 0,
    tie: tieSeed,
    parent: null,
  });
  let growth = opening,
    examined = 0;
  // Within a period, all legal paths move forward through these buckets.
  // Compare all wins in that period before accepting one, irrespective of how
  // many actions the orders took or whether their target was chosen at night.
  while (growth.nodes.size) {
    const buckets = Object.fromEntries(
      stages.map((stage) => [stage, new Beam(width)]),
    );
    buckets.Growth = growth;
    growth = new Beam(width);
    let winner;
    for (const stage of stages) {
      for (const parent of buckets[stage].ranked()) {
        const s = parent.state;
        const before = incidentTotals(s);
        for (const action of choices(s)) {
          if (!allowHold && s.phase === "Select" && holds(action)) continue;
          // Written records are append-only. Share sealed entries across siblings.
          const state = {
            ...structuredClone({ ...s, archive: undefined }),
            archive: s.archive.slice(),
          };
          resolve(state, action);
          examined++;
          if (state.result === "Defeat") continue;
          const board = incidentTotals(state);
          if (
            profile === "paper" &&
            ((orderPhase(s) && board.count < before.count) ||
              (s.phase === "Threat" && state.meter > s.meter))
          )
            continue;
          const node = {
            state,
            parent,
            action,
            tie: pathTie(parent.tie, action),
          };
          if (state.result === "Victory") {
            if (
              (profile === "paper" && state.meter < 18) ||
              (profile === "clearance" && state.meter >= 18)
            )
              continue;
            // Lexicographic: fewer marks of disgrace, then lower unrest strength.
            if (
              !winner ||
              state.scars < winner.state.scars ||
              (state.scars === winner.state.scars &&
                (board.strength < winner.strength ||
                  (board.strength === winner.strength &&
                    node.tie > winner.tie)))
            ) {
              node.strength = board.strength;
              winner = node;
            }
          } else {
            node.score = score(state, profile, board) - urgency(state);
            const destination =
              state.phase === "Growth" ? growth : buckets[stageOf(state)];
            destination.offer(node);
          }
        }
      }
    }
    if (winner) {
      const actions = pathTo(winner),
        { state, measures } = replay(actions, government, county, inspector);
      assert.deepEqual(state, winner.state);
      return {
        examined,
        win: {
          turn: state.turn,
          scars: state.scars,
          meter: state.meter,
          strength: winner.strength,
          ...measures,
          actions,
        },
      };
    }
  }
  return { examined, win: null };
}

function numbers(raw, name, minimum) {
  const values = raw.split(",").map((value) => {
    if (!/^\d+$/.test(value)) throw new Error(`Invalid ${name}: ${value}`);
    return Number(value);
  });
  if (
    values.some(
      (value) =>
        !Number.isSafeInteger(value) || value < minimum || value > 0xffffffff,
    )
  )
    throw new Error(`Invalid ${name}`);
  return [...new Set(values)];
}

function main() {
  const { values } = parseArgs({
    options: {
      county: { type: "string" },
      inspector: { type: "string" },
      government: { type: "string" },
      replay: { type: "string" },
      widths: { type: "string", default: "32" },
      seeds: { type: "string", default: "1" },
      profile: { type: "string", default: "all" },
      holds: { type: "string", default: "both" },
    },
  });
  const examples = values.replay
    ? JSON.parse(readFileSync(values.replay, "utf8"))
    : [null];
  for (const example of examples) {
    const district = values.county ?? example?.county ?? "jianze";
    const mode = values.government ?? example?.government ?? "original";
    const officer = values.inspector ?? example?.inspector ?? "accountant";
    for (const county of district === "all"
      ? Object.keys(counties)
      : [district]) {
      // Orders encoded for one road network cannot be replayed on another.
      if (example?.county && example.county !== county) continue;
      for (const government of mode === "all"
        ? Object.keys(governments)
        : [mode]) {
        const officers =
          officer === "all"
            ? government === "censor"
              ? Object.keys(inspectors)
              : ["accountant"]
            : [officer];
        for (const inspector of officers)
          run({ ...values, county, inspector, government }, example);
      }
    }
  }
}

function run(values, example) {
  const { county, inspector, government } = values;
  if (example) {
    const { name, actions } = example;
    const { state, measures } = replay(actions, government, county, inspector);
    console.log(
      JSON.stringify({
        name,
        county,
        inspector: state.inspector,
        government,
        result: state.result ?? "In progress",
        strength: incidentTotals(state).strength,
        turn: state.turn,
        meter: state.meter,
        scars: state.scars,
        ...measures,
      }),
    );
    return;
  }
  const selected = values.profile === "all" ? profiles : [values.profile];
  if (!selected.every((value) => profiles.includes(value)))
    throw new Error("Use --profile open, clearance, paper or all");
  if (!["yes", "no", "both"].includes(values.holds))
    throw new Error("Use --holds yes, no or both");
  const widths = numbers(values.widths, "width", 1),
    seeds = numbers(values.seeds, "tie seed", 0);
  for (const width of widths)
    for (const tieSeed of seeds)
      for (const profile of selected) {
        for (const allowHold of values.holds === "both"
          ? [true, false]
          : [values.holds === "yes"]) {
          const settings = {
            county,
            inspector,
            government,
            width,
            tieSeed,
            profile,
            allowHold,
          };
          console.log(
            JSON.stringify({
              ...settings,
              gameSeed: 1,
              heldRange: HELD_RANGE_FROM,
              ...search(settings),
            }),
          );
        }
      }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
