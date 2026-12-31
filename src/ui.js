import "./style.css";
import "./game.css";
import "./atlas.css";
import cases from "./cases.json";
import { name as title, goal } from "./info.js";
import { initRun, legalActions, simulateAction } from "./engine.js";
import {
  atlasKey,
  meritDefinition,
  observed,
  standard,
  standards,
} from "./atlas.js";
import { comparison, bindComparison } from "./compare.js";
import {
  commission,
  instruction,
  memorialEntry,
  draftMemorial,
} from "./court.js";
import { icon, esc, status } from "./pieces.js";
import {
  view,
  countyBoard,
  guide,
  actionLabel,
  makeMemorial,
  townshipRegister,
  describe,
  stats,
  ending,
} from "./play.js";

import {
  appointment,
  docket,
  ledger,
  mandateText,
  newInspection,
  inspectionNotice,
} from "./government.js";
import { HELD_RANGE_FROM, governments } from "./rules.js";

const $ = (selector) => document.querySelector(selector);
const key = "tactile-uncoverer-save-v1";
let appointmentOnHold,
  caseIndex,
  layer,
  previousLayer,
  state,
  moves,
  draft = {},
  next,
  plan,
  report,
  records = [],
  memorials = [],
  saved = true;
try {
  const cache = localStorage.getItem(key);
  // Saved positions contain game identifiers and numbers, never HTML markup.
  const stored = cache && !/[<>&]/.test(cache) ? JSON.parse(cache) : null;
  if (
    stored &&
    Object.hasOwn(governments, stored.government ?? "original") &&
    (["Victory", "Defeat"].includes(stored.result) ||
      legalActions(stored).length)
  ) {
    if (
      stored.government === "censor" &&
      (!Array.isArray(stored.censor?.inspections) ||
        !Array.isArray(stored.censor.outstanding) ||
        stored.censor.outstanding.length !== 9 ||
        !stored.censor.outstanding.every(Number.isInteger) ||
        !Number.isInteger(stored.censor.progress))
    )
      throw Error("Incomplete Censorate ledger");
    stats(stored);
    if (!stored.result) view(stored, legalActions(stored), {});
    const { memorials: previous, ...position } = stored;
    state = position;
    if (Array.isArray(previous))
      memorials = previous.filter(
        (entry) =>
          entry &&
          typeof entry.subject === "string" &&
          Number.isInteger(entry.turn) &&
          Number.isInteger(entry.gain) &&
          Number.isInteger(entry.assessment) &&
          entry.gain > 0 &&
          entry.assessment >= entry.gain,
      );
  }
} catch {
  saved = false;
}
state ??= initRun();
state.government ??= "original";
const modal = $("dialog");
const nav = (cmd, glyph, label) =>
  `<button data-cmd="${cmd}" aria-label="${label}">${icon(glyph)}<span>${label}</span></button>`;
$("header").innerHTML =
  `<div class="brand"><img src="./icon-192.png" width="46" height="46" alt=""><h1>${title}</h1></div>
  <section id="stats" aria-label="Term of office"></section>
  <nav>${nav("guide", "book-open", "Guide")}${nav("menu", "menu", "Menu")}</nav>`;
$("#close").innerHTML = icon("x");
function show(label, body) {
  $("#heading").textContent = label;
  $("#body").innerHTML = body;
  if (!modal.open) modal.showModal();
  $("#body").scrollTop = 0;
  $("#close").focus();
}
function save() {
  if (appointmentOnHold) return;
  try {
    localStorage.setItem(key, JSON.stringify({ ...state, memorials }));
    saved = true;
  } catch {
    saved = false;
  }
}
const details = (r) =>
  `<p class="intro">${esc(r.summary)}</p>${r.details.map((d) => `<p class="event">${esc(d)}</p>`).join("")}`;
function registry() {
  const archive = `<button class="text" data-cmd="memorials">${icon("scroll-text")} Memorials (${memorials.length}) ${icon("chevron-right")}</button>`;
  if (state.result || layer === "atlas")
    return `<div class="archive-link">${archive}</div>`;
  return `<section class="registry" aria-label="Merit and memorials">
    <span class="illustration art-0"></span>
    <div><p class="overline">Office handbook · Merit</p>
    <p class="quote">${meritDefinition}</p>
    ${archive}</div>
    </section>`;
}

function tally() {
  const tiers = state.threats.flat();
  const seen = observed(tiers, state.meter).length;
  return `<div class="tally"><div><b>${tiers.length}</b> District incidents</div><div><b>${seen}</b> Recorded by court</div></div>`;
}

