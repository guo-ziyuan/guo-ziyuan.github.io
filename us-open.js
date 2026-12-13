// Only the three rounds shown here. Adapted from the Tennis Abstract Match
// Charting Project (CC BY-NC-SA 4.0). Credits and definitions are in us-open.html.
// Serves run from ad wide to deuce wide, as seen by the receiver.
// Each point pair is [won, played]. Each rally row also includes winners,
// forced errors drawn and unforced errors. Use match totals only; the
// server-specific subsets in the source overlap those four totals.
const matches = [
  {
    round: "Quarterfinal", opponent: "Qinwen Zheng", score: "6–1, 6–2",
    first: [9, 6, 4, 0, 5, 17],
    second: [4, 5, 0, 0, 5, 3],
    breakPoint: [5, 9], gamePoint: [10, 22], deuce: [12, 14],
    rallies: [
      [41, 69, 9, 26, 4],
      [12, 22, 4, 4, 3],
      [7, 8, 2, 2, 0],
      [0, 2, 0, 0, 0]
    ]
  },
  {
    round: "Semifinal", opponent: "Emma Navarro", score: "6–3, 7–6(2)",
    first: [7, 2, 10, 9, 4, 15],
    second: [2, 8, 4, 0, 4, 4],
    breakPoint: [6, 11], gamePoint: [13, 24], deuce: [6, 11],
    rallies: [
      [47, 85, 20, 21, 11],
      [15, 29, 6, 7, 5],
      [5, 11, 1, 2, 3],
      [5, 7, 5, 0, 0]
    ]
  },
  {
    round: "Final", opponent: "Jessica Pegula", score: "7–5, 7–5",
    first: [9, 4, 10, 7, 9, 10],
    second: [8, 7, 2, 0, 11, 5],
    breakPoint: [9, 22], gamePoint: [16, 30], deuce: [14, 24],
    rallies: [
      [45, 99, 17, 21, 14],
      [28, 44, 13, 7, 6],
      [7, 14, 4, 1, 1],
      [8, 10, 4, 2, 2]
    ]
  }
];

const lengths = ["1–3", "4–6", "7–9", "10+"];
const zones = ["Wide", "Body", "T", "T", "Body", "Wide"];
const outcomes = ["Winners", "Forced errors drawn", "Unforced errors"];
const find = selector => document.querySelector(selector);
const sum = values => values.reduce((total, value) => total + value, 0);
const percent = (won, played) => (100 * won / played).toFixed(1) + "%";

function combine(rows) {
  return rows[0].map((_, index) => sum(rows.map(row => row[index])));
}

function totals(selected) {
  const rallies = lengths.map((_, index) => combine(selected.map(match => match.rallies[index])));
  const [won, played] = combine(rallies);
  const first = combine(selected.map(match => match.first));
  const second = combine(selected.map(match => match.second));
  const situations = ["breakPoint", "gamePoint", "deuce"].map(key => combine(selected.map(match => match[key])));
  const key = combine(situations);
  const other = [won - key[0], played - key[1]];
  return { won, played, rallies, situations, key, other, first, second, all: combine([first, second]) };
}

const selected = new Set();
let serveType = "all";
let highlighted = null;
let stats = totals(matches);
const multi = find("#combine");

function renderFilters() {
  find(".rounds").innerHTML = [null, ...matches].map((match, index) => {
    const { won, played } = totals(match ? [match] : matches);
    const label = match ? match.round : "All matches";
    const sub = match ? "vs " + match.opponent : `${won} of ${played} points`;
    const info = match ? `${won} of ${played} points won · ${match.score}` : "Show all three rounds";
    return `<button class="round" title="${info}" data-index="${index - 1}" aria-pressed="${!match}">
      <span><b>${label}</b><small>${sub}</small></span>
      <strong>${percent(won, played)}</strong>
    </button>`;
  }).join("");
  find(".rounds").addEventListener("click", event => {
    const button = event.target.closest(".round");
    if (!button) return;
    const index = Number(button.dataset.index);
    const toggleOff = selected.has(index);
    if (index < 0 || !multi.checked) selected.clear();
    if (index >= 0) {
      if (toggleOff) selected.delete(index);
      else selected.add(index);
    }
    if (selected.size === matches.length) selected.clear();
    updateCharts();
  });
  multi.addEventListener("change", () => {
    if (!multi.checked && selected.size > 1) {
      const last = [...selected].pop();
      selected.clear();
      selected.add(last);
    }
    updateCharts();
  });
}

