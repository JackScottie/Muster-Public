import { BRANCHES, GROUPS, CATEGORIES, UNIFORMS, branchById } from "./catalog.js";
import { STUDIES } from "./studies.js";
import { pathway, updateRecruitment } from "./pathways.js";
import { PRESENT } from "./timeline.js";
import { entries, find, collectionFor, defaultCollection, historyOf, adjacent, nearby } from "./card-layout.js";
import { createViewer } from "./viewer.js";

const $ = s => document.querySelector(s);
const demo = new URLSearchParams(location.search).has("demo");
document.body.classList.toggle("demo", demo);
const gallery = $("#list");
const info = $("#info");
const search = $("#search");
const picker = $("#branch-wheel");
const branchFilter = $("#gallery-branch");
const category = $("#uniform-category");
const hasFilm = $("#has-film");
const state = {};
let sequence, results, collection, noticeTimer;
function notify(message) {
  clearTimeout(noticeTimer);
  $("#notice").textContent = message;
  noticeTimer = setTimeout(() => { $("#notice").textContent = ""; }, 3000);
}
const viewer = createViewer({ demo, notify, move });

function openDialog(dialog) {
  dialog.showModal();
  viewer.sync();
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.addEventListener("click", e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener("close", viewer.sync);
}
$("#details").onclick = () => {
  info.querySelector("article").scrollTop = 0;
  openDialog(info);
};

$("#share").onclick = async () => {
  const url = location.href;
  if (navigator.share) {
    try { await navigator.share({ title: document.title, url }); return; }
    catch (error) { if (error.name === "AbortError") return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    notify("Uniform link copied");
  } catch {
    $("#link").value = url;
    openDialog($("#copy"));
    $("#link").select();
  }
};

function link(selector, entry) {
  const a = $(selector);
  a.hidden = !entry;
  if (entry) [a.textContent, a.href] = entry;
  else a.removeAttribute("href");
}
function describe(u, branch) {
  $("#branch-name").textContent = branch.group === "military" ? "U.S. " + branch.name : branch.name;
  picker.value = u.branch;
  const rankGroup = u.name.match(/ \((Enlisted|Officer)\)$/);
  $("#card-era").textContent = u.period || u.setting || (rankGroup ? rankGroup[1] + " " : "") + u.category;
  const title = rankGroup ? u.name.slice(0, rankGroup.index) : u.name;
  $("#card-name").textContent = title.length > 35 && u.short.length > 6 ? u.short : title;
  $("#card-name").classList.toggle("long-title", $("#card-name").textContent.length > 28);
  $("#intro").textContent = u.period && u.summary.startsWith("Illustrative reconstruction")
    ? [u.era, ...u.components].join(" · ") : u.summary;
  $("#i-kicker").textContent = branch.full + " · " + (u.period || u.setting || u.category);
  $("#i-name").textContent = u.name;
  $("#i-nick").textContent = u.nickname || u.era || "";
  $("#i-summary").textContent = u.summary;
  $("#i-rank").textContent = u.rank;
  $("#i-worn").textContent = u.worn;
  $("#i-components").replaceChildren(...u.components.map(text => {
    const li = document.createElement("li");
    li.textContent = text;
    return li;
  }));
  $("#illustration").textContent = "AI-generated portraits and videos are illustrative. Check the source for garment and insignia details."
    + (["police", "fire", "trooper", "sheriff"].includes(u.branch) ? " Local uniforms vary by department." : "");
  $("#customize-uniform").hidden = !u.build || branch.group !== "military";
  $("#customize-uniform").href = "designer.html#" + u.id;
  link("#uniform-source", u.source && [u.sourceLabel || "Official uniform reference", u.source]);
  const route = pathway(u);
  updateRecruitment($(".recruitment"), route);
  link("#uniform-careers", route.secondary || route.primary);
  $("#local-hiring").textContent = route.note || "";
  $("#local-hiring").hidden = !route.note;
}

function thumbnail(u) {
  const button = document.createElement("button");
  const title = [branchById(u.branch).name, u.name, u.period].filter(Boolean).join(" · ");
  button.dataset.id = u.id;
  button.title = title;
  button.setAttribute("aria-label", title + (STUDIES[u.id].film ? ", with video" : ""));
  button.setAttribute("aria-current", String(u === state.uniform));
  const image = document.createElement("img");
  image.alt = "";
  image.loading = "lazy";
  image.src = "thumbs/" + u.id + ".webp";
  button.append(image);
  return button;
}

function renderStrip(u) {
  const items = sequence.items;
  const position = (items.indexOf(u) + 1) + " / " + items.length;
  for (const node of document.querySelectorAll(".position")) node.textContent = position;
  for (const button of document.querySelectorAll(".step")) button.disabled = items.length <= 1;
  $("#sequence-title").textContent = sequence.label;
  const strip = $("#strip");
  const restore = strip.contains(document.activeElement);
  strip.replaceChildren(...nearby(items, u).map(item => {
    const button = thumbnail(item);
    button.onclick = () => select(item);
    if (sequence.origin) {
      const year = document.createElement("span");
      year.textContent = item.year;
      button.append(year);
    }
    return button;
  }));
  if (restore) strip.querySelector('[aria-current="true"]').focus({ preventScroll: true });
}

function select(u, next = sequence) {
  if (!u) return;
  sequence = next?.items.includes(u) ? next : defaultCollection(u);
  const branch = branchById(u.branch);
  Object.assign(state, { uniform: u, branch: u.branch, group: branch.group, period: u.period || PRESENT,
    origin: sequence.origin?.id || u.successor || u.id });
  if (!demo && !u.period) {
    try { localStorage.setItem("muster.uniform", JSON.stringify(u.id)); } catch { /* storage optional */ }
  }
  history.replaceState(null, "", "#" + u.id);
  document.title = [u.name, u.period, branch.name, "Muster"].filter(Boolean).join(" · ");
  describe(u, branch);
  $("#explore-history").hidden = Boolean(u.period) || !historyOf(u, sequence).items.length;
  $("#back-today").hidden = !u.period;
  renderStrip(u);
  viewer.show(u);
}

function move(step) {
  if (sequence.items.length > 1) select(adjacent(sequence.items, state.uniform, step));
}
$("#uniform-previous").onclick = () => move(-1);
$("#uniform-next").onclick = () => move(1);
$("#explore-history").onclick = () => {
  const history = historyOf(state.uniform, sequence);
  select(history.items.at(-1), history);
  $("#back-today").focus({ preventScroll: true });
};
$("#back-today").onclick = () => {
  select(find(state.origin), sequence.parent);
  $("#explore-history").focus({ preventScroll: true });
};

picker.add(new Option("All military uniforms", ""));
branchFilter.add(new Option("All branches", ""));
for (const group of GROUPS) {
  const options = document.createElement("optgroup");
  options.label = group.name;
  for (const branch of BRANCHES.filter(b => b.group === group.id)) options.append(new Option(branch.name, branch.id));
  picker.append(options);
  branchFilter.append(options.cloneNode(true));
}
picker.onchange = () => {
  const branch = picker.value;
  if (!branch) {
    const military = collectionFor({ collection: "military" });
    select(military.items.includes(state.uniform) ? state.uniform : military.items[0], military);
    return;
  }
  const scoped = collectionFor({ branch, collection: branchById(branch).group });
  select(scoped.items[0], scoped);
};
category.add(new Option("All types", ""));
for (const type of CATEGORIES) category.add(new Option(type, type));

function setFilters({ collection: filter = "all", branch = "", type = "", search: term = "", film = false }) {
  collection = filter;
  branchFilter.value = branch;
  category.value = type;
  search.value = term;
  hasFilm.checked = film;
  renderGallery();
}
function renderGallery() {
  const branch = branchFilter.value, type = category.value, film = hasFilm.checked;
  results = collectionFor({ collection, branch, type, search: search.value.trim(), film });
  const count = results.items.length;
  $("#special-note").hidden = collection !== "special";
  for (const button of $("#collection-filters").children) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === collection));
  }
  $("#search-status").textContent = count ? count + (count === 1 ? " uniform" : " uniforms") : "No matches. Try clearing filters.";
  $("#reset-search").hidden = count === entries.length;
  $("#shuffle").disabled = !count;
  const grid = $("#uniforms");
  grid.replaceChildren(...results.items.map(u => {
    const card = thumbnail(u);
    card.className = "card";
    const title = document.createElement("strong");
    title.textContent = u.short;
    const subtitle = document.createElement("span");
    subtitle.textContent = branchById(u.branch).name + " · " + (u.period || u.setting || u.category);
    if (STUDIES[u.id].film) card.classList.add("film");
    card.append(title, subtitle);
    card.onclick = () => choose(u);
    return card;
  }));
  grid.scrollTop = 0;
}
function choose(u) {
  gallery.close();
  select(u, results);
}
$("#browse").onclick = () => {
  const filters = sequence.filters || sequence.parent?.filters || {};
  setFilters(filters.collection === "military" && Object.keys(filters).length === 1 ? {} : filters);
  openDialog(gallery);
  const selected = gallery.querySelector('[aria-current="true"]');
  if (selected && $("#uniforms").scrollHeight > $("#uniforms").clientHeight) {
    const grid = $("#uniforms");
    grid.scrollTop = selected.getBoundingClientRect().top - grid.getBoundingClientRect().top - 6;
  }
};
$("#reset-search").onclick = () => { setFilters({}); search.focus(); };
$("#shuffle").onclick = () => {
  const options = results.items.filter(u => u !== state.uniform);
  choose(options[Math.floor(Math.random() * options.length)] || state.uniform);
};
$("#collection-filters").onclick = e => {
  const filter = e.target.dataset.filter;
  if (!filter) return;
  collection = filter;
  const branch = branchById(branchFilter.value);
  if (branch && filter !== "all" && filter !== "latest" && branch.group !== (filter === "public" ? "public" : "military")) branchFilter.value = "";
  renderGallery();
};
branchFilter.onchange = () => {
  const branch = branchById(branchFilter.value);
  if (branch && collection !== "all" && collection !== "latest" && branch.group !== (collection === "public" ? "public" : "military")) collection = "all";
  renderGallery();
};
category.onchange = hasFilm.onchange = search.oninput = renderGallery;

document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || demo) return;
  if (document.querySelector("dialog[open]")) {
    if (e.target === search && e.key === "Enter" && !e.isComposing && results.items.length) {
      e.preventDefault();
      choose(results.items[0]);
    }
    return;
  }
  if (e.key === "Escape" && !$("#study-model").hidden) return $("#close-model").click();
  if (e.target.closest?.("select, input, textarea, [contenteditable]")) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    move(e.key === "ArrowRight" ? 1 : -1);
  }
});

const fromHash = () => find(location.hash.slice(1));
let last;
try { last = find(JSON.parse(localStorage.getItem("muster.uniform"))); } catch { /* optional */ }
const start = fromHash() || (demo ? find("army-agsu") : last || find("navy-crackerjack"));
select(start, demo ? { items: UNIFORMS, label: "Uniforms" } : defaultCollection(start));
window.addEventListener("hashchange", () => { if (fromHash()) select(fromHash(), defaultCollection(fromHash())); });
if (demo) setInterval(() => move(1), 7000);
window.__muster = { state, select: id => select(find(id)) };
