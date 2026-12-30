// Models for the app's illustrations. Rendered to images by art/render.ts, never shipped to phones.
import * as THREE from 'three';
import { edgeTable, triTable } from 'three/addons/objects/MarchingCubes.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rnd();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...o });
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, typeof mat === 'object' ? mat : matte(mat));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + h - r)
    .quadraticCurveTo(x + w, y + h, x + w - r, y + h).lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r)
    .lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return s;
}
/** Box with softened edges, sitting on y. */
function box(w, h, d, color, x, y, z, r = 0.03) {
  const g = new THREE.ExtrudeGeometry(roundedShape(w - 2 * r, d - 2 * r, 0.02), { depth: h - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 4 });
  g.rotateX(-Math.PI / 2).translate(0, r, 0);
  return mesh(g, color, x, y, z);
}
function scatter(geo, mat, count, place) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    o.scale.setScalar(1);
    o.rotation.set(0, 0, 0);
    place(o, c, i);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c);
  }
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------- cow: one smooth skin wrapped around blended shapes ----------
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function cone(p, a, b, ra, rb) {
  const ba = b.clone().sub(a), pa = p.clone().sub(a);
  const t = Math.min(1, Math.max(0, pa.dot(ba) / ba.lengthSq()));
  return pa.sub(ba.multiplyScalar(t)).length() - (ra + (rb - ra) * t);
}
function egg(p, c, r) {
  const q = p.clone().sub(c), k = q.clone().divide(r).length();
  return k < 1e-6 ? -Math.min(r.x, r.y, r.z) : (k * (k - 1)) / q.divide(r).divide(r).length();
}
export function cow({ skin, graze = false }) {
  const headA = graze ? V(1.06, 0.78, 0) : V(1.0, 1.5, 0), headB = graze ? V(1.3, 0.42, 0) : V(1.36, 1.27, 0);
  const ear = (s) => (graze ? V(0.98, 0.86, 0.24 * s) : V(0.95, 1.53, 0.25 * s));
  const leg = (p, x, z, k) => Math.min(
    smin(cone(p, V(x, 0.85, z), V(x + 0.03 * k, 0.42, z), 0.13, 0.068), cone(p, V(x + 0.03 * k, 0.42, z), V(x, 0.05, z), 0.066, 0.06), 0.05),
    cone(p, V(x, 0.07, z), V(x + 0.015, 0.03, z), 0.07, 0.078));
  const sdf = (p) => {
    let d = egg(p, V(-0.05, 1.02, 0), V(0.86, 0.39, 0.35));
    d = smin(d, egg(p, V(-0.62, 1.1, 0), V(0.3, 0.32, 0.31)), 0.18);
    d = smin(d, egg(p, V(0.5, 1.06, 0), V(0.32, 0.38, 0.29)), 0.18);
    d = smin(d, egg(p, V(0.42, 1.44, 0), V(0.2, 0.17, 0.12)), 0.14);
    d = smin(d, cone(p, V(0.6, 1.16, 0), headA, 0.24, 0.13), 0.16);
    d = smin(d, egg(p, V(0.78, graze ? 0.82 : 0.98, 0), V(0.16, 0.25, 0.04)), 0.12);
    d = smin(d, cone(p, headA, headB, 0.145, 0.088), 0.07);
    d = smin(d, egg(p, headB, V(0.09, 0.085, 0.105)), 0.05);
    for (const [x, z, k] of [[0.55, 0.17, 0], [0.48, -0.17, 0], [-0.68, 0.18, -1], [-0.58, -0.18, -1]]) d = smin(d, leg(p, x, z, k), 0.1);
    const q = p.clone(); q.z = Math.abs(q.z);
    d = smin(d, egg(q, ear(1), V(0.055, 0.075, 0.14)), 0.04);
    d = smin(d, cone(p, V(-0.88, 1.24, 0), V(-0.98, 0.72, 0.02), 0.035, 0.024), 0.05);
    return Math.min(d, egg(p, V(-0.985, 0.62, 0.02), V(0.05, 0.13, 0.05)));
  };
  const g = new THREE.Group();
  const body = mesh(polygonise(sdf, V(-1.15, -0.06, -0.48), V(1.55, 1.75, 0.48), 0.026), matte('#fff', { vertexColors: true }));
  const pos = body.geometry.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), t = new THREE.Color();
  const p = V(0, 0, 0);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    c.set(skin(p));
    const m = p.distanceTo(headB);
    if (m < 0.17) c.lerp(t.set('#e2b8a0'), Math.min(1, (0.17 - m) * 16));
    if (p.y < 0.085) c.set('#3a322c');
    if (p.x < -0.9 && p.y < 0.72) c.set('#3d332c');
    c.toArray(col, i * 3);
  }
  body.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(body);
  const dir = headB.clone().sub(headA).normalize(), up = V(-dir.y, dir.x, 0);
  for (const s of [1, -1]) {
    const eye = headA.clone().addScaledVector(dir, 0.15).addScaledVector(up, 0.045); eye.z = 0.112 * s;
    g.add(mesh(new THREE.SphereGeometry(0.026, 20, 16), matte('#17120f', { roughness: 0.25 }), ...eye.toArray()));
    const nose = headB.clone().addScaledVector(dir, 0.078).addScaledVector(up, 0.02); nose.z = 0.045 * s;
    g.add(mesh(new THREE.SphereGeometry(0.014, 12, 10), '#6b4538', ...nose.toArray()));
    const root = headA.clone().addScaledVector(up, 0.1).addScaledVector(dir, -0.02); root.z = 0.08 * s;
    const mid = root.clone().add(V(-0.02, 0.05, 0.075 * s)), tip = mid.clone().add(V(0.03, 0.11, 0.02 * s));
    const curve = new THREE.CatmullRomCurve3([root, mid, tip]);
    for (let i = 0; i < 70; i++) g.add(mesh(new THREE.SphereGeometry(0.032 * (1 - i / 86), 14, 10), '#efe3c8', ...curve.getPoint(i / 69).toArray()));
    const tag = box(0.018, 0.13, 0.11, '#f6c21c', 0, 0, 0, 0.008);
    const e = ear(s); tag.position.set(e.x + 0.075, e.y - 0.13, e.z + 0.03 * s); tag.rotation.y = -0.25 * s;
    g.add(tag, mesh(new THREE.SphereGeometry(0.014, 12, 10), '#c98f00', e.x + 0.088, e.y - 0.02, e.z + 0.03 * s));
  }
  return g;
}
function polygonise(f, lo, hi, step) {
  const n = hi.clone().sub(lo).divideScalar(step).ceil(), nx = n.x + 1, ny = n.y + 1, nz = n.z + 1;
  const at = (x, y, z) => V(lo.x + x * step, lo.y + y * step, lo.z + z * step), id = (x, y, z) => x + nx * (y + ny * z);
  const val = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) val[id(x, y, z)] = f(at(x, y, z));
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [1, 3], [2, 3], [0, 2], [4, 5], [5, 7], [6, 7], [4, 6], [0, 4], [1, 5], [3, 7], [2, 6]];
  const bits = [1, 2, 8, 4, 16, 32, 128, 64];
  const verts = [], index = [], cache = new Map();
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let cube = 0;
    const ids = corners.map(([a, b, c]) => id(x + a, y + b, z + c));
    ids.forEach((k, i) => { if (val[k] < 0) cube |= bits[i]; });
    if (!edgeTable[cube]) continue;
    for (let i = cube * 16; triTable[i] !== -1; i++) {
      const [a, b] = edges[triTable[i]], key = `${ids[a]}_${ids[b]}`;
      if (!cache.has(key)) {
        const [pa, pb] = [corners[a], corners[b]].map(([i, j, k]) => at(x + i, y + j, z + k));
        cache.set(key, verts.push(pa.lerp(pb, val[ids[a]] / (val[ids[a]] - val[ids[b]]))) - 1);
      }
      index.push(cache.get(key));
    }
  }
  const e = 0.004, normals = [];
  for (const p of verts) {
    const d = (x, y, z) => f(V(p.x + x, p.y + y, p.z + z)) - f(V(p.x - x, p.y - y, p.z - z));
    normals.push(...V(d(e, 0, 0), d(0, e, 0), d(0, 0, e)).normalize().toArray());
  }
  const g = new THREE.BufferGeometry().setFromPoints(verts);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  // Point every triangle outwards.
  const u = V(0, 0, 0), w = V(0, 0, 0);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    u.subVectors(verts[b], verts[a]).cross(w.subVectors(verts[c], verts[a]));
    if (u.dot(V(...normals.slice(a * 3, a * 3 + 3))) < 0) [index[i + 1], index[i + 2]] = [c, b];
  }
  g.setIndex(index);
  return g;
}
const wave = (p, k) => Math.sin(p.x * 5.1 + k) + Math.sin(p.y * 6.3 + p.x * 2 + k * 2) + Math.sin(p.z * 5.7 - p.x * 3 + k * 3);
export const skins = {
  red: (p) => (p.y < 0.72 && Math.abs(p.z) < 0.12 && p.y > 0.5 ? '#c07a4e' : '#a4532b'),
  pied: (p) => (wave(p, 1.3) > 0.35 ? '#2d2927' : '#f4efe6'),
  grey: (p) => (p.x > 0.35 ? '#b9b2a8' : '#dcd6cb'),
  black: () => '#3a3431',
  white: () => '#f1ebe0',
  brown: () => '#7a5236',
};

