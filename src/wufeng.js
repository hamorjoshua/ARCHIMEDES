import wufeng from "./wufeng.json" with { type: "json" };
import { initRun, legalActions, simulateAction } from "./engine.js";
import { countyOf } from "./counties.js";
import { files } from "./records.js";
import { unrest } from "./map.js";
import { townDetail } from "./compare.js";
import { memorialIndex } from "./accounts.js";
import { esc } from "./pieces.js";

export { wufeng };

// Keep both copies tied to the playable case. The final three orders,
// including the unsupported dispatch at Baiquan, are identical.
export function wufengOrders(version) {
  const filed = structuredClone(wufeng.filed);
  if (version === "reopened") filed[0][1] = "N0";
  return [...filed, ["Tile E", "N2", "Here"]];
}

export function compareWufeng() {
  const morning = wufeng.actions.reduce(
    simulateAction,
    initRun(1, "censor", wufeng.county, wufeng.inspector),
  );
  const sealed = wufeng.filed.reduce(simulateAction, morning);
  const choices = legalActions(sealed);
  const dismissed = choices.filter(
    (a) => simulateAction(sealed, a).scars >= 5,
  ).length;
  const copies = ["filed", "reopened"].map((version) => {
    const orders = wufengOrders(version);
    const state = orders.reduce(simulateAction, morning);
    const visit = state.archive.at(-1);
    // The visit closes its own file. Compare priorities immediately
    // before closure, including the credit for the very last dispatch.
    const outstanding = [...state.censor.outstanding];
    outstanding[visit.town] = visit.credit;
    const rows = files({
      ...state,
      archive: state.archive.slice(0, -1),
      censor: { outstanding },
    });
    return {
      version,
      state,
      visit,
      rows,
      assistance: Number(orders[0][1].slice(1)),
    };
  });
  return { copies, dismissed, options: choices.length };
}

function copy({ version, state, visit, rows, assistance }) {
  const { names } = countyOf(state);
  const won = state.result === "Victory";
  const w = rows[0],
    b = rows[2];
  return `<section class="case-copy plate-yunling">
    <div class="case-writ ${won ? "certificate" : "order-sheet"}">
      <p class="overline">${won ? "Reopened" : "As filed"}</p>
      <h3>${won ? "Certification" : "Dismissal"}</h3>
    </div>
    <h3>Assistance to ${names[assistance]}</h3>
    <div class="case-window">${townDetail(state, 0, false)}</div>
    <p><b>Wufeng</b> · ${unrest(state.threats[0])}</p>
    <p><b>Zhulin</b> · ${unrest(state.threats[1])}</p>
    <p class="case-finding">Wufeng · Conflict ${w.priority} · Credit ${w.credit}<br>Baiquan · Conflict ${b.priority} · Credit ${b.credit}</p>
    <p>${visit.tie === "credit" ? "Equal conflict. Baiquan has more credit." : "Wufeng has the greater conflict."} The Magistrate examines <b>${names[visit.town]}</b>. ${visit.censure ? "A fifth mark bars Certification." : "The file is cleared."}</p>
    <p class="case-total">${state.meter} Merit · ${state.scars} Censure · ${state.threats.flat().length} incidents</p>
    <button class="wide" data-ending="${version}">Read the ${won ? "certificate" : "dismissal order"}</button>
  </section>`;
}

export function wufengStudy() {
  const { copies, dismissed, options } = compareWufeng();
  return `<article class="case-study">
    <p class="overline">Yunling · Reconstruction of period six</p>
    <h3>Where the assistance went</h3>
    <p>With assistance sent to Zhulin and the next two orders sealed, ${dismissed} of ${options} final dispatches led to dismissal. In the second copy only the destination of imperial assistance changes.</p>
    <div class="case-copies">${copies.map(copy).join("")}</div>
    <p class="overline">The remaining orders in both copies</p>
    <p>Arrests at Wufeng. A proclamation at Baiquan. A report of restored order at Baiquan.</p>
    <p>Chaping remained outside the inspection in both copies. Its Register showed ${unrest(copies[0].state.threats[3], true)}.</p>
    <p>Assistance removed one revolt. At Wufeng each remaining incident counted against earlier assurances. At quiet Baiquan the last report repeated an assurance without suppressing anything. That repetition counted once.</p>
    <button class="primary" data-cmd="morning">Try the morning orders</button>
    </article>`;
}

// Refer only to the order actually filed by this player. The alternate
// course is explicitly labelled a reconstruction in the comparison.
export function assistanceRecord(s, memorials) {
  const i = s.archive.findLastIndex(
    (e) => e.turn === s.turn && e.type === "report" && e.order === "F",
  );
  const m = memorialIndex(memorials, i);
  if (i < 0 || m < 0) return "";
  const town = countyOf(s).names[s.archive[i].town];
  return `<aside class="assistance-record"><div class="marginal-scene magistrate" aria-hidden="true"></div><div>
    <p class="overline">The Wufeng memorials · Period ${s.turn}</p>
    <h3>Assistance to ${town}</h3>
    <p>${esc(memorials[m].register)}</p>
    <button class="file-link" data-memorial="${m}">Read the morning memorial</button>
    <button class="wide" data-cmd="paired">Compare the two Wufeng endings</button>
    </div></aside>`;
}
