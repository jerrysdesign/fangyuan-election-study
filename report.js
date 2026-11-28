"use strict";

const candidates = ["洪進來", "陳宗壁", "許清安", "洪江懷", "陳國基", "黃雪梨"];
const villages = [
  ["芳苑", 613, 282, 20, 50, 159, 59, 43],
  ["芳中", 238, 117, 19, 15, 58, 11, 18],
  ["仁愛", 512, 188, 21, 48, 184, 36, 35],
  ["信義", 317, 186, 7, 26, 67, 21, 10],
  ["三合", 1350, 170, 576, 144, 129, 107, 224],
  ["新街", 409, 61, 62, 142, 84, 17, 43],
  ["永興", 785, 197, 115, 226, 103, 95, 49],
  ["後寮", 565, 72, 82, 65, 37, 268, 41]
];
// Village, October 2026 population, October 2026 households, 2022 electors, 2026 electors.
const electorStatistics = [
  ["芳苑村", 953, 387, 898, 858],
  ["芳中村", 396, 171, 385, 359],
  ["仁愛村", 746, 307, 703, 641],
  ["信義村", 496, 193, 498, 441],
  ["三合村", 2321, 898, 1995, 1979],
  ["新街村", 729, 327, 738, 672],
  ["永興村", 1345, 443, 1275, 1184],
  ["後寮村", 1030, 380, 926, 868]
];

const votesByYear = {
  "2022": {names: candidates, rows: villages},
  "2026": {
    names: ["陳建財", "洪進來", "許清安", "陳宗壁", "顏志華"],
    rows: [
  ["芳苑", 430, 33, 208, 92, 77, 20],
  ["芳中", 198, 16, 105, 35, 27, 15],
  ["仁愛", 367, 30, 182, 64, 75, 16],
  ["信義", 243, 61, 118, 30, 16, 18],
  ["三合", 1380, 24, 277, 305, 632, 142],
  ["新街", 454, 6, 106, 237, 57, 48],
  ["永興", 804, 22, 221, 456, 71, 34],
  ["後寮", 485, 6, 105, 156, 133, 85],
    ]
  }
};
const votesYear = document.querySelector("#votes-year");

const groups = [
  ["芳苑四村", villages.slice(0, 4)],
  ["三合", [villages[4]]],
  ["新街、永興", villages.slice(5, 7)],
  ["後寮", [villages[7]]]
];
const sumColumn = (rows, column) => rows.reduce((sum, row) => sum + row[column], 0);
const totalVotes = sumColumn(villages, 1);
const defaultTotal = 4500;
const numbers = new Intl.NumberFormat("zh-TW");
const percent = new Intl.NumberFormat("zh-TW", {style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1});
const candidateSelect = document.querySelector("#candidate");
const metricSelect = document.querySelector("#metric");
const modelInput = document.querySelector("#total");

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function barRow(label, value, fraction) {
  const row = element("li");
  const track = element("span", undefined, "track");
  const fill = element("span", undefined, "fill");
  fill.style.setProperty("--width", (fraction * 100) + "%");
  track.setAttribute("aria-hidden", "true");
  track.append(fill);
  row.append(element("span", label), track, element("strong", value));
  return row;
}

function drawVotes() {
  const {rows} = votesByYear[votesYear.value];
  const column = candidateSelect.selectedIndex + 2;
  const candidateVotes = sumColumn(rows, column);
  const metric = metricSelect.value;
  const highest = Math.max(...rows.map(row => row[column]));
  const bars = rows.map(row => {
    const [village, validVotes] = row;
    const votes = row[column];
    if (metric === "votes") return barRow(village, numbers.format(votes), votes / highest);
    const share = votes / (metric === "village" ? validVotes : candidateVotes);
    return barRow(village, percent.format(share), share);
  });
  document.querySelector("#vote-bars").replaceChildren(...bars);
  const scale = metric === "votes" ? "橫條以此人最高村別票數為滿格" : "橫條以 100% 為滿格";
  document.querySelector("#chart-summary").textContent =
    votesYear.value + " 年・" + candidateSelect.value + "全區共 " + numbers.format(candidateVotes) + " 票 ／ " + scale;
}

function appendTableRow(section, values, header = false) {
  const row = element("tr");
  values.forEach((value, index) => {
    const cell = element(header || index === 0 ? "th" : "td", typeof value === "number" ? numbers.format(value) : value);
    if (header) cell.scope = "col";
    else if (index === 0) cell.scope = "row";
    row.append(cell);
  });
  section.append(row);
}

function allocateVotes(total) {
  const allocations = groups.map(([label, rows], index) => {
    const scaled = sumColumn(rows, 1) * total;
    return {label, index, votes: Math.floor(scaled / totalVotes), remainder: scaled % totalVotes};
  });
  const left = total - allocations.reduce((sum, group) => sum + group.votes, 0);
  const ranked = [...allocations].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  ranked.slice(0, left).forEach(group => { group.votes += 1; });
  return allocations;
}

function drawAllocation(total) {
  const rows = allocateVotes(total).map(group =>
    barRow(group.label, numbers.format(group.votes) + " 票", group.votes / total)
  );
  document.querySelector("#model-results").replaceChildren(...rows);
  document.querySelector("#model-summary").textContent = "四區合計 " + numbers.format(total) + " 票";
}

