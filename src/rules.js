import { range, zeros, take, sum, hit } from "./util.js";
export const edges = [
  [1, 3, 4],
  [0, 2, 4],
  [1, 5, 4],
  [0, 4, 6],
  [0, 1, 2, 3, 5, 6, 7, 8],
  [2, 4, 8],
  [3, 4, 7],
  [4, 6, 8],
  [4, 5, 7],
];
const costs = { A: 1, B: 1, C: 0, D: 2, E: 2, F: 3, G: 1, H: 2 };
export function initial(seed = 1) {
  return {
    seed,
    turn: 1,
    currency: 0,
    meter: 0,
    scars: 0,
    phase: "Growth",
    Output: 0,
    Capacity: 0,
    presence: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    threats: [[2], [], [1], [], [], [], [], [], [2]],
    shield: zeros(9),
    bonus: [],
    ready: [..."ABCD"],
    spent: [],
    pool: [..."EFGH"],
    selected: [],
  };
}
function reachable(p, r, min = 1) {
  let nodes = range(9).filter((n) => p[n] >= min);
  while (r--)
    nodes = [...new Set([...nodes, ...nodes.flatMap((n) => edges[n])])];
  return nodes.sort();
}
const tracks = (s) =>
  ["Output", "Capacity"].filter((k) => s[k] < (k === "Output" ? 5 : 4));
function place(s, label) {
  const [track, n] = label.split(" N");
  s[track]++;
  s.presence[+n]++;
}
export function choices(s) {
  const out = [];
  if (s.phase === "Growth") {
    out.push(["Recover"]);
    for (const k of tracks(s))
      for (const n of reachable(s.presence, 2))
        for (const t of s.pool.length ? s.pool.slice(0, 2) : ["+2 currency"])
          out.push(["Grow & draft", k + " N" + n, t]);
    for (const k of tracks(s))
      for (const n of reachable(s.presence, 1)) {
        const copy = { ...s, presence: [...s.presence] },
          first = k + " N" + n;
        place(copy, first);
        for (const l of tracks(copy))
          for (const m of reachable(copy.presence, 1))
            out.push(["Grow twice", first, l + " N" + m]);
      }
    return out;
  }
  if (s.phase === "Select") {
    const cap = [1, 2, 2, 3, 4][s.Capacity];
    function plans(p, cost) {
      out.push([...p, "Finish selection"]);
      if (p.length === cap) return;
      for (const t of s.ready)
        if (!p.includes(t) && cost + costs[t] <= s.currency)
          plans([...p, t], cost + costs[t]);
    }
    plans([], 0);
    return out;
  }
  if (s.phase === "Threat") return [["Resolve threats"]];
  const t = s.selected[0],
    radius = { A: 1, B: 1, C: 0, D: 1, E: 1, F: 0, G: 2, H: 1 }[t],
    targets = reachable(s.presence, radius, t === "F" ? 2 : 1);
  if (t === "D") targets.push(...reachable(s.presence, 2, 2));
  for (const n of new Set(targets)) {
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
function check(s) {
  if (s.threats.flat().every((t) => t <= Math.floor(s.meter / 6)))
    s.result = "Victory";
}
export function resolve(s, [a, b, c, ...rest]) {
  if (s.phase === "Growth") {
    if (a === "Recover") {
      s.ready.push(...s.spent);
      s.spent = [];
      s.currency += 2;
    } else {
      place(s, b);
      if (a === "Grow twice") {
        place(s, c);
        s.currency++;
      } else if (take(s.pool, c)) s.ready.push(c);
      else s.currency += 2;
    }
    s.currency += 1 + s.Output;
    s.phase = "Select";
    return;
  }
  if (s.phase === "Select") {
    s.selected = [a, b, c, ...rest].filter(
      (t) => t && t !== "Finish selection",
    );
    s.currency -= sum(s.selected.map((t) => costs[t]));
    s.phase = s.selected.length ? "Tiles" : "Threat";
    return;
  }
  if (s.phase === "Tiles") {
    const t = s.selected.shift(),
      n = +(b || "").slice(1),
      d = +(c || "").slice(1),
      targets = s.threats[n];
    take(s.ready, t);
    s.spent.push(t);
    if (a !== "Spend tile") {
      if (t === "A" || t === "G") s.shield[n] += t === "A" ? 2 : 3;
      if (t === "G") s.bonus.push(n);
      if (t === "B" || t === "D") meter(s, hit(targets, t === "B" ? 1 : 2));
      if (t === "C" || t === "E") {
        const tier = t === "C" ? 1 : 2;
        if (take(targets, tier)) s.threats[d].push(tier);
      }
      if (t === "F") {
        if (take(targets, 3)) meter(s, 2);
        else for (let i = 0; i < 2; i++) if (take(targets, 2)) meter(s, 1);
      }
      if (t === "H")
        for (const j of [n, ...edges[n]]) meter(s, hit(s.threats[j], 1));
      meter(s, { B: 1, C: 1, E: 3, F: 1, H: 1 }[t] || 0);
    }
    check(s);
    s.phase = s.selected.length ? "Tiles" : "Threat";
    return;
  }
  const sets = [
      [0, 4, 8],
      [1, 3, 5],
      [2, 6, 7],
    ],
    i = s.turn % 3;
  for (const n of sets[i]) {
    const power = sum(s.threats[n]);
    if (power - s.shield[n] >= 2) {
      s.scars++;
      s.presence[n] = Math.max(0, s.presence[n] - 1);
      if (s.scars >= 5 || !sum(s.presence)) {
        s.result = "Defeat";
        return;
      }
    } else if (power >= 2 && s.bonus.includes(n)) {
      meter(s, 2);
      check(s);
      if (s.result) return;
    }
  }
  for (const n of sets[(i + 1) % 3])
    if (s.threats[n].length)
      s.threats[n].push(s.threats[n].includes(2) ? 3 : 2);
  const spawn = sets[(i + 2) % 3].find((n) =>
    edges[n].some((i) => s.threats[i].length),
  );
  if (spawn !== undefined) s.threats[spawn].push(1);
  s.shield.fill(0);
  s.bonus = [];
  s.phase = "Growth";
  if (s.turn === 10) s.result = "Defeat";
  else s.turn++;
}
