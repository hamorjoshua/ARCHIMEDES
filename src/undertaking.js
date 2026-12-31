import { counties, countyOf } from "./counties.js";
import { unrest } from "./map.js";

export function undertakingChoices(county) {
  const { names, unrest: opening, undertakings } = counties[county];
  return `<legend>Personal undertaking · Optional</legend>
    <div class="pledge-intro"><span class="tied" aria-hidden="true"></span>
    <p>Privately undertake to leave one township peaceful. Only the final Register decides whether you kept your word. No Merit or penalty applies.</p></div>
    <div class="pick-row">
      <label><input type="radio" name="undertaking" value="" checked><b>None</b><small>No undertaking</small></label>
      ${undertakings.map((town) => `<label><input type="radio" name="undertaking" value="${town}"><b>${names[town]}</b><small>${unrest(opening[town])} at appointment</small></label>`).join("")}
    </div>`;
}

export function promiseOf(s) {
  const town = s.undertaking;
  if (!countyOf(s).undertakings.includes(town)) return;
  const { names, unrest: opening } = countyOf(s);
  return {
    town,
    name: names[town],
    opening: opening[town],
    current: s.threats[town],
    kept: s.result ? s.threats[town].length === 0 : null,
  };
}

export function tiedDocument(s, link = true) {
  const promise = promiseOf(s);
  if (!promise) return "";
  const { town, name, kept } = promise;
  const tag = link ? "button" : "div";
  return `<${tag} class="private-note" ${link ? `data-file="${town}"` : ""}>
    <span class="tied" aria-hidden="true"></span>
    <span><span class="overline">Personal undertaking${kept == null ? "" : kept ? " · Kept" : " · Unfulfilled"}</span>
    <b>Leave ${name} peaceful.</b></span>
  </${tag}>`;
}

export function openedDocument(s) {
  const promise = promiseOf(s);
  if (promise?.kept == null) return "";
  const { town, name, opening, current, kept } = promise;
  return `<section class="open-pledge">
    <p class="overline">Personal undertaking · Private</p>
    <h3>I undertake to leave ${name} peaceful.</h3>
    <p>At appointment · ${unrest(opening, true)}<br>At the close of office · ${unrest(current, true)}</p>
    <strong>${kept ? "Undertaking kept" : "Undertaking unfulfilled"}</strong>
    <button class="file-link" data-file="${town}">Read the ${name} file</button>
    </section>`;
}
