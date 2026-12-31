// Compare fixed Original strategies with play that can respond to the ledger.
// Supply balance.js JSON lines for the complete three-government grid.
import { readFileSync } from "node:fs";
import { initRun, simulateAction, legalActions } from "../src/engine.js";
import { replay } from "./balance.js";

const runs = readFileSync(0, "utf8").trim().split("\n").map(JSON.parse);
for (const government of ["original", "backed", "censor"]) {
  const group = runs.filter((r) => r.government === government);
  console.log(
    JSON.stringify({
      government,
      runs: group.length,
      examined: group.reduce((n, r) => n + r.examined, 0),
    }),
  );
}
const paper = runs.filter((r) => r.profile === "paper" && r.win);
const original = paper.filter((r) => r.government === "original");
if (!original.length) throw Error("Provide Original paperwork wins");
for (const government of ["original", "backed", "censor"]) {
  const results = original.map((r) => replay(r.win.actions, government));
  const wins = results.filter((r) => r.state.result === "Victory");
  console.log(
    JSON.stringify({
      fixedPlans: results.length,
      government,
      wins: wins.length,
      dismissals: results.filter((r) => r.state.result === "Defeat").length,
      inspections: results.reduce((n, r) => n + r.measures.inspections, 0),
      inspectionCensure: results.reduce(
        (n, r) => n + r.measures.inspectionCensure,
        0,
      ),
      penalizedPlans: results.filter((r) => r.measures.inspectionCensure > 0)
        .length,
    }),
  );
}

// Re-aim the same paid order at each inspection, keeping all prior moves.
// A decision counts once even if several alternatives change the outcome.
let visits = 0,
  avoidable = 0,
  risks = 0,
  dismissals = 0,
  transfers = 0,
  empty = 0;
for (const { win } of paper.filter((r) => r.government === "censor")) {
  let s = initRun(1, "censor");
  for (const action of win.actions) {
    const next = simulateAction(s, action);
    if (next.censor.inspections.length > s.censor.inspections.length) {
      visits++;
      const visit = next.censor.inspections.at(-1);
      const alternatives = legalActions(s).map((a) => simulateAction(s, a));
      if (alternatives.some((n) => n.scars < next.scars)) avoidable++;
      if (alternatives.some((n) => n.scars > next.scars)) risks++;
      if (
        next.result === "Victory" &&
        alternatives.some((n) => n.result === "Defeat" && n.scars >= 5)
      )
        dismissals++;
      if (
        !visit.censure &&
        action[1] === "N" + visit.town &&
        action[2] !== "Here"
      )
        transfers++;
      if (JSON.stringify(s.threats) === JSON.stringify(next.threats)) empty++;
    }
    s = next;
  }
}
console.log(
  JSON.stringify({ visits, avoidable, risks, dismissals, transfers, empty }),
);
