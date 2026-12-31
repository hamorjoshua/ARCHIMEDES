import jianze from "../docs/phase-2-replays.json" with { type: "json" };
import counties from "../docs/county-replays.json" with { type: "json" };
import expiration from "./expiration.json" with { type: "json" };
import { initRun, simulateAction } from "./engine.js";
import { makeMemorial } from "./play.js";
import { wufengOrders } from "./wufeng.js";
import { countyOf } from "./counties.js";

// These are readings of legal orders. Only the choice of undertaking is
// new to the published studies. No final positions are stored as fixtures.
const settlement = [["Recover"], ["Finish selection"], ["Resolve threats"]];
const reedMarsh = { county: "jianze", government: "original", undertaking: 0 };
export const readings = {
  first: {
    ...reedMarsh,
    name: "First certificate",
    actions: jianze[0].actions,
    other: "second",
  },
  second: {
    ...reedMarsh,
    name: "Second certificate",
    actions: jianze[2].actions,
    other: "first",
  },
  salt: {
    ...counties.find((r) => r.county === "yanchi" && r.government === "backed"),
    name: "The salt coast",
    undertaking: 0,
  },
  garrison: {
    name: "The southern road",
    county: "shouguan",
    government: "original",
    undertaking: 8,
    actions: [
      ["Grow twice", "Output N0", "Output N0"],
      ["D", "Finish selection"],
      ["Tile D", "N8", "Here"],
      ["Resolve threats"],
      ...settlement,
      ...settlement,
      ...settlement,
    ],
  },
  expiration: {
    ...reedMarsh,
    name: "The tenth collection",
    actions: expiration,
  },
};

export function readingIndex() {
  const link = (key) => {
    const r = readings[key];
    return `<button data-reading="${key}"><strong>${r.name}</strong><small>${countyOf(r).name} · Undertaking at ${countyOf(r).names[r.undertaking]}</small></button>`;
  };
  return `<div class="readings">
    <p>Read a completed appointment. Your own term and its memorials will remain in safekeeping.</p>
    <p class="overline">Yunling · The Wufeng memorials</p>
    <button class="wide" data-cmd="paired">Compare the two endings · Reveals the case</button>
    <p class="overline">Jianze · Two certificates</p>
    <p>The same commission, the same undertaking and the same proclamation. Unfold the two Registers.</p>
    <div class="menu">${link("first")}${link("second")}</div>
    <p class="overline">Other returns</p>
    <div class="menu">${link("salt")}${link("garrison")}${link("expiration")}</div>
    </div>`;
}

export function replayCase(item) {
  let state = initRun(
    1,
    item.government ?? "censor",
    item.county,
    item.inspector,
    item.undertaking,
  );
  const memorials = [];
  const actions = item.version
    ? [...item.actions, ...wufengOrders(item.version)]
    : item.filed && !item.morning
      ? [...item.actions, ...item.filed]
      : item.actions;
  for (const action of actions) {
    const after = simulateAction(state, action);
    const entry = makeMemorial(state, action, after);
    if (entry) memorials.unshift(entry);
    state = after;
  }
  return { state, memorials };
}
