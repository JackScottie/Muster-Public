import { MARINES } from "./references.js";

const ranger = "https://www.army.mil/ranger/";
const army = "https://home.army.mil/jackson/6816/1186/3535/PAM_670-1.pdf";
const recon = "https://www.marines.mil/Portals/1/MCWP%202-25.pdf";
const marsoc = "https://www.marsoc.marines.mil/About/";
const seal = "https://www.mynavyhr.navy.mil/References/US-Navy-Uniforms/Uniform-Regulations/Chapter-5/5201-Breast-Insignia/";
const air = "https://static.e-publishing.af.mil/production/1/amc/publication/dafi36-2903_amcsup/dafi36-2903_amcsup.pdf#page=123";
const cg = "https://www.dcms.uscg.mil/Our-Organization/Assistant-Commandant-for-Human-Resources-CG-1/Personnel-Service-Center-PSC/Personnel-Support-Division-PSC-PSD/Military-Uniforms-Branch-PSC-PSD-mu/";

// These are examples of roles and assignments within services. A field outfit
// illustrates one setting and does not define an issue list for the entire unit.
const rows = [
  ["army-ranger","army","75th Ranger Regiment","Garrison","Ranger","Tan beret|Ranger Tab|Army Combat Uniform in OCP|Coyote boots",ranger,"The tan beret identifies the regiment. The Ranger Tab shown here marks graduation from Ranger School. The regimental scroll is a separate unit insignia, omitted in this illustration."],
  ["army-ranger-field","army","Army Ranger in the Field","Field","Ranger","Helmet|Camouflage combat shirt|Protective vest|Knee protection",ranger,"Compare this training outfit with the garrison portrait. A helmet replaces the tan beret and the protective vest covers much of the shirt."],
  ["army-sf-service","army","Green Beret in Service Dress","Service","Special Forces soldier","Green beret with flash|Belted green coat|Taupe trousers|Brown shoes",army,"The green beret and its flash stand out against the Army Green Service Uniform. Compare the untucked, belted coat with the lighter field layers."],
  ["army-sf-field","army","Army Special Forces in the Field","Field","Green Beret","Boonie hat|Camouflage blouse|Field trousers|Pack",army,"A soft brim shades the face in this field example. The soldier’s nickname comes from the green beret worn on other occasions."],
  ["army-airborne","army","82nd Airborne Paratrooper","Garrison","Airborne soldier","Maroon beret|Airborne division patch|Parachutist badge|OCP uniform",army,"The maroon beret signals an airborne assignment. Parachutist wings record a qualification. An airborne assignment alone does not make a soldier a Special Forces member."],
  ["usmc-recon","marines","Recon Marine","Garrison","Reconnaissance Marine","Woodland MARPAT utilities|Eight-point cover|Parachutist and diver insignia|Suede boots",MARINES,"This example represents a Marine qualified in both parachuting and combat diving. The woodland utilities are shared across the Corps. The two qualifications are earned separately."],
  ["usmc-force-recon","marines","Force Recon Combat Diver","Diving","Reconnaissance Marine","Neoprene suit|Mask|Fins|Dive boots",recon,"The wetsuit and fins reflect the environment. Force Reconnaissance and the Marine Raiders belong to different organizations, even though some skills overlap."],
  ["usmc-raider-service","marines","Marine Raider in Service Dress","Service","Marine special operator","Service coat and belt|Garrison cap|Special operator insignia|Black shoes",MARINES,"Look above the ribbons for the Marine Special Operator insignia. It is worn without other breast insignia and distinguishes this example from the Recon Marine."],
  ["usmc-raider-field","marines","Marine Raider in the Field","Field","MARSOC operator","Protective helmet|Headset|Combat shirt|Protective vest",marsoc,"This Marine Forces Special Operations Command example shows how a headset and protective vest change the outline of the field uniform."],
  ["navy-seal-dress","navy","Navy SEAL in Dress Blues","Dress","SEAL officer","Combination cap|Double-breasted blue coat|SEAL Trident|Gold sleeve stripes",seal,"The gold Special Warfare insignia, known as the Trident, identifies a qualified SEAL. The double-breasted coat follows the Navy officer dress pattern."],
  ["navy-seal-desert","navy","Navy SEAL in Desert Camouflage","Field","SEAL","NWU Type II blouse|Desert digital trousers|Matching cover|Boots","https://www.navsup.navy.mil/NAVSUP-Enterprise/Navy-Exchange-Service-Command/NWU-Type-II-Type-III/","The desert digital pattern is associated with Naval Special Warfare. Support personnel and other authorized units also wear Type II, so camouflage alone cannot identify a SEAL."],
  ["navy-seal-swimmer","navy","SEAL Combat Swimmer","Diving","Navy SEAL","Wetsuit|Breathing apparatus|Dive boots","https://www.navy.com/careers-benefits/careers/special-operations/navy-seal","A wetsuit takes the place of the working uniform for this dive. The equipment varies with water conditions and the assignment."],
  ["navy-swcc","navy","Special Warfare Boat Crew","Maritime","SWCC crew member","Protective helmet|Flotation vest|Working uniform|Boots","https://www.mynavyhr.navy.mil/Career-Management/Community-Management/Enlisted/Special-Warfare/SWCC/","Special Warfare Combat Crewmen operate craft for Naval Special Warfare. SWCC personnel earn their own qualification insignia, distinct from the SEAL Trident."],
  ["af-pj","airforce","Pararescue","Rescue","Pararescueman (PJ)","Maroon beret|OCP fatigues|Rescue pack|Boots",air,"The maroon beret is shared by pararescuemen and combat rescue officers. The pack here illustrates a rescue assignment."],
  ["af-cct","airforce","Combat Control","Garrison","Combat controller (CCT)","Scarlet beret|Beret device|OCP uniform|Coyote boots",air,"Scarlet distinguishes Combat Control from the deeper maroon of Pararescue. Special tactics officers also wear scarlet."],
  ["af-sr","airforce","Special Reconnaissance","Garrison","Special reconnaissance airman","Pewter-gray beret|Beret device|OCP uniform|Boots",air,"The pewter-gray beret contrasts with the warm camouflage tones of the Air Force duty uniform. Compare it with the green shade worn by SERE specialists."],
  ["af-tacp","airforce","Tactical Air Control Party","Garrison","TACP airman","Black beret|TACP crest|OCP fatigues|Boots",air,"The black beret carries a Tactical Air Control Party crest. The camouflage blouse and trousers follow the standard Air Force pattern."],
  ["af-sere","airforce","SERE Specialist","Training","Survival instructor","Pewter-green beret|Beret device|OCP uniform|Boots",air,"Survival, Evasion, Resistance and Escape specialists wear a pewter-green beret. The color identifies a specialty within the Air Force."],
  ["cg-msrt","coastguard","Maritime Security Response Team","Maritime","MSRT member","Helmet|Protective vest|Camouflage fatigues|Gloves","https://www.uscg.mil/Portals/0/documents/budget/FY%202018%20Budget%20Overview_WEB%20FINAL.pdf#page=26","Protective equipment covers much of the camouflage clothing. The Coast Guard identification panel remains visible on the outer layer."],
  ["cg-taclet","coastguard","Tactical Law Enforcement Team","Maritime","TACLET member","Ball cap|Blue working uniform|Flotation vest|Boots",cg,"In this boarding example a flotation vest sits over the blue working uniform. Clothing and protective equipment vary across detachments."]
];

export const specialUnits = rows.map(([id,branch,name,setting,rank,parts,source,summary]) => ({
  id, branch, name, short: name, rank, summary, special: true, setting,
  category: ["Dress","Service"].includes(setting) ? setting : "Utility",
  components: parts.split("|"), source, sourceLabel: "Official reference · " + rank,
  worn: setting + " example"
}));
