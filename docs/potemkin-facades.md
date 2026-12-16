# County Register: Potemkin facades design

Dec 16, 2026 · @Joshua Hamor

## Problem

County Register looks like a grid of labelled boxes, so its imperial-county setting lives only in the words. On the map, a township is a white card reading "Riot" and "👤 0". Several incidents collapse into notation such as "2×3", and orders are plain grey buttons. A player has to read every label to learn anything, and nothing on screen suggests a county, its officials or the court that judges them.

## Concept

Sedgewater County becomes a Potemkin village: the magistrate keeps up painted fronts for an imperial inspector while the real unrest goes on behind them. The ten periods are the run-up to an inspection tour. The inspector judges the county by what he is shown and what the magistrate's memorials claim.

The setting stays imperial Chinese. The Potemkin story itself is Russian: Catherine the Great's 1787 tour of Crimea. China has its own version. On the Qianlong Emperor's southern inspection tours, local officials staged triumphal arches, decorated shopfronts and cheering crowds along his route. That keeps the existing names, map art and glyphs, and needs no rewrite of the township register.

The theme in one line: **you are scored on how the county looks, not how it is.**

## Why it fits the rules

The theme needs no rule changes, because the rules already reward appearances over reality. The presentation only has to say so.

| Rule as written | What it means in Potemkin terms |
| --- | --- |
| Orders B, C, E, F and H earn report credit when dispatched to a township in range, even if nothing is removed | Assessment is filed paperwork, not peace kept |
| At assessment 6 petitions may remain; at 12 only open revolt counts; at 18 harmony is declared "regardless of the county's condition" | The better the reports, the less of the county the inspector looks at |
| Protection from constables and fortifications blocks an eruption at collection, then expires at the end of the period | A screen put up for the collector; the unrest behind it stays and grows |
| Escort petitioners and Disperse bandits move unrest into a neighbouring township and earn credit for it | Moving the problem out of sight of the inspection route |
| An eruption costs one disgrace mark and the local official | The facade tears and the inspector sees through it |

## Visual language

Each township is drawn as a painted front propped on timber, with the real state of the township showing through a gap in the boards. Every rule state keeps a text equivalent in the township's accessible label.

| Element | Before | After |
| --- | --- | --- |
| Township | White card with name and text | Hall front: tiled roof with upturned eaves, red lacquered pillars, timber braces underneath |
| County Seat | Card with a double border | The yamen: a double-eaved roof |
| Unrest | "Petition", "Riot", "Revolt", or "2×3" for several | One token per incident, on a dark band of bare boards: scroll (petition, strength 1), torch (riot, 2), war banner (revolt, 3). A single incident is also named |
| Riot or revolt present | Nothing extra | Smoke rises above the roof for a riot; a red banner pokes above it for a revolt |
| Officials | "👤 0" | One figure in a winged cap per official; "No official" when vacant. Officials about to be appointed are drawn in red; those about to be lost are struck out |
| Protection | Shield icon and number | Town-wall icon and number |
| Eruption preview at collection | Red outline | Red outline plus a tear running down the facade |
| Roads | Grey dashed lines | Packed-earth roads with a darker verge |
| Cash | Generic coins icon | Square-holed cash coin |
| Map legend | "1 Petition · 2 Riot · 3 Revolt, the number is its strength" | "Behind the painted fronts:" each token with its strength |

## Wording

The court's abstract standard becomes the inspector's attention: how closely he looks depends on assessment. Order names and rule terms stay as they are.

| Assessment | Short note (under Assessment) | Inspector's tour panel | What it means |
| --- | --- | --- | --- |
| 0–5 | Sees all unrest | He walks every street | Every township must look quiet when he passes |
| 6–11 | Overlooks petitions | He rides by in a palanquin | Petitions go unseen behind the curtains; riots and revolts do not |
| 12–17 | Sees only revolt | He watches from the river barge | From the water only an open revolt can be seen |
| 18 | Harmony declared | He stays at court and reads your memorials | Harmony is declared, whatever stands behind the facades |

Other text changes:

- **Goal:** "Persuade the imperial inspector to declare harmony within ten periods."
- **Opening guide step:** the magistrate serves while the inspector tours the province; he judges the county by what he is shown and what the memorials claim; officials collect the tax and keep the facades standing.
- **Report to court guide step:** "The better your memorials read, the less the inspector looks."
- **Rules:** "The court's standard" becomes "The inspector's standard", with one framing sentence. The thresholds are unchanged.
- **Map heading overline:** "The county as shown to the inspector".
- **Bottom panel:** "Court scrutiny" becomes "The inspector's tour".

## Prototype status

Most of this design is already built in a working prototype on branch `claude/focused-sagan-1qv95d` of the ARCHIMEDES repository. All 17 tests pass and the production build succeeds.

| Part | State |
| --- | --- |
| Hall roofs and pillars, incident tokens, official figures, wall icon, earth roads, cash coin | Committed and pushed |
| Facade braces, gap-in-the-boards band, smoke and banner above roofs, torn facade on eruption | Committed and pushed; checked at desktop and phone widths |
| Inspector wording: goal, guide steps, rules section, assessment notes, inspector's tour panel, map overline and legend | Committed and pushed |
| Phone map height raised from 59vw to 68vw so smoke clears the row above | Committed and pushed |
| Order cards and the Appointments panel | Unchanged: still plain buttons |

## Open questions

- [ ] Should the order cards look like edict slips with a red seal, and should protection orders be renamed as stagecraft (for example, "Raise a painted wall" for Fortify the town)?
- [ ] Should the inspector appear on the map, for example a palanquin or barge moving along the roads as assessment rises?
- [ ] Does the game keep the title County Register, or take one that names the theme?
- [ ] Should the ending text speak in facade terms, for example a victory that admits nothing behind the fronts has changed?
- [ ] Is the dark band behind the tokens clear enough to read as "behind the boards" without the legend?