function verdict() {
  const won = state.result === "Victory";
  const inAtlas = layer === "atlas";
  return `<div class="planTop final">
    <p class="overline">${won ? "Imperial Secretariat" : `Defeat · Period ${state.turn}`}</p>
    <h2 tabindex="-1">${won ? "Certification" : "End of commission"}</h2>
    <span class="illustration art-${won ? "1" : "0"}"></span>
    <p class="ruling">${ending(state)}</p>
    <button class="text" data-view="${inAtlas ? "county" : "atlas"}">${icon("eye")} ${inAtlas ? "Open the Register" : "Open the Atlas"}</button>
    ${tally()}
    <button class="primary" data-cmd="restart">${appointmentOnHold ? "Choose another case" : "Take office again"} ${icon("rotate-ccw")}</button>
    <button class="text" data-cmd="review">Office journal</button>
    </div>`;
}

function atlasEntry() {
  return `<div class="planTop">
    <p class="overline">The Great Pacification</p>
    <h2>The Atlas of Perfect Harmony</h2>
    </div>
    ${instruction(standard(state))}
    ${atlasKey(state)}
    ${tally()}
    <p class="merit-note">${meritDefinition}</p>
    <ol class="levels" aria-label="Merit and its effect on the Atlas">${standards
      .map(
        (row) =>
          `<li${standard(state) === row ? ' class="current" aria-current="true"' : ""}><span>${row.range} Merit</span><div>${row.name}<small>${row.effect}</small></div></li>`,
      )
      .join("")}</ol>
    <p class="foot">The Atlas reflects your last confirmed move. You earn Certification when a check finds no unrest in the painting. The court may depict unrest as a peaceful scene. It can still cause an Outbreak in the district.</p>
    <button class="primary" data-view="${previousLayer}">${icon("undo-2")} Return to plan</button>`;
}

const phases = {
  Growth: "I",
  Select: "II",
  Tiles: "III",
  Threat: "IV",
  Held: "V",
};
function planner(p, result, caution) {
  const choosingTown =
    !next && (state.phase === "Tiles" || state.phase === "Held");
  return `<div class="planTop">
    <p class="overline">Phase ${phases[state.phase]}</p>
    <h2>${p.title}</h2>
    <p class="prompt">${p.prompt}</p></div>
    <div class="controls">${p.controls}</div>
    ${next ? draftMemorial(makeMemorial(state, plan, next)) : ""}
    <div class="dock ${caution ? "caution" : ""}">
    ${report ? `<button class="outlook" data-cmd="preview" aria-label="Forecast. ${esc(report.summary)}">${icon(caution ? "triangle-alert" : "eye")}<span>${result ? `<b>${result} · </b>` : ""}${esc(report.summary)}</span>${icon("chevron-right")}</button>` : ""}
    ${
      next
        ? `<button class="primary" id="commit" data-cmd="commit">${p.verb} ${icon("arrow-right")}</button>`
        : choosingTown
          ? `<button class="map-prompt" data-cmd="map">${icon("pin")}${p.missing}</button>`
          : p.missing
            ? `<button class="primary" disabled>${p.missing} ${icon("lock-keyhole")}</button>`
            : ""
    }
    ${draft.order?.length || draft.cell ? `<button class="text reset" data-cmd="clear">${icon("undo-2")} Reset plan</button>` : ""}
    </div>${p.roster}`;
}

