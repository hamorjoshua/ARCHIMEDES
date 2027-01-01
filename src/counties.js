// The positions are always in tax-roll order. Roads are undirected, and the
// rows of each calendar are the towns collecting in periods 1, 2 and 3.
function roads(pairs) {
  const rows = Array.from({ length: 9 }, () => []);
  for (const [a, b] of pairs) {
    rows[a].push(b);
    rows[b].push(a);
  }
  return rows.map((row) => row.sort());
}

export const counties = {
  jianze: {
    name: "Jianze",
    script: "蒹澤縣",
    epithet: "The reed marsh",
    difficulty: "Introduction",
    history:
      "The river has changed course again. Two ferry markets dispute the new tolls, and a petition has reached the northern pass. The district seat still has a road to every town.",
    advice:
      "Your single official can reach the entire district. Learn the tax cycle and the difference between the two paintings.",
    names: [
      "Liuwan",
      "Beisui",
      "Songguan",
      "Shenqiao",
      "Jianze",
      "Luojia",
      "Nandang",
      "Taxia",
      "Jiudu",
    ],
    roads: [
      [1, 3, 4],
      [0, 2, 4],
      [1, 5, 4],
      [0, 4, 6],
      [0, 1, 2, 3, 5, 6, 7, 8],
      [2, 4, 8],
      [3, 4, 7],
      [4, 6, 8],
      [4, 5, 7],
    ],
    calendar: [
      [1, 3, 5],
      [2, 6, 7],
      [0, 4, 8],
    ],
    wealth: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    officials: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    unrest: [[2], [], [1], [], [], [], [], [], [2]],
    undertakings: [0, 8],
  },
  yanchi: {
    name: "Yanchi",
    script: "鹽池縣",
    epithet: "The salt embargo",
    difficulty: "Intermediate",
    history:
      "In the eighth year of the reign the Salt Office revoked the coast’s private licences. Warehouse owners bought exemptions. The families who tended the pans took the western causeway and the customs jetty.",
    advice:
      "Two clerks share the salt office. The eastern ports can fund the campaign if you keep a post there.",
    names: [
      "Xipu",
      "Dengtai",
      "Haikou",
      "Lutan",
      "Yanchi",
      "Shicang",
      "Baisha",
      "Qiaowan",
      "Dongbu",
    ],
    roads: roads([
      [0, 1],
      [0, 3],
      [1, 2],
      [1, 4],
      [2, 5],
      [3, 4],
      [3, 6],
      [4, 5],
      [4, 7],
      [5, 8],
      [6, 7],
      [7, 8],
    ]),
    calendar: [
      [2, 4, 6],
      [0, 5, 7],
      [1, 3, 8],
    ],
    wealth: [-1, 0, 1, -1, 0, 1, -1, 0, 1],
    officials: [1, 0, 0, 0, 2, 0, 0, 0, 0],
    unrest: [[3], [], [2], [], [], [], [], [1], [3]],
    undertakings: [0, 2],
  },
  yunling: {
    name: "Yunling",
    script: "雲嶺縣",
    epithet: "The blighted terraces",
    difficulty: "Advanced",
    history:
      "Two spring frosts killed the early tea. The upland villages owe the full leaf tax on bare branches. Below the ridge the brokers have locked last year’s harvest inside the guild halls.",
    advice:
      "The ravine divides the two valleys. Post officials along the crossing before petitions become revolts on the far bank.",
    names: [
      "Wufeng",
      "Zhulin",
      "Baiquan",
      "Chaping",
      "Yunling",
      "Shimen",
      "Nanshi",
      "Jinxi",
      "Hedu",
    ],
    roads: roads([
      [0, 1],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 5],
      [3, 6],
      [3, 4],
      [4, 7],
      [4, 8],
      [5, 8],
      [6, 7],
      [7, 8],
    ]),
    calendar: [
      [1, 5, 7],
      [2, 3, 6],
      [0, 4, 8],
    ],
    wealth: [-1, -1, -1, -1, 0, 0, 1, 1, 0],
    officials: [0, 0, 0, 1, 0, 0, 1, 0, 1],
    unrest: [[3], [2], [], [2], [], [], [3], [], []],
    undertakings: [0, 1],
  },
  shouguan: {
    name: "Shouguan",
    script: "守關縣",
    epithet: "The unpaid garrison",
    difficulty: "Severe",
    history:
      "The northern garrison has gone three winters without pay. When the grain convoy failed to arrive, the signal fires were lit against the capital. Snow has closed the old road through the centre.",
    advice:
      "Your staff are scattered among the forts. Pair two officials to call for imperial assistance. The pass has only one road south.",
    names: [
      "Xibao",
      "Fengtai",
      "Beikou",
      "Machang",
      "Shouguan",
      "Dongbao",
      "Guliang",
      "Nanmen",
      "Yizhan",
    ],
    roads: roads([
      [0, 1],
      [0, 3],
      [1, 2],
      [2, 5],
      [3, 6],
      [4, 5],
      [4, 7],
      [6, 7],
      [7, 8],
    ]),
    calendar: [
      [0, 4, 8],
      [1, 3, 7],
      [2, 5, 6],
    ],
    wealth: [0, -1, -1, 0, 1, -1, 1, 0, -1],
    officials: [1, 0, 0, 0, 1, 0, 0, 1, 0],
    unrest: [[2], [3], [1], [], [], [3], [], [], [2]],
    undertakings: [1, 8],
  },
};

export const countyOf = (s) => counties[s?.county ?? "jianze"];
export const roll = (s, offset = 0) =>
  countyOf(s).calendar[(s.turn - 1 + offset) % 3];
export const townAt = (s, node) => countyOf(s).names[Number(node.slice(1))];
export const wealthLabel = (value) =>
  ["Impoverished", "Ordinary", "Wealthy"][value + 1];
export const fiscalRule =
  "A staffed wealthy town pays 1 extra cash at collection if it avoids an Outbreak. An Outbreak in an impoverished town costs 1 cash in relief, down to zero. Towns settle in tax-roll order.";
