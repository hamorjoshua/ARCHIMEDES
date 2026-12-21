import test from "node:test";
import assert from "node:assert/strict";
import { initRun } from "../src/engine.js";
import { places } from "../src/gazetteer.js";
import { sites } from "../src/scenes.js";
import { townshipRegister } from "../src/play.js";
import { memorialEntry } from "../src/court.js";

test("the register and gazetteer identify the same nine places", () => {
  const names = sites.map(({name})=>name);
  assert.equal(new Set(names).size, 9);
  assert.deepEqual(Object.keys(places), names);
  const entries = townshipRegister(initRun());
  for (const name of names) {
    const [characters,reading,meaning,history]=places[name];
    for (const phrase of [name,characters,reading,meaning,history]) assert.ok(entries.includes(phrase));
  }
});

test("past dispatches retain their original local result under the new names", () => {
  const old={turn:1,subject:"Restore public order → Elm Ferry → Clay Bank",
    register:"One riot moved from Elm Ferry to Clay Bank.",gain:3,assessment:3};
  const snapshot=structuredClone(old);
  const letter=memorialEntry(old);
  assert.match(letter,/One riot moved from Jiudu to Taxia/);
  assert.match(letter,/Public order has been restored at Jiudu/);
  assert.doesNotMatch(letter,/Elm Ferry|Clay Bank/);
  assert.deepEqual(old,snapshot);
});
