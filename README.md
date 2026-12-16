# 02 · County Register

The court has proclaimed the Great Pacification. The Emperor has commissioned *The Atlas of Perfect Harmony* to record the peace His Majesty has brought to the realm. As magistrate of Sedgewater County, you have ten periods to secure Certification.

Merit is the court’s recognition of your service in the Great Pacification. Each award pairs the local outcome with the account sent to court. Open **Memorials** to reread them alongside the Imperial Secretariat’s instructions.

## Run

Use Node 22.12+ and run `npm ci`, `npm test`, and `npm run dev`. For the installable offline version, run `npm run build` and `npm run preview`.

Choose an instruction and select a township by its building or sign. Grey choices show the posts and measures ahead. Open a roster entry for details. The forecast shows what will change. Open it for the full list, then confirm with the arrow to save your move locally. Press and hold a morning order to check its range.

## Reading the map

- **County map** shows actual unrest. Smoke rises over riots and banners mark revolts. The map key explains each marker and opens the township register.
- **Tax calendar** shows the three groups for the current period. An Outbreak at collection adds one Censure and costs a local official if present. Plus and minus signs preview the changes.
- **Atlas** shows the last confirmed position as it will appear at court. The first instruction is *Faithful Survey*. At 6 Merit petitions become *Evidence of Good Government*. At 12 riots become *Matters of Local Administration*. At 18 the court certifies an *Imperial Exemplary County* regardless of conditions. Unrest absent from the painting can still cause Outbreaks in the County. Enlarge the painting to examine a township, then return to your draft.

After the verdict, compare both views of the final county. The Guide and menu include the full rules, journal, memorials, saved position and restart.

## Interface

The planner in `src/play.js` selects complete actions from `legalActions`. The interface uses `simulateAction` for previews and commits that same result. The existing save key, rules and offline update flow are preserved. The fonts, icons, and original AI-generated illustrations in `src/art/` are bundled locally. The town, desk and incident images are sprite sheets. The Atlas uses a separate watercolor of the same nine landmarks. Its scenes and Certification share the visibility rule in `src/rules.js`. Map roads follow the connections in `src/rules.js`. See `public/NOTICE.txt` for licenses.

Draft offers use roster order. The second growth placement can use the first as presence. Escalation follows the tier-addition rule from Hex Grid.

## Balance measurement

Run `npm run balance` for one deterministic beam search per objective with and without evening orders. Each JSON line contains the search settings and a winning action sequence when one is found. The [Phase 2 balance report](docs/phase-2-balance.md) gives the full comparison, replay instructions and limitations.
