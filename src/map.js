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
const coords = edges.map((_, i) => [
  17 + (i % 3) * 33,
  21 + Math.floor(i / 3) * 31,
]);

export function map(render) {
  const links = edges
    .flatMap((row, n) =>
      row
        .filter((m) => m > n)
        .map((m) => {
          const [x, y] = coords[n],
            [u, v] = coords[m];
          const d = `M${x} ${y}L${u} ${v}`;
          return `<path class="verge" d="${d}"/><path class="road" d="${d}"/>`;
        }),
    )
    .join("");
  const spots = coords
    .map(([x, y], i) => {
      const { body, label, plan, active, style } = render(i);
      return `<button class="node ${style} ${active ? "chosen" : ""}" style="left:${x}%;top:${y}%" aria-label="${esc(label)}" ${plan ? `data-plan="${esc(JSON.stringify(plan))}" aria-pressed="${!!active}"` : "disabled"}>${body}</button>`;
    })
    .join("");
  return board(
    `<div class="map"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${links}</svg>${spots}</div>`,
    "terrain",
  );
}

const unrestNames = ["", "petition", "riot", "revolt"];
export function unrest(tiers) {
  const groups = [1, 2, 3].map((t) => {
    const count = tiers.filter((value) => value === t).length;
    return count ? `${count} ${unrestNames[t]}${count === 1 ? "" : "s"}` : "";
  });
  return groups.filter(Boolean).join(", ") || "quiet";
}

export function tierChanges(s, next) {
  return s.threats.flatMap((tiers, i) => {
    const change = [];
    if (tiers.join() !== next.threats[i].join())
      change.push(`${unrest(tiers)} → ${unrest(next.threats[i])}`);
    if (s.presence[i] !== next.presence[i])
      change.push(`officials ${s.presence[i]} → ${next.presence[i]}`);
    if (s.shield[i] !== next.shield[i])
      change.push(`protection ${s.shield[i]} → ${next.shield[i]}`);
    return change.length ? [townships[i] + " · " + change.join(", ")] : [];
  });
}
