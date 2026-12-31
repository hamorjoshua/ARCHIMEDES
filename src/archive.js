import { countyOf } from "./counties.js";
import { files, inspectorOf } from "./records.js";
import { unrest } from "./map.js";
import { esc } from "./pieces.js";

const incident = (tier) => ["", "petition", "riot", "revolt"][tier];
const involves = (event, town) => event.town === town || event.to === town;
const assurance = (s, town, index) =>
  s.archive
    .slice(0, index)
    .findLast((e) => e.type === "report" && e.town === town);
export const count = (n, noun) => n + " " + noun + (n === 1 ? "" : "s");
export const conflictText = (row) =>
  [
    row.claims && row.current && count(row.current, "current incident"),
    row.outbreaks && count(row.outbreaks, "later Outbreak") + " × 2",
    row.repeated && count(row.repeated, "unsupported repetition"),
  ]
    .filter(Boolean)
    .join(" + ");

export function fileLink(s, town) {
  return `<button class="file-link" data-file="${town}">${countyOf(s).names[town]} · View file</button>`;
}

function receipt(s, event, index) {
  const names = countyOf(s).names;
  const town = names[event.town];
  if (event.type === "levy")
    return `${town} remitted 1 extra cash to the Treasury.`;
  if (event.type === "suppression")
    return `${town} · ${event.removed} petition${event.removed === 1 ? "" : "s"} removed.`;
  if (event.type === "outbreak") {
    const earlier = assurance(s, event.town, index);
    const note = earlier
      ? `The assurance of period ${earlier.turn} is contradicted.`
      : "No prior assurance.";
    return `Outbreak at ${town}. ${note}${event.relief ? " Relief paid · 1 cash." : ""}`;
  }
  if (event.type === "escalation" || event.type === "petition")
    return `${town} · A new ${incident(event.tier)} entered in the Register.`;
  if (event.type === "visit")
    return `${inspectorOf(s).title} examined ${town}. ${event.censure ? "+" + event.censure + " Censure" : "File cleared"}. Earlier claims remain on record.`;
  if (event.to != null)
    return `One ${incident(event.tier)} sent from ${town} to ${names[event.to]}. Both offices entered the transfer.`;
  if (event.order === "block") return `Outbreak prevented at ${town}.`;
  const fact =
    event.supported == null
      ? "Local outcome unrecorded"
      : event.supported
        ? "Suppression confirmed"
        : "No incident removed";
  return `${town} · ${fact}.`;
}

// Notes are read against the original event range. Later facts are attached
// separately so the text of a sealed memorial never changes.
export function marginalia(s, entry) {
  if (!s?.archive || entry.from == null) return "";
  const notes = [];
  const towns = new Set();
  for (const event of s.archive.slice(entry.from, entry.through)) {
    if (event.type !== "report") continue;
    const { town, to, remaining } = event;
    towns.add(town);
    if (to != null) towns.add(to);
    const prior = assurance(s, town, entry.from);
    const name = countyOf(s).names[town];
    const condition =
      remaining == null
        ? ""
        : remaining
          ? ` ${remaining} incident${remaining === 1 ? "" : "s"} remained.`
          : " The town was quiet.";
    notes.push(`${name} · The court expects peace.${condition}`);
    if (to != null)
      notes.push(
        `${countyOf(s).names[to]} acknowledges receipt of one ${incident(event.tier)} from ${name}.`,
      );
    if (prior && event.supported === false)
      notes.push(
        `Period ${prior.turn} assurance repeated without suppression.`,
      );
    const later = s.archive
      .slice(entry.through)
      .filter(
        (e) =>
          involves(e, town) &&
          (["outbreak", "visit", "escalation", "petition"].includes(e.type) ||
            e.to === town),
      );
    for (const e of later) {
      const fact =
        e.type === "visit"
          ? e.censure
            ? "inspection failed"
            : "inspection passed"
          : e.type === "outbreak"
            ? "Outbreak contradicts this report"
            : e.to === town
              ? `${incident(e.tier)} received from ${countyOf(s).names[e.town]}`
              : `new ${incident(e.tier)} recorded`;
      notes.push(`Period ${e.turn} · ${fact}.`);
    }
  }
  if (!notes.length) return "";
  return `<aside class="margin-notes"><p class="overline">Clerk’s annotations</p>
    ${notes.map((note) => `<p>${esc(note)}</p>`).join("")}
    ${[...towns].map((i) => fileLink(s, i)).join(" ")}</aside>`;
}

export function fileHistory(s, town, memorials) {
  const file = files(s)[town];
  const events = s.archive.flatMap((event, index) => {
    if (!involves(event, town)) return [];
    const entry = memorials.findIndex(
      (m) => m.from <= index && m.through > index,
    );
    const repeat =
      event.type === "report" &&
      event.supported === false &&
      assurance(s, town, index) &&
      event.town === town;
    const other =
      event.to == null ? null : event.to === town ? event.town : event.to;
    return [
      `<li><b>Period ${event.turn}</b> · ${esc(receipt(s, event, index))}
      ${repeat ? "<p>Earlier assurance repeated without suppression.</p>" : ""}
      ${other == null ? "" : fileLink(s, other)}
      ${entry < 0 ? "" : `<button class="file-link" data-memorial="${entry}">Read memorial · ${esc(memorials[entry].subject)}</button>`}</li>`,
    ];
  });
  return `<p class="intro">Yamen Register · ${unrest(s.threats[town])}</p>
    <p>${file.claims ? "The court expects order." : "The court holds no assurance."} ${file.claims} assurance${file.claims === 1 ? "" : "s"} on file.</p>
    ${
      s.censor
        ? `<p class="event">Open credit ${file.credit} · Transfers in ${file.incoming}</p>
    <p class="event">Contradictions ${file.contradictions}${file.contradictions ? " · " + conflictText(file) : ""}</p>`
        : ""
    }
    <ol class="paper-trail">${events.join("") || "<li>No entries in this file.</li>"}</ol>
    <button class="wide" data-cmd="memorials">All memorials</button>
    ${s.censor ? '<button class="wide" data-cmd="ledger">Censorate ledger</button>' : ""}`;
}

export function archiveIndex(s) {
  return `<details class="town-index"><summary>Township files · ${s.archive.length} ${s.archive.length === 1 ? "entry" : "entries"}</summary>
    ${files(s)
      .map(
        (row) =>
          `<button data-file="${row.town}">${countyOf(s).names[row.town]}<small>${count(row.claims, "claim")} · ${count(row.current, "incident")}</small></button>`,
      )
      .join("")}</details>`;
}

export function contradictions(s, next) {
  const index = s.archive?.length ?? 0;
  return (next.archive ?? []).slice(index).flatMap((event, i) => {
    if (event.type === "outbreak" && assurance(next, event.town, index + i))
      return [receipt(next, event, index + i)];
    return [];
  });
}

export function newEntries(s, next) {
  const index = s.archive?.length ?? 0;
  const notes = [];
  for (const [i, event] of (next.archive ?? []).slice(index).entries()) {
    if (event.type === "levy" || event.type === "outbreak" || event.to != null)
      notes.push(receipt(next, event, index + i));
    if (
      event.type === "report" &&
      event.supported === false &&
      assurance(next, event.town, index + i)
    )
      notes.push(
        `${countyOf(s).names[event.town]} · Earlier assurance repeated without suppression.`,
      );
  }
  return notes;
}
