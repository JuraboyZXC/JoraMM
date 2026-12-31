// Жизнь города: курьеры, фургоны через мост, машины, прохожие, дроны, птицы, воздушный шар, снег, салют
import * as THREE from 'three';
import { C, Batch, rnd, pick, robot, sign, glow } from './core.js';
import { festive } from './buildings.js';

export function life(w) {
  w.people = []; routes(w); couriers(w); walkers(w); traffic(w); drones(w); air(w); boat(w); if (w.winter) snow(w); if (festive()) fireworks(w);
  let was = w.data.sales; w.upd.push(d => { if (d.sales > was) { w.pulse = 1; w.newSale && w.newSale(d.sales - was); } was = d.sales; });
}
let bt = null;
function blob(g, a, b) {   // мягкая тень под движущимися
  if (!bt || bt.dead) { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), r = k.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(10,14,24,.55)'); r.addColorStop(1, 'rgba(10,14,24,0)'); k.fillStyle = r; k.fillRect(0, 0, 64, 64); bt = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); bt.addEventListener('dispose', () => { bt = null; }); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), bt); m.position.y = 0.1; m.renderOrder = 1; g.add(m);
}
const turnTo = (r, a, k) => { let d = a - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * Math.min(1, k); };

// ---------- маршруты машин ----------
function route(pts, closed) {
  let P = pts.filter((p, i) => !i || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 0.4);
  for (let k = 0; k < 3; k++) { const Q = []; for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; Q.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75, z: a.z * 0.25 + b.z * 0.75 }); } P = Q; }
  const S = [0]; for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; S.push(S[i] + Math.hypot(a.x - b.x, a.z - b.z)); }
  const L = S[S.length - 1]; return { L, closed, at(s, o) { s = closed ? ((s % L) + L) % L : Math.max(0, Math.min(L - 0.01, s)); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const p = P[a], q = P[(a + 1) % P.length], k = (s - S[a]) / (S[a + 1] - S[a] || 1); o.x = p.x + (q.x - p.x) * k; o.y = p.y + (q.y - p.y) * k; o.z = p.z + (q.z - p.z) * k; o.a = Math.atan2(q.x - p.x, q.z - p.z); return o; }, near(x, z) { let d = 1e9, s = 0; P.forEach((p, i) => { const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; s = S[i]; } }); return s; } };
}
function routes(w) {
  const { R1, R2, R3, R4, R5, turn } = w.plan, T = w.turn, N = R1.p.length, o = {}, seg = (r, a, b, off, st = 4) => { const out = [], d = Math.sign(b - a) || 1; for (let s = a; d > 0 ? s < b : s > b; s += d * st) { r.at(s, off * d, o); out.push({ x: o.x, y: o.y, z: o.z }); } return out; };
  const J = (r, i) => R1.near(r.p[i].x, r.p[i].z).s, q = 1.85, last = r => r.p.length - 1, g = 7, A = J(R2, 0), B = J(R2, last(R2)), D = J(R3, 0), W = J(R4, 0), S = J(R5, 0), fwd = (a, b) => (b < a ? b + N : b);
  const circ = []; for (let i = 0; i <= 14; i++) { const a = T.a + Math.PI - 0.5 - i / 14 * (Math.PI * 2 - 1); circ.push({ x: T.x + Math.sin(a) * 6.6, y: T.y, z: T.z + Math.cos(a) * 6.6 }); }
  w.rt = {
    cw: route(seg(R1, 0, N, q), true), ccw: route(seg(R1, N, 0, q), true),
    mid: route([...seg(R2, g, last(R2) - g, q), ...seg(R1, B + g, fwd(B, A) - g, q)], true),
    van: route([...seg(R1, D - g + N, D + g, q), ...seg(R3, g, last(R3) - 3, q), ...circ, ...seg(R3, last(R3) - 3, g, q)], true),
    far: route([...seg(R4, 185, g, q), ...seg(R1, W + g, fwd(W, S) - g, q), ...seg(R5, g, 200, q)], false), far2: route([...seg(R5, 200, g, q), ...seg(R1, S - g + (S < W ? N : 0), W + g, q), ...seg(R4, g, 185, q)], false),
  };
}
function car(mats, c, van) {
  const g = new THREE.Group(), b = new Batch(mats), body = van ? 0xf4f6f9 : pick([0xc8452f, 0xe9edf0, 0x2f6cae, 0xf0c33c, 0x6d7780, 0x3a7f5b, 0xe07b35, 0x23282e]); g.userData.m = [];
  const wh = (x, z) => { b.cyl(0.42, 0.42, 0.3, 0x0a0c16, x, 0.42, z, 14, 0, 0, Math.PI / 2); b.cyl(0.22, 0.22, 0.32, 0xb9c0c6, x, 0.42, z, 12, 0, 0, Math.PI / 2); };
  if (van) { b.box(2, 1.9, 3.3, body, 0, 1.55, -0.5); b.box(1.96, 1.2, 1.3, body, 0, 1.2, 1.75); b.box(1.8, 0.62, 0.1, 0x0a1024, 0, 1.45, 2.38, -0.12); b.box(2.04, 0.3, 3.34, 0x1f66d8, 0, 0.8, -0.5); b.box(1.8, 1.4, 0.05, 0xdfe4ea, 0, 1.6, -2.17); [[-0.95, 1.5], [0.95, 1.5], [-0.95, -1.4], [0.95, -1.4]].forEach(q => wh(...q)); }
  else { b.box(1.8, 0.5, 4, body, 0, 0.68, 0); b.box(1.5, 0.5, 1.9, 0x0b1024, 0, 1.12, -0.25); b.box(1.4, 0.1, 1.6, body, 0, 1.4, -0.28); b.box(1.84, 0.1, 3.9, 0x23282e, 0, 0.46, 0); b.box(1.54, 0.3, 1.94, 0x223040, 0, 1.16, -0.25); [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].forEach(q => wh(...q)); }
  const f = van ? 2.42 : 2.02, r = van ? -2.18 : -2.02; b.nbox(0.42, 0.14, 0.06, C.white, -0.65, 0.75, f, 2.6); b.nbox(0.42, 0.14, 0.06, C.white, 0.65, 0.75, f, 2.6); b.nbox(1.7, 0.1, 0.06, C.red, 0, 0.8, r, 2); b.build(g);
  if (van) [1, -1].forEach(q => { const s = sign('MAKON', C.blue, 2.4, 0.85, { both: false }); s.position.set(q * 1.02, 1.75, -0.5); s.rotation.y = q * Math.PI / 2; g.add(s); });
  blob(g, 2.5, 5.6); const beam = glow(0xffe9bd, [4.6, 9], 0, 6, 0.5, 0.2); g.add(beam); return g;
}

