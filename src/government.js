import {
  governments,
  inspectionPolicy,
  leadingTown,
  recorded,
  dispatchCredit,
} from "./rules.js";
import { sites, SIDE, account, arrange, figure } from "./scenes.js";
import { unrest, townships } from "./map.js";
import { esc, icon } from "./pieces.js";

const { interval, penalty } = inspectionPolicy;
const mandate = {
  original:
    "The court accepts dispatches at face value. Stated report bonuses apply even when nothing changes.",
  backed:
    "Earn 1 Merit per petition or riot removed, 2 per revolt and 2 per Outbreak prevented at collection. Transfers and empty dispatches earn nothing.",
  censor: `Dispatch bonuses stand. Every ${interval} points of report credit bring an inspection. Any unrest in the most reported town costs ${penalty} Censure.`,
};
const procedure =
  "Credit belongs to the town named in the order, even when trouble moves elsewhere. Only the flat dispatch bonus counts. After the order takes effect, the Censor visits the town with the most outstanding credit. Ties follow gazetteer order. The visit closes that file alone. Excess points count toward the next visit. Inspections precede Certification. Five marks end your term.";

export function mandateText(mode) {
  return mandate[mode] + (mode === "censor" ? " " + procedure : "");
}

export function appointment(mode) {
  return `<fieldset class="systems"><legend>System of government</legend>
    ${Object.entries(governments)
      .map(
        ([id, name]) =>
          `<label><input type="radio" name="government" value="${id}" ${id === mode ? "checked" : ""}>
      <span><strong>${name}</strong>${mandate[id]}</span></label>`,
      )
      .join("")}
    </fieldset>`;
}

export function docket(s, next) {
  const mode = s.government;
  const heading = `<button class="mandate" data-cmd="restart">Government · ${governments[mode]} ${icon("chevron-right")}</button>`;
  if (!s.censor || s.result) return heading;
  const { progress } = s.censor;
  const order = s.phase === "Held" ? s.held : s.selected[0];
  const visit = newInspection(s, next);
  const credit =
    next && !visit
      ? next.censor.progress - progress
      : dispatchCredit[order] || 0;
  const due = progress + credit >= interval;
  const projected = next && (order || s.phase === "Threat") ? next : s;
  const town = visit?.town ?? leadingTown(projected.censor.outstanding);
  const note = visit
    ? `Inspection · ${townships[town]} · ${finding(visit)}`
    : town < 0
      ? "No outstanding reports"
      : `${projected === s ? "First in the ledger" : "Next in the ledger"} · ${townships[town]} · ${unrest(projected.threats[town])}`;
  return `<section class="docket ${due ? "due" : ""}">
    ${heading}
    <button data-cmd="ledger"><span class="seals" aria-hidden="true">${Array.from({ length: interval }, (_, i) => `<i class="${i < progress ? "filed" : i < progress + credit ? "pending" : ""}"></i>`).join("")}</span>
      ${progress}/${interval} · ${due ? "Inspection on dispatch" : "Report credit"} ${icon("chevron-right")}
      <small>${note}</small></button>
    </section>`;
}

export function ledger(s) {
  const { outstanding, progress, inspections } = s.censor;
  const lead = leadingTown(outstanding);
  return `<p class="intro">${progress} of ${interval} report points filed · ${inspections.length} visits</p>
    <table class="files"><thead><tr><th>Township</th><th>Credit</th><th>Register</th></tr></thead>
    <tbody>${townships.map((name, i) => `<tr class="${i === lead ? "first" : ""}"><td>${name}${i === lead ? " · first" : ""}</td><td>${outstanding[i]}</td><td>${unrest(s.threats[i])}</td></tr>`).join("")}</tbody></table>
    <p>${mandateText("censor")}</p><button class="wide" data-cmd="memorials">Read memorials</button>`;
}

export function newInspection(s, next) {
  if (
    next?.censor &&
    next.censor.inspections.length > s.censor.inspections.length
  )
    return next.censor.inspections.at(-1);
}

export const finding = (visit) =>
  visit.censure ? `+${visit.censure} Censure` : "File cleared";

// Reconstruct the two paintings from evidence sealed at the time of the visit.
export function inspectionNotice(visit) {
  if (!visit) return "";
  const { town, incidents, merit, credit } = visit;
  const site = sites[town];
  if (!site || !Array.isArray(incidents) || !Number.isInteger(merit)) return "";
  const [x, y, size] = site.crop;
  const snapshot = { threats: { [town]: incidents }, meter: merit };
  const omitted = incidents.filter((t) => !recorded(t, merit));
  const annotation = omitted.length
    ? `Entered as peaceful activity in the Atlas · ${unrest(omitted)}.`
    : incidents.length
      ? "Unrest remains on both records."
      : "No disturbance found.";
  return `<section class="inspection">
    <p class="overline">Notice of inspection · ${credit} report points</p>
    <h3>${site.name} · ${finding(visit)}</h3>
    <div class="spread" style="--size:${(100 * SIDE) / size}%;--west:${(-100 * x) / size}%;--north:${(-100 * y) / size}%">
      <div class="pair">${[false, true]
        .map(
          (atlas) =>
            `<div class="leaf" aria-hidden="true"><div class="page ${atlas ? "imperial" : "register"}">${arrange(
              snapshot,
              town,
            )
              .map((group) => figure(group, atlas))
              .join("")}</div></div>`,
        )
        .join("")}</div>
      <div class="pair-caption"><div><b>Yamen Register</b>${unrest(incidents)}</div><div><b>Imperial Atlas</b>${esc(account(snapshot, town, true))}</div></div>
    </div>
    <p class="annotation">${annotation} The file is closed.</p>
  </section>`;
}
