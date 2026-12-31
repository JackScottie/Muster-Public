// Collection ordering and selection are shared by the gallery, strip, buttons and swipe.
import { BRANCHES, CATEGORIES, UNIFORMS, branchById } from "./catalog.js";
import { HISTORICAL, timelineFor } from "./timeline.js";
import { STUDIES } from "./studies.js";

const current = BRANCHES.flatMap(b => CATEGORIES.flatMap(category =>
  UNIFORMS.filter(u => u.branch === b.id && u.category === category)));
const section = u => u.period ? "history" : branchById(u.branch).group;
const military = current.filter(u => section(u) === "military");
const service = current.filter(u => section(u) === "public");
export const entries = [...military, ...HISTORICAL, ...service];
const byId = new Map(entries.map(u => [u.id, u]));
export const find = id => byId.get(id);
const normalize = str => str.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const category = u => find(u.successor || u.id).category;
const latest = new Set([
  "nasa-mercury",
  "nasa-gemini",
  "nasa-apollo-cabin",
  "nasa-shuttle-training",
  "nasa-hubble",
  "nasa-iss",
  "nasa-blue",
  "spacex-dragon",
  "spacex-polaris",
  "nasa-apollo",
  "nasa-aces",
  "army-all-weather-coat",
  "army-cvc-coveralls",
  "navy-flight-deck-red",
  "navy-flight-deck-green",
  "navy-flight-deck-blue",
  "navy-flight-deck-brown",
  "navy-flight-deck-white",
  "police-bike",
  "fire-proximity",
  "usps-shorts",
  "cg-flight-suit",
  "army-chef"
]);
const index = entries.map(u => {
  const b = branchById(u.branch);
  const text = [b.name, b.full, u.name, u.short, u.nickname, u.category, category(u), u.period, u.era,
    u.summary, u.worn, u.line, u.rank, u.setting, u.special ? "special units roles" : "", ...u.components, u.id, u.branch === "marines" ? "usmc" : ""].join(" ");
  return { u, text: normalize(text) };
});

export function matching({ collection = "all", branch, type, search = "", film } = {}) {
  const terms = normalize(search).split(" ");
  return index.filter(({ u, text }) => (collection === "latest" ? latest.has(u.id) : collection === "special" ? u.special : collection === "all" || collection === section(u))
    && (!branch || u.branch === branch) && (!type || category(u) === type)
    && (!film || STUDIES[u.id]?.film) && terms.every(word => text.includes(word))).map(({ u }) => u);
}

const labels = { latest: "Latest portraits", all: "All uniforms", military: "Military today", special: "Special units & roles", history: "History", public: "Public service & spaceflight" };
export function collectionFor(filters) {
  const { branch, type, collection = "all", film, search } = filters;
  const label = [branch ? branchById(branch).name : labels[collection], type, film && "Videos", search && "Search"].filter(Boolean).join(" · ");
  return { items: matching(filters), filters, label };
}

export function defaultCollection(u) {
  return collectionFor({ collection: u.special ? "special" : section(u) });
}

export function historyOf(u, parent) {
  return { items: timelineFor(u, UNIFORMS).filter(stop => stop.period),
    label: u.short + " · History", origin: u, parent };
}

export function adjacent(items, u, step) {
  const i = items.indexOf(u);
  return items[(i + step + items.length) % items.length];
}

export function nearby(items, u, count = 6) {
  const i = items.indexOf(u);
  const start = Math.max(0, Math.min(i - Math.floor((count - 1) / 2), items.length - count));
  return items.slice(start, start + count);
}
