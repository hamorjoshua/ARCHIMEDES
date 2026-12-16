# 02 · County Register

You have ten periods to persuade an imperial inspector that Sedgewater County is in harmony. The better your reports, the less he sees behind its painted fronts.

## Run

Use Node 22.12+ and run `npm ci`, `npm test`, and `npm run dev`. For the installable offline version, run `npm run build` and `npm run preview`.

Choose an instruction and select a township by its building or sign. The forecast shows what will change. Open it for the full list, then confirm with the arrow to save your move locally. Press and hold a morning order to check its range.

## Reading the map

- **County map** shows actual unrest. Smoke rises over riots and banners mark revolts. The map key explains each marker and opens the township register.
- **Tax calendar** shows the three groups for the current period. At collection, a torn facade warns of an eruption. Plus and minus signs preview the changes.
- **Inspector’s view** shows what would reach the court before your pending move. At 6 assessment the inspector overlooks petitions. At 12 he also overlooks riots. At 18 he stays at court. Concealed unrest can still erupt. Switch back to the county to continue planning.

After the verdict, compare both views of the final county. The Guide and menu include the full rules, journal, memorials, saved position and restart.

## Interface

The planner in `src/play.js` selects complete actions from `legalActions`. The interface uses `simulateAction` for previews and commits that same result. The existing save key, rules and offline update flow are preserved. The fonts, icons, and original AI-generated illustrations in `src/art/` are bundled locally. The town and desk images are sprite sheets. Map roads follow the connections in `src/rules.js`. See `public/NOTICE.txt` for licenses.

Draft offers use roster order. The second growth placement can use the first as presence. Escalation follows the tier-addition rule from Hex Grid.

## Balance measurement

Run `npm run balance` for one deterministic beam search per objective with and without evening orders. Each JSON line contains the search settings and a winning action sequence when one is found. The [Phase 2 balance report](docs/phase-2-balance.md) gives the full comparison, replay instructions and limitations.
