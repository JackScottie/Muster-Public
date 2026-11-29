// Builds a uniform (a catalog "build" spec) as a three.js Group dressed over the mannequin.
import * as THREE from "three";
import { Profile, Limb, Surface, gridGeometry, lerp, smooth, clamp, sePoint } from "./geometry.js";
import { TORSO, armLimb, legLimb, handLimb, SHOULDER, HEAD, HEAD_TOP } from "./mannequin.js";
import { Painter, camoCanvas, grain, rrect, text, badgeTexture, gray, canvas, rng } from "./textures.js";

const NECK_TOP = 1.515;
const FABRIC = {
  wool: { rough: 0.88, sheen: 0.75, sheenRough: 0.5, bump: 1.6 },
  twill: { rough: 0.9, sheen: 0.4, sheenRough: 0.6, bump: 1.8 },
  poly: { rough: 0.6, sheen: 0.3, sheenRough: 0.4, bump: 1.2 },
  knit: { rough: 0.85, sheen: 0.55, sheenRough: 0.6, bump: 1.2 },
};

// ───────────────────────── materials ─────────────────────────
export function cloth(color, fabric = "wool", tex = null, extra = {}) {
  const f = FABRIC[fabric] || FABRIC.wool;
  const base = new THREE.Color(color || "#888");
  const m = new THREE.MeshPhysicalMaterial({
    color: tex?.map ? 0xffffff : base,
    map: tex?.map || null,
    bumpMap: tex?.bump || null,
    bumpScale: f.bump,
    roughness: f.rough,
    sheen: f.sheen,
    sheenRoughness: f.sheenRough,
    sheenColor: base.clone().lerp(new THREE.Color(1, 1, 1), 0.3),
    side: THREE.DoubleSide,
    ...extra,
  });
  return m;
}
export function metal(kind = "gold") {
  const c = kind === "gold" ? "#c99a32" : kind === "silver" ? "#d3d8de" : kind;
  return new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.32, envMapIntensity: 0.8 });
}
export function leather(color, gloss = false) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: gloss ? 0.12 : 0.38, clearcoat: gloss ? 1 : 0.6, clearcoatRoughness: gloss ? 0.03 : 0.25, side: THREE.DoubleSide });
}
function camoMaterial(pattern, fabric = "twill") {
  const t = new THREE.CanvasTexture(camoCanvas(pattern));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.42, 1 / 0.42);
  t.anisotropy = 8;
  return cloth("#9a8f70", fabric, { map: t });
}

// ───────────────────────── shared helpers ─────────────────────────
function perimeter(profile, y) {
  let s = 0, prev = null;
  for (let i = 0; i <= 64; i++) {
    const p = profile.point(i / 64, y);
    if (prev) s += p.distanceTo(prev);
    prev = p;
  }
  return s;
}
const bumpAt = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  return m;
}

/** Garment torso profile. kind controls ease and hem. */
function topProfile(kind, hem) {
  const ease = {
    coat: (y) => 0.017 + 0.010 * bumpAt(y, 1.01, 0.07) + 0.016 * bumpAt(y, 0.9, 0.08) + (y < 0.9 ? (0.9 - y) * 0.05 : 0),
    choker: (y) => 0.015 + 0.008 * bumpAt(y, 1.01, 0.07) + 0.016 * bumpAt(y, 0.9, 0.08),
    blouse: (y) => 0.024 + 0.022 * bumpAt(y, 1.02, 0.1),
    jumper: (y) => 0.014 + 0.006 * bumpAt(y, 1.12, 0.1),
    shirt: (y) => (y < 1.035 ? 0.007 : 0.010 + 0.010 * bumpAt(y, 1.09, 0.06)),
    tee: (y) => 0.008 + 0.008 * bumpAt(y, 1.03, 0.08) + 0.012 * bumpAt(y, 0.9, 0.06),
  }[kind];
  const secs = TORSO.s.filter((s) => s.y >= 0.86).map((s) => ({ ...s, rx: s.rx + ease(s.y), rz: s.rz + ease(s.y) }));
  if (hem < 0.86) {
    const flare = kind === "coat" || kind === "choker" ? 0.016 : kind === "jumper" ? 0.006 : 0.022;
    secs.unshift({ y: (hem + 0.86) / 2, rx: 0.165 + ease(0.86) + flare * 0.5, rz: 0.110 + ease(0.86) + flare * 0.4, p: 2.4, cz: -0.006 });
    secs.unshift({ y: hem, rx: 0.165 + ease(0.86) + flare, rz: 0.110 + ease(0.86) + flare * 0.7, p: 2.4, cz: -0.006 });
  }
  return new Profile(secs);
}

/** Ribbon rack texture: rows of three. */
const RIBBONS = [
  ["#b4161b", "#f0c419", "#1d3f8f", "#ffffff", "#b4161b"],
  ["#1d3f8f", "#f0c419", "#b4161b", "#f0c419", "#1d3f8f"],
  ["#c41e3a", "#ffffff", "#c41e3a", "#ffffff", "#c41e3a"],
  ["#006a4e", "#f0c419", "#006a4e", "#f0c419", "#006a4e"],
  ["#5d3a1a", "#f0c419", "#1d3f8f", "#ffffff", "#c41e3a", "#5d3a1a"],
  ["#1d3f8f", "#ffffff", "#c41e3a", "#ffffff", "#1d3f8f"],
  ["#f0c419", "#1d3f8f", "#f0c419"],
  ["#8a1538", "#ffffff", "#8a1538"],
  ["#26408b", "#c8102e", "#ffffff", "#c8102e", "#26408b"],
];
function ribbonTexture(n, seed = 1) {
  const cols = 3, rows = Math.ceil(n / cols);
  const rw = 0.035, rh = 0.0095;
  const r = rng(seed);
  return badgeTexture(rw * cols, rh * rows, (ctx) => {
    let k = 0;
    for (let row = 0; row < rows; row++) {
      const inRow = Math.min(cols, n - row * cols);
      for (let i = 0; i < inRow; i++) {
        const stripes = RIBBONS[Math.floor(r() * RIBBONS.length + k++) % RIBBONS.length];
        const x0 = -rw * cols / 2 + (cols - inRow) * rw / 2 + i * rw;
        const y0 = rh * rows / 2 - (row + 1) * rh;
        const sw = rw / stripes.length;
        stripes.forEach((c, j) => { ctx.fillStyle = c; ctx.fillRect(x0 + j * sw, y0, sw + 0.0002, rh); });
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 0.0005;
        ctx.strokeRect(x0, y0, rw, rh);
      }
    }
  }, 6000);
}

function nameTexture(name, bg = "#0c0c0c", fg = "#f4f4f4", w = 0.075, h = 0.019) {
  return badgeTexture(w, h, (ctx) => {
    ctx.fillStyle = bg; rrect(ctx, -w / 2, -h / 2, w, h, 0.002); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 0.0006; ctx.stroke();
    text(ctx, name, 0, 0, h * 0.62, { color: fg, weight: 700 });
  }, 8000);
}

// ───────────────────────── rank and insignia painters ─────────────────────────
function drawChevrons(ctx, n, { w = 0.075, th = 0.0085, gap = 0.0035, rise = 0.03, down = false, fg, bg, rockers = 0 }) {
  const dir = down ? -1 : 1;
  const strokeV = (y, color, width) => {
    ctx.beginPath();
    ctx.moveTo(-w / 2, y - rise * dir);
    ctx.lineTo(0, y);
    ctx.lineTo(w / 2, y - rise * dir);
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineCap = "butt"; ctx.lineJoin = "miter"; ctx.stroke();
  };
  for (let i = 0; i < n; i++) {
    const y = -i * (th + gap) * dir;
    if (bg) strokeV(y, bg, th + gap * 1.2);
  }
  for (let i = 0; i < n; i++) strokeV(-i * (th + gap) * dir, fg, th);
  for (let i = 0; i < rockers; i++) {
    const y = -(n * (th + gap) + rise + i * (th + gap)) * dir;
    ctx.beginPath(); ctx.ellipse(0, y + rise * 0.6, w / 2, rise * 0.7, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.lineWidth = th; ctx.strokeStyle = fg; ctx.stroke();
  }
}
function drawStar(ctx, x, y, r, color, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * 0.42 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function drawEagle(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.25);
  ctx.quadraticCurveTo(x - s * 0.6, y + s * 0.6, x - s, y + s * 0.15);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 0.15, x - s * 0.15, y - s * 0.15);
  ctx.lineTo(x, y - s * 0.45);
  ctx.lineTo(x + s * 0.15, y - s * 0.15);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.15, x + s, y + s * 0.15);
  ctx.quadraticCurveTo(x + s * 0.6, y + s * 0.6, x, y + s * 0.25);
  ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + s * 0.35, s * 0.12, 0, Math.PI * 2); ctx.fill();
}
function drawFlag(ctx, w, h, subdued) {
  const red = subdued ? "#6e5a40" : "#b22234", white = subdued ? "#bfb08a" : "#f4f4f4", blue = subdued ? "#4a3e2e" : "#3c3b6e";
  ctx.fillStyle = white; ctx.fillRect(-w / 2, -h / 2, w, h);
  for (let i = 0; i < 13; i += 2) { ctx.fillStyle = red; ctx.fillRect(-w / 2, h / 2 - (i + 1) * h / 13, w, h / 13); }
  // reversed field: the canton sits at the upper right on the right sleeve
  ctx.fillStyle = blue; ctx.fillRect(w / 2 - w * 0.4, h / 2 - h * 7 / 13, w * 0.4, h * 7 / 13);
  ctx.fillStyle = white;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { ctx.beginPath(); ctx.arc(w / 2 - w * 0.4 + (c + 0.5) * w * 0.08, h / 2 - (r + 0.5) * h * 7 / 13 / 4, h * 0.018, 0, 7); ctx.fill(); }
}
function drawEGA(ctx, s, color) {
  // A simple globe-and-anchor mark (not the official emblem artwork).
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * 0.08;
  ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.18, s * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.42, 0); ctx.lineTo(s * 0.42, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -s * 0.62); ctx.lineTo(0, s * 0.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -s * 0.38, s * 0.28, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  drawEagle(ctx, 0, s * 0.62, s * 0.38, color);
}
function drawRankTab(ctx, kind, w, h) {
  // Centre-chest rank tab (OCP / NWU / ODU)
  const subdued = { "chevron3": "#2a2a22", "af-ssgt": "#5a3b26", "sf-sgt": "#1f2e57", "navy-po2": "#1d1f19", "cg-po2": "#111" }[kind] || "#222";
  if (kind === "chevron3") drawChevrons(ctx, 3, { w: w * 0.7, th: h * 0.12, gap: h * 0.06, rise: h * 0.28, fg: subdued });
  else if (kind === "af-ssgt" || kind === "sf-sgt") { drawChevrons(ctx, 3, { w: w * 0.7, th: h * 0.1, gap: h * 0.05, rise: h * 0.26, fg: subdued }); drawStar(ctx, 0, -h * 0.32, h * 0.12, subdued); }
  else { drawEagle(ctx, 0, h * 0.18, w * 0.3, subdued); drawChevrons(ctx, 2, { w: w * 0.6, th: h * 0.1, gap: h * 0.06, rise: h * 0.2, fg: subdued, down: true }); }
}

