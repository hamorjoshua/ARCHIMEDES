import test from "node:test";
import assert from "node:assert/strict";
import { initRun, legalActions, simulateAction } from "../src/engine.js";
import { view, describe } from "../src/play.js";

// Traverse only the drafts offered by the buttons, including choices that require multiple taps.
function checkPlans(state) {
  const original = structuredClone(state);
  const moves = legalActions(state);
  const expected = new Set(moves.map((a) => JSON.stringify(a)));
  const offered = new Set();
  const drafts = new Set(["{}"]);
  for (const key of drafts) {
    const { action, board, controls, verb } = view(
      state,
      moves,
      JSON.parse(key),
    );
    if (action) {
      assert.ok(expected.has(JSON.stringify(action)));
      assert.ok(verb && !verb.includes("undefined"));
      offered.add(JSON.stringify(action));
    }
    for (const [, encoded] of (board + controls).matchAll(
      /data-plan="([^"]+)"/g,
    )) {
      const json = encoded.replaceAll("&quot;", '"').replaceAll("&amp;", "&");
      const draft = JSON.parse(json);
      drafts.add(JSON.stringify(draft));
    }
  }
  assert.deepEqual(offered, expected);
  for (const move of moves) {
    const next = simulateAction(state, move);
    const report = describe(state, move, next);
    assert.ok(report.summary && !report.summary.includes("undefined"));
    assert.ok(Array.isArray(report.details));
  }
  assert.deepEqual(state, original);
}
test("all opening moves are reachable and previewable without mutating the run", () =>
  checkPlans(initRun()));

test("ordered tile selection and pushes are reachable", () => {
  const s = simulateAction(initRun(), ["Recover"]);
  s.Capacity = 3;
  checkPlans(s);
  s.threats[4] = [1];
  checkPlans(simulateAction(s, ["C", "Finish selection"]));
});

test("held tile choices and post-threat targeting are reachable", () => {
  const s = simulateAction(initRun(), ["Recover"]);
  s.Capacity = 2;
  s.currency = 5;
  checkPlans(s);
  const after = simulateAction(
    simulateAction(s, ["Hold D", "Finish selection"]),
    ["Resolve threats"],
  );
  assert.equal(after.phase, "Held");
  checkPlans(after);
});

// Read each button separately so that a live neighbour cannot mask a
// disabled option or accidentally supply its plan.
function choices(html, filter) {
  return [...html.matchAll(/<button [^>]*>.*?<\/button>/gs)]
    .map(([button]) => button)
    .filter((button) => filter.test(button));
}
function locked(buttons, expected) {
  assert.equal(buttons.length, expected);
  for (const button of buttons) {
    assert.match(button, / disabled/);
    assert.doesNotMatch(button, /data-plan=|aria-pressed="true"/);
  }
}

test("appointment choices stay visible and unlock in sequence", () => {
  const s = initRun();
  const render = (d) => view(s, legalActions(s), d);
  const posts = /Cash strings per period|Orders per period/;
  const offers = /class="order-name"/;
  const opening = render({});
  locked(choices(opening.controls, posts), 2);
  locked(choices(opening.controls, offers), 2);
  assert.match(
    opening.controls,
    /Restore public order, cost 2. Move 1 riot · \+3 Merit. Within 1 road/,
  );
  assert.match(opening.controls, /Request imperial assistance, cost 3/);
  assert.match(opening.roster, /class="roster" open/);
  assert.equal(choices(opening.roster, /class="peek"/).length, 4);
  const d = { mode: "Grow & draft", first: "Output N2" };
  const town = render(d);
  for (const btn of choices(town.controls, posts))
    assert.match(btn, /data-plan=/);
  locked(choices(town.controls, offers), 2);
  const posted = render({ ...d, posted: true });
  for (const btn of choices(posted.controls, offers))
    assert.match(btn, /data-plan=/);
  for (const step of [opening, town, posted])
    assert.equal(step.action, undefined);
  const adopted = render({ ...d, posted: true, tile: "E" });
  assert.deepEqual(adopted.action, ["Grow & draft", "Output N2", "E"]);
  assert.match(adopted.roster, /Restore public order<small>To adopt/);
});

test("the second post previews the first appointment without bypassing it", () => {
  const s = initRun();
  s.Output = 4;
  const render = (d) => view(s, legalActions(s), { mode: "Grow twice", ...d });
  const posts = /Cash strings per period|Orders per period/;
  locked(choices(render({}).controls, posts), 4);
  const d = { first: "Output N0", posted: true };
  const open = render(d);
  const second = choices(open.controls, posts).slice(2);
  locked(second, 2);
  assert.match(second[0], /Revenue 6 · Max/);
  assert.equal(open.action, undefined);
  const chosen = render({ ...d, second: "Capacity N1" });
  const [revenue, orders] = choices(chosen.controls, posts).slice(2);
  locked([revenue], 1);
  assert.match(orders, /data-plan=/);
  assert.equal(chosen.action, undefined);
  assert.deepEqual(
    render({ ...d, second: "Capacity N1", posted2: true }).action,
    ["Grow twice", "Output N0", "Capacity N1"],
  );
});

test("spent orders can be reviewed while planning a recall", () => {
  const s = initRun();
  s.spent = [s.ready.pop()];
  const actions = legalActions(s);
  assert.match(view(s, actions, {}).roster, /Militia sweep<small>Spent/);
  const recall = view(s, actions, { mode: "Recover" });
  assert.match(recall.roster, /Militia sweep<small>To recall/);
  assert.deepEqual(recall.action, ["Recover"]);
  assert.deepEqual(s.spent, ["D"]);
});
