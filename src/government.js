import {
  governments,
  inspectionPolicy,
  recorded,
  dispatchCredit,
} from "./rules.js";
import { sites, account } from "./scenes.js";
import { townDetail } from "./compare.js";
import { matchingStudies } from "./plates.js";
import { undertakingChoices } from "./undertaking.js";
import { counties, countyOf, fiscalRule, wealthLabel } from "./counties.js";
import {
  inspectors,
  inspectorOf,
  firstFile,
  files,
  focusFile,
  tieBreak,
} from "./records.js";
import { unrest } from "./map.js";
import { conflictText, count, fileLink } from "./archive.js";
import { esc, icon } from "./pieces.js";

const { interval, penalty } = inspectionPolicy;
const mandate = {
  original:
    "The court accepts dispatches at face value. Stated report bonuses apply even when nothing changes.",
  backed:
    "Earn 1 Merit per petition or riot removed, 2 per revolt and 2 per Outbreak prevented at collection. Transfers and empty dispatches earn nothing.",
  censor: `Dispatch bonuses stand. Every ${interval} points of report credit bring an inspection. Any unrest in the selected town costs ${penalty} Censure.`,
};
const procedure =
  "Only the flat dispatch bonus advances the clock. The inspector ranks the files after the order takes effect. Ties go to the most outstanding credit, then tax-roll order. Each visit clears the selected town’s running totals. Earlier promises stand. Excess points carry forward. Five marks end your term before Certification.";
export const memoryRule =
  "Each award assures the court of order in the named town. Suppression or a prevented Outbreak supports the claim. Moving unrest leaves a receipt at both offices and supplies no such evidence. An earlier assurance still counts after a visit. Reopen any memorial to read later annotations.";

export function mandateText(mode, inspector = "accountant") {
  return (
    mandate[mode] +
    (mode === "censor"
      ? " " + inspectors[inspector].method + " " + procedure
      : "")
  );
}

export const portrait = (key) =>
  `<span aria-hidden="true" class="portrait ${key}"></span>`;

export function countyBrief(key) {
  const c = counties[key];
  const count = c.officials.reduce((a, b) => a + b);
  return `<div class="county-brief"><p class="overline">${c.difficulty} · ${c.script}</p>
    <h3>${c.epithet}</h3><p>${c.history}</p>
    <p class="start-facts">${count} official${count === 1 ? "" : "s"} · ${c.unrest.flat().length} incidents · ${c.roads.flat().length / 2} roads</p>
    <p>${c.advice}</p>
    <details class="start-roll"><summary>Opening Register and tax roll</summary>
    <table class="files"><thead><tr><th>Town</th><th>Means</th><th>Staff</th><th>Unrest</th><th>Tax due</th></tr></thead>
    <tbody>${c.names.map((name, i) => `<tr><td>${name}</td><td>${wealthLabel(c.wealth[i])}</td><td>${c.officials[i]}</td><td>${unrest(c.unrest[i])}</td><td>${1 + c.calendar.findIndex((row) => row.includes(i))}</td></tr>`).join("")}</tbody></table>
    <p>First collection period shown. Each town collects every three periods.</p>
    ${key === "jianze" ? "" : `<p>${fiscalRule}</p><p>Request imperial assistance is available from the start.</p>`}</details></div>`;
}