// ───────────────────────── the builder ─────────────────────────
export function buildOutfit(spec, { name = "Uniform" } = {}) {
  const b = spec.build;
  const root = new THREE.Group();
  root.name = "outfit";
  const hide = new Set(); // mannequin parts fully covered
  const add = (m) => (root.add(m), m);

  if (b.top) buildTop(root, b.top, b.sleeve || {}, spec, hide);
  if (b.bottom) buildBottom(root, b.bottom, b.top, hide);
  if (b.feet) buildFeet(root, b.feet);
  if (b.cover) buildCover(root, b.cover);
  if (b.gloves) {
    const gm = cloth(b.gloves, "knit");
    for (const s of [1, -1]) {
      add(mesh(handLimb(s).geometry(0, 1, { uSeg: 32, vSeg: 24, offset: 0.004 }), gm));
      const th = new Limb([[0.250 * s, 0.86, 0.045], [0.243 * s, 0.81, 0.062], [0.240 * s, 0.775, 0.066]],
        [{ t: 0, rx: 0.017, rz: 0.019 }, { t: 0.7, rx: 0.014, rz: 0.014 }, { t: 1, rx: 0.006, rz: 0.006 }]);
      add(mesh(th.geometry(0, 1, { uSeg: 20, vSeg: 12 }), gm));
      add(mesh(new Limb([[0.257 * s, 0.90, 0.022], [0.258 * s, 0.86, 0.024]], [{ t: 0, rx: 0.034, rz: 0.03 }, { t: 1, rx: 0.031, rz: 0.028 }]).geometry(0, 1, { uSeg: 32, vSeg: 4 }), gm));
    }
  }
  root.userData.hide = hide;
  return root;
}

