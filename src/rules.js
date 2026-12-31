import { range, zeros, take, sum, hit } from "./util.js";
import { counties, countyOf, roll } from "./counties.js";
import { inspectors, files, firstFile, tieBreak, record } from "./records.js";
export const edges = counties.jianze.roads;
const costs = { A: 1, B: 1, C: 0, D: 2, E: 2, F: 3, G: 1, H: 2 };
// Held tiles (from Hex Grid): one selected tile may be held. It is paid for now
// and resolves after the threat phase, aimed at the post-threat board.
// Playtest switch: where can a held tile reach?
//   "after"  - range from presence as it stands after the attack (losses count)
//   "before" - range from presence when the tiles were chosen
export const HELD_RANGE_FROM = "after";
// Shields reset at the end of the turn, so holding one would only waste it.
export const holdable = (t) => t !== "A" && t !== "G";
export const governments = {
  original: "Original",
  backed: "Backed Reports",
  censor: "The Censor",
};
export const dispatchCredit = { B: 1, C: 1, E: 3, F: 1, H: 1 };
// Experimental. Keep the interval at least as large as a single filing
// so that one dispatch can call for at most one visit.
export const inspectionPolicy = { interval: 6, penalty: 1 };

export function initial(
  seed = 1,
  government = "original",
  county = "jianze",
  inspector = "accountant",
  undertaking = null,
) {
  if (!Object.hasOwn(governments, government))
    throw Error("Unknown government");
  if (!Object.hasOwn(counties, county)) throw Error("Unknown county");
  if (!Object.hasOwn(inspectors, inspector)) throw Error("Unknown inspector");
  const district = counties[county];
  if (undertaking != null && !district.undertakings.includes(undertaking))
    throw Error("Unknown undertaking");
  return {
    seed,
    county,
    undertaking,
    archiveVersion: 2,
    archive: [],
    government,
    ...(government === "censor" && {
      inspector,
      censor: { progress: 0, outstanding: zeros(9), inspections: [] },
    }),
    turn: 1,
    currency: 0,
    meter: 0,
    scars: 0,
    phase: "Growth",
    Output: 0,
    Capacity: 0,
    presence: [...district.officials],
    threats: district.unrest.map((tiers) => [...tiers]),
    shield: zeros(9),
    bonus: [],
    ready: county === "jianze" ? [..."ABCD"] : [..."ABCDF"],
    spent: [],
    pool: county === "jianze" ? [..."EFGH"] : [..."EGH"],
    selected: [],
    held: null,
    heldPresence: null,
  };
}
function reachable(edges, p, r, min = 1) {
  let nodes = range(9).filter((n) => p[n] >= min);
  while (r--)
    nodes = [...new Set([...nodes, ...nodes.flatMap((n) => edges[n])])];
  return nodes.sort();
}
// The townships an order can be aimed at, from officials posted as given.
export function reach(presence, t, edges = counties.jianze.roads) {
  const radius = { A: 1, B: 1, C: 0, D: 1, E: 1, F: 0, G: 2, H: 1 }[t],
    targets = reachable(edges, presence, radius, t === "F" ? 2 : 1);
  if (t === "D") targets.push(...reachable(edges, presence, 2, 2));
  return [...new Set(targets)].sort();
}
const tracks = (s) =>
  ["Output", "Capacity"].filter((k) => s[k] < (k === "Output" ? 5 : 4));
