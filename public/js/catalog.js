import { fieldRoles } from "./field-roles.js";
import { serviceVariants } from "./service-variants.js";
import { specialUnits } from "./special-units.js";
import { additions } from "./catalog-additions.js";
import { outerwear } from "./outerwear.js";
import { operationalGear } from "./operational-gear.js";
import { publicServiceExpansion } from "./public-service-expansion.js";
import { entryReferences, references } from "./references.js";

// The uniform catalog: what each branch wears today, as data.
// Pure data (no DOM, no three.js) so it can be tested in Node and later edited by the designer.
// Colours are approximations of the published shades; see docs/RESEARCH.md for sources.

export const BRANCHES = [
  { id: "army", name: "Army", full: "United States Army", accent: "#d4a83a", motto: "This We'll Defend", founded: 1775 },
  { id: "marines", name: "Marine Corps", full: "United States Marine Corps", accent: "#c8102e", motto: "Semper Fidelis", founded: 1775 },
  { id: "navy", name: "Navy", full: "United States Navy", accent: "#c9a227", motto: "Non sibi sed patriae", founded: 1775 },
  { id: "airforce", name: "Air Force", full: "United States Air Force", accent: "#5b8fd6", motto: "Aim High … Fly-Fight-Win", founded: 1947 },
  { id: "spaceforce", name: "Space Force", full: "United States Space Force", accent: "#a9b4c2", motto: "Semper Supra", founded: 2019 },
  { id: "coastguard", name: "Coast Guard", full: "United States Coast Guard", accent: "#e4572e", motto: "Semper Paratus", founded: 1790 },
  // Public service & spaceflight. Most of these have no single national regulation, so city, sheriff, state and fire entries
  // are archetypes modeled on large, well-documented departments (see docs/RESEARCH-PUBLIC-SERVICE.md).
  { id: "nps", group: "public", name: "Park Ranger", full: "National Park Service", accent: "#8a9a5b", founded: 1916 },
  { id: "police", group: "public", name: "City Police", full: "Municipal Police Department", accent: "#4f7cc4", founded: 1845 },
  { id: "sheriff", group: "public", name: "Sheriff", full: "County Sheriff's Office", accent: "#c9a24a" },
  { id: "trooper", group: "public", name: "State Trooper", full: "State Police / Highway Patrol", accent: "#9aa3ad" },
  { id: "fire", group: "public", name: "Fire Dept.", full: "Fire Department", accent: "#d2382c" },
  { id: "usphs", group: "public", name: "Public Health", full: "U.S. Public Health Service Commissioned Corps", accent: "#d9b64a", motto: "In Officio Salutis", founded: 1798 },
  { id: "noaa", group: "public", name: "NOAA Corps", full: "NOAA Commissioned Officer Corps", accent: "#498cb8" },
  { id: "nasa", group: "public", name: "NASA", full: "National Aeronautics and Space Administration", accent: "#477dc4" },
  { id: "spacex", group: "public", name: "SpaceX", full: "SpaceX Commercial Spaceflight", accent: "#6688b1" },
  { id: "usps", group: "public", name: "Postal Service", full: "United States Postal Service", accent: "#6688b1" },
];
for (const b of BRANCHES) b.group ||= "military";
export const GROUPS = [{ id: "military", name: "Military" }, { id: "public", name: "Public service" }];

export const CATEGORIES = ["Dress", "Service", "Utility", "Outerwear", "Physical Training"];

const ARMY_GREEN = "#3f4534", ARMY_TAUPE = "#8f7a69", ARMY_TAN = "#c4ae8a";
const ARMY_BLUE_COAT = "#1a2033", ARMY_BLUE_TROUSER = "#2a3b5c";
const USMC_BLUE = "#141829", USMC_SKY = "#5f7bab", USMC_GREEN = "#4a4d3b", USMC_KHAKI = "#c9b48a";
const NAVY_BLUE = "#121727";
const AF_BLUE = "#26385a", AF_SHIRT = "#a9c2dc";
const SF_BLUE = "#18213a", SF_GRAY = "#6e737c";
const CG_BLUE = "#2a3d5f", CG_SHIRT = "#a4bcd6";
const GOLD = "gold", SILVER = "silver";
const NPS_GRAY = "#8e8c80", NPS_GREEN = "#3a4733", NPS_HAT = "#6e5a43";
const PD_NAVY = "#1b2230", PD_TROUSER = "#181d28";
const SO_TAN = "#c2a77c", SO_GREEN = "#3e4532";
const SP_GRAY = "#62666d", SP_TROUSER = "#4b4f56";
const FD_NAVY = "#151b2a";