function traffic(w) {
  const { scene, mats } = w, cars = [], o = {}, ph = w.phone, put = (R, n, van, v) => { for (let i = 0; i < n; i++) { const m = car(mats, van ? C.blue : pick([C.cyan, C.org]), van); m.scale.setScalar(0.94); scene.add(m); cars.push({ m, R, d: R.L * (i + rnd(0.2, 0.7)) / n, v: 0, max: v * rnd(0.85, 1.12), van, id: cars.length, stop: 0, last: '', idle: 0, ghost: 0, x: 0, z: 0, sx: 0, sz: 1 }); } };
  put(w.rt.van, ph ? 4 : 6, true, 8.5); put(w.rt.cw, ph ? 4 : 8, false, 7); put(w.rt.ccw, ph ? 3 : 6, false, 7.5); put(w.rt.mid, ph ? 3 : 5, false, 6.5); put(w.rt.far, ph ? 3 : 6, false, 10); put(w.rt.far2, ph ? 3 : 6, false, 10);
  const H = w.site.hub, hs = w.rt.van.near(H.x + Math.sin(H.ry) * 15, H.z + Math.cos(H.ry) * 15), ds = w.rt.van.near(w.dock.x, w.dock.z), stops = [['hub', hs], ['dock', ds]]; w.cars = cars;
  const set = c => { c.R.at(c.d, o); const p = c.R.at(c.d + 0.8, {}); c.x = o.x; c.z = o.z; c.y = o.y; c.a = Math.atan2(p.x - o.x, p.z - o.z) || o.a; c.sx = Math.sin(c.a); c.sz = Math.cos(c.a); }; cars.forEach(set);
  w.tick.push((t, dt) => cars.forEach(c => {
    let goal = c.max; c.ghost -= dt;
    if (c.ghost < 0) { for (const q of cars) { if (q === c) continue; const rx = q.x - c.x, rz = q.z - c.z; if (rx * rx + rz * rz > 150) continue; const f = rx * c.sx + rz * c.sz, l = Math.abs(rx * c.sz - rz * c.sx), dot = q.sx * c.sx + q.sz * c.sz; if (f > 0 && f < 12 && ((dot > 0.4 && l < 1.7) || (dot <= 0.4 && dot > -0.75 && l < 2.6 && f < 8 && q.id < c.id))) goal = Math.min(goal, Math.max(0, (f - 6) * 1.4)); }
      for (const r of w.people) { const rx = r.position.x - c.x, rz = r.position.z - c.z, f = rx * c.sx + rz * c.sz; if (f > 0 && f < 8 && Math.abs(rx * c.sz - rz * c.sx) < 1.5) goal = Math.min(goal, Math.max(0, (f - 4) * 1.5)); } }
    if (c.van) { for (const [k, s] of stops) if (c.last !== k && Math.abs(c.d % c.R.L - s) < 0.9) { c.last = k; c.stop = 4; if (k === 'dock') { w.pulse = 1; w.fly3 && w.fly3(new THREE.Vector3(c.x, c.y + 2, c.z)); } } if (c.stop > 0) { c.stop -= dt; goal = 0; } }
    c.v += Math.max(-13 * dt, Math.min(4.5 * dt, goal - c.v)); if (c.v < 0.3 && c.stop <= 0) { c.idle += dt; if (c.idle > 4.5) { c.ghost = 2; c.idle = 0; } } else c.idle = 0;
    c.d += c.v * dt; if (c.R.closed) { if (c.d > c.R.L) c.d -= c.R.L; } else if (c.d >= c.R.L - 1) c.d = 0; set(c); c.m.position.set(c.x, c.y + 0.15, c.z); turnTo(c.m, c.a, dt * 7);
  }));
  // посылки влетают в ядро сервера
  const pool = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0xd8a35c })); m.visible = false; m.userData.k = 9; scene.add(m); return m; });
  w.fly3 = p => { let n = 0; pool.forEach(m => { if (m.userData.k > 1 && n < 4) { m.userData.k = -0.22 * n++; m.userData.p = p; } }); };
  w.tick.push((t, dt) => pool.forEach(m => { if (m.userData.k > 1) { m.visible = false; return; } m.userData.k += dt * 0.7; const k = Math.max(0, m.userData.k); m.visible = k > 0; m.position.lerpVectors(m.userData.p, w.coreAt, k); m.position.y += Math.sin(k * Math.PI) * 7; m.rotation.set(t * 4, t * 3, 0); m.scale.setScalar(1.2 - k * 0.7); }));
}

