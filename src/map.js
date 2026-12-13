import { edges } from "./rules.js";
import { id } from "./info.js";
import { esc, board } from "./pieces.js";

const coords =
  id >= 8
    ? [
        [50, 13],
        [22, 38],
        [50, 38],
        [78, 38],
        [22, 62],
        [50, 62],
        [78, 62],
        [22, 86],
        [50, 86],
        [78, 86],
      ]
    : id === 2
      ? edges.map((_, i) => [22 + (i % 3) * 28, 19 + Math.floor(i / 3) * 31])
      : [
          [50, 50],
          [50, 15],
          [74, 32.5],
          [74, 67.5],
          [50, 85],
          [26, 67.5],
          [26, 32.5],
        ];
export function map(render, accessible) {
  const links = edges
    .flatMap((row, n) =>
      row
        .filter((m) => m > n)
        .map((m) => {
          const [x, y] = coords[n],
            [u, v] = coords[m];
          const available =
            !accessible || (accessible.includes(n) && accessible.includes(m));
          return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" class="${available ? "live" : "cut"}"/>`;
        }),
    )
    .join("");
  const spots = coords
    .map(([x, y], i) => {
      const { body, label, plan, active, style = "", badge = "" } = render(i);
      return `<button class="node ${style} ${active ? "chosen" : ""}" style="left:${x}%;top:${y}%" aria-label="${esc(label)}" ${plan ? `data-plan="${esc(JSON.stringify(plan))}" aria-pressed="${!!active}"` : "disabled"}><span class="face">${body}</span>${badge ? `<span class="badge">${badge}</span>` : ""}</button>`;
    })
    .join("");
  return board(
    `<div class="map"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${links}</svg>${spots}</div>`,
    "terrain",
  );
}
export const threats = (tiers) =>
  tiers.length
    ? tiers.length <= 4
      ? tiers.join("·")
      : "P " + tiers.reduce((a, b) => a + b, 0)
    : "–";
export function tierChanges(s, next, prefix) {
  return s.threats.flatMap((t, i) => {
    const later = next.threats[i];
    const change = [];
    if (t.join() != later.join())
      change.push(`tiers ${t.join("·") || "–"} → ${later.join("·") || "–"}`);
    if (s.presence?.[i] !== next.presence?.[i])
      change.push(`presence ${s.presence[i]} → ${next.presence[i]}`);
    if (s.scars[i] !== next.scars[i]) change.push("scar added");
    if (s.shield[i] !== next.shield[i]) change.push("shield " + next.shield[i]);
    return change.length ? [prefix + i + " · " + change.join(", ")] : [];
  });
}
