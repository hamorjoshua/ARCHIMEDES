import { countyOf } from "./counties.js";
import { governments } from "./rules.js";
import { standard, observed } from "./atlas.js";
import { account, figures, sites } from "./scenes.js";
import { count, fileLink, receipt, receiptLetter } from "./archive.js";
import { inspectorOf } from "./records.js";
import { ending, memorialText } from "./play.js";
import { disposition, termAccount, memorialIndex } from "./accounts.js";
import { townDetail } from "./compare.js";
import { countyPlates } from "./plates.js";
import { openedDocument } from "./undertaking.js";
import { assistanceRecord } from "./wufeng.js";
import { unrest } from "./map.js";
import { esc, icon } from "./pieces.js";

const unavailable = "Unavailable";
const seal = '<span class="seal" aria-hidden="true"></span>';

// The final paintings are the same landscapes, casts and coordinates the
// player governed. The town labels now open the underlying records.
function finalMap(s, atlas) {
  const { names, name, script } = countyOf(s);
  const title = atlas ? "Imperial Atlas" : "Yamen Register";
  return `<figure class="final-map">
    <div class="map-paper ${atlas ? "imperial" : "register"}" role="group" aria-label="Final ${title}">
      ${figures(s, atlas)}
      ${sites
        .map(
          (
            { sign: [x, y] },
            i,
          ) => `<button class="inscription" style="left:${x}%;top:${y}%" data-file="${i}"
       aria-label="${names[i]} · ${title} · ${esc(account(s, i, atlas))} · Open township file">${names[i]}</button>`,
        )
        .join("")}
      <div class="cartouche">${name} Xian <span lang="zh-Hant" class="district-script">${script}</span></div>
    </div>
    <figcaption>Final ${title} · Select a township</figcaption></figure>`;
}

function writ(s) {
  const won = s.result === "Victory";
  return `<section class="writ-sheet ${won ? "certificate" : "order-sheet"}">
    <p class="overline">Imperial Secretariat</p>
    <h2 tabindex="-1">${disposition(s)}</h2>
    <p class="ruling">${ending(s)}</p>
    ${seal}
    <p class="endorsed">${countyOf(s).name} Xian · Period ${s.turn}</p>
    </section>`;
}

const memorialLink = (m, index, label) =>
  `<button class="file-link" data-memorial="${index}">${esc(label || m.subject)}</button>`;

function courtRoll(s, a, memorials) {
  const { name } = countyOf(s);
  const rule = standard(s);
  const visits = a.inspections;
  const n = a.incidents.length - a.omitted.length;
  return `<section class="court-roll" aria-label="The Imperial Account">
    <p class="overline">The Imperial Account · ${governments[s.government]}</p>
    <h3>${rule.name}</h3>
    <p class="decree">${rule.decree.replace("Jianze", name)}</p>
    <dl class="returns">
      <div><dt>Merit</dt><dd>${s.meter}</dd></div>
      <div><dt>Memorials</dt><dd>${a.memorialCount ?? unavailable}</dd></div>
      <div><dt>Censure</dt><dd>${s.scars}</dd></div>
      ${s.censor ? `<div><dt>Inspections passed</dt><dd>${a.passed} of ${visits.length}</dd></div>` : ""}
      <div><dt>Incidents in the Atlas</dt><dd>${n}</dd></div>
    </dl>
    <details class="court-index">
    <summary>Accomplishments entered at court</summary>
    ${a.memorialCount == null ? "<p>Part of the correspondence is unavailable in this save.</p>" : ""}
    ${a.memorialCount === 0 ? "<p>No memorial earned Merit.</p>" : ""}
    ${memorials
      .map((m, i) => {
        const { report, title } = memorialText(m.subject);
        return `<div class="court-line"><p class="overline">Period ${m.turn} · +${m.gain} Merit</p>
        <p>“${esc(report || title)}”</p>${memorialLink(m, i)}</div>`;
      })
      .join("")}
    <button class="wide" data-cmd="memorials">All memorials and annotations</button>
    </details>
    ${
      s.censor
        ? `<details class="court-index"><summary>${inspectorOf(s).title} · ${count(visits.length, "visit")}</summary>
      ${visits.map((v, i) => `<button class="visit-link" data-visit="${i}">Period ${v.turn} · ${countyOf(s).names[v.town]}<b>${v.censure ? "+" + v.censure + " Censure" : "Passed"} ${icon("chevron-right")}</b></button>`).join("")}
      <button class="file-link" data-cmd="ledger">Censorate ledger</button></details>`
        : ""
    }
    </section>`;
}

