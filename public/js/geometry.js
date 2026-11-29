// Parametric surfaces for the mannequin and the garments.
// Everything is built from "lofts": stacks of superellipse cross-sections.
// u runs around the section (u = 0.5 is the front, u = 0.75 the figure's left / +x side),
// so garment details can be painted and placed in (u, y) coordinates.
import * as THREE from "three";

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Superellipse point. th = 0 is the front (+z), th = PI/2 is +x. */
export function sePoint(sec, th) {
  const c = Math.cos(th), s = Math.sin(th), e = 2 / (sec.p || 2);
  return [
    Math.sign(s) * Math.pow(Math.abs(s), e) * sec.rx + (sec.cx || 0),
    Math.sign(c) * Math.pow(Math.abs(c), e) * sec.rz + (sec.cz || 0),
  ];
}

/** A vertical stack of sections: {y, rx, rz, cz, cx, p}. */
export class Profile {
  constructor(sections) {
    this.s = sections.map((s) => ({ cz: 0, cx: 0, p: 2, ...s })).sort((a, b) => a.y - b.y);
  }
  get y0() { return this.s[0].y; }
  get y1() { return this.s[this.s.length - 1].y; }
  at(y) {
    const s = this.s;
    if (y <= s[0].y) return { ...s[0], y };
    if (y >= s[s.length - 1].y) return { ...s[s.length - 1], y };
    let i = 0;
    while (s[i + 1].y < y) i++;
    const a = s[Math.max(0, i - 1)], b = s[i], c = s[i + 1], d = s[Math.min(s.length - 1, i + 2)];
    const t = (y - b.y) / (c.y - b.y);
    const cr = (k) => catmull(a[k], b[k], c[k], d[k], t);
    return { y, rx: cr("rx"), rz: cr("rz"), cz: cr("cz"), cx: cr("cx"), p: lerp(b.p, c.p, t) };
  }
  /** Offset copy (garment over body). add can be a number or fn(y). */
  grown(add, mul = 1) {
    return new Profile(this.s.map((s) => {
      const a = typeof add === "function" ? add(s.y) : add;
      return { ...s, rx: s.rx * mul + a, rz: s.rz * mul + a };
    }));
  }
  /** Point on the loft at (u, y). */
  point(u, y, offset = 0) {
    const sec = this.at(y);
    const o = { ...sec, rx: sec.rx + offset, rz: sec.rz + offset };
    const [x, z] = sePoint(o, (u - 0.5) * TAU);
    return new THREE.Vector3(x, y, z);
  }
}

/** Build a grid geometry from fn(u, v) -> Vector3. Seam normals are welded when closedU. */
export function gridGeometry(fn, uSeg, vSeg, { closedU = true, flip = false } = {}) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg;
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg;
      const p = fn(u, v);
      pos.push(p.x, p.y, p.z);
      uv.push(u, v);
    }
  }
  const row = uSeg + 1;
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (closedU) {
    const n = g.attributes.normal;
    for (let j = 0; j <= vSeg; j++) {
      const a = j * row, b = a + uSeg;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l);
      n.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}

/** Loft geometry for a vertical Profile between yA and yB. v = 0 at yA. */
export function loftGeometry(profile, yA, yB, uSeg = 96, vSeg = 64, offset = 0) {
  return gridGeometry((u, v) => profile.point(u, lerp(yA, yB, v), offset), uSeg, vSeg);
}

/**
 * A limb: a smooth centreline with superellipse sections along it.
 * radii: [{t, rx, rz, p?}] where rx runs sideways (+x for a downward limb) and rz front-back.
 */
