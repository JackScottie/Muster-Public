// GNM Head in the browser.
//
// Google's Generative aNthropometric Model (GNM) v4.0, "OpenXR head" variant:
// a 17,821-vertex parametric human head with eyes, teeth, gums and tongue,
// 126 identity components, 68 OpenXR face-tracking blendshapes and 4 joints
// (neck, head, left_eye, right_eye). Weights: Apache 2.0, google/gnm-v4 on
// Hugging Face. This file is an independent JavaScript port of the forward pass
// in google/GNM (gnm/shape/gnm_common.py): bind shape = template + identity +
// expression; pose correctives from (R - I); joints from the identity basis;
// linear blend skinning down the joint tree.
//
// No dependencies. `makeThreeHead(THREE, gnm)` builds a Three.js mesh if you
// pass in your copy of Three.

export const GNM_FILE = "gnm/gnm_openxr_head.npz";
export const GNM_REMOTE = "https://huggingface.co/google/gnm-v4/resolve/main/v4_0/gnm_openxr_head.npz";

/* ---------------------------------------------------------------- npz ---- */

/** Reads a NumPy .npz (zip of .npy) into { name: { data, shape, dtype } }. */
export async function readNpz(buffer, only = null) {
  const buf = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = buf.length - 22;
  while (eocd >= 0 && dv.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("Not a zip/npz file");
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const out = {};
  const jobs = [];
  for (let i = 0; i < count; i++) {
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const local = dv.getUint32(off + 42, true);
    const name = new TextDecoder().decode(buf.subarray(off + 46, off + 46 + nameLen)).replace(/\.npy$/, "");
    off += 46 + nameLen + extraLen + commentLen;
    if (only && !only.includes(name)) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const raw = buf.subarray(start, start + csize);
    jobs.push((async () => { out[name] = parseNpy(method === 0 ? raw : await inflate(raw)); })());
  }
  await Promise.all(jobs);
  return out;
}

async function inflate(bytes) {
  if (typeof DecompressionStream !== "undefined") {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const zlib = await import("node:zlib");
  return new Uint8Array(zlib.inflateRawSync(bytes));
}

export function parseNpy(bytes) {
  const major = bytes[6];
  const headerLen = major >= 2 ? bytes[8] | (bytes[9] << 8) | (bytes[10] << 16) | (bytes[11] << 24) : bytes[8] | (bytes[9] << 8);
  const headerStart = major >= 2 ? 12 : 10;
  const header = new TextDecoder().decode(bytes.subarray(headerStart, headerStart + headerLen));
  const dtype = header.match(/'descr':\s*'([^']+)'/)[1];
  const shapeText = header.match(/'shape':\s*\(([^)]*)\)/)[1];
  const shape = shapeText.split(",").map(s => s.trim()).filter(Boolean).map(Number);
  if (/'fortran_order':\s*True/.test(header)) throw new Error("Fortran-order arrays are not supported");
  const body = bytes.slice(headerStart + headerLen); // copy: aligned buffer
  let data;
  if (dtype === "<f4") data = new Float32Array(body.buffer);
  else if (dtype === "<i4") data = new Int32Array(body.buffer);
  else if (dtype === "<f8") data = Float32Array.from(new Float64Array(body.buffer));
  else if (dtype === "<i8") data = Int32Array.from(new BigInt64Array(body.buffer), Number);
  else if (dtype.startsWith("<U")) {
    const width = Number(dtype.slice(2));
    const codes = new Uint32Array(body.buffer);
    data = [];
    for (let k = 0; k < codes.length; k += width) {
      let s = "";
      for (let c = k; c < k + width && codes[c]; c++) s += String.fromCodePoint(codes[c]);
      data.push(s);
    }
  } else throw new Error("Unsupported dtype " + dtype);
  return { data, shape, dtype };
}

/* -------------------------------------------------------------- model ---- */

const NEEDED = [
  "template_vertex_positions", "template_joint_positions", "vertex_identity_basis", "joint_identity_basis",
  "expression_basis", "identity_names", "expression_names", "joint_names", "joint_parent_indices",
  "skinning_weights", "triangles", "pose_correctives_regressor", "vertex_groups", "vertex_group_names", "version", "variant",
];

