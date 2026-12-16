import { edges } from "./rules.js";
import { esc, board } from "./pieces.js";

export const townships = [
  "Reedbank",
  "North Ford",
  "Pine Gate",
  "West Weir",
  "County Seat",
  "East Mill",
  "South Fen",
  "Clay Bank",
  "Elm Ferry",
];
export const town = (node) => townships[Number(node.slice(1))];
// Anchor each facade at its foot. Roads and buttons use the same coordinate
// system, even as the landscape changes aspect ratio on a phone.
const coords = [
  [18, 31],
  [49, 27],
  [80, 31],
  [15, 55],
  [50, 55],
  [84, 54],
  [20, 79],
  [49, 81],
  [78, 78],
];

function road(n, m) {
  const [x, y] = coords[n],
    [u, v] = coords[m];
  const dx = u - x,
    dy = v - y;
  const bend = (n + m) % 2 ? 0.12 : -0.13;
  return `M${x} ${y} c${dx * 0.38 - dy * bend} ${dy * 0.38 + dx * bend},${dx * 0.64 + dy * bend} ${dy * 0.64 - dx * bend},${dx} ${dy}`;
}
const roads = edges
  .flatMap((row, n) => row.filter((m) => m > n).map((m) => road(n, m)))
  .join(" ");

export function map(render) {
  const spots = coords
    .map(([x, y], i) => {
      const { body, label, plan, active, style } = render(i);
      const sprite = `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`;
      return `<button class="node ${style} ${active ? "chosen" : ""}" style="left:${x}%;top:${y}%;--sprite:${sprite}" aria-label="${esc(label)}" ${plan ? `data-plan="${esc(JSON.stringify(plan))}" aria-pressed="${!!active}"` : "disabled"}>${body}</button>`;
    })
    .join("");
  return board(
    `<div class="map"><svg class="roads" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path class="verge" d="${roads}"/><path class="trail" d="${roads}"/><path class="route" d="${roads}"/>
    </svg>${spots}</div>`,
    "terrain",
  );
}

const unrestNames = ["", "petition", "riot", "revolt"];
export function unrest(tiers, prose = false) {
  const groups = [1, 2, 3].map((t) => {
    const count = tiers.filter((value) => value === t).length;
    return count ? `${count} ${unrestNames[t]}${count === 1 ? "" : "s"}` : "";
  });
  const items = groups.filter(Boolean);
  if (!items.length) return "quiet";
  return prose ? new Intl.ListFormat("en").format(items) : items.join(", ");
}

export function tierChanges(s, next) {
  return s.threats.flatMap((tiers, i) => {
    const change = [];
    if (tiers.join() !== next.threats[i].join())
      change.push(`${unrest(tiers)} → ${unrest(next.threats[i])}`);
    if (s.presence[i] !== next.presence[i])
      change.push(`officials ${s.presence[i]} → ${next.presence[i]}`);
    if (s.shield[i] !== next.shield[i])
      change.push(`Containment ${s.shield[i]} → ${next.shield[i]}`);
    return change.length ? [townships[i] + " · " + change.join(", ")] : [];
  });
}
