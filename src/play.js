import { fileLink, newEntries } from "./archive.js";
import { disposition } from "./accounts.js";
import { focusFile } from "./records.js";
import { districtIntro, placeNote, localNames } from "./gazetteer.js";
import { caption, esc, icon, pick, option, row, sum } from "./pieces.js";
import { countyOf, townAt, fiscalRule, wealthLabel, roll } from "./counties.js";
import { map, unrest, tierChanges } from "./map.js";
import { atlasLevel, dispatchCredit, holdable, reach } from "./rules.js";
import { facade, landscape, legend } from "./facades.js";
import { atlas, meritDefinition, standards, tierGoal } from "./atlas.js";
import { simulateAction } from "./engine.js";
import { newInspection, finding } from "./government.js";
import { take } from "./util.js";

export const guide = [
  ["Take office", standards[0].decree],
  [
    "Earn Merit",
    `${meritDefinition} Each award pairs the Yamen Register with the memorial sent to court. Reopen them from the menu.`,
  ],
  [
    "Appoint officials",
    "Review the grey choices before you commit. Select a town to unlock its posts. Choose Revenue or Orders, then adopt a measure or make a second appointment. Two officials in one town make it well staffed. Settle accounts to recall spent orders.",
  ],
  [
    "Issue morning orders",
    "Tax arrives after appointments. Select orders in the sequence you intend to issue them, within your cash and daily allowance. Each order is aimed separately. A militia sweep can put down a riot.",
  ],
  [
    "Reserve an evening dispatch",
    "Pay for one order in the morning and choose its town after collection. You must issue “Post constables” and “Secure the town” before collection.",
  ],
  [
    "Read the tax calendar",
    "Petitions have strength 1, riots 2 and revolts 3. At collection, subtract each town’s Containment from its total unrest. A remainder of 2 or more causes an Outbreak. You gain 1 Censure and lose a local official if present. Your term ends at 5 Censure or when you lose your last official.",
  ],
  [
    "Keep a private undertaking",
    "At appointment you may choose a troubled township. Open its tied document in the local file. Only the absence of unrest there at the close of office fulfils the undertaking. It carries no Merit or penalty.",
  ],
  [
    "Report to court",
    "Suppressing a riot earns 1 Merit, a revolt 2. The court paints petitions as signs of good government from 6 Merit, riots as peaceful work or festivities from 12, and revolts as ceremonies from 18. Use Compare to inspect the same town in both paintings. All three can still grow in the district. The court checks for Certification after each dispatch and each Containment award. You win if the Atlas shows no unrest.",
  ],
  [
    "Examine the two accounts",
    "Read the imperial verdict, then unfold the County Account. Each township file connects the final Register with the orders and memorials behind it. Open Final scrolls from the menu to examine earlier terms.",
  ],
];
const tiles = {
  A: [1, "Post constables", "Containment 2", "Within 1 road"],
  B: [1, "Arrest agitators", "Suppress 1 · +1 Merit", "Within 1 road"],
  C: [
    0,
    "Redirect petitioners",
    "Move 1 petition · +1 Merit",
    "At an official's post",
  ],
  D: [
    2,
    "Militia sweep",
    "Suppress 2",
    "Within 1 road, or 2 from a well-staffed post",
  ],
  E: [2, "Restore public order", "Move 1 riot · +3 Merit", "Within 1 road"],
  F: [
    3,
    "Request imperial assistance",
    "Clear 1 revolt or up to 2 riots · +1 Merit",
    "At a well-staffed post",
  ],
  G: [
    1,
    "Secure the town",
    "Containment 3 · +2 Merit for blocking an Outbreak",
    "Within 2 roads",
  ],
  H: [
    2,
    "Issue a proclamation",
    "Suppress 1 here and in each neighbour · +1 Merit",
    "Within 1 road",
  ],
};
const orderName = (t) => tiles[t][1];
// What each order does, in plain words, for players who have not learned the
// keywords. Petitions have strength 1, riots 2 and revolts 3.
const plain = {
  A: "Adds 2 Containment here until the period ends. At collection, an Outbreak occurs if unrest exceeds Containment by 2 or more.",
  B: "Removes one petition here. +1 Merit, even if there is none.",
  C: "Moves one petition from here to a neighbouring town. +1 Merit, even if there is none.",
  D: "Removes a riot here, or up to two petitions. +1 Merit per riot removed.",
  E: "Moves one riot from here to a neighbouring town. +3 Merit, even if there is none.",
  F: "Removes a revolt here, or up to two riots. +1 Merit, plus 2 for the revolt or 1 per riot.",
  G: "Adds 3 Containment here until the period ends. +2 Merit if it holds off an Outbreak at collection.",
  H: "Removes one petition here and in each neighbouring town. +1 Merit.",
};
const backedEffects = {
  A: "Containment 2 · +2 Merit for blocking an Outbreak",
  B: "Suppress 1 · +1 Merit per petition removed",
  C: "Move 1 petition · No Merit",
  D: "Suppress 2 · +1 Merit per incident removed",
  E: "Move 1 riot · No Merit",
  F: "Clear 1 revolt (+2 Merit) or up to 2 riots (+1 each)",
  H: "Suppress 1 here and in each neighbour · +1 Merit per petition removed",
};
function effect(s, t) {
  return (s.government === "backed" && backedEffects[t]) || tiles[t][2];
}
const backedPlain = {
  A: "Adds 2 Containment here. +2 Merit only if an Outbreak is prevented at collection.",
  B: "Removes one petition here for 1 Merit.",
  C: "Moves one petition from here to a neighbouring town. No Merit.",
  D: "Removes a riot or up to two petitions here. +1 Merit per incident removed.",
  E: "Moves one riot from here to a neighbouring town. No Merit.",
  F: "Removes a revolt for 2 Merit or up to two riots for 1 Merit each.",
  H: "Removes one petition here and in each neighbouring town. +1 Merit per petition removed.",
};
function explanation(s, t) {
  return (s.government === "backed" && backedPlain[t]) || plain[t];
}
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
function calendarEvent(n, s) {
  return calendar.find((_, i) => roll(s, i).includes(n));
}
export const stats = (s) => [
  ["Period", s.turn, 10, "calendar"],
  ["Treasury", s.currency, 0, "coins"],
  [
    "Merit",
    s.meter,
    18,
    "scroll-text",
    false,
    meritDefinition + " " + tierGoal(s),
  ],
  ["Censure", s.scars, 5, "flame", s.scars >= 4],
];
export function ending(s) {
  const ruling = disposition(s);
  if (ruling === "Certification")
    return `The entry for ${countyOf(s).name} Xian has been received and certified.\n\nThe people are content. The roads are safe. The fields are tended.\n\nThus is the wisdom of His Majesty’s government recorded for posterity.`;
  if (ruling === "Dismissal")
    return "Five marks of Censure. The court has dismissed you from office.";
  if (ruling === "Loss of office")
    return "Your last official is gone. The district can no longer be governed.";
  return "Your term has expired. The court has withheld Certification.";
}

