// Природа и улицы: рельеф, река, дороги, деревья, жилые дома, небо и время суток
import * as THREE from 'three';
import { C, Batch, rnd, pick, glow } from './core.js';
import { plan, ribbon, noise, smooth } from './roads.js';

export const winter = () => { const m = new Date().getMonth(); return m === 11 || m < 2; };

export function terrain(w) {
  const P = w.plan = plan(), { scene, mats } = w, W = w.winter; w.occ = [];
  // земля
  const S = 560, n = w.phone ? 130 : 190, g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-Math.PI / 2); const a = g.attributes.position, col = new Float32Array(a.count * 3), c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), y = P.ground(x, z); a.setY(i, y); const k = noise(x * 0.09, z * 0.09), rv = P.river.near(x, z).d;
    if (W) c.set(0x7f9a62).lerp(c2.set(0xeaf0f6), smooth(0.2, 0.62, k + y * 0.03)); else c.set(0x6fa04a).lerp(c2.set(0x8fbb5c), k).lerp(c2.set(0x7c8a66), smooth(14, 34, y));
    if (rv < 15) c.lerp(c2.set(0xb7a684), smooth(15, 9, rv)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); land.receiveShadow = true; scene.add(land);
  // вода
  w.water = new THREE.MeshStandardMaterial({ color: 0x3d8fb5, roughness: 0.16, metalness: 0.25, side: THREE.DoubleSide }); scene.add(ribbon(P.river, 15, 0, 0, { y: -1.35, mat: w.water, step: 3 }));
  // дороги
  P.roads.forEach(r => { if (r.walk) scene.add(ribbon(r, r.walk, 0.07, W ? 0xc9ccd0 : 0xc4bcae)); }); P.roads.forEach(r => scene.add(ribbon(r, r.half, 0.14, 0x4b5057)));
  const b = new Batch(mats, {}), o = {};
  P.roads.forEach(r => { for (let s = 3; s < Math.min(r.p.length - 3, r === P.R4 || r === P.R5 ? 190 : 9999); s += 6) { r.at(s, 0, o); if (P.roads.some(q => q !== r && q.near(o.x, o.z).d < 7)) continue; b.box(0.16, 0.02, 2.4, 0xf4f1e6, o.x, o.y + 0.16, o.z, 0, o.a, 0); } });
  w.zebras = []; w.zebra = (r, s) => { w.zebras.push({ r, s, wait: 0, busy: 0 }); r.at(s, 0, o); for (let k = -3; k <= 3; k++) b.box(0.5, 0.02, 2.6, 0xf7f5ee, o.x + o.rx * k, o.y + 0.17, o.z + o.rz * k, 0, o.a, 0); };
  [[-28, 33], [26, 36], [-60, 23], [-10, -46]].forEach(([x, z]) => w.zebra(P.R1, P.R1.near(x, z).s)); [[-40, -4], [4, -6], [40, -7]].forEach(([x, z]) => w.zebra(P.R2, P.R2.near(x, z).s));
  // мост
  const R3 = P.R3, br = []; for (let i = P.cross - 15; i <= P.cross + 15; i++) br.push(i);
  br.forEach(i => { R3.at(i, 0, o); b.box(9.4, 0.7, 1.15, 0xb9b2a4, o.x, o.y - 0.3, o.z, 0, o.a, 0); [-4.4, 4.4].forEach(q => { b.box(0.25, 0.16, 1.15, 0xf1ede4, o.x + o.rx * q, o.y + 1.15, o.z + o.rz * q, 0, o.a, 0); if (i % 3 === 0) b.box(0.3, 1.1, 0.3, 0xe6e0d4, o.x + o.rx * q, o.y + 0.6, o.z + o.rz * q, 0, o.a, 0); }); });
  [-7, 7].forEach(k => { R3.at(P.cross + k, 0, o); b.box(8, 5, 1.4, 0xa49c8d, o.x, o.y - 3, o.z, 0, o.a, 0); });
  // разворот у сервера
  R3.at(R3.L, 0, o); w.turn = { x: o.x + Math.sin(o.a) * 7, z: o.z + Math.cos(o.a) * 7, a: o.a, y: o.y }; b.cyl(9.6, 9.6, 0.12, 0x4b5057, w.turn.x, o.y + 0.07, w.turn.z, 40); b.cyl(3.4, 3.6, 0.5, 0xc9c2b4, w.turn.x, o.y + 0.25, w.turn.z, 30); b.cyl(3, 3, 0.1, W ? 0xe8eef4 : 0x74a550, w.turn.x, o.y + 0.52, w.turn.z, 30);
  b.build(scene);
}

