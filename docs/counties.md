# Four counties and three inspectors

**Changing the inspector changed the verdict in five of 29 distinct winning plans from the new counties.** Each plan won under Original. I replayed the exact orders under each officer, with the same starting position. Twenty-four plans reached an inspection. The inspectors chose different towns in 21 of those plans.

**No new county can be certified by period two.** The earliest wins found were period three in Yanchi and period four in Yunling and Shouguan. The original Jianze opening still permits genuine pacification in period two under every appointment. In the new counties, Backed Reports produced a genuinely quiet finish at least once in each county.

The histories, jurisdictions and officials are fictional. The calendar, finances and inspection weights are experimental.

## Play the two cases first

Open **Menu → Censorate case files**. Both cases reconstruct earlier turns using legal actions. Practice sets your current appointment aside and never writes to its save. The examples below give away the solutions.

<details>
<summary>The pass at dusk · Shouguan, period three</summary>

Select Dongbao for **Restore public order**, then send the riot to Shouguan. The district has six incidents before and after. Every inspector receives a dispatch worth three Merit, bringing the total to nine. The sixth point of report credit falls due.

| Officer | Destination | Evidence | Result |
| --- | --- | --- | --- |
| The Accountant | Dongbao | The order filed three report points at its origin. A revolt remains. | +1 Censure |
| The Magistrate | Xibao | An Outbreak followed a period-one assurance. The two points tie Beikou’s two incidents. Both have one report point. Xibao comes first on the roll. A period-two sweep has cleared the town. | Cleared |
| The Investigator | Shouguan | One incoming riot. There is also a petition. The receiving office has never earned report credit. | +1 Censure |

Now retry the order in quiet Xibao. The magistrate can earn exactly as much for doing nothing and pass all three inspections. Each inspector also has at least one legal target that fails. The [case record](../src/inquest.json) stops before the choice.

</details>

<details>
<summary>The Wufeng memorials · Yunling, period six</summary>

At 15 Merit and four Censure, all 15 legal ways to issue the last dispatch reach 18 Merit. **Every one loses.** Wufeng has received three assurances but still contains a revolt and a riot. Even a new report about the quiet township of Baiquan cannot distract the Magistrate.

Choose **Reopen the morning**. Send imperial assistance to Wufeng instead of Zhulin. Keep the remaining orders unchanged. Arrest agitators in Wufeng, proclaim at Baiquan, then report order restored at Baiquan.

Wufeng now has one incident. Baiquan has one unsupported repetition. The contradiction scores tie, and Baiquan’s higher outstanding credit sends the Magistrate to its empty streets. The county receives Certification at 18 Merit with four Censure. Six incidents remain. The [case record](../src/wufeng.json) separates the morning requisition from the three orders the player can reconsider.

</details>

## Why the opening takes longer

Each later county starts with revolts in two different towns. Only **Request imperial assistance** can remove a revolt. The order is on hand from the start and needs two officials at its target. To remove both revolts by period two, the player must issue it in period one and settle accounts in period two to recover it. Settlement adds no officials. Collection can only remove officials.

I enumerated the 205 legal opening appointments in Yanchi and 301 each in Yunling and Shouguan, including settlement. No appointment staffs both revolt sites with two officials. The openings are the same across governments.

A revolt remains visible below 18 Merit. The [opening test](../test/counties.test.js) enumerates each first requisition against a generous per-order award bound, including Containment and evening orders. Period one can earn at most four Merit. Period two allows at most four orders with at most three Merit apiece. Even a proclamation under Backed Reports can remove at most three petitions by then, counting the opening petition and two possible spawns. The combined ceiling of 16 falls short. This bound rules out the old shortcut independently of the search.

## What changes with the inspector

For the comparison I deduplicated winning Original action sequences within each county. A plan stops on dismissal. A shorter term can therefore have fewer visits. Every entry below is a replay of a plan from the same set of 29.

| Inspector | Visits | Inspection Censure | Dismissals | Certifications |
| --- | ---: | ---: | ---: | ---: |
| The Accountant | 35 | 12 | 5 | 24 |
| The Magistrate | 33 | 24 | 8 | 21 |
| The Investigator | 33 | 26 | 10 | 19 |

The search also had a chance to plan for each officer. All 86 successful searches under the three inspectors in the later counties included a report with no suppression or protected collection behind it. A transfer qualifies, even when it helped the district. Sixty of those searches repeated an unsupported claim in a previously reported town. Thirty had an Outbreak after an assurance. These totals count successful runs, including rediscovered routes.

| Inspector | Successful searches | Visits on winning routes | Inspection Censure | Wins with repeated unsupported claims | Wins with incoming transfers |
| --- | ---: | ---: | ---: | ---: | ---: |
| The Accountant | 32 | 31 | 0 | 24 | 26 |
| The Magistrate | 28 | 22 | 4 | 19 | 24 |
| The Investigator | 26 | 21 | 1 | 17 | 17 |

The Accountant is particularly easy to satisfy by filing in quiet towns. The Investigator makes exporting unrest hazardous. The Magistrate can make yesterday’s assurances decisive even when the current dispatch concerns another town. Some Yanchi wins avoid inspection entirely by ending before six report points. In Shouguan only two searches with the Investigator found a win, both under the objective that required Certification below 18 Merit. That combination warrants human difficulty testing.

## Search results