// ───────────────────────── tops ─────────────────────────
function buildTop(root, top, sleeve, spec, hide) {
  const kind = top.type;
  const hem = top.hem ?? { coat: 0.75, choker: 0.76, blouse: 0.80, jumper: 0.81, shirt: 0.96, tee: 0.845 }[kind];
  const prof = topProfile(kind, hem);
  const C = perimeter(prof, 1.25);
  const U = (xm) => 0.5 + xm / C;
  const surf = new Surface((u, y) => prof.point(u, y));
  const fabric = top.fabric || "wool";
  const baseColor = top.color || "#777";

  // ---- paint the torso panel ----
  const P = new Painter({ w: 2048, h: 1024, yA: hem, yB: NECK_TOP, metersW: C, metersH: NECK_TOP - hem });
  if (top.pattern) P.fillPattern(camoCanvas(top.pattern), 0.42);
  else { P.fill(baseColor); grain(P.c, P.w, P.h, fabric, 1); }
  const seam = { width: 0.0025, color: "rgba(0,0,0,0.28)", bump: 70 };
  const stitch = { width: 0.0012, color: "rgba(0,0,0,0.25)", bump: 90, dash: [0.004, 0.003] };
  // side and back seams
  for (const u of [0.25, 0.75]) P.lineUV([[u, hem], [u, 1.39]], seam);
  P.lineUV([[0.0005, hem], [0.0005, 1.485]], seam);
  P.lineUV([[0.9995, hem], [0.9995, 1.485]], seam);

  const extra = []; // meshes to add after the torso
  const mat = cloth(baseColor, fabric, null);
  const plain = top.pattern ? camoMaterial(top.pattern, fabric) : cloth(baseColor, fabric);
  const uvC = [C, 1];

  // ---------- coats ----------
  if (kind === "coat") {
    const dbl = top.closure === "double", diag = top.closure === "diagonal";
    const yv = dbl ? 1.22 : diag ? 1.40 : (top.buttons?.count === 3 ? 1.20 : 1.235);
    const edge = dbl ? -0.075 : diag ? 0 : -0.016;
    // the visible shirt and tie in the V
    if (!diag) {
      P.polyUV([[U(-0.06), NECK_TOP], [U(0.06), NECK_TOP], [U(0.0), yv]], top.shirt || "#eee", 110);
    }
    // front edge
    if (diag) {
      // diagonal closure runs from the left hip up to the right shoulder/neck
      P.lineUV([[U(0.02), hem], [U(0.03), 1.0], [U(-0.06), 1.40], [U(-0.05), NECK_TOP]], { width: 0.004, color: "rgba(0,0,0,0.45)", bump: 50 });
      P.lineUV([[U(0.026), hem + 0.01], [U(0.036), 1.0], [U(-0.054), 1.40]], stitch);
    } else {
      P.lineUV([[U(edge), yv], [U(edge), hem + 0.05], [U(edge - 0.04), hem]], { width: 0.004, color: "rgba(0,0,0,0.45)", bump: 50 });
      P.lineUV([[U(edge + 0.006), yv - 0.01], [U(edge + 0.006), hem + 0.05]], stitch);
    }
    // darts / front panel seams
    for (const s of [1, -1]) P.lineUV([[U(s * 0.11), hem + 0.12], [U(s * 0.11), 1.19]], { ...seam, width: 0.0018 });
    // lapels (3D)
    if (top.lapels && top.lapels !== "none") {
      for (const s of [1, -1]) {
        const peak = top.lapels === "peak";
        const xs = (x) => U(s * x);
        const tip = peak
          ? [[xs(0.112), 1.385], [xs(0.124), 1.418], [xs(0.098), 1.402], [xs(0.082), 1.41]]
          : [[xs(0.106), 1.378], [xs(0.09), 1.398], [xs(0.097), 1.414]];
        const inner = dbl ? xs(0.02) : s > 0 ? U(0.004) : U(edge);
        const poly = [[inner, yv], [xs(dbl ? 0.085 : 0.075), yv + 0.06], ...tip, [xs(0.068), 1.452], [xs(0.046), NECK_TOP - 0.008]];
        const g = surf.patch(poly, { offFn: (u, y) => 0.005 + 0.004 * smooth((y - yv) / (NECK_TOP - yv)), res: 64, uvScale: uvC });
        extra.push(mesh(g, plain, "lapel"));
        // roll line shadow on the panel
        P.lineUV([[xs(0.046), NECK_TOP - 0.008], [inner, yv]], { width: 0.006, color: "rgba(0,0,0,0.28)", bump: 60 });
      }
    }
    // collar around the back of the neck
    const collarTopOff = (v) => 0.006 + 0.018 * v;
    if (top.standCollar) {
      extra.push(mesh(surf.band(0.5 + 0.05, 1.5 - 0.05, 1.48, 1.55, (v) => 0.007 + 0.004 * v, 96, 6), plain, "collar"));
    } else {
      extra.push(mesh(surf.band(0.5 + 0.052, 1.5 - 0.052, 1.452, 1.535, collarTopOff, 96, 8), plain, "collar"));
    }
    // shirt collar peeking above
    if (top.shirt) extra.push(mesh(surf.band(0.5 + 0.014, 1.5 - 0.014, 1.512, 1.552, 0.0, 96, 4), cloth(top.shirt, "poly"), "shirtcollar"));
    // buttons
    const bmat = metal(top.buttons?.metal || "gold");
    const btn = (u, y, r = 0.0085, off = 0.003) => {
      const g = new THREE.SphereGeometry(r, 20, 12);
      g.scale(1, 1, 0.42);
      const m = mesh(g, bmat, "button");
      m.position.copy(surf.point(u, y, off));
      m.quaternion.copy(surf.quat(u, y));
      extra.push(m);
    };
    const nb = top.buttons?.count || 4;
    if (dbl) {
      for (let i = 0; i < 3; i++) for (const s of [1, -1]) btn(U(s * 0.058), lerp(yv - 0.02, 0.88, i / 2));
    } else if (diag) {
      for (let i = 0; i < nb; i++) { const k = i / (nb - 1); btn(U(lerp(0.045, -0.05, k)), lerp(0.93, 1.39, k), 0.008); }
    } else {
      for (let i = 0; i < nb; i++) btn(U(0), lerp(yv - 0.02, hem + 0.17, i / (nb - 1)));
    }
    // pockets
    const pk = top.pockets || {};
    if (pk.chest && pk.chest !== "welt") {
      for (const s of [1, -1]) {
        const cu = U(s * 0.085), w = 0.105 / C;
        const yTop = 1.315, yBot = 1.18;
        if (pk.chest === "pleated") P.lineUV([[cu, yBot + 0.01], [cu, yTop]], { width: 0.002, color: "rgba(0,0,0,0.3)", bump: 70 });
        P.polyUV([[cu - w / 2, yBot], [cu + w / 2, yBot], [cu + w / 2, yTop], [cu - w / 2, yTop]], null, null, { width: 0.002, color: "rgba(0,0,0,0.3)", bump: 75 });
        P.polyUV([[cu - w / 2 + 0.002, yBot + 0.002], [cu + w / 2 - 0.002, yBot + 0.002], [cu + w / 2 - 0.002, yTop], [cu - w / 2 + 0.002, yTop]], null, 150);
        const pointed = pk.chest === "flap-pointed";
        const flap = pointed
          ? [[cu - w / 2 - 0.002, yTop + 0.005], [cu + w / 2 + 0.002, yTop + 0.005], [cu + w / 2 + 0.002, yTop - 0.025], [cu, yTop - 0.04], [cu - w / 2 - 0.002, yTop - 0.025]]
          : [[cu - w / 2 - 0.002, yTop + 0.005], [cu + w / 2 + 0.002, yTop + 0.005], [cu + w / 2 + 0.002, yTop - 0.034], [cu - w / 2 - 0.002, yTop - 0.034]];
        extra.push(mesh(surf.patch(flap, { off: 0.006, res: 40, uvScale: uvC }), plain, "flap"));
        btn(cu, yTop - (pointed ? 0.028 : 0.022), 0.0065, 0.009);
      }
    } else if (pk.chest === "welt") {
      const cu = U(0.09), w = 0.09 / C;
      extra.push(mesh(surf.patch([[cu - w / 2, 1.30], [cu + w / 2, 1.31], [cu + w / 2, 1.322], [cu - w / 2, 1.312]], { off: 0.005, res: 24, uvScale: uvC }), plain, "welt"));
    }
    if (pk.lower) {
      for (const s of [1, -1]) {
        const cu = U(s * 0.105), w = 0.15 / C;
        const yTop = hem + 0.215, yBot = hem + 0.03;
        if (pk.lower === "bellows") {
          P.polyUV([[cu - w / 2, yBot], [cu + w / 2, yBot], [cu + w / 2, yTop], [cu - w / 2, yTop]], null, 160, { width: 0.002, color: "rgba(0,0,0,0.3)", bump: 75 });
        }
        if (pk.lower === "welt") {
          extra.push(mesh(surf.patch([[cu - w / 2, yTop - 0.005], [cu + w / 2, yTop - 0.005], [cu + w / 2, yTop + 0.008], [cu - w / 2, yTop + 0.008]], { off: 0.005, res: 32, uvScale: uvC }), plain, "welt"));
        } else {
          extra.push(mesh(surf.patch([[cu - w / 2 - 0.002, yTop + 0.006], [cu + w / 2 + 0.002, yTop + 0.006], [cu + w / 2 + 0.002, yTop - 0.05], [cu - w / 2 - 0.002, yTop - 0.05]], { off: 0.0065, res: 40, uvScale: uvC }), plain, "flap"));
          if (pk.lower !== "flap" || top.belt) btn(cu, yTop - 0.03, 0.0065, 0.009);
        }
      }
    }
    // belt
    if (top.belt) {
      const by = 1.0, bw = top.belt.width || 0.045;
      extra.push(mesh(surf.band(0, 1, by - bw / 2, by + bw / 2, 0.006, 128, 3), cloth(top.belt.color, "wool"), "belt"));
      const bk = mesh(new THREE.BoxGeometry(0.04, bw * 1.1, 0.006), metal(top.belt.buckle), "buckle");
      bk.position.copy(surf.point(U(0.01), by, 0.01));
      bk.quaternion.copy(surf.quat(U(0.01), by));
      extra.push(bk);
    }
    addChestInsignia(top, surf, U, C, extra, P, 1.338);
    if (top.collarDisks) {
      for (const s of [1, -1]) {
        const g = new THREE.CylinderGeometry(0.0115, 0.0115, 0.002, 28);
        g.rotateX(Math.PI / 2);
        const m = mesh(g, metal(top.collarDisks), "disk");
        const u = U(s * 0.082), y = 1.392;
        m.position.copy(surf.point(u, y, 0.012));
        m.quaternion.copy(surf.quat(u, y));
        extra.push(m);
      }
    }
    if (top.collarEmblem) {
      for (const s of [1, -1]) {
        const g = new THREE.SphereGeometry(0.009, 16, 10); g.scale(1, 1, 0.3);
        const m = mesh(g, top.collarEmblem.startsWith("#") ? new THREE.MeshStandardMaterial({ color: top.collarEmblem, roughness: 0.5, metalness: 0.4 }) : metal(top.collarEmblem));
        const u = U(s * 0.072), y = 1.36;
        m.position.copy(surf.point(u, y, 0.013)); m.quaternion.copy(surf.quat(u, y));
        extra.push(m);
      }
    }
    if (top.epaulets) addShoulderStraps(extra, plain, null, top.buttons?.metal || "gold");
    if (top.tie && !diag) extra.push(...tieMeshes(surf, U, yv, top.tie));
    if (diag && top.tie) {
      // small knot of the tie visible in the stand collar
      P.polyUV([[U(-0.012), NECK_TOP], [U(0.012), NECK_TOP], [U(0.008), NECK_TOP - 0.025], [U(-0.008), NECK_TOP - 0.025]], top.tie, 140);
    }
  }

  // ---------- standing-collar dress coats (Marine blues, choker whites) ----------
  if (kind === "choker") {
    P.lineUV([[U(0), hem], [U(0), NECK_TOP]], { width: 0.0035, color: "rgba(0,0,0,0.45)", bump: 50 });
    if (top.piping) {
      P.lineUV([[U(0.004), hem], [U(0.004), NECK_TOP]], { width: 0.004, color: top.piping, bump: 150 });
      P.lineUV([[0, hem + 0.002], [1, hem + 0.002]], { width: 0.004, color: top.piping, bump: 150 });
    }
    for (const s of [1, -1]) P.lineUV([[U(s * 0.11), hem + 0.1], [U(s * 0.11), 1.2]], { ...seam, width: 0.0018 });
    const bmat = metal(top.buttons?.metal || "gold");
    const nb = top.buttons?.count || 5;
    for (let i = 0; i < nb; i++) {
      const y = lerp(1.455, top.belt ? 0.88 : 0.94, i / (nb - 1));
      if (top.belt && Math.abs(y - 1.0) < 0.035) continue;
      const g = new THREE.SphereGeometry(0.0085, 20, 12); g.scale(1, 1, 0.45);
      const m = mesh(g, bmat, "button");
      m.position.copy(surf.point(U(0.006), y, 0.003)); m.quaternion.copy(surf.quat(U(0.006), y));
      extra.push(m);
    }
    // standing collar with optional piping at the top edge
    const collar = mesh(surf.band(0.5 + 0.008, 1.5 - 0.008, 1.485, 1.565, (v) => 0.006 + 0.002 * v, 128, 6), plain, "collar");
    extra.push(collar);
    if (top.piping) extra.push(mesh(surf.band(0.5 + 0.008, 1.5 - 0.008, 1.558, 1.566, 0.0085, 128, 1), cloth(top.piping, "wool"), "piping"));
    const pk = top.pockets || {};
    if (pk.chest) {
      for (const s of [1, -1]) {
        const cu = U(s * 0.088), w = 0.1 / C, yTop = 1.32;
        const pointed = pk.chest === "flap-pointed";
        const flap = pointed
          ? [[cu - w / 2, yTop], [cu + w / 2, yTop], [cu + w / 2, yTop - 0.025], [cu, yTop - 0.042], [cu - w / 2, yTop - 0.025]]
          : [[cu - w / 2, yTop], [cu + w / 2, yTop], [cu + w / 2, yTop - 0.032], [cu - w / 2, yTop - 0.032]];
        extra.push(mesh(surf.patch(flap, { off: 0.006, res: 36, uvScale: uvC }), plain, "flap"));
        if (top.piping) P.polyUV(flap, null, null, { width: 0.003, color: top.piping, bump: 140 });
        const g = new THREE.SphereGeometry(0.0065, 16, 10); g.scale(1, 1, 0.45);
        const m = mesh(g, bmat); m.position.copy(surf.point(cu, yTop - 0.024, 0.008)); m.quaternion.copy(surf.quat(cu, yTop - 0.024)); extra.push(m);
      }
    }
    if (pk.lower) for (const s of [1, -1]) {
      const cu = U(s * 0.105), w = 0.15 / C, yTop = hem + 0.2;
      extra.push(mesh(surf.patch([[cu - w / 2, yTop], [cu + w / 2, yTop], [cu + w / 2, yTop - 0.05], [cu - w / 2, yTop - 0.05]], { off: 0.006, res: 36, uvScale: uvC }), plain, "flap"));
    }
    if (top.belt) {
      const by = 1.0, bw = top.belt.width || 0.05;
      extra.push(mesh(surf.band(0, 1, by - bw / 2, by + bw / 2, 0.006, 128, 3), cloth(top.belt.color, "twill"), "belt"));
      const bk = mesh(new THREE.BoxGeometry(0.058, bw * 1.1, 0.007), metal(top.belt.buckle), "buckle");
      bk.position.copy(surf.point(U(0), by, 0.011)); bk.quaternion.copy(surf.quat(U(0), by));
      extra.push(bk);
    }
    if (top.collarEmblem) for (const s of [1, -1]) {
      const g = new THREE.SphereGeometry(0.0095, 16, 10); g.scale(1, 1, 0.35);
      const m = mesh(g, metal(top.collarEmblem));
      const u = U(s * 0.05), y = 1.525;
      m.position.copy(surf.point(u, y, 0.012)); m.quaternion.copy(surf.quat(u, y)); extra.push(m);
    }
    addChestInsignia(top, surf, U, C, extra, P, 1.36);
    if (top.shoulderBoards) addShoulderStraps(extra, cloth(top.shoulderBoards.color, "wool"), top.shoulderBoards, "gold");
  }

  // ---------- the Navy enlisted jumper ----------
  if (kind === "jumper") {
    const yv = 1.235;
    P.polyUV([[U(-0.075), NECK_TOP], [U(0.075), NECK_TOP], [U(0), yv]], "#0b0f1c", 100);
    P.polyUV([[U(-0.05), NECK_TOP], [U(0.05), NECK_TOP], [U(0), NECK_TOP - 0.03]], "#f2f2f2", 120); // undershirt
    // hem band
    P.lineUV([[0, hem + 0.03], [1, hem + 0.03]], { ...seam, width: 0.002 });
    extra.push(...jumperCollar(surf, U, C, yv, top));
    addChestInsignia({ ...top, nameplate: false, badge: null }, surf, U, C, extra, P, 1.30);
  }

  // ---------- shirts ----------
  if (kind === "shirt") {
    P.lineUV([[U(0.012), hem], [U(0.012), 1.445]], stitch);
    P.lineUV([[U(-0.012), hem], [U(-0.012), 1.445]], stitch);
    // open collar shows the undershirt; a closed collar takes a tie
    if (!top.tie) P.polyUV([[U(-0.045), NECK_TOP], [U(0.045), NECK_TOP], [U(0.0), 1.445]], "#f0f0ee", 110);
    else extra.push(...tieMeshes(surf, U, 1.1, top.tie));
    const bmat = new THREE.MeshStandardMaterial({ color: new THREE.Color(baseColor).multiplyScalar(0.85), roughness: 0.4 });
    for (let i = 0; i < 5; i++) {
      const y = lerp(1.40, 1.0, i / 4);
      const g = new THREE.CylinderGeometry(0.0055, 0.0055, 0.002, 16); g.rotateX(Math.PI / 2);
      const m = mesh(g, bmat); m.position.copy(surf.point(U(0), y, 0.003)); m.quaternion.copy(surf.quat(U(0), y)); extra.push(m);
    }
    // collar: band behind the neck + two collar points
    extra.push(mesh(surf.band(0.5 + 0.05, 1.5 - 0.05, 1.46, 1.545, (v) => 0.005 + 0.012 * v, 96, 6), plain, "collar"));
    for (const s of [1, -1]) {
      const xs = (x) => U(s * x);
      extra.push(mesh(surf.patch([[xs(0.045), NECK_TOP + 0.005], [xs(0.008), 1.447], [xs(0.06), 1.42], [xs(0.088), 1.475], [xs(0.07), NECK_TOP]], { off: 0.006, res: 40, uvScale: uvC }), plain, "collarpoint"));
    }
    if (top.pockets) for (const s of [1, -1]) {
      const cu = U(s * 0.088), w = 0.11 / C, yTop = 1.325, yBot = 1.2;
      P.polyUV([[cu - w / 2, yBot], [cu + w / 2, yBot], [cu + w / 2, yTop], [cu - w / 2, yTop]], null, 150, { width: 0.0015, color: "rgba(0,0,0,0.25)", bump: 80 });
      extra.push(mesh(surf.patch([[cu - w / 2, yTop + 0.004], [cu + w / 2, yTop + 0.004], [cu + w / 2, yTop - 0.026], [cu, yTop - 0.034], [cu - w / 2, yTop - 0.026]], { off: 0.005, res: 32, uvScale: uvC }), plain, "flap"));
      const g = new THREE.CylinderGeometry(0.005, 0.005, 0.002, 16); g.rotateX(Math.PI / 2);
      const m = mesh(g, bmat); m.position.copy(surf.point(cu, yTop - 0.022, 0.008)); m.quaternion.copy(surf.quat(cu, yTop - 0.022)); extra.push(m);
    }
    if (top.epaulets) addShoulderStraps(extra, plain, null, null);
    if (top.collarRank) for (const s of [1, -1]) {
      const u = U(s * 0.05), y = 1.46;
      const m = mesh(new THREE.BoxGeometry(0.014, 0.012, 0.002), metal(top.collarRank.startsWith("cg") ? "gold" : "silver"));
      m.position.copy(surf.point(u, y, 0.011)); m.quaternion.copy(surf.quat(u, y)); extra.push(m);
    }
    addChestInsignia({ ...top, badge: null }, surf, U, C, extra, P, 1.35);
  }

  // ---------- field blouses ----------
  if (kind === "blouse") {
    P.lineUV([[U(0.0), hem], [U(0.0), NECK_TOP]], { width: 0.004, color: "rgba(0,0,0,0.35)", bump: 50 });
    P.lineUV([[U(0.018), hem], [U(0.018), 1.46]], stitch);
    P.lineUV([[U(-0.018), hem], [U(-0.018), 1.46]], stitch);
    P.lineUV([[0, hem + 0.012], [1, hem + 0.012]], stitch);
    // chest pockets: slanted (OCP style) or square with flap (MARPAT / ODU)
    const slanted = top.pattern === "ocp";
    for (const s of [1, -1]) {
      const cu = U(s * 0.09), w = 0.12 / C, yTop = 1.315, yBot = 1.15;
      if (slanted) {
        P.lineUV([[U(s * 0.03), yTop], [U(s * 0.15), yTop - 0.03]], { width: 0.0025, color: "rgba(0,0,0,0.3)", bump: 70 });
        P.polyUV([[U(s * 0.03), yTop], [U(s * 0.15), yTop - 0.03], [U(s * 0.15), yBot], [U(s * 0.03), yBot]], null, 150, { width: 0.0015, color: "rgba(0,0,0,0.22)", bump: 85 });
      } else {
        P.polyUV([[cu - w / 2, yBot], [cu + w / 2, yBot], [cu + w / 2, yTop], [cu - w / 2, yTop]], null, 150, { width: 0.0015, color: "rgba(0,0,0,0.25)", bump: 80 });
        extra.push(mesh(surf.patch([[cu - w / 2 - 0.002, yTop + 0.005], [cu + w / 2 + 0.002, yTop + 0.005], [cu + w / 2 + 0.002, yTop - 0.032], [cu - w / 2 - 0.002, yTop - 0.032]], { off: 0.006, res: 36, uvScale: uvC }), plain, "flap"));
      }
    }
    // tapes and rank tab
    if (top.tapes) {
      for (const [s, label] of [[1, top.tapes.left], [-1, top.tapes.right]]) {
        const w = 0.11, h = 0.025, u = U(s * 0.09), y = 1.345;
        const g = surf.patch([[u - w / 2 / C, y - h / 2], [u + w / 2 / C, y - h / 2], [u + w / 2 / C, y + h / 2], [u - w / 2 / C, y + h / 2]], { off: 0.006, res: 30 });
        const t = badgeTexture(w, h, (ctx) => {
          if (top.pattern) { ctx.fillStyle = top.tapes.color; ctx.fillRect(-w / 2, -h / 2, w, h); }
          else { ctx.fillStyle = top.tapes.color; ctx.fillRect(-w / 2, -h / 2, w, h); }
          ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 0.0008; ctx.strokeRect(-w / 2, -h / 2, w, h);
          text(ctx, label, 0, 0, h * 0.5, { color: top.tapes.text, weight: 800 });
        }, 6000);
        extra.push(mesh(g, cloth("#fff", "twill", { map: t }), "tape"));
      }
    }
    if (top.rankTab) {
      const w = 0.045, h = 0.065, u = U(0), y = 1.27;
      const g = surf.patch([[u - w / 2 / C, y - h / 2], [u + w / 2 / C, y - h / 2], [u + w / 2 / C, y + h / 2], [u - w / 2 / C, y + h / 2]], { off: 0.008, res: 24 });
      const tabColor = top.pattern ? "#b3a47f" : "#1d2638";
      const t = badgeTexture(w, h, (ctx) => {
        ctx.fillStyle = tabColor; ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 0.0008; ctx.strokeRect(-w / 2, -h / 2, w, h);
        drawRankTab(ctx, top.rankTab, w, h);
      }, 6000);
      extra.push(mesh(g, cloth("#fff", "twill", { map: t }), "ranktab"));
    }
    if (top.ega) P.shape(U(0.09), 1.25, (ctx, isB) => drawEGA(ctx, 0.032, isB ? gray(110) : "#1a1a16"));
    if (top.cgEmblem) P.shape(U(-0.09), 1.36, (ctx, isB) => {
      ctx.fillStyle = isB ? gray(110) : "#0d0d10";
      ctx.beginPath(); ctx.arc(0, 0, 0.018, 0, 7); ctx.fill();
      ctx.strokeStyle = isB ? gray(140) : "#2a3550"; ctx.lineWidth = 0.002; ctx.beginPath(); ctx.arc(0, 0, 0.013, 0, 7); ctx.stroke();
    });
    // fold-down collar
    extra.push(mesh(surf.band(0.5 + 0.035, 1.5 - 0.035, 1.445, 1.56, (v) => 0.006 + 0.016 * v, 96, 8), plain, "collar"));
    for (const s of [1, -1]) {
      const xs = (x) => U(s * x);
      extra.push(mesh(surf.patch([[xs(0.035), NECK_TOP + 0.01], [xs(0.012), 1.445], [xs(0.07), 1.41], [xs(0.1), 1.465], [xs(0.075), NECK_TOP + 0.004]], { off: 0.007, res: 40, uvScale: uvC }), plain, "collarpoint"));
    }
    if (top.collarRank) for (const s of [1, -1]) {
      const u = U(s * 0.06), y = 1.445;
      const m = mesh(new THREE.BoxGeometry(0.016, 0.012, 0.002), new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.4, metalness: 0.5 }));
      m.position.copy(surf.point(u, y, 0.013)); m.quaternion.copy(surf.quat(u, y)); extra.push(m);
    }
  }

  // ---------- T-shirts ----------
  if (kind === "tee") {
    P.lineUV([[0, NECK_TOP - 0.012], [1, NECK_TOP - 0.012]], { width: 0.003, color: "rgba(0,0,0,0.2)", bump: 90 });
    P.lineUV([[0, hem + 0.012], [1, hem + 0.012]], stitch);
    if (top.print) {
      const pr = top.print;
      const size = pr.text.length > 6 ? 0.04 : 0.06;
      P.shape(U(0), 1.30, (ctx, isB) => text(ctx, pr.text, 0, 0, size, { color: isB ? gray(120) : pr.color, weight: 900 }));
      if (pr.ega) P.shape(U(0), 1.215, (ctx, isB) => drawEGA(ctx, 0.05, isB ? gray(120) : pr.color));
    }
    extra.push(mesh(surf.band(0, 1, NECK_TOP - 0.012, NECK_TOP + 0.008, 0.003, 96, 2), cloth(new THREE.Color(baseColor).multiplyScalar(0.85).getStyle(), fabric), "rib"));
  }

  // torso mesh
  const tex = P.texture();
  const torsoMat = cloth(top.pattern ? "#ffffff" : baseColor, fabric, tex);
  const torso = mesh(gridGeometry((u, v) => prof.point(u, lerp(hem, NECK_TOP, v)), 128, 96), torsoMat, "top");
  root.add(torso);
  for (const e of extra) root.add(e);

  // sleeves
  buildSleeves(root, top, sleeve, kind, plain);
}

