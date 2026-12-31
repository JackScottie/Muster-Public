import { test } from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { UNIFORMS } from "../public/js/catalog.js";
import { HISTORICAL } from "../public/js/timeline.js";
import { STUDIES } from "../public/js/studies.js";
import { adjacent, collectionFor, defaultCollection, entries, find, historyOf, matching, nearby } from "../public/js/card-layout.js";

test("the gallery, thumbnails, portraits and motion previews agree", () => {
  assert.equal(new Set(entries.map(u => u.id)).size, UNIFORMS.length + HISTORICAL.length);
  assert.deepEqual(Object.keys(STUDIES).sort(), entries.map(u => u.id).sort());
  for (const {id} of entries) {
    const {portrait, film} = STUDIES[id];
    assert.equal(portrait.split(".")[0], id);
    const files = ["thumbs/" + id + ".webp", "studies/" + portrait];
    if (film) {
      assert.equal(film, id + "-loop.mp4");
      files.push("studies/" + film);
    }
    for (const file of files) assert.ok(statSync(new URL("../public/" + file, import.meta.url)).size > 1000, file);
  }
});

test("each default sequence wraps in both directions and contains its current portrait", () => {
  for (const u of entries) {
    const {items} = defaultCollection(u);
    assert.ok(items.includes(u));
    assert.ok(nearby(items, u).includes(u));
    assert.equal(adjacent(items, adjacent(items, u, -1), 1), u);
    assert.equal(adjacent(items, items.at(-1), 1), items[0]);
    assert.ok(items.every(item => u.special ? item.special : Boolean(item.period) === Boolean(u.period)));
  }
  assert.equal(matching({collection:"military"}).length, 103);
  assert.equal(matching({collection:"history"}).length, 75);
  assert.equal(matching({collection:"public"}).length, 30);
  assert.equal(matching({film:true}).length, 75);
});

test("text, branch, type, period and video filters combine", () => {
  assert.deepEqual(matching({search:"1944 whites navy"}), [find("history-navy-1944-white")]);
  assert.deepEqual(matching({collection:"history",film:true}), []);
  assert.deepEqual(matching({search:"maternity",branch:"army",film:true}), [find("army-maternity-ocp")]);
  const results = matching({branch:"navy",type:"Dress",collection:"military"});
  assert.ok(results.length > 1);
  assert.ok(results.every(u => u.branch === "navy" && u.category === "Dress" && !u.period));
});

test("history preserves the exact variant and its filtered result set", () => {
  const parent = collectionFor({branch:"army",type:"Utility",collection:"military"});
  const hot = find("army-ihwcu");
  const timeline = historyOf(hot, parent);
  assert.ok(timeline.items.length > 1);
  assert.ok(timeline.items.every(u => u.line === "field" && u.branch === "army"));
  assert.equal(timeline.origin, hot);
  assert.equal(timeline.parent, parent);
  for (const id of ["cg-odu","usmc-blues","navy-sdw-enlisted"]) {
    assert.ok(historyOf(find(id)).items.length >= 2);
  }
});

test("latest includes corrections and can be narrowed by role or service", () => {
  assert.equal(matching({collection:"latest"}).length, 23);
  assert.deepEqual(matching({collection:"latest",branch:"nasa"}), ["nasa-apollo", "nasa-aces", "nasa-mercury", "nasa-gemini", "nasa-apollo-cabin", "nasa-shuttle-training", "nasa-hubble", "nasa-iss", "nasa-blue"].map(find));
  assert.deepEqual(matching({collection:"latest",branch:"spacex"}), [find("spacex-dragon"), find("spacex-polaris")]);
  assert.equal(matching({collection:"latest",branch:"navy"}).length, 5);
  assert.deepEqual(matching({collection:"latest",search:"walking routes"}), [find("usps-shorts")]);
  assert.equal(matching({collection:"latest",branch:"army"}).length, 3);
});
