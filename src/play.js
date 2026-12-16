import {
  caption,
  esc,
  icon,
  pick,
  option,
  row,
  tierGoal,
  sum,
} from "./pieces.js";
import { map, town, townships, unrest, tierChanges } from "./map.js";
import { edges, holdable, reach } from "./rules.js";
import { facade, landscape, legend } from "./facades.js";
import { simulateAction } from "./engine.js";

export const guide = [
  [
    "Take office",
    "As magistrate of Sedgewater County, you have ten periods to impress the imperial inspector. Each township is a painted front. Check Inspector’s view to see the unrest he can still spot behind the boards.",
  ],
  [
    "Appoint officials",
    "Touch a township on the map, then choose a revenue or orders post for it. Two officials in one township make it well staffed. Settle the accounts to recover all spent orders.",
  ],
  [
    "Issue morning orders",
    "Tax arrives after appointments. Select orders in the sequence you intend to issue them, within your cash and daily allowance. Each order is aimed separately. A militia sweep can put down a riot.",
  ],
  [
    "Reserve an evening dispatch",
    "Pay for one order in the morning and choose its township after collection. Constables and fortifications must be posted before collection.",
  ],
  [
    "Read the tax calendar",
    "Open Tax calendar to see which townships collect, escalate or receive petitions. Smoke signals a riot. A banner signals revolt. A torn facade means an eruption is imminent. Petitions have strength 1, riots 2 and revolts 3. An unprotected strength of 2 or more earns a mark against you and costs one local official, if present.",
  ],
  [
    "Report to court",
    "Putting down a riot earns one assessment mark, a revolt two. Some orders earn marks merely by being issued. At 6 the inspector overlooks petitions, at 12 he overlooks riots as well, and at 18 he declares harmony. Hidden unrest still counts at collection. Five marks against you or the loss of your last official ends your appointment.",
  ],
];
const tiles = {
  A: [1, "Post constables", "Protection 2", "Within 1 road"],
  B: [1, "Arrest ringleaders", "Suppress 1 · +1 assessment", "Within 1 road"],
  C: [
    0,
    "Escort petitioners",
    "Move 1 petition · +1 assessment",
    "At an official's post",
  ],
  D: [
    2,
    "Militia sweep",
    "Suppress 2",
    "Within 1 road, or 2 from a well-staffed post",
  ],
  E: [2, "Disperse bandits", "Move 1 riot · +3 assessment", "Within 1 road"],
  F: [
    3,
    "Call in the garrison",
    "Clear 1 revolt or up to 2 riots · +1 assessment",
    "At a well-staffed post",
  ],
  G: [
    1,
    "Fortify the town",
    "Protection 3 · +2 assessment for blocking an eruption",
    "Within 2 roads",
  ],
  H: [
    2,
    "Issue a proclamation",
    "Suppress 1 here and in each neighbour · +1 assessment",
    "Within 1 road",
  ],
};
const orderName = (t) => tiles[t][1];
// What each order does, in plain words, for players who have not learned the
// keywords. Petitions have strength 1, riots 2 and revolts 3.
const plain = {
  A: "Adds 2 protection here until the period ends. At collection, unrest breaks through only if its strength is at least 2 more than the protection.",
  B: "Removes one petition here. +1 assessment, even if there is none.",
  C: "Moves one petition from here to a neighbouring township. +1 assessment, even if there is none.",
  D: "Removes a riot here, or up to two petitions. +1 assessment per riot removed.",
  E: "Moves one riot from here to a neighbouring township. +3 assessment, even if there is none.",
  F: "Removes a revolt here, or up to two riots. +1 assessment, plus 2 for the revolt or 1 per riot.",
  G: "Adds 3 protection here until the period ends. +2 assessment if it holds off an eruption at collection.",
  H: "Removes one petition here and in each neighbouring township. +1 assessment.",
};
const orderList = (ids) => ids.map(orderName).join(" · ");
const capacity = (s) => [1, 2, 2, 3, 4][s.Capacity];
const tracks = { Output: "Revenue", Capacity: "Orders" };
const modes = ["Grow & draft", "Grow twice", "Recover"];
const modeNames = ["Appoint & adopt", "Appoint twice", "Settle accounts"];
const calendar = [
  ["Collection", "coins"],
  ["Escalation", "trending-up"],
  ["New petitions", "sprout"],
];
const sets = [
  [0, 4, 8],
  [1, 3, 5],
  [2, 6, 7],
];
function calendarEvent(n, turn) {
  const group = sets.findIndex((set) => set.includes(n));
  return calendar[(group - (turn % 3) + 3) % 3];
}
export const stats = (s) => [
  ["Period", s.turn, 10, "calendar"],
  ["Cash", s.currency, 0, "coins"],
  ["Assessment", s.meter, 18, "scroll-text", false, tierGoal(s)],
  ["Disgrace", s.scars, 5, "flame", s.scars >= 4],
];
export const ending = (s) =>
  s.result === "Victory"
    ? s.threats.flat().length
      ? "The inspector declares Sedgewater County to be in harmony. Behind the painted fronts, he missed " +
        unrest(s.threats.flat(), true) +
        "."
      : "The inspector declares Sedgewater County to be in harmony. For once, the quiet streets behind the painted fronts bear out your account."
    : s.scars >= 5
      ? "Five eruptions have torn through the painted fronts. The court dismisses you in disgrace."
      : sum(s.presence) === 0
        ? "Your last official is gone. The county can no longer be governed."
        : "Your term has expired. The court has issued no declaration of harmony.";