// деревья — инстансами
export function forest(w) {
  const P = w.plan, W = w.winter, T = [], K = []; const ok = (x, z, r) => P.roadDist(x, z) > r + 3.4 && P.river.near(x, z).d > 12 && !w.occ.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r) && Math.hypot(x - P.SERVER.x, z - P.SERVER.z) > 33;
  const add = (x, z, s, con) => (con ? K : T).push([x, P.ground(x, z), z, s]);
  (w.treesAt || []).forEach(q => add(q[0], q[1], q[2] || 1, q[3]));
  const o = {}; [P.R1, P.R2].forEach(r => { for (let s = 0; s < r.p.length; s += 9) [1, -1].forEach(q => { r.at(s + (q > 0 ? 0 : 4), q * (r.walk + 0.9), o); if (P.roads.every(e => e === r || e.near(o.x, o.z).d > 8) && !w.occ.some(e => Math.hypot(e.x - o.x, e.z - o.z) < e.r * 0.86) && !w.site.shops.concat(w.site.hub).some(e => Math.hypot(e.x + Math.sin(e.ry) * 7 - o.x, e.z + Math.cos(e.ry) * 7 - o.z) < 5.2)) add(o.x, o.z, rnd(0.65, 0.85)); }); });
  const N = w.phone ? 900 : 2000; w.site.shops.concat(w.site.hub).forEach(q => { const f = 14; w.occ.push({ x: q.x + Math.sin(q.ry) * f, z: q.z + Math.cos(q.ry) * f, r: 7 }); }); for (let i = 0; i < N; i++) { const far = rnd() < 0.72, x = rnd(-1, 1) * (far ? 235 : 105), z = rnd(-1, 1) * (far ? 225 : 105); if (noise(x * 0.03 + 5, z * 0.03) < (far ? 0.42 : 0.3) || !ok(x, z, 1.7)) continue; add(x, z, rnd(0.8, 1.45), rnd() < (Math.hypot(x, z) > 115 ? 0.72 : 0.25)); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), mat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  const inst = (geo, L, f) => { const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((t, i) => { const r = f(t, i); q.setFromAxisAngle(Y, i * 2.1); M.compose(v.set(t[0] + r[0], t[1] + r[1], t[2] + r[2]), q, sc.set(r[3], r[4], r[3])); m.setMatrixAt(i, M); m.setColorAt(i, c.set(r[5])); }); m.castShadow = m.receiveShadow = true; w.scene.add(m); };
  const G = W ? [0x8a9a63, 0x9aa36c, 0xa79a62, 0x7f9563] : [0x5f9e3f, 0x74ad47, 0x4f8f3d, 0x88b84e], tr = new THREE.CylinderGeometry(0.16, 0.24, 2, 6), bl = new THREE.IcosahedronGeometry(1.25, 1), cn = new THREE.ConeGeometry(1, 1, 8);
  inst(tr, T.concat(K), t => [0, t[3] * 0.9, 0, t[3], t[3], 0x7a5a3e]);
  inst(bl, T, (t, i) => [0, 2.7 * t[3], 0, t[3] * 1.1, t[3] * 1.05, G[i % 4]]); inst(bl, T, (t, i) => [0.6 * t[3], 3.5 * t[3], 0.3 * t[3], t[3] * 0.78, t[3] * 0.72, W && i % 2 ? 0xf2f6fa : G[(i + 1) % 4]]);
  const D = [0x3f7350, 0x35674a, 0x4a7f57]; [[1.7, 2.2, 2.1], [1.35, 2, 3.2], [0.95, 1.8, 4.3]].forEach(([r, h, y], k) => inst(cn, K, (t, i) => [0, y * t[3], 0, r * t[3], h * t[3], D[(i + k) % 3]])); if (W) inst(cn, K, t => [0, 4.75 * t[3], 0, 0.72 * t[3], 1.15 * t[3], 0xf4f8fc]);
}

