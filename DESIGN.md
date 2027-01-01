# Design spec: the county magistrate (code names ARCHIMEDES + JANUS)

> **The names are provisional code names.** "ARCHIMEDES" (this repository), "JANUS" (a sibling prototype whose main mechanic has been folded in here), and the current in-game titles "02 · Tile Grid" and "Tactile Uncoverer" are all placeholders. Do **not** derive design, theme, mechanics, art, in-game names or the final title from any of them, or from the people and myths they refer to. The theme is defined in this document, not by the names. The final title is undecided.

This document is written for an agent developing the prototype into a full game. Read it in full before changing anything.

## 0. How to read this spec

Every design statement carries a status:

- **[DECIDED]**: settled by the owner. Implement as written.
- **[DIRECTION]**: the intended direction. Implement it, but keep it easy to adjust.
- **[EXPERIMENT]**: a mechanic to try. Implement it behind a switch (a named constant or setting) with the current behaviour still available, so the owner can playtest both.
- **[OPEN]**: an unresolved question for the owner to settle by playtesting. **Do not decide it.** Keep the current behaviour, or make it switchable, and list it in your summary.

When something isn't covered here, choose the option that changes the rules least, and flag it.

## 1. Pitch

**[DECIDED]** You are the magistrate of a troubled county in a fictional empire in the style of imperial China, serving a short term. Your officials collect the taxes that fund you, and they're the first thing an angry township goes after. Unrest follows the tax calendar around the county. Your real job is the one every magistrate understood: keep the court believing your county is in harmony. The better your memorials to the court, the less closely the court looks. Write enough good ones and it will declare harmony, whatever is actually happening.

## 2. Series tone (shared with the code-name HERMES and CASTOR games)

**[DECIDED]** The themed games in this series share a signature tone: **grand strategy seen from an odd, slightly absurd angle, played completely straight.**

- The player is the one competent person inside a ridiculous arrangement. Here: an imperial bureaucracy that judges a county by its paperwork.
- The humour comes from the *system*, which is true to how bureaucratic power actually worked. **Never write jokes, puns or winks.** Write it dry and let the arrangement be funny.
- Grand-strategy flavour (court, memorials, officials, censors, terms of office), seen through a small, readable board.

**[DECIDED]** Each themed game has its **own setting**. This one does not share a world with the others (Viking archipelago, quasi-Roman republic).

## 3. Setting and sensitivity

**[DECIDED]** A **fictional empire in the style of imperial China**: invented dynasty, province, county, townships and characters. Don't depict real historical persons or a specific real reign.

**[DECIDED] Treat the culture with respect.** The satire targets *bureaucracy and power*, which is universal, never Chinese people or culture. Specifically:
- No stereotypes, caricatured speech, or "exotic" framing.
- No faux-Chinese "chop suey" display fonts. Use a good, legible typeface; if Chinese characters appear (e.g. seals), they must be correct and meaningful.
- Ground visuals and terminology in real references (period administrative practice, painting, seals, documents) rather than pop-culture shorthand.

**Historical grounding (inspiration, not content):**
- County magistrates governed large populations with very few officials, and were judged largely on taxes collected and order kept. Their terms were short.
- Officials reported to the court through formal written memorials.
- The **Censorate** was a real institution: its officials investigated and impeached other officials. That supports the inspector variant of the meter (8.3).
- The proverb "Heaven is high and the emperor is far away" captures the tone.

## 4. Theme and mapping

| Mechanic (engine term) | Fiction |
|---|---|
| Node N0–N8 (3 × 3) | A township of the county |
| N4, linked to every node | **The county seat**, where your office (the yamen) stands |
| Presence (per node) | **Your officials** posted in a township. Two or more = a well-staffed township ("reinforced") |
| Output track | Tax revenue (coins per day) |
| Capacity track | Orders you can issue per day (tiles per turn) |
| Uncovering a token | Appointing an official: it raises revenue or capacity, and puts someone where unrest can reach them |
| Coins | Strings of cash |
| Turn (10) | A period of your **term of office** |
| Threat tier 1 / 2 / 3 | Grumbling and petitions / riots and bandits / open revolt |
| Attack / Rise / Spawn rotation | **The tax-collection calendar.** Townships in collection week erupt (attack), the next lot grumble louder (rise), and the next gain new agitators (spawn). Your own revenue drives the unrest |
| Attack breaks through (power − shield ≥ 2) | A township in flames: a mark against you (scar), and one of your officials there flees or is killed |
| 5 scars | **Dismissed in disgrace** |
| No presence left | No officials left; the county is ungovernable |
| Turn 10 without victory | Your term ends without the court declaring harmony |
| Meter P | **The court's assessment of you**, built from your memorials |
| Clearance tiers (meter 0–5 / 6–11 / 12–17) | The court's attention narrows: first any unrest worries it, then only riots and revolt, then only open revolt |
| Meter 18 | **The court declares harmony in your county** (immediate victory), whatever is actually happening |
| Crossing meter 6 and 12 (+1 coin) | A commendation and a stipend from the court |
| Grow & draft | Appoint one official and take on a new kind of measure |
| Grow twice | Appoint two officials nearby, plus a little cash |
| Recover (+2 coins) | **Settle the accounts**: every spent order becomes available again |
| Held tile (from JANUS) | **Morning requisition, evening dispatch**: commit the order and the cash before the day's trouble, then send it where the trouble actually broke out |