// ---------- курьеры: магазин → пункт отправки по тротуару ----------
function couriers(w) {
  const R = w.plan.R1, H = w.site.hub, o = {}, make = (s, i, late) => {
    const r = robot(w.mats, s.c, (i + late) % 3), box = r.userData.carry(s.c); r.scale.setScalar(1.15); blob(r, 1.7, 1.7); w.scene.add(r); w.people.push(r); const off = -5.4 - late * 0.7 - (i % 2) * 0.35, side = late ? 1 : -1, sd = s.s + side * 1.3, hd = H.s + (s.s < H.s ? -1 : 1) * (1 + (i % 3) * 0.9), sp = rnd(2.2, 2.9);
    const P = [[sd, -7.8], [sd, off], [hd, off], [hd, -7.6]], len = P.slice(1).map((p, k) => Math.hypot(p[0] - P[k][0], p[1] - P[k][1])), L = len.reduce((a, b) => a + b, 0); let st = 0, d = 0, wait = rnd(5) + late * 6;
    const at = q => { let k = 0; while (k < 2 && q > len[k]) { q -= len[k]; k++; } const u = Math.min(1, q / len[k]); R.at(P[k][0] + (P[k + 1][0] - P[k][0]) * u, P[k][1] + (P[k + 1][1] - P[k][1]) * u, o); r.position.set(o.x, 0.08, o.z); }; at(0); r.rotation.y = s.ry || 0; box.visible = false; let px = r.position.x, pz = r.position.z;
    return (t, dt) => {
      const q = (w.data.stores || []).find(x => x.name === s.name), busy = q && q.n;
      if (st === 0) { r.userData.idle(t); wait -= dt; turnTo(r, w.site.shops[i].ry, dt * 4); if (!busy) { box.visible = false; if ((t + i * 3) % 10 < 2.5) r.userData.wave(t); return; } if (wait < 1) box.visible = true; if (wait <= 0) st = 1; }
      else if (st === 2) { r.userData.idle(t); wait -= dt; turnTo(r, H.ry + Math.PI, dt * 6); if (wait < 0.7) box.visible = false; if (wait <= 0) st = 3; }
      else { d += dt * sp * (st === 1 ? 1 : -1); at(Math.max(0, Math.min(L, d))); const dx = r.position.x - px, dz = r.position.z - pz; if (dx * dx + dz * dz > 1e-7) turnTo(r, Math.atan2(dx, dz), dt * 8); r.userData.walk(t * sp / 3.2); if (st === 1 && d >= L) { st = 2; wait = 1.6; } if (st === 3 && d <= 0) { st = 0; wait = rnd(1.5, 5); } }
      px = r.position.x; pz = r.position.z;
    };
  };
  w.shops.forEach((s, i) => { w.tick.push(make(s, i, 0)); const q = w.data.stores[i]; if (q && q.n > 2) w.tick.push(make(s, i, 1)); });
}