function tile(t, plan, active, index = "") {
  if (t === "+2 currency") return pick("Take 2 strings of cash", plan, active);
  const [cost, name, effect, range] = tiles[t];
  return pick(
    `<span class="edict"><span class="order-stamp">${t}</span>
        <span class="price">${icon("coins")} ${cost}</span>
      </span><span class="order-name">${index}${name}</span>
      <small>${effect}</small><small class="range">${range}</small>`,
    plan,
    active,
    "tile",
    `${index}${name}, cost ${cost}. ${effect}. ${range}.`,
  );
}

// Keep the roster available without pushing the forecast off the page.
function lineup(s, offers, selected) {
  const col = offers.indexOf(selected) + 1,
    chip = (t, style = "", note = "", place = "") =>
      `<li class="${style}"${place}>${orderName(t)}${note ? `<small>${note}</small>` : ""}</li>`,
    // Every other order opens a small card, anchored to it, saying what it does.
    peek = (t, style = "", note = "") => {
      const [cost, name, effect, range] = tiles[t];
      return `<li class="${style}"><button class="peek" aria-expanded="false" aria-controls="peek-${t}">${name}${note ? `<small>${note}</small>` : ""}</button><span class="peek-pop" id="peek-${t}" role="note" hidden><strong>${name}<span class="price">${icon("coins")} ${cost}</span></strong>${plain[t]}<small>${range}</small></span></li>`;
    };
  return `<details class="roster"><summary>Orders after adoption</summary><ul class="lineup" aria-label="Orders after this appointment">
    ${selected ? chip(selected, "new", "Adopted", ` style="grid-column:${col}"`) : ""}
    ${s.ready.map((t) => peek(t)).join("")}
    ${s.spent.map((t) => peek(t, "spent", "Spent")).join("")}
  </ul></details>`;
}

export function actionLabel(s, action) {
  if (s.phase === "Growth") {
    const [mode, ...args] = action;
    return [
      modeNames[modes.indexOf(mode)],
      ...args.map((value) => {
        if (value.includes(" N")) {
          const [track, node] = value.split(" ");
          return tracks[track] + " at " + town(node);
        }
        return value === "+2 currency" ? "2 strings of cash" : orderName(value);
      }),
    ].join(" · ");
  }
  if (s.phase === "Select") {
    const orders = action
      .slice(0, -1)
      .map((t) =>
        t.startsWith("Hold ")
          ? orderName(t.slice(5)) + " (evening)"
          : orderName(t),
      );
    return orders.join(" → ") || "Issue no orders";
  }
  if (s.phase === "Threat") return "Tax collection";
  const order = orderName(s.phase === "Held" ? s.held : s.selected[0]);
  return [
    order,
    ...action
      .slice(1)
      .filter((node) => node !== "Here")
      .map(town),
  ].join(" → ");
}