// Older saves record the order’s display name in the subject line.
const formerNames = {
  "Secure the township": "G",
  "Arrest ringleaders": "B",
  "Escort petitioners": "C",
  "Disperse bandits": "E",
  "Call in the garrison": "F",
  "Fortify the town": "G",
};
// The memorial reports the official outcome. Keep the actual route alongside
// it so the magistrate can compare the two accounts, including in old saves.
export function memorialText(subject) {
  const [order, ...route] = localNames(subject).split(" → ");
  const id = Object.hasOwn(formerNames, order)
    ? formerNames[order]
    : Object.keys(tiles).find((t) => orderName(t) === order);
  const [place, destination] = route;
  const reports = {
    B: `The magistrate has attended to the agitators at ${place}. The markets opened at the customary hour.`,
    C: `The petitioners at ${place} have been directed to the proper office. Each has been assured of a hearing.`,
    D: `The militia reports the streets of ${place} clear. Travellers may again pass freely.`,
    E: `Public order has been restored at ${place}. The inhabitants have returned to their customary occupations.`,
    F: `The people of ${place} have received His Majesty’s assistance with gratitude.`,
    H: `At ${place} and in the neighbouring towns, the people assembled to hear the proclamation with due reverence.`,
  };
  return {
    id,
    title: id ? orderName(id) : order,
    route: route.join(" → "),
    transfer:
      destination && (id === "C" || id === "E")
        ? `One ${id === "C" ? "petition" : "riot"} moved from ${place} to ${destination}.`
        : null,
    report:
      order === "Tax collection"
        ? "The secured towns held firm. Collection there proceeded in good order."
        : place && reports[id],
  };
}