function render() {
  const focused = document.activeElement;
  const focusIdx = [...document.querySelectorAll("main button")].indexOf(
    focused,
  );
  const keyboard = focused?.matches(":focus-visible");
  $("#stats").innerHTML = status(stats(state));
  $("#storage").textContent = saved
    ? ""
    : "Device storage unavailable. Keep this page open to continue.";
  const done = state.result;
  const game = $("#game");
  const p = done
    ? { board: countyBoard(state, layer) }
    : view(state, moves, draft, layer);
  plan = p.action;
  next = plan ? simulateAction(state, plan) : null;
  report = next ? describe(state, plan, next) : null;
  const result = next?.result;
  const caution = result === "Defeat" || report?.danger;
  const inAtlas = layer === "atlas";
  const opening = state.phase === "Growth" && state.turn === 1 && !done;
  const award = records[0]?.memorial;
  // Move the letter out of the way once the player starts aiming a new
  // order. The Secretariat's certificate always closes the correspondence.
  const notice =
    inAtlas || draft.cell || draft.first
      ? ""
      : award
        ? memorialEntry(award)
        : opening
          ? commission
          : "";
  const page =
    (appointmentOnHold
      ? `<div class="practice"><b>Practice · ${cases[caseIndex].name}</b>
      <button data-cmd="retry">Retry</button><button data-cmd="resume">Return to term</button></div>`
      : "") +
    docket(state, next) +
    notice +
    (done ? verdict() : inAtlas ? atlasEntry() : planner(p, result, caution));
  game.innerHTML = `<section class="table" aria-label="${inAtlas ? "The Atlas of Perfect Harmony" : "Yamen Register and tax calendar"}">${p.board}</section>
    <section class="planner" aria-label="${done ? "Verdict" : inAtlas ? "Atlas entry" : "Plan an instruction"}">
      <div class="content">${page}</div>
      ${registry()}
      ${!done && records.length ? `<button class="recap" data-cmd="review">${icon("history")} Last entry · ${esc(records[0].summary)}</button>` : ""}
    </section>`;
  $("#spoken").textContent = done
    ? done + " " + ending(state)
    : inAtlas
      ? "The Atlas of Perfect Harmony. " + $(".tally").innerText
      : [
          layer === "calendar" ? "Tax calendar" : "Yamen Register",
          p.title,
          $(".prompt").textContent,
          result,
          report?.summary,
        ]
          .filter(Boolean)
          .join(". ");
  if (keyboard && focusIdx >= 0 && focused.id !== "commit") {
    const byLabel = focused.getAttribute("aria-label");
    const all = [...document.querySelectorAll("main button")];
    const dest =
      (byLabel && all.find((b) => b.getAttribute("aria-label") === byLabel)) ||
      all[focusIdx];
    (dest && !dest.disabled
      ? dest
      : document.querySelector("main button:not(:disabled)")
    )?.focus({ preventScroll: true });
  }
}
function refresh() {
  draft = {};
  layer = !state.result && state.phase === "Threat" ? "calendar" : "county";
  moves = legalActions(state);
  render();
}
function commit() {
  if (!next || !plan) return;
  const changes = [...document.querySelectorAll(".metric b")].map(
    (b) => b.textContent,
  );
  const subject = actionLabel(state, plan);
  const memorial = makeMemorial(state, plan, next);
  if (memorial) memorials.unshift(memorial);
  records.unshift({ label: subject, memorial, ...report });
  records.length = Math.min(records.length, 50);
  state = next;
  save();
  refresh();
  window.scrollTo(0, 0);
  document.querySelectorAll(".metric b").forEach((b, i) => {
    if (b.textContent !== changes[i])
      b.closest(".metric").classList.add("changed");
  });
  if (memorial)
    $("#spoken").textContent =
      $(".planner .memorial").innerText + " " + $("#spoken").textContent;
  if (state.result) $(".final h2").focus({ preventScroll: true });
}
// Rebuild practice positions through the legal engine. Nothing in a case
// touches the player's term, even when device storage is unavailable.
function startCase(index) {
  appointmentOnHold ??= {
    state,
    draft,
    records,
    memorials,
    layer,
    previousLayer,
  };
  caseIndex = index;
  state = initRun(1, "censor");
  records = [];
  memorials = [];
  for (const action of cases[index].actions) {
    const after = simulateAction(state, action);
    const entry = makeMemorial(state, action, after);
    if (entry) memorials.unshift(entry);
    state = after;
  }
  modal.close();
  refresh();
  window.scrollTo(0, 0);
}