The grid used width 32, three tie-breaking seeds and two settings for evening orders. This gives six searches per objective in each row. **Open** allows any win. **Below 18** requires a win before the final Atlas threshold. **Paper** requires at least 18 Merit without removing an incident or earning a Containment award. This last objective is impossible under Backed Reports by construction.

Ranges describe winning routes across all three objectives. Incidents count actual gatherings and strength sums their tiers. Every certified Atlas showed zero incidents. Flat credit is Merit for dispatch alone. Visit marks count inspection Censure. The last column includes Outbreaks too. The named inspectors are the three settings of The Censor.

| County | Appointment | Open | Below 18 | Paper | Period | Incidents | Strength | Merit | Flat credit | Visits | Visit marks | Total Censure |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Jianze | Original | 6 | 6 | 6 | 2–6 | 0–17 | 0–34 | 4–20 | 2–20 | 0 | 0 | 0–4 |
| Jianze | Backed Reports | 6 | 6 | 0 | 2–6 | 0–3 | 0–3 | 4–12 | 0 | 0 | 0 | 0–1 |
| Jianze | Accountant | 6 | 6 | 5 | 2–6 | 0–16 | 0–30 | 4–20 | 2–20 | 0–3 | 0 | 0–4 |
| Jianze | Magistrate | 6 | 6 | 6 | 2–6 | 0–16 | 0–31 | 4–20 | 2–20 | 0–3 | 0–2 | 0–4 |
| Jianze | Investigator | 6 | 6 | 4 | 2–6 | 0–15 | 0–28 | 4–20 | 2–20 | 0–3 | 0–1 | 0–4 |
| Yanchi | Original | 6 | 6 | 1 | 3–5 | 0–13 | 0–24 | 10–18 | 4–18 | 0 | 0 | 1–4 |
| Yanchi | Backed Reports | 6 | 6 | 0 | 4–8 | 0–4 | 0–10 | 8–19 | 0 | 0 | 0 | 1–3 |
| Yanchi | Accountant | 6 | 6 | 1 | 3–5 | 0–14 | 0–27 | 10–18 | 4–18 | 0–3 | 0 | 1–4 |
| Yanchi | Magistrate | 6 | 6 | 0 | 3–4 | 0–1 | 0–1 | 10–12 | 4–6 | 0–1 | 0 | 1 |
| Yanchi | Investigator | 6 | 6 | 0 | 3–4 | 0–1 | 0–1 | 10–12 | 4–6 | 0–1 | 0 | 1 |
| Yunling | Original | 6 | 6 | 0 | 4–6 | 2–5 | 3–12 | 12–20 | 6–16 | 0 | 0 | 2–4 |
| Yunling | Backed Reports | 6 | 6 | 0 | 4–7 | 0–4 | 0–8 | 9–19 | 0 | 0 | 0 | 1–2 |
| Yunling | Accountant | 6 | 6 | 0 | 5–6 | 2–5 | 3–11 | 16–20 | 7–15 | 1–2 | 0 | 2–4 |
| Yunling | Magistrate | 4 | 6 | 0 | 5–6 | 2–5 | 3–13 | 16–20 | 7–14 | 1–2 | 0–1 | 2–4 |
| Yunling | Investigator | 6 | 6 | 0 | 5–6 | 2–6 | 3–15 | 16–20 | 7–13 | 1–2 | 0–1 | 2–4 |
| Shouguan | Original | 6 | 3 | 0 | 4–6 | 1–8 | 1–16 | 12–20 | 6–15 | 0 | 0 | 2–4 |
| Shouguan | Backed Reports | 5 | 3 | 0 | 4–6 | 0–5 | 0–8 | 10–14 | 0 | 0 | 0 | 2–3 |
| Shouguan | Accountant | 5 | 2 | 0 | 4–5 | 1–8 | 1–15 | 13–20 | 6–16 | 1–2 | 0 | 2–4 |
| Shouguan | Magistrate | 4 | 2 | 0 | 4–5 | 1–8 | 1–14 | 13–18 | 6–13 | 1–2 | 0 | 2–4 |
| Shouguan | Investigator | 0 | 2 | 0 | 4 | 1 | 1–2 | 13 | 6–7 | 1 | 0 | 2 |

The grid examined 12,604,152 transitions. Of 360 searches, 233 found a win. Every winning line was replayed with the public legal-action validator. Search seeds affect tie-breaking in the search only. County layouts, inspection dates and targets are deterministic. A missed win says little about whether a better player could win. These measurements establish possible strategies and outcomes. They do not measure a human player’s anxiety.

## Reproduce the results

Use Node 22.18 or later. The first commands verify one win under every new county and appointment. The remaining commands run the full search, aggregate the results, then replay each distinct Original win under every inspector.

```sh
npm ci
npm test
node scripts/balance.js --replay docs/county-replays.json
node scripts/balance.js --county all --government all --inspector all --seeds 1,7,31 --holds both > county-runs.jsonl
node scripts/balance-summary.js < county-runs.jsonl
node scripts/inspectors.js < county-runs.jsonl > inspection-comparison.jsonl
```

The [15 saved routes](county-replays.json) include an inspection under every Censorate appointment. For one county, substitute its lower-case key for `all` after `--county`. The keys for inspectors are `accountant`, `magistrate` and `investigator`. The [earlier study](governments.md) documents the Jianze baseline.
