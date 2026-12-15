import {
  caption,
  icon,
  pick,
  option,
  ribbon,
  row,
  tierGoal,
  sum,
} from "./pieces.js";
import { map, threats, tierChanges } from "./map.js";
import { holdable } from "./rules.js";
export const objective = "Clear threats or reach 18 meter by turn 10.";
export const guide = [
  [
    "Grow your reach",
    "Select Output for more coins per turn or Capacity for more tile plays. Tap the map to place the uncovered token. Two on one node reinforce it. Recover brings spent tiles back.",
  ],
  [
    "Choose tiles in order",
    "Collect income after growth. Pick tiles within budget, then target them one by one. Start with a 2-damage tile on a tier 2. A tile with no legal target is spent.",
  ],
  [
    "Hold a tile",
    "Mark one chosen tile as held. You pay now, but it resolves after the threats, so you can aim it at what actually rose or spawned. Shields can't be held: they would expire unused.",
  ],
  [
    "Read the board",
    "The number after ● counts presence. Other numbers show threat tiers, or P for total power. The three groups attack, escalate and spawn in rotation. Power minus shield of 2 or more adds a scar and removes one presence. Lose at five scars or no presence.",
  ],
  [
    "Raise the meter",
    "Removing tier 2 or 3 earns 1 or 2 meter. At 6 ignore tier 1, at 12 ignore tier 2 too. Each threshold gives one coin. Win at 18 or by clearing the required tiers.",
  ],
];
const tiles = {
  A: [1, "Shield 2", "Range 1"],
  B: [1, "Hit 1 · +1 meter", "Range 1"],
  C: [0, "Push tier 1 · +1 meter", "On presence"],
  D: [2, "Hit 2", "Range 1, or 2 if reinforced"],
  E: [2, "Push tier 2 · +3 meter", "Range 1"],
  F: [3, "Clear a tier 3 or two tier 2s · +1 meter", "On reinforced presence"],
  G: [1, "Shield 3 · +2 if it blocks", "Range 2"],
  H: [2, "Hit 1 here and nearby · +1 meter", "Range 1"],
};
const capacity = (s) => [1, 2, 2, 3, 4][s.Capacity];
export const stats = (s) => [
  ["Turn", s.turn, 10, "hourglass"],
  ["Coins", s.currency, 0, "coins"],
  ["Meter", s.meter, 18, "gauge"],
  ["Scars", s.scars, 5, "heart-crack", s.scars >= 4],
];
export const ending = (s) =>
  s.result === "Victory"
    ? "You met the clearance target."
    : s.scars >= 5
      ? "Five scars were taken. Shield the attacking set before resolving threats."
      : sum(s.presence) === 0
        ? "Your last presence was lost."
        : "The ten turns are over. Use meter bonuses to ease the goal.";
