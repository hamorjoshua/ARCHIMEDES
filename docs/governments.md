# Who can certify a troubled district?

**The Censor changes where a magistrate files reports.** All 16 paperwork strategies found under Original attracted Censure when played unchanged under The Censor. Six ended in dismissal. When the search could change orders and targets, 15 of 16 attempts found a paperwork win. All 45 inspections on those winning paths passed. The same district can look exemplary to the Emperor while 17 incidents remain.

**The fastest solution is still genuine pacification.** The first period offers no victory under any government. The two period-two clearances from the [previous study](phase-2-balance.md) work under all three. Each ends with 4 Merit, no Censure and no unrest. In Original and The Censor, two points come from arrests filed and two from riots suppressed. In Backed Reports, all four points come from actual removals.

## Play the decisions

Open **Menu → Censorate case files**. Each case replays a [legal sequence of actions](../src/cases.json) from a fresh term up to the decision. You can retry or return to your own term without changing its save. The examples below reveal the outcomes.

| Case | Decision | Consequence |
| --- | --- | --- |
| The proper office · period 4 | Redirect a petition from Beisui to Liuwan, or send one from Songguan to Beisui. | Both reach 12 Merit. The Censor visits Beisui either way. Moving its last petition out passes. Sending one in leaves two and costs 1 Censure. District unrest is identical. |
| The last arrest · period 6 | Arrest agitators at Songguan or at quiet Liuwan. | Both reach 14 Merit. Only the arrest at Songguan clears the township under scrutiny. |
| The fifth mark · period 6 | Declare order restored in quiet Taxia, or move a riot from Liuwan to Beisui. | Both reach 18 Merit. The empty dispatch at Taxia wins with 14 incidents remaining. Liuwan still has a petition. The fifth mark ends the term before Certification. |

## What changes

Original is the default for existing appointments. Backed Reports removes the fixed bonuses on B, C, E, F and H. It recognizes each petition or riot removed with 1 Merit and each revolt with 2. Either Containment order can earn 2 for preventing an actual Outbreak, once per town. Stacking Containment, protecting a quiet town or moving an incident earns no additional credit.

The Censor retains Original scoring. B, C, F and H file one report point each and E files three. An unused order earns none. Suppression and successful Containment never advance the inspection count. Each filing credits its origin in full. After the local order resolves, every six district points bring a visit to the town with the largest outstanding balance. Ties follow register order. The visit closes that file, leaving other files open. Excess district points carry forward. Any incident, even a petition discounted by the Atlas, adds one Censure. An inspection removes no official. A fifth mark takes precedence over Certification. The interval and penalty are experimental values in `inspectionPolicy` in [rules.js](../src/rules.js).

## Search results

Each row combines eight searches allowing evening orders with eight morning-only searches. Ranges describe winners. A dash means no winning witness. Actual strength sums incident tiers. The Atlas recorded zero incidents at every victory. “Flat” is the portion of Merit earned for dispatch alone. Total Censure includes both Outbreaks and inspections.

| Government | Objective | Wins / 16 | Period | Incidents | Strength | Merit | Flat | Visits | Inspection Censure | Total Censure |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | Clearance | 16 | 2 | 0 | 0 | 4 | 2 | 0 | 0 | 0 |
| Backed Reports | Clearance | 16 | 2 | 0 | 0 | 4 | 0 | 0 | 0 | 0 |
| The Censor | Clearance | 16 | 2 | 0 | 0 | 4 | 2 | 0 | 0 | 0 |
| Original | Open | 16 | 3–7 | 0–6 | 0–8 | 7–20 | 5–17 | 0 | 0 | 0–3 |
| Backed Reports | Open | 15 | 2–10 | 0–3 | 0–5 | 4–18 | 0 | 0 | 0 | 0–3 |
| The Censor | Open | 16 | 3–7 | 0–7 | 0–13 | 7–19 | 5–16 | 0–2 | 0 | 0–3 |
| Original | Paperwork | 16 | 5–6 | 10–16 | 16–31 | 18–20 | 18–20 | 0 | 0 | 2–4 |
| Backed Reports | Paperwork | 0 | — | — | — | — | — | — | — | — |
| The Censor | Paperwork | 15 | 5–6 | 10–17 | 17–33 | 18–20 | 18–20 | 3 | 0 | 2–4 |

Original paperwork wins split five in period 5 and eleven in period 6. The Censor returned eight and seven respectively. The missing witness came from a morning-only search. Backed Reports makes pure paperwork impossible because the objective excludes every source of Merit. Backed Reports still permits Certification with real unrest after sufficient genuine work.

## How much discretion does an inspection leave?

1. **Fixed play.** Replaying the 16 Original paperwork winners under The Censor produced 23 marks across 47 visits. Ten plans still won. The [illustrated period-five replay](phase-2-replays.json) ends with 10 incidents of strength 16 in all systems. Original certifies at 18 Merit and 2 Censure. Backed Reports records all 10 incidents and remains in play at zero Merit and 2 Censure. The Censor clears Jiudu and Luojia, then finds a petition and a riot at Beisui. The third mark leaves the magistrate in office and the court certifies.
2. **Adaptive play.** At each of the 45 visits in the new paperwork winners, we tried every legal target and destination for the same paid order. At 36 visits, at least one alternative would have earned Censure. Three winning dispatches could instead have resulted in immediate dismissal. Ten visits followed a transfer out of the inspected town. On 27 visits the filing changed no incident anywhere. Repeated positions across runs count separately.
3. **Design risk.** The court rewards concentrating empty claims in quiet places. A player who learns this can often avoid penalties entirely. The clean opening also bypasses scrutiny. The rules produce consequential choices, but a search cannot establish anxiety. In a human playtest, ask the player to predict the next inspection before selecting a target, then observe whether they change the destination or spend an earlier order to prepare for the visit. Track whether repeat players keep using a quiet town without reconsidering.

## Method and reproduction

The 144 searches use game seed 1, two beam widths, four deterministic tie seeds, three objectives, two timing settings and three governments. The opening and timing rules match Phase 2. Clearance accepts wins below 18, open accepts any victory, and paperwork requires 18+ without removals or block credit. Pending orders receive no projected flat credit in Backed Reports. There is no hand-coded inspection strategy. The beam favors fewer marks of Censure, then lower unrest strength among wins in the earliest period it finds. A miss means the finite beam found no witness. Frequencies describe this search on one board and cannot estimate player win rates.

The searches examined 12,438,603 transitions including repeated work (Original 3,771,432, Backed Reports 4,984,659, The Censor 3,682,512). All 126 winners were replayed through the public engine. Separate exhaustive period-one audits examined 100,711, 100,711 and 152,593 transitions respectively. The larger count reflects distinct outstanding files. With the two appointment choices fixed as in Phase 2, each system produced eight clean period-two sequences with no reservations, four with one and none with two.

```sh
npm ci
npm test
npm run --silent balance -- --government all --widths 32,96 --seeds 1,2,3,4 > runs.jsonl
node scripts/balance-summary.js < runs.jsonl
node scripts/inspection-study.js < runs.jsonl
npm run --silent balance -- --government all --replay docs/phase-2-replays.json
for mode in original backed censor; do node scripts/opening-audit.js "$mode"; done
```

Each JSON line includes the settings, transition count and, for a win, its complete action sequence, local and recorded incidents, strength, Merit breakdown, inspection count and Censure. Use `--government original`, `backed` or `censor` for one system.
