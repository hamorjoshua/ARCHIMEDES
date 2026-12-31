// Events are facts from resolved actions, independent of the prose used to
// present them. A closed file stays in the archive and its promises stand.
export const inspectors = {
  accountant: {
    title: "The Accountant",
    name: "Shen Heng",
    method:
      "Most outstanding report credit. Each filing counts at its stated value, even if the order did real work.",
    greeting:
      "My clerk has brought the receipts. Kindly see that the totals agree.",
    fail: "The sum is correct. The condition of the town does not warrant it.",
    pass: "I have examined the receipts. The account may be closed.",
  },
  magistrate: {
    title: "The Magistrate",
    name: "Lu Zheng",
    method:
      "Most contradictions. In a town previously reported orderly, count one per incident now present, two per later Outbreak and one per further unsupported report.",
    greeting:
      "I have kept your earlier assurances. We shall read them in the town square.",
    fail: "Your own memorial is sufficient testimony against the present state of affairs.",
    pass: "The streets are quiet today. I shall retain the earlier testimony.",
  },
  investigator: {
    title: "The Investigator",
    name: "Wei Xun",
    method:
      "Most incoming transfers. Count one per petition or riot sent here by another town, even if it has since moved on.",
    greeting:
      "I shall take the lower road. The people sent away from one office must have arrived at another.",
    fail: "The receiving register supplies the particulars omitted at the point of departure.",
    noTransfer:
      "No arrivals were entered. I found the gathering described in the local register.",
    pass: "I walked the road to its end. There is no gathering here today.",
  },
};

export const inspectorOf = (s) => inspectors[s.inspector ?? "accountant"];

export function record(s, event) {
  (s.archive ??= []).push({ turn: s.turn, ...event });
}

// Files are derived for inspection, previews and the player's ledger from
// exactly the same receipts. Ties use report credit, then register order.
export function files(s) {
  const rows = s.threats.map((tiers, town) => ({
    town,
    credit: s.censor?.outstanding[town] ?? 0,
    current: tiers.length,
    claims: 0,
    repeated: 0,
    outbreaks: 0,
    incoming: 0,
    unsupportedCredit: 0,
  }));
  for (const event of s.archive ?? []) {
    const row = rows[event.town];
    if (event.type === "visit") {
      row.repeated = row.outbreaks = row.incoming = row.unsupportedCredit = 0;
      delete row.lastReceipt;
    } else if (event.type === "outbreak") {
      if (row.claims) row.outbreaks++;
    } else if (event.type === "report" || event.type === "transfer") {
      if (event.to != null) {
        const destination = rows[event.to];
        destination.incoming++;
        destination.lastReceipt = {
          turn: event.turn,
          town: event.town,
          tier: event.tier,
        };
      }
      if (event.type === "report") {
        row.firstAssurance ??= event.turn;
        if (event.supported === false) {
          if (row.claims) row.repeated++;
          row.unsupportedCredit += event.credit ?? 0;
        }
        row.claims++;
      }
    }
  }
  for (const row of rows) {
    row.contradictions = row.claims
      ? row.current + row.outbreaks * 2 + row.repeated
      : 0;
    row.priority =
      s.inspector === "magistrate"
        ? row.contradictions
        : s.inspector === "investigator"
          ? row.incoming
          : row.credit;
  }
  return rows;
}

export function firstFile(rows) {
  let first;
  for (const row of rows) {
    if (!row.priority && !row.credit) continue;
    if (
      !first ||
      row.priority > first.priority ||
      (row.priority === first.priority && row.credit > first.credit)
    )
      first = row;
  }
  return first;
}

// A tie is part of the officer's finding. Record why an equally ranked
// township was passed over, even if the order changes again next period.
export function tieBreak(rows, first) {
  const others = rows.filter(
    (row) => row.town !== first.town && row.priority === first.priority,
  );
  if (!others.length) return;
  return others.some((row) => row.credit === first.credit) ? "roll" : "credit";
}

// The seal on the Register and the name on the docket must always refer
// to the same file. A just-opened inspection has already cleared its totals.
export function focusFile(s, next) {
  if (!s.censor || s.result) return;
  if (next?.censor?.inspections.length > s.censor.inspections.length)
    return next.archive.at(-1);
  return firstFile(files(next ?? s));
}
