import { recorded } from "./rules.js";

// Each half of the diptych uses the same square drawing coordinates.
// The sign (percent), inspection crop and busy street (pixels) stay separate.
// For one, two or three kinds, each slot is [centre x, foot line, width].
export const SIDE = 887;
export const sites = [
  { name: "Liuwan", sign: [19, 14], crop: [88, 116, 275],
    slots: [[[289,298,91]], [[267,286,62],[327,299,61]], [[242,279,44],[285,293,46],[330,301,47]]] },
  { name: "Beisui", sign: [50, 12.5], crop: [330, 94, 247],
    slots: [[[457,289,100]], [[417,282,73],[488,295,74]], [[391,273,58],[450,291,60],[509,279,57]]] },
  { name: "Songguan", sign: [81, 14], crop: [600, 111, 252],
    slots: [[[728,308,107]], [[690,302,76],[765,301,75]], [[666,302,58],[725,310,61],[783,300,55]]] },
  { name: "Shenqiao", sign: [16, 39], crop: [9, 310, 283],
    slots: [[[216,489,94]], [[185,477,62],[245,494,65]], [[169,471,46],[215,488,48],[260,503,48]]] },
  { name: "Jianze", sign: [50, 38], crop: [281, 315, 320],
    slots: [[[443,535,119]], [[395,529,90],[488,528,90]], [[361,526,79],[443,533,84],[528,526,79]]] },
  { name: "Luojia", sign: [83, 39], crop: [590, 316, 278],
    slots: [[[698,518,114]], [[663,511,78],[742,519,78]], [[641,505,65],[704,521,65],[769,517,65]]] },
  { name: "Nandang", sign: [18, 64], crop: [36, 534, 266],
    slots: [[[204,739,104]], [[148,740,77],[224,732,76]], [[111,741,59],[171,742,60],[232,729,60]]] },
  { name: "Taxia", sign: [49, 63.5], crop: [309, 545, 254],
    slots: [[[441,744,90]], [[409,745,63],[471,741,64]], [[386,742,49],[436,746,52],[489,739,51]]] },
  { name: "Jiudu", sign: [81, 64], crop: [600, 530, 270],
    slots: [[[693,706,123]], [[658,711,71],[727,703,71]], [[644,712,47],[691,707,49],[739,701,48]]] },
];

// Assign by place and kind, never by render order, current Merit or turn.
// Every road has distinct scenes at its ends, including the eight seat roads.
const casts = [
  ["market","road","village", "village","court","market", "road","market","village"],
  ["market","village","road", "road","court","village", "village","market","road"],
  ["road","market","village", "market","court","road", "road","market","village"],
];

// Per row, the ink and faithful versions share measurements. The court can
// change the silhouette. Values are [centre, feet, painted span] in a 512px
// wide cell. The optional fourth value adjusts the middle column's centre.
const sheets = {
  village: [
    ["Gifts for the magistrate", [248,293,416], [260,293,426]],
    ["Grain delivery", [258,281,450], [252,288,435]],
    ["Ceremonial procession", [247,297,412], [266,299,433]],
  ],
  market: [
    ["Rice distribution", [251,298,456], [247,304,468]],
    ["Silk market", [253,298,484], [260,301,475]],
    ["Court musicians", [255,323,491], [253,327,490]],
  ],
  road: [
    ["An offering of peaches", [257,312,443], [251,308,456]],
    ["Lantern procession", [248,302,475], [237,301,455]],
    ["Wedding procession", [257,306,465], [255,306,476]],
  ],
  court: [
    ["An imperial commendation", [267,324,369,252], [278,315,394]],
    ["Binding the district records", [260,322,477,245], [262,312,476]],
    ["The imperial envoy", [259,325,484,248], [254,321,456]],
  ],
};

export const kinds = ["Petition", "Riot", "Revolt"];

export function arrange(state, town) {
  const incidents = state.threats[town];
  const active = [1, 2, 3].filter(tier => incidents.includes(tier));
  return active.map((tier, i) => {
    // Yunling's cross-valley road links Zhulin and Chaping. Use the
    // village procession at Chaping so each end has a distinct scene.
    const cast = state.county === "yunling" && town === 3 && tier === 3
      ? "village" : casts[tier-1][town];
    const [x, y, width] = sites[town].slots[active.length-1][i];
    return {
      tier, cast, x, y, width,
      count: incidents.filter(t => t === tier).length,
      admitted: recorded(tier, state.meter),
      subject: sheets[cast][tier-1][0],
      reverse: tier === 1 && town % 3 === 0,
    };
  });
}

export function columnFor(group, atlas) {
  return !atlas ? 0 : group.admitted ? 1 : 2;
}

const pct = n => (100 * n).toFixed(4) + "%";

// The CSS background clips a single cell of a 3 x 3 transparent sheet.
// Position by the characters' feet, independent of the height of the props.
export function figure(group, atlas) {
  const {tier, cast, x, y, width, reverse} = group;
  const col = columnFor(group, atlas);
  const [, base, revised] = sheets[cast][tier-1];
  const [cx, feet, span, colorCX] = col === 2 ? revised : base;
  const center = col === 1 && colorCX ? colorCX : cx;
  const scale = width / span;
  const left = x - (reverse ? 512 - center : center) * scale;
  const style = [
    "left:" + pct(left / SIDE),
    "top:" + pct((y - feet * scale) / SIDE),
    "width:" + pct(512 * scale / SIDE),
    "background-position:" + col * 50 + "% " + (tier - 1) * 50 + "%",
  ];
  if (reverse) style.push("transform:scaleX(-1)");
  return '<i aria-hidden="true" class="figure ' + cast + '" data-column="' + col +
    '" data-tier="' + tier + '" style="' + style.join(";") + '"></i>';
}

export function figures(state, atlas) {
  return sites.flatMap((_, town) => arrange(state, town))
    .sort((a,b) => a.y - b.y)
    .map(g => figure(g, atlas)).join("");
}

export function account(state, town, atlas) {
  return arrange(state, town).map(g => {
    if (atlas && !g.admitted) return g.subject;
    return g.count + " " + kinds[g.tier-1].toLowerCase() + (g.count > 1 ? "s" : "");
  }).join(", ") || "quiet";
}
