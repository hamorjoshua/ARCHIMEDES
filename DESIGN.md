# 02 · Tile Grid (Tactile Uncoverer): design notes

Living brainstorm doc.

## Pitch
A defensive engine-builder on a 3×3 graph. Uncovering presence tokens from your tracks builds your economy and spreads you across the board, and your presence on the board is what threats attack.

## Core loop
- **Growth:** move tokens off the Output (income) or Capacity (tiles per turn) track onto nodes near your presence, drafting a new tile; or Recover spent tiles.
- **Select & resolve:** buy tiles with coins and resolve them in order (shield, damage, push, clear), gaining Meter P.
- **Threat phase:** a fixed rotation of node sets (Attack / Rise / Spawn) acts. An attack that gets through scars the node and permanently removes one presence.
- **Win:** the clearance target loosens as the meter rises: clear all threats, then only tiers 2–3, then only tier 3, and at 18 meter you win immediately. **Lose:** 5 scars, no presence left, or the end of turn 10 without a win.

## What's interesting
- **Presence does two jobs.** Every token you move off a track raises income or capacity *and* adds a target on the board. Growing your economy means exposing yourself.
- **A sliding win condition.** Raising the meter *lowers the bar*: an unusual and satisfying form of progress.
- **Telegraphed rotation.** You always know which nodes attack, rise and spawn next, so you can plan around it.

## What isn't working yet
- **The meter and the board don't affect each other.** Tiles give meter just for being played (E +3, B/C/H +1), whatever they hit. Search finds one winning line: ignore the threats, take 3 scars, reach 18 meter by turn 5. Once you see that, presence and threats stop mattering.
- **Every run is the same.** The starting state doesn't depend on the seed, and the UI always starts from seed 1.

## Ideas
- **Meter only from doing work on the board:** destroying threats (T2 +1, T3 +2 already exist), shields that block an attack (G already does this), or holding presence on a node that gets attacked. Remove the flat meter from tiles.
- **Scars cost meter** (e.g. −2 each). Then ignoring the board is no longer free.
- Make the Tier IV instant win rarer: raise it to 24, or require "no T3 *and* fewer than N scars".
- Make the draft vary by seed, and randomise the starting threats a little.
- A third track (e.g. Reach: placement range) to make uncovering choices richer.

## Open questions
- Should a node with presence 2+ (reinforced) be harder to scar, not just a key to some tiles? That would make stacking presence a real defensive choice.
