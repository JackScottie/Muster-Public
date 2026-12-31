import { careers } from "./references.js";

export const historyRoute = ["Explore park volunteering", "https://www.nps.gov/getinvolved/volunteer.htm"];
export const astronaut = ["Explore today's astronaut path", "https://www.nasa.gov/humans-in-space/astronauts/become-an-astronaut/"];
export const wildland = ["Explore wildland fire hiring", "https://www.nps.gov/subjects/fire/wildland-firefighter-applicant-info.htm"];
const departments = {
  police: ["Example · Join LAPD", "https://www.joinlapd.com/"],
  sheriff: ["Example · Alameda County deputies", "https://recruit.alamedasheriff.gov/deputy-sheriffs-recruit"],
  trooper: ["Example · NY State Police", "https://joinstatepolice.ny.gov/"],
  fire: ["Example · Join FDNY", "https://www.joinfdny.com/careers/firefighter/"],
};
const routes = [
  [/^army-ranger/, "Explore Army Rangers", "www.goarmy.com/careers-and-jobs/specialty-careers/special-ops/army-rangers"],
  [/^army-sf-/, "Explore Special Forces", "www.goarmy.com/careers-and-jobs/specialty-careers/special-ops/special-forces"],
  [/^army-chef$/, "Explore Army food service", "www.goarmy.com/careers-and-jobs/support-logistics/creative/92g-tactical-field-feeding-specialist"],
  [/^usmc-raider/, "Explore Marine Raiders", "www.marsoc.com/"],
  [/^navy-seal/, "Explore Navy SEALs", "www.navy.com/careers-benefits/careers/special-operations/navy-seal"],
  [/^navy-swcc$/, "Explore Navy SWCC", "www.navy.com/careers-benefits/careers/special-operations/special-warfare-combat-crewman"],
  [/^navy-(flight-deck|g1)/, "Explore naval aviation", "www.navy.com/careers-benefits/careers/aviation"],
  [/^af-(pj|cct|sr|tacp)$/, "Explore Special Warfare", "www.airforce.com/careers/special-warfare-and-combat-support/special-warfare"],
  [/^af-sere$/, "Explore SERE training", "www.airforce.com/careers/special-warfare-and-combat-support/survival-evasion-resistance-and-escape-sere"],
  [/^cg-rescue-swimmer$/, "Become a rescue swimmer", "www.gocoastguard.com/careers/enlisted/ast"],
  [/^cg-(msrt|taclet)$/, "Explore maritime enforcement", "www.gocoastguard.com/careers/enlisted/me"],
];

export function pathway(u) {
  if (u.period) {
    const revolutionary = /^history-(continental|marines-1778|navy-1776|naval-officer)/.test(u.id);
    const wwiiArmy = /^history-army-(1941|wwii|1944)/.test(u.id);
    const civilWar = /^history-(army-1863|army-civil|navy-1863)/.test(u.id);
    return {
      primary: revolutionary ? ["Volunteer at Minute Man", "https://www.nps.gov/mima/getinvolved/volunteer.htm"]
        : wwiiArmy ? ["Explore WWII reenactment", "https://www.29thdivision.com/join.html"]
        : civilWar ? ["Volunteer at Vicksburg", "https://www.nps.gov/vick/getinvolved/volunteer.htm"] : historyRoute,
      secondary: ["Explore today's service careers", careers[u.branch][1]],
      note: "Historical uniform. Ask organizers about living history roles and approved clothing. Programs vary by period and location."
    };
  }
  if (u.branch === "nasa" || u.branch === "spacex") return {
    primary: astronaut,
    secondary: u.branch === "spacex" ? ["Explore SpaceX missions", "https://www.spacex.com/humanspaceflight"] : undefined,
    note: "NASA astronaut selection is one route to spaceflight. Missions and suits are assigned separately. Past suits are shown for historical reference."
  };
  if (u.id === "fire-wildland") return { primary: wildland };
  if (departments[u.branch]) return {
    primary: departments[u.branch],
    secondary: careers[u.branch],
    note: "Find your department through the government directory and check its hiring and training requirements."
  };
  const role = routes.find(([pattern]) => pattern.test(u.id));
  return role ? { primary: [role[1], "https://" + role[2]], secondary: careers[u.branch],
    note: "Specialty assignments may require prior service, selection or additional training." } : { primary: careers[u.branch] };
}

export function updateRecruitment(link, { primary }) {
  link.hidden = !primary;
  if (primary) [link.textContent, link.href] = primary;
  else link.removeAttribute("href");
  link.target = "_blank";
  if (primary) link.setAttribute("aria-label", primary[0] + " (opens in a new tab)");
  else link.removeAttribute("aria-label");
  link.rel = "noopener noreferrer";
}
