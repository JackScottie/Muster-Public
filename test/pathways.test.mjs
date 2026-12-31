import test from "node:test";
import assert from "node:assert/strict";
import { entries, find } from "../public/js/card-layout.js";
import { pathway, updateRecruitment } from "../public/js/pathways.js";

test("each gallery entry has an HTTPS participation route", () => {
  for (const u of entries) {
    const { primary, secondary, note } = pathway(u);
    assert.ok(primary, u.id);
    for (const [label, url] of [primary, secondary].filter(Boolean)) {
      assert.ok(label.trim(), u.id);
      assert.equal(new URL(url).protocol, "https:", u.id);
    }
    if (u.period) {
      assert.match(note, /Historical/);
      assert.match(primary[0], /volunteer|reenactment/i);
    }
  }
});

test("switching portraits replaces the action and its accessible name", () => {
  const link = { setAttribute(key, value) { this[key] = value; } };
  for (const [id, expected] of [["army-ranger", /army-rangers/], ["fire-wildland", /wildland/],
    ["history-army-civil-sack", /vick/], ["spacex-dragon", /astronaut/], ["usps-carrier", /jobs.usps/]]) {
    updateRecruitment(link, pathway(find(id)));
    assert.match(link.href, expected);
    assert.ok(link["aria-label"].startsWith(link.textContent));
    assert.equal(link.hidden, false);
  }
});
