export const ARMY = "https://www.army.mil/uniforms/";
export const MARINES = "https://www.marines.mil/portals/1/Publications/MCO%201020.34H%20v2.pdf";
export const NAVY = "https://www.mynavyhr.navy.mil/References/US-Navy-Uniforms/Uniform-Regulations/";
export const AIR_FORCE = "https://www.afpc.af.mil/Portals/70/documents/DRESS%20AND%20APPEARANCE/dafi36-2903.pdf";
export const SPACE_FORCE = "https://www.spaceforce.mil/News/Article-Display/Article/4277401/space-force-publishes-new-spfi-36-2903-dress-and-appearance/";
export const COAST_GUARD = "https://www.dcms.uscg.mil/Our-Organization/Assistant-Commandant-for-Human-Resources-CG-1/Personnel-Service-Center-PSC/PSC-BOPS/Uniforms/";
export const NOAA = "https://www.corpscpc.noaa.gov/procedures/corps_directives/chapter_12/ncd_chapter12.pdf";
export const USPS = "https://about.usps.com/manuals/elm/html/elmc9_011.htm";
export const NAVY_OUTERWEAR = "https://www.mynavyhr.navy.mil/Portals/55/Navy%20Uniforms/Documents/2022-UMO%20Spotlight%20-%20Outerwear%20and%20Cold%20Weather%20Accessories.pdf";
export const USMC_ORG_WEAR = "https://www.marcorsyscom.marines.mil/Portals/105/PfM/GCES/PM_ICE/Info%20Sheets/2019OrganizationalWearGuide_30Sep2019.pdf";
export const SPACE_FORCE_OCP = "https://www.afpc.af.mil/Portals/70/documents/DRESS%20AND%20APPEARANCE/spfgm2023-36-01.pdf";
export const CG_REGS = "https://media.defense.gov/2020/Jul/09/2002451108/-1/-1/0/CIM_1020_6K.PDF";