// ---------- small objects for empty pages and section cards ----------
const lathe = (pts, color, o) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64), matte(color, o));
export const props = {
  milk() {
    const g = new THREE.Group();
    const can = (x, z, s) => {
      const c = new THREE.Group();
      c.add(lathe([[0, 0], [0.42, 0], [0.46, 0.05], [0.46, 0.85], [0.42, 1.0], [0.27, 1.18], [0.25, 1.32], [0.32, 1.38], [0.32, 1.44], [0, 1.46]], '#cfdcdc', { roughness: 0.55, side: THREE.DoubleSide }));
      c.add(mesh(new THREE.TorusGeometry(0.465, 0.025, 12, 64).rotateX(Math.PI / 2), '#a9bdbd', 0, 0.2, 0), mesh(new THREE.TorusGeometry(0.465, 0.025, 12, 64).rotateX(Math.PI / 2), '#a9bdbd', 0, 0.82, 0));
      c.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 48), '#3f8270', 0, 1.48, 0), mesh(new THREE.TorusGeometry(0.12, 0.03, 12, 32), '#3f8270', 0, 1.56, 0));
      c.position.set(x, 0, z); c.scale.setScalar(s); g.add(c);
    };
    can(-0.35, 0, 1); can(0.62, 0.25, 0.72);
    return g;
  },
  feed() {
    const g = new THREE.Group();
    g.add(haystack(-0.35, -0.2, 0.68));
    for (const [x, z, k, r] of [[0.75, 0.35, 1, 0.3], [0.35, 0.85, 0.85, -0.3]]) {
      const s = mesh(new THREE.SphereGeometry(0.4, 40, 30).scale(0.85, 1.05, 0.65), '#e6d3ab', x, 0.4 * k, z); s.rotation.y = r; s.scale.setScalar(k);
      g.add(s, mesh(new THREE.SphereGeometry(0.12 * k, 20, 14), '#d3bb8a', x, 0.85 * k, z));
    }
    return g;
  },
  health() {
    const g = new THREE.Group();
    g.add(box(1.7, 1.05, 0.7, '#f7f3ea', 0, 0, 0, 0.12), box(0.62, 0.1, 0.16, '#3f8270', 0, 1.14, 0, 0.04));
    for (const x of [-0.26, 0.26]) g.add(box(0.1, 0.16, 0.16, '#3f8270', x, 1.02, 0, 0.03));
    g.add(box(0.18, 0.56, 0.06, '#de5f36', 0, 0.25, 0.36, 0.025), box(0.56, 0.18, 0.06, '#de5f36', 0, 0.44, 0.36, 0.025));
    const b = lathe([[0, 0], [0.17, 0], [0.19, 0.03], [0.19, 0.4], [0.09, 0.5], [0.09, 0.58], [0, 0.58]], '#a9d23f'); b.position.set(1.05, 0, 0.5);
    g.add(b, mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.13, 32), '#163f36', 1.05, 0.63, 0.5));
    return g;
  },
  money() {
    const g = new THREE.Group();
    const coins = (x, z, n) => { for (let i = 0; i < n; i++) g.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 64), i % 2 ? '#f3c04b' : '#e7ad2c', x + Math.sin(i * 2.1) * 0.02, 0.05 + i * 0.1, z + Math.cos(i * 1.7) * 0.02)); };
    coins(-0.75, 0, 5); coins(0, -0.1, 9); coins(0.75, 0.05, 13);
    const c = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 64), '#f3c04b', -0.25, 0.32, 0.62); c.rotation.set(1.25, 0, 0.25); g.add(c);
    return g;
  },
  staff() {
    const g = new THREE.Group();
    const person = (x, z, s, shirt, skin) => {
      const p = new THREE.Group();
      p.add(mesh(new THREE.CapsuleGeometry(0.3, 0.42, 12, 32).scale(1, 1, 0.8), shirt, 0, 0.5, 0), mesh(new THREE.SphereGeometry(0.24, 40, 30), skin, 0, 1.2, 0));
      p.add(lathe([[0, 1.62], [0.1, 1.56], [0.2, 1.42], [0.44, 1.3], [0.45, 1.28], [0.2, 1.34], [0, 1.4]], '#dcb566', { side: THREE.DoubleSide }));
      for (const k of [1, -1]) p.add(mesh(new THREE.SphereGeometry(0.022, 14, 10), '#17120f', 0.085 * k, 1.22, 0.23));
      p.position.set(x, 0, z); p.scale.setScalar(s); p.rotation.y = 0.15; g.add(p);
    };
    person(-0.5, 0, 1.02, '#3f8270', '#a9714c'); person(0.5, 0.2, 0.94, '#de7a4a', '#8f5c3c');
    return g;
  },
};