Suggested names for the tiles (all [DIRECTION]; keep each tile's effect exactly as in 5):

| Tile | Effect | Fiction |
|---|---|---|
| A | Shield 2, range 1 | Post constables |
| B | Hit 1, +1 meter, range 1 | Arrest the ringleaders |
| C | Push a tier 1 to a neighbour, +1 meter, on presence | Escort the vagrants into the next township |
| D | Hit 2, range 1 (2 if reinforced) | Militia sweep |
| E | Push a tier 2 to a neighbour, +3 meter, range 1 | Chase the bandit gang into the next township, and report it dispersed |
| F | Clear a tier 3 or two tier 2s, +1 meter, on a reinforced township | Call in the garrison |
| G | Shield 3, range 2, +2 meter if it blocks an attack | Fortify the town |
| H | Hit 1 here and in every neighbour, +1 meter, range 1 | Proclamation and rewards for informants |

**[DECIDED]** Push tiles moving trouble into a neighbour is the heart of the joke: you don't solve the problem, you relocate it and report it solved. Keep it.

## 5. Current implementation (as of this spec)

Plain JavaScript, Vite, installable offline PWA, portrait mobile. No framework. This repository uses the **numbered-series framework** shared with nine sibling prototypes.

| File | Role |
|---|---|
| `src/rules.js` | Game rules: `initial`, `choices`, `resolve`, `edges`, `HELD_RANGE_FROM`, `holdable` |
| `src/engine.js` | Generic wrapper: `initRun`, `legalActions`, `simulateAction` (validates legality, clones, resolves) |
| `src/play.js` | Game-specific view: phase screens, guide, stats, end text, move descriptions |
| `src/ui.js` | Generic app shell: plan / preview / commit, history, save (`localStorage` key `tactile-uncoverer-save-v1`), menus |
| `src/map.js`, `src/pieces.js`, `src/glyphs.js`, `src/util.js` | Board layout and drawing helpers, icons, utilities |
| `src/frame/`, `vite.config.js`, `public/` | The shared app frame (installing, offline play, updates, iPhone screen fit), its settings, and the icons. See [`src/frame/README.md`](src/frame/README.md) |
| `src/info.js` | Game id, title, name, goal line, accent colour |
| `index.html` | Page, plus the **full rules text** shown in the in-game rules dialog (`#rule-text`) |
| `test/` | `planner.test.js` (every legal action is reachable from the UI's buttons), `transitions.test.js` (rules), `presentation.test.js` (title consistency; no "undefined" or Greek script in visible text) |
| `.github/workflows/deploy.yml` | Builds, tests and publishes to GitHub Pages on push to `main` (detects the Pages source) |

### Exact current rules
- **Board:** nodes N0–N8 in a 3 × 3 grid with orthogonal links; N4 also links to every other node.
- **Start:** 1 presence on N4. Threats: N0 [2], N2 [1], N8 [2]. Coins 0, meter 0, scars 0, turn 1. Ready tiles A, B, C, D. Draft pool E, F, G, H (offered two at a time, in that order).
- **Tracks:** Output 0–5 (income 1 + Output, so 1–6 per turn). Capacity 0–4 (tiles per turn: 1, 2, 2, 3, 4).
- **Turn sequence:**
  1. **Growth** (choose one):
     - Grow & draft: place 1 token from either track on a node within range 2 of presence, and draft one of the two offered tiles (or +2 coins if the pool is empty).
     - Grow twice: place 2 tokens within range 1 (the second may use the first as presence), +1 coin.
     - Recover: all spent tiles become ready, +2 coins.
     Then income: + (1 + Output).
  2. **Select:** choose up to Capacity ready tiles with total cost ≤ coins, in play order, and pay. **One of them (not A or G) may be held.**
  3. **Tiles:** resolve the non-held tiles in order, each with a target in range of presence. A tile with no legal target is spent. Victory is checked after every tile.
  4. **Threats:** with `i = turn % 3` and sets `[0,4,8] [1,3,5] [2,6,7]`:
     - set `i` attacks: for each node, if threat power − shield ≥ 2, +1 scar and −1 presence there. Defeat at 5 scars or 0 presence. Else, if power ≥ 2 and a G shield is there, +2 meter.
     - set `i + 1` rises: each occupied node gains a tier 2 (or a tier 3 if it already has a tier 2).
     - set `i + 2` spawns: the lowest-id node in the set next to any threat gains a tier 1.
  5. **Held tile:** if one is held, it resolves now against the post-threat board. Range comes from presence after the attack by default (`HELD_RANGE_FROM = "after"`; `"before"` uses presence at selection). Victory checked.
  6. **Cleanup:** shields and G bonuses reset. If turn 10 ends without victory: defeat. Else turn + 1.
- **Tile costs and effects:** A 1, B 1, C 0, D 2, E 2, F 3, G 1, H 2; effects as in the table in section 4. Destroying a tier 2 gives +1 meter, a tier 3 +2.
- **Victory:** after any tile or G bonus, if every remaining threat's tier ≤ floor(meter / 6). So at meter 0–5 you must clear everything; at 6–11, tier 1 may remain; at 12–17, tiers 1–2 may remain; at 18, victory regardless.
- **Seed:** the start state is the same for every seed, and the UI always starts seed 1, so every run is identical.

### Known balance facts
- Before held tiles were added, search found exactly one winning approach: ignore the threats, take 3 scars, and push the meter to 18 by turn 5, mainly through flat meter bonuses on tiles (E's +3 in particular). In the fiction, that is **cooking the books**. Whether held tiles change this hasn't been measured.

## 6. JANUS's held tile, in this theme

**[DECIDED]** JANUS's one surviving idea is **deferred aim**: commit to a tool before the threats act, choose its target after. It is implemented (5, step 2 and 5).
- Fiction: you requisition the troops and pay for them in the morning, and decide in the evening where to send them, once you've seen where the bandits struck.
- Shields can't be held: you post constables *before* trouble, not after.
- **[DECIDED] Left out of JANUS on purpose:** its conveyor and zone letters (the tax calendar does that job), separate fast/slow effects per tile, cooldowns, scar cascades. Don't add them back.
- **[OPEN]** Held-tile range: after the attack (troops need a local official to guide them, so a lost official shrinks your reach) or before (the orders follow the morning's map). Both have a story. Keep the switch.
- **Convolution check:** if a new player needs more than the one-sentence rule to understand holding, or most turns have an obvious "always hold X", report it. It may need to come out.

## 7. Presentation

### 7.1 Visual identity [DIRECTION]
- The county map, drawn in a style grounded in real period references: ink-and-wash painting, administrative maps, paper and seals. Pick one approach and hold it everywhere.
- Townships, officials, unrest levels and the county seat readable at phone size and distinguishable without colour.
- The collection calendar (which townships erupt, rise and spawn this turn) is always visible on the board, as now.
- **Memorials** are a visible artefact: each report to court appears as a document, and the court's assessment as seals or marks accumulating.

### 7.2 Readability [DECIDED]
- Keep the plan / preview / commit flow, the forecast, and the full rules dialog.
- Every number explainable in fiction ("Township of [name]: riot (2), 1 official posted").
- The clearance tier ("the court currently cares about: riots and revolt") stays clearly shown.

### 7.3 Audio [DIRECTION]
Optional and off by default. Sparse: brush on paper, a seal stamp, a gong at a declaration.

## 8. Mechanics roadmap

### 8.1 Keep as is [DECIDED]
- Officials raise your economy *and* expose you (the dual role of presence).
- The rotating collection calendar.
- The sliding win condition (the court's narrowing attention).
- Push tiles relocating trouble.
- Held tiles (6).

### 8.2 Measure first [DIRECTION]
Build a solver or beam-search harness over `rules.js` (pure and deterministic) and report: winning strategies, whether "cook the books" still dominates with held tiles, and how often held tiles are used by strong play. No tuning without owner sign-off.

### 8.3 Merit and inspections [EXPERIMENTAL]

The magistrate chooses Original, Backed Reports or The Censor when taking office. Original remains the default. Backed Reports rewards actual removals and blocked Outbreaks. The Censor permits inflated dispatches. At appointment choose who will examine each six points of report credit. The Accountant ranks open credit, the Magistrate compares assurances with later conditions and the Investigator follows incoming transfers. Any remaining incident there costs one Censure before the court checks Certification.

The [three-government study](docs/governments.md) records the experimental parameters and results. Play the Censorate case files to test whether a player sees the risk before dispatch. The long-term choice of government and tuning remain open.

### 8.4 Counties and institutional memory [EXPERIMENTAL]

Jianze preserves the introductory opening. Yanchi, Yunling and Shouguan each use a fixed landscape, roads, initial posts, unrest, local wealth and collection groups. A prosperous town rewards staffing. An Outbreak where people need relief drains the Treasury. The appointment screen exposes the opening register and the inspector’s method before the player commits.

The term archive retains the facts behind each award, transfer, Outbreak and visit. The sealed report stays fixed. A clerk adds dated notes when later events contradict it. Inspectors close local totals while preserving the court’s expectations. The Register seal previews the destination. No random draw determines a visit.

The [county study](docs/counties.md) compares the same dispatch histories across inspectors and explains the two new playable cases.

### 8.5 The County’s Last Word [DECIDED]

The imperial verdict stands. Keep the proclamation intact and show the court’s return with the final Atlas. Let the player unfold the local record in their own time. Its first figures compare the actual number of incidents with the number acknowledged by the court. Rank omissions by count, then total strength, then register order. When no incident is omitted, an earlier assurance may still be contradicted by present unrest. A genuinely quiet county needs no invented discrepancy.

At appointment offer two troubled townships and the choice to give no undertaking. The private promise is to leave the chosen town peaceful. Test it against that town’s final Register on every exit from office. It has no bearing on Merit, Censure, inspection priority or victory.

Keep the facts of a term separate from the inspector’s open ledger. A visit closes the latter. A township file, a memorial and the final scroll all refer to the same dated receipts. A missing earlier record is unavailable. County illustrations show how the same incident may be painted under different imperial instructions. Date the treatments used in a term and distinguish the painter’s studies from the evidence.

The [illustrated study](docs/last-word.md) compares the two Wufeng decisions and two identical proclamations in Jianze. Its examples are playable from **Menu → Final scrolls**.

### 8.6 Other ideas [OPEN]
- A well-staffed township (2+ officials) is harder to scar, making stacking officials a real defensive choice.
- A third track (e.g. reach: placement range).
- Final title.

## 9. Development phases

Do them in order. Each phase ends with tests passing, a production build, and a short summary for the owner listing anything flagged [OPEN].

### Phase 1: Theme pass (no rule changes)
- Visual identity, the county map, officials, unrest, the calendar, memorials; tile names; copy, guide and the full rules text (`index.html`) in the magistrate's dry, official voice; a short opening that sets up the county and the term.
- **Acceptance:** `rules.js` behaviour unchanged (existing tests pass; update only text assertions); every rule in section 5 still visible and explained in fiction; works offline, in portrait, and with reduced motion; the sensitivity rules in section 3 are met.

### Phase 2: Measurement
- Solver harness and balance report (8.2).

### Phase 3: Meter experiments
- 8.3 behind a switch, with tests and solver results for each setting.

### Phase 4: Variety and content
- County appointments, institutional memory, the Censorate case files and the two accounts at the close of office (8.4–8.5).

## 10. Engineering constraints

- Keep `rules.js` **pure and deterministic**: no DOM, no time, no unseeded randomness. If randomness is added, seed it and store the seed in the state.
- `test/planner.test.js` checks that **every legal action is reachable through the UI**. Keep it passing for every new mechanic; add a reachability test for each new phase.
- Every new rule gets a test. Existing tests must keep passing; change a test only when a rule deliberately changes, and say so.
- **Saves:** the save key is `tactile-uncoverer-save-v1`, and a stored position is only loaded if it's still legal. If the state shape changes incompatibly, change the key (e.g. `-v2`) or migrate. Never crash on an old save. (The held-tile fields are optional, so older saves still load.)
- The in-game full rules live in `index.html` (`#rule-text`); keep them in step with `rules.js`.
- `test/presentation.test.js` checks that the page title, manifest name and rules heading match `info.js`. Update all of them together when retitling.
- Offline PWA: all fonts and art bundled locally and licensed, with credits added to `public/NOTICE.txt`. No external network requests at runtime.
- Portrait mobile first. Touch targets at least 44 px. Respect `prefers-reduced-motion`. Keep ARIA labels meaningful in fiction.
- The framework files (`ui.js`, `pieces.js`, `map.js`, `util.js`) are shared in spirit with nine sibling repositories, but each repository has its own copy. Changes here don't propagate, so change them freely if the theme needs it.
- Publishing: pushing to `main` runs `.github/workflows/deploy.yml`.

## 11. Non-goals

- No sharing a world with the other themed games.
- No real historical persons, no specific real reign.
- No stereotyping or caricature (section 3).
- No multiplayer.
- No jokes in the writing (section 2).
