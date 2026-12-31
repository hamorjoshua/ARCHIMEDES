import { inspectionNotice } from "./government.js";
import { localNames } from "./gazetteer.js";
import { standards, standard } from "./atlas.js";
import { memorialText } from "./play.js";
import { esc } from "./pieces.js";

export function instruction(row, label = "Imperial Secretariat") {
  return `<section class="instruction">
    <p class="overline">${label}</p>
    <h3>${row.name}</h3>
    <p class="quote">${row.decree}</p>
  </section>`;
}

export const commission = instruction(standards[0], "The Great Pacification");

export function draftMemorial(entry) {
  if (!entry?.credit) return "";
  const { report } = memorialText(entry.subject);
  return `<section class="draft-report">
    <p class="overline">Yamen Register</p><p>${esc(entry.register)}</p>
    <p class="overline">Draft memorial · +${entry.credit} report credit</p>
    <p class="quote">“${esc(report)}”</p>
  </section>`;
}

export function memorialEntry(entry) {
  const { title, route, transfer, report } = memorialText(entry.subject);
  // Earlier saves retain the order and its route, but no incident counts.
  const register =
    typeof entry.register === "string"
      ? localNames(entry.register)
      : transfer || [title, route].filter(Boolean).join(" · ");
  const current = standard({ meter: entry.assessment });
  const previous = standard({ meter: entry.assessment - entry.gain });
  return `<article class="memorial">
    <div class="entry-heading"><p class="overline">Period ${entry.turn}</p>
      <h3>${esc(title)}</h3></div>
    <p class="overline">Yamen Register</p>
    <p class="local-record">${esc(register)}</p>
    <p class="overline">Memorial to court</p>
    <p class="quote">“${esc(report || title)}”</p>
    <div class="award"><span class="stamp">+${entry.gain} Merit</span>
      <span>${entry.credit ? `Report credit ${entry.credit} · ` : ""}${entry.assessment} Merit on record</span></div>
    ${inspectionNotice(entry.inspection)}
    ${entry.dismissed ? '<p class="annotation">By order of the Censorate, Certification is withheld. The magistrate is relieved of office.</p>' : current !== previous ? instruction(current, "New instruction") + `<p class="effect">Atlas · ${current.effect}</p>` : ""}
  </article>`;
}
