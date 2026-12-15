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
    /data-reaches="Reaches Reedbank, North Ford, West Weir, County Seat"/,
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