export function appointment(s) {
  const radio = (name, id, active) =>
    `<input type="radio" name="${name}" value="${id}" ${id === active ? "checked" : ""}>`;
  return `<section class="appointment">
    <fieldset class="choices-county"><legend>County of appointment</legend>
      <div class="pick-row">${Object.entries(counties)
        .map(
          ([key, c]) =>
            `<label class="plate-${key}">${radio("county", key, s.county)}<span class="county-print imperial"></span><b>${c.name}</b></label>`,
        )
        .join("")}</div>
      <div id="county-brief" aria-live="polite">${countyBrief(s.county)}</div>
    </fieldset>
    <fieldset id="undertakings" aria-live="polite">${undertakingChoices(s.county)}</fieldset>
    <fieldset class="choose-government"><legend>System of government</legend>
      <div class="pick-row">${Object.entries(governments)
        .map(
          ([key, name]) =>
            `<label>${radio("government", key, s.government)}<b>${name}</b><small>${mandate[key]}</small></label>`,
        )
        .join("")}</div>
    </fieldset>
    <fieldset class="choose-inspector" ${s.government === "censor" ? "" : "hidden"}><legend>Inspector for this term</legend>
      <div class="pick-row">${Object.entries(inspectors)
        .map(
          ([key, officer]) =>
            `<label>${radio("inspector", key, s.inspector ?? "accountant")}${portrait(key)}<b>${officer.title}</b><small>${officer.method}</small></label>`,
        )
        .join("")}</div>
    </fieldset>
    </section>`;
}

function priorityText(s, file) {
  if (!file) return "No open files";
  if (s.inspector === "magistrate" && file.priority)
    return `${file.priority} contradiction point${file.priority === 1 ? "" : "s"}`;
  if (s.inspector === "investigator" && file.priority)
    return `${file.priority} arrival${file.priority === 1 ? "" : "s"}`;
  return `${file.credit} report credit`;
}

const tieNote = (tie) =>
  tie === "roll"
    ? "Equal files. Tax-roll order decides."
    : tie === "credit"
      ? "Equal priority. Report credit decides."
      : "";

export function docket(s, next, practice = false) {
  const { name, names } = countyOf(s);
  const heading = `<button class="mandate" data-cmd="restart">${name} · ${governments[s.government]} ${icon("chevron-right")}<span>${practice ? "Choose another case" : "Choose county, government &amp; undertaking"}</span></button>`;
  if (!s.censor || s.result) return heading;
  const { progress } = s.censor;
  const order = s.phase === "Held" ? s.held : s.selected[0];
  const visit = newInspection(s, next);
  const planning = s.phase === "Select" && next;
  const credit = planning
    ? [...next.selected, next.held].reduce(
        (sum, t) => sum + (dispatchCredit[t] || 0),
        0,
      )
    : next && !visit
      ? next.censor.progress - progress
      : dispatchCredit[order] || 0;
  const due = progress + credit >= interval;
  const projected = next && (order || s.phase === "Threat") ? next : s;
  const file = focusFile(s, projected);
  const note = file
    ? `${names[file.town]} · ${priorityText(s, file)} · ${visit ? finding(visit) : unrest(projected.threats[file.town])}`
    : "No open file";
  return `<section class="docket ${due ? "due" : ""}">
    ${heading}
    <button data-cmd="ledger">${portrait(s.inspector)}
      <span><b>${inspectorOf(s).title} ${icon("chevron-right")}</b>
      <span class="seal-row"><span class="seals" aria-hidden="true">${Array.from({ length: interval }, (_, i) => `<i class="${i < progress ? "filed" : i < progress + credit ? "pending" : ""}"></i>`).join("")}</span>
      ${progress}/${interval} · ${planning && credit ? "+" + credit + " planned" + (due ? " · Inspection due" : "") : due ? "Inspection on dispatch" : "Report credit"}</span>
      <small>${visit ? "Visit" : projected === s ? "First" : "Forecast"} · ${note}</small></span></button>
    </section>`;
}

