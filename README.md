# 02 · Perfect Harmony

The court has proclaimed the Great Pacification. The Emperor has commissioned *The Atlas of Perfect Harmony* to record the peace His Majesty has brought to the realm. As county magistrate, you have ten periods to secure Certification.

Merit is the court’s recognition of your service in the Great Pacification. Each award pairs the local outcome with the account sent to court. Open **Memorials** to reread them alongside the Imperial Secretariat’s instructions.

## Take office

Select **Choose county, government & undertaking** above the planner or **Menu → County, government & new term**. Expand **Opening Register and tax roll** to compare staffing, incidents, wealth and collection dates before beginning a term.

You may privately undertake to leave one of two troubled townships peaceful. Open the tied document to follow its file. The undertaking carries no Merit or penalty. It is kept if there is no unrest in that township when you leave office, whatever the Emperor decides.

| County | Circumstances | Opening problem |
| --- | --- | --- |
| Jianze | The river changed course. Ferry markets dispute the tolls. | The introductory district retains its original roads, single official, roster and two-period solution. |
| Yanchi | Private salt licences have been revoked. | Two officials share the Salt Office. The wealthy ports can fund the campaign. |
| Yunling | Frost ruined the tea crop. The assessed tax is unchanged. | The uplands need relief while the merchants control the lower valley. |
| Shouguan | The garrison has gone three winters without pay. | Three isolated posts must hold nine roads and confront two revolts. |

In the three later counties, **Request imperial assistance** is already on hand. At collection, a staffed wealthy town (+) pays one extra cash if it avoids an Outbreak. An Outbreak in an impoverished town (−) costs one cash in relief, down to zero. Accounts settle in tax-roll order.

## Choose a government

The county and government are fixed for the term.

- **Original** keeps the existing Merit awards, including credit for dispatching an order that changes nothing.
- **Backed Reports** rewards removing incidents and preventing Outbreaks. A transfer alone earns no Merit.
- **The Censor** keeps dispatch credit. Select an inspector at appointment. Every six points of flat report credit bring a visit after the order takes effect. Any remaining unrest there costs one Censure before Certification.

## What the court remembers

Every award creates an assurance in the named town. **Menu → Memorials to court** pairs the sealed report with subsequent entries. Open the township file to follow an Outbreak back to an earlier assurance or trace a transfer to the receiving office. This record lasts through reloads. Older terms continue in Jianze under their original government. Older Censorate terms use the Accountant. The clerk can recover surviving reports and routes from older saves, but missing local events remain unknown.

| Inspector | First priority |
| --- | --- |
| Shen Heng · The Accountant | Most outstanding flat report credit, filed at the origin of the dispatch. |
| Lu Zheng · The Magistrate | In towns with an assurance, one point per current incident, two per subsequent Outbreak and one per further unsupported assurance. Suppression or an Outbreak prevented supports a claim. |
| Wei Xun · The Investigator | Most petitions and riots received by transfer, even if they moved on. |

Ties go to outstanding report credit and then register order. A visit clears the selected town’s running totals. The court retains the promise of order. The red **察** seal marks the first file and moves as you aim a dispatch. Open the portrait to see the confirmed ledger. Striped seals show pending credit.

Try **Menu → Censorate case files → The pass at dusk** to compare three inspectors facing the same order. **The Wufeng memorials** lets you reopen the morning that led to a disastrous final dispatch. Practice leaves your own term untouched. The [county study](docs/counties.md) contains solutions, measurements and replay instructions. The [earlier government study](docs/governments.md) covers Jianze with the Accountant.

## The County’s Last Word

Read the verdict and the final Imperial Atlas. Expand the court’s list of accomplishments or an inspector’s findings. **Unfold the County Account** to open your undertaking, read the Yamen Register and examine the greatest discrepancy. Select a township in either painting to follow its entries back to their memorials.

**Menu → Final scrolls** contains completed terms you can examine without replacing your save. Start with **Compare the two endings** in Yunling. Then read the **First certificate** and **Second certificate** in Jianze. The Emperor issues the same proclamation twice. The first Register is quiet. The second lists ten incidents, four in the very township the magistrate promised to leave peaceful.

The [illustrated study](docs/last-word.md) explains the reconstructions, the evidence behind the accounts and the checks on the fifteen published routes.

## Run

Use Node 22.18 or later and run `npm ci`, `npm test`, and `npm run dev`. For the installable offline version, run `npm run build` and `npm run preview`.

**Updating an installed copy** · Select **Load update** at the top of the screen when a new version is ready. Older builds can obscure this button. Once the update has downloaded, close all game tabs and windows, allow the new version to activate and reopen the game. Keep the site’s stored data to retain the current term.

`npm run test:browser` builds the game and replays the county routes offline in Chromium. It uses `/usr/bin/chromium`, `CHROME_PATH` or a browser installed with `npx playwright-core install chromium`. See the [browser checks](docs/last-word.md#verification) for coverage.

Choose an instruction and select a town by its building or sign. Grey choices show the posts and measures ahead. Open a roster entry for details. The forecast shows what will change. Open it for the full list, then confirm with the arrow to save your move locally. Press and hold a morning order to check its range.

## Reading the map

- **Yamen Register** shows actual unrest in ink. A single gathering represents each kind of disturbance in a town. The markers show exact counts, officials and Containment. Tap the district name or open the map key for the **district gazetteer**, with the names, local histories, roads and tax calendar of the nine towns.
- **Tax calendar** shows the three groups for the current period. An Outbreak at collection adds one Censure and costs a local official if present. Plus and minus signs preview the changes.
- **Imperial Atlas** shows the last confirmed position as it will appear at court. Under *Faithful Survey* the same gatherings appear in color. At 6 Merit the court paints petitions as signs of good government. At 12 a riot might become a silk market or a lantern procession. At 18 revolts become ceremonies and the court declares the county exemplary. Reinterpreted incidents can still cause Outbreaks.
- **Compare** opens both paintings without the map controls. Select a town for a closer look. Choose **Side by side** to see both paintings together, or drag the divider across the scene. Closing the comparison preserves your draft.

The Guide and menu include the full rules, journal, memorials, saved position and restart.

## Interface

The planner in `src/play.js` selects complete actions from `legalActions`. The interface uses `simulateAction` for previews and commits that same result. The existing save key and offline update flow are preserved. The fonts, icons, and original AI-generated illustrations are bundled locally. See `public/NOTICE.txt` for licenses.

Each paired landscape in `src/art` uses an 887 × 887 coordinate system per painting. The inspector portrait sheet has three equal columns. In `src/scenes.js`, each town has a sign, an inspection crop and positions for one, two or three gatherings. Each figure sheet uses three rows (petition, riot, revolt) and three columns (ink, faithful color, imperial reinterpretation). The Atlas and Certification use the same `recorded` rule in `src/rules.js`. The roads, opening pieces, wealth and tax groups in `src/counties.js` drive the interface and legal actions. The ledger, seal and inspection all rank the same evidence in `src/records.js`.

Draft offers use roster order. The second growth placement can use the first as presence. Escalation follows the tier-addition rule from Hex Grid.

## Balance measurement

Run `npm run balance` for one deterministic beam search per objective with and without evening orders. Each JSON line contains the search settings and a winning action sequence when one is found. The [Phase 2 balance report](docs/phase-2-balance.md) gives the full comparison, replay instructions and limitations.