export class Limb {
  constructor(points, radii, { front = new THREE.Vector3(0, 0, 1) } = {}) {
    this.curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    this.radii = radii.slice().sort((a, b) => a.t - b.t);
    this.front = front;
  }
  section(t) {
    const r = this.radii;
    if (t <= r[0].t) return { p: 2, ...r[0] };
    if (t >= r[r.length - 1].t) return { p: 2, ...r[r.length - 1] };
    let i = 0;
    while (r[i + 1].t < t) i++;
    const k = smooth((t - r[i].t) / (r[i + 1].t - r[i].t));
    return { rx: lerp(r[i].rx, r[i + 1].rx, k), rz: lerp(r[i].rz, r[i + 1].rz, k), p: lerp(r[i].p || 2, r[i + 1].p || 2, k), cz: lerp(r[i].cz || 0, r[i + 1].cz || 0, k) };
  }
  frame(t) {
    const c = this.curve.getPoint(clamp(t, 0, 1));
    const T = this.curve.getTangent(clamp(t, 0, 1)).normalize();
    const F = this.front.clone().sub(T.clone().multiplyScalar(this.front.dot(T))).normalize();
    const S = new THREE.Vector3().crossVectors(F, T).normalize();
    return { c, T, F, S };
  }
  point(u, t, offset = 0, scale = 1) {
    const sec = this.section(t);
    const { c, F, S } = this.frame(t);
    const [x, z] = sePoint({ rx: sec.rx * scale + offset, rz: sec.rz * scale + offset, p: sec.p, cz: sec.cz || 0 }, (u - 0.5) * TAU);
    return c.clone().addScaledVector(S, x).addScaledVector(F, z);
  }
  geometry(tA, tB, { uSeg = 48, vSeg = 48, offset = 0, radius } = {}) {
    return gridGeometry((u, v) => {
      const t = lerp(tA, tB, v);
      if (radius) {
        const sec = this.section(t);
        const r = radius(t, sec);
        const { c, F, S } = this.frame(t);
        const [x, z] = sePoint({ ...sec, rx: r.rx, rz: r.rz }, (u - 0.5) * TAU);
        return c.clone().addScaledVector(S, x).addScaledVector(F, z);
      }
      return this.point(u, t, offset);
    }, uSeg, vSeg, { flip: true });
  }
}

/**
 * Surface sampler around any fn(u, y) -> Vector3 (used for decals, buttons and trim).
 */