function addChestInsignia(top, surf, U, C, extra, P, yRibbons) {
  if (top.ribbons) {
    const rows = Math.ceil(top.ribbons / 3);
    const w = 0.105, h = 0.0095 * rows;
    const u = U(0.088), y = yRibbons;
    const g = surf.patch([[u - w / 2 / C, y - h / 2], [u + w / 2 / C, y - h / 2], [u + w / 2 / C, y + h / 2], [u - w / 2 / C, y + h / 2]], { off: 0.008, res: 32 });
    extra.push(mesh(g, new THREE.MeshPhysicalMaterial({ map: ribbonTexture(top.ribbons, top.ribbons * 7 + 3), roughness: 0.45, sheen: 0.6, sheenRoughness: 0.3 }), "ribbons"));
    if (top.badge) {
      const by = top.badge === "warfare" || top.badge === "occupational" || top.badge === "cutterman" ? y + h / 2 + 0.018 : y - h / 2 - 0.02;
      const bw = top.badge === "marksman" ? 0.03 : 0.07, bh = top.badge === "marksman" ? 0.03 : 0.022;
      const color = top.badge === "warfare" ? "#d6b34c" : "#d4d8de";
      const t = badgeTexture(bw, bh, (ctx) => {
        ctx.fillStyle = color; ctx.strokeStyle = color;
        if (top.badge === "marksman") {
          ctx.beginPath();
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(0, 0); ctx.arc(0, 0, bw * 0.45, a - 0.35, a + 0.35); ctx.closePath(); }
          ctx.fill();
          ctx.beginPath(); ctx.arc(0, 0, bw * 0.16, 0, 7); ctx.fill();
        } else {
          ctx.beginPath(); ctx.moveTo(-bw / 2, 0); ctx.quadraticCurveTo(-bw * 0.2, bh * 0.45, 0, bh * 0.1); ctx.quadraticCurveTo(bw * 0.2, bh * 0.45, bw / 2, 0);
          ctx.quadraticCurveTo(bw * 0.2, -bh * 0.2, 0, -bh * 0.4); ctx.quadraticCurveTo(-bw * 0.2, -bh * 0.2, -bw / 2, 0); ctx.fill();
          ctx.beginPath(); ctx.arc(0, 0, bh * 0.28, 0, 7); ctx.fill();
        }
      }, 6000);
      t.colorSpace = THREE.SRGBColorSpace;
      const g2 = surf.patch([[u - bw / 2 / C, by - bh / 2], [u + bw / 2 / C, by - bh / 2], [u + bw / 2 / C, by + bh / 2], [u - bw / 2 / C, by + bh / 2]], { off: 0.008, res: 16 });
      extra.push(mesh(g2, new THREE.MeshPhysicalMaterial({ map: t, transparent: true, alphaTest: 0.3, metalness: 0.9, roughness: 0.3 }), "badge"));
    }
  }
  if (top.nameplate) {
    const w = 0.075, h = 0.019, u = U(-0.088), y = yRibbons - 0.005;
    const g = surf.patch([[u - w / 2 / C, y - h / 2], [u + w / 2 / C, y - h / 2], [u + w / 2 / C, y + h / 2], [u - w / 2 / C, y + h / 2]], { off: 0.008, res: 20 });
    extra.push(mesh(g, new THREE.MeshPhysicalMaterial({ map: nameTexture("SANDERS"), roughness: 0.25, clearcoat: 0.8 }), "nameplate"));
  }
  // metal badge of office (police shield, sheriff's star, fire Maltese cross) over the wearer's left breast
  if (top.chestBadge) {
    const cb = top.chestBadge;
    const u = U(0.088), y = yRibbons + (top.ribbons ? 0.058 : 0.03);
    const m = mesh(chestBadgeGeometry(cb.shape), metal(cb.metal || "silver"), "chestbadge");
    m.position.copy(surf.point(u, y, 0.009)); m.quaternion.copy(surf.quat(u, y)); extra.push(m);
    const boss = new THREE.CylinderGeometry(0.0085, 0.0085, 0.002, 24); boss.rotateX(Math.PI / 2);
    const bm = mesh(boss, metal(cb.center || (cb.metal === "gold" ? "silver" : "gold")), "badgecenter");
    bm.position.copy(surf.point(u, y, 0.0135)); bm.quaternion.copy(surf.quat(u, y)); extra.push(bm);
  }
}