// Before local files were saved, only successful memorials survived a
// reload. Recover known routes and visits without guessing old incidents,
// failures at collection or the places protected by a general tax award.
export function restoreArchive(s, memorials) {
  // Version one saved claims and transfers but only some suppressions.
  // Reconstituted ledgers predate even that format and may be partial.
  if (s.archive) {
    s.archiveVersion ??=
      s.archive.some((e) => e.type === "report" && e.remaining == null) ||
      (s.meter && !s.archive.some((e) => e.type === "report"))
        ? 0
        : 1;
    return;
  }
  s.archiveVersion = 0;
  s.archive = [];
  const { names } = countyOf(s);
  for (const entry of [...memorials].reverse()) {
    const { id, route, transfer } = memorialText(entry.subject);
    const [town, to] = route.split(" → ").map((name) => names.indexOf(name));
    if (!id || town < 0) continue;
    entry.from = s.archive.length;
    const supported =
      transfer || entry.register?.startsWith("No change")
        ? false
        : entry.register?.includes(" removed at ")
          ? true
          : null;
    s.archive.push({
      type: "report",
      turn: entry.turn,
      town,
      order: id,
      credit: entry.credit ?? 0,
      supported,
      ...(transfer && to >= 0 && { to, tier: id === "E" ? 2 : 1 }),
    });
    if (entry.inspection) {
      const { town, credit, censure } = entry.inspection;
      s.archive.push({
        type: "visit",
        turn: entry.turn,
        town,
        credit,
        censure,
        priority: credit,
      });
    }
    entry.through = s.archive.length;
  }
}

// Preserve the local outcome at dispatch time. Later moves may change the
// same town, and a successful memorial need not have changed it at all.
export function makeMemorial(s, action, next) {
  const gain = next.meter - s.meter;
  if (gain <= 0) return null;
  const subject = actionLabel(s, action);
  const townships = countyOf(s).names;
  let register = memorialText(subject).transfer;
  if (s.phase === "Threat") {
    register =
      gain === 2
        ? "One Outbreak prevented during collection."
        : `${gain / 2} Outbreaks prevented during collection.`;
  } else if (!register) {
    const changes = s.threats.flatMap((before, i) => {
      if (before.length === next.threats[i].length) return [];
      const removed = [...before];
      for (const tier of next.threats[i]) take(removed, tier);
      return removed.length
        ? [`${unrest(removed, true)} removed at ${townships[i]}`]
        : [];
    });
    register = changes.length
      ? changes.join(". ") + "."
      : `No change to unrest at ${townAt(s, action[1])}.`;
  }
  const inspection = newInspection(s, next);
  const credit =
    s.government !== "backed" &&
    dispatchCredit[s.phase === "Held" ? s.held : s.selected[0]];
  return {
    turn: s.turn,
    subject,
    register,
    gain,
    assessment: next.meter,
    ...(credit && { credit }),
    county: s.county ?? "jianze",
    ...(s.inspector && { inspector: s.inspector }),
    from: s.archive?.length ?? 0,
    through: next.archive?.length ?? 0,
    ...(inspection && { inspection, file: next.archive.at(-1) }),
    ...(inspection && next.scars >= 5 && { dismissed: true }),
  };
}

function tile(s, t, plan, active, index = "") {
  if (t === "+2 currency") return pick("Take 2 strings of cash", plan, active);
  const [cost, name, , range] = tiles[t];
  const description = effect(s, t);
  return pick(
    `<span class="edict"><span class="order-stamp">${t}</span>
        <span class="price">${icon("coins")} ${cost}</span>
      </span><span class="order-name">${index}${name}</span>
      <small>${description}</small><small class="range">${range}</small>`,
    plan,
    active,
    "tile",
    `${index}${name}, cost ${cost}. ${description}. ${range}.`,
  );
}

