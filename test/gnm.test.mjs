// Checks the JavaScript GNM port against NumPy reference outputs for a tiny
// model with the same array layout as google/gnm-v4 (see fixtures/make_fixture.py).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readNpz, GNMHead, openxrFromARKit, headRotationFromMatrix } from "../public/js/gnm-head.js";

const here = (p) => new URL(p, import.meta.url);

test("npz reader and forward pass match the NumPy reference", async () => {
  const arrays = await readNpz(await readFile(here("./fixtures/tiny_gnm.npz")));
  assert.deepEqual(arrays.template_vertex_positions.shape, [9, 3]);
  assert.deepEqual(arrays.joint_names.data, ["neck", "head", "left_eye", "right_eye"]);
  const head = new GNMHead(arrays);
  const cases = JSON.parse(await readFile(here("./fixtures/tiny_gnm_expected.json"), "utf8"));
  for (const c of cases) {
    head.setIdentity(c.identity);
    head.expression.set(c.expression);
    c.rotations.forEach((r, j) => head.setRotation(j, ...r));
    head.translation.set(c.translation);
    const got = head.update();
    let worst = 0;
    c.positions.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - got[i])); });
    assert.ok(worst < 2e-5, `max error ${worst}`);
  }
});

test("clones share the big arrays but keep their own parameters", async () => {
  const head = new GNMHead(await readNpz(await readFile(here("./fixtures/tiny_gnm.npz"))));
  const other = head.clone();
  assert.equal(other.identityBasis, head.identityBasis);
  other.setExpression({ jaw_drop: 1 });
  assert.equal(head.expression[0], 0);
  assert.equal(other.expression[0], 1);
});

test("MediaPipe blendshapes map to OpenXR names, with mirroring", () => {
  const cats = [{ categoryName: "eyeBlinkLeft", score: 0.8 }, { categoryName: "jawOpen", score: 0.5 }, { categoryName: "_neutral", score: 1 }];
  const plain = openxrFromARKit(cats, { gain: 1 });
  assert.equal(plain.eyes_closed_l, 0.8);
  assert.equal(plain.jaw_drop, 0.5);
  const mirrored = openxrFromARKit(cats, { mirror: true, gain: 1 });
  assert.equal(mirrored.eyes_closed_r, 0.8);
  assert.equal(mirrored.eyes_closed_l, undefined);
});

test("head rotation from a transformation matrix", () => {
  const a = 0.3; // yaw about y
  const m = [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
  const r = headRotationFromMatrix(m);
  assert.ok(Math.abs(r[1] - a) < 1e-6 && Math.abs(r[0]) < 1e-6 && Math.abs(r[2]) < 1e-6, String(r));
  const mr = headRotationFromMatrix(m, { mirror: true });
  assert.ok(Math.abs(mr[1] + a) < 1e-6, String(mr));
});
