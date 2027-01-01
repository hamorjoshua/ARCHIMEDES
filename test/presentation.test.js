import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import config from "../vite.config.js";
import { id, name } from "../src/info.js";
import { initRun, legalActions, simulateAction } from "../src/engine.js";
import { reach } from "../src/rules.js";
import { view, guide, memorialText, stats } from "../src/play.js";

const read = (path) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("browser title, rules and installed name use the same game label", () => {
  const title = `${String(id).padStart(2, "0")} · ${name}`;
  const html = read("index.html");
  let manifest;
  config.plugins[0].generateBundle.call({
    emitFile: (file) => (manifest = JSON.parse(file.source)),
  });
  assert.equal(manifest.name, title);
  assert.equal(manifest.short_name, name);
  assert.ok(html.split('id="rule-text">')[1].includes(title));
  const s = initRun();
  const { board, controls } = view(s, legalActions(s), {});
  assert.doesNotMatch(
    [html, board, controls, guide.flat().join(" ")].join("\n"),
    /\p{Script=Greek}|undefined/u,
  );
});

test("an order without an eligible town can be filed from the planner", () => {
  const s = initRun();
  s.phase = "Tiles";
  s.ready.push("F");
  s.selected = ["F"];
  const moves = legalActions(s);
  assert.deepEqual(moves, [["Spend tile"]]);
  const plan = view(s, moves, {});
  assert.deepEqual(plan.action, moves[0]);
  assert.match(plan.prompt, /No town is within reach/);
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
    /data-reaches="Adds 2 Containment here[^"]*Reaches Liuwan, Beisui, Shenqiao, Jianze\."/,
  );
  assert.match(card("Redirect petitioners"), /data-reach="0"/);
  assert.match(
    card("Redirect petitioners"),
    /aria-label="[^"]*Reaches Liuwan\."/,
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
  // Nothing is previewed until a town is chosen.
  assert.doesNotMatch(aim("D", {}), /class="was"/);
  // Militia sweep suppresses the riot and leaves the revolt.
  const sweep = aim("D", { cell: "N0" });
  assert.match(
    sweep,
    /class="was"><span class="incident">2<\/span><span class="incident">3<\/span><\/span> → <span class="now">Revolt</,
  );
  assert.match(sweep, /Liuwan, [^"]*\(after this order: 1 revolt\)/);
  // Restore public order moves the riot to Beisui.
  const moved = aim("E", { cell: "N0", dest: "N1" });
  assert.match(moved, /class="now">Revolt</);
  assert.match(moved, /class="was">Quiet<\/span> → <span class="now">Riot</);
  // Post constables adds Containment.
  assert.match(aim("A", { cell: "N4" }), /class="adding">\+2</);
});

test("tax collection previews Outbreaks, escalation and new petitions", () => {
  const s = initRun();
  s.phase = "Threat";
  // Period 1 collects in Beisui, Shenqiao and Luojia, escalates
  // Songguan, Nandang and Taxia, and brings petitions to the third group.
  s.threats = [[], [2], [1], [], [], [], [], [], []];
  s.presence = [0, 1, 0, 0, 1, 0, 0, 0, 0];
  const { board } = view(s, legalActions(s), {});
  // The riot at Beisui breaks through and its official is lost.
  assert.match(board, /node [^"]*\berupts\b[^>]*aria-label="Beisui/);
  assert.match(
    board,
    /Beisui[^"]*breaks through at collection: \+1 Censure, one official lost/,
  );
  assert.match(board, /class="adding">−1</);
  // Songguan escalates from a petition to a riot as well.
  assert.match(
    board,
    /Songguan, Escalation, 1 petition \(after collection: 1 petition, 1 riot\)/,
  );
  // A new petition arrives next to the unrest.
  assert.match(
    board,
    /Liuwan, New petitions, quiet \(after collection: 1 petition\)/,
  );
  // The legend explains the incident numbers.
  assert.match(board, /incident-key/);
});

test("the handbook, counters and order cards share court terminology", () => {
  const s = initRun();
  assert.deepEqual(
    stats(s).map(([label]) => label),
    ["Period", "Treasury", "Merit", "Censure"],
  );
  const html = read("index.html");
  assert.match(html, /The Atlas of Perfect Harmony/);
  assert.match(html, /Great Pacification/);
  assert.match(html, /Certification/);
  const all = { ...s, phase: "Select", ready: [..."ABCDEFGH"], pool: [] };
  const ui = view(all, legalActions(all), {});
  const names = [
    "Arrest agitators",
    "Redirect petitioners",
    "Restore public order",
    "Request imperial assistance",
    "Secure the town",
  ];
  for (const name of names) {
    assert.ok(html.includes(name));
    assert.ok(ui.controls.includes(name));
  }
  assert.doesNotMatch(
    [html, ui.controls, ui.board, ...guide.flat()].join(" "),
    /inspector|painted front|assessment|disgrace|protection|eruption/i,
  );
});

test("older memorials show the same official report and actual transfer as new ones", () => {
  const text = memorialText("Disperse bandits → Reedbank → North Ford");
  assert.deepEqual(
    text,
    memorialText("Restore public order → Liuwan → Beisui"),
  );
  assert.equal(text.title, "Restore public order");
  assert.equal(text.route, "Liuwan → Beisui");
  assert.equal(
    text.report,
    "Public order has been restored at Liuwan. The inhabitants have returned to their customary occupations.",
  );
  assert.equal(
    memorialText("Escort petitioners → Songguan").title,
    "Redirect petitioners",
  );
  assert.match(memorialText("Tax collection").report, /held firm/);
});
