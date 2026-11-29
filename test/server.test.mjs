import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";

async function withServer(fn) {
  const app = createApp();
  await new Promise((r) => app.listen(0, "127.0.0.1", r));
  const { port } = app.address();
  try { await fn(`http://127.0.0.1:${port}`); } finally { app.close(); }
}

test("health, index, vendor and traversal", async () => {
  await withServer(async (base) => {
    const h = await fetch(base + "/health");
    assert.equal(h.status, 200);
    assert.deepEqual(await h.json(), { ok: true, app: "muster" });
    const i = await fetch(base + "/");
    assert.equal(i.status, 200);
    assert.match(await i.text(), /Muster/);
    const v = await fetch(base + "/vendor/three.module.js");
    assert.equal(v.status, 200);
    assert.match(v.headers.get("content-type"), /javascript/);
    const t = await fetch(base + "/..%2f..%2fserver.mjs");
    assert.ok([403, 404].includes(t.status));
    const bad = await fetch(base + "/%E0%A4%A");
    assert.equal(bad.status, 400);
  });
});