// окна: светятся вечером
export function windows(w) {
  const L = [[], [], [], []]; const M = new THREE.Matrix4();
  w.win = (b, wd, h, x, y, z, ry) => { M.makeRotationY(ry).setPosition(x, y, z).premultiply(b.M); L[rnd() < 0.42 ? 0 : 1 + Math.floor(rnd(3))].push(M.clone().multiply(new THREE.Matrix4().makeScale(wd, h, 1))); };
  w.winBuild = () => { w.winMats = []; const g = new THREE.BoxGeometry(1, 1, 0.08); L.forEach((A, i) => { const m = new THREE.MeshStandardMaterial({ color: 0x5f7f98, roughness: 0.18, metalness: 0.35, emissive: [0x000000, 0xffc37a, 0xffdca6, 0xcfe4ff][i], emissiveIntensity: 0 }); w.winMats.push(m); const q = new THREE.InstancedMesh(g, m, A.length); A.forEach((e, k) => q.setMatrixAt(k, e)); w.scene.add(q); }); };
}

// жилые дома вдоль улиц
export function houses(w) {
  const P = w.plan, { scene, mats } = w, W = w.winter, b = new Batch(mats, {}), o = {}; let n = 0;
  const free = (x, z, r) => P.roadDist(x, z) > r + 2 && P.river.near(x, z).d > r + 13 && !w.occ.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r) && Math.hypot(x - P.SERVER.x, z - P.SERVER.z) > 45;
  const roof = new THREE.Shape(); roof.moveTo(-1, 0); roof.lineTo(1, 0); roof.lineTo(0, 1); roof.closePath();
  const gable = (wd, h, d, c, y) => { const g = new THREE.ExtrudeGeometry(roof, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.scale(wd / 2, h, d); b.add(b.s, g, c, 1, 0, y, 0, 0, Math.PI / 2, 0); };
  const house = (x, z, ry) => b.at(x, P.ground(x, z), z, ry, () => {
    const wd = rnd(7, 9), d = rnd(6, 7.4), fl = rnd() < 0.55 ? 2 : 1, h = fl * 2.8 + 0.4, c = pick([0xf1e6d2, 0xe9d3b0, 0xdfe5e4, 0xd9a583, 0xf4efe6, 0xc9d6c0]), rc = pick([0x9c4a36, 0x7a4032, 0x55606b, 0xa65f3a]);
    b.box(wd + 0.3, 0.5, d + 0.3, 0x9a948a, 0, 0.1, 0); b.box(wd, h, d, c, 0, h / 2 + 0.2, 0); gable(d + 1.3, 2.5, wd + 0.9, rc, h + 0.2); if (W) gable(d + 0.7, 2.42, wd + 0.5, 0xf3f7fb, h + 0.36); b.box(0.8, 2, 0.8, 0x8d5a45, wd * 0.26, h + 1.9, -d * 0.18);
    b.box(1.2, 2.1, 0.12, 0x6b4a33, 0, 1.4, d / 2 + 0.04); b.box(1.9, 0.14, 1.1, rc, 0, 2.65, d / 2 + 0.5); b.box(1.8, 0.24, 1, 0xb8b1a4, 0, 0.22, d / 2 + 0.6);
    for (let f = 0; f < fl; f++) { [-1, 1].forEach(q => { [q * wd * 0.31].forEach(X => { b.box(1.5, 1.5, 0.08, 0xffffff, X, 1.9 + f * 2.8, d / 2 + 0.02); w.win(b, 1.2, 1.2, X, 1.9 + f * 2.8, d / 2 + 0.05, 0); w.win(b, 1.2, 1.2, X, 1.9 + f * 2.8, -d / 2 - 0.03, 0); }); w.win(b, 1.2, 1.2, q * (wd / 2 + 0.03), 1.9 + f * 2.8, 0, Math.PI / 2); }); if (f) w.win(b, 1.2, 1.2, 0, 1.9 + f * 2.8, d / 2 + 0.05, 0); }
    if (rnd() < 0.7) { for (let k = -4; k <= 4; k++) if (Math.abs(k) > 0) b.box(0.12, 0.8, 0.12, 0xf2ede2, k * 1.2, 0.5, d / 2 + 3); [-3, 3].forEach(q => b.box(3.7, 0.1, 0.06, 0xf2ede2, q, 0.72, d / 2 + 3)); }
  });
  const block = (x, z, ry, fl) => b.at(x, P.ground(x, z), z, ry, () => {
    const wd = rnd(11, 15), d = rnd(8.5, 10.5), h = fl * 3 + 1.1, c = pick([0xd8b48c, 0xc98f6d, 0xe8dcc6, 0xcfd6d6, 0xb9735a, 0xe2cfa9, 0xa9b7b9]), t = pick([0xf6f1e7, 0xe5ddcf]), nx = Math.round(wd / 2.5), nz = Math.round(d / 2.8);
    b.box(wd + 0.4, 1.1, d + 0.4, 0x8d8a84, 0, 0.45, 0); b.box(wd, h, d, c, 0, h / 2, 0); b.box(wd + 0.6, 0.45, d + 0.6, t, 0, h, 0); b.box(wd - 0.5, 0.2, d - 0.5, W ? 0xf0f5fa : 0x8f8a80, 0, h + 0.2, 0); b.box(2.6, 1.7, 2.6, t, wd * 0.24, h + 1, -d * 0.15); if (rnd() < 0.5) { b.cyl(1.1, 1.1, 1.6, 0x9f8a70, -wd * 0.27, h + 1.3, 0, 12); b.cyl(0.1, 1.25, 0.7, 0x6f5f4e, -wd * 0.27, h + 2.4, 0, 12); }
    for (let f = 0; f < fl; f++) { const y = 2.5 + f * 3; if (f) b.box(wd + 0.1, 0.14, d + 0.1, t, 0, y - 1.35, 0);
      for (let i = 0; i < nx; i++) { const X = (i - (nx - 1) / 2) * (wd / nx); if (!(f === 0 && i === Math.floor(nx / 2))) w.win(b, 1.35, 1.6, X, y, d / 2 + 0.03, 0); w.win(b, 1.35, 1.6, X, y, -d / 2 - 0.03, 0); if (f && i % 3 === 1) { b.box(2.1, 0.14, 1, t, X, y - 1.1, d / 2 + 0.5); b.box(2.1, 0.75, 0.07, 0x6d7680, X, y - 0.7, d / 2 + 0.97); } }
      for (let i = 0; i < nz; i++) { const Z = (i - (nz - 1) / 2) * (d / nz); w.win(b, 1.3, 1.6, wd / 2 + 0.03, y, Z, Math.PI / 2); w.win(b, 1.3, 1.6, -wd / 2 - 0.03, y, Z, Math.PI / 2); } }
    b.box(1.7, 2.5, 0.14, 0x5a4636, (Math.floor(nx / 2) - (nx - 1) / 2) * (wd / nx), 1.7, d / 2 + 0.06); b.box(2.8, 0.2, 1.6, t, (Math.floor(nx / 2) - (nx - 1) / 2) * (wd / nx), 3.2, d / 2 + 0.8);
  });
  const glassT = (x, z, ry, fl) => b.at(x, P.ground(x, z), z, ry, () => { const wd = rnd(11, 13), d = rnd(10, 12), h = fl * 3; b.box(wd, h, d, pick([0x7f97a6, 0x8aa3a8, 0x6f8797]), 0, h / 2, 0); b.box(wd + 0.6, 0.7, d + 0.6, 0xe9ecee, 0, h, 0); b.box(wd * 0.5, 2.4, d * 0.5, 0xd7dbde, 0, h + 1.4, 0); b.cyl(0.07, 0.1, 5, 0x9aa0a6, 0, h + 5, 0, 6); for (let f = 0; f < fl; f++) { b.box(wd + 0.24, 0.35, d + 0.24, 0xe9ecee, 0, f * 3 + 0.2, 0); for (let i = 0; i < 4; i++) { const X = (i - 1.5) * wd / 4; [1, -1].forEach(q => w.win(b, wd / 4 - 0.25, 2.4, X, f * 3 + 1.65, q * (d / 2 + 0.03), 0)); const Z = (i - 1.5) * d / 4; [1, -1].forEach(q => w.win(b, d / 4 - 0.25, 2.4, q * (wd / 2 + 0.03), f * 3 + 1.65, Z, Math.PI / 2)); } } });
  const go = (r, side, off, from, to, step, kind) => { for (let s = from; s < to; s += step * rnd(0.92, 1.3)) { r.at(s, side * (off + rnd(2.2)), o); const ry = Math.atan2(-o.rx * side, -o.rz * side) + rnd(-0.07, 0.07), R = kind === 'h' ? 5.8 : 8; if (!free(o.x, o.z, kind === 'h' ? 4.6 : 6.6)) continue; w.occ.push({ x: o.x, z: o.z, r: R }); n++; if (kind === 'h') house(o.x, o.z, ry); else if (kind === 'g' && rnd() < 0.42) glassT(o.x, o.z, ry, Math.round(rnd(8, 14))); else block(o.x, o.z, ry, Math.round(kind === 'g' ? rnd(5, 9) : rnd(3, 6))); } };
  const L1 = P.R1.p.length, q = (x, z) => P.R1.near(x, z).s;
  go(P.R1, 1, 14.5, q(60, -34), q(-78, -10), 17, 'g'); go(P.R1, 1, 13.5, q(-79, 0), L1 - 12, 16, 'b'); go(P.R1, 1, 12, 0, q(-30, 34), 13.5, 'h'); go(P.R1, 1, 12, q(-30, 34), q(64, 26), 13.5, 'h'); go(P.R1, 1, 14, q(74, 8), q(72, -16), 16, 'b');
  go(P.R1, -1, 13.5, q(66, -28), q(-70, -26), 16, 'b'); go(P.R2, -1, 13, 8, P.R2.L - 8, 17, 'b'); go(P.R2, 1, 11.5, 10, P.R2.L - 8, 14, 'b');
  go(P.R6, 1, 10.5, 12, P.R6.L - 2, 12, 'h'); go(P.R6, -1, 10.5, 12, P.R6.L - 2, 12, 'h'); go(P.R5, 1, 11, 26, 150, 13, 'h'); go(P.R5, -1, 11, 50, 150, 13, 'h'); go(P.R4, 1, 11, 22, 110, 13, 'h'); go(P.R4, -1, 11, 22, 110, 13, 'h');
  go(P.R1, 1, 31, q(-30, 34), q(20, 34), 14, 'h'); go(P.R1, 1, 32, L1 * 0.02, q(-44, 34), 14, 'h'); go(P.R1, 1, 33, q(50, -40), q(-60, -34), 15, 'h'); go(P.R1, 1, 46, q(-40, 34), q(20, 34), 14, 'h');
  b.build(scene); w.houses = n;
}

