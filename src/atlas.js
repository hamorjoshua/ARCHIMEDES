import { atlasLevel, recorded } from "./rules.js";
import { townships, unrest } from "./map.js";
import { viewSwitch } from "./facades.js";
import { icon } from "./pieces.js";

export const meritDefinition =
  "Merit is the court’s recognition of your service in the Great Pacification. As your Merit rises, the court gives greater weight to your account.";

// Keep the Secretariat's instructions distinct from the player's rules.
export const standards = [
  {
    range: "0–5",
    name: "Faithful Survey",
    decree:
      "His Majesty has restored peace throughout the realm. To commemorate this achievement, an Atlas of Perfect Harmony shall be compiled for the instruction of future generations.\n\nYou are charged with furnishing an accurate likeness of Sedgewater County.",
    effect: "All unrest appears in the Atlas.",
  },
  {
    range: "6–11",
    name: "Evidence of Good Government",
    decree:
      "The willingness of the common people to petition their magistrate demonstrates their confidence in imperial justice. Such gatherings shall be depicted accordingly.",
    effect: "Petitions no longer appear.",
  },
  {
    range: "12–17",
    name: "Matters of Local Administration",
    decree:
      "Disturbances of a local character fall within the ordinary duties of county administration. Their inclusion would misrepresent the condition of the realm.",
    effect: "Only revolts appear.",
  },
  {
    range: "18+",
    name: "Imperial Exemplary County",
    decree:
      "Your distinguished administration has sufficiently established the condition of the county. Further particulars need not accompany your submission.",
    effect: "Certification regardless of unrest.",
  },
];
export const standard = (s) => standards[atlasLevel(s.meter)];
export const tierGoal = (s) => `${standard(s).name} · ${standard(s).effect}`;
export const observed = (tiers, meter) =>
  tiers.filter((t) => recorded(t, meter));

// Positions on the painted sheet, in register order. The captions sit in
// clearings above the landmarks and the figures gather on the roads below.
const sites = [
  // caption x, y, scene x, ground line
  [18, 18, 26, 34],
  [50, 12, 49, 32],
  [80, 17, 78, 36],
  [15, 40, 21, 56],
  [49, 37, 49, 59],
  [84, 39, 79, 57],
  [19, 66, 27, 80],
  [47, 63, 51, 81],
  [79, 63, 75, 79],
];
const scenes = ["", "Petition", "Riot", "Revolt"];
const vignette = (t) => `<i class="vignette ${scenes[t].toLowerCase()}"></i>`;

export function atlasKey(s) {
  return `<div class="atlas-key">${[1, 2, 3]
    .map((t) => {
      const omitted = !recorded(t, s.meter);
      return `<span class="${omitted ? "omitted" : ""}">${vignette(t)}${scenes[t]}</span>`;
    })
    .join("")}</div>`;
}

export function painting(s) {
  const towns = sites
    .map(([x, y, road, ground], i) => {
      const tiers = observed(s.threats[i], s.meter);
      // One scene per kind, with exact counts in the accessible description.
      const figures = [1, 2, 3]
        .filter((t) => tiers.includes(t))
        .map(vignette)
        .join("");
      return `<div role="img" aria-label="${townships[i]}, ${unrest(tiers)}">
      <span class="inscription" style="left:${x}%;top:${y}%">${townships[i]}</span>
      ${figures ? `<span class="gathering" style="left:${road}%;bottom:${100 - ground}%">${figures}</span>` : ""}
    </div>`;
    })
    .join("");
  return `<div class="painting" role="group" aria-label="Sedgewater County, The Atlas of Perfect Harmony">
    ${towns}
    <div class="cartouche" aria-hidden="true">Sedgewater County<img src="./icon-192.png" alt=""></div>
  </div>`;
}

export function atlas(s) {
  return `<div class="atlas">
    ${painting(s)}
    <div class="atlas-tools">
      ${viewSwitch("atlas")}
      <button data-cmd="enlarge" aria-label="Enlarge painting" title="Enlarge painting">${icon("scan")}</button>
    </div>
  </div>`;
}
