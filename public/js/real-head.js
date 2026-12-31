// A realistic face for the Muster mannequin, built on Google's GNM Head v4
// (Apache 2.0): a scanned-statistics 3D human head with eyes, teeth and tongue.
// It replaces the sculpted egg head and ears; uniforms, covers and hats still
// fit because the GNM head is sized and placed to match HEAD in mannequin.js.
//
// The model (about 34 MB) comes from the local server's cache when running
// with `npm start`, or straight from Hugging Face on the published site.
import * as THREE from "three";
import { loadGNM, makeThreeHead, EXPRESSIONS, GNM_FILE, GNM_REMOTE } from "./gnm-head.js";
import { HEAD } from "./mannequin.js";

let model = null;
/** Loads the GNM head model once (shared by every mannequin on the page). */
export function loadHeadModel() {
  model ??= loadGNM({ urls: ["vendor/" + GNM_FILE, GNM_REMOTE] }).catch((err) => { model = null; throw err; });
  return model;
}

// Skin tones and matching hair for generated faces.
const LOOKS = [
  { skin: [0.93, 0.78, 0.69], hair: [0.36, 0.25, 0.16] },
  { skin: [0.86, 0.67, 0.55], hair: [0.12, 0.09, 0.07] },
  { skin: [0.76, 0.56, 0.43], hair: [0.10, 0.08, 0.06] },
  { skin: [0.62, 0.43, 0.32], hair: [0.07, 0.06, 0.05] },
  { skin: [0.46, 0.31, 0.23], hair: [0.05, 0.04, 0.04] },
  { skin: [0.91, 0.74, 0.62], hair: [0.55, 0.38, 0.20] },
];
const IRISES = [[0.30, 0.42, 0.55], [0.35, 0.24, 0.13], [0.21, 0.14, 0.09], [0.33, 0.44, 0.30]];

/** The face for a seed: the same seed always gives the same person. */
export function lookForSeed(seed) {
  const s = seed >>> 0;
  return { ...LOOKS[s % LOOKS.length], iris: IRISES[(s >>> 5) % IRISES.length] };
}

// Military bearing: a calm, slightly set expression.
const BEARING = Object.fromEntries(Object.entries(EXPRESSIONS.stern).map(([k, v]) => [k, v * 0.55]));

/**
 * Builds the realistic head for a seed. Returns a Group named "real-head"
 * placed in mannequin space (metres, feet at y = 0, facing +z).
 */
export async function buildRealHead(seed) {
  const base = await loadHeadModel();
  const gnm = base.clone();
  gnm.randomIdentity(seed, 0.7);
  gnm.setExpression(BEARING);
  gnm.update();
  const mesh = makeThreeHead(THREE, gnm, lookForSeed(seed));
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "real-head";
  group.add(mesh);
  fitToMannequin(group, gnm);
  group.userData.gnm = gnm;
  group.userData.seed = seed;
  return group;
}

/**
 * Scales and places the GNM head so that its crown, face and eyes line up
 * with the sculpted head the garments were built around.
 */
export function fitToMannequin(group, gnm) {
  const p = gnm.positions;
  const eyes = gnm.joints; // neck, head, left_eye, right_eye
  const eyeY = (eyes[7] + eyes[10]) / 2, eyeZ = (eyes[8] + eyes[11]) / 2;
  let top = -Infinity;
  for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]);
  // Eye-to-crown on the sculpted head: eyes sit just above its centre.
  const targetEyeY = HEAD.y + 0.006, targetTop = HEAD.y + HEAD.sy;
  const scale = (targetTop - targetEyeY) / (top - eyeY);
  group.scale.setScalar(scale);
  group.position.set(0, targetEyeY - eyeY * scale, HEAD.z + HEAD.sz * 0.82 - eyeZ * scale);
}

/**
 * Swaps the mannequin's sculpted head for a realistic one (or back).
 * Call syncHead after changing part visibility for an outfit.
 */
export async function setRealHead(mannequin, seed) {
  const old = mannequin.getObjectByName("real-head");
  if (old) {
    mannequin.remove(old);
    old.traverse((m) => m.disposeAll?.());
  }
  if (seed === null || seed === undefined) {
    mannequin.userData.realHead = null;
    syncHead(mannequin);
    return null;
  }
  const head = await buildRealHead(seed);
  mannequin.add(head);
  mannequin.userData.realHead = head;
  syncHead(mannequin);
  return head;
}

/** Hides the sculpted head and ears while a realistic head is fitted. */
export function syncHead(mannequin, hide = new Set()) {
  const real = mannequin.userData.realHead;
  for (const name of ["head", "earL", "earR"]) {
    const part = mannequin.getObjectByName(name);
    if (part) part.visible = !real && !hide.has(name);
  }
  if (real) real.visible = !hide.has("head");
}

/** A fresh random seed. */
export const newFaceSeed = () => (Math.random() * 2 ** 31) >>> 0;