// уличные фонари, лавочки
export function street(w) {
  const P = w.plan, b = new Batch(w.mats, {}), o = {}, L = []; [[P.R1, 5.9, 15], [P.R2, 5.2, 15], [P.R3, 4.6, 14]].forEach(([r, off, st]) => { for (let s = 6; s < r.p.length - 3; s += st) { const q = (s / st) % 2 < 1 ? 1 : -1; r.at(s, q * off, o); if (P.roads.some(e => e !== r && e.near(o.x, o.z).d < e.half + 1)) continue; const X = -o.rx * q, Z = -o.rz * q; b.cyl(0.07, 0.11, 5.4, 0x3c434b, o.x, o.y + 2.7, o.z, 7); b.box(0.12, 0.12, 1.7, 0x3c434b, o.x + X * 0.8, o.y + 5.35, o.z + Z * 0.8, 0, Math.atan2(X, Z), 0); L.push([o.x + X * 1.5, o.y, o.z + Z * 1.5]); } });
  b.build(w.scene); const M = new THREE.Matrix4(), hd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), w.lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), L.length); L.forEach((p, i) => hd.setMatrixAt(i, M.makeTranslation(p[0], p[1] + 5.26, p[2]))); w.scene.add(hd);
  const gl = glow(0xffb766, 13, 0, 0, 0.42); const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), gl.material, L.length); L.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(p[0], p[1] + 0.24, p[2]))); im.renderOrder = 1; im.userData.night = 0.42; im.visible = false; w.scene.add(im);
}