/** Downloads (first URL that works) and builds a GNMHead. */
export async function loadGNM({ urls = [GNM_FILE, GNM_REMOTE], onProgress } = {}) {
  let lastError;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const bytes = await readWithProgress(res, onProgress);
      return new GNMHead(await readNpz(bytes, NEEDED));
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error("Could not load the GNM head model: " + (lastError?.message || "no source"));
}

async function readWithProgress(res, onProgress) {
  const total = Number(res.headers.get("content-length")) || 0;
  if (!onProgress || !res.body) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onProgress(got, total);
  }
  const all = new Uint8Array(got);
  let o = 0;
  for (const p of parts) { all.set(p, o); o += p.length; }
  return all;
}

export class GNMHead {
  constructor(a) {
    this._src = a;
    this.version = a.version?.data?.[0] || "?";
    this.variant = a.variant?.data?.[0] || "?";
    this.template = a.template_vertex_positions.data;
    this.V = a.template_vertex_positions.shape[0];
    this.templateJoints = a.template_joint_positions.data;
    this.J = a.template_joint_positions.shape[0];
    this.identityBasis = a.vertex_identity_basis.data;
    this.jointIdentityBasis = a.joint_identity_basis.data;
    this.I = a.vertex_identity_basis.shape[0];
    this.expressionBasis = a.expression_basis.data;
    this.E = a.expression_basis.shape[0];
    this.identityNames = a.identity_names.data;
    this.expressionNames = a.expression_names.data;
    this.jointNames = a.joint_names.data;
    this.parents = Array.from(a.joint_parent_indices.data);
    this.skinning = a.skinning_weights.data; // J x V
    this.triangles = Uint32Array.from(a.triangles.data);
    this.correctives = a.pose_correctives_regressor?.data || null; // (J*9) x (V*3)
    this.groups = {};
    if (a.vertex_groups) {
      const names = a.vertex_group_names.data;
      names.forEach((n, g) => { this.groups[n] = a.vertex_groups.data.subarray(g * this.V, (g + 1) * this.V); });
    }
    this.expressionIndex = Object.fromEntries(this.expressionNames.map((n, i) => [n, i]));
    this.jointIndex = Object.fromEntries(this.jointNames.map((n, i) => [n, i]));

    this.identity = new Float32Array(this.I);
    this.expression = new Float32Array(this.E);
    this.rotations = new Float32Array(this.J * 3); // axis-angle per joint
    this.translation = new Float32Array(3);

    this._identityShape = new Float32Array(this.V * 3);
    this._joints = new Float32Array(this.J * 3);
    this._bind = new Float32Array(this.V * 3);
    this.positions = new Float32Array(this.V * 3);
    this._identityKey = null;
    this._updateIdentity();
  }

  /** A second, independent head that shares the (large) model arrays. */
  clone() { return new GNMHead(this._src); }

  /** Sets the identity coefficients (array or Float32Array of length I; missing = 0). */
  setIdentity(values) {
    this.identity.fill(0);
    for (let i = 0; i < Math.min(values.length, this.I); i++) this.identity[i] = values[i] || 0;
  }

  /** A plausible random face. Coefficients are drawn from N(0, scale²). */
  randomIdentity(seed = Math.random() * 2 ** 31, scale = 0.8) {
    const rand = mulberry32(seed >>> 0);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    const v = new Float32Array(this.I);
    for (let i = 0; i < this.I; i++) v[i] = gauss() * scale;
    this.setIdentity(v);
    return v;
  }

  /** Sets expression weights from { openxr_name: 0..1 } (others reset to 0). */
  setExpression(weights = {}) {
    this.expression.fill(0);
    for (const [name, w] of Object.entries(weights)) {
      const i = this.expressionIndex[name];
      if (i !== undefined) this.expression[i] = w;
    }
  }

