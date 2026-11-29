// The figure: a sculpted, athletic display mannequin (about 1.82 m), feet at y = 0, facing +z.
// Its figure-left is +x. Garments are built over the same shapes, so they share these definitions.
import * as THREE from "three";
import { Profile, Limb, gridGeometry, loftGeometry, lerp, smooth } from "./geometry.js";

export const TORSO = new Profile([
  { y: 0.80, rx: 0.145, rz: 0.090, p: 2.3, cz: -0.004 },
  { y: 0.86, rx: 0.165, rz: 0.110, p: 2.4, cz: -0.006 },
  { y: 0.93, rx: 0.170, rz: 0.112, p: 2.4, cz: -0.006 },
  { y: 1.01, rx: 0.152, rz: 0.100, p: 2.3, cz: 0.000 },
  { y: 1.09, rx: 0.155, rz: 0.104, p: 2.3, cz: 0.004 },
  { y: 1.18, rx: 0.170, rz: 0.114, p: 2.4, cz: 0.010 },
  { y: 1.27, rx: 0.183, rz: 0.120, p: 2.6, cz: 0.014 },
  { y: 1.35, rx: 0.192, rz: 0.112, p: 2.8, cz: 0.010 },
  { y: 1.425, rx: 0.188, rz: 0.097, p: 2.7, cz: 0.002 },
  { y: 1.47, rx: 0.138, rz: 0.081, p: 2.3, cz: -0.006 },
  { y: 1.505, rx: 0.072, rz: 0.063, p: 2.0, cz: -0.004 },
  { y: 1.535, rx: 0.058, rz: 0.057, p: 2.0, cz: 0.000 },
]);

export const NECK = { y0: 1.48, y1: 1.63, rx: 0.059, rz: 0.062 };
export const HEAD = { y: 1.688, sx: 0.079, sy: 0.113, sz: 0.097, z: 0.008 };
export const HEAD_TOP = HEAD.y + HEAD.sy;

export function legLimb(side) {
  const s = side; // +1 = figure-left (+x)
  return new Limb(
    [[0.092 * s, 0.95, -0.004], [0.098 * s, 0.73, 0.004], [0.101 * s, 0.51, 0.008], [0.103 * s, 0.30, -0.012], [0.105 * s, 0.095, -0.012]],
    [
      { t: 0.0, rx: 0.084, rz: 0.090 },
      { t: 0.20, rx: 0.078, rz: 0.082 },
      { t: 0.47, rx: 0.054, rz: 0.058 },
      { t: 0.60, rx: 0.057, rz: 0.064, cz: -0.008 },
      { t: 0.80, rx: 0.044, rz: 0.046 },
      { t: 1.0, rx: 0.034, rz: 0.038 },
    ]
  );
}

export function armLimb(side) {
  const s = side;
  return new Limb(
    [[0.188 * s, 1.425, -0.004], [0.215 * s, 1.285, -0.010], [0.236 * s, 1.125, -0.012], [0.250 * s, 0.99, 0.006], [0.258 * s, 0.865, 0.024]],
    [
      { t: 0.0, rx: 0.054, rz: 0.058 },
      { t: 0.22, rx: 0.047, rz: 0.050 },
      { t: 0.48, rx: 0.037, rz: 0.040 },
      { t: 0.62, rx: 0.041, rz: 0.040 },
      { t: 1.0, rx: 0.026, rz: 0.021 },
    ]
  );
}

export function handLimb(side) {
  const s = side;
  return new Limb(
    [[0.258 * s, 0.875, 0.024], [0.262 * s, 0.81, 0.030], [0.258 * s, 0.745, 0.034], [0.250 * s, 0.70, 0.032]],
    [
      { t: 0.0, rx: 0.022, rz: 0.028 },
      { t: 0.30, rx: 0.019, rz: 0.044, p: 2.6 },
      { t: 0.62, rx: 0.016, rz: 0.042, p: 2.6 },
      { t: 0.90, rx: 0.011, rz: 0.030 },
      { t: 1.0, rx: 0.003, rz: 0.010 },
    ]
  );
}

export const SHOULDER = (side) => new THREE.Vector3(0.184 * side, 1.418, -0.004);