function restart() {
  modal.close();
  state = initRun(1, $('input[name="government"]:checked').value);
  records = [];
  memorials = [];
  save();
  refresh();
  window.scrollTo(0, 0);
}
const commands = {
  cases() {
    show(
      "Censorate case files",
      `<p>Practise a decision from a recorded term. Your own appointment is set aside. Practice moves are never saved.</p>
      <div class="menu">${cases.map((item, i) => `<button data-case="${i}"><strong>${item.name}</strong><small>${item.brief}</small></button>`).join("")}</div>
      ${appointmentOnHold ? '<button class="wide" data-cmd="resume">Return to term</button>' : ""}`,
    );
  },
  retry() {
    startCase(caseIndex);
  },
  resume() {
    modal.close();
    ({ state, draft, records, memorials, layer, previousLayer } =
      appointmentOnHold);
    appointmentOnHold = null;
    moves = legalActions(state);
    render();
    window.scrollTo(0, 0);
  },
  ledger() {
    show("Censorate ledger", ledger(state));
  },
  guide() {
    show(
      "How to play",
      `<p class="intro">${esc(goal)}</p><h3>${governments[state.government]}</h3><p>${mandateText(state.government)}</p>${guide.map(([name, text], i) => `<div class="step"><span>${i + 1}</span><div><h3>${esc(name)}</h3><p>${esc(text)}</p></div></div>`).join("")}
 <p class="event">Select an instruction to see its forecast. Open the forecast for town details. Use the arrow to enter the instruction in the register.</p>
 <button class="wide" data-cmd="rules">Full rules ${icon("chevron-right")}</button>`,
    );
  },
  rules() {
    show(
      "Full rules",
      `<div class="handbook"><section><h3>${governments[state.government]}</h3><p>${mandateText(state.government)}</p></section>${$("#rule-text").innerHTML}</div>`,
    );
    if (state.government === "backed")
      $("#body")
        .querySelectorAll("[data-report]")
        .forEach((el) => el.remove());
    if (HELD_RANGE_FROM === "before")
      $("#body [data-held-range]").textContent =
        "Count roads from the officials posted when the morning orders were selected.";
  },
  map() {
    const target = document.querySelector(".node[data-plan]");
    target?.focus({ preventScroll: true });
    const map = document.querySelector(".map");
    map.scrollIntoView({ block: "nearest" });
    map.classList.add("highlight");
    map.addEventListener(
      "animationend",
      () => map.classList.remove("highlight"),
      { once: true },
    );
  },
  enlarge() {
    show("Compare paintings", comparison(state));
    bindComparison($("#body"), state);
  },
  towns() {
    show("Gazetteer of Jianze", townshipRegister(state));
  },
  memorials() {
    show(
      "Memorials to court",
      (memorials.length
        ? memorials.map(memorialEntry).join("")
        : "<p>No memorials are on file for this term.</p>") + commission,
    );
  },
  menu() {
    show(
      title,
      `<div class="menu">${nav("guide", "book-open", "How to play") + nav("rules", "scroll-text", "Full rules") + nav("review", "history", "Office journal") + nav("towns", "map", "District gazetteer") + nav("memorials", "scroll-text", "Memorials to court") + nav("cases", "book-open", "Censorate case files") + nav("inspect", "scan", "Inspect current position") + nav("restart", "rotate-ccw", appointmentOnHold ? "Choose another case" : "Government & new term")}</div><p class="foot">${saved ? "Your term saves automatically on this device. Practice moves are temporary." : "Storage unavailable."}</p>`,
    );
  },
  review() {
    show(
      "Office journal",
      records.length
        ? `<p class="foot">Entries from this session, newest first</p>` +
            records
              .map(
                (r) =>
                  `<details><summary>${esc(r.label)}</summary>${details(r)}</details>`,
              )
              .join("")
        : "<p>No instructions entered this session.</p>",
    );
  },
  inspect() {
    show("Current position", "<pre></pre>");
    $("#body pre").textContent = JSON.stringify(state, null, 2);
  },
  preview() {
    if (next)
      show(
        "Instruction forecast",
        `<h3>${esc(actionLabel(state, plan))}</h3>${details(report)}${inspectionNotice(newInspection(state, next))}${next.result ? `<strong>${next.result} · ${ending(next)}</strong>` : ""}<details><summary>Projected position</summary><pre>${esc(JSON.stringify(next, null, 2))}</pre></details>`,
      );
  },
  clear() {
    draft = {};
    render();
  },
  commit() {
    if (next?.result === "Defeat")
      show(
        "This closes your term",
        `${inspectionNotice(newInspection(state, next))}<p>${ending(next)}</p><button class="wide" data-cmd="close">Revise plan</button><button class="primary" data-cmd="accept">Accept defeat</button>`,
      );
    else commit();
  },
  accept() {
    modal.close();
    commit();
  },
  restart() {
    if (appointmentOnHold) return commands.cases();
    show(
      "Take office",
      `${appointment(state.government)}
      ${state.turn === 1 && state.phase === "Growth" ? "" : "<p>Beginning a new term replaces the current appointment and its memorials.</p>"}
      <button class="primary" data-cmd="new">Begin a new term</button><button class="wide" data-cmd="close">Cancel</button>`,
    );
  },
  new: restart,
  close() {
    modal.close();
  },
};
// Order cards under "Adopt a measure": one open at a time, closed by a tap elsewhere or Escape.
function closePeeks(except) {
  for (const b of document.querySelectorAll(".peek[aria-expanded=true]"))
    if (b !== except) {
      b.setAttribute("aria-expanded", "false");
      b.nextElementSibling.hidden = true;
    }
}
function togglePeek(b) {
  const pop = b.nextElementSibling,
    open = pop.hidden;
  closePeeks(b);
  pop.hidden = !open;
  b.setAttribute("aria-expanded", String(open));
  if (open) {
    const list = b.closest(".lineup").getBoundingClientRect(),
      chip = b.getBoundingClientRect();
    pop.classList.toggle(
      "right",
      chip.left + chip.width / 2 > list.left + list.width / 2,
    );
    pop.classList.toggle(
      "above",
      chip.bottom + pop.offsetHeight + 8 > innerHeight,
    );
  }
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  closePeeks();
  if ($(".map-key[open]")) {
    $(".map-key").open = false;
    $(".map-key summary").focus();
  }
});

