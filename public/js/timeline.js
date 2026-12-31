import { EXPANDED_HISTORY } from "./timeline-expansion.js";
import { HISTORICAL_OUTERWEAR } from "./historical-outerwear.js";
export const PRESENT = "Present";
// Each historical stop names the present-day uniform it led to (its successor), so the time wheel
// moves along one uniform's lineage instead of jumping to an unrelated uniform.
const records = [
  ["1779", "army", "continental-infantry", "Continental Army Infantry Coat", "Blue coat with white facings|Waistcoat and breeches|Cocked hat", "https://history.army.mil/html/museums/uniforms/survey_uwa.pdf", "army-agsu"],
  ["1812–1815", "navy", "naval-officer", "War of 1812 Naval Officer Dress", "Blue coat|Rank-specific trim|Period headwear", "https://www.history.navy.mil/browse-by-topic/heritage/uniforms-and-personal-equipment/uniforms-1812-1815.html", "navy-sdb-officer"],
  ["1949–1952", "airforce", "early-blues", "Early Air Force Blue Service Uniform", "Blue coat|Matching trousers|Service headwear", "https://www.af.mil/News/Article-Display/Article/2362065/a-look-back-early-air-force-uniforms/", "af-blues"],
  ["1974–1975", "coastguard", "bender", "Coast Guard Bender Blues", "Blue coat and trousers|Blue shirt and tie|Service cap", "https://www.history.uscg.mil/Our-Collections/Documents-Publications/igphoto/2002968185/", "cg-sdb"],
];

const originalHistory = records.map(([period, branch, key, name, components, source, successor]) => ({
  id: "history-" + key, period, successor, branch, name, short: name, rank: "Historical example",
  summary: name + " in the " + period + " timeline stop.",
  components: components.split("|"), source,
  sourceLabel: "Official historical reference", category: "Historical", worn: period,
}));