// ---------- farm ----------
function tree(x, z, h, r) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.13, h, 16), '#8a5a3a', 0, h / 2, 0));
  const blobs = Array.from({ length: 7 }, (_, i) => ({ c: V(i ? between(-0.6, 0.6) * r : 0, h + between(0, 0.8) * r, i ? between(-0.6, 0.6) * r : 0), r: r * (i ? between(0.5, 0.68) : 0.85) }));
  for (const b of blobs) g.add(mesh(new THREE.SphereGeometry(b.r * 0.95, 24, 18), '#4c8436', ...b.c.toArray()));
  const leaf = new THREE.SphereGeometry(0.085, 8, 6).scale(1, 0.75, 0.3);
  g.add(scatter(leaf, matte('#fff'), 6500, (o, c) => {
    const b = blobs[Math.floor(rnd() * blobs.length)], n = V(between(-1, 1), between(-1, 1), between(-1, 1)).normalize();
    o.position.copy(b.c).addScaledVector(n, b.r * between(0.96, 1.08));
    o.lookAt(o.position.clone().add(n).add(V(between(-0.7, 0.7), between(-0.2, 0.9), between(-0.7, 0.7))));
    c.setHSL(between(0.25, 0.33), between(0.38, 0.55), between(0.32, 0.5));
  }));
  g.position.set(x, 0, z);
  return g;
}
function haystack(x, z, s) {
  const g = new THREE.Group();
  const prof = (t) => (t < 0.45 ? 0.8 + 0.25 * Math.sin((t / 0.45) * 1.6) : 1.05 * Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.55) ** 1.7)));
  const pts = Array.from({ length: 40 }, (_, i) => new THREE.Vector2(prof(i / 39) * 0.97, (i / 39) * 2));
  g.add(mesh(new THREE.LatheGeometry(pts, 48), '#d9ab52'));
  g.add(scatter(new THREE.CapsuleGeometry(0.012, 0.3, 3, 6), matte('#fff'), 5200, (o, c) => {
    const t = rnd() ** 0.8, a = rnd() * Math.PI * 2, r = prof(t);
    o.position.set(Math.cos(a) * r, t * 2, Math.sin(a) * r);
    o.rotation.set(between(-0.45, 0.45) - Math.sin(a) * t * -1.1, a, between(-0.45, 0.45) + Math.cos(a) * t * 1.1);
    c.setHSL(between(0.105, 0.13), between(0.55, 0.72), between(0.52, 0.72));
  }));
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), '#9a6a40', 0, 2.1, 0));
  g.position.set(x, 0, z); g.scale.setScalar(s);
  return g;
}
function shed() {
  const g = new THREE.Group(), W = 6.2, D = 3;
  g.add(box(W, 0.16, D, '#e9dfcc', 0, 0, 0, 0.05), box(W - 0.3, 1.0, 0.14, '#f4ead7', 0, 0.16, -D / 2 + 0.2));
  g.add(box(0.14, 1.0, D - 0.4, '#f4ead7', -W / 2 + 0.2, 0.16, 0));
  for (const x of [-2.85, -0.95, 0.95, 2.85]) {
    g.add(box(0.14, 2.3, 0.14, '#c98a55', x, 0.16, D / 2 - 0.2), box(0.14, 3.0, 0.14, '#c98a55', x, 0.16, -D / 2 + 0.2));
  }
  g.add(box(W, 0.14, 0.14, '#b87845', 0, 2.42, D / 2 - 0.2), box(W, 0.14, 0.14, '#b87845', 0, 3.1, -D / 2 + 0.2));
  // Corrugated tin roof
  const roof = new THREE.PlaneGeometry(W + 0.9, D + 1.1, 520, 1).rotateX(-Math.PI / 2), pos = roof.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, Math.sin(pos.getX(i) * 26) * 0.035);
  roof.computeVertexNormals();
  const tin = mesh(roof, matte('#3f8270', { side: THREE.DoubleSide, roughness: 0.7 }), 0, 2.96, 0);
  tin.rotation.x = 0.252;
  g.add(tin);
  // Feeding trough
  g.add(box(4.6, 0.42, 0.62, '#d8784f', 0.35, 0.16, D / 2 - 0.62, 0.05), box(4.4, 0.1, 0.42, '#7a4630', 0.35, 0.53, D / 2 - 0.62, 0.03));
  g.add(scatter(new THREE.CapsuleGeometry(0.016, 0.2, 3, 6), matte('#fff'), 900, (o, c) => {
    o.position.set(between(-1.8, 2.5), between(0.6, 0.74), D / 2 - 0.62 + between(-0.18, 0.18));
    o.rotation.set(between(0, 3), between(0, 3), between(0, 3));
    c.setHSL(between(0.24, 0.3), between(0.45, 0.6), between(0.36, 0.55));
  }));
  return g;
}
export function farm() {
  const g = new THREE.Group();
  const island = (w, d, r, h, color, y) => {
    const m = mesh(new THREE.ExtrudeGeometry(roundedShape(w, d, r), { depth: h, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 5, curveSegments: 40 }).rotateX(-Math.PI / 2), color, 0, y, 0);
    return m;
  };
  g.add(island(12, 8.2, 3.4, 0.2, '#f1e6d2', -0.38), island(11.3, 7.5, 3.1, 0.06, '#7fa84c', -0.16));
  const inside = (x, z) => { const ax = Math.max(0, Math.abs(x) - 2.6), az = Math.max(0, Math.abs(z) - 0.7); return (ax / 3.0) ** 2.3 + (az / 3.0) ** 2.3 < 1; };
  const path = (x, z) => Math.abs(x - 0.9 - Math.sin(z) * 0.15) < 0.55 && z > 1.0;
  g.add(scatter(new THREE.ConeGeometry(0.022, 0.12, 4), matte('#fff'), 42000, (o, c) => {
    let x, z; do { x = between(-5.7, 5.7); z = between(-3.8, 3.8); } while (!inside(x, z) || path(x, z));
    o.position.set(x, -0.0, z); o.rotation.set(between(-0.5, 0.5), rnd() * 3, between(-0.5, 0.5)); o.scale.setScalar(between(0.6, 1.25));
    c.setHSL(between(0.225, 0.27), between(0.38, 0.5), between(0.4, 0.55));
  }));
  for (let i = 0; i < 4; i++) g.add(box(1.0, 0.1, 0.5, '#efe5d2', 0.9 + Math.sin(1.35 + i * 0.68) * 0.15, -0.07, 1.4 + i * 0.68, 0.045));
  const s = shed(); s.position.set(0.7, 0, -1.1); g.add(s);
  const put = (o, x, y, z, ry, k = 1) => { const c = cow(o); c.position.set(x, y, z); c.rotation.y = ry; c.scale.setScalar(k); g.add(c); };
  put({ skin: skins.grey }, -0.9, 0.16, -1.25, -1.5, 0.95);
  put({ skin: skins.pied }, 0.7, 0.16, -1.25, -1.62, 0.98);
  put({ skin: skins.red }, 2.4, 0.16, -1.25, -1.5, 0.95);
  put({ skin: skins.red }, -2.5, 0, 1.75, -0.35, 1.12);
  put({ skin: skins.pied, graze: true }, 3.1, 0, 2.0, 0.5 + Math.PI, 1.02);
  g.add(haystack(-3.95, -0.5, 1.02), haystack(-3.1, -2.2, 0.8));
  g.add(tree(4.95, -0.5, 1.7, 0.95), tree(-4.75, 1.35, 1.15, 0.6), tree(4.6, 1.15, 0.7, 0.42), tree(-2.2, -3.0, 2.9, 0.95));
  for (const [x, z, r] of [[-0.35, 1.0, 0.3], [-0.85, 1.25, -0.2]]) {
    const sack = mesh(new THREE.SphereGeometry(0.3, 28, 20).scale(0.8, 1.05, 0.6), '#e6d3ab', x, 0.28, z); sack.rotation.y = r;
    g.add(sack, mesh(new THREE.SphereGeometry(0.09, 16, 12), '#d3bb8a', x, 0.6, z));
  }
  return g;
}

