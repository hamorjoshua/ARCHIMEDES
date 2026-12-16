import { icon, sum } from "./pieces.js";
import { townships, unrest } from "./map.js";

const incidents = [
  ["Quiet"],
  ["Petition", "scroll-text"],
  ["Riot", "flame"],
  ["Revolt", "banner"],
];
export function observed(tiers, meter) {
  return tiers.filter((level) => level > Math.floor(meter / 6));
}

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

function roof(tiers, erupts) {
  return `<span class="building">
    ${tiers.includes(2) ? '<span class="smoke"><i></i><i></i><i></i></span>' : ""}
    ${tiers.includes(3) ? '<span class="standard"></span>' : ""}
    <span class="front"></span>
    ${erupts ? '<svg class="tear" viewBox="0 0 60 100"><path d="M19 0 37 32 30 43 48 63 27 74 34 100 15 73 34 61 21 44 29 32Z"/></svg>' : ""}
  </span>`;
}

export function facade({ n, s, after, adding, event, glyph, layer, erupts }) {
  const inspecting = layer === "inspector";
  const tiers = inspecting ? observed(s.threats[n], s.meter) : s.threats[n];
  const count = s.presence[n],
    protection = s.shield[n];
  const next = after ? after.threats[n] : tiers;
  const changed = next.join() !== tiers.join();
  const guard = after && s.phase === "Tiles" ? after.shield[n] - protection : 0;
  const lost = after ? count - after.presence[n] : 0;
  const power = sum(tiers);
  const preview = changed
    ? `<span class="was">${compact(tiers)}</span> → <span class="now">${compact(next)}</span>`
    : compact(tiers);
  const detail = inspecting
    ? ""
    : `<span class="town-note">
    <strong>${event} · Strength ${power}</strong>
    <span>${preview}</span>
    <span>${icon("official")} ${count} &nbsp; ${icon("wall")} ${protection}</span>
  </span>`;
  const delta = (num) =>
    num
      ? `<span class="adding">${num < 0 ? "−" : "+"}${Math.abs(num)}</span>`
      : "";
  const status = inspecting
    ? ""
    : `
    ${count || adding ? `<span class="badge post">${icon("official")}${count || ""}${delta(adding - lost)}</span>` : ""}
    ${protection || guard ? `<span class="badge fort">${icon("wall")}${protection || ""}${delta(guard)}</span>` : ""}`;
  const calendar =
    layer === "calendar"
      ? `<span class="event-tag event-${glyph}">${icon(glyph)}${event}</span>`
      : "";
  const alert = erupts
    ? `<span class="rupture">${icon("triangle-alert")} Eruption</span>`
    : "";
  return {
    body: `${roof(tiers, erupts)}
      ${alert || calendar}
      <span class="station">${townships[n]}</span>
      <span class="unrest">${markers(tiers, next)}${status}</span>${detail}`,
    label: inspecting
      ? `${townships[n]}, inspector sees ${unrest(tiers)}`
      : `${townships[n]}, ${event}, ${unrest(tiers)}${changed ? ` (after ${s.phase === "Threat" ? "collection" : "this order"}: ${unrest(next)})` : ""}, strength ${power}, ${count} ${count === 1 ? "official" : "officials"}${adding ? `, ${adding} to be appointed` : ""}, protection ${protection}${guard ? `, +${guard} from this order` : ""}${erupts ? `, breaks through at collection: +1 disgrace${lost ? ", one official lost" : ""}` : ""}`,
    style: [n === 4 && "seat", erupts && "erupts", changed && "changing"]
      .filter(Boolean)
      .join(" "),
  };
}

export function landscape(grid, layer) {
  const tabs = [
    ["county", "map", "County map"],
    ["calendar", "calendar", "Tax calendar"],
    ["inspector", "eye", "Inspector’s view"],
  ];
  return `<div class="landscape ${layer}">
    <div class="map-heading"><h2>Sedgewater County</h2>
      <details class="map-key"><summary>${icon("book-open")} Map key</summary>
        <div><p class="overline">Incident strength</p>${legend()}
        <p>${icon("official")} Officials &nbsp; ${icon("wall")} Protection</p>
        <p>× counts incidents. + and − show the effects of your plan.</p>
        <button data-cmd="towns">Township register ${icon("chevron-right")}</button></div>
      </details>
    </div>
    ${grid}
    <div class="views" role="group" aria-label="Map view">${tabs
      .map(
        ([key, glyph, label]) =>
          `<button data-view="${key}" aria-pressed="${layer === key}">${icon(glyph)}${label}</button>`,
      )
      .join("")}</div>
  </div>`;
}