export const UNIFORMS = [
  // ───────────────────────────── ARMY ─────────────────────────────
  {
    id: "army-agsu", branch: "army", category: "Service",
    name: "Army Green Service Uniform", short: "AGSU", nickname: "“Pinks and Greens”",
    rank: "Sergeant (E-5)",
    summary: "The Army's everyday business uniform since 2020: a dark olive four-pocket coat with a matching belt over taupe “pink” trousers. It brings back the look of the WWII officer's uniform.",
    worn: "Office work, travel, official functions and most ceremonies. It replaced the blue ASU as the service uniform.",
    components: ["Army green belted coat with four pleated pockets", "Taupe (“pink”) trousers", "Tan short- or long-sleeve shirt", "Dark brown-olive four-in-hand tie", "Brown leather oxfords", "Garrison cap (beret also authorized)", "Gold-tone buttons and belt buckle"],
    build: {
      top: { type: "coat", color: ARMY_GREEN, fabric: "wool", hem: 0.74, closure: "single", buttons: { metal: GOLD, count: 4 }, lapels: "notch", pockets: { chest: "pleated", lower: "bellows" }, belt: { color: ARMY_GREEN, buckle: GOLD }, epaulets: true, shirt: ARMY_TAN, tie: "#4a4433", ribbons: 6, badge: "marksman", nameplate: true, collarDisks: GOLD, patch: "ssi" },
      sleeve: { rank: { kind: "chevron", n: 3, rockers: 0, fg: "#c7a14b", bg: ARMY_GREEN } },
      bottom: { type: "trousers", color: ARMY_TAUPE, fabric: "wool" },
      feet: { type: "oxford", color: "#3b2216" },
      cover: { type: "garrison", color: ARMY_GREEN },
    },
  },
  {
    id: "army-asu", branch: "army", category: "Dress",
    name: "Army Blue Service Uniform", short: "Army Blues", nickname: "Dress blues",
    rank: "Sergeant (E-5)",
    summary: "The Army's formal uniform: a midnight-blue coat over lighter Army-blue trousers. Noncommissioned officers wear a gold stripe down each trouser leg.",
    worn: "Formal and ceremonial events, honor guards, and evening social functions (with a bow tie).",
    components: ["Midnight-blue coat with four gold buttons", "Army-blue trousers; NCOs have a 1-inch gold braid stripe", "White shirt", "Black four-in-hand tie (bow tie after retreat)", "Black low-quarter shoes", "Black beret or blue service cap"],
    build: {
      top: { type: "coat", color: ARMY_BLUE_COAT, fabric: "wool", hem: 0.75, closure: "single", buttons: { metal: GOLD, count: 4 }, lapels: "notch", pockets: { lower: "welt" }, epaulets: true, shirt: "#f4f4f2", tie: "#0c0c0e", ribbons: 9, badge: "marksman", nameplate: true, collarDisks: GOLD },
      sleeve: { rank: { kind: "chevron", n: 3, rockers: 0, fg: "#d7b456", bg: ARMY_BLUE_COAT } },
      bottom: { type: "trousers", color: ARMY_BLUE_TROUSER, fabric: "wool", stripe: { color: "#c9a443", width: 0.025, metallic: true } },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "beret", color: "#141414", flash: "#1b2a52" },
    },
  },
  {
    id: "army-ocp", branch: "army", category: "Utility",
    name: "Army Combat Uniform (OCP)", short: "ACU", nickname: "“OCPs”",
    rank: "Sergeant (E-5)",
    summary: "The field and duty uniform in the Operational Camouflage Pattern (Scorpion W2), adopted in 2015. Rank is a single tab in the centre of the chest.",
    worn: "Daily duty, training, field exercises and deployments.",
    components: ["OCP coat, worn untucked, with slanted sleeve pockets and hook-and-loop tabs", "OCP trousers bloused into the boots", "Coyote-brown boots", "OCP patrol cap", "Name and “U.S. ARMY” tapes, centre-chest rank tab, reversed flag on the right shoulder"],
    build: {
      top: { type: "blouse", pattern: "ocp", fabric: "twill", tapes: { left: "U.S. ARMY", right: "MORALES", color: "#b8aa86", text: "#2a2a22" }, rankTab: "chevron3", flag: true, patch: "ssi" },
      sleeve: {},
      bottom: { type: "trousers", pattern: "ocp", fabric: "twill", bloused: true },
      feet: { type: "boot", color: "#8a6e4f" },
      cover: { type: "patrol", pattern: "ocp" },
    },
  },
  {
    id: "army-apfu", branch: "army", category: "Physical Training",
    name: "Army Physical Fitness Uniform", short: "APFU",
    rank: "Any",
    summary: "Black moisture-wicking T-shirt and shorts with “ARMY” in gold lettering, introduced in 2014.",
    worn: "Physical training, the Army Combat Fitness Test, and off-duty wear on post.",
    components: ["Black short-sleeve T-shirt with gold “ARMY”", "Black running shorts with gold “ARMY”", "Running shoes of the soldier's choice"],
    build: {
      top: { type: "tee", color: "#141414", fabric: "poly", print: { text: "ARMY", color: "#d1a93c" } },
      bottom: { type: "shorts", color: "#141414", fabric: "poly", print: { text: "ARMY", color: "#d1a93c" } },
      feet: { type: "sneaker", color: "#3a3d44", accent: "#d1a93c" },
      cover: null,
    },
  },

  // ───────────────────────────── MARINES ─────────────────────────────
  {
    id: "usmc-blues", branch: "marines", category: "Dress",
    name: "Blue Dress Uniform", short: "Blue Dress “B”", nickname: "“Dress Blues”",
    rank: "Sergeant (E-5)",
    summary: "One of the most recognizable uniforms in the world: a dark blue standing-collar coat trimmed in red, a white belt, and sky-blue trousers. NCOs wear the red “blood stripe” down each leg.",
    worn: "Ceremonies, parades, the Marine Corps Birthday Ball, recruiting and formal events.",
    components: ["Dark blue coat with standing collar, red piping and gold buttons", "Sky-blue trousers with a 1½-inch scarlet “blood stripe” (NCOs and officers)", "White web belt with gold-tone buckle", "White frame cap with black visor", "White gloves for ceremonies", "Black shoes, ribbons (“B”) or medals (“A”)"],
    build: {
      top: { type: "choker", color: USMC_BLUE, fabric: "wool", hem: 0.76, buttons: { metal: GOLD, count: 7 }, piping: "#b5121b", pockets: { chest: "flap-pointed" }, belt: { color: "#f4f4f0", buckle: GOLD, width: 0.05 }, ribbons: 6, badge: "marksman", collarEmblem: GOLD },
      sleeve: { rank: { kind: "chevron", n: 3, rockers: 0, crossed: true, fg: "#d8b24e", bg: "#b5121b" }, cuff: { kind: "point", color: "#b5121b" } },
      bottom: { type: "trousers", color: USMC_SKY, fabric: "wool", stripe: { color: "#b5121b", width: 0.038 } },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: "#f4f4f0", band: USMC_BLUE, visor: "#0d0d0f", badge: GOLD },
      gloves: "#f6f6f2",
    },
  },
  {
    id: "usmc-alpha", branch: "marines", category: "Service",
    name: "Service “A” Uniform", short: "Service Alphas",
    rank: "Sergeant (E-5)",
    summary: "The Marine Corps green service uniform: a belted olive-green coat over a khaki shirt and tie.",
    worn: "Official business, court appearances, travel, and as the standard uniform for many ceremonies and inspections.",
    components: ["Green belted coat with four buttoned pockets", "Khaki long-sleeve shirt and khaki tie", "Green trousers", "Green frame cap (or garrison cap)", "Black shoes, ribbons, marksmanship badges"],
    build: {
      top: { type: "coat", color: USMC_GREEN, fabric: "wool", hem: 0.75, closure: "single", buttons: { metal: GOLD, count: 4 }, lapels: "notch", pockets: { chest: "flap-pointed", lower: "flap" }, belt: { color: USMC_GREEN, buckle: GOLD }, epaulets: true, shirt: USMC_KHAKI, tie: "#b49d72", ribbons: 6, badge: "marksman", collarEmblem: "#2b2b2b" },
      sleeve: { rank: { kind: "chevron", n: 3, rockers: 0, crossed: true, fg: "#2f3a27", bg: "#7a1d1d" } },
      bottom: { type: "trousers", color: USMC_GREEN, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: USMC_GREEN, band: USMC_GREEN, visor: "#0d0d0f", badge: "#b08d3a" },
    },
  },
  {
    id: "usmc-mccuu", branch: "marines", category: "Utility",
    name: "Marine Corps Combat Utility Uniform · Woodland MARPAT", short: "Woodland MARPAT", nickname: "“Cammies” (Woodland MARPAT)",
    rank: "Sergeant (E-5)",
    summary: "The Marines' own digital camouflage, MARPAT, introduced in 2002 and still found only on Marines. Woodland is the everyday pattern. The eight-point cover is unique to the Corps.",
    worn: "Daily duty, field training and combat.",
    components: ["Woodland MARPAT blouse with the EGA ironed onto the chest pocket", "Matching trousers bloused into the boots", "Eight-point utility cover", "Coyote-brown boots", "Rank pinned to the collar points"],
    build: {
      top: { type: "blouse", pattern: "marpat", fabric: "twill", ega: true, collarRank: true, tapes: null },
      bottom: { type: "trousers", pattern: "marpat", fabric: "twill", bloused: true },
      feet: { type: "boot", color: "#86694a" },
      cover: { type: "eightpoint", pattern: "marpat" },
    },
  },
  {
    id: "usmc-pt", branch: "marines", category: "Physical Training",
    name: "Physical Training Uniform", short: "Marine PT",
    rank: "Any",
    summary: "An olive-drab T-shirt with the black Eagle, Globe and Anchor, and green PT shorts.",
    worn: "Unit PT, fitness tests and runs.",
    components: ["Olive green T-shirt with black EGA", "Green PT shorts", "Running shoes"],
    build: {
      top: { type: "tee", color: "#56603f", fabric: "knit", print: { text: "MARINES", color: "#1c1c18", ega: true } },
      bottom: { type: "shorts", color: "#3f4a33", fabric: "poly" },
      feet: { type: "sneaker", color: "#2c2c2c", accent: "#8a8a80" },
      cover: null,
    },
  },

  // ───────────────────────────── NAVY ─────────────────────────────
  {
    id: "navy-crackerjack", branch: "navy", category: "Dress",
    name: "Service Dress Blue (Enlisted)", short: "SDB Jumper", nickname: "“Crackerjacks”",
    rank: "Petty Officer 2nd Class (E-5)",
    summary: "Three white stripes trace the square collar of the Navy’s wool jumper. A black neckerchief, bell-bottom trousers and a white “Dixie cup” hat complete the look sailors call “Crackerjacks.”",
    worn: "Enlisted sailors E-1 to E-6 for ceremonies, liberty, travel and formal events.",
    components: ["Navy-blue wool jumper", "Square flap collar with three white stripes and white stars in the corners", "Black silk neckerchief tied in a square knot", "Bell-bottom trousers", "White “Dixie cup” hat", "Rating badge on the left sleeve; black shoes"],
    build: {
      top: { type: "jumper", color: NAVY_BLUE, fabric: "wool", collarStripes: "#f2f2f2", neckerchief: "#0a0a0a", ribbons: 3 },
      sleeve: { rank: { kind: "rating", n: 2, fg: "#b7232d", eagle: "#e8e8e8", bg: NAVY_BLUE, leftOnly: true } },
      bottom: { type: "trousers", color: NAVY_BLUE, fabric: "wool", flare: true },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "dixie", color: "#f6f6f4" },
    },
  },
  {
    id: "navy-sdb-officer", branch: "navy", category: "Dress",
    name: "Service Dress Blue (Officer)", short: "Officer SDB",
    rank: "Lieutenant (O-3)",
    summary: "A navy-blue double-breasted coat with six gold buttons, worn by officers and chiefs. Officer rank is shown by gold stripes on the cuffs.",
    worn: "Officers and chief petty officers year-round for ceremonies, travel and official business.",
    components: ["Navy-blue double-breasted coat with six gold buttons", "Gold sleeve stripes and line star (two ½-inch stripes for a lieutenant)", "White shirt and black tie", "Navy-blue trousers", "White combination cover with gold chin strap", "Ribbons with a gold warfare pin above", "Black shoes"],
    build: {
      top: { type: "coat", color: NAVY_BLUE, fabric: "wool", hem: 0.75, closure: "double", buttons: { metal: GOLD, count: 6 }, lapels: "peak", pockets: { lower: "welt", chest: "welt" }, shirt: "#f4f4f2", tie: "#0c0c0e", ribbons: 6, badge: "warfare", nameplate: false },
      sleeve: { cuff: { kind: "stripes", n: 2, color: "#d6b34c", star: true } },
      bottom: { type: "trousers", color: NAVY_BLUE, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: "#f6f6f4", band: "#101010", visor: "#0d0d0f", badge: GOLD, strap: GOLD },
    },
  },
  {
    id: "navy-nsu", branch: "navy", category: "Service",
    name: "Navy Service Uniform", short: "NSU", nickname: "“Khaki over black”",
    rank: "Petty Officer 2nd Class (E-5)",
    summary: "The everyday service uniform for E-1 to E-6, introduced in 2008: a short-sleeve khaki shirt over black trousers, with a black garrison cap.",
    worn: "Year-round service uniform for office and shipboard non-working duties.",
    components: ["Short-sleeve khaki shirt with silver-anchor rank on the collar", "Black trousers and black belt with silver buckle", "Black garrison cap", "Ribbons and nametag", "Black shoes"],
    build: {
      top: { type: "shirt", color: "#c3ab82", fabric: "poly", sleeves: "short", pockets: true, epaulets: false, ribbons: 3, nameplate: true, collarRank: "navy-po2" },
      bottom: { type: "trousers", color: "#16171a", fabric: "wool", belt: { color: "#111111", buckle: SILVER } },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "garrison", color: "#16171a" },
    },
  },
  {
    id: "navy-nwu3", branch: "navy", category: "Utility",
    name: "Navy Working Uniform Type III", short: "NWU III", nickname: "AOR2 woodland",
    rank: "Petty Officer 2nd Class (E-5)",
    summary: "The Navy's working uniform ashore since 2016, in the green AOR2 woodland digital pattern. It replaced the blue-and-gray “blueberry” NWU Type I.",
    worn: "Daily working uniform ashore, in port, and in expeditionary units.",
    components: ["AOR2 blouse, untucked, with “U.S. NAVY” and name tapes", "AOR2 trousers bloused into the boots", "Matching eight-point-style cap", "Coyote-brown boots", "Rank tab on the chest"],
    build: {
      top: { type: "blouse", pattern: "aor2", fabric: "twill", tapes: { left: "U.S. NAVY", right: "REYES", color: "#9b9474", text: "#1d1f19" }, rankTab: "navy-po2", flag: true },
      bottom: { type: "trousers", pattern: "aor2", fabric: "twill", bloused: true },
      feet: { type: "boot", color: "#86694a" },
      cover: { type: "patrol", pattern: "aor2" },
    },
  },

  // ───────────────────────────── AIR FORCE ─────────────────────────────
  {
    id: "af-service-dress", branch: "airforce", category: "Dress",
    name: "Service Dress Uniform", short: "Service Dress",
    rank: "Staff Sergeant (E-5)",
    summary: "A blue three-button coat with silver buttons and silver “U.S.” insignia, over a light-blue shirt and blue tie.",
    worn: "Formal occasions, official functions, travel and ceremonies.",
    components: ["Air Force blue coat with three silver buttons", "Light-blue shirt and blue tie", "Matching blue trousers", "Blue flight cap", "Sleeve chevrons, ribbons and badges", "Black shoes"],
    build: {
      top: { type: "coat", color: AF_BLUE, fabric: "wool", hem: 0.76, closure: "single", buttons: { metal: SILVER, count: 3 }, lapels: "notch", pockets: { lower: "flap" }, epaulets: true, shirt: AF_SHIRT, tie: "#1d2a46", ribbons: 6, badge: "occupational", nameplate: false, collarDisks: SILVER },
      sleeve: { rank: { kind: "afstripes", n: 4, fg: "#c9ced6", bg: AF_BLUE } },
      bottom: { type: "trousers", color: AF_BLUE, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "garrison", color: AF_BLUE },
    },
  },
  {
    id: "af-blues", branch: "airforce", category: "Service",
    name: "Blues (Shirt and Trousers)", short: "Blues",
    rank: "Staff Sergeant (E-5)",
    summary: "The light-blue shirt and blue trousers worn without the coat: the everyday Air Force office uniform.",
    worn: "Office and service duties; the short-sleeve open-collar version is most common.",
    components: ["Light-blue short-sleeve shirt", "Air Force blue trousers and belt with silver buckle", "Chevrons on the sleeves; nametag and optional ribbons", "Blue flight cap", "Black shoes"],
    build: {
      top: { type: "shirt", color: AF_SHIRT, fabric: "poly", sleeves: "short", pockets: true, epaulets: true, ribbons: 3, nameplate: true },
      sleeve: { rank: { kind: "afstripes", n: 4, fg: "#c9ced6", bg: "#2e3d5d", short: true } },
      bottom: { type: "trousers", color: AF_BLUE, fabric: "wool", belt: { color: "#1c2740", buckle: SILVER } },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "garrison", color: AF_BLUE },
    },
  },
  {
    id: "af-ocp", branch: "airforce", category: "Utility",
    name: "Operational Camouflage Pattern Uniform", short: "OCP",
    rank: "Staff Sergeant (E-5)",
    summary: "The Air Force adopted the Army's OCP in 2018, replacing the tiger-stripe ABU by 2021. Its tapes and rank are stitched in spice-brown thread.",
    worn: "Daily duty for most Airmen, field training and deployments.",
    components: ["OCP coat with spice-brown “U.S. AIR FORCE” and name tapes", "Spice-brown rank on the chest", "OCP trousers bloused into coyote boots", "OCP patrol cap"],
    build: {
      top: { type: "blouse", pattern: "ocp", fabric: "twill", tapes: { left: "U.S. AIR FORCE", right: "NGUYEN", color: "#b8aa86", text: "#5a3b26" }, rankTab: "af-ssgt", flag: true },
      bottom: { type: "trousers", pattern: "ocp", fabric: "twill", bloused: true },
      feet: { type: "boot", color: "#8a6e4f" },
      cover: { type: "patrol", pattern: "ocp" },
    },
  },
  {
    id: "af-pt", branch: "airforce", category: "Physical Training",
    name: "Physical Training Gear", short: "Air Force PT",
    rank: "Any",
    summary: "A gray moisture-wicking shirt with reflective “AIR FORCE” lettering, worn with navy running shorts.",
    worn: "PT sessions and fitness assessments.",
    components: ["Gray T-shirt with “AIR FORCE”", "Navy running shorts with reflective trim", "Running shoes"],
    build: {
      top: { type: "tee", color: "#8d939c", fabric: "poly", print: { text: "AIR FORCE", color: "#1f2b45" } },
      bottom: { type: "shorts", color: "#1d2740", fabric: "poly", trim: "#cfd6df" },
      feet: { type: "sneaker", color: "#e6e7e9", accent: "#1f2b45" },
      cover: null,
    },
  },

  // ───────────────────────────── SPACE FORCE ─────────────────────────────
  {
    id: "sf-service-dress", branch: "spaceforce", category: "Service",
    name: "Service Dress Uniform", short: "Guardian Service Dress",
    rank: "Sergeant (E-5)",
    summary: "The first uniform designed for the Space Force: a dark blue coat whose six silver buttons run diagonally toward the right shoulder, worn with gray trousers and a matching blue tie. Basic trainees first wore it at graduation in December 2025, and it is being issued through 2026.",
    worn: "Service and formal occasions. Guardians are being issued it through 2026, and the mandatory wear date has not been set.",
    components: ["Dark blue coat with six silver buttons on a diagonal toward the right shoulder", "Gray trousers", "Dark blue tie matching the coat", "Collared shirt", "Silver rank insignia", "Black shoes"],
    build: {
      top: { type: "coat", color: SF_BLUE, fabric: "wool", hem: 0.76, closure: "diagonal", buttons: { metal: SILVER, count: 6 }, lapels: "none", pockets: { lower: "welt" }, shirt: "#dfe3ea", tie: SF_BLUE, ribbons: 3, nameplate: false, standCollar: true },
      sleeve: { rank: { kind: "sfstripes", n: 3, fg: "#c9ced6", bg: SF_BLUE } },
      bottom: { type: "trousers", color: SF_GRAY, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: null,
    },
  },
  {
    id: "sf-ocp", branch: "spaceforce", category: "Utility",
    name: "OCP Uniform (Space Force)", short: "OCP",
    rank: "Sergeant (E-5)",
    summary: "Guardians wear the same Operational Camouflage Pattern as the Army and Air Force, with tapes and rank stitched in Space Force blue thread.",
    worn: "Daily duty, field training and deployments.",
    components: ["OCP coat with blue-thread “U.S. SPACE FORCE” and name tapes", "Blue-thread rank on the chest", "OCP trousers bloused into coyote boots", "OCP patrol cap"],
    build: {
      top: { type: "blouse", pattern: "ocp", fabric: "twill", tapes: { left: "U.S. SPACE FORCE", right: "PATEL", color: "#b8aa86", text: "#1f2e57" }, rankTab: "sf-sgt", flag: true },
      bottom: { type: "trousers", pattern: "ocp", fabric: "twill", bloused: true },
      feet: { type: "boot", color: "#8a6e4f" },
      cover: { type: "patrol", pattern: "ocp" },
    },
  },
  {
    id: "sf-pt", branch: "spaceforce", category: "Physical Training",
    name: "Physical Training Gear", short: "Guardian PT",
    rank: "Any",
    summary: "A navy-and-black athletic kit with “SPACE FORCE” lettering, worn for fitness.",
    worn: "PT sessions and fitness assessments.",
    components: ["Dark navy T-shirt with “SPACE FORCE” lettering", "Black running shorts", "Running shoes"],
    build: {
      top: { type: "tee", color: "#18213a", fabric: "poly", print: { text: "SPACE FORCE", color: "#c9ced6" } },
      bottom: { type: "shorts", color: "#121317", fabric: "poly", trim: "#8f99a8" },
      feet: { type: "sneaker", color: "#1d1f24", accent: "#8f99a8" },
      cover: null,
    },
  },

  // ───────────────────────────── COAST GUARD ─────────────────────────────
  {
    id: "cg-sdb", branch: "coastguard", category: "Service",
    name: "Service Dress Blue “Bravo”", short: "SDB Bravo",
    rank: "Petty Officer 2nd Class (E-5)",
    summary: "The Coast Guard's signature uniform: a Coast Guard blue four-pocket coat over a light-blue shirt. It is the most common way to wear service dress.",
    worn: "Official business, travel, ceremonies and recruiting.",
    components: ["Coast Guard blue single-breasted coat with four pockets and gold buttons", "Light-blue shirt and blue tie", "Matching blue trousers", "Combination cap or blue garrison cap", "Ribbons, nametag and sleeve rating badge", "Black shoes"],
    build: {
      top: { type: "coat", color: CG_BLUE, fabric: "wool", hem: 0.75, closure: "single", buttons: { metal: GOLD, count: 4 }, lapels: "notch", pockets: { chest: "flap", lower: "flap" }, shirt: CG_SHIRT, tie: "#22324f", ribbons: 6, badge: "cutterman", nameplate: true },
      sleeve: { rank: { kind: "rating", n: 2, fg: "#c62f34", eagle: "#d8b354", bg: CG_BLUE, leftOnly: true }, shield: "#d8b354" },
      bottom: { type: "trousers", color: CG_BLUE, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: CG_BLUE, band: "#111111", visor: "#0d0d0f", badge: GOLD },
    },
  },
  {
    id: "cg-tropical", branch: "coastguard", category: "Service",
    name: "Tropical Blue", short: "Trops",
    rank: "Petty Officer 2nd Class (E-5)",
    summary: "The light-blue short-sleeve shirt worn open-collar with blue trousers and ribbons: the Coast Guard's warm-weather service uniform.",
    worn: "Office and service duties in warm weather; the long-sleeve version with a tie was approved in 2019.",
    components: ["Light-blue short-sleeve shirt with collar rank", "Ribbons and nametag", "Coast Guard blue trousers", "Blue garrison cap", "Black shoes"],
    build: {
      top: { type: "shirt", color: CG_SHIRT, fabric: "poly", sleeves: "short", pockets: true, epaulets: true, ribbons: 3, nameplate: true, collarRank: "cg-po2" },
      bottom: { type: "trousers", color: CG_BLUE, fabric: "wool", belt: { color: "#1b2233", buckle: GOLD } },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "garrison", color: CG_BLUE },
    },
  },
  {
    id: "cg-odu", branch: "coastguard", category: "Utility",
    name: "Operational Dress Uniform", short: "ODU",
    rank: "Petty Officer 2nd Class (E-5)",
    summary: "A solid dark-blue working uniform with no camouflage, worn untucked. The black Coast Guard insignia is embroidered over the right pocket.",
    worn: "Daily work ashore and afloat, boardings and watchstanding.",
    components: ["Dark blue blouse, untucked", "Black Coast Guard insignia above the right pocket", "Matching trousers", "Ball cap with gold “U.S. COAST GUARD”", "Black boots"],
    build: {
      top: { type: "blouse", color: "#1d2638", fabric: "twill", tapes: { left: "U.S. COAST GUARD", right: "OKAFOR", color: "#1d2638", text: "#d8b354" }, cgEmblem: true, rankTab: "cg-po2" },
      bottom: { type: "trousers", color: "#1d2638", fabric: "twill", bloused: true },
      feet: { type: "boot", color: "#121212" },
      cover: { type: "ballcap", color: "#1b2233", text: "U.S. COAST GUARD", textColor: "#d8b354" },
    },
  },
  {
    id: "cg-sdw", branch: "coastguard", category: "Dress",
    name: "Service Dress White (Officer)", short: "Choker Whites",
    rank: "Lieutenant (O-3)",
    summary: "The officers' warm-weather formal uniform: a white standing-collar coat with gold buttons and shoulder boards, white trousers and white shoes.",
    worn: "Officers and warrant officers for warm-weather parades, changes of command and formal ceremonies.",
    components: ["White high-collar (“choker”) coat with five gold buttons", "Shoulder boards with gold rank stripes and shield", "White trousers", "White combination cover", "White shoes", "Ribbons or medals"],
    build: {
      top: { type: "choker", color: "#f3f3ee", fabric: "twill", hem: 0.77, buttons: { metal: GOLD, count: 5 }, pockets: { chest: "flap", lower: "flap" }, ribbons: 6, badge: "warfare", shoulderBoards: { color: "#1b2233", stripes: 2, stripe: "#d8b354" } },
      bottom: { type: "trousers", color: "#f3f3ee", fabric: "twill" },
      feet: { type: "oxford", color: "#f2f2f0" },
      cover: { type: "service", crown: "#f6f6f4", band: "#121212", visor: "#0d0d0f", badge: GOLD, strap: GOLD },
    },
  },

  // ───────────────────────────── PUBLIC SERVICE ─────────────────────────────
  {
    id: "nps-field", branch: "nps", category: "Service",
    name: "NPS Field Uniform", short: "Ranger Field Uniform", nickname: "“The Flat Hat”",
    rank: "Park Ranger",
    summary: "Possibly the best-known civilian uniform in the country: a gray shirt, green trousers, a gold badge, the arrowhead patch on the shoulder, and the flat-brimmed campaign hat. The Park Service calls it the “flat hat.”",
    worn: "Daily duty in the parks: interpretation, visitor contact, protection. The flat hat goes with the Class A look; a ball cap is common in the field.",
    components: ["Gray short- or long-sleeve uniform shirt", "Forest-green trousers", "Gold NPS badge on the left breast", "Arrowhead patch on the left shoulder", "Flat hat (campaign hat) with leather band", "Brown or black boots, brown leather belt"],
    build: {
      top: { type: "shirt", color: NPS_GRAY, fabric: "poly", sleeves: "short", pockets: true, epaulets: true, nameplate: true, chestBadge: { shape: "shield", metal: GOLD }, shoulderPatch: { shape: "arrowhead", color: "#6b4a2b", border: "#3b2a1c" } },
      bottom: { type: "trousers", color: NPS_GREEN, fabric: "twill", belt: { color: "#4a2f1d", buckle: GOLD } },
      feet: { type: "boot", color: "#4a2f1d" },
      cover: { type: "campaign", color: NPS_HAT, band: "#3a2416", badge: GOLD },
    },
  },
  {
    id: "police-patrol", branch: "police", category: "Service",
    name: "Police Patrol Uniform", short: "Patrol (Class B)", nickname: "“Blues”",
    rank: "Police Officer",
    summary: "The everyday look of a big-city patrol officer: a dark navy uniform with a silver shield badge on the left breast, a department patch on each shoulder, and a full duty belt. NYPD moved to this dark navy from a lighter blue in the 1990s.",
    worn: "Patrol, calls for service and most daily duty. In summer the long-sleeve shirt is swapped for a short-sleeve one.",
    components: ["Dark navy long-sleeve uniform shirt", "Silver shield badge (left breast) and nameplate (right)", "Department patch on both shoulders", "Navy uniform trousers", "Black duty belt with holster, radio, magazine pouches and cuffs", "Peaked eight-point or round service cap", "Black boots"],
    build: {
      top: { type: "shirt", color: PD_NAVY, fabric: "poly", pockets: true, epaulets: true, nameplate: true, chestBadge: { shape: "shield", metal: SILVER }, shoulderPatch: { shape: "shield", color: "#1e2a44", border: "#c9a24a", text: ["POLICE", "CITY OF", "MUSTER"], textColor: "#e8d9a8", emblem: "seal" } },
      bottom: { type: "trousers", color: PD_TROUSER, fabric: "poly", dutyBelt: { color: "#0d0d0d", metal: SILVER, gloss: true } },
      feet: { type: "boot", color: "#101010" },
      cover: { type: "service", crown: PD_NAVY, band: "#0d0d0d", visor: "#0d0d0f", badge: SILVER },
    },
  },
  {
    id: "police-classa", branch: "police", category: "Dress",
    name: "Police Class A Dress Uniform", short: "Class A", nickname: "Honor guard",
    rank: "Police Officer",
    summary: "The ceremonial uniform worn for funerals, graduations and promotions. A navy tunic with metal buttons, badge and ribbons over a light-blue shirt and tie, with white gloves and the peaked cap. Of all civilian uniforms, this is the closest to a military dress uniform.",
    worn: "Funerals, academy graduations, promotions, parades, honor guard details.",
    components: ["Navy single-breasted tunic with silver buttons", "Silver badge and ribbons on the left breast", "Light-blue shirt and black tie", "Navy trousers with a black stripe", "Peaked service cap with silver strap", "White gloves, black shoes"],
    build: {
      top: { type: "coat", color: PD_NAVY, fabric: "wool", hem: 0.75, closure: "single", buttons: { metal: SILVER, count: 4 }, lapels: "notch", pockets: { chest: "flap", lower: "flap" }, epaulets: true, shirt: "#a9c0db", tie: "#0c0c0e", ribbons: 3, nameplate: true, chestBadge: { shape: "shield", metal: SILVER }, shoulderPatch: { shape: "shield", color: "#1e2a44", border: "#c9a24a", text: ["POLICE", "CITY OF", "MUSTER"], textColor: "#e8d9a8", emblem: "seal" } },
      bottom: { type: "trousers", color: PD_TROUSER, fabric: "wool", stripe: { color: "#08090c", width: 0.02 } },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: PD_NAVY, band: "#0d0d0d", visor: "#0d0d0f", badge: SILVER, strap: SILVER },
      gloves: "#f6f6f2",
    },
  },
  {
    id: "sheriff-patrol", branch: "sheriff", category: "Service",
    name: "Deputy Sheriff Patrol Uniform", short: "Deputy Patrol", nickname: "Tan and green",
    rank: "Deputy Sheriff",
    summary: "Sheriffs' offices often choose tan, khaki or green to set themselves apart from city police. This one is modeled on the Los Angeles County Sheriff's Department: a tan shirt, olive-green trousers and a gold six-pointed star.",
    worn: "Patrol, the county jail and the courts. Each county picks its own colors. Western hats are common in rural counties.",
    components: ["Tan uniform shirt", "Olive-green trousers", "Gold six-pointed star badge", "“Sheriff” shoulder patches", "Black duty belt", "Black boots"],
    build: {
      top: { type: "shirt", color: SO_TAN, fabric: "poly", pockets: true, epaulets: true, nameplate: true, chestBadge: { shape: "star6", metal: GOLD }, shoulderPatch: { shape: "shield", color: SO_GREEN, border: "#c9a24a", text: ["SHERIFF", "COUNTY OF", "MUSTER"], textColor: "#e3cd8e", emblem: "star" } },
      bottom: { type: "trousers", color: SO_GREEN, fabric: "poly", dutyBelt: { color: "#0d0d0d", metal: GOLD } },
      feet: { type: "boot", color: "#101010" },
      cover: null,
    },
  },
  {
    id: "trooper-class-a", branch: "trooper", category: "Service",
    name: "State Trooper Uniform", short: "Trooper Class A", nickname: "“Smokey hat”",
    rank: "Trooper",
    summary: "The state trooper look is a campaign hat, a crisp shirt with a tie, trousers with a contrasting stripe, and a polished duty belt. This study is modeled loosely on the gray-and-black Pennsylvania State Police uniform. Every state has its own colors.",
    worn: "Highway patrol, traffic stops and public events. Many states require the hat whenever a trooper is out of the car.",
    components: ["Gray uniform shirt with black tie", "Gray trousers with a black stripe", "Campaign hat with a leather band", "Gold badge and state shoulder patches", "Polished black duty belt", "Black boots"],
    build: {
      top: { type: "shirt", color: SP_GRAY, fabric: "poly", pockets: true, epaulets: true, nameplate: true, tie: "#0d0d0d", chestBadge: { shape: "shield", metal: GOLD }, shoulderPatch: { shape: "round", color: "#1c1c1c", border: "#c9a24a", text: ["STATE", "POLICE"], textColor: "#d9c27e", emblem: "seal" } },
      bottom: { type: "trousers", color: SP_TROUSER, fabric: "wool", stripe: { color: "#0d0d0d", width: 0.03 }, dutyBelt: { color: "#0a0a0a", metal: GOLD, gloss: true } },
      feet: { type: "boot", color: "#0d0d0d" },
      cover: { type: "campaign", color: "#55585d", band: "#0d0d0d", badge: GOLD },
    },
  },
  {
    id: "fire-classa", branch: "fire", category: "Dress",
    name: "Fire Department Class A", short: "Class A", nickname: "Dress blues",
    rank: "Captain (two crossed bugles)",
    summary: "The fire service's formal uniform: a navy coat with gold buttons and a gold Maltese-cross badge, worn with a bell-crown cap. Rank is shown by gold bugles on the collar, from one bugle for a lieutenant up to five crossed bugles for a chief. Officers wear white shirts.",
    worn: "Funerals, promotions, graduations, parades and formal events.",
    components: ["Navy single-breasted coat with gold buttons", "Gold Maltese-cross badge, ribbons and nameplate", "White shirt (officers) and black tie", "Navy trousers", "Bell-crown cap with gold strap and badge", "Black shoes, white gloves for honor guard"],
    build: {
      top: { type: "coat", color: FD_NAVY, fabric: "wool", hem: 0.75, closure: "single", buttons: { metal: GOLD, count: 4 }, lapels: "notch", pockets: { lower: "flap" }, epaulets: true, shirt: "#f4f4f2", tie: "#0c0c0e", ribbons: 3, nameplate: true, collarDisks: GOLD, chestBadge: { shape: "maltese", metal: GOLD }, shoulderPatch: { shape: "maltese", color: "#b3261e", border: "#d9b64a", text: [], textColor: "#d9b64a" } },
      bottom: { type: "trousers", color: FD_NAVY, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: FD_NAVY, band: "#0d0d0d", visor: "#0d0d0f", badge: GOLD, strap: GOLD },
    },
  },
  {
    id: "fire-station", branch: "fire", category: "Utility",
    name: "Fire Station Uniform", short: "Station Wear", nickname: "Class B",
    rank: "Firefighter",
    summary: "What firefighters wear around the station and on medical calls, under their turnout gear: a navy work shirt with the department patch and a cloth or metal badge, plus navy work pants.",
    worn: "Daily station duty, inspections, medical calls and public education. Turnout gear goes over it for fires.",
    components: ["Navy short-sleeve work shirt (flame-resistant fabric)", "Department patch on both shoulders", "Gold badge on the left breast", "Navy work pants", "Black boots"],
    build: {
      top: { type: "shirt", color: FD_NAVY, fabric: "twill", sleeves: "short", pockets: true, epaulets: false, nameplate: true, chestBadge: { shape: "maltese", metal: GOLD }, shoulderPatch: { shape: "shield", color: "#b3261e", border: "#d9b64a", text: ["FIRE", "", "RESCUE"], textColor: "#f1e3b0", emblem: "star" } },
      bottom: { type: "trousers", color: FD_NAVY, fabric: "twill", belt: { color: "#111111", buckle: GOLD } },
      feet: { type: "boot", color: "#101010" },
      cover: null,
    },
  },
  {
    id: "usphs-sdb", branch: "usphs", category: "Dress",
    name: "USPHS Service Dress Blue", short: "Service Dress Blue",
    rank: "Lieutenant (O-3)",
    summary: "The Public Health Service Commissioned Corps is one of the eight U.S. uniformed services. Its officers are doctors, nurses, engineers and scientists. They wear Navy-pattern uniforms with naval ranks. Their cap device is all gold (eagle, anchor, shield and caduceus), where the other sea services mix gold and silver.",
    worn: "Formal and official occasions, Congressional testimony, ceremonies.",
    components: ["Navy-blue double-breasted coat with six gold buttons", "Gold sleeve stripes (two for a lieutenant; the real coat adds a PHS device above them)", "White shirt and black tie", "Navy trousers", "White combination cover with an all-gold PHS device", "Ribbons, black shoes"],
    build: {
      top: { type: "coat", color: NAVY_BLUE, fabric: "wool", hem: 0.75, closure: "double", buttons: { metal: GOLD, count: 6 }, lapels: "peak", pockets: { lower: "welt", chest: "welt" }, shirt: "#f4f4f2", tie: "#0c0c0e", ribbons: 6, nameplate: false },
      sleeve: { cuff: { kind: "stripes", n: 2, color: "#d6b34c" } },
      bottom: { type: "trousers", color: NAVY_BLUE, fabric: "wool" },
      feet: { type: "oxford", color: "#0d0d0f", gloss: true },
      cover: { type: "service", crown: "#f6f6f4", band: "#101010", visor: "#0d0d0f", badge: GOLD, strap: GOLD },
    },
  },
];

export const HELD_FOR_NEW_PORTRAIT = new Set();
UNIFORMS.push(...[...fieldRoles, ...additions(UNIFORMS), ...serviceVariants, ...specialUnits, ...outerwear, ...operationalGear, ...publicServiceExpansion]
  .filter((u) => !HELD_FOR_NEW_PORTRAIT.has(u.id)));
for (const uniform of UNIFORMS) {
  if (uniform.source) continue;
  const specific = entryReferences[uniform.id];
  if (specific) [uniform.source, uniform.sourceLabel] = specific;
  else uniform.source = references[uniform.branch];
}

export function uniformsFor(branch) {
  return UNIFORMS.filter((u) => u.branch === branch);
}
export function branchById(id) {
  return BRANCHES.find((b) => b.id === id);
}