  /** Axis-angle rotation (radians) for a joint: "neck", "head", "left_eye", "right_eye". */
  setRotation(joint, x, y, z) {
    const j = typeof joint === "number" ? joint : this.jointIndex[joint];
    this.rotations[j * 3] = x; this.rotations[j * 3 + 1] = y; this.rotations[j * 3 + 2] = z;
  }

  /** Points both eyes along yaw (left/right, +x is the head's left) and pitch (up). */
  setGaze(yaw, pitch) {
    for (const eye of ["left_eye", "right_eye"]) this.setRotation(eye, -pitch, yaw, 0);
  }

  _updateIdentity() {
    const key = this.identity.join(",");
    if (key === this._identityKey) return;
    this._identityKey = key;
    const { V, J, I } = this;
    const out = this._identityShape;
    out.set(this.template);
    const joints = this._joints;
    joints.set(this.templateJoints);
    for (let i = 0; i < I; i++) {
      const w = this.identity[i];
      if (!w) continue;
      const b = this.identityBasis;
      const o = i * V * 3;
      for (let k = 0; k < V * 3; k++) out[k] += w * b[o + k];
      const jb = this.jointIdentityBasis;
      const jo = i * J * 3;
      for (let k = 0; k < J * 3; k++) joints[k] += w * jb[jo + k];
    }
  }

  /** Bind-pose joint positions (after identity), J x 3. */
  get joints() { this._updateIdentity(); return this._joints; }

  /** Computes posed vertex positions into this.positions (V x 3) and returns them. */
  update() {
    this._updateIdentity();
    const { V, J, E } = this;
    const n = V * 3;
    const bind = this._bind;
    bind.set(this._identityShape);
    for (let e = 0; e < E; e++) {
      const w = this.expression[e];
      if (Math.abs(w) < 1e-4) continue;
      const b = this.expressionBasis;
      const o = e * n;
      for (let k = 0; k < n; k++) bind[k] += w * b[o + k];
    }

    // Rotation matrices (row-major 3x3) per joint.
    const R = new Float32Array(J * 9);
    let posed = false;
    for (let j = 0; j < J; j++) {
      axisAngleToMatrix(this.rotations[j * 3], this.rotations[j * 3 + 1], this.rotations[j * 3 + 2], R, j * 9);
      if (this.rotations[j * 3] || this.rotations[j * 3 + 1] || this.rotations[j * 3 + 2]) posed = true;
    }

    // Pose correctives: features = (R - I) flattened, deltas = features · regressor.
    if (posed && this.correctives) {
      const F = J * 9;
      const reg = this.correctives;
      for (let f = 0; f < F; f++) {
        const r = f % 9;
        const feature = R[f] - (r === 0 || r === 4 || r === 8 ? 1 : 0);
        if (Math.abs(feature) < 1e-6) continue;
        const o = f * n;
        for (let k = 0; k < n; k++) bind[k] += feature * reg[o + k];
      }
    }

    // World transforms down the tree; root gets the global translation.
    const jp = this._joints;
    const world = new Float32Array(J * 12); // 3x4 per joint
    for (let j = 0; j < J; j++) {
      const p = this.parents[j];
      const tx = jp[j * 3] - (p >= 0 ? jp[p * 3] : -this.translation[0]);
      const ty = jp[j * 3 + 1] - (p >= 0 ? jp[p * 3 + 1] : -this.translation[1]);
      const tz = jp[j * 3 + 2] - (p >= 0 ? jp[p * 3 + 2] : -this.translation[2]);
      const local = [R[j * 9], R[j * 9 + 1], R[j * 9 + 2], tx, R[j * 9 + 3], R[j * 9 + 4], R[j * 9 + 5], ty, R[j * 9 + 6], R[j * 9 + 7], R[j * 9 + 8], tz];
      if (p < 0 || p === j) world.set(local, j * 12);
      else compose(world, p * 12, local, world, j * 12);
    }
    // Skinning matrices: [R_w | t_w - R_w * joint_bind].
    const skin = new Float32Array(J * 12);
    for (let j = 0; j < J; j++) {
      const w = j * 12;
      const x = jp[j * 3], y = jp[j * 3 + 1], z = jp[j * 3 + 2];
      for (let r = 0; r < 3; r++) {
        const a = world[w + r * 4], b = world[w + r * 4 + 1], c = world[w + r * 4 + 2];
        skin[w + r * 4] = a; skin[w + r * 4 + 1] = b; skin[w + r * 4 + 2] = c;
        skin[w + r * 4 + 3] = world[w + r * 4 + 3] - (a * x + b * y + c * z);
      }
    }
    const out = this.positions;
    const W = this.skinning;
    for (let v = 0; v < V; v++) {
      const x = bind[v * 3], y = bind[v * 3 + 1], z = bind[v * 3 + 2];
      let ox = 0, oy = 0, oz = 0;
      for (let j = 0; j < J; j++) {
        const w = W[j * V + v];
        if (!w) continue;
        const m = j * 12;
        ox += w * (skin[m] * x + skin[m + 1] * y + skin[m + 2] * z + skin[m + 3]);
        oy += w * (skin[m + 4] * x + skin[m + 5] * y + skin[m + 6] * z + skin[m + 7]);
        oz += w * (skin[m + 8] * x + skin[m + 9] * y + skin[m + 10] * z + skin[m + 11]);
      }
      out[v * 3] = ox; out[v * 3 + 1] = oy; out[v * 3 + 2] = oz;
    }
    return out;
  }