function lineup(s, selected, recall) {
  const peek = (t, style = "", note = "") => {
    const [cost, name, , range] = tiles[t];
    return `<li class="${style}"><button class="peek" aria-expanded="false" aria-controls="peek-${t}">${name}${note ? `<small>${note}</small>` : ""}</button><span class="peek-pop" id="peek-${t}" role="note" hidden><strong>${name}<span class="price">${icon("coins")} ${cost}</span></strong>${explanation(s, t)}<small>${range}</small></span></li>`;
  };
  return `<details class="roster" open><summary>Order roster</summary><ul class="lineup" aria-label="Orders after this appointment">
    ${selected ? peek(selected, "new", "To adopt") : ""}
    ${s.ready.map((t) => peek(t)).join("")}
    ${s.spent.map((t) => (recall ? peek(t, "new", "To recall") : peek(t, "spent", "Spent"))).join("")}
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
          return tracks[track] + " at " + townAt(s, node);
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
      .map((node) => townAt(s, node)),
  ].join(" → ");
}

export function view(
  s,
  m,
  d,
  layer = s.phase === "Threat" ? "calendar" : "county",
) {
  if (layer === "atlas") return { board: atlas(s) };
  const phase = s.phase;
  const { names: townships, roads } = countyOf(s);
  const town = (node) => townAt(s, node);
  let title,
    prompt,
    action,
    verb,
    controls = "",
    roster = "",
    followUp = "",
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
    } else {
      // Townships are chosen first. Each appointment's post, and the measure,
      // stay greyed out until its town has been chosen.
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
        ? `Choose a town within ${twice ? "one road" : "two roads"} of an official.`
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
              : "No measures remain. Take two cash instead.";
      const chooseTown = `<button data-cmd="map" class="text">${icon("pin")} Select a town</button>`;
      controls +=
        caption(
          twice ? "First post" : "Appointment",
          first ? town(nodeOf(first)) : chooseTown,
        ) + posts(first, null, firstPlan, d.posted ? first : null);
      if (twice) {
        controls +=
          caption(
            "Second post",
            second
              ? town(nodeOf(second))
              : first && d.posted
                ? chooseTown
                : "After first post",
          ) +
          posts(
            second,
            first && d.posted ? trackOf(first) : null,
            secondPlan,
            d.posted2 ? second : null,
          );
        if (first && d.posted)
          controls += pick(
            "Revise first appointment",
            { mode },
            false,
            "revise",
          );
        // Map: the first town until its post is chosen, then the second.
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
        // Tapping the town chosen at the current step unselects it. Once the
        // first post is chosen, its town stays open for a second official;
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
          ? "Choose a town"
          : !d.posted
            ? "Choose the first post"
            : !second
              ? "Choose the second town"
              : !d.posted2
                ? "Choose the second post"
                : "";
      } else {
        const t = first ? trackOf(first) : firstTracks[0];
        for (const a of pool.filter((a) => trackOf(a[1]) === t))
          targets[nodeOf(a[1])] = { ...d, mode, first: a[1] };
        // Tapping the chosen town again unselects it, and with it the post
        // and measure that depend on it.
        if (first) targets[nodeOf(first)] = { mode };
        const offers = s.pool.length ? s.pool.slice(0, 2) : ["+2 currency"];
        const posted = first && d.posted;
        const selected =
          offers.length === 1 ? offers[0] : offers.find((o) => o === d.tile);
        controls +=
          caption(
            s.pool.length ? "Adopt a measure" : "Empty roster",
            posted ? "" : "After posting",
          ) +
          row(
            ...offers.map((o) =>
              tile(
                s,
                o,
                posted ? { ...d, mode, first, tile: o } : null,
                !!posted && o === selected,
              ),
            ),
          );
        action = posted
          ? pool.find((a) => a[1] === first && a[2] === selected)
          : undefined;
        missing = !first
          ? "Choose a town"
          : !posted
            ? "Choose a post"
            : "Choose a measure";
      }
    }
    roster = lineup(
      s,
      mode === modes[0] && s.pool.length ? action?.[2] : null,
      mode === "Recover",
    );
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
          const within = reach(s.presence, t, roads),
            names = within.map((n) => townships[n]),
            reaches =
              names.length === 9
                ? "Reaches every town"
                : names.length
                  ? "Reaches " + names.join(", ")
                  : "No town in reach";
          return tile(
            s,
            t,
            valid ? { order: updated, held: keep } : null,
            ix >= 0,
            ix >= 0 ? ix + 1 + ". " : "",
          )
            .replace(
              "<button ",
              `<button data-reach="${within.join(",")}" data-reaches="${esc(explanation(s, t) + " " + reaches + ".")}" `,
            )
            .replace(
              /aria-label="([^"]*)"/,
              (_, text) =>
                `aria-label="${text} ${esc(explanation(s, t) + " " + reaches)}."`,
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
    prompt = effect(s, t) + ". " + tiles[t][3] + ".";
    const noTarget = m[0][0] === "Spend tile";
    if (noTarget)
      prompt += " No town is within reach. This order must be spent.";
    else
      prompt += d.cell
        ? " Selected " + town(d.cell) + "."
        : " Select a town on the map.";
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
    missing = move ? "Choose a destination" : "Choose a town";
    verb = noTarget ? "File unused order" : "Dispatch order";
    if (late) prompt = "Evening dispatch. " + prompt;
    followUp = caption(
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
      "Collect tax in the marked towns. Unrest escalates in the next group and a new petition may arrive in the third." +
      (s.held
        ? ` Then direct the evening dispatch, ${orderName(s.held)}.`
        : "");
    controls = `<div class="schedule">${calendar
      .map(
        ([label, glyph]) =>
          `<div>${icon(glyph)}<div><strong>${label}</strong><p>${townships.filter((_, i) => calendarEvent(i, s)[0] === label).join(", ")}</p></div></div>`,
      )
      .join("")}</div>`;
    action = m[0];
    verb = "Advance the calendar";
  }
  // Aiming an order (once its target is set) and tax collection preview their
  // effect on the map, as appointments preview a new official.
  const after =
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
    controls: controls + (after?.result ? "" : followUp),
    roster,
    missing,
  };
}

// The last board stays available after the verdict, without any draft.
export function countyBoard(
  s,
  layer,
  { after, appointed = [], at = [], targets = {} } = {},
) {
  if (layer === "atlas") return atlas(s);
  // Collection stops as soon as the game ends. Only preview the Outbreaks
  // the engine actually resolves, in the calendar's register order.
  let marks = after && s.phase === "Threat" ? after.scars - s.scars : 0;
  const first = focusFile(s, after);
  const grid = map(s, (n) => {
    const node = "N" + n;
    const [event, glyph] = calendarEvent(n, s);
    const erupts =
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
        first: first?.town === n,
      }),
      active: at.includes(node),
      plan: targets[node],
    };
  });
  return landscape(grid, layer, s);
}

export function townshipRegister(s) {
  const {
    names: townships,
    roads: edges,
    wealth,
    history,
    script,
    name,
  } = countyOf(s);
  const intro = wealth.some(Boolean)
    ? `<div class="district-head"><p class="overline">${name} Xian · ${script}</p><p>${history}</p><p>${fiscalRule}</p></div>`
    : districtIntro;
  return (
    `${intro}${legend()}<p class="foot">${icon("official")} Officials · ${icon("wall")} Containment. The number beside each incident above is its strength. On the map, × counts repeated incidents.</p>` +
    townships
      .map((name, n) => {
        const event = calendarEvent(n, s)[0];
        return `<section class="entry">${placeNote(name)}<p>${wealth.some(Boolean) ? wealthLabel(wealth[n]) + " · " : ""}${event} · ${unrest(s.threats[n])} (strength ${sum(s.threats[n])}). Officials ${s.presence[n]} · Containment ${s.shield[n]}.</p><small>Roads to ${edges[n].map((i) => townships[i]).join(", ")}.</small>${fileLink(s, n)}</section>`;
      })
      .join("")
  );
}

export function describe(s, a, n) {
  const details = tierChanges(s, n);
  const townships = countyOf(s).names;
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
    summary = `+${gain} Merit · ${n.threats.flat().length} incidents remain`;
    const visit = newInspection(s, n);
    if (visit) {
      summary += ` · ${townships[visit.town]} · ${finding(visit)}`;
      details.push(
        `Inspection at ${townships[visit.town]} · ${unrest(visit.incidents)}`,
      );
    } else if (s.censor && n.censor.progress !== s.censor.progress) {
      details.push(
        `Report credit · ${s.censor.progress} → ${n.censor.progress}`,
      );
    }
  } else {
    summary = `${marks ? "+" + marks + " Censure" : "No new Censure"} · ${sum(n.presence)} officials remain`;
    const change =
      n.currency -
      s.currency -
      (Math.min(2, atlasLevel(n.meter)) - Math.min(2, atlasLevel(s.meter)));
    if (change)
      summary += ` · ${change > 0 ? "+" : ""}${change} cash from local accounts`;
    if (gain) details.push(`Town secured · +${gain} Merit`);
  }
  if (Math.min(2, atlasLevel(n.meter)) > Math.min(2, atlasLevel(s.meter)))
    details.push("The court awards a commendation and a string of cash.");
  details.push(...newEntries(s, n));
  if (newInspection(s, n) && n.scars >= 5)
    details.push("The fifth mark of Censure bars Certification.");
  else details.push("Atlas · " + tierGoal(n));
  return { summary, details, danger: marks > 0 };
}