export const references = {
  army: ARMY, marines: MARINES, navy: NAVY, airforce: AIR_FORCE,
  spaceforce: SPACE_FORCE, coastguard: COAST_GUARD,
  nps: "https://www.nps.gov/subjects/policy/do-43.htm",
  police: "https://www.usa.gov/local-governments",
  sheriff: "https://lasd.org/",
  trooper: "https://www.usa.gov/state-governments",
  fire: "https://www.usa.gov/local-governments",
  usphs: "https://www.usphs.gov/",
  usps: USPS, noaa: NOAA,
};
export const entryReferences = {
  "army-all-weather-coat": ["https://home.army.mil/jackson/6816/1186/3535/PAM_670-1.pdf", "DA Pam 670-1 · 20-9"],
  "army-cvc-coveralls": ["https://home.army.mil/jackson/6816/1186/3535/PAM_670-1.pdf", "DA Pam 670-1 · 9-6"],
  "army-agsu": [ARMY, "Army uniform guide · Army Green Service Uniform"],
  "army-asu": [ARMY, "Army uniform guide · Army Blue Service Uniform"],
  "army-ocp": [ARMY, "Army uniform guide · Combat Uniform"],
  "army-apfu": [ARMY, "Army uniform guide · Physical Fitness Uniform"],
  "usmc-blues": [MARINES, "MCO 1020.34H · Blue Dress"],
  "usmc-alpha": [MARINES, "MCO 1020.34H · Service A"],
  "usmc-mccuu": [MARINES, "MCO 1020.34H · figure 65"],
  "usmc-pt": [MARINES, "MCO 1020.34H · figures 67–69"],
  "navy-crackerjack": [NAVY + "Chapter-3/Male-Enlisted/Service-Dress/Service-Dress-Blue/", "Navy Uniform Regulations · Enlisted Service Dress Blue"],
  "navy-nsu": [NAVY + "Chapter-3/Male-Enlisted/Service-Uniform/", "Navy Uniform Regulations · Enlisted Service Uniform"],
  "navy-nwu3": [NAVY + "Chapter-6/6801/", "Navy Uniform Regulations · article 6802"],
  "af-service-dress": [AIR_FORCE, "DAFI 36-2903 · Service Dress"],
  "af-blues": [AIR_FORCE, "DAFI 36-2903 · Service Blue"],
  "af-ocp": [AIR_FORCE, "DAFI 36-2903 · Operational Camouflage Pattern"],
  "af-pt": [AIR_FORCE, "DAFI 36-2903 · Physical Training Gear"],
  "sf-ocp": ["https://www.spaceforce.mil/DesktopModules/ArticleCS/Print.aspx?Article=2326885&ModuleId=489&PortalId=1", "Space Force · Guardian OCP"],
  "sf-pt": ["https://www.spaceforce.mil/news/article-display/article/3702727/ussf-rolls-out-new-physical-training-uniform-at-bmt/", "Space Force · Physical Training Uniform"],
  "sf-service-dress": ["https://www.spaceforce.mil/News/Article-Display/Article/4299727/us-space-force-unveils-service-dress-uniform-implementation-plan/", "Space Force · Service Dress"],
  // Sources for the 2026-12-26 expansion entries (checked 2026-12-27).
  "navy-peacoat": [NAVY_OUTERWEAR, "Navy Uniform Matters Office · authorized outerwear"],
  "navy-black-parka": [NAVY_OUTERWEAR, "Navy Uniform Matters Office · authorized outerwear"],
  "navy-nwu-parka": [NAVY_OUTERWEAR, "Navy Uniform Matters Office · authorized outerwear"],
  "navy-eisenhower-jacket": [NAVY_OUTERWEAR, "Navy Uniform Matters Office · authorized outerwear"],
  "army-ike-jacket": [ARMY, "DA Pam 670-1 · para 20-17a, Eisenhower (Ike) jacket"],
  "army-agsu-leather-bomber": [ARMY, "DA Pam 670-1 · para 20-17b, leather service jacket (bomber)"],
  "army-ecwcs-parka": [ARMY, "Army uniform guide · Extended Cold Weather Clothing System"],
  "army-a2cu-flight": [ARMY, "DA Pam 670-1 · aircrew combat uniform"],
  "usmc-all-weather-coat": [MARINES, "MCO 1020.34H · all-weather coat"],
  "usmc-woolly-pully": [MARINES, "MCO 1020.34H · sweater"],
  "usmc-happy-suit": [USMC_ORG_WEAR, "Marine Corps Systems Command · organizational wear guide"],
  "usmc-marpat-apecs": [USMC_ORG_WEAR, "Marine Corps Systems Command · organizational wear guide"],
  "usmc-frog-desert": [USMC_ORG_WEAR, "Marine Corps Systems Command · organizational wear guide"],
  "af-a2-jacket": [AIR_FORCE, "DAFI 36-2903 · A-2 leather flight jacket"],
  "af-lightweight-blue-jacket": [AIR_FORCE, "DAFI 36-2903 · lightweight blue jacket"],
  "af-apecs-parka": [AIR_FORCE, "DAFI 36-2903 · APECS parka"],
  "sf-cold-weather-parka": [SPACE_FORCE_OCP, "SPFGM 2023-36-01 · OCP accoutrements"],
  "cg-foul-weather-parka": [CG_REGS, "COMDTINST M1020.6K · foul weather parka"],
  "cg-windbreaker": [CG_REGS, "COMDTINST M1020.6K · windbreaker"],
  "cg-dry-suit": [CG_REGS, "COMDTINST M1020.6K · Coast Guard uniform regulations"],
  "cg-rescue-swimmer": [CG_REGS, "COMDTINST M1020.6K · Coast Guard uniform regulations"],
  "fire-turnout": ["https://www.usfa.fema.gov/blog/new-standard-for-firefighter-personal-protective-equipment", "U.S. Fire Administration · NFPA 1970 protective ensembles"],
  "fire-wildland": ["https://www.nwcg.gov/publications/pms448/clothing/000578", "NWCG PMS 448 · flame-resistant fire shirt"],
  "nps-winter-parka": ["https://www.nps.gov/subjects/policy/do-43.htm", "NPS Director's Order 43 · uniform program"],
  "usps-winter-parka": [USPS, "USPS Employee and Labor Relations Manual · uniform program"],
  "police-hivis-raincoat": ["https://www.usa.gov/local-governments", "Illustrative example · uniforms vary by department"],
  "trooper-winter-coat": ["https://www.usa.gov/state-governments", "Illustrative example · uniforms vary by state"],
};

export const careers = {
  army: ["Explore Army careers", "https://www.goarmy.com/"],
  marines: ["Explore Marine Corps careers", "https://www.marines.com/"],
  navy: ["Explore Navy careers", "https://www.navy.com/"],
  airforce: ["Explore Air Force careers", "https://www.airforce.com/"],
  spaceforce: ["Explore Space Force careers", "https://www.spaceforce.com/"],
  coastguard: ["Explore Coast Guard careers", "https://www.gocoastguard.com/"],
  nps: ["Explore National Park Service careers", "https://www.nps.gov/aboutus/workwithus.htm"],
  usphs: ["Explore Commissioned Corps careers", "https://www.usphs.gov/explore-opportunities/"],
  noaa: ["Explore NOAA Corps careers", "https://www.omao.noaa.gov/noaa-corps/eligibility-and-benefits"],
  usps: ["Explore Postal Service careers", "https://jobs.usps.com/"],
  police: ["Find your city government", "https://www.usa.gov/local-governments"],
  sheriff: ["Find your county government", "https://www.usa.gov/local-governments"],
  trooper: ["Find your state government", "https://www.usa.gov/state-governments"],
  fire: ["Find your local government", "https://www.usa.gov/local-governments"],
};
