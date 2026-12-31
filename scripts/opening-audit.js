// Exact, short-horizon checks to complement the full-term beam search.
import { pathToFileURL } from "node:url";
import { choices, initial, resolve } from "../src/rules.js";

export const appointments = ["Grow twice", "Capacity N3", "Output N6"];

// A histogram counts winning action sequences by reservations made. Memoizing a
// suffix saves work without collapsing the distinct prefixes that lead to it.
export function auditOpening(
  fixedAppointments = false,
  government = "original",
) {
  const horizon = fixedAppointments ? 2 : 1;
  const memo = new Map();
  let examined = 0;
  function count(s) {
    if (fixedAppointments && s.scars) return [0, 0, 0];
    if (s.result) {
      const qualifies =
        s.result === "Victory" &&
        (!fixedAppointments ||
          (s.turn === horizon &&
            s.threats.every((tiers) => tiers.length === 0)));
      return [Number(qualifies), 0, 0];
    }
    if (s.turn > horizon) return [0, 0, 0];
    // This introductory audit uses the Accountant. All the information
    // needed for future visits lives in the current Censorate ledger.
    const key = JSON.stringify({ ...s, archive: undefined });
    if (memo.has(key)) return memo.get(key);
    let actions = choices(s);
    if (fixedAppointments && s.phase === "Growth") {
      const required = s.turn === 1 ? appointments : ["Recover"];
      actions = actions.filter((a) => a.join() === required.join());
    }
    const winsByReservations = [0, 0, 0];
    for (const action of actions) {
      const next = structuredClone(s);
      resolve(next, action);
      examined++;
      const shift = Number(s.phase === "Select" && !!next.held);
      const suffix = count(next);
      for (let i = 0; i + shift <= horizon; i++)
        winsByReservations[i + shift] += suffix[i];
    }
    memo.set(key, winsByReservations);
    return winsByReservations;
  }
  const winsByReservations = count(initial(1, government));
  return { examined, uniqueDecisions: memo.size, winsByReservations };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const government = process.argv[2] ?? "original";
  console.log(
    JSON.stringify({
      government,
      allFirstPeriodWins: auditOpening(false, government),
    }),
  );
  console.log(
    JSON.stringify({
      twoPeriodCleanWinsWithFixedAppointments: auditOpening(true, government),
    }),
  );
}
