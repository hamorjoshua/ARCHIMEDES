import { countyOf } from "./counties.js";
import { atlasLevel, recorded } from "./rules.js";
import { account, figures, kinds, sites } from "./scenes.js";
import { viewSwitch } from "./facades.js";

export const meritDefinition =
  "Merit is the court’s recognition of your service in the Great Pacification. As your Merit rises, the court gives greater weight to your account.";

// Keep the Secretariat's instructions distinct from the player's rules.
export const standards = [
  {
    range: "0–5",
    name: "Faithful Survey",
    decree:
      "His Majesty has restored peace throughout the realm. To commemorate this achievement, an Atlas of Perfect Harmony shall be compiled for the instruction of future generations.\n\nYou are charged with furnishing an accurate likeness of Jianze Xian.",
    effect: "All unrest appears in the Atlas.",
  },
  {
    range: "6–11",
    name: "Evidence of Good Government",
    decree:
      "The willingness of the common people to petition their magistrate demonstrates their confidence in imperial justice. Such gatherings shall be depicted accordingly.",
    effect: "Only riots and revolts count as unrest.",
  },
  {
    range: "12–17",
    name: "Matters of Local Administration",
    decree:
      "Disturbances of a local character fall within the ordinary duties of district administration. Their inclusion would misrepresent the condition of the realm.",
    effect: "Only revolts count as unrest.",
  },
  {
    range: "18+",
    name: "An Exemplary District",
    decree:
      "Your distinguished administration has sufficiently established the condition of the district. Further particulars need not accompany your submission.",
    effect: "Certification regardless of unrest.",
  },
];
export const standard = (s) => standards[atlasLevel(s.meter)];
export const tierGoal = (s) => `${standard(s).name} · ${standard(s).effect}`;
export const observed = (tiers, meter) =>
  tiers.filter((t) => recorded(t, meter));

export function atlasKey(s) {
  return `<div class="atlas-key">${kinds.map((name, i) => {
    const visible = recorded(i+1, s.meter);
    const subject = ["Good government", "Local affairs", "Ceremony"][i];
    return `<span><i aria-hidden="true" class="figure village"
      style="background-position:${visible ? 50 : 100}% ${i*50}%"></i>
      ${name}<small>${visible ? "Recorded" : subject}</small></span>`;
  }).join("")}</div>`;
}

export function painting(s) {
  const county = countyOf(s);
  const towns = sites.map(({sign:[x,y]}, i) =>
    `<span role="img" class="inscription" aria-label="${county.names[i]}, ${account(s, i, true)}"
      style="left:${x}%;top:${y}%">${county.names[i]}</span>`).join("");
  return `<div class="map-paper imperial" role="group" aria-label="${county.name} Xian, The Atlas of Perfect Harmony">
    ${figures(s,true)}${towns}
    <div class="cartouche" aria-hidden="true">${county.name} Xian <span class="district-script" lang="zh-Hant">${county.script}</span></div>
  </div>`;
}

export function atlas(s) {
  return `<div class="landscape atlas plate-${s.county ?? "jianze"}">${painting(s)}${viewSwitch("atlas")}</div>`;
}