  /** Per-vertex RGB colours (0..1) for skin, eyes, teeth, gums and tongue. */
  vertexColors({ skin = [0.86, 0.68, 0.58], iris = [0.30, 0.42, 0.55], lips = null, hair = null } = {}) {
    const { V } = this;
    const T = this._identityShape; // current face shape, for the hairline
    const g = this.groups;
    const colors = new Float32Array(V * 3);
    const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    const lip = lips || mix(skin, [0.72, 0.36, 0.38], 0.45);
    for (let v = 0; v < V; v++) {
      let c = skin;
      const has = name => g[name] && g[name][v] > 0.5;
      // Short-cropped hair painted on the scalp: outside the face mask, above the ears.
      if (hair && has("skin_exterior") && !has("ears")) {
        const face = g.hockey_mask ? g.hockey_mask[v] : 0;
        const y = T[v * 3 + 1], z = T[v * 3 + 2];
        const up = Math.min(1, Math.max(0, (y - 0.262) / 0.03));
        const front = z > 0.07 ? Math.min(1, Math.max(0, (0.335 - y) / 0.02)) : 0; // keep the forehead clear
        const amount = up * (1 - face) * (1 - front);
        if (amount > 0) c = mix(skin, hair, Math.min(1, amount * 1.4));
      }
      if (has("upper_lip") || has("lower_lip")) c = mix(skin, lip, Math.max(g.upper_lip?.[v] || 0, g.lower_lip?.[v] || 0));
      if (has("mouth_sock")) c = [0.35, 0.12, 0.12];
      if (has("gums")) c = [0.78, 0.40, 0.42];
      if (has("teeth")) c = [0.93, 0.91, 0.84];
      if (has("tongue")) c = [0.78, 0.38, 0.40];
      if (has("scleras")) c = [0.94, 0.93, 0.90];
      if (has("irises")) c = iris;
      if (has("pupils")) c = [0.03, 0.03, 0.04];
      colors[v * 3] = c[0]; colors[v * 3 + 1] = c[1]; colors[v * 3 + 2] = c[2];
    }
    return colors;
  }
}

function axisAngleToMatrix(x, y, z, out, o) {
  const angle = Math.sqrt(Math.max(x * x + y * y + z * z, 1e-16));
  const ax = x / angle, ay = y / angle, az = z / angle;
  const s = Math.sin(angle), c = Math.cos(angle), t = 1 - c;
  out[o] = c + t * ax * ax;      out[o + 1] = t * ax * ay - s * az; out[o + 2] = t * ax * az + s * ay;
  out[o + 3] = t * ax * ay + s * az; out[o + 4] = c + t * ay * ay;  out[o + 5] = t * ay * az - s * ax;
  out[o + 6] = t * ax * az - s * ay; out[o + 7] = t * ay * az + s * ax; out[o + 8] = c + t * az * az;
}