// Hover and keyboard focus preview the values. Touch or click pins a reading.
function addReadings(container, output, initial, descriptions) {
  const buttons = [...container.querySelectorAll("button")];
  let pinned = -1;
  function show(index) {
    output.innerHTML = descriptions[index] || initial;
  }
  buttons.forEach((button, i) => {
    button.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") show(i);
    });
    button.addEventListener("pointerleave", () => show(pinned));
    button.addEventListener("focus", () => show(i));
    button.addEventListener("blur", () => show(pinned));
    button.addEventListener("click", () => {
      pinned = pinned === i ? -1 : i;
      buttons.forEach((item, j) => item.setAttribute("aria-pressed", j === pinned));
      show(pinned);
    });
  });
  show(-1);
}

function renderCourt() {
  const counts = stats[serveType];
  const total = sum(counts);
  const max = Math.max(...counts);
  const directions = [0, 1, 2].map(i => counts[i] + counts[5 - i]);
  const top = Math.max(...directions);
  const target = ["wide", "at the body", "down the T"];
  const most = target[directions.indexOf(top)];
  const label = { all: "serves", first: "first serves", second: "second serves" }[serveType];
  const note = `She aimed <strong>${top} of ${total} ${label}</strong> ${most} (${percent(top, total)}).`;
  const descriptions = [];
  const court = find(".service-boxes");
  court.innerHTML = counts.map((count, i) => {
    const side = i < 3 ? "Ad court" : "Deuce court";
    const zone = `${side} · ${zones[i]}`;
    const detail = `${count} of ${total} ${label} (${percent(count, total)})`;
    descriptions.push(`<strong>${zone}</strong> · ${detail}`);
    const size = Math.sqrt(count / max) * 100;
    return `<button class="zone${count ? "" : " empty"}" aria-label="${zone}, ${detail}" aria-pressed="false">
      <span class="spot" style="--size:${size}%">${count}</span>${zones[i]}
    </button>`;
  }).join("");
  addReadings(court, find("#serve-note"), note, descriptions);
}

find(".switcher").addEventListener("click", event => {
  const button = event.target.closest("[data-serve]");
  if (!button) return;
  serveType = button.dataset.serve;
  document.querySelectorAll("[data-serve]").forEach(item => item.setAttribute("aria-pressed", item === button));
  renderCourt();
});

function renderLine() {
  const rates = stats.rallies.map(([won, played]) => 100 * won / played);
  // Pad the extrema and always show the 50% reference, including the 0/2 quarterfinal.
  const step = Math.min(...rates) < 25 ? 25 : 10;
  const floor = Math.max(0, Math.floor((Math.min(50, ...rates) - 4) / step) * step);
  const ceiling = Math.min(100, Math.ceil((Math.max(50, ...rates) + 4) / step) * step);
  const position = rate => (ceiling - rate) / (ceiling - floor);
  const ticks = [];
  for (let rate = floor; rate <= ceiling; rate += step) {
    ticks.push(`<div class="gridline${rate === 50 ? " even" : ""}" style="top:${position(rate) * 100}%"><span>${rate}%</span></div>`);
  }
  find(".scale").innerHTML = ticks.join("");
  const path = "M" + rates.map((rate, i) => `${i * 100} ${position(rate) * 100}`).join(" L");
  find("#line").setAttribute("d", path);
  find("#area").setAttribute("d", path + " V100 H0 Z");
  const markers = find(".markers");
  const descriptions = [];
  markers.innerHTML = stats.rallies.map(([won, played], i) => {
    const rate = percent(won, played);
    const text = `${lengths[i]} shots, ${won} of ${played} points won (${rate})`;
    descriptions.push(`<strong>${lengths[i]} shots</strong> · ${won} of ${played} points won (${rate}).`);
    return `<button class="marker" aria-pressed="false" aria-label="${text}"
      style="left:${i * 100 / 3}%;--y:calc((100% - var(--caption)) * ${position(rates[i])})">
      <b>${rate}</b><span>${lengths[i]}<small>${won} / ${played}</small></span>
    </button>`;
  }).join("");
  const best = rates.indexOf(Math.max(...rates));
  const [won, played] = stats.rallies[best];
  const [shortWon, shortTotal] = stats.rallies[0];
  let note = `She won <strong>${won} of ${played} points</strong> lasting ${lengths[best]} shots, her highest win rate.`;
  if (shortWon * 2 < shortTotal) {
    const longer = stats.played - shortTotal;
    const longerWon = stats.won - shortWon;
    note = `She lost more short points than she won, but led <strong>${longerWon}–${longer - longerWon}</strong> after three shots.`;
  }
  addReadings(markers, find("#rally-note"), note, descriptions);
}

