// Muster gallery: branch tabs, uniform selection, portraits, and motion previews.
import { BRANCHES, GROUPS, CATEGORIES, UNIFORMS, uniformsFor, branchById } from "./catalog.js";
import { STUDIES } from "./studies.js";
import { careers, localHiring } from "./references.js";
import { HISTORICAL, PRESENT, timelineFor, timelineRoot } from "./timeline.js";

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const DEMO = params.has("demo");
if (DEMO) document.body.classList.add("demo");
const study = $("#uniform-study");
const studyImage = $("#study-image");
const studyVideo = $("#study-video");
const studyEmpty = $("#study-empty");
const previewButton = $("#study-preview");
const modelCanvas = $("#study-model");
const modelButton = $("#inspect-model");
let currentModel = null;
let modelRequest = 0;
let modelStage;
let mannequin;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const touchScreen = matchMedia("(hover: none) and (pointer: coarse)");
const previewThreshold = 0.5;
let previewRequest = 0;
let previewMode = null;
let previewInView = false;
let previewPaused = false;

function stopPreview() {
  previewRequest++;
  previewMode = null;
  previewButton.setAttribute("aria-label", "Play uniform preview");
  studyVideo.classList.remove("playing");
  studyVideo.hidden = true;
  studyVideo.pause();
  if (studyVideo.readyState >= HTMLMediaElement.HAVE_METADATA) studyVideo.currentTime = 0;
}

async function startPreview(trigger) {
  const film = STUDIES[state.uniform?.id]?.film;
  if (DEMO || !film || !modelCanvas.hidden || previewMode || document.hidden) return;
  const request = ++previewRequest;
  previewMode = trigger;
  previewButton.setAttribute("aria-label", "Pause uniform preview");
  if (!studyVideo.hasAttribute("src")) studyVideo.src = `studies/${film}`;
  studyVideo.hidden = false;
  try {
    await studyVideo.play();
    if (request === previewRequest) studyVideo.classList.add("playing");
  } catch {
    if (request === previewRequest) stopPreview();
  }
}

function syncMobilePreview() {
  if (!touchScreen.matches || !previewInView || document.hidden) {
    if (previewMode === "visible" || (touchScreen.matches && previewMode === "explicit")) stopPreview();
  } else if (!reducedMotion.matches && !previewPaused) {
    startPreview("visible");
  }
}

if (!DEMO && "IntersectionObserver" in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    previewInView = entry.intersectionRatio >= previewThreshold;
    syncMobilePreview();
  }, { threshold: previewThreshold });
  visibility.observe(study);
}

study.addEventListener("pointerenter", (event) => {
  if (!touchScreen.matches && event.pointerType === "mouse" && !reducedMotion.matches) startPreview("hover");
});
study.addEventListener("pointerleave", () => {
  if (previewMode === "hover") stopPreview();
});
study.addEventListener("pointercancel", () => {
  if (previewMode === "hover") stopPreview();
});
previewButton.addEventListener("click", () => {
  previewPaused = Boolean(previewMode);
  if (previewPaused) stopPreview();
  else startPreview("explicit");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopPreview();
  else syncMobilePreview();
});
studyVideo.addEventListener("error", stopPreview);
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) stopPreview();
  else syncMobilePreview();
});
touchScreen.addEventListener("change", () => {
  stopPreview();
  syncMobilePreview();
});

const closeModel = () => {
  modelRequest++;
  if (modelStage) modelStage.active = false;
  modelCanvas.hidden = true;
  modelButton.textContent = "Inspect in 3D";
};