function walkers(w) {   // прохожие по тротуарам и парку
  const P = w.plan, o = {}, n = w.phone ? 14 : 30; for (let i = 0; i < n; i++) {
    const r = robot(w.mats, pick([C.cyan, C.mag, C.yel, C.grn, C.org]), i % 3), dir = i % 2 ? 1 : -1, sp = rnd(1.2, 2); r.scale.setScalar(rnd(0.95, 1.15)); blob(r, 1.6, 1.6); w.scene.add(r); if (i % 5 === 1) r.userData.carry(pick([C.blue, C.org]));
    if (i % 5 === 4) { const S = w.site.park, R = rnd(9.5, 10.7); let a = rnd(6.28); w.tick.push((t, dt) => { a += dt * sp * dir / R; r.position.set(S.x + Math.cos(a) * R, 0.12, S.z + Math.sin(a) * R); r.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir); r.userData.walk(t * 0.55); }); continue; }
    const R = i % 3 === 2 ? P.R2 : P.R1, off = (i % 4 < 2 ? 1 : -1) * (R.walk - rnd(0.7, 1.5)); let d = rnd(R.p.length), dr = dir; if (R === P.R1) w.people.push(r);
    w.tick.push((t, dt) => { d += dt * sp * dr; if (!R.closed) { if (d > R.p.length - 9) dr = -1; if (d < 9) dr = 1; } R.at(d, off, o); r.position.set(o.x, 0.08, o.z); turnTo(r, dr > 0 ? o.a : o.a + Math.PI, dt * 6); r.userData.walk(t * 0.55); });
  }
}

