# 02 · County Register

You are the magistrate of Sedgewater County. Post officials, collect tax and submit memorials to court over a ten-period term. County Register is the Phase 1 working title.

## Run

Use Node 22.12+ and run `npm ci`, `npm test`, and `npm run dev`. For the installable offline version, run `npm run build` and `npm run preview`.

Plan a move on the board. The eye opens the full forecast. The arrow button resolves the move and saves it locally. The book opens the quick guide. The menu includes the full rules, session history, saved position and restart.

## Interface

The planner in `src/play.js` selects complete actions from `legalActions`. The interface uses `simulateAction` for previews and commits that same result. The existing save key, rules and offline update flow are preserved. The fonts and icons are bundled locally. See `public/NOTICE.txt` for licenses.

Draft offers use roster order. The second growth placement can use the first as presence. Escalation follows the tier-addition rule from Hex Grid.

## Balance measurement

Run `npm run balance` for one deterministic beam search per objective with and without evening orders. Each JSON line contains the search settings and a winning action sequence when one is found. The [Phase 2 balance report](docs/phase-2-balance.md) gives the full comparison, replay instructions and limitations.

## Theme

The [Potemkin facades design](docs/potemkin-facades.md) sets out the visual theme: townships as painted fronts kept up for an imperial inspector, with the real unrest showing behind them.