// out[oo..] = A[ao..] * B (both 3x4 affine, row-major).
function compose(A, ao, B, out, oo) {
  const r = new Float32Array(12);
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 4; k++) {
      let v = A[ao + i * 4] * B[k] + A[ao + i * 4 + 1] * B[4 + k] + A[ao + i * 4 + 2] * B[8 + k];
      if (k === 3) v += A[ao + i * 4 + 3];
      r[i * 4 + k] = v;
    }
  }
  out.set(r, oo);
}

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------- expressions ---- */

/**
 * ARKit / MediaPipe face blendshape names → OpenXR (XR_ANDROID_face_tracking)
 * names used by the GNM OpenXR head. Left/right are the subject's own sides.
 */
export const ARKIT_TO_OPENXR = {
  browDownLeft: ["brow_lowerer_l"], browDownRight: ["brow_lowerer_r"],
  browInnerUp: ["inner_brow_raiser_l", "inner_brow_raiser_r"],
  browOuterUpLeft: ["outer_brow_raiser_l"], browOuterUpRight: ["outer_brow_raiser_r"],
  cheekPuff: ["cheek_puff_l", "cheek_puff_r"],
  cheekSquintLeft: ["cheek_raiser_l"], cheekSquintRight: ["cheek_raiser_r"],
  eyeBlinkLeft: ["eyes_closed_l"], eyeBlinkRight: ["eyes_closed_r"],
  eyeSquintLeft: ["lid_tightener_l"], eyeSquintRight: ["lid_tightener_r"],
  eyeWideLeft: ["upper_lid_raiser_l"], eyeWideRight: ["upper_lid_raiser_r"],
  eyeLookDownLeft: ["eyes_look_down_l"], eyeLookDownRight: ["eyes_look_down_r"],
  eyeLookUpLeft: ["eyes_look_up_l"], eyeLookUpRight: ["eyes_look_up_r"],
  // "In" is toward the nose: for the left eye that is looking right.
  eyeLookInLeft: ["eyes_look_right_l"], eyeLookOutLeft: ["eyes_look_left_l"],
  eyeLookInRight: ["eyes_look_left_r"], eyeLookOutRight: ["eyes_look_right_r"],
  jawOpen: ["jaw_drop"], jawLeft: ["jaw_sideways_left"], jawRight: ["jaw_sideways_right"], jawForward: ["jaw_thrust"],
  mouthClose: ["lips_toward"],
  mouthFunnel: ["lip_funneler_lb", "lip_funneler_lt", "lip_funneler_rb", "lip_funneler_rt"],
  mouthPucker: ["lip_pucker_l", "lip_pucker_r"],
  mouthLeft: ["mouth_left"], mouthRight: ["mouth_right"],
  mouthSmileLeft: ["lip_corner_puller_l"], mouthSmileRight: ["lip_corner_puller_r"],
  mouthFrownLeft: ["lip_corner_depressor_l"], mouthFrownRight: ["lip_corner_depressor_r"],
  mouthDimpleLeft: ["dimpler_l"], mouthDimpleRight: ["dimpler_r"],
  mouthStretchLeft: ["lip_stretcher_l"], mouthStretchRight: ["lip_stretcher_r"],
  mouthRollLower: ["lip_suck_lb", "lip_suck_rb"], mouthRollUpper: ["lip_suck_lt", "lip_suck_rt"],
  mouthShrugLower: ["chin_raiser_b"], mouthShrugUpper: ["chin_raiser_t"],
  mouthPressLeft: ["lip_pressor_l"], mouthPressRight: ["lip_pressor_r"],
  mouthLowerDownLeft: ["lower_lip_depressor_l"], mouthLowerDownRight: ["lower_lip_depressor_r"],
  mouthUpperUpLeft: ["upper_lip_raiser_l"], mouthUpperUpRight: ["upper_lip_raiser_r"],
  noseSneerLeft: ["nose_wrinkler_l"], noseSneerRight: ["nose_wrinkler_r"],
};