function renderPressure() {
  const { key, other, situations } = stats;
  find(".pressure").innerHTML = [key, other].map(([won, played], i) => {
    const rate = percent(won, played);
    return `<div><div class="stat"><span>${i ? "Other points" : "Key points"}</span>
      <small>${won} / ${played}</small><strong>${rate}</strong></div>
      <div class="track" style="--rate:${rate}"></div></div>`;
  }).join("");
  const labels = ["Break points", "Game points", "Deuce & 30–30"];
  find(".situations").innerHTML = situations.map(([won, played], i) =>
    `<div><span>${labels[i]}</span><b>${percent(won, played)}</b><small>${won} / ${played}</small></div>`
  ).join("");
  const difference = 100 * (key[0] / key[1] - other[0] / other[1]);
  const gap = Math.abs(difference).toFixed(1);
  find("#key-note").innerHTML = `Her win rate was <strong>${gap} percentage points ${difference > 0 ? "higher" : "lower"}</strong> on key points.`;
}

function outcomeNote(button) {
  if (button?.dataset.detail) {
    find("#outcome-note").textContent = button.dataset.detail;
    return;
  }
  const counts = combine(stats.rallies).slice(2);
  find("#outcome-note").innerHTML = highlighted === null
    ? "Select a color to compare the same outcome across rally lengths."
    : `<strong>${outcomes[highlighted]}</strong> · ${counts[highlighted]} of ${sum(counts)} finishes (${percent(counts[highlighted], sum(counts))}).`;
}

function highlightOutcome() {
  document.querySelectorAll("[data-kind]").forEach(button => {
    button.setAttribute("aria-pressed", Number(button.dataset.kind) === highlighted);
  });
  outcomeNote();
}

function renderOutcomes() {
  find(".outcomes").innerHTML = stats.rallies.map((rally, i) => {
    const counts = rally.slice(2);
    const total = sum(counts);
    const segments = counts.map((count, j) => {
      if (!count) return "";
      const share = 100 * count / total;
      const description = `${lengths[i]} shots · ${outcomes[j]} · ${count} of ${total} (${percent(count, total)})`;
      return `<button data-kind="${j}" aria-label="${description}" data-detail="${description}"
        style="--share:${share}%">${Math.round(share)}%</button>`;
    }).join("");
    const empty = '<div class="no-events">None of these finishes</div>';
    return `<div class="stack"><span>${lengths[i]}</span>${total ? "<div>" + segments + "</div>" : empty}</div>`;
  }).join("");
  highlightOutcome();
}

find(".legend").innerHTML = outcomes.map((name, i) => `<button data-kind="${i}">${name}</button>`).join("");
for (const group of [find(".legend"), find(".outcomes")]) {
  group.addEventListener("click", event => {
    const button = event.target.closest("[data-kind]");
    if (!button) return;
    const kind = Number(button.dataset.kind);
    highlighted = kind === highlighted ? null : kind;
    highlightOutcome();
    if (highlighted !== null) outcomeNote(button);
  });
}
for (const type of ["pointerover", "focusin", "pointerleave", "focusout"]) {
  find(".outcomes").addEventListener(type, event => outcomeNote(event.target.closest("[data-detail]")));
}

function updateCharts() {
  const group = matches.filter((match, i) => !selected.size || selected.has(i));
  stats = totals(group);
  document.querySelectorAll(".round").forEach((button, i) => {
    button.setAttribute("aria-pressed", i === 0 ? !selected.size : selected.has(i - 1));
  });
  const detail = group.map(match => `${match.opponent} · ${match.score}`).join("　");
  const total = `${stats.won} of ${stats.played} points won (${percent(stats.won, stats.played)})`;
  const summary = find("#summary");
  if (selected.size) summary.innerHTML = `<strong>${detail}</strong><span>${total}</span>`;
  else summary.textContent = multi.checked ? "Choose two rounds to pool their points. All matches resets the selection." : "";
  renderCourt();
  renderLine();
  renderPressure();
  renderOutcomes();
}

renderFilters();
updateCharts();