modelButton.addEventListener("click", async () => {
  if (!modelCanvas.hidden) {
    closeModel();
    studyImage.hidden = !STUDIES[state.uniform.id]?.portrait;
    studyEmpty.hidden = !studyImage.hidden;
    previewButton.hidden = !STUDIES[state.uniform.id]?.film;
    return;
  }
  const uniform = state.uniform;
  const request = ++modelRequest;
  modelButton.textContent = "Loading 3D model…";
  try {
    const [{ Stage }, { buildMannequin, makeSkin }, { buildOutfit }] = await Promise.all([
      import("./stage.js"), import("./mannequin.js"), import("./garments.js"),
    ]);
    if (modelRequest !== request) return;
    if (!modelStage) {
      modelStage = new Stage(modelCanvas, { quality: "low" });
      mannequin = buildMannequin(makeSkin());
      modelStage.turntable.add(mannequin);
      modelStage.start();
    }
    if (currentModel) {
      modelStage.turntable.remove(currentModel);
      currentModel.traverse((part) => {
        part.geometry?.dispose();
        part.material?.dispose();
      });
    }
    currentModel = buildOutfit(uniform);
    modelStage.turntable.add(currentModel);
    for (const part of mannequin.children) part.visible = !currentModel.userData.hide.has(part.name);
    modelStage.setAccent(branchById(uniform.branch).accent);
    stopPreview();
    previewButton.hidden = studyImage.hidden = studyEmpty.hidden = true;
    modelCanvas.hidden = false;
    modelStage.resize();
    modelStage.active = true;
    modelButton.textContent = "Show portrait";
  } catch {
    if (modelRequest !== request) return;
    closeModel();
    modelButton.textContent = "3D unavailable · Retry";
  }
});

