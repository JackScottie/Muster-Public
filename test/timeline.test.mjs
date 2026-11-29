import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORICAL, timelineFor, timelineRoot } from "../public/js/timeline.js";
import { UNIFORMS } from "../public/js/catalog.js";
const get = (id) => [...UNIFORMS, ...HISTORICAL].find((u) => u.id === id);
test("every current uniform traverses only its own line and returns to its exact origin", () => {
  for (const current of UNIFORMS) {
    const expected = timelineFor(current, UNIFORMS);
    assert.equal(expected.at(-1).id, current.id);
    for (const stop of expected) {
      assert.equal(stop.branch, current.branch);
      assert.deepEqual(timelineFor(stop, UNIFORMS, current.id).map((u) => u.id), expected.map((u) => u.id));
    }
    const years = expected.filter((u) => u.period).map((u) => u.year);
    assert.deepEqual(years, [...years].sort((a,b) => a-b));
  }
});
test("service and combat timelines do not leak across lines", () => {
  for (const id of ["army-ocp", "army-ihwcu"]) assert.ok(timelineFor(get(id), UNIFORMS).filter((u) => u.period).every((u) => u.line === "field"));
  for (const id of ["army-agsu", "army-asu"]) assert.ok(timelineFor(get(id), UNIFORMS).filter((u) => u.period).every((u) => u.line === "service"));
  assert.deepEqual(timelineFor(get("army-apfu"), UNIFORMS).map((u) => u.id), ["army-apfu"]);
});
test("direct historical links and stale origins resolve to a valid present-day successor", () => {
  for (const h of HISTORICAL) {
    const stops = timelineFor(h, UNIFORMS, "army-apfu");
    assert.equal(stops.at(-1).id, h.successor);
    assert.ok(stops.some((u) => u.id === h.id));
    assert.ok(stops.every((u) => timelineRoot(u.successor || u.id) === timelineRoot(h.successor)));
  }
});
test("Army conflict milestones and distinct camouflage families are represented", () => {
  for (const key of ["war1812", "mexican-war", "civil-frock", "civil-sack", "spanish-war", "wwi", "wwii-service", "wwii-hbt", "korea", "vietnam", "og107", "bdu", "desert-six", "desert-three", "ucp"]) assert.ok(get("history-army-" + key), key);
});
