import { AIR_FORCE, COAST_GUARD, MARINES, NAVY } from "./references.js";

const armyGuide = "https://home.army.mil/jackson/6816/1186/3535/PAM_670-1.pdf";
const officer = NAVY + "Chapter-3/Male-Officer/";
const entries = [
  ["navy-sdw-enlisted", "navy", "Dress", "Navy Enlisted Service Dress White", "E-1 through E-6 example", "Prescribed summer service dress.", "White dress jumper|White jumper trousers|Black neckerchief|White sailor hat|Black dress shoes", NAVY + "Chapter-3/Male-Enlisted/Service-Dress/Service-Dress-White/", "Navy Uniform Regulations · Enlisted Service Dress White"],
  ["navy-dinner-blue", "navy", "Dress", "Navy Officer Dinner Dress Blue", "Officer example", "Official evening functions with a civilian black-tie equivalent.", "Double-breasted blue service coat|White dress shirt and black bow tie|Blue dress trousers|Miniature medals|Black shoes", officer + "Dinner-Dress/Dinner-Dress-Blue/", "Navy Uniform Regulations · Officer Dinner Dress Blue"],
  ["usmc-blue-c", "marines", "Dress", "Marine Corps Blue Dress C", "Male enlisted NCO example", "Prescribed dress occasions and uniform of the day.", "Long-sleeve khaki shirt and tie|Blue dress trousers with NCO scarlet stripe|White frame cap|Black dress shoes", MARINES, "MCO 1020.34H · Blue Dress C"],
  ["usmc-blue-d", "marines", "Dress", "Marine Corps Blue Dress D", "Male enlisted NCO example", "Prescribed warm-weather dress occasions and uniform of the day.", "Short-sleeve khaki shirt with open collar|Blue dress trousers with NCO scarlet stripe|White frame cap|Black dress shoes", MARINES, "MCO 1020.34H · Blue Dress D"],
  ["cg-pt", "coastguard", "Physical Training", "Coast Guard Basic Fitness Uniform", "Coast Guard member", "Organized fitness activity when prescribed. A newer PT uniform has been announced separately.", "Light gray fitness shirt|Navy fitness shorts|Athletic shoes", "https://www.dcms.uscg.mil/Portals/10/CG-1/psc/MU/docs/USCG%20UDC%20Product%20Catalogue.pdf?ver=2017-11-22-113337-410", "Coast Guard Uniform Distribution Center · Fitness Wear"],
  ["army-blue-mess", "army", "Dress", "Army Blue Mess Uniform", "Officer example", "Official evening and formal social functions.", "Blue mess jacket|Formal white shirt and bow tie|Dark blue dress trousers", armyGuide, "DA Pam 670–1 · Army blue mess"],
  ["army-maternity-ocp", "army", "Utility", "Maternity Army Combat Uniform", "Pregnant soldier", "Authorized duty wear during pregnancy.", "OCP maternity coat|OCP maternity trousers|Coyote combat boots", armyGuide, "DA Pam 670–1 · maternity work uniform"],
  ["usmc-bravo", "marines", "Service", "Marine Corps Service Bravo", "Enlisted example", "Service wear when prescribed.", "Long-sleeve khaki shirt|Khaki necktie|Green service trousers|Garrison cover", MARINES, "MCO 1020.34H · Service B"],
  ["usmc-charlie", "marines", "Service", "Marine Corps Service Charlie", "Enlisted example", "Service wear when prescribed.", "Short-sleeve khaki shirt|Green service trousers|Garrison cover", MARINES, "MCO 1020.34H · Service C"],
  ["navy-sdw", "navy", "Dress", "Navy Officer Service Dress White", "Officer example", "Prescribed summer service dress occasions.", "White standing-collar coat|White trousers and dress shoes|White combination cap|Hard shoulder boards", officer + "Service-Dress/-Service-Dress-White/", "Navy Uniform Regulations · Service Dress White"],
  ["navy-khaki", "navy", "Service", "Navy Officer Service Khaki", "Officer example", "Prescribed office work, watchstanding, and business ashore.", "Short-sleeve khaki shirt|Khaki service trousers|Black dress shoes|Authorized khaki cover", officer + "Service/Service-Khaki/", "Navy Uniform Regulations · Service Khaki"],
  ["af-mess", "airforce", "Dress", "Air Force Mess Dress Uniform", "Officer example", "Official formal evening functions and similar occasions.", "Blue mess dress coat|White dress shirt|Blue satin bow tie and cummerbund|Blue trousers", AIR_FORCE, "DAFI 36-2903 · section 4.1"],
  ["cg-dinner-blue", "coastguard", "Dress", "Coast Guard Dinner Dress Blue", "Officer example", "Prescribed evening functions and formal social occasions.", "Single-breasted four-button blue service coat|White shirt and black bow tie|Miniature medals|Blue trousers", "https://media.defense.gov/2020/Jul/09/2002451108/-1/-1/0/CIM_1020_6K.PDF", "COMDTINST M1020.6K · Dinner Dress Blue"],
];

export const serviceVariants = entries.map(([id, branch, category, name, rank, worn, parts, source, sourceLabel]) => {
  const components = parts.split("|");
  const summary = components.join(", ") + ".";
  return { id, branch, category, name, short: name, rank, worn, summary, components, source, sourceLabel };
});
