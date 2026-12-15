import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { id, name } from "../src/info.js";
import { initRun, legalActions, simulateAction } from "../src/engine.js";
import { reach } from "../src/rules.js";
import { view, guide } from "../src/play.js";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("browser title, rules and installed name use the same game label", () => {
  const title = `${String(id).padStart(2, "0")} · ${name}`;
  const html = read("index.html");
  const manifest = JSON.parse(read("public/manifest.webmanifest"));
  assert.equal(manifest.name, title);
  assert.equal(manifest.short_name, name);
  assert.ok(html.includes(`<title>${title}</title>`));
  assert.ok(html.split('id="rule-text">')[1].includes(title));
  const s = initRun();
  const { board, controls } = view(s, legalActions(s), {});
  assert.doesNotMatch(
    [html, board, controls, guide.flat().join(" ")].join("\n"),
    /\p{Script=Greek}|undefined/u,
  );
});

test("an order without an eligible township can be filed from the planner", () => {
  const s = initRun();
  s.phase = "Tiles";
  s.ready.push("F");
  s.selected = ["F"];
  const moves = legalActions(s);
  assert.deepEqual(moves, [["Spend tile"]]);
  const plan = view(s, moves, {});
  assert.deepEqual(plan.action, moves[0]);
  assert.match(plan.prompt, /No township is within reach/);
  assert.equal(plan.verb, "File unused order");
});

test("each morning order card carries the reach shown while it is held", () => {
  const s = simulateAction(initRun(), ["Recover"]);
  s.presence = [1, 0, 0, 0, 0, 0, 0, 0, 0];
  const moves = legalActions(s);
  // Selecting orders no longer changes the map.
  const plan = view(s, moves, { order: ["A", "C"] });
  assert.doesNotMatch(plan.board, /\b(reach|beyond)\b/);
  const card = (name) =>
    plan.controls.split("<button ").find((b) => b.includes(name + "<"));
  assert.match(card("Post constables"), /data-reach="0,1,3,4"/);
  assert.match(
    card("Post constables"),
    /data-reaches="Adds 2 protection here[^"]*Reaches Reedbank, North Ford, West Weir, County Seat\."/,
  );
  assert.match(card("Escort petitioners"), /data-reach="0"/);
  assert.match(
    card("Escort petitioners"),
    /aria-label="[^"]*Reaches Reedbank\."/,
  );
});

test("the reach preview matches where an order can be aimed", () => {
  const s = initRun();
  s.presence = [2, 0, 0, 0, 0, 0, 0, 0, 1];
  for (const t of "ABCDEFGH") {
    const aimed = { ...s, phase: "Tiles", selected: [t] };
    const targets = new Set(
      legalActions(aimed)
        .filter((a) => a[1])
        .map((a) => Number(a[1].slice(1))),
    );
    assert.deepEqual(reach(s.presence, t), [...targets].sort(), t);
  }
});

test("aiming an order previews its effect on the map", () => {
  const base = initRun();
  base.threats = [[2, 3], [], [], [], [], [], [], [], []];
  const aim = (t, draft) => {
    const s = { ...structuredClone(base), phase: "Tiles", selected: [t] };
    return view(s, legalActions(s), draft).board;
  };
  // Nothing is previewed until a township is chosen.
  assert.doesNotMatch(aim("D", {}), /class="was"/);
  // Militia sweep suppresses the riot and leaves the revolt.
  const sweep = aim("D", { cell: "N0" });
  assert.match(
    sweep,
    /class="was"><span class="incident t2"[^]*?<span class="incident t3"[^]*?<\/span> → <span class="now"><span class="incident t3"[^]*?<\/span> Revolt</,
  );
  assert.match(sweep, /Reedbank, [^"]*\(after this order: 1 revolt\)/);
  // Disperse bandits moves the riot to North Ford.
  const moved = aim("E", { cell: "N0", dest: "N1" });
  assert.match(moved, /class="now"><span class="incident t3"[^]*?<\/span> Revolt</);
  assert.match(
    moved,
    /class="was">Quiet<\/span> → <span class="now"><span class="incident t2"[^]*?<\/span> Riot</,
  );
  // Post constables adds protection.
  assert.match(aim("A", { cell: "N4" }), /class="adding">\+2</);
});

test("tax collection previews eruptions, escalation and new petitions", () => {
  const s = initRun();
  s.phase = "Threat";
  // Period 1 collects in North Ford, West Weir and East Mill, escalates
  // Pine Gate, South Fen and Clay Bank, and brings petitions to the third group.
  s.threats = [[], [2], [1], [], [], [], [], [], []];
  s.presence = [0, 1, 0, 0, 1, 0, 0, 0, 0];
  const { board } = view(s, legalActions(s), {});
  // The riot at North Ford breaks through and its official is lost.
  assert.match(board, /node [^"]*\berupts\b[^>]*aria-label="North Ford/);
  assert.match(
    board,
    /North Ford[^"]*breaks through at collection: \+1 disgrace, one official lost/,
  );
  assert.match(board, /class="adding">−1</);
  // Pine Gate escalates from a petition to a riot as well.
  assert.match(
    board,
    /Pine Gate, Escalation, 1 petition \(after collection: 1 petition, 1 riot\)/,
  );
  // A new petition arrives next to the unrest.
  assert.match(
    board,
    /Reedbank, New petitions, quiet \(after collection: 1 petition\)/,
  );
  // The legend explains the incident numbers.
  assert.match(board, /incident-key/);
});