function drones(w) {
  const S = w.site, up = (q, y) => new THREE.Vector3(q.x, w.plan.ground(q.x, q.z) + y, q.z), pads = [up(S.office, 15), up(S.laptops, 11), up(S.vault, 12), up(S.hub, 7.5), up(S.service, 8), up(S.server, 10)];
  for (let i = 0; i < (w.phone ? 4 : 6); i++) {
    const g = new THREE.Group(), b = new Batch(w.mats), c = pick([C.cyan, C.org, C.grn]); b.box(0.8, 0.24, 0.8, 0xf3f5f7, 0, 0, 0); b.box(2, 0.07, 0.12, 0x33393f, 0, 0.05, 0, 0, Math.PI / 4); b.box(2, 0.07, 0.12, 0x33393f, 0, 0.05, 0, 0, -Math.PI / 4); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => b.cyl(0.4, 0.4, 0.03, 0x9fb2c0, x * 0.7, 0.14, z * 0.7, 14)); b.nsph(0.12, C.red, 0, -0.05, 0.42, 2.2); b.box(0.7, 0.5, 0.55, 0xc79a63, 0, -0.45, 0); b.box(0.72, 0.1, 0.57, 0x2f6fd6, 0, -0.45, 0); b.build(g); g.scale.setScalar(1.35); w.scene.add(g);
    let A = pads[i % 6], B = pads[(i + 2) % 6], k = rnd(1), wait = 0, T = A.distanceTo(B) / 9; w.tick.push((t, dt) => { if (wait > 0) wait -= dt; else k += dt / T; if (k >= 1) { A = B; do B = pick(pads); while (B === A); k = 0; wait = rnd(1, 3); T = A.distanceTo(B) / 9; } const e = k * k * (3 - 2 * k); g.position.lerpVectors(A, B, e); g.position.y += Math.sin(e * Math.PI) * (22 + i * 2.5) + Math.sin(t * 2 + i) * 0.15; turnTo(g, Math.atan2(B.x - A.x, B.z - A.z), dt * 3); });
  }
}

