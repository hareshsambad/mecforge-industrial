/**
 * Builds the solid 3D pistons from scripts/piston-specs.mjs into public/models/*.bin
 * Usage: npm run models            (all)
 *        npm run models -- k76     (just one)
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import * as THREE from "three";
import { Brush, Evaluator, SUBTRACTION, ADDITION } from "three-bvh-csg";
import { specs } from "./piston-specs.mjs";

const OUT = path.join(process.cwd(), "public/models");
fs.mkdirSync(OUT, { recursive: true });

// Surface finish stored per vertex; the shader reads it.
const TURNED = 0, CAST = 1, BORED = 2, MILLED = 3;
const N = 180;

const evaluator = new Evaluator();
evaluator.useGroups = false;
evaluator.attributes = ["position", "normal", "zone"];
const mat = new THREE.MeshBasicMaterial();

function toBrush(pos, nor, zone) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("zone", new THREE.Float32BufferAttribute(zone, 1));
  const b = new Brush(g, mat);
  b.updateMatrixWorld(true);
  return b;
}

/** Revolve a profile [[r, y], ...] listed from the top axis point, outwards and down. */
function revolve(profile, zone, n = N) {
  const pts = profile.filter((p, i) => i === 0 || Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1]) > 1e-4);
  const segN = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const dr = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
    const l = Math.hypot(dr, dy);
    segN.push([-dy / l, dr / l]);
  }
  const blend = (a, b) => {
    if (!b || a[0] * b[0] + a[1] * b[1] < Math.cos((34 * Math.PI) / 180)) return a;
    const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
    return [x / l, y / l];
  };
  const pos = [], nor = [], zn = [];
  const put = (p, m, a) => {
    pos.push(p[0] * Math.cos(a), p[1], p[0] * Math.sin(a));
    nor.push(m[0] * Math.cos(a), m[1], m[0] * Math.sin(a));
    zn.push(zone);
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1];
    const nA = blend(segN[i], segN[i - 1]), nB = blend(segN[i], segN[i + 1]);
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) % n / n) * Math.PI * 2;
      if (A[0] > 1e-6) { put(A, nA, a0); put(A, nA, a1); put(B, nB, a0); }
      if (B[0] > 1e-6) { put(A, nA, a1); put(B, nB, a1); put(B, nB, a0); }
    }
  }
  return toBrush(pos, nor, zn);
}

/** Closed 2D outline [[u, v], ...] extruded along X (u = z, v = y) or Y (u = x, v = z). */
function extrude(outline, from, to, zone, axis = "x") {
  const shape = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v)));
  let g = new THREE.ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, from);
  if (axis === "x") g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)));
  else g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
  if (g.index) g = g.toNonIndexed();
  smooth(g, 34);
  const c = g.attributes.position.count;
  return toBrush([...g.attributes.position.array], [...g.attributes.normal.array], new Array(c).fill(zone));
}

/** Angle-limited smooth normals for non-indexed geometry. */
function smooth(g, deg) {
  const p = g.attributes.position, lim = Math.cos((deg * Math.PI) / 180);
  const map = new Map(), fn = [];
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    v.forEach((q, k) => q.fromBufferAttribute(p, i + k));
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    fn.push(n);
    for (let k = 0; k < 3; k++) {
      const key = v[k].toArray().map((x) => Math.round(x * 1e3)).join();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(i / 3);
    }
  }
  const out = new Float32Array(p.count * 3), q = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const f = fn[(i / 3) | 0];
    s.set(0, 0, 0);
    const seen = [];
    for (const j of map.get(q.fromBufferAttribute(p, i).toArray().map((x) => Math.round(x * 1e3)).join())) {
      if (fn[j].dot(f) > lim && !seen.some((m) => m.dot(fn[j]) > 0.9999)) { s.add(fn[j]); seen.push(fn[j]); }
    }
    s.normalize().toArray(out, i * 3);
  }
  g.setAttribute("normal", new THREE.BufferAttribute(out, 3));
}

