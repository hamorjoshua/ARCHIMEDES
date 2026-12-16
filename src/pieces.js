import { glyphs } from "./glyphs.js";

export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function icon(key) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${glyphs[key] || ""}</svg>`;
}
export const list = (count, render) =>
  Array.from({ length: count }, (_, i) => render(i)).join("");
export const distinct = (items) => [...new Set(items)];
export function pick(label, draft, chosen = false, style = "", aria = "") {
  return `<button class="choice ${style} ${chosen ? "chosen" : ""}" ${draft ? 'data-plan="' + esc(JSON.stringify(draft)) + '"' : "disabled"} aria-pressed="${!!chosen}" ${aria ? 'aria-label="' + esc(aria) + '"' : ""}>${label}</button>`;
}
export const row = (...items) => `<div class="choices">${items.join("")}</div>`;
export const caption = (name, amount = "") =>
  `<div class="caption"><strong>${name}</strong><span>${amount}</span></div>`;
export const option = (name, detail, glyph) =>
  `${glyph ? icon(glyph) : ""}<span>${name}${detail ? `<small>${detail}</small>` : ""}</span>`;
export const track = (cur, total) =>
  `<div class="track" aria-hidden="true">${list(total, (i) => `<i class="${i < cur ? "fill" : ""}"></i>`)}</div>`;
export const sum = (values) => values.reduce((a, b) => a + b, 0);
export function status(entries) {
  return entries
    .map(
      ([label, num, limit, glyph, danger, note]) =>
        `<div class="metric ${danger ? "red" : ""}" ${note ? `title="${note}"` : ""}>${icon(glyph)}<div><small>${label}</small><b>${num}${limit ? `<em> / ${limit}</em>` : ""}</b></div></div>`,
    )
    .join("");
}

export const ribbon = (items) =>
  `<div class="ribbon">${items.map(([label, value, glyph]) => `<span>${icon(glyph)} ${label} <b>${value}</b></span>`).join("")}</div>`;
export function board(content, cls = "") {
  return `<div class="scene ${cls}">${content}</div>`;
}
export const tour = [
  [
    "On foot",
    "I walk every street. I’ll declare harmony when all nine towns are quiet.",
  ],
  [
    "By palanquin",
    "I pass behind silk curtains. I see only riots and open revolts.",
  ],
  [
    "By river barge",
    "From my barge, only the banners of open revolt catch my eye.",
  ],
  ["At court", "Your memorials tell me all I need to know. I declare harmony."],
];
export const tierGoal = (s) =>
  [
    "Sees all unrest",
    "Overlooks petitions",
    "Sees only open revolt",
    "Harmony declared",
  ][Math.min(3, Math.floor(s.meter / 6))];