/** Outline of a metal badge of office, in metres, centred on the origin. */
function chestBadgeGeometry(kind = "shield") {
  const s = new THREE.Shape();
  if (kind === "star6" || kind === "star7" || kind === "star5") {
    const n = { star5: 5, star6: 6, star7: 7 }[kind], R = 0.03, r = kind === "star7" ? 0.017 : 0.015;
    for (let i = 0; i < n * 2; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i) s.lineTo(x, y); else s.moveTo(x, y);
    }
    s.closePath();
  } else if (kind === "maltese") {
    const arm = [[0.003, 0.005], [0.016, 0.03], [0, 0.022], [-0.016, 0.03], [-0.003, 0.005]];
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2, c = Math.cos(a), sn = Math.sin(a);
      for (const [x, y] of arm) pts.push([x * c - y * sn, x * sn + y * c]);
    }
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
  } else {
    // the classic police shield: a peaked top, straight shoulders, a pointed base
    s.moveTo(0, 0.033);
    s.quadraticCurveTo(0.012, 0.024, 0.024, 0.03);
    s.lineTo(0.026, 0.004);
    s.quadraticCurveTo(0.024, -0.022, 0, -0.035);
    s.quadraticCurveTo(-0.024, -0.022, -0.026, 0.004);
    s.lineTo(-0.024, 0.03);
    s.quadraticCurveTo(-0.012, 0.024, 0, 0.033);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 12 });
}

/** A departmental shoulder patch painted onto a sleeve. Units are metres, y up. */
function drawPatch(ctx, p, isB) {
  const path = () => {
    ctx.beginPath();
    if (p.shape === "arrowhead") {
      ctx.moveTo(0, 0.045); ctx.quadraticCurveTo(0.03, 0.012, 0.031, -0.012); ctx.lineTo(0.022, -0.036); ctx.lineTo(0, -0.028); ctx.lineTo(-0.022, -0.036); ctx.lineTo(-0.031, -0.012); ctx.quadraticCurveTo(-0.03, 0.012, 0, 0.045);
    } else if (p.shape === "round") {
      ctx.arc(0, 0, 0.034, 0, Math.PI * 2);
    } else if (p.shape === "maltese") {
      const arm = [[0.004, 0.006], [0.02, 0.036], [0, 0.027], [-0.02, 0.036], [-0.004, 0.006]];
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2, c = Math.cos(a), sn = Math.sin(a);
        arm.forEach(([x, y], i) => { const X = x * c - y * sn, Y = x * sn + y * c; if (k === 0 && i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); });
      }
    } else {
      // shield patch, the most common police/sheriff shape
      ctx.moveTo(-0.03, 0.036); ctx.quadraticCurveTo(0, 0.046, 0.03, 0.036); ctx.lineTo(0.031, -0.008); ctx.quadraticCurveTo(0.028, -0.032, 0, -0.042); ctx.quadraticCurveTo(-0.028, -0.032, -0.031, -0.008); ctx.closePath();
    }
    ctx.closePath();
  };
  path(); ctx.fillStyle = isB ? gray(165) : p.color; ctx.fill();
  if (isB) return;
  if (p.border) { path(); ctx.lineWidth = 0.0028; ctx.strokeStyle = p.border; ctx.stroke(); }
  if (p.shape === "arrowhead") {
    // simplified NPS arrowhead: a white peak and a green sequoia
    ctx.fillStyle = "#f1eee4"; ctx.beginPath(); ctx.moveTo(-0.004, -0.004); ctx.lineTo(0.012, 0.016); ctx.lineTo(0.026, -0.004); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2f5a2c"; ctx.beginPath(); ctx.moveTo(-0.012, 0.03); ctx.lineTo(-0.002, 0.0); ctx.lineTo(-0.022, 0.0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3b2a1c"; ctx.fillRect(-0.0135, -0.006, 0.003, 0.007);
    ctx.fillStyle = "#e8e2cf"; ctx.fillRect(-0.02, -0.022, 0.04, 0.009);
    text(ctx, "NATIONAL PARK SERVICE", 0, -0.0175, 0.0042, { color: "#3b2a1c", weight: 800 });
    return;
  }
  const lines = p.text || [];
  if (p.emblem === "star") drawStar(ctx, 0, 0.002, 0.011, p.textColor);
  if (p.emblem === "seal") { ctx.fillStyle = p.textColor; ctx.beginPath(); ctx.arc(0, 0.002, 0.011, 0, 7); ctx.fill(); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0.002, 0.0075, 0, 7); ctx.fill(); }
  const ys = [0.025, -0.022, -0.031];
  lines.forEach((ln, i) => text(ctx, ln, 0, ys[i] ?? -0.03, ln.length > 8 ? 0.0065 : 0.0085, { color: p.textColor, weight: 900 }));
}

function tieMeshes(surf, U, yv, color) {
  const out = [];
  const mat = cloth(color, "poly", null, { sheen: 0.5, roughness: 0.55 });
  // knot
  const knot = surf.patch([[U(-0.013), NECK_TOP + 0.03], [U(0.013), NECK_TOP + 0.03], [U(0.009), NECK_TOP - 0.008], [U(-0.009), NECK_TOP - 0.008]], { off: 0.012, step: 0.006 });
  out.push(mesh(knot, mat, "tie"));
  // blade, widening toward the V
  const blade = surf.patch([[U(-0.009), NECK_TOP - 0.006], [U(0.009), NECK_TOP - 0.006], [U(0.024), yv - 0.02], [U(-0.024), yv - 0.02]], { offFn: (u, y) => 0.004 + 0.008 * smooth((y - yv) / (NECK_TOP - yv)), step: 0.008 });
  out.push(mesh(blade, mat, "tie"));
  return out;
}

function jumperCollar(surf, U, C, yv, top) {
  const out = [];
  // Outline in (u, y): from the V around the shoulders to the square back flap and back again.
  const outer = [[0.503, yv], [U(0.07), 1.415], [0.62, 1.445], [0.80, 1.445], [0.82, 1.27], [1.18, 1.27], [1.20, 1.445], [1.38, 1.445], [1.5 - (U(0.07) - 0.5), 1.415], [1.497, yv]];
  const inner = [[1.5 - (U(0.06) - 0.5), NECK_TOP + 0.006], [0.5 + (U(0.06) - 0.5), NECK_TOP + 0.006]];
  const poly = [...outer, ...inner];
  // texture: navy with three white stripes inset from the outer edge and stars in the back corners
  const ppm = 1600;
  const u0 = 0.503, u1 = 1.497, y0 = yv, y1 = NECK_TOP + 0.006;
  const W = Math.round((u1 - u0) * C * ppm), H = Math.round((y1 - y0) * ppm);
  const cv = canvas(W, H);
  const ctx = cv.getContext("2d");
  const X = (u) => (u - u0) * C * ppm, Y = (y) => (y1 - y) * ppm;
  ctx.fillStyle = top.color; ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, "wool", 1);
  ctx.save();
  ctx.beginPath(); poly.forEach(([u, y], i) => (i ? ctx.lineTo(X(u), Y(y)) : ctx.moveTo(X(u), Y(y)))); ctx.closePath(); ctx.clip();
  const path = () => { ctx.beginPath(); outer.forEach(([u, y], i) => (i ? ctx.lineTo(X(u), Y(y)) : ctx.moveTo(X(u), Y(y)))); };
  const widths = [0.034, 0.028, 0.024, 0.018, 0.014, 0.008].map((m) => m * ppm * 2);
  widths.forEach((w, i) => { path(); ctx.lineWidth = w; ctx.lineJoin = "miter"; ctx.strokeStyle = i % 2 === 0 ? top.collarStripes : top.color; ctx.stroke(); });
  path(); ctx.lineWidth = 0.004 * ppm * 2; ctx.strokeStyle = top.color; ctx.stroke();
  ctx.restore();
  for (const u of [0.86, 1.14]) {
    ctx.save(); ctx.translate(X(u), Y(1.315)); ctx.scale(ppm, -ppm); drawStar(ctx, 0, 0, 0.011, top.collarStripes); ctx.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = surf.patch(poly, { offFn: (u, y) => 0.008 + 0.006 * smooth((y - 1.3) / 0.2), res: 160 });
  // the patch uv is normalised to the bounding box, which matches the canvas
  out.push(mesh(g, cloth("#fff", "wool", { map: t }), "flapcollar"));
  if (top.neckerchief === false) return out;
  // neckerchief: rolled along the V edges to a square knot, with two tails
  const mat = cloth(top.neckerchief, "poly", null, { roughness: 0.45, sheen: 0.9, sheenRoughness: 0.25 });
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      const u = lerp(0.5 + s * 0.07, 0.5 + s * 0.008, k), y = lerp(1.49, yv + 0.012, k);
      const p = surf.point(u, y, 0.017);
      pts.push([p.x, p.y, p.z]);
    }
    const roll = new Limb(pts, [{ t: 0, rx: 0.009, rz: 0.008 }, { t: 1, rx: 0.011, rz: 0.009 }]);
    out.push(mesh(roll.geometry(0, 1, { uSeg: 16, vSeg: 24 }), mat, "neckerchief"));
  }
  const knotP = surf.point(0.5, yv + 0.005, 0.022);
  const kg = new THREE.SphereGeometry(1, 20, 14); kg.scale(0.022, 0.016, 0.012);
  const knot = mesh(kg, mat, "knot"); knot.position.copy(knotP); out.push(knot);
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 6; i++) { const y = lerp(yv, yv - 0.11, i / 6); const p = surf.point(0.5 + s * lerp(0.004, 0.012, i / 6), y, 0.02 - i * 0.0012); pts.push([p.x, p.y, p.z]); }
    const tail = new Limb(pts, [{ t: 0, rx: 0.012, rz: 0.004 }, { t: 0.8, rx: 0.02, rz: 0.003 }, { t: 1, rx: 0.016, rz: 0.003 }]);
    out.push(mesh(tail.geometry(0, 1, { uSeg: 12, vSeg: 12 }), mat, "tail"));
  }
  return out;
}