function place(s, label) {
  const [track, n] = label.split(" N");
  s[track]++;
  s.presence[+n]++;
}
// The legal-action enumerator calls place on a shallow copy. Only a
// committed appointment may write to the shared archive.
function appoint(s, label) {
  place(s, label);
  const [track, town] = label.split(" N");
  record(s, { type: "posting", town: +town, track });
}
export function choices(s) {
  const edges = countyOf(s).roads;
  const out = [];
  if (s.phase === "Growth") {
    out.push(["Recover"]);
    for (const k of tracks(s))
      for (const n of reachable(edges, s.presence, 2))
        for (const t of s.pool.length ? s.pool.slice(0, 2) : ["+2 currency"])
          out.push(["Grow & draft", k + " N" + n, t]);
    for (const k of tracks(s))
      for (const n of reachable(edges, s.presence, 1)) {
        const copy = { ...s, presence: [...s.presence] },
          first = k + " N" + n;
        place(copy, first);
        for (const l of tracks(copy))
          for (const m of reachable(edges, copy.presence, 1))
            out.push(["Grow twice", first, l + " N" + m]);
      }
    return out;
  }
  if (s.phase === "Select") {
    const cap = [1, 2, 2, 3, 4][s.Capacity];
    const seen = new Set();
    const add = (a) => {
      const k = a.join();
      if (!seen.has(k)) (seen.add(k), out.push(a));
    };
    function plans(p, cost) {
      add([...p, "Finish selection"]);
      for (const t of p)
        if (holdable(t))
          add([...p.filter((x) => x !== t), "Hold " + t, "Finish selection"]);
      if (p.length === cap) return;
      for (const t of s.ready)
        if (!p.includes(t) && cost + costs[t] <= s.currency)
          plans([...p, t], cost + costs[t]);
    }
    plans([], 0);
    return out;
  }
  if (s.phase === "Threat") return [["Resolve threats"]];
  const held = s.phase === "Held",
    t = held ? s.held : s.selected[0],
    from =
      held && HELD_RANGE_FROM === "before" && s.heldPresence
        ? s.heldPresence
        : s.presence,
    targets = reach(from, t, edges);
  for (const n of targets) {
    const dest =
      (t === "C" && s.threats[n].includes(1)) ||
      (t === "E" && s.threats[n].includes(2))
        ? edges[n].map((i) => "N" + i)
        : ["Here"];
    for (const d of dest) out.push(["Tile " + t, "N" + n, d]);
  }
  return out.length ? out : [["Spend tile"]];
}
function meter(s, amt) {
  const old = s.meter;
  s.meter += amt;
  for (const threshold of [6, 12])
    if (old < threshold && s.meter >= threshold) s.currency++;
}
// The court certifies precisely when no incident belongs in the Atlas.
export const atlasLevel = (meter) => Math.min(3, Math.floor(meter / 6));
export const recorded = (tier, meter) => tier > atlasLevel(meter);
function check(s) {
  if (!s.threats.flat().some((t) => recorded(t, s.meter))) s.result = "Victory";
}
export function resolve(s, [a, b, c, ...rest]) {
  if (s.phase === "Growth") {
    if (a === "Recover") {
      s.ready.push(...s.spent);
      s.spent = [];
      s.currency += 2;
    } else {
      appoint(s, b);
      if (a === "Grow twice") {
        appoint(s, c);
        s.currency++;
      } else if (take(s.pool, c)) s.ready.push(c);
      else s.currency += 2;
    }
    s.currency += 1 + s.Output;
    s.phase = "Select";
    return;
  }
  if (s.phase === "Select") {
    const picks = [a, b, c, ...rest].filter(
      (t) => t && t !== "Finish selection",
    );
    const hold = picks.find((t) => t.startsWith("Hold "));
    s.selected = picks.filter((t) => t !== hold);
    s.held = hold ? hold.slice(5) : null;
    s.heldPresence = hold ? [...s.presence] : null;
    s.currency -= sum(
      [...s.selected, s.held].filter(Boolean).map((t) => costs[t]),
    );
    s.phase = s.selected.length ? "Tiles" : "Threat";
    return;
  }
  if (s.phase === "Tiles") {
    playTile(s, s.selected.shift(), a, b, c);
    s.phase = s.selected.length ? "Tiles" : "Threat";
    return;
  }
  if (s.phase === "Held") {
    playTile(s, s.held, a, b, c);
    s.held = null;
    s.heldPresence = null;
    if (!s.result) endTurn(s);
    return;
  }
  const { wealth, roads } = countyOf(s);
  for (const n of roll(s)) {
    const power = sum(s.threats[n]);
    if (power - s.shield[n] >= 2) {
      s.scars++;
      const relief = wealth[n] < 0 && s.currency > 0 ? 1 : 0;
      s.currency -= relief;
      record(s, {
        type: "outbreak",
        town: n,
        relief,
        lost: s.presence[n] ? 1 : 0,
      });
      s.presence[n] = Math.max(0, s.presence[n] - 1);
      if (s.scars >= 5 || !sum(s.presence)) {
        s.result = "Defeat";
        return;
      }
      continue;
    }
    if (wealth[n] > 0 && s.presence[n]) {
      s.currency++;
      record(s, { type: "levy", town: n });
    }
    if (power >= 2 && (s.government === "backed" || s.bonus.includes(n))) {
      const gain = 2;
      meter(s, gain);
      record(s, {
        type: "report",
        town: n,
        order: "block",
        supported: true,
        gain,
        remaining: s.threats[n].length,
      });
      check(s);
      if (s.result) return;
    } else if (power >= 2) {
      record(s, { type: "protection", town: n });
    }
  }
  for (const n of roll(s, 1)) {
    if (!s.threats[n].length) continue;
    const tier = s.threats[n].includes(2) ? 3 : 2;
    s.threats[n].push(tier);
    record(s, { type: "escalation", town: n, tier, merit: s.meter });
  }
  const spawn = roll(s, 2).find((n) =>
    roads[n].some((i) => s.threats[i].length),
  );
  if (spawn !== undefined) {
    s.threats[spawn].push(1);
    record(s, { type: "petition", town: spawn, tier: 1, merit: s.meter });
  }
  if (s.held) s.phase = "Held";
  else endTurn(s);
}
// Shields and block bonuses last until the end of the turn, after any held tile.
function endTurn(s) {
  s.shield.fill(0);
  s.bonus = [];
  s.phase = "Growth";
  if (s.turn === 10) s.result = "Defeat";
  else s.turn++;
}
// A visit closes only the local file. The district clock carries excess
// credit forward independently. Seal the evidence before closing the file.
function fileReport(s, n, amount) {
  meter(s, amount);
  if (s.government !== "censor") return;
  const ledger = s.censor;
  ledger.outstanding[n] += amount;
  const { interval, penalty } = inspectionPolicy;
  ledger.progress += amount;
  if (ledger.progress >= interval) {
    ledger.progress -= interval;
    const rows = files(s);
    const file = firstFile(rows);
    const { town } = file;
    const incidents = [...s.threats[town]];
    const censure = incidents.length ? penalty : 0;
    ledger.inspections.push({
      turn: s.turn,
      town,
      credit: ledger.outstanding[town],
      incidents,
      merit: s.meter,
      censure,
    });
    const tie = tieBreak(rows, file);
    record(s, { type: "visit", ...file, ...(tie && { tie }), censure });
    ledger.outstanding[town] = 0;
    s.scars += censure;
    if (s.scars >= 5) s.result = "Defeat";
  }
}

