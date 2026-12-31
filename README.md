# 02 · Perfect Harmony

The court has proclaimed the Great Pacification. The Emperor has commissioned *The Atlas of Perfect Harmony* to record the peace His Majesty has brought to the realm. As magistrate of Jianze Xian, you have ten periods to secure Certification.

Merit is the court’s recognition of your service in the Great Pacification. Each award pairs the local outcome with the account sent to court. Open **Memorials** to reread them alongside the Imperial Secretariat’s instructions.

## Choose a government

Select **Government** above the planner or **Menu → Government & new term**. Each appointment uses one system throughout. Older saves continue under Original.

- **Original** keeps the existing Merit awards, including credit for dispatching an order that changes nothing.
- **Backed Reports** rewards removing incidents and preventing Outbreaks. A transfer alone earns no Merit.
- **The Censor** keeps dispatch credit. Each six points bring a visit to the township with the most outstanding credit. Any unrest there costs one Censure before Certification. Open the seals to review the ledger. Striped seals show the pending order.

Try **Menu → Censorate case files → The fifth mark** to play a decision at 15 Merit and 4 Censure. Practice leaves your saved appointment untouched. See the [three-government balance study](docs/governments.md) for results and reproduction commands.

## Run

Use Node 22.12+ and run `npm ci`, `npm test`, and `npm run dev`. For the installable offline version, run `npm run build` and `npm run preview`.

Choose an instruction and select a town by its building or sign. Grey choices show the posts and measures ahead. Open a roster entry for details. The forecast shows what will change. Open it for the full list, then confirm with the arrow to save your move locally. Press and hold a morning order to check its range.

## Reading the map

- **Yamen Register** shows actual unrest in ink. A single gathering represents each kind of disturbance in a town. The markers show exact counts, officials and Containment. Tap the district name or open the map key for the **Gazetteer of Jianze**, with the names, local histories, roads and tax calendar of the nine towns.
- **Tax calendar** shows the three groups for the current period. An Outbreak at collection adds one Censure and costs a local official if present. Plus and minus signs preview the changes.
- **Imperial Atlas** shows the last confirmed position as it will appear at court. Under *Faithful Survey* the same gatherings appear in color. At 6 Merit the court paints petitions as signs of good government. At 12 a riot might become a silk market or a lantern procession. At 18 revolts become ceremonies and the court declares Jianze an exemplary district. Reinterpreted incidents can still cause Outbreaks.
- **Compare** opens both paintings without the map controls. Select a town for a closer look. Choose **Side by side** to see both paintings together, or drag the divider across the scene. Closing the comparison preserves your draft.

After the verdict, compare both views of the final district. The Guide and menu include the full rules, journal, memorials, saved position and restart.

## Interface

The planner in `src/play.js` selects complete actions from `legalActions`. The interface uses `simulateAction` for previews and commits that same result. The existing save key and offline update flow are preserved. The fonts, icons, and original AI-generated illustrations are bundled locally. See `public/NOTICE.txt` for licenses.

Both halves of `src/art/sedgewater.webp` share an 887 × 887 coordinate system. In `src/scenes.js`, each town has a sign, an inspection crop and positions for one, two or three gatherings. Each of the four figure sheets has three rows (petition, riot, revolt) and three columns (ink, faithful color, imperial reinterpretation). The town and kind select the sheet, so adjacent towns always differ and the paintings need no separate saved state. Jianze, the district seat, has its own court scenes. The Atlas and Certification use the same `recorded` rule in `src/rules.js`. Its road network also determines the roads drawn on the Register.

Draft offers use roster order. The second growth placement can use the first as presence. Escalation follows the tier-addition rule from Hex Grid.

## Balance measurement

Run `npm run balance` for one deterministic beam search per objective with and without evening orders. Each JSON line contains the search settings and a winning action sequence when one is found. The [Phase 2 balance report](docs/phase-2-balance.md) gives the full comparison, replay instructions and limitations.