function air(w) {   // воздушный шар и птицы
  const g = new THREE.Group(), b = new Batch(w.mats), s = 7; for (let i = 0; i < 12; i++) b.add(b.s, new THREE.SphereGeometry(s, 3, 14, i * Math.PI / 6, Math.PI / 6), i % 2 ? 0xf4f6f9 : 0x1f66d8, 1, 0, 0, 0); b.cyl(3.4, 1.3, 3.4, 0x1f66d8, 0, -7, 0, 12); b.box(2, 1.6, 2, 0x9a6b42, 0, -11.4, 0); [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(([x, z]) => b.cyl(0.05, 0.05, 2.6, 0x5a4636, x * 0.9, -9.6, z * 0.9, 5)); b.build(g); const sg = sign('MAKON', C.blue, 9, 2.6, { both: false }); sg.position.set(0, 0, s + 0.25); g.add(sg); const s2 = sign('MAKON', C.blue, 9, 2.6, { both: false }); s2.position.set(0, 0, -s - 0.25); s2.rotation.y = Math.PI; g.add(s2); const p = robot(w.mats, C.yel, 1); p.position.y = -12; g.add(p); w.scene.add(g);
  w.tick.push(t => { const a = t * 0.022 + 3.6; g.position.set(Math.cos(a) * 105 + 20, 58 + Math.sin(t * 0.25) * 3, Math.sin(a) * 90 - 15); g.rotation.y = Math.sin(t * 0.1) * 0.5; p.userData.wave(t); });
  const N = 22, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -1.1, 0.25, -0.2, 0, 0, -0.25, 0, 0, 0.35, 0, 0, -0.25, 1.1, 0.25, -0.2], 3)); const m = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0x3a4048, side: THREE.DoubleSide }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), B = Array.from({ length: N }, () => [rnd(-9, 9), rnd(-4, 4), rnd(-9, 9), rnd(6)]); m.frustumCulled = false; w.scene.add(m);
  w.tick.push(t => { m.visible = w.time !== 'night'; const a = t * 0.07, cx = Math.cos(a) * 70, cz = Math.sin(a) * 60, h = Math.atan2(-Math.sin(a), Math.cos(a)); q.setFromEuler(e.set(0, h, 0)); B.forEach((p, i) => { M.compose(v.set(cx + p[0], 44 + p[1] + Math.sin(t + p[3]), cz + p[2]), q, sc.set(1, 1 + Math.sin(t * 8 + p[3]) * 3.4, 1)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; });
}

function boat(w) {
  const g = new THREE.Group(), b = new Batch(w.mats); b.box(2.2, 0.8, 5, 0xf4f6f9, 0, 0.2, 0); b.box(2.24, 0.24, 5.04, 0xc8452f, 0, 0.36, 0); b.box(1.4, 0.8, 1.4, 0xf4f6f9, 0, 0.2, 3, 0, Math.PI / 4); b.box(1.6, 1.3, 1.8, 0x2f6fd6, 0, 1.1, -0.9); b.box(1.8, 0.14, 2, 0xf4f6f9, 0, 1.8, -0.9); b.build(g); const r = robot(w.mats, C.org, 1); r.position.set(0, 0.5, 1.1); g.add(r); w.scene.add(g); const R = w.plan.river, o = {}, a = 130, z = R.p.length - 150;
  w.tick.push((t, dt) => { const L = z - a, q = (t * 2.6) % (2 * L), f = q < L; R.at(a + (f ? q : 2 * L - q), f ? 2.4 : -2.4, o); g.position.set(o.x, -1.25 + Math.sin(t * 1.5) * 0.07, o.z); turnTo(g, f ? o.a : o.a + Math.PI, dt * 2); g.rotation.z = Math.sin(t * 1.2) * 0.03; r.userData.idle(t); });
}

function snow(w) {
  const N = w.phone ? 900 : 2200, B = 170, H = 70, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(), P = Array.from({ length: N }, () => [rnd(-B / 2, B / 2), rnd(H), rnd(-B / 2, B / 2), rnd(0.7, 1.4)]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'), r = k.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.5, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = r; k.fillRect(0, 0, 32, 32); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.42, transparent: true, opacity: 0.85, depthWrite: false })); m.frustumCulled = false; w.scene.add(m);
  w.tick.push((t, dt) => { const T = w.ctl.target; m.position.set(T.x, 0, T.z); P.forEach((p, i) => { p[1] -= dt * p[3] * 2.6; if (p[1] < 0) p[1] += H; pos[i * 3] = p[0] + Math.sin(t * 0.6 + i) * 1.1; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2] + Math.cos(t * 0.5 + i * 1.7); }); g.attributes.position.needsUpdate = true; });
}

function fireworks(w) {
  const N = 110, F = Array.from({ length: 4 }, (_, q) => { const g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; w.scene.add(m); return { p, g, m, t: 9, wait: q * 1.3, v: Array.from({ length: N }, () => { const a = rnd(6.283), z = rnd(-1, 1), s = Math.sqrt(1 - z * z), k = rnd(0.75, 1.1); return [Math.cos(a) * s * k, z * k, Math.sin(a) * s * k]; }), o: [0, 0, 0] }; });
  const boom = f => { const a = Math.random() * 6.283, R = 55 + Math.random() * 45; f.o = [Math.cos(a) * R, 58 + Math.random() * 24, Math.sin(a) * R]; f.t = 0; f.m.material.color.set(pick([C.mag, C.cyan, C.yel, C.grn, C.red, C.vio])).multiplyScalar(2.6); };
  w.salute = () => F.forEach((f, i) => { f.t = 9; f.wait = i * 0.25; });
  w.tick.push((t, dt) => F.forEach(f => { if (f.t > 2.4) { f.m.visible = false; f.wait -= dt; if (f.wait <= 0 && w.night > 0.3) { boom(f); f.wait = 1.5 + Math.random() * 3; } return; } f.m.visible = true; f.t += dt; const k = 19 * (1 - Math.exp(-f.t * 1.9)), y = f.t * f.t * 1.6; for (let i = 0; i < N; i++) { f.p[i * 3] = f.o[0] + f.v[i][0] * k; f.p[i * 3 + 1] = f.o[1] + f.v[i][1] * k - y; f.p[i * 3 + 2] = f.o[2] + f.v[i][2] * k; } f.g.attributes.position.needsUpdate = true; f.m.material.opacity = Math.max(0, 1 - f.t / 2.4); }));
}