export class Surface {
  constructor(fn) { this.fn = fn; }
  point(u, y, off = 0) {
    const p = this.fn(u, y);
    if (!off) return p;
    return p.addScaledVector(this.normal(u, y), off);
  }
  normal(u, y) {
    const e = 0.002;
    const du = this.fn(u + e, y).sub(this.fn(u - e, y));
    const dy = this.fn(u, y + e).sub(this.fn(u, y - e));
    return new THREE.Vector3().crossVectors(du, dy).normalize();
  }
  /** Orientation quaternion: +z along the surface normal, +y up the surface. */
  quat(u, y) {
    const n = this.normal(u, y);
    const up = this.fn(u, y + 0.002).sub(this.fn(u, y - 0.002)).normalize();
    const x = new THREE.Vector3().crossVectors(up, n).normalize();
    const y2 = new THREE.Vector3().crossVectors(n, x).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y2, n));
  }
  /**
   * A patch that hugs the surface over a polygon in (u, y) space (lapels, flaps, collars, tapes).
   * The outline is triangulated exactly and subdivided so the patch follows the curved surface.
   * uv is normalised to the polygon's bounding box, or in metres when uvScale = [C, 1].
   */
  patch(poly, { off = 0.004, offFn, uvScale = null, step = 0.012, wall = true, res } = {}) {
    let u0 = Infinity, u1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [u, y] of poly) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // metric scale: u is a fraction of the circumference (~1 m), y is metres
    const ku = uvScale ? uvScale[0] : 1.0;
    const dist = (a, b) => Math.hypot((a[0] - b[0]) * ku, a[1] - b[1]);
    // densify the outline (used for the edge wall)
    const ring = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const n = Math.max(1, Math.ceil(dist(a, b) / step));
      for (let k = 0; k < n; k++) ring.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
    }
    // grid cells clipped against the outline: interior cells stay square, edge cells follow it exactly
    const du = step / ku, dy = step;
    const nu = Math.max(1, Math.ceil((u1 - u0) / du)), nv = Math.max(1, Math.ceil((y1 - y0) / dy));
    const pts = [], keys = new Map(), faces = [];
    const vid = (u, y) => {
      const k = Math.round(u * 1e5) + ":" + Math.round(y * 1e5);
      if (keys.has(k)) return keys.get(k);
      pts.push([u, y]);
      keys.set(k, pts.length - 1);
      return pts.length - 1;
    };
    const clip = (subject, edge, inside, cut) => {
      const out = [];
      for (let i = 0; i < subject.length; i++) {
        const cur = subject[i], prev = subject[(i + subject.length - 1) % subject.length];
        const ci = inside(cur), pi = inside(prev);
        if (ci) { if (!pi) out.push(cut(prev, cur)); out.push(cur); }
        else if (pi) out.push(cut(prev, cur));
      }
      return out;
    };
    const at = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const ua = u0 + i * du, ub = Math.min(u1, ua + du), ya = y0 + j * dy, yb = Math.min(y1, ya + dy);
        let piece = poly.slice();
        piece = clip(piece, 0, (p) => p[0] >= ua, (p, q) => at(p, q, (ua - p[0]) / (q[0] - p[0])));
        if (piece.length < 3) continue;
        piece = clip(piece, 0, (p) => p[0] <= ub, (p, q) => at(p, q, (ub - p[0]) / (q[0] - p[0])));
        if (piece.length < 3) continue;
        piece = clip(piece, 0, (p) => p[1] >= ya, (p, q) => at(p, q, (ya - p[1]) / (q[1] - p[1])));
        if (piece.length < 3) continue;
        piece = clip(piece, 0, (p) => p[1] <= yb, (p, q) => at(p, q, (yb - p[1]) / (q[1] - p[1])));
        if (piece.length < 3) continue;
        const ids = piece.map(([u, y]) => vid(u, y));
        const contour = piece.map(([u, y]) => new THREE.Vector2(u * ku, y));
        const tris = THREE.ShapeUtils.triangulateShape(contour, []);
        for (const [a, b, c] of tris) if (ids[a] !== ids[b] && ids[b] !== ids[c] && ids[a] !== ids[c]) faces.push([ids[a], ids[b], ids[c]]);
      }
    }
    // the outline ring becomes extra vertices for the wall
    const ringStart = pts.length;
    for (const p of ring) pts.push(p);
    const pos = [], uv = [];
    for (const [u, y] of pts) {
      const o = offFn ? offFn(u, y) : off;
      const p = this.point(u, y, o);
      pos.push(p.x, p.y, p.z);
      if (uvScale) uv.push((u - u0) * uvScale[0], (y - y0) * uvScale[1]);
      else uv.push((u - u0) / (u1 - u0 || 1), (y - y0) / (y1 - y0 || 1));
    }
    const idx = [];
    {
      // orient faces outward using the first triangle against the surface normal
      const [a, b, c] = faces[0];
      const A = new THREE.Vector3(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
      const B = new THREE.Vector3(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
      const Cc = new THREE.Vector3(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
      const fn = new THREE.Vector3().crossVectors(B.sub(A), Cc.sub(A));
      const flip = fn.dot(this.normal(pts[a][0], pts[a][1])) < 0;
      for (const [x, y, z] of faces) flip ? idx.push(x, z, y) : idx.push(x, y, z);
    }
    // a thin wall down to the surface so the edge reads as cloth thickness
    if (wall) {
      const R = ring.length, base = pos.length / 3;
      for (let i = 0; i < R; i++) {
        const [u, y] = ring[i];
        const p = this.point(u, y, 0.0015);
        pos.push(p.x, p.y, p.z);
        uv.push(uv[(ringStart + i) * 2], uv[(ringStart + i) * 2 + 1]);
      }
      for (let i = 0; i < R; i++) {
        const j = (i + 1) % R;
        idx.push(ringStart + i, base + i, ringStart + j, ringStart + j, base + i, base + j);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  /** A band all the way (or part way) around, between two heights. */
  band(uA, uB, yA, yB, off = 0.004, uSeg = 96, vSeg = 6) {
    return gridGeometry((u, v) => this.point(lerp(uA, uB, u), lerp(yA, yB, v), typeof off === "function" ? off(v) : off), uSeg, vSeg, { closedU: uB - uA >= 0.999 });
  }
}

export function profileSurface(profile, offset = 0) {
  return new Surface((u, y) => profile.point(u, y, offset));
}