const electorTable = document.querySelector("#elector-table");
const electorRows = electorTable.tBodies[0];
electorStatistics.forEach(([village, population, households, previousElectors, currentElectors]) =>
  appendTableRow(electorRows, [village, currentElectors, population, households, previousElectors, currentElectors])
);
appendTableRow(electorTable.tFoot, ["全區合計", sumColumn(electorStatistics, 4),
  ...[1, 2, 3].map(column => sumColumn(electorStatistics, column))
]);

function changeVotesYear() {
  const {names, rows} = votesByYear[votesYear.value];
  const previousCandidate = candidateSelect.value || "洪進來";
  candidateSelect.replaceChildren(...names.map(name => new Option(name)));
  candidateSelect.value = names.includes(previousCandidate) ? previousCandidate : names[0];

  const table = document.querySelector("#vote-table");
  table.caption.textContent = votesYear.value + " 年芳苑鄉第一選區有效票與候選人得票";
  const body = table.tBodies[0];
  [table.tHead, body, table.tFoot].forEach(section => section.replaceChildren());
  appendTableRow(table.tHead, ["村別", "有效票", ...names], true);
  rows.forEach(row => appendTableRow(body, row));
  appendTableRow(table.tFoot, ["全區合計", ...rows[0].slice(1).map((_, index) => sumColumn(rows, index + 1))]);
  drawVotes();
}

votesYear.addEventListener("change", changeVotesYear);
candidateSelect.addEventListener("change", drawVotes);
metricSelect.addEventListener("change", drawVotes);
document.querySelector("#model-form").addEventListener("submit", event => {
  event.preventDefault();
  drawAllocation(modelInput.valueAsNumber);
});
document.querySelector("#reset").addEventListener("click", () => {
  modelInput.value = defaultTotal;
  drawAllocation(defaultTotal);
});
changeVotesYear();
drawAllocation(defaultTotal);

const firstMap = document.querySelector("#first-map-svg");
const firstMapLayer = document.querySelector("#first-map-layer");
const firstMapPlace = document.querySelector("#first-map-place");
const firstMapCandidate = document.querySelector("#first-map-candidate");
const firstMapColors = {
  "洪進來": "#245d92", "許清安": "#a45330", "陳宗壁": "#447664",
  "陳建財": "#8f6637", "顏志華": "#815aa0", "洪江懷": "#7a613c",
  "陳國基": "#8a4d62", "黃雪梨": "#947826", "並列": "#65717b"
};

function firstMapRates(name, year, candidate) {
  const {names, rows} = votesByYear[year];
  const [, valid, ...votes] = rows.find(row => row[0] === name);
  const count = votes[names.indexOf(candidate)];
  return {count, rate: count / valid};
}

function renderFirstMap() {
  const layer = firstMapLayer.value;
  const compare = layer === "change";
  const selected = firstMapPlace.value;
  const candidate = firstMapCandidate.value;
  const year = compare ? "2026" : layer;
  const {rows, names} = votesByYear[year];
  const getDifference = name => firstMapRates(name, "2026", candidate).rate - firstMapRates(name, "2022", candidate).rate;
  const maximum = compare ? Math.max(.01, ...rows.map(([name]) => Math.abs(getDifference(name)))) : 1;
  const legend = new Map();
  const detail = document.querySelector("#first-map-detail");
  document.querySelector("#first-map-candidate-field").hidden = !compare;

  for (const path of firstMap.querySelectorAll("path")) {
    const name = path.dataset.place;
    const [, valid, ...votes] = rows.find(row => row[0] === name);
    const high = Math.max(...votes);
    const winners = names.filter((_, index) => votes[index] === high);
    const winner = winners.length === 1 ? winners[0] : "並列";
    const change = compare ? getDifference(name) : 0;
    const color = compare
      ? "color-mix(in srgb, " + (change < 0 ? "#aa532f" : "#255a9c") + " " + Math.round(100 * Math.abs(change) / maximum) + "%, #eef1ec)"
      : firstMapColors[winner];
    path.style.fill = color;
    path.classList.toggle("is-selected", name === selected);
    const points = (change > 0 ? "+" : "") + (change * 100).toFixed(2) + " 個百分點";
    path.querySelector("title").textContent = name + "村・" + (compare ? points : winners.join("、") + " " + numbers.format(high) + " 票");
    if (!compare) legend.set(winner, color);
    if (name !== selected) continue;

    const summary = compare
      ? candidate + " " + points + "（2026 " + percent.format(firstMapRates(name, "2026", candidate).rate) +
        " ／ 2022 " + percent.format(firstMapRates(name, "2022", candidate).rate) + "）"
      : year + " 年最高票 " + winners.join("、") + " " + numbers.format(high) + " 票（" +
        percent.format(high / valid) + "），有效票 " + numbers.format(valid) + " 張";
    detail.replaceChildren(element("strong", name + "村"), element("span", summary));
  }

  const key = document.querySelector("#first-map-key");
  const items = compare ? [["得票率下降", "#aa532f"], ["持平", "#eef1ec"], ["得票率上升", "#255a9c"]] : [...legend];
  key.replaceChildren(...items.map(([name, color]) => {
    const item = element("span", name);
    const swatch = element("i");
    swatch.style.backgroundColor = color;
    swatch.setAttribute("aria-hidden", "true");
    item.prepend(swatch);
    return item;
  }));
}

[firstMapLayer, firstMapPlace, firstMapCandidate].forEach(select => select.addEventListener("change", renderFirstMap));
firstMap.addEventListener("click", event => {
  const path = event.target.closest("[data-place]");
  if (!path) return;
  firstMapPlace.value = path.dataset.place;
  renderFirstMap();
});
renderFirstMap();