export function view(
  s,
  m,
  d,
  layer = s.phase === "Threat" ? "calendar" : "county",
) {
  const phase = s.phase;
  let title,
    prompt,
    action,
    verb,
    controls = "",
    missing = "",
    at = [],
    appointed = [],
    targets = {};
  if (phase === "Growth") {
    title = "Appointments";
    verb = "Enter appointments & collect tax";
    const mode = d.mode || modes.find((k) => m.some((a) => a[0] === k));
    const twice = mode === modes[1];
    const pool = m.filter((a) => a[0] === mode);
    controls = row(
      ...modes.map((name, j) =>
        pick(
          `<span class="illustration art-${j + 1}"></span>` +
            option(
              modeNames[j],
              [
                s.pool.length
                  ? "Post 1 official and adopt 1 order"
                  : "Post 1 official and gain 2 cash",
                "Post 2 officials and gain 1 cash",
                "Recall spent orders and gain 2 cash",
              ][j],
            ) +
            `<span class="radio">${name === mode ? icon("check") : ""}</span>`,
          m.some((a) => a[0] === name) ? { mode: name } : null,
          name === mode,
          "mode",
        ),
      ),
    );
    if (mode === "Recover") {
      action = pool[0];
      prompt =
        "Recall all spent orders, receive two strings of cash, then collect the tax.";
      verb = "Settle accounts & collect tax";
      controls += caption(
        "Orders to recall",
        orderList(s.spent) || "None spent",
      );
    } else {
      // Townships are chosen first. Each appointment's post, and the measure,
      // stay greyed out until its township has been chosen.
      const valid = (a) =>
        pool.some((x) => x[1] === a[1] && (!a[2] || x[2] === a[2]));
      const first = valid([0, d.first]) ? d.first : null;
      const second =
        twice && first && valid([0, first, d.second]) ? d.second : null;
      const nodeOf = (label) => label.split(" ")[1];
      const trackOf = (label) => label.split(" ")[0];
      const firstTracks = ["Output", "Capacity"].filter((t) =>
        pool.some((a) => trackOf(a[1]) === t),
      );
      const secondTracks = first
        ? ["Output", "Capacity"].filter((t) =>
            pool.some((a) => a[1] === first && trackOf(a[2]) === t),
          )
        : [];
      at = [first, second].filter(Boolean).map(nodeOf);
      appointed = at;
      const posts = (label, bump, plan, shown = label) =>
        row(
          ...["Output", "Capacity"].map((t) => {
            const values =
              t === "Output" ? [1, 2, 3, 4, 5, 6] : [1, 2, 2, 3, 4];
            const ix = s[t] + Number(bump === t);
            const result = values[ix + 1];
            return pick(
              option(
                tracks[t] +
                  " " +
                  values[ix] +
                  (result ? " → " + result : " · Max"),
                t === "Output"
                  ? "Cash strings per period"
                  : "Orders per period",
                t === "Output" ? "coins" : "layers",
              ),
              label ? plan(t) : null,
              !!shown && trackOf(shown) === t,
            );
          }),
        );
      const firstPlan = (t) => {
        const label = t + " " + nodeOf(first);
        if (!pool.some((a) => a[1] === label)) return null;
        const keep = twice && second && valid([0, label, second]);
        return {
          ...d,
          mode,
          first: label,
          second: keep ? second : undefined,
          posted2: keep ? d.posted2 : undefined,
          posted: true,
        };
      };
      const secondPlan = (t) => {
        const label = t + " " + nodeOf(second);
        return valid([0, first, label])
          ? { ...d, mode, second: label, posted2: true }
          : null;
      };
      prompt = !first
        ? "Choose an instruction for this period."
        : twice
          ? !d.posted
            ? "Choose the first official’s post."
            : !second
              ? "Place a second official within one road of any official."
              : "Choose the second official’s post."
          : !d.posted
            ? "Choose a post for your official."
            : s.pool.length
              ? "Adopt one measure to add to your orders."
              : "The roster is empty. Take two cash instead.";
      if (first) {
        controls =
          `<button class="change-mode text" data-plan="{}">${icon("undo-2")} ${modeNames[twice ? 1 : 0]} · Change instruction</button>` +
          caption(twice ? "First post" : "Appointment", town(nodeOf(first))) +
          posts(first, null, firstPlan, d.posted ? first : null);
      } else {
        controls += `<button data-cmd="map" class="map-prompt">${icon("pin")}<span>Select a township on the map<small>Within ${twice ? "one road" : "two roads"} of an official</small></span></button>`;
      }
      if (twice) {
        if (second) {
          controls +=
            caption("Second post", town(nodeOf(second))) +
            posts(
              second,
              trackOf(first),
              secondPlan,
              d.posted2 ? second : null,
            );
        }
        if (first && d.posted && !second)
          controls += `<button data-cmd="map" class="map-prompt">${icon("pin")} Select the second township</button>`;
        if (first && d.posted)
          controls += pick(
            "Revise first appointment",
            { mode },
            false,
            "revise",
          );
        // Map: the first township until its post is chosen, then the second.
        if (!first || !d.posted) {
          const t = first ? trackOf(first) : firstTracks[0];
          for (const a of pool.filter((a) => trackOf(a[1]) === t))
            targets[nodeOf(a[1])] = { mode, first: a[1] };
        } else {
          const t =
            second && secondTracks.includes(trackOf(second))
              ? trackOf(second)
              : secondTracks[0];
          for (const a of pool.filter(
            (a) => a[1] === first && trackOf(a[2]) === t,
          ))
            targets[nodeOf(a[2])] = { ...d, mode, first, second: a[2] };
        }
        // Tapping the township chosen at the current step unselects it. Once the
        // first post is chosen, its township stays open for a second official;
        // "Revise first appointment" undoes the first.
        if (first && !d.posted) targets[nodeOf(first)] = { mode };
        if (second)
          targets[nodeOf(second)] = {
            ...d,
            mode,
            second: undefined,
            posted2: undefined,
          };
        action =
          d.posted && d.posted2
            ? pool.find((a) => a[1] === first && a[2] === second)
            : undefined;
        missing = !first
          ? "Choose a township"
          : !d.posted
            ? "Choose the first post"
            : !second
              ? "Choose the second township"
              : !d.posted2
                ? "Choose the second post"
                : "";
      } else {
        const t = first ? trackOf(first) : firstTracks[0];
        for (const a of pool.filter((a) => trackOf(a[1]) === t))
          targets[nodeOf(a[1])] = { ...d, mode, first: a[1] };
        // Tapping the chosen township again unselects it, and with it the post
        // and measure that depend on it.
        if (first) targets[nodeOf(first)] = { mode };
        const offers = s.pool.length ? s.pool.slice(0, 2) : ["+2 currency"];
        const posted = first && d.posted;
        const selected =
          offers.length === 1 ? offers[0] : offers.find((o) => o === d.tile);
        if (posted) {
          controls +=
            caption(s.pool.length ? "Adopt a measure" : "Empty roster") +
            row(
              ...offers.map((o) =>
                tile(o, { ...d, mode, first, tile: o }, o === selected),
              ),
            );
          if (s.pool.length) controls += lineup(s, offers, selected);
        }
        action = posted
          ? pool.find((a) => a[1] === first && a[2] === selected)
          : undefined;
        missing = !first
          ? "Choose a township"
          : !posted
            ? "Choose a post"
            : "Choose a measure";
      }
    }
  } else if (phase === "Select") {
    title = "Morning orders";
    const order = d.order || [];
    const held = order.includes(d.held) ? d.held : null;
    const cost = sum(order.map((t) => tiles[t][0]));
    const chosen = (o, h) => [
      ...(h ? [...o.filter((x) => x !== h), "Hold " + h] : o),
      "Finish selection",
    ];
    prompt = "Pick orders in sequence. Press and hold to see their range.";
    controls =
      caption(
        `${order.length} / ${capacity(s)} ${capacity(s) === 1 ? "order" : "orders"}`,
        `${s.currency - cost} cash left`,
      ) +
      `<div class="tiles">${s.ready
        .map((t) => {
          const ix = order.indexOf(t);
          const updated = ix < 0 ? [...order, t] : order.filter((x) => x !== t);
          const valid = m.some(
            (a) => a.join() === [...updated, "Finish selection"].join(),
          );
          const keep = updated.includes(held) ? held : null;
          const within = reach(s.presence, t),
            names = within.map((n) => townships[n]),
            reaches =
              names.length === 9
                ? "Reaches every township"
                : names.length
                  ? "Reaches " + names.join(", ")
                  : "No township in reach";
          return tile(
            t,
            valid ? { order: updated, held: keep } : null,
            ix >= 0,
            ix >= 0 ? ix + 1 + ". " : "",
          )
            .replace(
              "<button ",
              `<button data-reach="${within.join(",")}" data-reaches="${esc(plain[t] + " " + reaches + ".")}" `,
            )
            .replace(
              /aria-label="([^"]*)"/,
              (_, text) =>
                `aria-label="${text} ${esc(plain[t] + " " + reaches)}."`,
            );
        })
        .join("")}</div>` +
      (order.length
        ? caption(
            "Reserve an evening dispatch",
            held ? orderName(held) : "None reserved",
          ) +
          row(
            pick("None", { order }, !held),
            ...order.map((t) =>
              pick(
                orderName(t),
                holdable(t) &&
                  m.some((a) => a.join() === chosen(order, t).join())
                  ? { order, held: t }
                  : null,
                t === held,
              ),
            ),
          )
        : "") +
      caption("Spent orders", orderList(s.spent) || "None");
    action = m.find((a) => a.join() === chosen(order, held).join());

    verb = order.length ? "Requisition orders" : "Issue no orders";
  } else if (phase === "Tiles" || phase === "Held") {
    const late = phase === "Held",
      t = late ? s.held : s.selected[0],
      options = d.cell ? m.filter((a) => a[1] === d.cell) : [];
    title = orderName(t);
    prompt = tiles[t][2] + ". " + tiles[t][3] + ".";
    const noTarget = m[0][0] === "Spend tile";
    if (noTarget)
      prompt += " No township is within reach. This order must be spent.";
    else
      prompt += d.cell
        ? " Selected " + town(d.cell) + "."
        : " Select a township on the map.";
    const move = options.some((a) => a[2] !== "Here");
    for (const a of m) if (a[1]) targets[a[1]] = { cell: a[1] };
    if (move) {
      controls +=
        caption("Transfer from " + town(d.cell), "Choose a neighbour") +
        row(
          ...options.map((a) =>
            pick(town(a[2]), { ...d, dest: a[2] }, a[2] === d.dest),
          ),
        );
      if (!d.dest)
        for (const a of options) targets[a[2]] = { ...d, dest: a[2] };
    }
    at = [d.cell, d.dest];
    action = noTarget ? m[0] : options.find((a) => a[2] === (d.dest || "Here"));
    missing = move ? "Choose a destination" : "Choose a township";
    verb = noTarget ? "File unused order" : "Dispatch order";
    if (late) prompt = "Evening dispatch. " + prompt;
    controls += caption(
      "Then",
      late
        ? "Close the period"
        : [
            orderList(s.selected.slice(1)),
            "Tax collection",
            s.held ? "Evening dispatch · " + orderName(s.held) : "",
          ]
            .filter(Boolean)
            .join(" → "),
    );
  } else {
    title = "Tax collection";
    prompt =
      "Collect tax in the marked townships. Unrest escalates in the next group and a new petition may arrive in the third." +
      (s.held
        ? ` Then direct the evening dispatch, ${orderName(s.held)}.`
        : "");
    controls = `<div class="schedule">${calendar
      .map(
        ([label, glyph]) =>
          `<div>${icon(glyph)}<div><strong>${label}</strong><p>${townships.filter((_, i) => calendarEvent(i, s.turn)[0] === label).join(", ")}</p></div></div>`,
      )
      .join("")}</div>`;
    action = m[0];
    verb = "Advance the calendar";
  }
  // Aiming an order (once its target is set) and tax collection preview their
  // effect on the map, as appointments preview a new official.
  const after =
    layer !== "inspector" &&
    (phase === "Tiles" || phase === "Held" || phase === "Threat") &&
    action &&
    action[0] !== "Spend tile"
      ? simulateAction(s, action)
      : null;
  return {
    board: countyBoard(s, layer, { after, appointed, at, targets }),
    title,
    prompt,
    action,
    verb,
    controls,
    missing,
  };
}

