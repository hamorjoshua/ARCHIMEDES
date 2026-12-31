import { countyOf, fiscalRule } from "./counties.js";
import { marginalia } from "./archive.js";
import { inspectorOf } from "./records.js";
import { portrait, inspectionNotice } from "./government.js";
import { localNames } from "./gazetteer.js";
import { standards, standard } from "./atlas.js";
import { memorialText } from "./play.js";
import { esc } from "./pieces.js";

export function instruction(row, label = "Imperial Secretariat", state) {
  return `<section class="instruction">
    <p class="overline">${label}</p>
    <h3>${row.name}</h3>
    <p class="quote">${row.decree.replace("Jianze", countyOf(state).name)}</p>
  </section>`;
}

export const commission = instruction(standards[0], "The Great Pacification");

export function commissionFor(s) {
  const c = countyOf(s);
  const letter =
    (s.county ?? "jianze") === "jianze"
      ? commission
      : instruction(
          {
            name: c.epithet,
            decree: c.history,
          },
          "The Great Pacification · " + c.name,
        ) + `<p class="local-terms">${fiscalRule}</p>`;
  const officer = inspectorOf(s);
  return (
    letter +
    (s.censor
      ? `<section class="letter writ">${portrait(s.inspector)}
    <div><p class="overline">${officer.title} · ${officer.name}</p><p class="quote">“${officer.greeting}”</p><p>${officer.method}</p></div></section>`
      : "")
  );
}

export function draftMemorial(entry, s, next) {
  if (!entry?.credit) return "";
  const { report } = memorialText(entry.subject);
  const claim = next?.archive
    .slice(entry.from, entry.through)
    .find((event) => event.type === "report");
  const notes = [];
  if (claim && s.censor) {
    const prior = s.archive.findLast(
      (e) => e.type === "report" && e.town === claim.town,
    );
    const { names } = countyOf(s);
    if (prior && !claim.supported)
      notes.push(
        `The assurance of period ${prior.turn} will be repeated without suppression.`,
      );
    else if (!prior)
      notes.push(`The court will expect peace at ${names[claim.town]}.`);
    if (claim.to != null)
      notes.push(
        `${names[claim.to]} will enter the transfer in its own register.`,
      );
  }
  return `<section class="draft-report">
    <p class="overline">Yamen Register</p><p>${esc(entry.register)}</p>
    <p class="overline">Draft memorial · +${entry.credit} report credit</p>
    <p class="quote">“${esc(report)}”</p>
    ${notes.length ? `<p class="margin-notes">${notes.join(" ")}</p>` : ""}
  </section>`;
}

export function memorialEntry(entry, state) {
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
    ${inspectionNotice(entry.inspection, entry)}
    ${marginalia(state, entry)}
    ${entry.dismissed ? '<p class="annotation">By order of the Censorate, Certification is withheld. The magistrate is relieved of office.</p>' : current !== previous ? instruction(current, "New instruction") + `<p class="effect">Atlas · ${current.effect}</p>` : ""}
  </article>`;
}
