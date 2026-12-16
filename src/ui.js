import "./style.css";
import "./game.css";
import { name as title, goal } from "./info.js";
import { initRun, legalActions, simulateAction } from "./engine.js";
import { icon, esc, status, inspector } from "./pieces.js";
import {
  view,
  guide,
  actionLabel,
  townshipRegister,
  describe,
  stats,
  ending,
} from "./play.js";

import { HELD_RANGE_FROM } from "./rules.js";

const $ = (selector) => document.querySelector(selector);
const key = "tactile-uncoverer-save-v1";
let state,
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
    (["Victory", "Defeat"].includes(stored.result) ||
      legalActions(stored).length)
  ) {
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
          Number.isInteger(entry.assessment),
      );
  }
} catch {
  saved = false;
}
state ??= initRun();
const modal = $("dialog");
const nav = (cmd, glyph, label) =>
  `<button data-cmd="${cmd}" aria-label="${label}">${icon(glyph)}<span>${label}</span></button>`;
$("header").innerHTML =
  `<div class="brand"><img src="./icon-192.png" width="46" height="46" alt=""><div><p class="overline">Office of the magistrate</p><h1>${title}</h1></div></div><nav>${nav("guide", "book-open", "How to play")}${nav("menu", "menu", "Menu")}</nav>`;
$("#close").innerHTML = icon("x");
function show(label, body) {
  $("#heading").textContent = label;
  $("#body").innerHTML = body;
  if (!modal.open) modal.showModal();
  $("#body").scrollTop = 0;
  $("#close").focus();
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ ...state, memorials }));
    saved = true;
  } catch {
    saved = false;
  }
}
const details = (r) =>
  `<p class="intro">${esc(r.summary)}</p>${r.details.map((d) => `<p class="event">${esc(d)}</p>`).join("")}`;
function memorialEntry(entry) {
  return `<article class="memorial"><div><p class="overline">Memorial to court · Period ${entry.turn}</p><h3>${esc(entry.subject)}</h3><p>Assessment entered at ${entry.assessment}.</p></div><span class="stamp">+${entry.gain}</span></article>`;
}