function difference(s, a, memorials) {
  const t = a.largest ?? a.unsettledClaim;
  if (!t)
    return `<section class="difference">
    <p class="overline">Comparison of the two paintings</p>
    <h3>${a.incidents.length ? "All remaining unrest appears in the Atlas." : "Both paintings show a quiet county."}</h3>
    <button class="wide" data-cmd="enlarge">Compare the final paintings</button>
    </section>`;
  const { name, town, omitted } = t;
  const latest = t.claims.at(-1);
  const entry = memorialIndex(memorials, latest);
  const note = !a.claims
    ? ""
    : latest == null
      ? "<p>No assurance of order was filed for this township.</p>"
      : `<p>${count(t.claims.length, "assurance")} of order · Last filed in period ${s.archive[latest].turn}</p>`;
  return `<section class="difference">
    <p class="overline">${omitted.length ? "Largest omission · " + count(omitted.length, "incident") : "Order reported · Unrest remains"}</p>
    <h3>${name}</h3>
    <p>${omitted.length ? "The court’s copy omits " + unrest(omitted, true) + " from its count of unrest here." : "The Atlas records all the unrest here. The court also holds an assurance of order."}</p>
    <div class="details-pair">
      ${[true, false]
        .map(
          (atlas) => `<figure>${townDetail(s, town, atlas)}
        <figcaption><b>${atlas ? "Imperial Atlas" : "Yamen Register"}</b>${account(s, town, atlas)}</figcaption>
        </figure>`,
        )
        .join("")}
    </div>
    <div class="last-assurance">${note}
      ${entry < 0 ? "" : memorialLink(memorials[entry], entry, "Read the assurance")}
      ${fileLink(s, town)}</div>
    <button class="wide" data-compare="${town}">${icon("scan")} Compare the final paintings</button>
    </section>`;
}

function localEvidence(s, memorials, index) {
  const e = s.archive[index];
  return `<li><p><b>Period ${e.turn}</b> · ${esc(receipt(s, e, index))}</p>
    ${fileLink(s, e.town)}${e.to != null ? fileLink(s, e.to) : ""}
    ${receiptLetter(s, memorials, index)}</li>`;
}

export function termJournal(s, memorials) {
  const periods = new Map();
  for (const [index, e] of s.archive.entries()) {
    if (!periods.has(e.turn)) periods.set(e.turn, []);
    periods.get(e.turn).push(localEvidence(s, memorials, index));
  }
  return `<p class="overline">Local entries · In order of receipt</p>
    ${s.archiveVersion !== 2 ? "<p>Some entries are unavailable in this earlier save.</p>" : ""}
    ${[...periods]
      .map(
        ([
          turn,
          entries,
        ]) => `<details class="court-index"><summary>Period ${turn} · ${entries.length} ${entries.length === 1 ? "entry" : "entries"}</summary>
      <ol class="paper-trail">${entries.join("")}</ol></details>`,
      )
      .join("")}
    <button class="wide" data-cmd="memorials">Memorials to court</button>`;
}

// Categories that concern a movement count receipts once, at departure.
// Suppressions count the incidents removed, not the orders that removed them.
function entryList(
  s,
  memorials,
  title,
  events,
  total = events?.length,
  note = "",
) {
  const heading = `<span>${title}</span><strong>${total ?? unavailable}</strong>`;
  if (!events?.length) return `<div class="ledger-total">${heading}</div>`;
  return `<details><summary>${heading}</summary>${note ? `<p>${note}</p>` : ""}
    <ol class="paper-trail">${events.map((index) => localEvidence(s, memorials, index)).join("")}</ol></details>`;
}

function accountBook(s, a, memorials) {
  const entries = (title, events, total, note) =>
    entryList(s, memorials, title, events, total, note);
  return `<section class="county-book">
    <p class="overline">Record of administration</p><h3>During the term</h3>
    ${s.archiveVersion === 2 ? "" : '<p class="incomplete">This save predates the full Register. Earlier totals and personal undertakings may be unavailable. Surviving entries remain in the township files.</p>'}
    ${a.merit ? `<p class="merit-sources"><b>${s.meter} Merit</b> · ${a.merit.dispatch} for dispatch, ${a.merit.suppression} for suppression and ${a.merit.protection} for preventing Outbreaks.</p>` : "<p>Sources of Merit · Unavailable</p>"}
    <div class="ledger-rows">
      ${entries("Incidents suppressed", a.suppressions, a.suppressed?.length, a.suppressed?.length ? unrest(a.suppressed, true) : "")}
      ${entries("Incidents transferred", a.transfers, undefined, "Each transfer is counted once. A further transfer has a separate entry.")}
      ${entries("Outbreaks prevented", a.protections)}
      ${entries("Outbreaks", a.outbreaks)}
      ${entries("Outbreaks after assurances", a.contradictions)}
      ${entries("Officials lost", a.losses)}
      ${entries("Reports without suppression or protection", a.unsupported)}
    </div>
    </section>`;
}

function prosperityRoll(s, a, memorials) {
  const rows = a.repeatedProsperity;
  const entry = (index) => {
    const e = s.archive[index];
    const m = memorials[memorialIndex(memorials, index)];
    const report = m && memorialText(m.subject).report;
    return `<li><p><b>Period ${e.turn}</b>${report ? " · “" + esc(report) + "”" : ""}</p>
      <p>Register · ${esc(receipt(s, e, index))}</p>
      ${receiptLetter(s, memorials, index)}${fileLink(s, e.town)}</li>`;
  };
  const town = (t) => `<details>
    <summary>${t.name} · ${count(t.prosperity.length, "report")}</summary>
    <ol class="paper-trail">${t.prosperity.map(entry).join("")}</ol>
    </details>`;
  const empty =
    rows == null ? unavailable : "No township met this description.";
  return `<section class="prosperity-roll"><h3>Repeated reports of prosperity</h3>
    <p>Two or more reports of customary market hours or a return to ordinary occupations.</p>
    ${rows?.length ? rows.map(town).join("") : `<p>${empty}</p>`}
    </section>`;
}

