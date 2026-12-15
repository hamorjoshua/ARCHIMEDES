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

test("morning orders preview the reach of the order being considered", () => {
  const s = simulateAction(initRun(), ["Recover"]);
  s.presence = [1, 0, 0, 0, 0, 0, 0, 0, 0];
  const moves = legalActions(s);
  assert.equal(view(s, moves, {}).board.includes("beyond"), false);
  const plan = view(s, moves, { order: ["A"] });
  assert.match(plan.controls, /Reach of Post constables/);
  assert.match(plan.controls, /Reedbank, North Ford, West Weir, County Seat/);
  assert.equal((plan.board.match(/node [^"]*\breach\b/g) || []).length, 4);
  assert.equal((plan.board.match(/node [^"]*\bbeyond\b/g) || []).length, 5);
  assert.doesNotMatch(plan.board, /reach-marks/);
  // Two orders: Escort petitioners reaches only Reedbank, so the neighbours
  // reached by Post constables alone carry a badge for order 1.
  const both = view(s, moves, { order: ["A", "C"] });
  assert.match(both.controls, /Reach of 1\. Post constables/);
  assert.match(both.controls, /Reach of 2\. Escort petitioners/);
  assert.equal((both.board.match(/class="reach-marks"/g) || []).length, 3);
  assert.match(both.board, /North Ford, within reach of order 1,/);
  assert.match(both.board, /Reedbank, within reach,/);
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