/**
 * Converts MediaPipe FaceLandmarker blendshape categories ([{categoryName, score}])
 * into OpenXR weights. MediaPipe labels sides as they appear in the (unmirrored)
 * image, so pass mirror=true for a selfie-style avatar that copies you.
 */
export function openxrFromARKit(categories, { mirror = false, gain = 1.15 } = {}) {
  const out = {};
  for (const { categoryName, score } of categories) {
    let name = categoryName;
    if (mirror) name = name.replace(/Left|Right/, s => (s === "Left" ? "Right" : "Left"));
    const targets = ARKIT_TO_OPENXR[name];
    if (!targets) continue;
    for (const t of targets) out[t] = Math.max(out[t] || 0, Math.min(1, score * gain));
  }
  return out;
}

/** Ready-made expressions (OpenXR weights) for game characters. */
export const EXPRESSIONS = {
  neutral: {},
  smile: { lip_corner_puller_l: 0.75, lip_corner_puller_r: 0.75, cheek_raiser_l: 0.45, cheek_raiser_r: 0.45, dimpler_l: 0.2, dimpler_r: 0.2 },
  grin: { lip_corner_puller_l: 1, lip_corner_puller_r: 1, cheek_raiser_l: 0.7, cheek_raiser_r: 0.7, jaw_drop: 0.18, upper_lip_raiser_l: 0.25, upper_lip_raiser_r: 0.25 },
  worried: { inner_brow_raiser_l: 0.85, inner_brow_raiser_r: 0.85, brow_lowerer_l: 0.25, brow_lowerer_r: 0.25, lip_stretcher_l: 0.45, lip_stretcher_r: 0.45, lip_pressor_l: 0.3, lip_pressor_r: 0.3 },
  focused: { brow_lowerer_l: 0.55, brow_lowerer_r: 0.55, lid_tightener_l: 0.4, lid_tightener_r: 0.4, lip_pressor_l: 0.35, lip_pressor_r: 0.35 },
  shocked: { upper_lid_raiser_l: 0.9, upper_lid_raiser_r: 0.9, inner_brow_raiser_l: 0.8, inner_brow_raiser_r: 0.8, outer_brow_raiser_l: 0.8, outer_brow_raiser_r: 0.8, jaw_drop: 0.55 },
  wince: { eyes_closed_l: 0.8, eyes_closed_r: 0.8, lid_tightener_l: 0.8, lid_tightener_r: 0.8, nose_wrinkler_l: 0.6, nose_wrinkler_r: 0.6, lip_stretcher_l: 0.7, lip_stretcher_r: 0.7, brow_lowerer_l: 0.7, brow_lowerer_r: 0.7 },
  confused: { inner_brow_raiser_l: 0.7, outer_brow_raiser_l: 0.6, brow_lowerer_r: 0.5, mouth_right: 0.35, lip_pressor_l: 0.3, lip_pressor_r: 0.3 },
  stern: { brow_lowerer_l: 0.35, brow_lowerer_r: 0.35, lip_pressor_l: 0.4, lip_pressor_r: 0.4, chin_raiser_b: 0.25 },
  oh: { jaw_drop: 0.4, lip_funneler_lb: 0.6, lip_funneler_lt: 0.6, lip_funneler_rb: 0.6, lip_funneler_rt: 0.6, upper_lid_raiser_l: 0.4, upper_lid_raiser_r: 0.4 },
};

/** Blends two weight maps: a + (b - a) * t. */
export function blendExpressions(a, b, t) {
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t;
  return out;
}

/**
 * A little life on top of any expression: blinks every few seconds and small
 * eye saccades. Call tick(seconds) each frame and merge the result.
 */