// The last board stays available after the verdict, without any draft.
export function countyBoard(
  s,
  layer,
  { after, appointed = [], at = [], targets = {} } = {},
) {
  const inspecting = layer === "inspector";
  // Collection stops as soon as the game ends. Only preview the eruptions
  // the engine actually resolves, in the calendar's register order.
  let marks = after && s.phase === "Threat" ? after.scars - s.scars : 0;
  const grid = map((n) => {
    const node = "N" + n;
    const [event, glyph] = calendarEvent(n, s.turn);
    const erupts =
      !inspecting &&
      marks > 0 &&
      event === "Collection" &&
      sum(s.threats[n]) - s.shield[n] >= 2;
    if (erupts) marks--;
    return {
      ...facade({
        n,
        s,
        event,
        glyph,
        layer,
        erupts,
        adding: appointed.filter((v) => v === node).length,
        after,
      }),
      active: !inspecting && at.includes(node),
      plan: inspecting ? null : targets[node],
    };
  });
  return landscape(grid, layer);
}

export function townshipRegister(s) {
  return (
    `${legend()}<p class="foot">${icon("official")} Officials · ${icon("wall")} Protection. The number beside each incident above is its strength. On the map, × counts repeated incidents.</p>` +
    townships
      .map((name, n) => {
        const event = calendarEvent(n, s.turn)[0];
        return `<section class="entry"><h3>${name}</h3><p>${event} · ${unrest(s.threats[n])} (strength ${sum(s.threats[n])}). Officials posted: ${s.presence[n]}. Protection: ${s.shield[n]}.</p><small>Roads to ${edges[n].map((i) => townships[i]).join(", ")}.</small></section>`;
      })
      .join("")
  );
}