/** Epaulets / shoulder boards: flat straps from the collar to the shoulder point. */
function addShoulderStraps(extra, mat, boards, buttonMetal) {
  for (const s of [1, -1]) {
    const a = new THREE.Vector3(0.078 * s, 1.49, -0.004), b = new THREE.Vector3(0.205 * s, 1.462, -0.004);
    const len = a.distanceTo(b);
    const w = boards ? 0.052 : 0.04;
    let m;
    if (boards) {
      const t = badgeTexture(len, w, (ctx) => {
        ctx.fillStyle = boards.color; rrect(ctx, -len / 2, -w / 2, len, w, 0.006); ctx.fill();
        for (let i = 0; i < boards.stripes; i++) { ctx.fillStyle = boards.stripe; ctx.fillRect(len / 2 - 0.03 - i * 0.016, -w / 2, 0.009, w); }
        ctx.fillStyle = boards.stripe; ctx.beginPath(); ctx.arc(-len * 0.05, 0, 0.008, 0, 7); ctx.fill();
      }, 4000);
      const mats = [mat, mat, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.6 }), mat, mat, mat];
      m = mesh(new THREE.BoxGeometry(len, 0.006, w), mats, "board");
    } else {
      m = mesh(new THREE.BoxGeometry(len, 0.004, w), mat, "epaulet");
    }
    const mid = a.clone().add(b).multiplyScalar(0.5);
    m.position.copy(mid).add(new THREE.Vector3(0, 0.017, 0));
    m.rotation.order = "YXZ";
    m.rotation.set(0, s < 0 ? Math.PI : 0, Math.atan2(b.y - a.y, Math.abs(b.x - a.x)));
    extra.push(m);
    if (buttonMetal && !boards) {
      const g = new THREE.SphereGeometry(0.0062, 14, 10); g.scale(1, 0.45, 1);
      const bt = mesh(g, metal(buttonMetal));
      bt.position.copy(a.clone().lerp(b, 0.18)).add(new THREE.Vector3(0, 0.021, 0));
      extra.push(bt);
    }
  }
}

// ───────────────────────── sleeves ─────────────────────────
function buildSleeves(root, top, sleeve, kind, plain) {
  const short = kind === "tee" || (kind === "shirt" && top.sleeves === "short");
  const tEnd = short ? 0.36 : kind === "blouse" ? 0.985 : 0.965;
  const ease = { coat: 0.015, choker: 0.015, blouse: 0.022, jumper: 0.022, shirt: 0.013, tee: 0.009 }[kind];
  const fabric = top.fabric || "wool";
  for (const s of [1, -1]) {
    const arm = armLimb(s);
    const P = new Painter({ w: 512, h: 1024, yA: 0, yB: tEnd, metersW: 0.42, metersH: 0.56 * tEnd, down: true });
    if (top.pattern) P.fillPattern(camoCanvas(top.pattern), 0.42);
    else { P.fill(top.color); grain(P.c, P.w, P.h, fabric, 1); }
    const out = s > 0 ? 0.75 : 0.25;
    P.lineUV([[1 - out + 0.0, 0.05], [1 - out, tEnd]], { width: 0.0025, color: "rgba(0,0,0,0.25)", bump: 75 }); // underarm seam
    if (short) P.lineUV([[0, tEnd - 0.03], [1, tEnd - 0.03]], { width: 0.0012, color: "rgba(0,0,0,0.25)", bump: 90, dash: [0.004, 0.003] });
    else P.lineUV([[0, tEnd - 0.06], [1, tEnd - 0.06]], { width: 0.0012, color: "rgba(0,0,0,0.2)", bump: 90, dash: [0.004, 0.003] });
    const rank = sleeve.rank;
    if (rank && !(rank.leftOnly && s < 0)) {
      const tc = rank.short ? 0.2 : 0.3;
      P.shape(out, tc, (ctx, isB) => {
        const fg = isB ? gray(170) : rank.fg, bg = isB ? gray(150) : rank.bg;
        if (rank.kind === "chevron") {
          drawChevrons(ctx, rank.n, { fg, bg, rockers: rank.rockers });
          if (rank.crossed) { ctx.strokeStyle = fg; ctx.lineWidth = 0.003; ctx.beginPath(); ctx.moveTo(-0.014, -0.045); ctx.lineTo(0.014, -0.02); ctx.moveTo(0.014, -0.045); ctx.lineTo(-0.014, -0.02); ctx.stroke(); }
        } else if (rank.kind === "afstripes" || rank.kind === "sfstripes") {
          drawChevrons(ctx, rank.n - 1, { fg, bg, rise: 0.024, w: 0.08, th: 0.007, gap: 0.004 });
          ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, -0.04, 0.012, 0, 7); ctx.fill();
          if (rank.kind === "afstripes") drawStar(ctx, 0, -0.04, 0.008, bg);
          else { ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, -0.03); ctx.lineTo(0.008, -0.048); ctx.lineTo(-0.008, -0.048); ctx.fill(); }
        } else if (rank.kind === "rating") {
          drawEagle(ctx, 0, 0.022, 0.03, isB ? gray(170) : rank.eagle);
          ctx.fillStyle = isB ? gray(160) : rank.eagle; ctx.beginPath(); ctx.arc(0, -0.004, 0.006, 0, 7); ctx.fill();
          drawChevrons(ctx, rank.n, { fg, bg: null, down: true, w: 0.07, rise: 0.026, th: 0.007, gap: 0.004 });
          ctx.translate(0, -0.012);
        }
      });
    }
    const cuff = sleeve.cuff;
    if (cuff?.kind === "stripes") {
      for (let i = 0; i < cuff.n; i++) {
        const t = tEnd - 0.1 - i * 0.04;
        P.lineUV([[0, t], [1, t]], { width: 0.0127, color: cuff.color, bump: 160 });
      }
      if (cuff.star) P.shape(out, tEnd - 0.1 - cuff.n * 0.04 - 0.03, (ctx, isB) => drawStar(ctx, 0, 0, 0.011, isB ? gray(170) : cuff.color));
    }
    if (cuff?.kind === "point") {
      P.lineUV([[out - 0.2, tEnd - 0.02], [out, tEnd - 0.17], [out + 0.2, tEnd - 0.02]], { width: 0.004, color: cuff.color, bump: 150 });
      P.lineUV([[0, tEnd - 0.005], [1, tEnd - 0.005]], { width: 0.004, color: cuff.color, bump: 150 });
    }
    if (sleeve.shield && s > 0 === false) {
      // (Coast Guard officer cuff shield is not used for enlisted ranks)
    }
    if (top.flag && s < 0) {
      P.shape(out, 0.13, (ctx, isB) => {
        if (isB) { ctx.fillStyle = gray(160); ctx.fillRect(-0.038, -0.025, 0.076, 0.05); return; }
        drawFlag(ctx, 0.076, 0.05, true);
      });
    }
    if (top.patch === "ssi" && s > 0) {
      P.shape(out, 0.12, (ctx, isB) => {
        ctx.fillStyle = isB ? gray(160) : top.pattern ? "#6b604a" : "#1b1b1b";
        ctx.beginPath(); ctx.moveTo(-0.028, 0.03); ctx.lineTo(0.028, 0.03); ctx.lineTo(0.028, -0.01); ctx.quadraticCurveTo(0, -0.04, -0.028, -0.01); ctx.closePath(); ctx.fill();
        if (!isB) { ctx.fillStyle = top.pattern ? "#2c2a22" : "#d1a93c"; ctx.font = "1px Arial"; text(ctx, "★", 0, 0.003, 0.03, { color: top.pattern ? "#2c2a22" : "#d1a93c" }); }
      });
    }
    if (top.shoulderPatch) P.shape(out, 0.12, (ctx, isB) => drawPatch(ctx, top.shoulderPatch, isB));
    if (top.pattern === "ocp") {
      // slanted shoulder pocket
      P.polyUV([[out - 0.13, 0.07], [out + 0.13, 0.05], [out + 0.12, 0.3], [out - 0.12, 0.3]], null, 140, { width: 0.0018, color: "rgba(0,0,0,0.25)", bump: 85 });
    }
    const tex = P.texture({ flipY: false });
    const mat = cloth(top.pattern ? "#ffffff" : top.color, fabric, tex);
    const geo = arm.geometry(0.0, tEnd, {
      uSeg: 64, vSeg: 64,
      radius: (t, sec) => {
        let e = ease + 0.004 * (1 - smooth(t / 0.25));
        if (short) e += 0.012 * smooth(t / tEnd);
        if (kind === "blouse") e += 0.006 * Math.sin(Math.PI * t);
        if (kind === "jumper" && t > 0.85) e += 0.006 * smooth((t - 0.85) / 0.1);
        return { rx: sec.rx + e, rz: sec.rz + e };
      },
    });
    // sleeve uv runs t from 0..1 across the drawn range already (v = 0..1 over 0..tEnd)
    const m = mesh(geo, mat, "sleeve");
    root.add(m);
    // shoulder cap that blends the sleeve into the body
    const sp = SHOULDER(s);
    const cap = new THREE.SphereGeometry(1, 40, 28);
    const pad = kind === "coat" || kind === "choker" ? 1.04 : 1.0;
    cap.scale((0.056 + ease * 0.8) * pad, 0.052 + ease * 0.8, 0.058 + ease * 0.8);
    cap.translate(sp.x + 0.004 * s, sp.y + (pad > 1 ? 0.004 : 0), sp.z);
    root.add(mesh(cap, plain.clone ? (top.pattern ? plain : cloth(top.color, fabric)) : plain, "shouldercap"));
  }
}