export class Liveliness {
  constructor(seed = 1) {
    this.rand = mulberry32(seed);
    this.nextBlink = 1 + this.rand() * 3;
    this.blink = 0;
    this.saccade = [0, 0];
    this.nextSaccade = 0.5;
    this.t = 0;
  }
  tick(dt) {
    this.t += dt;
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) { this.blink = 0.16; this.nextBlink = 2 + this.rand() * 4; }
    const closed = this.blink > 0 ? Math.sin((1 - this.blink / 0.16) * Math.PI) : 0;
    this.blink = Math.max(0, this.blink - dt);
    this.nextSaccade -= dt;
    if (this.nextSaccade <= 0) { this.saccade = [(this.rand() - 0.5) * 0.12, (this.rand() - 0.5) * 0.06]; this.nextSaccade = 0.6 + this.rand() * 1.8; }
    return { eyes_closed_l: closed, eyes_closed_r: closed, gaze: this.saccade };
  }
}

/* ------------------------------------------------------------- three ---- */

/**
 * Builds a Three.js Mesh for the head. Call refresh() after changing identity,
 * expression or rotations. Units are metres, y up, face looking down +z.
 * The corneas (eye_exteriors) are a separate glossy, nearly clear child mesh
 * so the irises show through.
 */
export function makeThreeHead(THREE, gnm, { skin, iris, hair, material } = {}) {
  gnm.update();
  const position = new THREE.BufferAttribute(new Float32Array(gnm.positions), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const cornea = gnm.groups.eye_exteriors;
  const body = [], shell = [];
  const t = gnm.triangles;
  for (let i = 0; i < t.length; i += 3) {
    const isCornea = cornea && cornea[t[i]] > 0.5 && cornea[t[i + 1]] > 0.5 && cornea[t[i + 2]] > 0.5;
    (isCornea ? shell : body).push(t[i], t[i + 1], t[i + 2]);
  }
  const colors = new THREE.BufferAttribute(linearColors(gnm.vertexColors({ skin, iris, hair })), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", colors);
  geometry.setIndex(body);
  geometry.computeVertexNormals();
  const mat = material || new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.68, sheen: 0.12, sheenRoughness: 0.8, sheenColor: 0xffd8c8 });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = "gnm-head";
  let shellGeometry = null;
  if (shell.length) {
    shellGeometry = new THREE.BufferGeometry();
    shellGeometry.setAttribute("position", position);
    shellGeometry.setIndex(shell);
    shellGeometry.computeVertexNormals();
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
    const eyes = new THREE.Mesh(shellGeometry, glass);
    eyes.name = "gnm-corneas";
    eyes.renderOrder = 1;
    mesh.add(eyes);
  }
  mesh.refresh = () => {
    gnm.update();
    position.array.set(gnm.positions);
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    if (shellGeometry) { shellGeometry.computeVertexNormals(); shellGeometry.computeBoundingSphere(); }
  };
  mesh.recolor = opts => {
    geometry.setAttribute("color", new THREE.BufferAttribute(linearColors(gnm.vertexColors(opts)), 3));
  };
  mesh.disposeAll = () => {
    geometry.dispose();
    shellGeometry?.dispose();
    mesh.traverse(m => m.material?.dispose());
  };
  return mesh;
}

/** sRGB (0..1) → linear, which is what Three.js expects for vertex colours. */
function linearColors(c) {
  const out = new Float32Array(c.length);
  for (let i = 0; i < c.length; i++) out[i] = c[i] <= 0.04045 ? c[i] / 12.92 : ((c[i] + 0.055) / 1.055) ** 2.4;
  return out;
}

/**
 * Turns a MediaPipe facialTransformationMatrix (column-major 4x4) into
 * GNM head-joint axis-angle (with optional mirroring for selfie view).
 */
export function headRotationFromMatrix(m, { mirror = false } = {}) {
  // Rotation part, row-major.
  let r00 = m[0], r01 = m[4], r02 = m[8], r10 = m[1], r11 = m[5], r12 = m[9], r20 = m[2], r21 = m[6], r22 = m[10];
  if (mirror) { r01 = -r01; r02 = -r02; r10 = -r10; r20 = -r20; }
  const angle = Math.acos(Math.max(-1, Math.min(1, (r00 + r11 + r22 - 1) / 2)));
  if (angle < 1e-5) return [0, 0, 0];
  const s = 2 * Math.sin(angle);
  return [((r21 - r12) / s) * angle, ((r02 - r20) / s) * angle, ((r10 - r01) / s) * angle];
}