export function describe(s, a, n) {
  const details = tierChanges(s, n);
  const marks = n.scars - s.scars,
    gain = n.meter - s.meter;
  let summary;
  if (s.phase === "Growth") {
    summary = `+${n.currency - s.currency} cash · ${capacity(n)} ${capacity(n) === 1 ? "order" : "orders"} available`;
    details.push("Orders on hand · " + orderList(n.ready));
  } else if (s.phase === "Select") {
    summary =
      n.selected.length || n.held
        ? `Pay ${s.currency - n.currency} cash · ${actionLabel(s, a)}`
        : "Proceed directly to collection";
  } else if (s.phase === "Tiles" || s.phase === "Held") {
    summary = `+${gain} assessment · ${n.threats.flat().length} incidents remain`;
  } else {
    summary = `${marks ? "+" + marks + " disgrace" : "No new disgrace"} · ${sum(n.presence)} officials remain`;
    if (gain) details.push(`Fortification report · +${gain} assessment`);
  }
  if (
    Math.min(2, Math.floor(n.meter / 6)) > Math.min(2, Math.floor(s.meter / 6))
  )
    details.push("The court awards a commendation and a string of cash.");
  details.push("Imperial inspector · " + tierGoal(n));
  return { summary, details, danger: marks > 0 };
}