/** Sculpted head: an egg with brow, nose, cheekbones, jaw and chin pushed in or out. */
function headGeometry() {
  const g = new THREE.SphereGeometry(1, 96, 72);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const gauss = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let { x, y, z } = v;
    const front = smooth((z + 0.1) / 0.6);
    // jaw narrows, skull widens at the back
    const jaw = smooth(-y / 0.9);
    x *= 1 - 0.20 * jaw * front;
    z *= 1 + 0.10 * smooth(y / 0.6) * (z < 0 ? 1 : 0);
    let X = x * HEAD.sx, Y = y * HEAD.sy, Z = z * HEAD.sz;
    // face plane flattening
    if (z > 0.55) Z -= (z - 0.55) * 0.012;
    const f = Math.max(0, z);
    Z += 0.020 * gauss(x, y, 0, -0.10, 0.10, 0.24) * f;      // nose
    Z += 0.010 * gauss(x, y, 0, -0.30, 0.07, 0.06) * f;      // nose tip
    Z += 0.007 * gauss(x, y, 0, 0.17, 0.42, 0.07) * f;       // brow ridge
    Z -= 0.008 * (gauss(x, y, 0.32, 0.06, 0.15, 0.09) + gauss(x, y, -0.32, 0.06, 0.15, 0.09)) * f; // eye sockets
    X += 0.006 * Math.sign(x) * gauss(Math.abs(x), y, 0.62, -0.08, 0.2, 0.15) * f; // cheekbones
    Z += 0.012 * gauss(x, y, 0, -0.80, 0.22, 0.12) * f;      // chin
    Z += 0.004 * gauss(x, y, 0, -0.50, 0.18, 0.05) * f;      // lips
    p.setXYZ(i, X, Y + HEAD.y, Z + HEAD.z);
  }
  g.computeVertexNormals();
  return g;
}

function earGeometry(side) {
  const g = new THREE.SphereGeometry(1, 24, 16);
  g.scale(0.007, 0.026, 0.016);
  g.rotateY(side * 0.25);
  g.translate(side * 0.074, HEAD.y - 0.008, HEAD.z - 0.014);
  return g;
}

export const FINISHES = {
  porcelain: { label: "Porcelain", color: "#e8e1d6", rough: 0.42 },
  clay: { label: "Clay", color: "#b98a6a", rough: 0.5 },
  bronze: { label: "Bronze", color: "#7a5236", rough: 0.4 },
  graphite: { label: "Graphite", color: "#3a3d42", rough: 0.35 },
};

export function makeSkin(finish = "porcelain") {
  const f = FINISHES[finish] || FINISHES.porcelain;
  return new THREE.MeshPhysicalMaterial({ color: f.color, roughness: f.rough, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.2, sheenRoughness: 0.6 });
}

/** Returns a Group with named parts so outfits can hide what they fully cover. */
export function buildMannequin(skin) {
  const g = new THREE.Group();
  g.name = "mannequin";
  const add = (name, geo) => { const m = new THREE.Mesh(geo, skin); m.name = name; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add("torso", loftGeometry(TORSO, 0.80, 1.52, 96, 72));
  add("neck", gridGeometry((u, v) => {
    const y = lerp(NECK.y0, NECK.y1, v);
    const th = (u - 0.5) * Math.PI * 2;
    const r = 1 + 0.12 * (1 - smooth(v / 0.3));
    return new THREE.Vector3(Math.sin(th) * NECK.rx * r, y, Math.cos(th) * NECK.rz * r + 0.006 * v);
  }, 48, 16));
  add("head", headGeometry());
  for (const s of [1, -1]) {
    const k = s > 0 ? "L" : "R";
    add("leg" + k, legLimb(s).geometry(0, 1, { uSeg: 48, vSeg: 64 }));
    add("arm" + k, armLimb(s).geometry(0, 1, { uSeg: 40, vSeg: 48 }));
    add("hand" + k, handLimb(s).geometry(0, 1, { uSeg: 32, vSeg: 24 }));
    const del = new THREE.SphereGeometry(1, 40, 28);
    del.scale(0.056, 0.052, 0.058);
    const sp = SHOULDER(s);
    del.translate(sp.x, sp.y, sp.z);
    add("deltoid" + k, del);
    add("ear" + k, earGeometry(s));
    // thumb
    const th = new Limb([[0.250 * s, 0.86, 0.045], [0.243 * s, 0.81, 0.062], [0.240 * s, 0.775, 0.066]],
      [{ t: 0, rx: 0.014, rz: 0.016 }, { t: 0.7, rx: 0.011, rz: 0.011 }, { t: 1, rx: 0.004, rz: 0.004 }]);
    add("thumb" + k, th.geometry(0, 1, { uSeg: 20, vSeg: 12 }));
  }
  return g;
}
