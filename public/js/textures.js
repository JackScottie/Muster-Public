// Procedural textures: tileable noise, camouflage patterns, fabric grain, and the Painter
// that draws garment details (seams, pockets, lapels, insignia) into colour + bump canvases.
import * as THREE from "three";

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise: period in cells. */
export function makeNoise(seed, period) {
  const r = rng(seed);
  const g = new Float32Array(period * period).map(() => r());
  const at = (i, j) => g[((j % period) + period) % period * period + (((i % period) + period) % period)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

export function fbm(seed, period, octaves = 4) {
  const ns = Array.from({ length: octaves }, (_, k) => makeNoise(seed * 31 + k * 7, period * 2 ** k));
  return (x, y) => {
    let s = 0, a = 0.5, tot = 0;
    for (let k = 0; k < octaves; k++) { s += ns[k](x * 2 ** k, y * 2 ** k) * a; tot += a; a *= 0.5; }
    return s / tot;
  };
}

export function canvas(w, h) {
  const c = typeof OffscreenCanvas !== "undefined" && false ? new OffscreenCanvas(w, h) : document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

const hex = (h) => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; };

/**
 * Camouflage patterns. Each tile is about 0.5 m of fabric.
 * The colours and shapes are simplified from published descriptions of each pattern.
 */
export const CAMO = {
  ocp: {
    label: "OCP (Scorpion W2)",
    base: "#b0a27f",
    layers: [
      { color: "#c4b794", cut: 0.58, stretch: 0.5, seed: 11, period: 7 },
      { color: "#8d8b67", cut: 0.60, stretch: 0.45, seed: 23, period: 8 },
      { color: "#77714f", cut: 0.66, stretch: 0.40, seed: 37, period: 9 },
      { color: "#957857", cut: 0.68, stretch: 0.42, seed: 41, period: 9 },
      { color: "#5f4c37", cut: 0.76, stretch: 0.40, seed: 53, period: 10 },
    ],
    twigs: { color: "#857356", count: 90 },
  },
  marpat: {
    label: "MARPAT Woodland",
    base: "#8f8763",
    pixel: 6,
    layers: [
      { color: "#657048", cut: 0.50, stretch: 0.7, seed: 61, period: 6 },
      { color: "#5b4a34", cut: 0.60, stretch: 0.7, seed: 67, period: 7 },
      { color: "#262620", cut: 0.68, stretch: 0.7, seed: 71, period: 8 },
    ],
  },
  marpatDesert: {
    label: "MARPAT Desert", base: "#cfb38e", pixel: 6,
    layers: [
      { color: "#e2c9a6", cut: 0.48, stretch: 0.7, seed: 61, period: 6 },
      { color: "#aa8866", cut: 0.59, stretch: 0.7, seed: 67, period: 7 },
      { color: "#80604a", cut: 0.69, stretch: 0.7, seed: 71, period: 8 },
    ],
  },
  aor1: {
    label: "AOR1 (NWU Type II)", base: "#c9ab84", pixel: 5,
    layers: [
      { color: "#e0c7a0", cut: 0.51, stretch: 1.35, seed: 103, period: 7 },
      { color: "#a88767", cut: 0.58, stretch: 1.35, seed: 107, period: 8 },
      { color: "#725541", cut: 0.68, stretch: 1.35, seed: 109, period: 10 },
    ],
  },
  aor2: {
    label: "AOR2 (NWU Type III)",
    base: "#9a9672",
    pixel: 5,
    layers: [
      { color: "#6b7350", cut: 0.50, stretch: 0.75, seed: 81, period: 7 },
      { color: "#4c5a3c", cut: 0.58, stretch: 0.75, seed: 83, period: 7 },
      { color: "#5a4935", cut: 0.64, stretch: 0.75, seed: 89, period: 8 },
      { color: "#2c2d24", cut: 0.71, stretch: 0.75, seed: 97, period: 9 },
    ],
  },
};

const camoCache = new Map();
export function camoCanvas(name, size = 512) {
  const key = name + size;
  if (camoCache.has(key)) return camoCache.get(key);
  const spec = CAMO[name];
  const c = canvas(size, size);
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  const base = hex(spec.base);
  const layers = spec.layers.map((l) => ({ ...l, rgb: hex(l.color), f: fbm(l.seed, l.period, 4), w: fbm(l.seed + 5, 3, 2) }));
  const px = spec.pixel || 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const qx = Math.floor(x / px) * px, qy = Math.floor(y / px) * px;
      const u = qx / size, v = qy / size;
      let col = base;
      for (const l of layers) {
        // domain warp for organic edges; vertical stretch gives the "branchy" OCP feel
        const wx = (l.w(u * 3, v * 3) - 0.5) * 0.6;
        const n = l.f((u + wx * 0.15) * l.period, (v * l.stretch + wx * 0.1) * l.period);
        if (n > l.cut) col = l.rgb;
      }
      const i = (y * size + x) * 4;
      img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (spec.twigs) {
    const r = rng(7);
    ctx.strokeStyle = spec.twigs.color;
    ctx.lineCap = "round";
    for (let i = 0; i < spec.twigs.count; i++) {
      let x = r() * size, y = r() * size;
      ctx.lineWidth = 1 + r() * 2.2;
      ctx.beginPath(); ctx.moveTo(x, y);
      const n = 3 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) { x += (r() - 0.5) * 18; y += 8 + r() * 22; ctx.lineTo(x, y); }
      ctx.globalAlpha = 0.85;
      ctx.stroke();
      // wrap so the tile stays seamless
      for (const [dx, dy] of [[size, 0], [-size, 0], [0, size], [0, -size]]) { ctx.save(); ctx.translate(dx, dy); ctx.stroke(); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }
  camoCache.set(key, c);
  return c;
}

/** Fine fabric grain, drawn over a base colour. kind: wool | twill | knit | poly */
export function grain(ctx, w, h, kind = "wool", strength = 1) {
  const r = rng(kind.length * 17 + w);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const amp = { wool: 9, twill: 12, knit: 7, poly: 4 }[kind] * strength;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let n = (r() - 0.5) * amp;
      if (kind === "twill" && (x + y) % 4 < 2) n += amp * 0.25;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Draws on a colour canvas and a bump canvas at once, in garment coordinates:
 * horizontal = u (0..1 around), vertical = a height y (or a limb t).
 * Inside shape(), local units are metres with +y pointing up the garment.
 */
export class Painter {
  constructor({ w = 2048, h = 1024, yA, yB, metersW, metersH, down = false }) {
    Object.assign(this, { w, h, yA, yB, metersW, metersH, down });
    this.color = canvas(w, h);
    this.bump = canvas(w, h);
    this.c = this.color.getContext("2d");
    this.b = this.bump.getContext("2d");
    this.b.fillStyle = "#808080";
    this.b.fillRect(0, 0, w, h);
  }
  X(u) { return u * this.w; }
  Y(y) { const v = (y - this.yA) / (this.yB - this.yA); return this.down ? v * this.h : (1 - v) * this.h; }
  get kx() { return this.w / this.metersW; }
  get ky() { return this.h / this.metersH; }
  fill(color) { this.c.fillStyle = color; this.c.fillRect(0, 0, this.w, this.h); }
  fillPattern(src, metersPerTile) {
    const pat = this.c.createPattern(src, "repeat");
    const s = (metersPerTile * this.kx) / src.width, t = (metersPerTile * this.ky) / src.height;
    pat.setTransform(new DOMMatrix([s, 0, 0, t, 0, 0]));
    this.c.fillStyle = pat;
    this.c.fillRect(0, 0, this.w, this.h);
  }
  /** Run fn(ctx, isBump) with metre units around (u, y). Repeats across the u seam when needed. */
  shape(u, y, fn, { color = true, bump = true } = {}) {
    for (const du of [0, -1, 1]) {
      const x = this.X(u + du);
      if (x < -this.w * 0.25 || x > this.w * 1.25) continue;
      for (const [ctx, isB, on] of [[this.c, false, color], [this.b, true, bump]]) {
        if (!on) continue;
        ctx.save();
        ctx.setTransform(this.kx, 0, 0, -this.ky, x, this.Y(y));
        fn(ctx, isB);
        ctx.restore();
      }
    }
  }
  /** A polygon given in (u, y) garment coordinates. */
  polyUV(pts, color, bumpLevel = null, stroke = null) {
    for (const [ctx, isB] of [[this.c, false], [this.b, true]]) {
      if (isB && bumpLevel === null && !stroke) continue;
      ctx.save();
      ctx.beginPath();
      pts.forEach(([u, y], i) => (i ? ctx.lineTo(this.X(u), this.Y(y)) : ctx.moveTo(this.X(u), this.Y(y))));
      ctx.closePath();
      if (!isB && color) { ctx.fillStyle = color; ctx.fill(); }
      if (isB && bumpLevel !== null) { ctx.fillStyle = gray(bumpLevel); ctx.fill(); }
      if (stroke) {
        ctx.lineWidth = stroke.width * this.kx;
        ctx.strokeStyle = isB ? gray(stroke.bump ?? 60) : stroke.color;
        if (!isB && !stroke.color) { ctx.restore(); continue; }
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  /** A seam / edge line through (u, y) points. */
  lineUV(pts, { width = 0.003, color = "rgba(0,0,0,0.35)", bump = 50, dash = null } = {}) {
    for (const [ctx, isB] of [[this.c, false], [this.b, true]]) {
      if (!isB && !color) continue;
      ctx.save();
      ctx.beginPath();
      pts.forEach(([u, y], i) => (i ? ctx.lineTo(this.X(u), this.Y(y)) : ctx.moveTo(this.X(u), this.Y(y))));
      ctx.lineWidth = width * this.kx;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (dash) ctx.setLineDash(dash.map((d) => d * this.kx));
      ctx.strokeStyle = isB ? gray(bump) : color;
      ctx.stroke();
      ctx.restore();
    }
  }
  texture({ flipY = !this.down, anisotropy = 8 } = {}) {
    const map = new THREE.CanvasTexture(this.color);
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = flipY;
    map.anisotropy = anisotropy;
    map.wrapS = THREE.RepeatWrapping;
    const bump = new THREE.CanvasTexture(this.bump);
    bump.flipY = flipY;
    bump.wrapS = THREE.RepeatWrapping;
    return { map, bump };
  }
}

export const gray = (v) => `rgb(${v},${v},${v})`;

/** Round-ended rectangle in local metres. */
export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Text in local metres (the painter's y-up space is flipped back so text reads correctly). */
export function text(ctx, str, x, y, size, { color = "#fff", weight = 700, font = "Bahnschrift, 'Arial Black', Arial, Helvetica, sans-serif", align = "center", tracking = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, -1);
  const px = 100;
  ctx.scale(size / px, size / px);
  ctx.font = `${weight} ${px}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  if (tracking && "letterSpacing" in ctx) ctx.letterSpacing = `${tracking}px`;
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

/** A small texture painted directly (ribbons, nameplates, patches) — local metres, centred. */
export function badgeTexture(wM, hM, draw, pxPerM = 4000) {
  const w = Math.max(8, Math.round(wM * pxPerM)), h = Math.max(8, Math.round(hM * pxPerM));
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  ctx.setTransform(pxPerM, 0, 0, -pxPerM, w / 2, h / 2);
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