export function render({ kind, width, height, background }) {
  const scene = new THREE.Scene();
  if (background) scene.background = new THREE.Color(background);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  document.body.append(renderer.domElement);
  const big = kind === 'farm', size = big ? 8.5 : 1.9;
  // Many weak lights: a cluster for the sun gives soft shadows, a ring for the sky darkens corners.
  const lamp = (color, power, x, y, z, map) => {
    const l = new THREE.DirectionalLight(color, power); l.position.set(x, y, z).multiplyScalar(size);
    l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.bias = -0.0006; l.shadow.normalBias = big ? 0.025 : 0.012; l.shadow.radius = 3;
    Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 5 });
    scene.add(l);
  };
  for (let i = 0; i < 6; i++) lamp('#fff0d8', 0.52, -1.05 + Math.cos(i * 1.047) * 0.07, 1.35 + Math.sin(i * 1.047) * 0.07, 1.0, big ? 2048 : 1024);
  for (let i = 0; i < 6; i++) lamp('#dcebf2', 0.2, Math.cos(i * 1.047 + 0.4) * 0.9, 1, Math.sin(i * 1.047 + 0.4) * 0.9, 1024);
  scene.add(new THREE.HemisphereLight('#e8f3f6', '#cfc6a4', 1.15));

  const cam = new THREE.PerspectiveCamera(big ? 16.6 : 22, width / height, 0.1, 100);
  if (big) {
    scene.add(farm());
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#2b4a4f', opacity: 0.22 }));
    floor.position.y = -0.46; floor.receiveShadow = true; scene.add(floor);
    cam.position.set(5.2, 8.6, 27); cam.lookAt(0.35, 1.0, 0);
  } else if (props[kind]) {
    scene.add(props[kind]());
    cam.position.set(2.2, 2.6, 6.2); cam.lookAt(0.05, 0.68, 0);
  } else if (kind.startsWith('cow-')) {
    const c = cow({ skin: skins[kind.slice(4)] }); c.rotation.y = -0.62; scene.add(c);
    cam.position.set(1.0, 1.75, 4.1); cam.lookAt(0.62, 1.12, 0.25);
  } else {
    const c = cow({ skin: skins.red }); c.rotation.y = kind === 'icon' ? -0.62 : -0.5; scene.add(c);
    if (kind === 'icon') { cam.position.set(1.15, 1.72, 3.1); cam.lookAt(0.8, 1.36, 0.45); }
    else { cam.position.set(0.6, 1.9, 6.2); cam.lookAt(0.12, 0.82, 0); }
  }
  renderer.render(scene, cam);
}