const sets = [
  [0, 4, 8],
  [1, 3, 5],
  [2, 6, 7],
];
function tile(t, plan, active, index = "") {
  if (t === "+2 currency") return pick("Take 2 coins", plan, active);
  const [cost, effect, range] = tiles[t];
  return pick(
    option(`${index}${t} · ${icon("coins")} ${cost}`, effect + " · " + range),
    plan,
    active,
    "tile",
  );
}
export function view(s, m, d) {
  const phase = s.phase,
    i = s.turn % 3;
  const bar = ribbon(
    ["Attack", "Rise", "Spawn"].map((a, k) => [
      a,
      sets[(i + k) % 3].join("·"),
      ["flame", "trending-up", "sprout"][k],
    ]),
  );
  let title,
    prompt,
    action,
    verb,
    controls = "",
    missing = "",
    at = [],
    targets = {};
  const modes = ["Grow & draft", "Grow twice", "Recover"];
  if (phase === "Growth") {
    title = "Growth";
    verb = "Collect income";
    const mode = d.mode || modes.find((k) => m.some((a) => a[0] === k)),
      first = d.first;
    const twice = mode === modes[1],
      second = twice && first;
    const pool = m.filter((a) => a[0] === mode && (!second || a[1] === first));
    const k = second ? 2 : 1;
    controls = row(
      ...modes.map((name, j) =>
        pick(
          option(name, ["1 token + tile", "2 tokens + coin", "Refresh +2"][j]),
          m.some((a) => a[0] === name) ? { mode: name } : null,
          name === mode,
          "mode",
        ),
      ),
    );
    if (mode === "Recover") {
      action = pool[0];
      prompt = "Return every spent tile, gain 2 coins and collect income.";
      controls += caption("Recover", s.spent.join(" · ") || "No spent tiles");
    } else {
      const tracks = ["Output", "Capacity"].filter((t) =>
        pool.some((a) => a[k].startsWith(t)),
      );
      const track = d.track || tracks[0];
      const current = second ? d.second : first;
      const chosen = second ? [first, current] : [current];
      at = chosen.filter(Boolean).map((v) => v.split(" ")[1]);
      prompt = `Pick a track, then a node within ${twice ? "1 step" : "2 steps"} of presence. ${tierGoal(s)} to win.`;
      controls +=
        caption(
          second ? "Token 2 · first on " + at[0] : "Token 1",
          current || "Tap a node",
        ) +
        row(
          ...["Output", "Capacity"].map((t) => {
            const values =
              t === "Output" ? [1, 2, 3, 4, 5, 6] : [1, 2, 2, 3, 4];
            const ix = s[t] + Number(!!second && first.startsWith(t));
            const result = values[ix + 1];
            return pick(
              option(
                t + " " + values[ix] + (result ? " → " + result : " · Max"),
                t === "Output" ? "Coins / turn" : "Plays / turn",
                t === "Output" ? "coins" : "layers",
              ),
              tracks.includes(t)
                ? { mode, track: t, first: second ? first : null, tile: d.tile }
                : null,
              t === track,
            );
          }),
        );
      for (const a of pool.filter((a) => a[k].startsWith(track))) {
        const label = a[k].split(" ")[1];
        targets[label] = second
          ? { ...d, second: a[k] }
          : { mode, first: a[k], tile: d.tile, track: twice ? null : track };
      }
      if (!twice) {
        const offers = s.pool.length ? s.pool.slice(0, 2) : ["+2 currency"];
        const selected = d.tile || offers[0];
        controls +=
          caption("Draft one") +
          row(
            ...offers.map((t) =>
              tile(t, { ...d, mode, tile: t }, t === selected),
            ),
          );
        action = pool.find((a) => a[1] === first && a[2] === selected);
      } else {
        if (second) controls += pick("Redo first token", { mode });
        action = pool.find((a) => a[1] === first && a[2] === d.second);
      }
      missing = second ? "Place the second token" : "Place a token";
    }
  } else if (phase === "Select") {
    title = "Choose tiles";
    const order = d.order || [];
    const held = order.includes(d.held) ? d.held : null;
    const cost = sum(order.map((t) => tiles[t][0]));
    const chosen = (o, h) => [
      ...(h ? [...o.filter((x) => x !== h), "Hold " + h] : o),
      "Finish selection",
    ];
    prompt = "Tap tiles in play order. " + tierGoal(s) + " to win.";
    controls =
      caption(
        `${order.length} / ${capacity(s)} plays`,
        `${s.currency - cost} coins left`,
      ) +
      `<div class="tiles">${s.ready
        .map((t) => {
          const ix = order.indexOf(t);
          const updated = ix < 0 ? [...order, t] : order.filter((x) => x !== t);
          const valid = m.some(
            (a) => a.join() === [...updated, "Finish selection"].join(),
          );
          const keep = updated.includes(held) ? held : null;
          return tile(
            t,
            valid ? { order: updated, held: keep } : null,
            ix >= 0,
            ix >= 0 ? ix + 1 + ". " : "",
          );
        })
        .join("")}</div>` +
      (order.length
        ? caption("Hold one for after the threats", held ? held + " held" : "None held") +
          row(
            pick("None", { order }, !held),
            ...order.map((t) =>
              pick(
                "Hold " + t,
                holdable(t) &&
                  m.some((a) => a.join() === chosen(order, t).join())
                  ? { order, held: t }
                  : null,
                t === held,
              ),
            ),
          )
        : "") +
      caption("Spent", s.spent.join(" · ") || "None");
    action = m.find((a) => a.join() === chosen(order, held).join());
    const now = order.filter((t) => t !== held);
    verb = order.length
      ? [now.length ? "Play " + now.join(" → ") : "", held ? "hold " + held : ""]
          .filter(Boolean)
          .join(", ")
      : "Skip tile plays";
    if (verb[0] === "h") verb = "H" + verb.slice(1);
  } else if (phase === "Tiles" || phase === "Held") {
    const late = phase === "Held",
      t = late ? s.held : s.selected[0],
      options = m.filter((a) => a[1] === d.cell);
    title = (late ? "Held tile " : "Tile ") + t;
    prompt = tiles[t][1] + ". " + tiles[t][2] + ".";
    const noTarget = m[0][0] === "Spend tile";
    if (noTarget) prompt += " No legal target. This tile must be spent.";
    else
      prompt += d.cell
        ? " Selected " + d.cell + "."
        : " Tap an available node.";
    const move = options.some((a) => a[2] !== "Here");
    for (const a of m) if (a[1]) targets[a[1]] = { cell: a[1] };
    if (move) {
      controls +=
        caption("Push from " + d.cell, "Tap a neighbor") +
        row(
          ...options.map((a) =>
            pick(a[2], { ...d, dest: a[2] }, a[2] === d.dest),
          ),
        );
      if (!d.dest)
        for (const a of options) targets[a[2]] = { ...d, dest: a[2] };
    }
    at = [d.cell, d.dest];
    action = noTarget ? m[0] : options.find((a) => a[2] === (d.dest || "Here"));
    missing = move ? "Choose a destination" : "Choose a highlighted node";
    verb = noTarget ? "Spend tile" : "Resolve tile " + t;
    if (late) prompt = "The threats have moved. " + prompt;
    controls += caption(
      "Then",
      late
        ? "Next turn"
        : [
            s.selected.slice(1).join(" → "),
            "Threat phase",
            s.held ? "held " + s.held : "",
          ]
            .filter(Boolean)
            .join(" → "),
    );
  } else {
    title = "Threat phase";
    prompt =
      "Attack first, then escalate occupied nodes and spawn. Check the forecast before advancing." +
      (s.held ? ` Then aim held tile ${s.held}.` : "");
    action = m[0];
    verb = "Resolve threats";
  }
  const grid = map((n) => {
    const name = "N" + n,
      count = s.presence[n],
      hot = sets[i].includes(n),
      t = s.threats[n];
    return {
      body: `<small>${name} <span>●${count}</span></small><b>${threats(t)}</b>`,
      label: `${name}, ${count} presence, tiers ${t.join(", ") || "none"}, shield ${s.shield[n]}${hot ? ", attacking" : ""}`,
      active: at.includes(name),
      plan: targets[name],
      style: `${hot ? "hot" : ""} ${count ? "occupied" : ""} ${Object.keys(targets).length && !targets[name] ? "muted" : ""}`,
      badge: s.shield[n]
        ? icon("shield") + s.shield[n]
        : hot
          ? icon("flame")
          : "",
    };
  });
  return {
    board:
      bar +
      grid +
      `<div class="legend">● Presence · Numbers show threat tiers · ${icon("flame")} Attack</div>`,
    title,
    prompt,
    action,
    verb,
    controls,
    missing,
  };
}
export function describe(s, a, n) {
  const details = tierChanges(s, n, "N");
  const spent = n.scars - s.scars;
  let summary;
  if (s.phase === "Growth") {
    summary = `+${n.currency - s.currency} coins · ${capacity(n)} tile play${capacity(n) === 1 ? "" : "s"} available`;
    details.push("Ready tiles · " + n.ready.join(" "));
  } else if (s.phase === "Select")
    summary =
      n.selected.length || n.held
        ? `Spend ${s.currency - n.currency} coins · ${[n.selected.join(" → "), n.held ? "hold " + n.held : ""].filter(Boolean).join(" · ")}`
        : "Go straight to threats";
  else if (s.phase === "Tiles" || s.phase === "Held")
    summary = `+${n.meter - s.meter} meter · ${n.threats.flat().length} threats left`;
  else
    summary = `${spent ? spent + (spent === 1 ? " new scar" : " new scars") : "No new scars"} · ${sum(n.presence)} presence left`;
  return { summary, details: [...details, tierGoal(n)], danger: spent > 0 };
}