// Dates below describe the depicted example, not universal adoption or wear-out.
const armySurvey = "https://history.army.mil/html/museums/uniforms/survey_uwa.pdf";
const soldier1847 = "https://history.army.mil/Portals/143/Images/Publications/Publication%20By%20Title%20Images/A%20Titles/american-soldier-sets/pdf/set-1-1847.pdf";
const armyStops = [
  [1942, "1942", "waac-1942", "WAAC Winter Service Uniform", "World War II", "service", "Olive drab service coat|Six-gore skirt|Shirt and tie|Hobby hat|Brown service shoes", "https://history.army.mil/portals/143/Images/Publications/catalog/10-12.pdf", "The Women’s Army Auxiliary Corps (WAAC) received its own service uniform in 1942. The upturned sides of the Hobby hat give this early ensemble its distinctive silhouette."],
  [1814, "1814", "war1812", "War of 1812 Infantry", "War of 1812", "service", "Blue high-collared coat|White trousers|Leather shako|Black shoes", armySurvey, "Enlisted infantry example; wartime supply and regimental clothing varied."],
  [1847, "1847", "mexican-war", "Mexican War Infantry Fatigues", "Mexican-American War", "field", "Light-blue fatigue jacket|Light-blue trousers|Dark-blue forage cap|Leather shoes", soldier1847, "Regular enlisted infantry campaign clothing, distinguished from officers and dragoons."],
  [1863, "1863", "civil-frock", "Civil War Infantry Frock Coat", "Civil War", "service", "Dark-blue frock coat|Sky-blue trousers|Forage cap|Black shoes", armySurvey, "Federal infantry enlisted dress example."],
  [1864, "1864", "civil-sack", "Civil War Fatigue Sack Coat", "Civil War", "field", "Four-button blue sack coat|Sky-blue trousers|Forage cap|Black brogans", armySurvey, "Federal infantry fatigue clothing; distinct from the longer frock coat."],
  [1898, "1898", "spanish-war", "Spanish-American War Khaki", "Spanish-American War", "field", "Khaki cotton coat|Khaki trousers|Campaign hat|Canvas leggings", armySurvey, "Tropical-service khaki example; blue wool remained in use and issue was uneven."],
  [1902, "1902", "od-service", "Olive Drab Service Uniform", "Early 20th century", "service", "Olive-drab standing-collar coat|Breeches|Campaign hat|Leggings", armySurvey, "Service clothing after the 1902 changes; separate from blue dress."],
  [1918, "1918", "wwi", "AEF Wool Service Uniform", "World War I", "field", "Olive-drab wool service coat|Breeches and puttees|M1917 helmet|Russet shoes", armySurvey, "Overseas enlisted infantry example."],
  [1943, "1943", "wwii-service", "WWII Officer Pinks and Greens", "World War II", "service", "Dark olive-drab officer coat|Light drab trousers|Khaki shirt and tie|Russet shoes", armySurvey, "Officer service ensemble, not the modern AGSU."],
  [1944, "1944", "wwii-hbt", "WWII Herringbone Twill Fatigues", "World War II", "field", "Olive HBT jacket|Matching HBT trousers|Billed fatigue cap|Rough-out boots", "https://home.army.mil/huachuca/application/files/3116/6577/8841/Vol_10_1999_Modern_1950-2000.pdf", "Two-piece work and field clothing; not a camouflage uniform."],
  [1951, "1951", "korea", "Korean War Cold-Weather Field Clothing", "Korean War", "field", "Olive field jacket|Field trousers|M1 helmet|Cold-weather footwear", armySurvey, "Cold-weather field example. WWII garments and later layers overlapped; no claim of a single theater-wide outfit."],
  [1961, "1961", "army-green", "Army Green Service Uniform", "Cold War", "service", "Shade 44 four-button coat|Green trousers|Tan shirt and black tie|Black shoes", armySurvey, "Adopted in 1954, sold from 1956, issued from 1957, mandatory service dress in 1961."],
  [1964, "1964", "og107", "OG-107 Utility Uniform", "Cold War", "field", "Olive cotton sateen shirt|Olive utility trousers|Fatigue cap|Black boots", armySurvey, "Stateside utility example; distinct from tropical jungle fatigues."],
  [1968, "1968", "vietnam", "Vietnam Tropical Combat Uniform", "Vietnam War", "field", "Olive poplin coat with slanted chest pockets|Cargo trousers|Boonie hat|Jungle boots", armySurvey, "Tropical combat clothing, shown separately from straight-pocket OG-107 utilities."],
  [1987, "1987", "bdu", "Woodland Battle Dress Uniform", "Cold War", "field", "Woodland four-pocket coat|Woodland trousers|Patrol cap|Black boots", "https://www.army.mil/article/7100", "First issued in 1981; Army wear-out date April 30, 2008."],
  [1991, "1991", "desert-six", "Six-Color Desert Battle Dress Uniform", "Gulf War", "field", "Six-color desert coat|Matching trousers|Desert patrol cap|Desert boots", "https://www.army.mil/article/3144/designed_by_soldiers_for_soldiers_the_army_combat_uniform", "Chocolate-chip desert camouflage; distinguish from later three-color desert clothing."],
  [2003, "2003", "desert-three", "Three-Color Desert Camouflage Uniform", "Iraq War", "field", "Three-color desert coat|Matching trousers|Desert patrol cap|Tan boots", "https://www.army.mil/article/7100", "Desert uniform family preceding ACU fielding; equipment and clothing overlapped by deployment."],
  [2007, "2007", "ucp", "Army Combat Uniform in UCP", "Iraq and Afghanistan wars", "field", "Gray-green digital ACU coat|UCP trousers|UCP patrol cap|Tan boots", "https://www.army.mil/article/228411/acu_pattern_officially_retired_new_uniform_improvements_on_the_way", "Universal Camouflage Pattern retired October 1, 2019; ACU is the garment name, not the pattern."],
];
export const HISTORICAL = [
  {
    id: "history-army-sf-2002", branch: "army", year: 2002, period: "2002",
    special: true, line: "field", era: "War in Afghanistan", successor: "army-sf-field",
    name: "Special Forces in Afghanistan", short: "Green Beret in Afghanistan",
    rank: "Army Special Forces soldier", category: "Historical", worn: "Afghanistan, early 2002",
    summary: "The Army’s history of the campaign describes Special Forces soldiers with full beards and a mix of field layers. This reconstruction shows one wartime example. A green beret does not confer a standing exemption from grooming rules.",
    components: ["Knit cap", "Fleece jacket", "Load-bearing vest", "Three-color desert trousers", "Desert boots"],
    source: "https://history.army.mil/portals/143/Images/Publications/catalog/70-100-1.pdf",
    sourceLabel: "U.S. Army Center of Military History · Weapon of Choice"
  },
  ...EXPANDED_HISTORY,
  ...HISTORICAL_OUTERWEAR,
  ...originalHistory.map((u) => ({ ...u, year: Number.parseInt(u.period), line: "service", era: u.id === "history-continental-infantry" ? "Revolutionary War" : u.name })),
  ...armyStops.map(([year, period, key, name, era, line, parts, source, summary]) => ({
    id: "history-army-" + key, year, period, branch: "army", line, era, name, short: name,
    successor: line === "field" ? "army-ocp" : "army-agsu", rank: "Historical example",
    category: "Historical", worn: `${period} · ${era}`, summary, components: parts.split("|"),
    source, sourceLabel: "Official historical reference",
  })),
].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
export const PERIODS = [...new Set(HISTORICAL.map((u) => u.period)), PRESENT];
// Shared history does not mean the present-day variants are interchangeable.
const sharedRoots = { "usmc-mccuu-desert": "usmc-mccuu", "army-asu": "army-agsu", "army-ihwcu": "army-ocp", "af-service-dress": "af-blues" };
export const timelineRoot = (id) => sharedRoots[id] || id;
export function timelineFor(uniform, current, origin) {
  if (!uniform) return [];
  const root = timelineRoot(uniform.successor || uniform.id);
  const requested = uniform.period && timelineRoot(origin) === root ? origin : uniform.successor || uniform.id;
  const present = current.find((u) => u.id === requested);
  return [...HISTORICAL.filter((u) => timelineRoot(u.successor) === root), ...(present ? [present] : [])];
}
