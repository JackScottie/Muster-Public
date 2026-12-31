import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { STUDIES } from "../public/js/studies.js";
import { HISTORICAL, PERIODS, PRESENT } from "../public/js/timeline.js";
import { BRANCHES, GROUPS, CATEGORIES, UNIFORMS, uniformsFor } from "../public/js/catalog.js";

const HEX = /^#[0-9a-f]{6}$/i;
const METALS = new Set(["gold", "silver"]);

test("all six military branches are present, first and in order", () => {
  assert.deepEqual(BRANCHES.filter((b) => b.group === "military").map((b) => b.id), ["army", "marines", "navy", "airforce", "spaceforce", "coastguard"]);
  assert.deepEqual(BRANCHES.slice(0, 6).map((b) => b.group), Array(6).fill("military"));
  for (const b of BRANCHES) assert.match(b.accent, HEX);
});

test("every military branch has at least three uniforms, including a utility uniform", () => {
  for (const b of BRANCHES.filter((x) => x.group === "military")) {
    const list = uniformsFor(b.id);
    assert.ok(list.length >= 3, `${b.id} has ${list.length}`);
    assert.ok(list.some((u) => u.category === "Utility"), `${b.id} has no utility uniform`);
  }
});

test("uniform ids are unique and fields are complete", () => {
  const ids = new Set();
  for (const u of UNIFORMS) {
    assert.ok(!ids.has(u.id), `duplicate ${u.id}`);
    ids.add(u.id);
    assert.ok(BRANCHES.some((b) => b.id === u.branch), `${u.id}: unknown branch`);
    assert.ok(CATEGORIES.includes(u.category), `${u.id}: unknown category`);
    for (const k of ["name", "short", "rank", "summary", "worn"]) assert.ok(u[k] && typeof u[k] === "string", `${u.id}: missing ${k}`);
    assert.ok(Array.isArray(u.components) && u.components.length >= 3, `${u.id}: components`);
    if (!u.build) { assert.match(u.source, /^https:/); continue; }
    assert.ok(u.build?.top && u.build?.bottom && u.build?.feet, `${u.id}: build needs top, bottom and feet`);
  }
});

test("build specs only use known garment types and valid colours", () => {
  const TOPS = new Set(["coat", "choker", "jumper", "shirt", "blouse", "tee"]);
  const BOTTOMS = new Set(["trousers", "shorts"]);
  const FEET = new Set(["oxford", "boot", "sneaker"]);
  const COVERS = new Set(["garrison", "service", "beret", "patrol", "eightpoint", "dixie", "ballcap", "campaign"]);
  const BADGES = new Set(["shield", "star5", "star6", "star7", "maltese"]);
  const PATCHES = new Set(["shield", "round", "arrowhead", "maltese"]);
  const PATTERNS = new Set(["ocp", "marpat", "marpatDesert", "aor1", "aor2"]);
  const walk = (o, path) => {
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === "object") walk(v, `${path}.${k}`);
      else if (typeof v === "string" && v.startsWith("#")) assert.match(v, HEX, `${path}.${k}`);
    }
  };
  for (const u of UNIFORMS) {
    const b = u.build;
    if (!b) continue;
    assert.ok(TOPS.has(b.top.type), `${u.id}: top ${b.top.type}`);
    assert.ok(BOTTOMS.has(b.bottom.type), `${u.id}: bottom ${b.bottom.type}`);
    assert.ok(FEET.has(b.feet.type), `${u.id}: feet ${b.feet.type}`);
    if (b.cover) assert.ok(COVERS.has(b.cover.type), `${u.id}: cover ${b.cover.type}`);
    for (const part of [b.top, b.bottom, b.cover]) if (part?.pattern) assert.ok(PATTERNS.has(part.pattern), `${u.id}: pattern ${part.pattern}`);
    if (b.top.buttons) assert.ok(METALS.has(b.top.buttons.metal), `${u.id}: button metal`);
    if (!b.top.pattern) assert.match(b.top.color, HEX, `${u.id}: top colour`);
    if (b.top.chestBadge) { assert.ok(BADGES.has(b.top.chestBadge.shape), `${u.id}: badge shape`); assert.ok(METALS.has(b.top.chestBadge.metal), `${u.id}: badge metal`); }
    if (b.top.shoulderPatch) assert.ok(PATCHES.has(b.top.shoulderPatch.shape), `${u.id}: patch shape`);
    if (b.bottom.dutyBelt) assert.ok(METALS.has(b.bottom.dutyBelt.metal), `${u.id}: duty belt metal`);
    walk(b, u.id);
  }
});

test("the Navy crackerjack is in the catalog (the first redesign target)", () => {
  const cj = UNIFORMS.find((u) => u.id === "navy-crackerjack");
  assert.ok(cj);
  assert.equal(cj.build.top.type, "jumper");
  assert.equal(cj.build.cover.type, "dixie");
  assert.ok(cj.build.bottom.flare);
});

test("public-service branches are grouped and each has a uniform", () => {
  assert.deepEqual(GROUPS.map((g) => g.id), ["military", "public"]);
  for (const b of BRANCHES) assert.ok(GROUPS.some((g) => g.id === b.group), `${b.id}: group`);
  const pub = BRANCHES.filter((b) => b.group === "public");
  assert.deepEqual(pub.map((b) => b.id), ["nps", "police", "sheriff", "trooper", "fire", "usphs", "noaa", "nasa", "spacex", "usps"]);
  for (const b of pub) assert.ok(uniformsFor(b.id).length >= 1, `${b.id} has no uniforms`);
});

test("signature public-service details are in the catalog", () => {
  const get = (id) => UNIFORMS.find((u) => u.id === id);
  assert.equal(get("nps-field").build.cover.type, "campaign");
  assert.equal(get("nps-field").build.top.shoulderPatch.shape, "arrowhead");
  assert.equal(get("sheriff-patrol").build.top.chestBadge.shape, "star6");
  assert.ok(get("police-patrol").build.bottom.dutyBelt);
  assert.equal(get("fire-classa").build.top.chestBadge.shape, "maltese");
  assert.equal(get("trooper-class-a").build.cover.type, "campaign");
});

test("every historical stop is sourced, uses a distinct portrait when available and leads to a present-day uniform in its branch", () => {
  assert.equal(PERIODS.at(-1), PRESENT);
  assert.equal(new Set(HISTORICAL.map((u) => u.id)).size, HISTORICAL.length);
  for (const uniform of HISTORICAL) {
    const successor = UNIFORMS.find((u) => u.id === uniform.successor);
    assert.ok(successor, `${uniform.id}: unknown successor ${uniform.successor}`);
    assert.equal(successor.branch, uniform.branch, `${uniform.id}: successor is in another branch`);
    assert.notEqual(STUDIES[uniform.id]?.portrait, STUDIES[successor.id]?.portrait, `${uniform.id} reuses the present-day portrait`);
    assert.ok(PERIODS.includes(uniform.period));
    assert.match(uniform.source, /^https:/);
    const study = STUDIES[uniform.id];
    if (study) assert.ok(existsSync(new URL("../public/studies/" + study.portrait, import.meta.url)), uniform.id);
    assert.equal(study?.film, undefined);
  }
});