// Morning orders: press and hold an order card to see on the map which
// towns it reaches. A short press still selects it; a hold does not.
const HOLD_MS = 450;
let hold = null,
  swallowClick = false;
function cardAt(e) {
  const list = e.target.closest?.(".tiles");
  if (!list) return null;
  return [...list.querySelectorAll("[data-reach]")].find((card) => {
    const r = card.getBoundingClientRect();
    return (
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    );
  });
}
function showReach(card) {
  const within = card.dataset.reach.split(",").filter(Boolean).map(Number);
  document.querySelectorAll(".map .node").forEach((node, n) => {
    node.classList.toggle("reach", within.includes(n));
    node.classList.toggle("beyond", !within.includes(n));
  });
  const pop = document.createElement("span");
  pop.className = "reach-pop";
  pop.textContent = card.dataset.reaches;
  const list = card.parentElement.getBoundingClientRect(),
    r = card.getBoundingClientRect();
  if (r.left + r.width / 2 > list.left + list.width / 2)
    pop.classList.add("right");
  card.classList.add("holding");
  card.append(pop);
  getSelection()?.removeAllRanges();
}
function endHold() {
  if (!hold) return;
  clearTimeout(hold.timer);
  if (hold.shown) {
    swallowClick = true;
    hold.card.classList.remove("holding");
    hold.card.querySelector(".reach-pop")?.remove();
    for (const node of document.querySelectorAll(".map .node"))
      node.classList.remove("reach", "beyond");
  }
  hold = null;
}
document.addEventListener("pointerdown", (e) => {
  endHold();
  swallowClick = false;
  const card = cardAt(e);
  if (!card) return;
  hold = { card, x: e.clientX, y: e.clientY, shown: false };
  hold.timer = setTimeout(() => {
    hold.shown = true;
    showReach(card);
  }, HOLD_MS);
});
document.addEventListener("pointermove", (e) => {
  if (
    hold &&
    !hold.shown &&
    Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10
  )
    endHold();
});
document.addEventListener("pointerup", endHold);
document.addEventListener("pointercancel", endHold);
// Belt and braces for browsers that still begin a selection on a long press.
document.addEventListener("selectstart", (e) => {
  const el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
  if (hold || el?.closest(".tiles")) e.preventDefault();
});
document.addEventListener("contextmenu", (e) => {
  if (e.target.closest?.(".tiles")) e.preventDefault();
});
// The click that ends a hold must not select or deselect the order.
document.addEventListener(
  "click",
  (e) => {
    if (!swallowClick) return;
    swallowClick = false;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
document.addEventListener("click", (e) => {
  if (!e.target.closest(".map-key summary"))
    $(".map-key")?.removeAttribute("open");
  const b = e.target.closest("button");
  if (!b?.classList.contains("peek")) closePeeks();
  if (!b || b.disabled) return;
  if (b.classList.contains("peek")) togglePeek(b);
  else if (b.dataset.view) {
    if (b.dataset.view === "atlas" && layer !== "atlas") previousLayer = layer;
    layer = b.dataset.view;
    render();
    document
      .querySelector(".views [aria-pressed=true]")
      .focus({ preventScroll: true });
    if (
      layer === "atlas" ||
      b.closest(".planner") ||
      matchMedia("(min-width: 881px)").matches
    )
      window.scrollTo(0, 0);
  } else if (b.dataset.plan) {
    if (b.matches(".mode.chosen")) return;
    draft = JSON.parse(b.dataset.plan);
    render();
    // On a phone the next choice may be below the map. Keep the town visible
    // when possible, and bring the next control just inside the viewport.
    if (b.matches(".node, .choice") && !b.closest(".tiles")) {
      // Upcoming steps are visible but disabled. Scroll only to the live one.
      const target =
        $("#commit") ||
        $(".controls [data-cmd=map]") ||
        $(".choices:not(:has(.mode, .chosen)):has([data-plan])") ||
        $(".controls > :last-child");
      if (target?.getBoundingClientRect().bottom > innerHeight)
        target.scrollIntoView({ block: "nearest" });
    }
  } else if (b.dataset.case !== undefined) startCase(Number(b.dataset.case));
  else if (b.dataset.cmd) commands[b.dataset.cmd]();
});
refresh();