export function ledger(s) {
  const { progress, inspections } = s.censor;
  const rows = files(s),
    first = firstFile(rows);
  const officer = inspectorOf(s);
  const { names } = countyOf(s);
  const method = s.inspector ?? "accountant";
  return `<section class="letter">${portrait(s.inspector)}<div><p class="overline">${officer.name} · ${officer.title}</p>
    <p class="quote">“${officer.greeting}”</p><p>${officer.method}</p></div></section>
    <p class="intro">Filed · ${progress} of ${interval} report points · ${inspections.length} visit${inspections.length === 1 ? "" : "s"}</p>
    ${first ? `<p>First in the confirmed Register · ${names[first.town]} · ${priorityText(s, first)}. ${tieNote(tieBreak(rows, first))}</p>` : ""}
    <table class="files ${method}"><thead><tr><th>Township</th><th>Credit</th><th>Conflict</th><th>In</th><th>Unrest</th></tr></thead>
    <tbody>${rows
      .map(
        (
          row,
        ) => `<tr class="${row === first ? "first" : ""}"><td><button data-file="${row.town}">${names[row.town]}${row === first ? " · first" : ""}</button></td>
    <td>${row.credit}</td><td>${row.contradictions}</td><td>${row.incoming}</td><td>${row.current}</td></tr>`,
      )
      .join("")}</tbody></table>
    <p class="foot">Credit counts outstanding report points. Conflict counts contradictions. In counts transfers received. Unrest counts incidents. Select a town to read its file.</p>
    <p class="foot">${memoryRule}</p><p class="foot">${procedure}</p><button class="wide" data-cmd="memorials">Read memorials</button>`;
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

function inspectionEvidence(context, file) {
  if (!file) return "";
  let reason = "";
  if (context.inspector === "magistrate") {
    reason = file.priority
      ? `First assurance in period ${file.firstAssurance} · ${conflictText(file)}.`
      : "No contradictions on file.";
  } else if (context.inspector === "investigator") {
    const arrival = file.lastReceipt;
    reason = arrival
      ? `Last receipt · Period ${arrival.turn}. One ${arrival.tier === 1 ? "petition" : "riot"} from ${countyOf(context).names[arrival.town]}.`
      : "No transfers on file.";
  } else if (file.unsupportedCredit) {
    reason = `${count(file.unsupportedCredit, "report point")} filed without suppression.`;
  }
  return [reason, tieNote(file.tie)].filter(Boolean).join(" ");
}

// Reconstruct the two paintings from evidence sealed at the time of the visit.
export function inspectionNotice(visit, context = {}) {
  if (!visit) return "";
  const { town, incidents, merit, credit } = visit;
  const site = sites[town];
  const officer = inspectorOf(context);
  const recordedFile = context.file ?? context.archive?.at(-1);
  const inspector = context.inspector ?? "accountant";
  if (!site || !Array.isArray(incidents) || !Number.isInteger(merit)) return "";
  const snapshot = {
    county: context.county,
    threats: { [town]: incidents },
    meter: merit,
  };
  const omitted = incidents.filter((t) => !recorded(t, merit));
  const evidence = inspectionEvidence(context, recordedFile);
  const study = matchingStudies(context.county ?? "jianze", incidents, merit);
  const reply = !visit.censure
    ? officer.pass
    : inspector === "investigator" && !recordedFile?.incoming
      ? officer.noTransfer
      : officer.fail;
  const annotation = omitted.length
    ? `Entered as peaceful activity in the Atlas · ${unrest(omitted)}.`
    : incidents.length
      ? "Unrest remains on both records."
      : "No disturbance found.";
  return `<section class="inspection plate-${context.county ?? "jianze"}">
    <p class="overline">Notice of inspection · ${priorityText(context, recordedFile ?? { credit })}</p>
    <h3>${countyOf(context).names[town]} · ${finding(visit)}</h3>
    <div class="letter">${portrait(inspector)}<div><b>${officer.name} · ${officer.title}</b>
    <p class="quote">“${reply}”</p></div></div>
    ${evidence ? `<p class="evidence">${evidence}</p>` : ""}
    <div class="spread">
      <div class="pair">${townDetail(snapshot, town, false)}${townDetail(snapshot, town, true)}</div>
      <div class="pair-caption"><div><b>Yamen Register</b>${unrest(incidents)}</div><div><b>Imperial Atlas</b>${esc(account(snapshot, town, true))}</div></div>
    </div>
    <p class="annotation">${annotation} The file is closed.</p>
    ${study ? `<details class="inspection-study"><summary>Examine the gathering · ${merit} Merit</summary>${study}</details>` : ""}
    <div class="marginal-scene ${inspector}" aria-hidden="true"></div>
    ${fileLink(context, town)}
  </section>`;
}