function renderRegistry() {
  const seals = Array.from(
    { length: 18 },
    (_, i) => `<i class="${i < state.meter ? "inked" : ""}"></i>`,
  ).join("");
  $("#registry").innerHTML =
    `<section class="registry" aria-label="Court assessment">
    <div class="registry-head"><div><p class="overline">The inspector’s tour</p><h2>${inspector(state)[0]}</h2><p class="registry-note">${inspector(state)[1]}</p></div>
    <div class="seal-track" aria-label="${state.meter} assessment marks">${seals}</div></div>
    <button class="text" data-cmd="memorials">${icon("scroll-text")} Memorials to court (${memorials.length}) ${icon("chevron-right")}</button>
    ${memorials.length ? memorialEntry(memorials[0]) : ""}</section>`;
}
function render() {
  const focused = document.activeElement;
  const focusIdx = [...document.querySelectorAll("main button")].indexOf(
    focused,
  );
  const keyboard = focused?.matches(":focus-visible");
  $("#stats").innerHTML = status(stats(state));
  $("#goal").textContent =
    state.turn === 1 && state.phase === "Growth" && !state.result
      ? guide[0][1]
      : goal;
  renderRegistry();
  $("#storage").textContent = saved
    ? ""
    : "Device storage unavailable. Keep this page open to continue.";
  const done = state.result;
  const game = $("#game");
  if (done) {
    plan = next = report = null;
    game.className = "complete";
    game.innerHTML = `<section class="final"><div class="scene"><span class="result-mark">${icon(done === "Victory" ? "check" : "x")}</span></div><h2 tabindex="-1">${done === "Victory" ? "Declaration of harmony" : "End of commission"}</h2><p>${ending(state)}</p>
     <button class="primary" data-cmd="new">Take office again ${icon("rotate-ccw")}</button>
     <button class="text" data-cmd="review">Office journal</button></section>`;
    $("#spoken").textContent = done + " " + ending(state);
    return;
  }
  const p = view(state, moves, draft);
  plan = p.action;
  next = plan ? simulateAction(state, plan) : null;
  report = next ? describe(state, plan, next) : null;
  const ready = !!next;
  const result = next?.result;
  const caution =
    result === "Defeat" || (result !== "Victory" && report?.danger);
  game.className = "";
  game.innerHTML = `<section class="table" aria-label="County map and tax calendar">${p.board}</section>
 <section class="planner" aria-label="Plan an instruction">
 <div class="planTop"><div class="headline"><h2>${p.title}</h2>${Object.keys(draft).length ? `<button class="text" data-cmd="clear">${icon("undo-2")} Reset plan</button>` : ""}</div>
 <p class="prompt">${p.prompt}</p></div>
 <div class="controls">${p.controls || ""}</div>
 <div class="dock ${caution ? "caution" : ""}">
 ${report ? `<button class="outlook" data-cmd="preview" aria-label="Forecast. ${esc(report.summary)}">${icon(caution ? "triangle-alert" : "eye")}<span>${result ? `<b>${result} · </b>` : ""}${esc(report.summary)}</span>${icon("chevron-right")}</button>` : ""}
 <button class="primary" id="commit" data-cmd="commit" ${ready ? "" : "disabled"}>${ready ? p.verb : p.missing || "Choose an instruction"} ${icon(ready ? "arrow-right" : "lock-keyhole")}</button>
 ${!ready && p.board.includes("data-plan=") ? '<button class="map-jump text" data-cmd="map">Find a township on the map ↑</button>' : ""}</div></section>`;
  if (records.length) {
    const last = document.createElement("button");
    last.className = "recap";
    last.dataset.cmd = "review";
    last.innerHTML =
      icon("history") + " Last entry · " + esc(records[0].summary);
    game.append(last);
  }
  $("#spoken").textContent = [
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
  moves = legalActions(state);
  render();
}
function commit() {
  if (!next || !plan) return;
  const changes = [...document.querySelectorAll(".metric b")].map(
    (b) => b.textContent,
  );
  const subject = actionLabel(state, plan);
  const gain = next.meter - state.meter;
  if (gain > 0)
    memorials.unshift({
      turn: state.turn,
      subject,
      gain,
      assessment: next.meter,
    });
  records.unshift({ label: subject, ...report });
  records.length = Math.min(records.length, 50);
  state = next;
  save();
  refresh();
  window.scrollTo(0, 0);
  document.querySelectorAll(".metric b").forEach((b, i) => {
    if (b.textContent !== changes[i])
      b.closest(".metric").classList.add("changed");
  });
  if (state.result) $("#game h2").focus({ preventScroll: true });
}
function restart() {
  modal.close();
  state = initRun(1);
  records = [];
  memorials = [];
  save();
  refresh();
  window.scrollTo(0, 0);
}
const commands = {
  guide() {
    show(
      "How to play",
      `<p class="intro">${esc(goal)}</p>${guide.map(([name, text], i) => `<div class="step"><span>${i + 1}</span><div><h3>${esc(name)}</h3><p>${esc(text)}</p></div></div>`).join("")}
 <p class="event">Select an instruction to see its forecast. Open the forecast for township details. Use the arrow to enter the instruction in the register.</p>
 <button class="wide" data-cmd="rules">Full rules ${icon("chevron-right")}</button>`,
    );
  },
  rules() {
    show(
      "Full rules",
      `<div class="handbook">${$("#rule-text").innerHTML}</div>`,
    );
    if (HELD_RANGE_FROM === "before")
      $("#body [data-held-range]").textContent =
        "Count roads from the officials posted when the morning orders were selected.";
  },
  map() {
    const target = document.querySelector(".node[data-plan]");
    target?.focus({ preventScroll: true });
    document.querySelector(".map").scrollIntoView({ block: "center" });
  },
  towns() {
    show("Township register", townshipRegister(state));
  },
  memorials() {
    show(
      "Memorials to court",
      memorials.length
        ? memorials.map(memorialEntry).join("")
        : "<p>No memorials are on file for this term.</p>",
    );
  },
  menu() {
    show(
      title,
      `<div class="menu">${nav("guide", "book-open", "How to play") + nav("rules", "scroll-text", "Full rules") + nav("review", "history", "Office journal") + nav("memorials", "scroll-text", "Memorials to court") + nav("inspect", "scan", "Inspect saved position") + nav("restart", "rotate-ccw", "Begin a new term")}</div><p class="foot">${saved ? "Moves save automatically on this device." : "Storage unavailable."}</p>`,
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
        `<h3>${esc(actionLabel(state, plan))}</h3>${details(report)}${next.result ? `<strong>${next.result} · ${ending(next)}</strong>` : ""}<details><summary>Projected position</summary><pre>${esc(JSON.stringify(next, null, 2))}</pre></details>`,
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
        `<p>${ending(next)}</p><button class="wide" data-cmd="close">Revise plan</button><button class="primary" data-cmd="accept">Accept defeat</button>`,
      );
    else commit();
  },
  accept() {
    modal.close();
    commit();
  },
  restart() {
    show(
      "Begin a new term?",
      `<p>Your current appointment and its memorials will be replaced.</p><button class="wide" data-cmd="close">Keep playing</button><button class="primary" data-cmd="new">Begin a new term</button>`,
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
  }
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePeeks();
});

// Morning orders: press and hold an order card to see on the map which
// townships it reaches. A short press still selects it; a hold does not.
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
  const b = e.target.closest("button");
  if (!b?.classList.contains("peek")) closePeeks();
  if (!b || b.disabled) return;
  if (b.classList.contains("peek")) togglePeek(b);
  else if (b.dataset.plan) {
    draft = JSON.parse(b.dataset.plan);
    render();
  } else if (b.dataset.cmd) commands[b.dataset.cmd]();
});
refresh();