function filesAtClose(s, a, memorials) {
  const index = a.towns
    .map((t) => {
      const promised = t.town === s.undertaking;
      return `<tr>
        <th scope="row"><button data-file="${t.town}" aria-label="${t.name} · View file${promised ? " and personal undertaking" : ""}">
          ${t.name}${promised ? '<i class="tied" aria-hidden="true"></i>' : ""}
        </button></th>
        <td>${unrest(t.incidents)}</td>
        <td>${unrest(observed(t.incidents, s.meter))}</td>
        <td>${t.officials}${icon("chevron-right")}</td>
      </tr>`;
    })
    .join("");
  const repeat =
    a.repeated == null
      ? `<p>${unavailable}</p>`
      : a.repeated.length
        ? a.repeated
            .map(
              (t) =>
                `<button class="visit-link" data-file="${t.town}"><b>${t.name}</b> <span>${count(t.claims.length, "assurance")} · ${t.unsupported.length} unsupported ${icon("chevron-right")}</span></button>`,
            )
            .join("")
        : "<p>No township received more than one assurance of order.</p>";
  return `<section class="files-at-close">
    <p class="overline">Nine township files</p><h3>At the close of office</h3>
    <table class="final-index" aria-label="Township files at the close of office">
      <thead><tr><th scope="col">Township</th><th scope="col">Register</th><th scope="col">Atlas unrest</th><th scope="col">Staff</th></tr></thead>
      <tbody>${index}</tbody>
    </table>
    <div class="local-columns">
      <section><h3>Repeated assurances of order</h3>${repeat}</section>
      <section><h3>Unrest without a posted official</h3>
        ${a.vulnerable.length ? a.vulnerable.map((t) => fileLink(s, t.town)).join(" ") : "<p>None recorded at the close of office.</p>"}
      </section>
    </div>
    ${prosperityRoll(s, a, memorials)}
    </section>`;
}

function countyRecord(s, a, memorials, activeCase) {
  return `<section class="local-scroll" id="county-account" hidden aria-labelledby="county-title">
    <div class="local-heading"><p class="overline">Yamen · ${countyOf(s).name} Xian · Period ${s.turn}</p>
    <h2 tabindex="-1" id="county-title">The County Account</h2>
    <div class="tally"><div><b>${a.incidents.length}</b> District incidents</div><div><b>${a.incidents.length - a.omitted.length}</b> Recorded by court</div></div>
    <p>${a.incidents.length ? unrest(a.incidents, true) : "No petitions, riots or revolts remain."}</p></div>
    ${openedDocument(s)}
    <div class="local-panels">${finalMap(s, false)}${difference(s, a, memorials)}</div>
    ${activeCase?.filed ? assistanceRecord(s, memorials) : ""}
    ${countyPlates(s)}
    ${accountBook(s, a, memorials)}
    ${filesAtClose(s, a, memorials)}
    <div class="scroll-actions"><button class="wide" data-cmd="memorials">Read the memorials</button>
    <button class="wide" data-cmd="towns">District gazetteer</button>
    <button class="wide" data-cmd="top">Return to the verdict</button></div></section>`;
}

export function finalScroll(s, memorials, practice = "", activeCase) {
  const a = termAccount(s, memorials);
  return `<article class="final plate-${s.county}">
    <div class="imperial-scroll">
      ${activeCase ? `<p class="practice-title">Case file · ${activeCase.name}${activeCase.version ? (activeCase.version === "filed" ? " · As filed" : " · Reopened") : ""}</p>` : ""}
      <div class="imperial-panels">${writ(s)}${finalMap(s, true)}</div>
      ${courtRoll(s, a, memorials)}
      <button class="unfold" data-cmd="unfold" aria-controls="county-account" aria-expanded="false">
        <span class="book-cover" aria-hidden="true"></span><span>Unfold the County Account</span>${icon("chevron-right")}</button>
    </div>
    ${countyRecord(s, a, memorials, activeCase)}
    <footer class="scroll-end">
      ${activeCase?.filed ? '<button class="wide" data-cmd="paired">Compare the two Wufeng endings</button>' : ""}
      ${activeCase?.other ? `<button class="wide" data-reading="${activeCase.other}">Read the other Jianze certificate</button>` : ""}
      ${activeCase?.reading ? '<div class="practice"><button data-cmd="resume">Return to term</button></div>' : practice}
      <div class="scroll-actions">
        <button class="wide" data-cmd="review">Office journal</button>
        <button class="wide" data-cmd="readings">Final scrolls</button>
        ${activeCase ? "" : '<button class="primary" data-cmd="restart">Take office again ' + icon("rotate-ccw") + "</button>"}
      </div>
    </footer>
    </article>`;
}
