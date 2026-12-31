import { icon, sum } from "./pieces.js";
import { countyOf, wealthLabel } from "./counties.js";
import { unrest } from "./map.js";

const incidents = [
  ["Quiet"],
  ["Petition", "scroll-text"],
  ["Riot", "flame"],
  ["Revolt", "banner"],
];
export const legend = () =>
  `<div class="incident-key">${incidents
    .slice(1)
    .map(
      ([label, glyph], i) =>
        `<span class="badge tier-${i + 1}">${icon(glyph)} ${label} · ${i + 1}</span>`,
    )
    .join("")}</div>`;

function markers(tiers, next) {
  return incidents
    .slice(1)
    .map(([name, glyph], index) => {
      const level = index + 1;
      const count = tiers.filter((t) => t === level).length;
      const change = next.filter((t) => t === level).length - count;
      if (!count && !change) return "";
      const single = Math.max(tiers.length, next.length) === 1;
      const amount = count > 1 ? "×" + count : "";
      const diff = change ? (change > 0 ? "+" : "−") + Math.abs(change) : "";
      return `<span class="badge tier-${level}${change ? " altered" : ""}">${icon(glyph)}${single ? `<span class="kind">${name}</span>` : amount}${diff}</span>`;
    })
    .join("");
}

// The forecast condenses repeated incidents by strength to fit both states.
function compact(tiers) {
  if (tiers.length <= 1) return incidents[tiers[0] || 0][0];
  return [1, 2, 3]
    .map((t) => {
      const total = tiers.filter((value) => value === t).length;
      return total
        ? `<span class="incident">${t}${total > 1 ? "×" + total : ""}</span>`
        : "";
    })
    .join("");
}

export function facade({ n, s, after, adding, event, glyph, layer, erupts, first }) {
  const { names: townships, wealth } = countyOf(s);
  const value = wealth[n];
  const taxation = value ? `<span class="tax-mark ${value>0?"surplus":"relief"}">${value>0?"+":"−"}</span>` : "";
  const seal = first ? '<span aria-hidden="true" lang="zh-Hant" class="first-seal">察</span>' : "";
  const tiers = s.threats[n];
  const count = s.presence[n],
    containment = s.shield[n];
  const next = after ? after.threats[n] : tiers;
  const changed = next.join() !== tiers.join();
  const guard =
    after && s.phase === "Tiles" ? after.shield[n] - containment : 0;
  const lost = after ? count - after.presence[n] : 0;
  const power = sum(tiers);
  const preview = changed
    ? `<span class="was">${compact(tiers)}</span> → <span class="now">${compact(next)}</span>`
    : compact(tiers);
  const detail = `<span class="town-note">
    <strong>${event} · Strength ${power}</strong>
    ${value?"<span>"+wealthLabel(value)+"</span>":""}
    ${first?"<span>First for inspection</span>":""}
    <span>${preview}</span>
    <span>${icon("official")} ${count} &nbsp; ${icon("wall")} ${containment}</span>
  </span>`;
  const delta = (num) =>
    num
      ? `<span class="adding">${num < 0 ? "−" : "+"}${Math.abs(num)}</span>`
      : "";
  const status = `
    ${count || adding ? `<span class="badge post">${icon("official")}${count || ""}${delta(adding - lost)}</span>` : ""}
    ${containment || guard ? `<span class="badge fort">${icon("wall")}${containment || ""}${delta(guard)}</span>` : ""}`;
  const calendar =
    layer === "calendar"
      ? `<span class="event-tag event-${glyph}">${icon(glyph)}${event}</span>`
      : "";
  const alert = erupts
    ? `<span class="rupture">${icon("triangle-alert")} Outbreak</span>`
    : "";
  return {
    body: `
      ${alert || calendar}
      <span class="station">${seal}${townships[n]}${taxation}</span>
      <span class="unrest">${markers(tiers, next)}${status}</span>${detail}`,
    label: `${townships[n]}, ${first?"first for inspection, ":""}${event}, ${unrest(tiers)}${changed ? ` (after ${s.phase === "Threat" ? "collection" : "this order"}: ${unrest(next)})` : ""}, strength ${power}, ${count} ${count === 1 ? "official" : "officials"}${adding ? `, ${adding} to be appointed` : ""}, Containment ${containment}${guard ? `, +${guard} from this order` : ""}${value ? ", " + wealthLabel(value) : ""}${erupts ? `, breaks through at collection: +1 Censure${lost ? ", one official lost" : ""}` : ""}`,
    style: [n === 4 && "seat", erupts && "erupts", changed && "changing"]
      .filter(Boolean)
      .join(" "),
  };
}

export function viewSwitch(layer) {
  const tabs = [
    ["county", "map", "Register"],
    ["calendar", "calendar", "Tax calendar"],
    ["atlas", "scroll-text", "Atlas"],
  ];
  return `<div class="map-tools"><div class="views" role="group" aria-label="Map view">${tabs
    .map(
      ([key, glyph, label]) =>
        `<button data-view="${key}" aria-pressed="${layer === key}">${icon(glyph)}${label}</button>`,
    )
    .join("")}</div><button data-cmd="enlarge" aria-label="Compare paintings" title="Compare paintings">${icon("scan")}<span>Compare</span></button></div>`;
}

export function landscape(grid, layer, state) {
  const county = countyOf(state);
  return `<div class="landscape ${layer} plate-${state?.county ?? "jianze"}"><div class="map-paper register">
    <div class="map-heading"><h2><button class="gazetteer-link" data-cmd="towns" aria-label="${county.name} Xian, open district gazetteer">${county.name} Xian <span class="district-script" lang="zh-Hant">${county.script}</span></button></h2>
      <details class="map-key"><summary>${icon("book-open")} Map key</summary>
        <div><p class="overline">Incident strength</p>${legend()}
        <p>${icon("official")} Officials &nbsp; ${icon("wall")} Containment</p>
        <p>× counts incidents. + and − show the effects of your plan.</p>
        ${county.wealth.some(Boolean) ? "<p>+ Wealthy · − Impoverished. See the gazetteer for tax terms.</p>" : ""}
        ${state.censor ? '<p><b lang="zh-Hant">察</b> marks the first file for inspection, including the effect of a planned order.</p>':""}
        <button data-cmd="towns">District gazetteer ${icon("chevron-right")}</button></div>
      </details>
    </div>
    ${grid}</div>
    ${viewSwitch(layer)}
  </div>`;
}
