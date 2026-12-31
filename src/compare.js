import { countyOf } from "./counties.js";
import { account, figures, sites, SIDE } from "./scenes.js";
import { recorded } from "./rules.js";

// Both paintings remain mounted during a swipe. Only the clip changes.
export function comparison(state) {
  return `<div class="comparison plate-${state.county ?? "jianze"}">
    <div class="inspection-tools">
      <select aria-label="Inspect town">
        <option value="">Full district</option>
        ${countyOf(state).names.map((name,i)=>`<option value="${i}">${name}</option>`).join("")}
      </select>
      <label><input type="checkbox">Side by side</label>
    </div>
    <div class="pair" aria-hidden="true">
      <div class="leaf"><div class="imperial page">${figures(state,true)}</div></div>
      <div class="leaf ink"><div class="register page">${figures(state,false)}</div></div>
      <span class="divider"></span>
    </div>
    <div class="split-tools">
      <button data-cut="100">Register</button>
      <input type="range" min="0" max="100" value="50" aria-label="Register visible">
      <button data-cut="0">Atlas</button>
    </div>
    <div class="pair-caption" aria-live="polite"></div>
  </div>`;
}

export function bindComparison(panel, state) {
  const area = panel.querySelector("select");
  const pair = panel.querySelector(".pair");
  const range = panel.querySelector("input[type=range]");
  const layout = panel.querySelector("input[type=checkbox]");
  const caption = panel.querySelector(".pair-caption");
  function focusTown() {
    const all = area.value === "";
    const town = Number(area.value);
    const [x, y, size] = all ? [0, 0, SIDE] : sites[town].crop;
    pair.style.setProperty("--size", (100 * SIDE / size) + "%");
    pair.style.setProperty("--west", (-100 * x / size) + "%");
    pair.style.setProperty("--north", (-100 * y / size) + "%");
    const incidents = state.threats.flat();
    const totals = [incidents.length, incidents.filter(t => recorded(t,state.meter)).length];
    const notes = all
      ? totals.map(n => n + (n === 1 ? " incident" : " incidents"))
      : [account(state,town,false), account(state,town,true)];
    caption.innerHTML = ["Yamen Register","Imperial Atlas"].map((name,i) =>
      `<div><b>${name}</b> ${notes[i]}</div>`).join("");
  }
  function reveal(percent) {
    range.value = percent;
    range.setAttribute("aria-valuetext", range.value + "% Register");
    pair.style.setProperty("--cut", range.value + "%");
    pair.classList.toggle("unsplit", range.value === "100" || range.value === "0");
  }
  function slide(e) {
    const rect = pair.getBoundingClientRect();
    reveal(100 * (e.clientX - rect.left) / rect.width);
  }
  pair.onpointerdown = e => {
    if (layout.checked || !e.isPrimary || e.button !== 0) return;
    pair.setPointerCapture(e.pointerId);
    slide(e);
  };
  pair.onpointermove = e => {
    if (pair.hasPointerCapture(e.pointerId)) slide(e);
  };
  for (const b of panel.querySelectorAll("[data-cut]")) {
    b.onclick = () => reveal(b.dataset.cut);
  }
  range.oninput = () => reveal(range.value);
  area.onchange = focusTown;
  layout.onchange = () => {
    panel.querySelector(".comparison").classList.toggle("spread", layout.checked);
  };
  layout.checked = window.matchMedia("(min-width: 760px)").matches;
  layout.onchange();
  focusTown();
  reveal(50);
}