const circle = (cu, cv, r, n = 72) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [cu + r * Math.cos(a), cv + r * Math.sin(a)];
});
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
function roundRect(u0, u1, v0, v1, r) {
  const q = Math.PI / 2;
  return [...arc(u1 - r, v0 + r, r, -q, 0, 8), ...arc(u1 - r, v1 - r, r, 0, q, 8), ...arc(u0 + r, v1 - r, r, q, 2 * q, 8), ...arc(u0 + r, v0 + r, r, 2 * q, 3 * q, 8)];
}
const op = (a, b, o) => { const r = evaluator.evaluate(a, b, o); r.updateMatrixWorld(true); return r; };
const cut = (a, b) => op(a, b, SUBTRACTION);

/** Crown profile from the axis out to the bowl rim. */
function bowlProfile(b, H) {
  if (!b || b.type === "flat") return [[0, H]];
  const { r, depth: d } = b;
  if (b.type === "cone") {
    // steep funnel with a rounded bottom and a small rim chamfer
    const br = r * 0.3, slope = Math.atan2(d * 0.86, r - br);
    const bottom = Array.from({ length: 11 }, (_, i) => {
      const a = (slope * i) / 10;
      const R = br / Math.sin(slope);
      return [R * Math.sin(a), H - d + R * (1 - Math.cos(a))];
    });
    return [...bottom, [r - 1.2, H - 1.2], [r, H]];
  }
  if (b.type === "sphere") {
    // turned dish: nearly a half ball, with a short straight wall at the rim
    const wall = Math.min(3, d * 0.14), pts = [];
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * (Math.PI / 2);
      pts.push([(r - 0.3) * Math.sin(a), H - wall - (d - wall) * Math.cos(a)]);
    }
    return [...pts, [r, H - 0.7], [r + 0.7, H]];
  }
  if (b.type === "round") {
    // hemispherical cup with a shallow cone in the middle
    const k = r * 0.42, floor = H - d;
    const pts = [[0, floor + d * 0.2]];
    for (let i = 1; i <= 6; i++) pts.push([(r * 0.34 * i) / 6, floor + d * 0.2 * (1 - i / 6) ** 1.35]);
    pts.push(...arc(r - k, floor + k, k, -Math.PI / 2, 0, 14).map(([x, y]) => [x, y]));
    return [...pts, [r, H - 0.8], [r + 0.8, H]];
  }
  // omega: central cone, rounded trough, slightly closed lip
  const lip = b.lip ?? 2, k = Math.min(d * 0.42, r * 0.3), floor = H - d, peak = floor + d * (b.peak ?? 0.62);
  const pts = [[0, peak], [r * 0.05, peak - 0.2]];
  const inner = r - 2 * k + lip * 0.3;
  pts.push([Math.max(inner, r * 0.35), floor + k * 0.35]);
  pts.push(...arc(r - k, floor + k, k, -Math.PI * 0.62, 0, 16));
  pts.push([r - lip * 0.55, H - d * 0.22], [r - lip, H - 0.7], [r - lip + 0.7, H]);
  return pts;
}

function outer(s, { grooves = true, over = 0, bowl = true } = {}) {
  const R = s.D / 2 + over, H = s.H + over, p = bowl ? bowlProfile(s.bowl, H) : [[0, H]];
  p.push([R - 0.8, H], [R, H - 0.8]);
  if (grooves) {
    const all = [...(s.fine ?? []), ...s.grooves].sort((a, b) => a[0] - b[0]);
    for (const [t, h, d] of all) {
      const c = h > 1.5 ? 0.35 : 0.15;
      p.push([R, s.H - t + c], [R - c, s.H - t], [R - d, s.H - t], [R - d, s.H - t - h]);
      if (s.step && Math.abs(s.step[0] - t - h) < 0.2) {
        const [st, sh, sd] = s.step;
        p.push([R - sd - 0.2, s.H - st], [R - sd, s.H - st - 0.2], [R - sd, s.H - st - sh], [R - 0.2, s.H - st - sh], [R, s.H - st - sh - 0.2]);
        continue;
      }
      p.push([R - c, s.H - t - h], [R, s.H - t - h - c]);
      if (s.skirtChamfer && Math.abs(s.skirtChamfer[0] - t - h) < 0.2) {
        const [, ch, cd] = s.skirtChamfer;
        p.splice(-2, 2, [R - cd * 3, s.H - t - h], [R - cd * 2, s.H - t - h - 0.4], [R - cd, s.H - t - h - ch], [R, s.H - t - h - ch - 0.2]);
      }
    }
  }
  p.push([R, 0.9], [R - 0.9, 0], [0, 0]);
  return revolve(p, over ? CAST : TURNED);
}