// ---------- время суток ----------
const T = {
  day: { sun: [70, 110, 60], sc: 0xffe9c4, si: 3.7, hs: 0xa9d0ff, hg: 0xa89472, hi: 1.15, top: 0x2f86e0, hor: 0xc4e2f7, fog: 0xc6dff0, fd: 0.0013, n: 0, ex: 0.98, bl: 0.06, wa: 0x3d8fb5 },
  dusk: { sun: [-120, 34, 70], sc: 0xffb070, si: 2.5, hs: 0xa9b4dc, hg: 0x84705f, hi: 1.05, top: 0x46609f, hor: 0xffc796, fog: 0xe3b89c, fd: 0.0011, n: 0.62, ex: 0.98, bl: 0.26, wa: 0x7d7fae },
  night: { sun: [-60, 100, 50], sc: 0x9db8ff, si: 0.75, hs: 0x5a74b8, hg: 0x2b2a3c, hi: 0.75, top: 0x070d24, hor: 0x26365f, fog: 0x18233f, fd: 0.0026, n: 1, ex: 1.12, bl: 0.4, wa: 0x18324f },
};
export const nowTime = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 7.6 && h < 16.6 ? 'day' : (h >= 16.6 && h < 18.3) || (h >= 6.4 && h < 7.6) ? 'dusk' : 'night'; };
export function daylight(w) {
  const { scene } = w, U = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, n: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 top,hor,sd,sc; uniform float n; float h(vec2 v){return fract(sin(dot(v,vec2(12.98,78.23)))*43758.5);} void main(){ vec3 d=normalize(p); float y=max(d.y,0.); vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62)); float s=max(dot(d,sd),0.); c+=sc*(pow(s,900.)*2.2+pow(s,14.)*.2)*(1.-n*.55); vec2 g=floor(vec2(atan(d.x,d.z)*120.,d.y*190.)); c+=step(.9966,h(g))*h(g+3.)*smoothstep(.1,.4,y)*n*n*.9; gl_FragColor=vec4(c,1.); }` })));
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun, sun.target); sun.castShadow = true; const s = w.phone ? 2048 : 4096; sun.shadow.mapSize.set(s, s); Object.assign(sun.shadow.camera, { left: -125, right: 175, top: 125, bottom: -125, near: 10, far: 520 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.35; scene.fog = new THREE.FogExp2(0xffffff, 0.003);
  // облака
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9, fog: false }), cg = new THREE.IcosahedronGeometry(1, 2), cl = []; for (let i = 0; i < 11; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(cg, cm); m.position.set((k - 2) * 7 + rnd(-2, 2), rnd(-1, 2), rnd(-4, 4)); m.scale.set(rnd(6, 10), rnd(3, 5), rnd(5, 8)); g.add(m); } g.position.set(rnd(-260, 260), rnd(88, 125), rnd(-260, 200)); scene.add(g); cl.push(g); } w.tick.push((t, dt) => cl.forEach((g, i) => { g.position.x += dt * (0.8 + i % 3 * 0.35); if (g.position.x > 280) g.position.x = -280; }));
  w.setTime = k => {
    const e = T[k]; w.time = k; w.night = e.n; U.top.value.set(e.top); U.hor.value.set(e.hor); U.sd.value.set(...e.sun).normalize(); U.sc.value.set(e.sc); U.n.value = e.n; hemi.color.set(e.hs); hemi.groundColor.set(e.hg); hemi.intensity = e.hi; sun.color.set(e.sc); sun.intensity = e.si; sun.position.set(...e.sun).normalize().multiplyScalar(240).add(new THREE.Vector3(25, 0, 0)); sun.target.position.set(25, 0, 0); scene.fog.color.set(e.fog); scene.fog.density = e.fd;
    w.renderer.toneMappingExposure = e.ex; w.bloom.strength = e.bl; w.bloom.enabled = e.bl > 0.1 && !w.lowEnd; w.water.color.set(e.wa); cm.color.set(k === 'day' ? 0xffffff : k === 'dusk' ? 0xffc9b0 : 0x2b3655); cm.emissive.set(k === 'day' ? 0x445566 : k === 'dusk' ? 0x55302a : 0x060a14);
    w.winMats.forEach((m, i) => { m.emissiveIntensity = i ? e.n * 1.15 : 0; m.color.set(e.n > 0.9 ? 0x22303f : 0x5f7f98); }); w.lampMat.color.set(e.n ? 0xffd9a0 : 0xe8e6df).multiplyScalar(1 + e.n * 1.3); w.mats.neon.color.setScalar(0.62 + e.n * 0.38); [w.mats.gloss, w.mats.paint].forEach(m => { m.envMapIntensity = [0.42, 0.4, 0.28][k === 'day' ? 0 : k === 'dusk' ? 1 : 2]; }); w.mats.blob.opacity = w.dyn && k !== 'night' ? 0.35 : 0.8;
    scene.traverse(o => { if (o.userData.night) { o.visible = e.n > 0; o.material.opacity = o.userData.night * e.n; } if (o.isPointLight) { if (o.userData.i == null) o.userData.i = o.intensity; o.intensity = o.userData.i * (0.12 + e.n * 0.9); } }); w.renderer.shadowMap.needsUpdate = true;
  };
}
