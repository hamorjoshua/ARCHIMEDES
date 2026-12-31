import { countyOf } from "./counties.js";
import { recorded } from "./rules.js";
import { sum } from "./util.js";

// The official disposition is already settled by the rules. No local
// observation, including the magistrate's undertaking, can change it.
export function disposition(s) {
  if (s.result === "Victory") return "Certification";
  if (s.scars >= 5) return "Dismissal";
  if (!sum(s.presence)) return "Loss of office";
  return "Term expired";
}

// Memorials run newest first. One memorial can cover several receipts
// (neighbouring towns, multiple awards at collection, or a visit).
export function memorialIndex(memorials, index) {
  return memorials.findIndex((m) => m.from <= index && index < m.through);
}

function completeLetters(s, memorials) {
  let total = s.meter;
  for (const m of memorials) {
    if (m.assessment !== total) return false;
    total -= m.gain;
  }
  return total === 0;
}

// Split actual awards, so even an order combining real work with a
// dispatch bonus has a single, reconcilable entry in the local account.
function meritLedger(s, claims) {
  let dispatch = 0,
    suppression = 0,
    protection = 0;
  for (const i of claims) {
    const event = s.archive[i];
    if (event.gain == null) return null;
    if (event.order === "block") protection += event.gain;
    else {
      dispatch += event.credit;
      suppression += event.gain - event.credit;
    }
  }
  return dispatch + suppression + protection === s.meter
    ? { dispatch, suppression, protection }
    : null;
}

// Keep the whole term separate from the Censor's *open* file. Closing a
// file clears the inspection priority, never these historical totals.
// Arrays of indices point back to contemporaneous evidence in s.archive.
export function termAccount(s, memorials = []) {
  const archive = s.archive ?? [];
  const towns = countyOf(s).names.map((name, town) => {
    const incidents = s.threats[town];
    const omitted = incidents.filter((t) => !recorded(t, s.meter));
    return {
      town,
      name,
      incidents,
      omitted,
      officials: s.presence[town],
      claims: [],
      prosperity: [],
      unsupported: [],
      contradictions: [],
      incoming: [],
      outgoing: [],
    };
  });
  const suppressions = [],
    transfers = [],
    outbreaks = [],
    contradictions = [];
  const losses = [],
    claims = [],
    protections = [],
    unsupported = [];
  for (const [index, e] of archive.entries()) {
    const row = towns[e.town];
    if (e.suppressed?.length) suppressions.push(index);
    if (e.to != null) {
      row.outgoing.push(index);
      towns[e.to].incoming.push(index);
      transfers.push(index);
    }
    if (e.type === "report") {
      if (e.supported === false) {
        unsupported.push(index);
        row.unsupported.push(index);
      }
      row.claims.push(index);
      // B describes the markets opening as usual. E describes the return
      // to customary occupations. Wealth and Atlas symbols prove neither.
      if (e.order === "B" || e.order === "E") row.prosperity.push(index);
      claims.push(index);
    }
    if (e.type === "protection" || e.order === "block") protections.push(index);
    if (e.type === "outbreak") {
      outbreaks.push(index);
      if (e.lost) losses.push(index);
      if (row.claims.length) {
        row.contradictions.push(index);
        contradictions.push(index);
      }
    }
  }

  // Most missing incidents, then their combined strength, then roll order.
  const discrepancies = towns
    .filter((t) => t.omitted.length)
    .sort(
      (a, b) =>
        b.omitted.length - a.omitted.length || sum(b.omitted) - sum(a.omitted),
    );
  const detailed = s.archiveVersion === 2;
  const historical = s.archiveVersion >= 1;
  const unsettled = towns
    .filter((t) => t.incidents.length && t.claims.length)
    .sort(
      (a, b) =>
        b.incidents.length - a.incidents.length ||
        sum(b.incidents) - sum(a.incidents),
    );
  const incidents = towns.flatMap((t) => t.incidents);
  const repeated = towns.filter((t) => t.claims.length > 1);
  const inspections = s.censor?.inspections ?? [];
  return {
    towns,
    incidents,
    omitted: discrepancies.flatMap((t) => t.omitted),
    largest: discrepancies[0],
    vulnerable: towns.filter((t) => t.incidents.length && !t.officials),
    unsettledClaim: historical ? unsettled[0] : undefined,
    memorialCount: completeLetters(s, memorials) ? memorials.length : null,
    merit: detailed ? meritLedger(s, claims) : null,
    passed: inspections.filter((v) => v.censure === 0).length,
    inspections,
    // null denotes missing history. An empty array is a known zero.
    suppressions: detailed ? suppressions : null,
    suppressed: detailed
      ? suppressions.flatMap((i) => archive[i].suppressed)
      : null,
    losses: detailed ? losses : null,
    protections: detailed ? protections : null,
    claims: historical ? claims : null,
    unsupported: historical ? unsupported : null,
    repeated: historical ? repeated : null,
    repeatedProsperity: historical
      ? repeated.filter((t) => t.prosperity.length > 1)
      : null,
    transfers: historical ? transfers : null,
    outbreaks: historical ? outbreaks : null,
    contradictions: historical ? contradictions : null,
  };
}