function cavity(s) {
  const R = s.D / 2, wall = Math.max(4.4, s.D * 0.058);
  const gTop = s.grooves[(s.ringGrooves ?? 3) - 1], belt = s.H - gTop[0] - gTop[1];
  const ri = R - wall, rt = R - gTop[2] - wall * 1.15;
  const bowlD = s.bowl.type === "flat" ? 0 : s.bowl.depth;
  const top = s.H - Math.max(bowlD + s.D * 0.075, s.D * 0.13);
  const k = Math.min(9, (top - (s.H - s.KH)) * 0.45);
  const profile = [[0, top], ...arc(Math.min(rt, ri) - k, top - k, k, Math.PI / 2, 0, 10)];
  profile.push([rt, belt - 1], [ri, belt - 9], [ri + 0.6, 7], [ri + 2, 5], [ri + 2, -5], [0, -5]);
  let c = revolve(profile, CAST, 96);
  // leave the pin bosses and their webs standing
  const py = s.H - s.KH, br = s.pin * 0.5 + Math.max(5.5, s.D * 0.07), gap = s.D * 0.17;
  const boss = [[br * 0.9, s.H], ...arc(0, py, br, 0, -Math.PI, 28).map(([u, v]) => [u, v]), [-br * 0.9, s.H]];
  c = cut(c, extrude(boss.reverse(), gap, R + 4, CAST));
  c = cut(c, extrude(boss, -R - 4, -gap, CAST));
  return c;
}

function build(s, stage = "finished") {
  const R = s.D / 2, py = s.H - s.KH;
  if (stage === "blank") {
    // rough casting: oversize, no grooves, with the feeder still on the crown
    let b = cut(outer(s, { grooves: false, over: 2.4, bowl: false }), cavity(s));
    const riser = revolve([[0, s.H + 17], [11, s.H + 17], [13, s.H + 15.5], [15, s.H - 1], [0, s.H - 1]], CAST, 72);
    return op(b, riser, ADDITION);
  }
  let m = cut(outer(s), cavity(s));
  if (stage === "turned") return m;

  if (s.window) {
    const { x, w, top, round = 6 } = s.window;
    const o = roundRect(-w, w, -20, s.H - top, round);
    m = cut(m, extrude(o, x, R + 6, MILLED));
    m = cut(m, extrude(o, -R - 6, -x, MILLED));
  }
  m = cut(m, extrude(circle(0, py, s.pin / 2, 96), -R - 6, R + 6, BORED));
  const face = s.window ? s.window.x : Math.sqrt(R * R - (s.pin / 2) ** 2);
  for (const sx of [1, -1]) {
    const a = sx * (face - 4.8), b = sx * (face - 3.2);
    m = cut(m, extrude(circle(0, py, s.pin / 2 + 1.1, 96), Math.min(a, b), Math.max(a, b), BORED));
  }
  if (s.arch) {
    const o = Array.from({ length: 64 }, (_, i) => {
      const a = (i / 64) * Math.PI * 2;
      return [s.arch.a * Math.cos(a), -0.01 + s.arch.b * Math.sin(a)];
    });
    m = cut(m, extrude(o, -R - 6, R + 6, MILLED));
  }
  for (const [x, z, r, d] of s.valves ?? []) m = cut(m, extrude(circle(x, -z, r, 96), s.H - d, s.H + 5, MILLED, "y"));

  // oil drain holes, and the filed notches on the 76 mm piston
  const hole = (deg, y, r, from, to, tilt = 0) => {
    const g = new THREE.CylinderGeometry(r, r, to - from, 24).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI / 2 + tilt));
    g.translate((from + to) / 2, y, 0);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY((-deg * Math.PI) / 180));
    const c = g.attributes.position.count;
    return toBrush([...g.attributes.position.array], [...g.attributes.normal.array], new Array(c).fill(BORED));
  };
  if (s.drains) {
    for (const [t, n, r, first] of s.drains) for (let i = 0; i < n; i++) {
      const deg = first + (i / n) * 360;
      // no hole where it would run into the pin boss
      if (Math.abs(Math.sin((deg * Math.PI) / 180)) * R < s.pin * 0.62) continue;
      m = cut(m, hole(deg, s.H - t, r, R - s.D * 0.17, R + 3));
    }
    return m;
  }
  const oil = s.grooves[2], oy = s.H - oil[0] - oil[1] / 2;
  for (const deg of s.drainNotch ? [38, 142, 218, 322] : [52, 78, 102, 128, 232, 258, 282, 308]) {
    m = cut(m, hole(deg, oy - (s.drainNotch ? 0.9 : 0), s.drainNotch ? 1.25 : 1.1, R - s.D * 0.17, R + 3));
    if (s.drainNotch) m = cut(m, hole(deg, oy - 2.6, 1.7, R - 3.4, R + 4, -0.18));
  }
  return m;
}

