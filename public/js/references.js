export const ARMY = "https://www.army.mil/uniforms/";
export const MARINES = "https://www.marines.mil/portals/1/Publications/MCO%201020.34H%20v2.pdf";
export const NAVY = "https://www.mynavyhr.navy.mil/References/US-Navy-Uniforms/Uniform-Regulations/";
export const AIR_FORCE = "https://www.afpc.af.mil/Portals/70/documents/DRESS%20AND%20APPEARANCE/dafi36-2903.pdf";
export const SPACE_FORCE = "https://www.spaceforce.mil/News/Article-Display/Article/4277401/space-force-publishes-new-spfi-36-2903-dress-and-appearance/";
export const COAST_GUARD = "https://www.dcms.uscg.mil/Our-Organization/Assistant-Commandant-for-Human-Resources-CG-1/Personnel-Service-Center-PSC/PSC-BOPS/Uniforms/";
export const NOAA = "https://www.corpscpc.noaa.gov/procedures/corps_directives/chapter_12/ncd_chapter12.pdf";
export const USPS = "https://about.usps.com/manuals/elm/html/elmc9_011.htm";

export const references = {
  army: ARMY, marines: MARINES, navy: NAVY, airforce: AIR_FORCE,
  spaceforce: SPACE_FORCE, coastguard: COAST_GUARD,
  nps: "https://www.nps.gov/subjects/policy/do-43.htm",
  sheriff: "https://lasd.org/",
  usphs: "https://www.usphs.gov/",
  usps: USPS, noaa: NOAA,
};
export const entryReferences = {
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
  usps: ["Explore Postal Service careers", "https://about.usps.com/careers/"],
  police: ["Find your city government", "https://www.usa.gov/local-governments"],
  sheriff: ["Find a local sheriff’s office", "https://www.usa.gov/local-governments"],
  trooper: ["Find your state government", "https://www.usa.gov/state-governments"],
  fire: ["Find local fire department hiring", "https://www.usa.gov/local-governments"],
};
export function updateRecruitment(link, branch) {
  const entry = branch.group === 'military' && careers[branch.id];
  link.hidden = !entry;
  if (!entry) {
    link.removeAttribute('href');
    link.textContent = '';
    return;
  }
  [link.textContent, link.href] = entry;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', entry[0] + ' on the official recruiting site (opens in a new tab)');
}

export const localHiring = {
  police: "Check your city’s police department or municipal jobs page.",
  sheriff: "Hiring is local. Check your county sheriff’s office or county jobs page.",
  trooper: "Check your state police or highway patrol careers page.",
  fire: "Check your local fire department or municipal jobs page.",
};
