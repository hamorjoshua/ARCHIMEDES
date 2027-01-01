// Run against the production service worker in a disposable browser profile.
// After the update the browser has no network, including on reload.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { chromium, webkit } from "playwright-core";
import routes from "../docs/county-replays.json" with { type: "json" };
import { counties } from "../src/counties.js";
import { readings } from "../src/casebook.js";

const key = "tactile-uncoverer-save-v1";
const executablePath =
  process.env.CHROME_PATH ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const touch = process.argv.includes("--webkit");
const browser = touch
  ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
  : await chromium.launch({ executablePath });
// Give the initial installation a different script identity. On update
// Vite serves the unmodified production worker and the game must offer
// its own reload button. No changes are made to the files on disk.
let initialInstall = true;
const server = await preview({
  preview: { port: 0, host: "127.0.0.1", open: false },
  plugins: [
    {
      name: "initial-installation",
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!initialInstall || req.url !== "/sw.js") return next();
          res.setHeader("Content-Type", "text/javascript");
          res.setHeader("Cache-Control", "no-store");
          res.end(
            "// Initial installation\n" + readFileSync("dist/sw.js", "utf8"),
          );
        });
      },
    },
  ],
});
const page = await browser.newPage({
  reducedMotion: "reduce",
  isMobile: touch,
  hasTouch: touch,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(15000);
const click = (selector) => page.locator(selector).first().click();
const saved = () =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const menu = async (cmd) => {
  await click("header [data-cmd=menu]");
  await click("dialog [data-cmd=" + cmd + "]");
};

async function fits() {
  const sizes = await page.evaluate(() =>
    [
      document.documentElement,
      document.querySelector("main"),
      ...document.querySelectorAll("dialog[open] #body, .appointment"),
    ].map((el) => [el.id, el.scrollWidth, el.clientWidth]),
  );
  for (const [id, w, max] of sizes)
    assert.ok(w <= max, `${id} overflows at ${max}px`);
  assert.deepEqual(errors, []);
}

async function audit(name) {
  if (!(await page.evaluate(() => !!window.axe)))
    await page.addScriptTag({
      path: fileURLToPath(import.meta.resolve("axe-core/axe.min.js")),
    });
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  );
  assert.deepEqual(violations, [], name);
  await fits();
}

// Exercise the actual planner controls and confirmations for every order.
// No state injection or calls to engine internals during play.
async function play(actions) {
  await page.evaluate(
    ({ actions, key }) => {
      for (const a of actions) {
        const s = JSON.parse(localStorage.getItem(key));
        const [move, where, last] = a;
        const choose = (selector, match) => {
          const buttons = document.querySelectorAll(selector + "[data-plan]");
          const b = Array.from(buttons).find((el) =>
            match(JSON.parse(el.dataset.plan)),
          );
          if (!b) throw Error(`Missing ${selector} for ${a} in ${s.phase}`);
          b.click();
        };
        if (s.phase === "Growth") {
          choose(".mode", (v) => v.mode === move);
          if (where) {
            choose(
              ".node",
              (v) => v.first?.split(" ")[1] === where.split(" ")[1],
            );
            choose(".choice", (v) => v.first === where && v.posted);
            if (move === "Grow twice") {
              choose(
                ".node",
                (v) => v.second?.split(" ")[1] === last.split(" ")[1],
              );
              choose(".choice", (v) => v.second === last && v.posted2);
            } else if (s.pool.length > 1)
              choose(".choice", (v) => v.tile === last);
          }
        } else if (s.phase === "Select") {
          for (const order of a.slice(0, -1)) {
            choose(".tile", (v) => v.order?.at(-1) === order.at(-1));
            if (order.startsWith("Hold "))
              choose(".choice", (v) => v.held === order.at(-1));
          }
        } else if (move.startsWith("Tile ")) {
          choose(".node", (v) => v.cell === where);
          if (last !== "Here") choose(".choice", (v) => v.dest === last);
        }
        document.querySelector("#commit").click();
        document.querySelector("dialog[open] [data-cmd=accept]")?.click();
      }
    },
    { actions, key },
  );
  return saved();
}

async function run(r, i) {
  const width = [320, 375, 768, 1024, 1360][i % 5];
  await page.setViewportSize({ width, height: 800 });
  const town = r.undertaking ?? counties[r.county].undertakings[i % 2];
  await page.evaluate(
    ({ r, town }) => {
      const press = (selector) => document.querySelector(selector).click();
      press(".mandate, .scroll-end [data-cmd=restart]");
      press(`[name=county][value="${r.county}"]`);
      press(`[name=government][value="${r.government}"]`);
      if (r.inspector) press(`[name=inspector][value="${r.inspector}"]`);
      press(`[name=undertaking][value="${town}"]`);
    },
    { r, town },
  );
  if (!i) await audit("Appointment");
  await fits();
  await page.evaluate(() => document.querySelector("[data-cmd=new]").click());
  if (!i) {
    await fits();
    await click(".notice .dismiss");
    await page.reload();
    await page.waitForSelector(".mandate");
    assert.equal(await page.locator(".notice").count(), 0, "The commission stays dismissed");
    await menu("memorials");
    assert.equal(await page.locator("#body > .instruction").count(), 1);
    await click("#close");
  }
  const middle = Math.floor(r.actions.length / 2);
  const before = await play(r.actions.slice(0, middle));
  assert.equal(before.undertaking, town);
  await page.reload();
  await page.waitForSelector(".mandate");
  assert.deepEqual(await saved(), before);
  const s = await play(r.actions.slice(middle));
  assert.deepEqual(
    [s.result, s.turn, s.meter, s.scars, s.threats.flat().length],
    [r.result ?? "Victory", r.turn, r.merit, r.censure, r.incidents],
  );
  assert.ok(
    await page
      .locator(".final h2")
      .first()
      .evaluate((el) => el === document.activeElement),
  );
  await page.reload();
  await page.waitForSelector(".final");
  assert.deepEqual(await saved(), s);
  assert.ok(await page.locator("#county-account").isHidden());
  if (!i) await audit("Certificate");
  await page.focus(".unfold");
  await page.keyboard.press("Enter");
  assert.ok(
    await page
      .locator("#county-title")
      .evaluate((el) => el === document.activeElement),
  );
  assert.equal(
    await page
      .locator(".local-scroll")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  assert.equal(
    await page.locator(".open-pledge strong").textContent(),
    s.threats[town].length ? "Undertaking unfulfilled" : "Undertaking kept",
  );
  assert.equal(await page.locator(".final-index button").count(), 9);
  assert.equal(await page.locator("[data-visit]").count(), r.visits ?? 0);
  assert.doesNotMatch(
    await page.locator(".final").innerText(),
    /undefined|NaN|Unavailable/,
  );
  if (!i) await audit("County Account");
  if (r.inspector === "investigator" && r.county === "yunling") {
    await click(".court-roll .court-index:last-child summary");
    await click("[data-visit='0']");
    await click("dialog .inspection-study summary");
    await audit("Dated gathering");
    assert.match(
      await page.locator("dialog .inspection-study").innerText(),
      /8 Merit[\s\S]+Embellished Atlas/,
    );
    await page.keyboard.press("Escape");
  }
  await fits();
  console.log(
    r.county,
    r.inspector ?? r.government,
    s.result,
    s.turn,
    s.meter,
    s.scars,
    width + "px",
  );
}

async function checkReadings() {
  const stored = await saved();
  await page.setViewportSize({ width: 320, height: 740 });
  await menu("readings");
  await click("dialog [data-cmd=paired]");
  await audit("Wufeng comparison");
  await click("[data-ending=filed]");
  await page.evaluate(() =>
    document.querySelectorAll(".court-index").forEach((el) => (el.open = true)),
  );
  await click("[data-visit='1']");
  await audit("Inspection");
  await click("dialog [data-memorial]");
  await audit("Memorial");
  await click("dialog [data-file]");
  await audit("Local file");
  await page.keyboard.press("Escape");
  await click(".unfold");
  await click(".difference [data-compare]");
  await audit("Compare paintings");
  await click("dialog [data-cmd=studies]");
  await audit("Painter’s instructions");
  await page.locator('input[name="treatment"]').first().focus();
  for (const column of [0, 1, 2]) {
    if (column) await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator(".study-view figure:visible").count(), 1);
    assert.ok(
      await page.locator(".study-view .treatment-" + column).isVisible(),
    );
    await fits();
  }
  await page.keyboard.press("Escape");
  await click(".practice [data-cmd=reconsider]");
  for (const town of [0, 0, 2, 2]) {
    await page.locator(".node").nth(town).click();
    await click("#commit");
  }
  assert.equal(
    await page.locator(".writ-sheet h2").innerText(),
    "Certification",
  );
  await click(".unfold");
  assert.equal(await page.locator(".tally b").first().innerText(), "6");
  await click(".scroll-end [data-cmd=readings]");
  await click("[data-reading=first]");
  const proclamation = await page.locator(".ruling").innerText();
  await click(".unfold");
  assert.equal(await page.locator(".tally b").first().innerText(), "0");
  await click("[data-reading=second]");
  assert.equal(await page.locator(".ruling").innerText(), proclamation);
  await click(".unfold");
  assert.equal(await page.locator(".tally b").first().innerText(), "10");
  await click(".prosperity-roll summary");
  await audit("Prosperity claims");
  await click(".final-index button");
  assert.match(
    await page.locator("dialog .private-note").innerText(),
    /Liuwan/,
  );
  await click("dialog [data-compare]");
  assert.equal(await page.locator("dialog select").inputValue(), "0");
  assert.equal(await page.locator(".plate-detail .narrative").count(), 2);
  await click("dialog .plate-detail [data-file]");
  assert.match(await page.locator("dialog #heading").innerText(), /Liuwan/);
  await page.keyboard.press("Escape");
  await click(".practice [data-cmd=resume]");
  assert.deepEqual(await saved(), stored);
  assert.ok(await page.locator("#county-account").isVisible());
  assert.match(
    await page.locator(".writ-sheet h2").innerText(),
    /Term expired/,
  );
  await fits();
}

async function checkLegacy() {
  const old = await saved();
  delete old.archiveVersion;
  delete old.undertaking;
  for (const e of old.archive) {
    delete e.lost;
    delete e.suppressed;
    delete e.gain;
  }
  for (const partial of [false, true]) {
    if (partial) {
      delete old.archive;
      old.memorials = old.memorials.slice(0, 1);
    }
    await page.evaluate(
      ({ old, key }) => localStorage.setItem(key, JSON.stringify(old)),
      { old, key },
    );
    await page.reload();
    await click(".unfold");
    assert.match(await page.locator(".ledger-rows").innerText(), /Unavailable/);
    assert.equal(await page.locator(".tally b").first().innerText(), "5");
    if (partial)
      assert.match(await page.locator(".returns").innerText(), /Unavailable/);
    assert.equal(await page.locator(".open-pledge").count(), 0);
    await fits();
  }
}

try {
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector(".mandate");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  initialInstall = false;
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
  await page.waitForSelector("#game-update button");
  await Promise.all([page.waitForEvent("load"), click("#game-update button")]);
  await page.waitForSelector(".mandate");
  assert.ok(await page.locator("#game-update").isHidden());
  console.log(
    "Loaded the new service worker through the update button at 320px.",
  );
  const assets = await page.evaluate(async () =>
    (await (await caches.open((await caches.keys())[0])).keys()).map(
      (r) => r.url,
    ),
  );
  for (const asset of [
    "decrees",
    "tea",
    "ferry",
    "garrison",
    "salt",
    "margins",
    "papers",
  ])
    assert.ok(
      assets.some((url) => url.includes("/" + asset + "-")),
      asset,
    );
  await page.context().setOffline(true);
  const extra = [
    { ...readings.first, turn: 2, merit: 4, censure: 0, incidents: 0 },
    { ...readings.second, turn: 5, merit: 18, censure: 2, incidents: 10 },
    {
      ...readings.garrison,
      turn: 4,
      merit: 1,
      censure: 5,
      incidents: 11,
      result: "Defeat",
    },
    {
      ...readings.expiration,
      turn: 10,
      merit: 9,
      censure: 0,
      incidents: 5,
      result: "Defeat",
    },
  ];
  for (const [i, r] of [...routes, ...extra].entries()) await run(r, i);
  await checkReadings();
  await checkLegacy();
  console.log(
    "Offline play, reloads, keyboard, reduced motion and accessibility checks passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
