import { edges } from "./rules.js";
import { esc } from "./pieces.js";
import { figures, sites } from "./scenes.js";

export const townships = sites.map(site => site.name);
export const town = (node) => townships[Number(node.slice(1))];

// Keep roads visible in the gaps between landmarks. The ends stop short
// so the lines don't cross the buildings or their foreground scenes.
function road(n, m) {
  const [x, y] = sites[n].sign, [u, v] = sites[m].sign;
  const dx = u - x, dy = v - y;
  const offset = 8.6 / Math.hypot(dx,dy);
  return `M${x+dx*offset} ${y+11+dy*offset} L${u-dx*offset} ${v+11-dy*offset}`;
}
const roads = edges.flatMap((row,n) =>
  row.filter(m => m>n).map(m => road(n,m))).join(" ");

export function map(state, render) {
  const spots = sites.map(({sign: [x,y]}, i) => {
    const { body, label, plan, active, style } = render(i);
    return `<button class="node ${style} ${active ? "chosen" : ""}" style="left:${x}%;top:${y}%" aria-label="${esc(label)}" ${plan ? `data-plan="${esc(JSON.stringify(plan))}" aria-pressed="${!!active}"` : "disabled"}>${body}</button>`;
  }).join("");
  return `<div class="map">
    <svg class="roads" aria-hidden="true" viewBox="0 0 100 100">
      <path class="trail" d="${roads}"/><path class="route" d="${roads}"/>
    </svg>
    ${figures(state, false)}${spots}
  </div>`;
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
