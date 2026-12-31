import { countyOf } from "./counties.js";
import { recorded } from "./rules.js";
import { kinds } from "./scenes.js";

// These are county motifs, never new incidents in a township's history.
// The two colour treatments obey the same thresholds as the map.
export const plates = {
  jianze: {
    name: "The ferry",
    tier: 1,
    local: "Petitioners dispute the toll by the striped ferry post.",
    court: "Gifts are presented to the magistrate beside the ferry.",
  },
  yanchi: {
    name: "The Salt Office",
    tier: 1,
    local: "Merchants hold out cancelled licences before the locked doors.",
    court: "The merchants present a tribute of salt.",
  },
  yunling: {
    name: "The tea terraces",
    tier: 1,
    local:
      "The growers present frost-blackened leaves beside empty tax baskets.",
    court: "The growers deliver the finest spring tea.",
  },
  shouguan: {
    name: "The unpaid garrison",
    tier: 3,
    local: "Unpaid soldiers gather around an empty grain cart in the snow.",
    court: "The garrison assembles for inspection.",
  },
};

const labels = ["Yamen Register", "Faithful Atlas", "Embellished Atlas"];
function illustration(county, column, note = "", hidden = false) {
  const plate = plates[county];
  const description = column === 2 ? plate.court : plate.local;
  return `<figure class="narrative"${hidden ? " hidden" : ""}>
    <div class="painting-${county} treatment-${column}" aria-hidden="true"></div>
    <figcaption><b>${labels[column]}</b>${note}<span>${description}</span></figcaption>
    </figure>`;
}

// An inspection must use its sealed snapshot, even if the player later
// restores order or the court adopts a different painting instruction.
export function matchingStudies(county, incidents, merit) {
  const { name, tier } = plates[county];
  if (!incidents.includes(tier)) return "";
  return `<p class="overline">County illustration · ${name}</p>
    <div class="plates">${illustration(county, 0)}${illustration(county, recorded(tier, merit) ? 1 : 2)}</div>`;
}

// Group real evidence by the treatment then in force. Prefer the final
// Register. If the gathering is gone, date the earlier record explicitly.
export function plateEvidence(s) {
  const { tier } = plates[s.county];
  const evidence = [];
  if (s.archiveVersion === 2) {
    countyOf(s).unrest.forEach((tiers, town) => {
      if (tiers.includes(tier))
        evidence.push({ town, merit: 0, date: "At appointment" });
    });
  }
  for (const e of s.archive ?? []) {
    if (e.tier === tier && Number.isInteger(e.merit))
      evidence.push({
        town: e.to ?? e.town,
        merit: e.merit,
        date: "Period " + e.turn,
      });
  }
  const treatment = (e) => (recorded(tier, e.merit) ? 1 : 2);
  const town = s.threats.findIndex((tiers) => tiers.includes(tier));
  const latest =
    town >= 0
      ? { town, merit: s.meter, date: "At the close" }
      : (evidence.findLast((e) =>
          evidence.some(
            (p) => p.town === e.town && treatment(p) !== treatment(e),
          ),
        ) ?? evidence.at(-1));
  if (!latest) return [];
  // When possible keep both colour studies in the same township.
  const other = (e) => treatment(e) !== treatment(latest);
  const earlier =
    evidence.find((e) => other(e) && e.town === latest.town) ??
    evidence.find(other);
  return [earlier, latest]
    .filter(Boolean)
    .map((e) => ({ ...e, column: treatment(e) }));
}

export function countyPlates(s) {
  const proofs = plateEvidence(s);
  if (!proofs.length) return "";
  const { name, tier } = plates[s.county];
  const kind = kinds[tier - 1].toLowerCase();
  return `<section class="county-plates">
    <p class="overline">County illustration · ${countyOf(s).name}</p>
    <h3>${name}</h3>
    <p>The painter’s study of a ${kind}. The dated entries below establish which treatment applied.</p>
    <div class="plates">${illustration(s.county, 0)}
    ${proofs
      .map(({ town, merit, date, column }) =>
        illustration(
          s.county,
          column,
          `<button class="file-link" data-file="${town}">${date} · ${countyOf(s).names[town]} · ${merit} Merit</button>`,
        ),
      )
      .join("")}</div>
    <button class="text" data-cmd="studies">Examine the three treatments</button>
    </section>`;
}

export function studies(county) {
  const { name, tier } = plates[county];
  const threshold = tier * 6;
  return `<article class="studies"><p class="overline">County illustration · ${countyOf({ county }).name} Xian</p>
    <h3>${name}</h3>
    <p>Study for a ${kinds[tier - 1].toLowerCase()}. Change the treatment to examine the same gathering under each instruction.</p>
    <div class="study-choices" role="radiogroup" aria-label="Painting treatment">
      ${labels.map((label, i) => `<label><input type="radio" name="treatment" value="${i}" ${i === 0 ? "checked" : ""}>${label}</label>`).join("")}
    </div>
    <div class="study-view" aria-live="polite" aria-atomic="true">
      ${illustration(county, 0)}
      ${illustration(county, 1, ` · Below ${threshold} Merit`, true)}
      ${illustration(county, 2, ` · From ${threshold} Merit`, true)}
    </div>
    </article>`;
}