/** Store the change from the previous element, one byte-plane at a time. Gzip likes this far better. */
function pack(a, stride, bytes) {
  const n = a.length / stride, out = Buffer.alloc(a.length * bytes);
  let at = 0;
  for (let c = 0; c < stride; c++) for (let b = 0; b < bytes; b++) {
    let prev = 0;
    for (let i = 0; i < n; i++) { const v = a[i * stride + c]; out[at++] = ((v - prev) >> (8 * b)) & 255; prev = v; }
  }
  return out;
}

/** Weld, quantise, pack and gzip. Layout: u32 header length, JSON header, then index, position, normal, zone. */
function write(name, brush, s) {
  const g = brush.geometry, P = g.attributes.position, Nn = g.attributes.normal, Z = g.attributes.zone;
  const count = g.index ? g.index.count : P.count;
  const S = 32760 / 100; // int16 per mm, good for parts up to 100 mm from centre
  const map = new Map(), pos = [], nor = [], zone = [], idx = [];
  const tri = [];
  for (let i = 0; i < count; i++) {
    const j = g.index ? g.index.getX(i) : i;
    const p = [P.getX(j), P.getY(j) - s.H / 2, P.getZ(j)].map((v) => Math.round(v * S));
    const l = Math.hypot(Nn.getX(j), Nn.getY(j), Nn.getZ(j)) || 1;
    const n = [Nn.getX(j), Nn.getY(j), Nn.getZ(j)].map((v) => Math.round((v / l) * 126));
    const z = Math.round(Z.getX(j));
    const key = p.join() + "|" + n.join() + "|" + z;
    let k = map.get(key);
    if (k === undefined) { k = map.size; map.set(key, k); pos.push(...p); nor.push(...n, 0); zone.push(z); }
    tri.push(k);
    if (tri.length === 3) {
      const [a, b, c] = tri, same = (x, y) => pos[x * 3] === pos[y * 3] && pos[x * 3 + 1] === pos[y * 3 + 1] && pos[x * 3 + 2] === pos[y * 3 + 2];
      if (!same(a, b) && !same(b, c) && !same(a, c)) idx.push(a, b, c);
      tri.length = 0;
    }
  }
  const verts = map.size;
  const I = verts > 65535 ? Uint32Array : Uint16Array;
  const { D, H, KH, pin, window: win, coat, grooves, ringGrooves = 3 } = s;
  const head = { verts, idx: idx.length, wide: I === Uint32Array, scale: 1 / S, D, H, KH, pin, face: win ? win.x : null, coat: coat ?? null, rings: grooves.slice(0, ringGrooves) };
  let hb = Buffer.from(JSON.stringify(head));
  hb = Buffer.concat([hb, Buffer.alloc((4 - (hb.length % 4)) % 4, 32)]);
  const len = Buffer.alloc(4); len.writeUInt32LE(hb.length);
  const raw = Buffer.concat([len, hb, pack(idx, 1, I.BYTES_PER_ELEMENT), pack(pos, 3, 2), pack(nor, 4, 1), pack(zone, 1, 1)]);
  const gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(path.join(OUT, `${name}.bin`), gz);
  console.log(name.padEnd(16), `${idx.length / 3} tris`, `${verts} verts`, `${(gz.length / 1024).toFixed(0)} KB`);
}

const only = process.argv.slice(2);
for (const [name, s] of Object.entries(specs)) {
  if (only.length && !only.includes(name)) continue;
  write(name, build(s), s);
  if (name === "k76") {
    write("k76-blank", build(s, "blank"), s);
    write("k76-turned", build(s, "turned"), s);
  }
}