function playTile(s, t, a, b, c) {
  const n = +(b || "").slice(1),
    d = +(c || "").slice(1),
    targets = s.threats[n];
  take(s.ready, t);
  s.spent.push(t);
  if (a !== "Spend tile") {
    const edges = countyOf(s).roads;
    const backed = s.government === "backed";
    const before = s.meter;
    let moved;
    let removed = 0;
    const local = [];
    const suppress = (index, damage) => {
      const town = s.threats[index];
      const suppressed = index === n ? local : [];
      const points = hit(town, damage, backed ? 1 : 0, suppressed);
      meter(s, points);
      removed += suppressed.length;
      // Neighbouring petitions and uncredited work still belong in the
      // local register. They do not constitute an assurance to the court.
      if (suppressed.length && (index !== n || (t === "D" && !points)))
        record(s, {
          type: "suppression",
          town: index,
          suppressed,
          origin: n,
          order: t,
        });
    };
    if (t === "A" || t === "G") s.shield[n] += t === "A" ? 2 : 3;
    if (t === "G") s.bonus.push(n);
    if (t === "B" || t === "D") suppress(n, t === "B" ? 1 : 2);
    if (t === "C" || t === "E") {
      const tier = t === "C" ? 1 : 2;
      if (take(targets, tier)) {
        s.threats[d].push(tier);
        moved = { to: d, tier };
      }
    }
    if (t === "F") {
      if (take(targets, 3)) {
        local.push(3);
        meter(s, 2);
      } else
        for (let i = 0; i < 2; i++)
          if (take(targets, 2)) {
            local.push(2);
            meter(s, 1);
          }
    }
    if (t === "H") for (const j of [n, ...edges[n]]) suppress(j, 1);
    const credit = backed ? 0 : dispatchCredit[t] || 0;
    const reported = credit || s.meter > before;
    if (reported || moved) {
      record(s, {
        type: reported ? "report" : "transfer",
        town: n,
        order: t,
        suppressed: local,
        gain: s.meter - before + credit,
        ...(moved && { ...moved, merit: s.meter + credit }),
        supported: s.meter > before || removed > 0,
        remaining: targets.length,
        credit,
      });
    }
    if (credit) fileReport(s, n, credit);
  }
  if (!s.result) check(s);
}
