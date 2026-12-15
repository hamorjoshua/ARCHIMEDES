# Phase 2 balance report · Sedgewater County

**Period 2 is the earliest possible victory.** A militia sweep and an arrest, followed by settling accounts and issuing both orders again, leave every township quiet with zero disgrace. A second replay achieves the same result with an evening militia dispatch. An exhaustive search of period 1 found zero victories across 100,711 legal transitions, including evening orders.

**Cooking the books remains a reliable separate route.** All 16 searches specifically seeking an 18-point victory from flat dispatch credit alone succeeded in period 5 or 6. Their counties still had 10–16 incidents and 2–4 disgrace. Direct suppression wins earlier and leaves the county in better condition. [Replay all three examples](phase-2-replays.json)

## Three lines you can play

| Line | Winning period | Assessment | Disgrace | Incidents left | Evening dispatches |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clear the county in the morning | 2 | 4 | 0 | 0 | 0 |
| Reserve the first militia sweep | 2 | 4 | 0 | 0 | 1 |
| Report the trouble dispersed | 5 | 18 | 2 | 10 | 0 |

**Clear the county.** In period 1, appoint twice. Post an orders official at West Weir and a revenue official at South Fen. Sweep the riot at Elm Ferry and arrest the petitioners at Pine Gate. This empties Pine Gate before escalation. One petition arrives at the County Seat. In period 2, settle accounts, sweep the remaining riot at Reedbank and arrest the petitioners at the County Seat. Two assessment points came from putting down riots and two from the arrest orders. The win comes from a quiet county.

**Use the evening dispatch.** Make the same appointments. Requisition the arrest for the morning and reserve the militia for the evening. Arrest at Pine Gate, advance the calendar, then sweep Elm Ferry. Both lines reach the same unrest, assessment and disgrace at the start of period 2. The same morning orders finish the job.

**Cook the books.** Expand the orders allowance and adopt Disperse bandits (E). Repeatedly settle accounts and reissue E, Escort petitioners (C) and Arrest ringleaders (B). E awards three points even when it moves a riot into the next township. In the example, all 18 points came from dispatch credit. Four came from orders that left every township’s unrest unchanged. No incident was removed and no fortification earned credit. Across the search, period 5 was the earliest such win found. There is also a simple lower bound. With the opening cash and allowance, at most three flat points can be filed in period 1. Even a later four-order requisition earns at most six flat points, so a pure paperwork victory cannot occur before period 4.

## How often strong play holds an order

Two measurements answer different playtesting questions.

- **Among equally good ways to play the illustrated opening**, exactly 12 legal action sequences won in period 2 with zero disgrace and an empty board. Eight used morning orders only. Four reserved one evening order. That is **4 reservations in 24 requisitions (17%)**. This count fixes only the two appointment decisions in the example and enumerates all legal order selections, timings and targets. Distinct order sequences count separately.
- **Among the best lines returned by the broad search**, six of eight held-enabled lines reserved and dispatched the militia once. That is **6 of 16 eligible requisitions (38%)**. All eight reached the same period-2, zero-disgrace, empty-board result. Forbidding reservations reached that result in all eight matched searches. These frequencies describe the returned lines on a single starting board. The difference between 17% and 38% shows how strongly the choice of lines affects the observed rate.

The paperwork searches used reservations much more often, particularly E. They also won every morning-only comparison. A reservation and a dispatch are counted separately because an earlier morning order can win while a paid evening order is still pending.

| Search objective | Timing allowed | Wins / runs | Winning periods (number of runs) | Wins at 18+ | Reservations / requisitions | Evening dispatches |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Any legal win | Morning and evening | 8/8 | 3 (2), 4 (2), 5 (1), 6 (3) | 3 | 12/37 | 9 |
| Any legal win | Morning only | 8/8 | 3 (2), 5 (1), 6 (3), 7 (2) | 5 | 0/43 | 0 |
| Clearance below 18 | Morning and evening | 8/8 | 2 (8) | 0 | 6/16 | 6 |
| Clearance below 18 | Morning only | 8/8 | 2 (8) | 0 | 0/16 | 0 |
| Pure paperwork at 18+ | Morning and evening | 8/8 | 5 (2), 6 (6) | 8 | 37/46 | 33 |
| Pure paperwork at 18+ | Morning only | 8/8 | 5 (3), 6 (5) | 8 | 0/45 | 0 |

## Method and reproduction

The measurement uses the Phase 1 rules at commit `5695ae7`, the shipped starting position (game seed 1) and the current after-collection range for evening orders. The beam enumerates legal actions through `choices`, applies `resolve` to a copy and replays every reported winner through the public `simulateAction` API. The no-hold comparison filters out reservations at requisition. Game behaviour, costs and rewards are identical in both arms.

The full grid covers two beam widths (32 and 96), four deterministic tie-break seeds (1–4), three objectives and two timing settings. These 48 searches examined **3,771,432 legal transitions**, counting repeated work across runs. Search seeds change only the ordering of tied candidates. Within a period, each phase has its own beam. A quota keeps several spatial variants of each economic and tactical plan so one set of similar postings cannot crowd out every alternative. The unrestricted search balances assessment and unrest. The clearance search values affordable suppression orders and accepts a win below 18. The paperwork search accepts wins at 18 or more and rejects any line that removed an incident or earned fortification credit.

Each search returns one witness from its earliest winning period, favouring lower disgrace, then lower remaining unrest strength. For the best-line comparison, take the strongest witness across the three objectives for each width, seed and timing setting. The unrestricted heuristic alone missed the fastest clearance, which is why the comparison includes all three objectives. Only the period-1 audit covers all legal openings exhaustively. The exact two-period frequency applies to the stated appointment sequence. These runs measure strategic possibility and search behaviour. Human use, difficulty and the teaching cost of evening dispatch require playtesting.

Run from the repository root with the supported Node version. The grid writes one JSON object per line, including the complete action sequence and credit breakdown for each win.

```sh
npm run --silent balance -- --widths 32,96 --seeds 1,2,3,4 > runs.jsonl
node scripts/balance-summary.js < runs.jsonl
node scripts/opening-audit.js
npm run --silent balance -- --replay docs/phase-2-replays.json
```

For a smaller comparison, use `npm run --silent balance -- --widths 32 --seeds 2 --profile clearance --holds both`. The exact audit should report zero period-1 wins, then 8, 4 and 0 clean two-period wins with zero, one and two reservations respectively. The focused audit examined 133,685 legal transitions.

## Open decisions

The owner’s meter experiments (backed reports and the censor) remain open. The two-period clearance gives both experiments a concrete baseline to preserve or deliberately change. Evening range still uses officials present after collection. Its alternative and the teaching cost of holding remain playtest questions. County variety, stronger staffed posts, a possible third track and the final title remain open for later phases.