// ───────────────────────── bottoms ─────────────────────────
function buildBottom(root, bt, top, hide) {
  const fabric = bt.fabric || "wool";
  const color = bt.color || "#555";
  const shorts = bt.type === "shorts";
  const waistY = 1.03;
  const hipProf = new Profile([
    { y: 0.775, rx: 0.13, rz: 0.08, p: 2.2, cz: -0.006 },
    { y: 0.81, rx: 0.158, rz: 0.098, p: 2.3, cz: -0.006 },
    ...TORSO.s.filter((s) => s.y >= 0.86 && s.y <= 1.09).map((s) => ({ ...s, rx: s.rx + 0.013 + 0.004 * Math.max(0, 1 - Math.abs(s.y - 0.9) / 0.08), rz: s.rz + 0.013 })),
  ]);
  const C = perimeter(hipProf, 0.93);
  const plainMat = bt.pattern ? camoMaterial(bt.pattern, fabric) : cloth(color, fabric);
  // hips / seat
  const PH = new Painter({ w: 1024, h: 512, yA: 0.775, yB: waistY, metersW: C, metersH: waistY - 0.74 });
  if (bt.pattern) PH.fillPattern(camoCanvas(bt.pattern), 0.42); else { PH.fill(color); grain(PH.c, PH.w, PH.h, fabric, 1); }
  PH.lineUV([[0.5, 0.79], [0.5, 0.97]], { width: 0.003, color: "rgba(0,0,0,0.35)", bump: 60 }); // fly
  PH.lineUV([[0.5 + 0.03 / C, 0.86], [0.5 + 0.03 / C, 0.98]], { width: 0.0012, color: "rgba(0,0,0,0.25)", bump: 90, dash: [0.004, 0.003] });
  PH.lineUV([[0, waistY - 0.035], [1, waistY - 0.035]], { width: 0.0025, color: "rgba(0,0,0,0.3)", bump: 80 });
  for (const s of [1, -1]) PH.lineUV([[0.5 + s * 0.08, waistY - 0.035], [0.5 + s * 0.15, 0.9]], { width: 0.0022, color: "rgba(0,0,0,0.3)", bump: 70 }); // slash pockets
  const hip = mesh(gridGeometry((u, v) => hipProf.point(u, lerp(0.775, waistY, v)), 96, 32), cloth(bt.pattern ? "#fff" : color, fabric, PH.texture()), "hips");
  root.add(hip);
  // belt (shown when the top is tucked in)
  if (bt.belt) {
    const surf = new Surface((u, y) => hipProf.point(u, y));
    root.add(mesh(surf.band(0, 1, waistY - 0.032, waistY - 0.002, 0.004, 128, 2), leather(bt.belt.color), "belt"));
    const bk = mesh(new THREE.BoxGeometry(0.045, 0.034, 0.006), metal(bt.belt.buckle), "buckle");
    bk.position.copy(surf.point(0.5, waistY - 0.017, 0.008)); bk.quaternion.copy(surf.quat(0.5, waistY - 0.017));
    root.add(bk);
  }
  // police-style duty belt: a wide basket-weave or plain belt with holster, magazine pouches, cuffs and radio
  if (bt.dutyBelt) {
    const db = bt.dutyBelt;
    const surf = new Surface((u, y) => hipProf.point(u, y));
    const bmat = leather(db.color || "#0e0e0e", !!db.gloss);
    const yb = waistY - 0.03;
    root.add(mesh(surf.band(0, 1, yb - 0.026, yb + 0.026, 0.014, 128, 2), bmat, "dutybelt"));
    const place = (m, u, y, off) => { m.position.copy(surf.point(u, y, off)); m.quaternion.copy(surf.quat(u, y)); root.add(m); return m; };
    place(mesh(new THREE.BoxGeometry(0.05, 0.044, 0.008), metal(db.metal || "silver"), "buckle"), 0.5, yb, 0.02);
    // [u, width, height, depth, drop below the belt centre]
    const gear = [
      [0.27, 0.055, 0.17, 0.05, 0.06],  // holster, wearer's strong (right) side
      [0.36, 0.03, 0.05, 0.028, 0.004], // radio
      [0.64, 0.06, 0.05, 0.03, 0.006],  // double magazine pouch
      [0.73, 0.03, 0.09, 0.03, 0.025],  // baton / tool
      [0.86, 0.045, 0.045, 0.032, 0.004], // handcuff case
      [0.12, 0.04, 0.05, 0.03, 0.006],  // glove / light pouch
    ];
    for (const [u, w, h, d, drop] of gear) {
      const g = new THREE.BoxGeometry(w, h, d, 2, 2, 1);
      place(mesh(g, bmat, "gear"), u, yb - drop, 0.014 + d / 2);
      const snap = new THREE.CylinderGeometry(0.004, 0.004, 0.002, 12); snap.rotateX(Math.PI / 2);
      place(mesh(snap, metal(db.metal || "silver")), u, yb - drop + h / 2 - 0.01, 0.015 + d);
    }
  }
  // legs
  for (const s of [1, -1]) {
    const endY = shorts ? 0.62 : bt.bloused ? 0.215 : 0.062;
    const leg = new Limb(
      [[0.092 * s, 0.97, -0.004], [0.098 * s, 0.73, 0.004], [0.101 * s, 0.51, 0.008], [0.103 * s, 0.30, -0.012], [0.105 * s, 0.05, -0.012]],
      [{ t: 0, rx: 0.108, rz: 0.112 }]
    );
    const yAt = (t) => leg.curve.getPoint(t).y;
    // find t for endY
    let tEnd = 1;
    for (let t = 0; t <= 1; t += 0.002) if (yAt(t) <= endY) { tEnd = t; break; }
    const radius = (t) => {
      const y = yAt(t);
      let r;
      if (y > 0.72) r = 0.086;
      else if (y > 0.5) r = lerp(0.072, 0.086, smooth((y - 0.5) / 0.22));
      else r = lerp(0.066, 0.072, smooth((y - 0.05) / 0.45));
      if (bt.flare && y < 0.5) r += 0.03 * smooth((0.5 - y) / 0.45);
      if (bt.bloused && y < 0.32) r += 0.014 * Math.sin(Math.PI * clamp((0.32 - y) / (0.32 - endY), 0, 1)) - 0.012 * smooth((0.24 - y) / 0.03);
      if (shorts) r += 0.012 * smooth((0.92 - y) / 0.2);
      // never tighter than the leg underneath
      const rmin = lerp(0.079, 0.094, smooth((y - 0.5) / 0.14));
      return Math.max(r, rmin);
    };
    const P = new Painter({ w: 512, h: 1024, yA: 0, yB: tEnd, metersW: 0.6, metersH: 0.92 * tEnd, down: true });
    if (bt.pattern) P.fillPattern(camoCanvas(bt.pattern), 0.42); else { P.fill(color); grain(P.c, P.w, P.h, fabric, 1); }
    const outer = s > 0 ? 0.75 : 0.25;
    if (!bt.pattern && !shorts) P.lineUV([[0.5, 0.18], [0.5, tEnd]], { width: 0.0025, color: "rgba(255,255,255,0.08)", bump: 175 }); // crease
    if (bt.stripe) {
      const sw = bt.stripe.width / 0.6;
      P.polyUV([[outer - sw / 2, 0], [outer + sw / 2, 0], [outer + sw / 2, tEnd], [outer - sw / 2, tEnd]], bt.stripe.color, 140);
    } else P.lineUV([[outer, 0], [outer, tEnd]], { width: 0.0022, color: "rgba(0,0,0,0.25)", bump: 75 });
    if (bt.pattern) {
      // cargo pocket
      P.polyUV([[outer - 0.1, 0.36], [outer + 0.1, 0.36], [outer + 0.1, 0.55], [outer - 0.1, 0.55]], null, 150, { width: 0.002, color: "rgba(0,0,0,0.28)", bump: 80 });
      P.lineUV([[outer - 0.11, 0.35], [outer + 0.11, 0.35]], { width: 0.004, color: "rgba(0,0,0,0.3)", bump: 60 });
    }
    if (shorts && bt.print && s > 0) P.shape(outer - 0.18, tEnd * 0.7, (ctx, isB) => text(ctx, bt.print.text, 0, 0, 0.022, { color: isB ? gray(120) : bt.print.color, weight: 900 }));
    if (shorts && bt.trim) P.polyUV([[outer - 0.02, 0], [outer + 0.02, 0], [outer + 0.02, tEnd], [outer - 0.02, tEnd]], bt.trim, 130);
    const tex = P.texture({ flipY: false });
    const geo = gridGeometry((u, v) => {
      const t = v * tEnd;
      const { c, F, S } = leg.frame(t);
      const r = radius(t), y = yAt(t);
      // the seat: the top of each leg fills out toward the back to meet the hips
      const seat = smooth((y - 0.66) / 0.16) * (1 - smooth((y - 0.86) / 0.07));
      const [x, z] = sePoint({ rx: r * 0.97, rz: r * (1 + 0.1 * seat), cz: -0.014 * seat, p: 2.1 }, (u - 0.5) * Math.PI * 2);
      return c.clone().addScaledVector(S, x).addScaledVector(F, z);
    }, 64, 96, { flip: true });
    root.add(mesh(geo, cloth(bt.pattern ? "#fff" : color, fabric, tex), "trouserleg"));
  }
}

// ───────────────────────── footwear ─────────────────────────
function shoeGeometry(side, { len = 0.275, heel = -0.06, scaleW = 1, scaleH = 1, raise = 0 } = {}) {
  const w = (v) => lerp(lerp(0.034, 0.041, smooth(v / 0.25)), lerp(0.049, 0.032, smooth((v - 0.6) / 0.4)), smooth((v - 0.2) / 0.4));
  const h = (v) => (v < 0.35 ? lerp(0.082, 0.098, smooth(v / 0.35)) : lerp(0.098, 0.04, smooth((v - 0.35) / 0.55)));
  const close = (v) => Math.pow(Math.max(0, 1 - Math.pow(2 * v - 1, 10)), 0.5);
  return gridGeometry((u, v) => {
    const th = (u - 0.5) * Math.PI * 2;
    const k = close(v);
    const rx = w(v) * scaleW * k, ry = (h(v) * scaleH) / 2;
    const [x, yy] = sePoint({ rx, rz: ry * Math.max(0.15, k), p: 2.6 }, th);
    const z = heel + v * len;
    const p = new THREE.Vector3(x, ry + yy + raise, z);
    p.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.1 * side);
    p.x += 0.105 * side;
    return p;
  }, 64, 64, { flip: true });
}

function buildFeet(root, ft) {
  for (const s of [1, -1]) {
    if (ft.type === "oxford") {
      root.add(mesh(shoeGeometry(s, { raise: 0.008 }), leather(ft.color, ft.gloss), "shoe"));
      root.add(mesh(shoeGeometry(s, { scaleW: 1.06, scaleH: 0.26, len: 0.282, heel: -0.064 }), new THREE.MeshStandardMaterial({ color: "#0a0a0a", roughness: 0.7 }), "sole"));
    } else if (ft.type === "boot") {
      const lm = new THREE.MeshPhysicalMaterial({ color: ft.color, roughness: 0.85, sheen: 0.4, sheenRoughness: 0.7, side: THREE.DoubleSide });
      root.add(mesh(shoeGeometry(s, { raise: 0.014, scaleW: 1.0, scaleH: 0.95 }), lm, "boot"));
      root.add(mesh(shoeGeometry(s, { scaleW: 1.07, scaleH: 0.3, len: 0.285, heel: -0.066 }), new THREE.MeshStandardMaterial({ color: "#3a3128", roughness: 0.9 }), "sole"));
      const shaft = new Limb([[0.106 * s, 0.245, -0.008], [0.106 * s, 0.05, -0.006]], [{ t: 0, rx: 0.056, rz: 0.06 }, { t: 0.6, rx: 0.05, rz: 0.056 }, { t: 1, rx: 0.05, rz: 0.064 }]);
      root.add(mesh(shaft.geometry(0, 1, { uSeg: 40, vSeg: 12 }), lm, "shaft"));
      // laces
      const lace = new THREE.MeshStandardMaterial({ color: "#2a241d", roughness: 0.8 });
      for (let i = 0; i < 6; i++) {
        const y = lerp(0.215, 0.09, i / 5);
        const z = shaft.point(0.5, (0.245 - y) / 0.195, 0.003).z;
        const bar = mesh(new THREE.BoxGeometry(0.03, 0.003, 0.003), lace);
        bar.position.set(0.106 * s, y, z);
        root.add(bar);
      }
    } else if (ft.type === "sneaker") {
      root.add(mesh(shoeGeometry(s, { raise: 0.02, scaleH: 0.9 }), new THREE.MeshPhysicalMaterial({ color: ft.color, roughness: 0.65, sheen: 0.5 }), "sneaker"));
      root.add(mesh(shoeGeometry(s, { scaleW: 1.08, scaleH: 0.42, len: 0.285, heel: -0.065 }), new THREE.MeshStandardMaterial({ color: ft.accent || "#eee", roughness: 0.6 }), "sole"));
      const sock = new Limb([[0.105 * s, 0.16, -0.012], [0.105 * s, 0.06, -0.012]], [{ t: 0, rx: 0.04, rz: 0.044 }, { t: 1, rx: 0.039, rz: 0.043 }]);
      root.add(mesh(sock.geometry(0, 1, { uSeg: 32, vSeg: 4 }), cloth("#f2f2f2", "knit"), "sock"));
    }
  }
}

