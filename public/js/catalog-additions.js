import { AIR_FORCE, MARINES, NAVY, NOAA, USPS } from "./references.js";

const NWU = NAVY + "Chapter-6/6801/";
const shipboard = "https://www.mynavyhr.navy.mil/Portals/55/Navy%20Uniforms/Uniform%20Regulations/Documents/USFF%20210900Z%20DEC%202023%20-%20Updated%20Org%20Clothing%20Guidance.pdf";

function variant(base, entry, changes = {}) {
  const build = Object.fromEntries(Object.entries(base.build).map(([part, spec]) => [part, { ...spec, ...changes[part] }]));
  return { ...base, category: "Utility", nickname: "", ...entry, build };
}

export function additions(uniforms) {
  const byId = Object.fromEntries(uniforms.map((uniform) => [uniform.id, uniform]));
  const nwu = byId["navy-nwu3"];
  const ocp = byId["army-ocp"];
  return [
    {
      id: "navy-pt", branch: "navy", category: "Physical Training",
      name: "Navy Physical Training Uniform", short: "Navy PT",
      rank: "Any", summary: "The gold shirt and navy shorts combination prescribed for physical training.",
      worn: "Unit physical training and fitness assessments.",
      components: ["Gold PT shirt", "Navy running shorts", "Athletic socks and shoes"],
      source: NAVY + "Chapter-3/Male-Officer/Physical-Training/", sourceLabel: "Navy Uniform Regulations · Physical Training Uniform",
      build: {
        top: { type: "tee", color: "#e7b830", fabric: "knit", print: { text: "NAVY", color: "#15243a" } },
        bottom: { type: "shorts", color: "#171e32", fabric: "poly" },
        feet: { type: "sneaker", color: "#e8e8e8" },
      },
    },
    {
      id: "noaa-sdb", branch: "noaa", category: "Dress",
      name: "NOAA Corps Service Dress Blue", short: "Service Dress Blue",
      rank: "Commissioned officer", summary: "A Navy-pattern blue service dress uniform with NOAA Corps devices.",
      worn: "Service dress as prescribed by the command.",
      components: ["Double-breasted blue service coat", "Matching trousers", "White shirt and black tie", "Combination cover with NOAA Corps device"],
      source: NOAA, sourceLabel: "NOAA Corps Directives · chapter 12",
    },
    variant(byId["usmc-mccuu"], {
      id: "usmc-mccuu-desert", name: "Marine Corps Combat Utility Uniform · Desert MARPAT", short: "Desert MARPAT",
      rank: "Enlisted example", summary: "The desert-pattern version of the MCCUU, with matching blouse, trousers and utility cover.",
      worn: "Field or garrison wear by exception under Marine Corps guidance.",
      components: ["Desert MARPAT blouse", "Desert MARPAT trousers", "Matching eight-point utility cover", "Coyote-brown combat boots"],
      source: MARINES, sourceLabel: "Marine Corps Uniform Regulations · figure 66",
    }, { top: { pattern: "marpatDesert" }, bottom: { pattern: "marpatDesert" }, cover: { pattern: "marpatDesert" } }),
    variant(nwu, {
      id: "navy-nwu2", name: "Navy Working Uniform Type II", short: "NWU Type II (Desert)",
      rank: "Authorized personnel", summary: "A desert-pattern organizational uniform in AOR1.",
      worn: "Issued for authorized operational use under Navy guidance.",
      components: ["AOR1 blouse", "AOR1 trousers", "Matching eight-point cover", "Authorized boots"],
      source: NWU, sourceLabel: "Navy Uniform Regulations · article 6802",
    }, { top: { pattern: "aor1", tapes: { ...nwu.build.top.tapes, color: "#ba9d75" } }, bottom: { pattern: "aor1" }, cover: { pattern: "aor1", type: "eightpoint" } }),
    variant(ocp, {
      id: "army-ihwcu", name: "Improved Hot Weather Combat Uniform", short: "Hot Weather ACU",
      rank: "Soldier", summary: "A lighter OCP combat-uniform garment variant designed for hot conditions.",
      worn: "Authorized duty and training wear, particularly in hot weather.",
      components: ["Lightweight OCP coat", "Lightweight OCP trousers", "Authorized boots and headgear"],
      source: "https://www.army.mil/article/228411/acu_pattern_officially_retired_new_uniform_improvements_on_the_way",
    }),
    {
      id: "army-a2cu", branch: "army", category: "Utility", name: "Army Aircrew Combat Uniform", short: "Aircrew Combat Uniform",
      rank: "Army aircrew", summary: "A two-piece flame-resistant flight uniform with zip closure and aircrew utility pockets.",
      worn: "Flight, preflight, postflight, and associated aviation work.",
      components: ["Two-piece flight coat", "Flight trousers with leg pockets", "Approved flight boots"],
      source: "https://cpeground.army.mil/Equipment/Equipment-Portfolio/PM-OCIE-PPE-Portfolio/Army-Aircrew-Combat-Uniform/",
    },
    {
      id: "navy-2poc", branch: "navy", category: "Utility", name: "Two-Piece Flame Resistant Organizational Clothing", short: "Shipboard 2POC",
      rank: "Enlisted example", summary: "Two-piece flame-resistant organizational clothing for afloat personnel.",
      worn: "Shipboard duties under Fleet Forces organizational clothing guidance.",
      components: ["Flame-resistant shirt", "Flame-resistant trousers", "Authorized safety boots"], source: shipboard,
    },
    {
      id: "navy-ifrv", branch: "navy", category: "Utility", name: "Improved Flame Resistant Variant Coverall", short: "Shipboard IFRV",
      rank: "Authorized personnel", summary: "A one-piece flame-resistant coverall used aboard ships.",
      worn: "Shipboard duties where prescribed.",
      components: ["One-piece IFRV coverall", "Prescribed identification", "Authorized safety boots"], source: shipboard,
    },
    ...[
      ["af-fdu", "Flight Duty Uniform", "One-piece flight suit"],
      ["af-2pfdu", "Two-Piece Flight Duty Uniform", "Two-piece flight uniform"],
    ].map(([id, name, short]) => ({
      id, branch: "airforce", category: "Utility", name, short, rank: "Authorized aircrew",
      summary: id === "af-fdu" ? "A one-piece aviation coverall." : "A separate coat and trouser set for eligible flight and ground duties.",
      worn: "Flight and associated duties as authorized by DAFI 36-2903.",
      components: [id === "af-fdu" ? "Flight coverall" : "Flight coat and trousers", "Approved aviation identification and patches", "Authorized flight boots"],
      source: AIR_FORCE, sourceLabel: "DAFI 36-2903 · flight duty uniforms",
    })),
    {
      id: "usps-carrier", branch: "usps", category: "Service", name: "U.S. Postal Service Letter Carrier Uniform", short: "Letter Carrier",
      rank: "City letter carrier", summary: "The public-facing uniform for city letter carriers, with season-specific authorized items.",
      worn: "Collection and delivery rounds.",
      components: ["Postal blue shirt", "Postal trousers", "Approved walking footwear"], source: USPS,
    },
  ];
}