const store = {
  get(k, d) { try { const v = localStorage.getItem("muster." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("muster." + k, JSON.stringify(v)); } catch { /* storage blocked: fine */ } },
};

const state = { uniform: null, branch: null, period: PRESENT };
const allEntries = [...UNIFORMS, ...HISTORICAL];
// Uniform browsing exposes every documented entry; time browsing stays on one line.
const entriesFor = (branch) => UNIFORMS.filter((u) => u.branch === branch);
const pickerEntries = () => entriesFor(state.branch).filter(u => u.category === (UNIFORMS.find(x => x.id === state.origin)?.category || state.uniform?.category));
const branchNav = $("#branches");
const mobileBranch = $("#mobile-branch");
const mobileUniform = $("#mobile-uniform");
for (const group of GROUPS) {
  const options = document.createElement("optgroup");
  options.label = group.name;
  for (const branch of BRANCHES.filter(({ group: id }) => id === group.id)) {
    options.append(new Option(branch.name, branch.id));
  }
  mobileBranch.append(options);
}
mobileBranch.addEventListener("change", () => selectBranch(mobileBranch.value));
mobileUniform.addEventListener("change", () => selectUniform(mobileUniform.value));
// two groups (military, public service): a small switch picks the group, tabs show that group's branches
const groupSwitch = document.createElement("span");
groupSwitch.className = "groups";
for (const g of GROUPS) {
  const gb = document.createElement("button");
  gb.className = "grp";
  gb.dataset.group = g.id;
  gb.textContent = g.name;
  gb.addEventListener("click", () => {
    if (state.group === g.id) return;
    const first = BRANCHES.find((b) => b.group === g.id);
    selectBranch(store.get("lastBranch." + g.id, first.id));
  });
  groupSwitch.append(gb);
}
branchNav.append(groupSwitch);
const groupIndex = {};
BRANCHES.forEach((b) => {
  const i = (groupIndex[b.group] = (groupIndex[b.group] ?? 0) + 1);
  const btn = document.createElement("button");
  btn.role = "tab";
  btn.dataset.branch = b.id;
  btn.dataset.group = b.group;
  btn.style.setProperty("--c", b.accent);
  btn.innerHTML = `<span class="num">${String(i).padStart(2, "0")}</span>${b.name}`;
  btn.addEventListener("click", () => selectBranch(b.id));
  branchNav.append(btn);
});
function showGroup(gid) {
  state.group = gid;
  for (const button of groupSwitch.querySelectorAll('.grp')) {
    button.setAttribute('aria-pressed', button.dataset.group === gid ? 'true' : 'false');
  }
  for (const el of branchNav.querySelectorAll("[data-group]")) {
    if (el.classList.contains("grp")) el.setAttribute("aria-pressed", el.dataset.group === gid ? "true" : "false");
    else el.hidden = el.dataset.group !== gid;
  }
}

function swatchFor(u) {
  const b = u.build;
  if (!b) return '<span class="swatch" style="background:var(--accent)"></span>';
  const top = b.top?.pattern ? { ocp: "#a2946f", marpat: "#6e6c4c", aor2: "#7d7c5a", marpatDesert: "#cfb38e", aor1: "#c9ab84" }[b.top.pattern] : b.top?.color;
  const bot = b.bottom?.pattern ? top : b.bottom?.color;
  return `<span class="swatch" style="background:${top}"><i style="background:${bot}"></i></span>`;
}

const search = $("#search");
const searchEntries = allEntries.map((u) => {
  const branch = branchById(u.branch);
  const keywords = [branch.name, branch.full, u.name, u.short, u.nickname, u.category, u.period, u.era, u.line, ...u.components];
  return { uniform: u, text: keywords.join(" ").toLowerCase() };
});

function makeCard(u, subtitle) {
  const card = document.createElement("button");
  card.className = "card";
  card.dataset.id = u.id;
  card.innerHTML = `${swatchFor(u)}<span><span class="t"></span><span class="s"></span></span>`;
  card.querySelector(".t").textContent = u.short;
  card.querySelector(".s").textContent = subtitle;
  card.addEventListener("click", () => selectUniform(u.id));
  return card;
}

function markSelection(id) {
  for (const card of $("#uniforms").querySelectorAll(".card")) {
    const selected = card.dataset.id === id;
    card.classList.toggle("on", selected);
    card.setAttribute("aria-current", String(selected));
  }
}

function renderList(branch = state.branch) {
  const list = $("#uniforms");
  list.replaceChildren();
  const query = search.value.trim().toLowerCase();
  const status = $("#search-status");
  status.textContent = "";
  if (query) {
    const terms = query.split(/\s+/);
    const matches = searchEntries.filter(({ text }) => terms.every((term) => text.includes(term)));
    for (const { uniform: u } of matches) {
      list.append(makeCard(u, `${branchById(u.branch).name} · ${u.period || u.category}`));
    }
    status.textContent = matches.length ? `${matches.length} found` : "No matching uniforms";
    markSelection(state.uniform?.id);
    return;
  }
  const items = entriesFor(branch);
  for (const cat of [...CATEGORIES, "Historical"]) {
    const inCat = items.filter((u) => u.category === cat);
    if (!inCat.length) continue;
    const h = document.createElement("h4");
    h.textContent = cat;
    list.append(h);
    for (const u of inCat) {
      list.append(makeCard(u, u.period ? `${u.period} · ${u.era || u.line || "Historical"}` : u.nickname?.replace(/[“”"]/g, "") || u.category));
    }
  }
  markSelection(state.uniform?.id);
}

search.addEventListener("input", () => renderList());
const details = $("#details");
details.addEventListener("click", () => {
  const open = $("#info").classList.toggle("open");
  details.setAttribute("aria-expanded", String(open));
  details.textContent = open ? "↶ Return to portrait" : "Flip for details ↻";
});

function renderInfo(u) {
  const b = branchById(u.branch);
  $("#i-kicker").textContent = `${b.full} · ${u.category}`;
  $("#i-name").textContent = u.name;
  $("#i-nick").textContent = u.nickname || "";
  $("#i-summary").textContent = u.summary;
  $("#i-rank").textContent = u.rank;
  $("#i-worn").textContent = u.worn;
  $("#info > .note").textContent = STUDIES[u.id]
    ? "AI-generated imagery. Garment details and insignia are illustrative."
    : "";
  if (!u.source && localHiring[u.branch]) $("#info > .note").textContent += " This is a generic example. Uniform standards vary by department.";
  setEntryLink("#uniform-source", u.source && [u.sourceLabel || "Official uniform reference", u.source]);
  setEntryLink("#uniform-careers", careers[u.branch]);
  const guidance = $("#local-hiring");
  guidance.textContent = localHiring[u.branch] || "";
  guidance.hidden = !guidance.textContent;
  const ul = $("#i-components");
  ul.innerHTML = "";
  for (const c of u.components) { const li = document.createElement("li"); li.textContent = c; ul.append(li); }
}

function setAccent(hex) {
  document.documentElement.style.setProperty("--accent", hex);
}

function setEntryLink(selector, entry) {
  const link = $(selector);
  link.hidden = !entry;
  if (entry) [link.textContent, link.href] = entry;
  else link.removeAttribute("href");
}

function wheel(id, onChange) {
  const input = $("#" + id + "-wheel");
  const label = $("#" + id + "-wheel-label");
  const previous = $("#" + id + "-previous");
  const next = $("#" + id + "-next");
  input.addEventListener("change", () => onChange(Number(input.value)));
  previous.addEventListener("click", () => onChange(Number(input.value) - 1));
  next.addEventListener("click", () => onChange(Number(input.value) + 1));
  return (items, index) => {
    const selected = Math.max(0, index);
    input.replaceChildren(...items.map((name, i) => new Option(name, String(i))));
    input.disabled = items.length <= 1;
    input.value = String(selected);
    previous.disabled = !items.length || selected === 0;
    next.disabled = !items.length || selected >= items.length - 1;
    label.textContent = id === "time" && items.length <= 1 ? "No earlier examples on this line" : items.length ? (selected + 1) + " of " + items.length : "No entries";
  };
}

const groupBranches = () => BRANCHES.filter((b) => b.group === state.group);
const showBranchWheel = wheel("branch", (i) => selectBranch(groupBranches()[i].id));
const showUniformWheel = wheel("uniform", (i) => selectUniform(pickerEntries()[i]?.id));
const currentTimeline = () => timelineFor(state.uniform, UNIFORMS, state.origin);
const showTimeWheel = wheel("time", (i) => {
  const next = currentTimeline()[i];
  if (next) selectUniform(next.id);
});

function renderWheels() {
  const branches = groupBranches();
  const entries = pickerEntries();
  showBranchWheel(branches.map((b) => b.name), branches.findIndex((b) => b.id === state.branch));
  showUniformWheel(entries.map((u) => u.short), entries.findIndex((u) => u.id === state.origin));
  const stops = currentTimeline();
  showTimeWheel(stops.map((u) => u.period ? `${u.period} · ${u.short}` : PRESENT), stops.findIndex((u) => u.id === state.uniform?.id));
  const historical = Boolean(state.uniform?.period);
  const categories = CATEGORIES.filter(c => entriesFor(state.branch).some(u => u.category === c));
  $("#uniform-category").replaceChildren(...categories.map(c => new Option(c === "Physical Training" ? "PT" : c, c)));
  $("#uniform-category").value = UNIFORMS.find(u => u.id === state.origin)?.category || "";
  $(".uniform-wheel").hidden = historical;
  $(".time-wheel").hidden = !historical;
  $("#explore-history").hidden = historical || stops.length <= 1 || state.group !== "military";
  $("#back-today").hidden = !historical;
  $("#browse-context").textContent = historical ? "History of " + (UNIFORMS.find(u => u.id === state.origin)?.short || "this uniform") : "Choose a uniform worn today";

}

$("#uniform-category").addEventListener("change", () => {
  const next = entriesFor(state.branch).find(u => u.category === $("#uniform-category").value);
  if (next) selectUniform(next.id);
});
$("#explore-history").addEventListener("click", () => {
  const stops = currentTimeline().filter(u => u.period);
  if (stops.length) selectUniform(stops[stops.length - 1].id);
});
$("#back-today").addEventListener("click", () => selectUniform(state.origin));
function selectBranch(id, { uniform } = {}) {
  const b = branchById(id);
  if (!b) return;
  state.branch = id;
  if (!uniform) state.period = PRESENT;
  showGroup(b.group);
  store.set("lastBranch." + b.group, id);
  for (const btn of branchNav.querySelectorAll("button[role=tab]")) btn.setAttribute("aria-selected", btn.dataset.branch === id ? "true" : "false");
  setAccent(b.accent);
  mobileBranch.value = id;
  const entries = entriesFor(id);
  mobileUniform.replaceChildren(...entries.map((u) => new Option(u.name, u.id)));
  if (!uniform) search.value = "";
  renderList(id);
  const remembered = store.get("last." + id, null);
  const next = allEntries.find((u) => u.id === uniform && u.branch === id) || entries.find((u) => u.id === remembered) || entries[0];
  if (next) return selectUniform(next.id);
  state.uniform = null;
  closeModel();
  renderWheels();
  markSelection(null);
  stopPreview();
  studyVideo.removeAttribute("src");
  studyVideo.load();
  studyImage.removeAttribute("src");
  studyImage.hidden = true;
  previewButton.hidden = true;
  study.hidden = false;
  studyEmpty.hidden = false;
  studyEmpty.textContent = "No documented uniform for this branch and period.";
  $("#info").hidden = true;
  details.hidden = true;
  history.replaceState(null, "", location.pathname + location.search);
}

function selectUniform(id) {
  const u = allEntries.find((x) => x.id === id);
  if (!u) return;
  const period = u.period || PRESENT;
  if (state.branch !== u.branch || state.period !== period) {
    state.period = period;
    return selectBranch(u.branch, { uniform: id });
  }
  if (!u.period) state.origin = u.id;
  else if (timelineRoot(state.origin) !== timelineRoot(u.successor)) state.origin = u.successor;
  state.uniform = u;
  closeModel();
  modelButton.hidden = DEMO || !u.build;
  $("#customize-uniform").hidden = DEMO || !u.build || branchById(u.branch).group !== "military";
  $("#customize-uniform").href = "designer.html#" + u.id;
  mobileUniform.value = id;
  if (!u.period) {
    store.set("last." + u.branch, id);
    store.set("uniform", id);
  }
  history.replaceState(null, "", location.pathname + location.search + "#" + id);
  $("#info").hidden = false;
  details.hidden = false;
  renderWheels();
  markSelection(id);
  renderInfo(u);
  stopPreview();
  if (studyVideo.hasAttribute("src")) {
    studyVideo.removeAttribute("src");
    studyVideo.load();
  }
  const asset = STUDIES[u.id];
  studyImage.alt = `Full-length portrait showing ${u.name}`;
  if (asset) studyImage.src = `studies/${asset.portrait}`;
  else studyImage.removeAttribute("src");
  study.hidden = false;
  studyImage.hidden = !asset;
  studyEmpty.hidden = Boolean(asset);
  studyEmpty.textContent = "Portrait coming soon.";
  previewButton.hidden = DEMO || !asset?.film;
  previewPaused = false;
  syncMobilePreview();
}

// keyboard
window.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
      e.target.closest?.("input, select, textarea, video, button:not(.card), [contenteditable]")) return;
  // 1–6 pick a branch within the current group; G switches between military and public service
  const n = Number(e.key);
  const inGroup = BRANCHES.filter((b) => b.group === state.group);
  if (n >= 1 && n <= inGroup.length) return selectBranch(inGroup[n - 1].id);
  if (e.key === "g" || e.key === "G") {
    const next = GROUPS[(GROUPS.findIndex((g) => g.id === state.group) + 1) % GROUPS.length];
    return selectBranch(store.get("lastBranch." + next.id, BRANCHES.find((b) => b.group === next.id).id));
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
    const list = [...$("#uniforms").querySelectorAll(".card")];
    if (!list.length) return;
    const i = list.findIndex((card) => card.dataset.id === state.uniform?.id);
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    e.preventDefault();
    const next = i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length;
    const card = list[next];
    selectUniform(card.dataset.id);
    card.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (e.target.closest?.(".card")) card.focus({ preventScroll: true });
  }
});

// start
const fromHash = location.hash.slice(1);
const startId = allEntries.some((u) => u.id === fromHash) ? fromHash : store.get("uniform", DEMO ? "army-agsu" : "navy-crackerjack");
const start = allEntries.find((u) => u.id === startId) || UNIFORMS[0];
state.period = start.period || PRESENT;
selectBranch(start.branch, { uniform: start.id });
if (DEMO) {
  const order = UNIFORMS.filter(({ id }) => STUDIES[id]).map(({ id }) => id);
  let index = order.indexOf(start.id);
  setInterval(() => {
    index = (index + 1) % order.length;
    selectUniform(order[index]);
  }, 7000);
}

window.__muster = { state, select: selectUniform };