// ───────────────────────── headgear ─────────────────────────
function buildCover(root, cv) {
  const g = new THREE.Group();
  g.name = "cover";
  const top = HEAD_TOP;
  const hz = HEAD.z;
  const camoOr = (color) => (cv.pattern ? camoMaterial(cv.pattern) : cloth(color || "#333", "wool"));
  if (cv.type === "garrison") {
    const shape = new THREE.Shape();
    shape.moveTo(0.13, 0);
    shape.lineTo(0.134, 0.068);
    shape.quadraticCurveTo(0.08, 0.086, 0.0, 0.072);
    shape.quadraticCurveTo(-0.08, 0.086, -0.137, 0.066);
    shape.lineTo(-0.13, 0);
    shape.lineTo(0.13, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.162, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 16 });
    geo.translate(0, 0, -0.081);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i);
      const k = lerp(1, 0.08, smooth((y - 0.04) / 0.042));
      p.setZ(i, z * k);
    }
    geo.computeVertexNormals();
    geo.rotateY(-Math.PI / 2); // length runs front-back
    const m = mesh(geo, camoOr(cv.color), "garrison");
    m.position.set(-0.01, top - 0.062, hz - 0.004);
    m.rotation.z = 0.1;
    g.add(m);
  } else if (cv.type === "service") {
    const crownMat = cloth(cv.crown, "twill", null, { roughness: 0.75 });
    const crown = new THREE.CylinderGeometry(0.12, 0.095, 0.055, 64, 4, true);
    crown.scale(1, 1, 1.1);
    const cm = mesh(crown, crownMat, "crown"); cm.position.set(0, top - 0.006, hz - 0.005); g.add(cm);
    const lid = new THREE.SphereGeometry(1, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    lid.scale(0.12, 0.014, 0.132);
    const lm = mesh(lid, crownMat, "lid"); lm.position.set(0, top + 0.021, hz - 0.005); g.add(lm);
    const band = new THREE.CylinderGeometry(0.097, 0.096, 0.036, 64, 1, true); band.scale(1, 1, 1.1);
    const bm = mesh(band, cloth(cv.band, "wool"), "band"); bm.position.set(0, top - 0.045, hz - 0.004); g.add(bm);
    // visor
    const vis = gridGeometry((u, v) => {
      const a = lerp(-1.25, 1.25, u), r = lerp(0.092, 0.148, v);
      return new THREE.Vector3(Math.sin(a) * r, top - 0.06 - (r - 0.092) * 0.42, Math.cos(a) * r * 1.1 + hz - 0.004);
    }, 48, 6, { closedU: false });
    g.add(mesh(vis, leather(cv.visor, true), "visor"));
    if (cv.strap) {
      const strap = new THREE.TorusGeometry(0.099, 0.003, 6, 64, Math.PI * 0.75);
      strap.rotateX(Math.PI / 2); strap.rotateY(Math.PI * 0.125 + Math.PI / 2 - Math.PI * 0.375);
      strap.scale(1, 1, 1.1);
      const sm = mesh(strap, metal(cv.strap), "strap"); sm.position.set(0, top - 0.055, hz - 0.004); g.add(sm);
    }
    const bdg = new THREE.SphereGeometry(0.016, 20, 12); bdg.scale(1, 1.15, 0.35);
    const bdm = mesh(bdg, metal(cv.badge), "capbadge"); bdm.position.set(0, top - 0.02, hz + 0.111); g.add(bdm);
    g.rotation.x = -0.05;
  } else if (cv.type === "beret") {
    const body = new THREE.SphereGeometry(1, 48, 24);
    body.scale(0.132, 0.058, 0.128);
    const bm = mesh(body, cloth(cv.color, "knit"), "beret");
    bm.position.set(-0.03, top - 0.036, hz - 0.012);
    bm.rotation.z = 0.3;
    g.add(bm);
    const band = new THREE.TorusGeometry(0.092, 0.007, 8, 64); band.rotateX(Math.PI / 2); band.scale(1, 1, 1.1);
    const bnd = mesh(band, leather("#111"), "band"); bnd.position.set(0, top - 0.05, hz - 0.006); bnd.rotation.z = 0.05; g.add(bnd);
    const flash = new THREE.BoxGeometry(0.03, 0.036, 0.003);
    const fm = mesh(flash, cloth(cv.flash, "twill"), "flash");
    fm.position.set(0.04, top - 0.03, hz + 0.1); fm.rotation.set(-0.2, 0.35, 0); g.add(fm);
    const crest = mesh(new THREE.BoxGeometry(0.014, 0.016, 0.003), metal("gold"));
    crest.position.set(0.04, top - 0.03, hz + 0.1025); crest.rotation.set(-0.2, 0.35, 0); g.add(crest);
  } else if (cv.type === "patrol" || cv.type === "eightpoint") {
    const eight = cv.type === "eightpoint";
    const mat = camoOr(cv.color);
    const crown = new THREE.CylinderGeometry(eight ? 0.11 : 0.092, 0.094, 0.075, eight ? 8 : 48, 2, false);
    crown.scale(1, 1, 1.1);
    if (eight) crown.rotateY(Math.PI / 8);
    const cm = mesh(crown, mat, "crown"); cm.position.set(0, top - 0.03, hz - 0.006); g.add(cm);
    const brim = new THREE.Shape();
    brim.absellipse(0, 0, 0.094, 0.065, 0, Math.PI, false);
    const bg = new THREE.ExtrudeGeometry(brim, { depth: 0.005, bevelEnabled: false, curveSegments: 32 });
    bg.rotateX(-Math.PI / 2);
    const brm = mesh(bg, mat, "brim");
    brm.position.set(0, top - 0.064, hz + 0.088);
    brm.rotation.x = 0.18;
    g.add(brm);
    if (eight) { const e = mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshStandardMaterial({ color: "#151510" })); e.scale.set(1, 1, 0.3); e.position.set(0, top - 0.03, hz + 0.108); g.add(e); }
  } else if (cv.type === "dixie") {
    const mat = cloth(cv.color, "twill", null, { roughness: 0.8 });
    const prof = [
      [0.088, 0], [0.091, 0.04], [0.092, 0.06], [0.076, 0.064], [0.0, 0.066],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const crown = new THREE.LatheGeometry(prof, 64);
    crown.scale(1, 1, 1.12);
    const cm = mesh(crown, mat, "crown"); cm.position.set(0, top - 0.055, hz - 0.01); g.add(cm);
    const brimProf = [[0.089, 0.0], [0.108, 0.004], [0.116, 0.022], [0.112, 0.034], [0.104, 0.024], [0.094, 0.008]].map(([x, y]) => new THREE.Vector2(x, y));
    const brim = new THREE.LatheGeometry(brimProf, 64); brim.scale(1, 1, 1.12);
    const bm = mesh(brim, mat, "brim"); bm.position.set(0, top - 0.058, hz - 0.01); g.add(bm);
    g.rotation.x = -0.1;
    g.position.y = -0.004;
  } else if (cv.type === "campaign") {
    // campaign hat ("flat hat", "Smokey hat"): stiff felt with a Montana-peak crown pinched in four places
    const felt = cloth(cv.color, "wool", null, { roughness: 0.93, sheen: 0.35 });
    const H = 0.112;
    const prof = [[0.097, 0], [0.099, 0.03], [0.094, 0.07], [0.07, 0.1], [0.02, H - 0.002], [0.0, H]].map(([x, y]) => new THREE.Vector2(x, y));
    const crown = new THREE.LatheGeometry(prof, 128);
    const p = crown.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const th = Math.atan2(x, z), k = smooth((y - 0.035) / 0.075), dent = 0.5 + 0.5 * Math.cos(4 * th);
      const sc = 1 - 0.28 * k * dent;
      p.setXYZ(i, x * sc, y - 0.03 * k * dent * (1 - smooth((0.02 - Math.hypot(x, z)) / 0.02)), z * sc);
    }
    crown.computeVertexNormals();
    crown.scale(1, 1, 1.1);
    const cm = mesh(crown, felt, "crown"); cm.position.set(0, top - 0.07, hz - 0.006); g.add(cm);
    const brimProf = [[0.096, 0.002], [0.212, 0.0], [0.214, -0.004], [0.096, -0.003]].map(([x, y]) => new THREE.Vector2(x, y));
    const brim = new THREE.LatheGeometry([...brimProf, brimProf[0]], 128); brim.scale(1, 1, 1.07);
    const bm = mesh(brim, felt, "brim"); bm.position.set(0, top - 0.07, hz - 0.006); g.add(bm);
    const band = new THREE.CylinderGeometry(0.0995, 0.1, 0.02, 96, 1, true); band.scale(1, 1, 1.1);
    const bd = mesh(band, cv.bandMetal ? metal(cv.band) : leather(cv.band || "#2a1a10"), "band"); bd.position.set(0, top - 0.058, hz - 0.006); g.add(bd);
    if (cv.badge) {
      const b2 = new THREE.SphereGeometry(0.012, 16, 10); b2.scale(1, 1.2, 0.35);
      const bb = mesh(b2, metal(cv.badge), "hatbadge"); bb.position.set(0, top - 0.04, hz + 0.101); g.add(bb);
    }
    g.rotation.x = -0.03;
  } else if (cv.type === "ballcap") {
    const mat = cloth(cv.color, "twill");
    const dome = new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(0.088, 0.078, 0.104);
    const dm = mesh(dome, mat, "dome"); dm.position.set(0, top - 0.058, hz - 0.004); g.add(dm);
    const brim = gridGeometry((u, v) => {
      const a = lerp(-1.0, 1.0, u);
      const x = Math.sin(a) * lerp(0.088, 0.078, v);
      const z = Math.cos(a) * 0.104 + v * 0.075 * Math.cos(a * 0.9);
      return new THREE.Vector3(x, top - 0.056 - v * 0.016 - (1 - Math.cos(a)) * 0.012, z + hz - 0.004);
    }, 32, 8, { closedU: false });
    g.add(mesh(brim, mat, "brim"));
    if (cv.text) {
      const t = badgeTexture(0.11, 0.03, (ctx) => {
        text(ctx, "U.S.", 0, 0.008, 0.012, { color: cv.textColor, weight: 800 });
        text(ctx, "COAST GUARD", 0, -0.007, 0.011, { color: cv.textColor, weight: 800 });
      }, 6000);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.03), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 }));
      pl.position.set(0, top - 0.022, hz + 0.098); pl.rotation.x = -0.42;
      g.add(pl);
    }
  }
  // tilt covers about the head, not the world origin
  const tilt = g.rotation.x;
  g.rotation.x = 0;
  const pivot = new THREE.Group();
  pivot.position.set(0, top - 0.05, hz);
  g.position.y += -(top - 0.05);
  g.position.z += -hz;
  pivot.add(g);
  pivot.rotation.x = tilt;
  pivot.name = "cover";
  root.add(pivot);
}
