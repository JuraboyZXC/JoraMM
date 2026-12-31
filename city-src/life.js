// Жизнь города: курьеры несут продажи на сервер, машины, дроны, летающий транспорт, потоки данных, снег, салют
import * as THREE from 'three';
import { C, Batch, rnd, pick, robot, loopAt, sign } from './core.js';
import { festive } from './buildings.js';

export function life(w) {
  couriers(w); traffic(w); drones(w); sky(w); links(w); weather(w); if (festive()) fireworks(w); walkers(w);
  let was = w.data.sales; w.upd.push(d => { if (d.sales > was) { w.pulse = 1; w.newSale && w.newSale(d.sales - was); } was = d.sales; });
}

function couriers(w) {
  const { scene, mats } = w; w.crossers = [];
  const make = (s, i, late) => {
    const r = robot(mats, s.c, (i + late) % 3), box = r.userData.carry(s.c); r.scale.setScalar(1.35); scene.add(r); w.crossers.push(r);
    const off = late ? 0.9 : -0.9, cx = s.row ? Math.max(-14, Math.min(14, s.x)) + off * 0.6 : 0, dx = Math.max(-3.4, Math.min(3.4, s.x * 0.16)) + off * 0.5;
    const side = !s.row && Math.abs(s.fx) > 0.5;
    const path = s.row ? [[s.x + off, s.z + 0.6], [cx, 27.6], [cx, 16.4], [dx, 8.7]] : side ? [[s.x, s.z + off], [s.x + s.fx * 3, off * 0.6], [Math.sign(s.x) * 16, off * 0.6], [Math.sign(s.x) * 8.7, off]] : [[s.x + off, s.z], [off * 0.6, -27.6], [off * 0.6, -16.4], [off, -8.7]];
    const P = path.map(p => new THREE.Vector2(...p)), len = []; let L = 0; for (let k = 0; k < P.length - 1; k++) { len.push(P[k].distanceTo(P[k + 1])); L += len[k]; }
    let st = 0, d = 0, wait = rnd(4) + late * 7, yaw = r.rotation.y; const sp = rnd(3, 3.8), v = new THREE.Vector2();
    const at = q => { let k = 0; while (k < len.length - 1 && q > len[k]) { q -= len[k]; k++; } v.lerpVectors(P[k], P[k + 1], Math.min(1, q / len[k])); r.position.set(v.x, v.y > -17.4 && v.y < 17.4 && Math.abs(v.x) < 17.4 ? 0.14 : 0.04, v.y); const dir = st === 1 ? 1 : -1; return Math.atan2((P[k + 1].x - P[k].x) * dir, (P[k + 1].y - P[k].y) * dir); };
    at(0); yaw = Math.atan2(s.fx, s.fz) + Math.PI; r.rotation.y = yaw; box.visible = false;
    return (t, dt) => {
      const q = (w.data.stores || []).find(x => x.name === s.name), busy = q ? q.n : 0;
      if (st === 0) { r.userData.idle(t); wait -= dt; if (!busy) { box.visible = false; if ((t + i * 3) % 12 < 2.5) r.userData.wave(t); else r.userData.ra.rotation.z = 0; return; } r.userData.ra.rotation.z = 0; if (wait < 1.2) box.visible = true; if (wait <= 0) st = 1; }
      else if (st === 2) { r.userData.idle(t); wait -= dt; if (wait < 0.9 && box.visible) { box.visible = false; w.pulse = Math.min(1, w.pulse + 0.7); w.drop && w.drop(r.position, s.c); } if (wait <= 0) st = 3; }
      else {
        d += dt * sp * (st === 1 ? 1 : -1); const a = at(Math.max(0, Math.min(L, d))); let da = a - yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); yaw += da * Math.min(1, dt * 8); r.rotation.y = yaw; r.userData.walk(t * sp / 3.4);
        if (st === 1 && d >= L) { st = 2; wait = 1.8; } if (st === 3 && d <= 0) { st = 0; wait = rnd(1.5, 5); }
      }
    };
  };
  w.shops.forEach((s, i) => { w.tick.push(make(s, i, 0)); const q = w.data.stores[i]; if (q && q.n > 2 && !w.phone) w.tick.push(make(s, i, 1)); });
  // посылка влетает в ядро
  const pool = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial()); m.visible = false; m.userData.k = 2; scene.add(m); return m; });
  w.drop = (p, c) => { const m = pool.find(x => x.userData.k > 1); if (!m) return; m.material.color.set(c).multiplyScalar(2.2); m.userData.k = 0; m.userData.p = p.clone().setY(1.9); m.visible = true; };
  w.tick.push((t, dt) => pool.forEach(m => { if (m.userData.k > 1) { m.visible = false; return; } m.userData.k += dt * 0.75; const k = Math.min(1, m.userData.k), a = m.userData.p; m.position.lerpVectors(a, w.coreAt, k * k); m.position.y += Math.sin(k * Math.PI) * 4.5; const u = 1 - k; m.position.x += (a.x > 0 ? 1 : -1) * u * k * 3; m.position.z += (a.z > 0 ? 1 : -1) * u * k * 10; m.rotation.set(t * 5, t * 4, 0); m.scale.setScalar(1.2 - k * 0.7); }));
}

function car(mats, c, van) {
  const g = new THREE.Group(), b = new Batch(mats), body = van ? 0xdfe6f7 : pick([0x2c3566, 0x4a2a66, 0x1f3e60, 0x5a2844, 0x2b2f45]);
  const wh = (x, z) => { b.cyl(0.42, 0.42, 0.3, 0x0a0c16, x, 0.42, z, 14, 0, 0, Math.PI / 2); b.ncyl(0.24, 0.24, 0.32, c, x, 0.42, z, 12, 0.9, 0, 0, Math.PI / 2); };
  if (van) { b.box(2, 1.9, 3.3, body, 0, 1.55, -0.5); b.box(1.96, 1.2, 1.3, body, 0, 1.2, 1.75); b.box(1.8, 0.62, 0.1, 0x0a1024, 0, 1.45, 2.38, -0.12); b.nbox(2.04, 0.1, 3.34, c, 0, 0.75, -0.5, 1.3); b.nbox(2.03, 0.55, 0.05, c, 0, 1.7, -2.17, 0.7); [[-0.95, 1.5], [0.95, 1.5], [-0.95, -1.4], [0.95, -1.4]].forEach(q => wh(...q)); }
  else { b.box(1.8, 0.5, 4, body, 0, 0.68, 0); b.box(1.5, 0.5, 1.9, 0x0b1024, 0, 1.12, -0.25); b.box(1.36, 0.08, 1.5, body, 0, 1.4, -0.3); b.box(1.78, 0.2, 0.5, body, 0, 1.02, -1.85); b.nbox(1.84, 0.06, 3.5, c, 0, 0.5, 0, 1.5); [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].forEach(q => wh(...q)); }
  const f = van ? 2.42 : 2.02, r = van ? -2.18 : -2.02; b.nbox(0.42, 0.14, 0.06, C.white, -0.65, 0.75, f, 2.6); b.nbox(0.42, 0.14, 0.06, C.white, 0.65, 0.75, f, 2.6); b.nbox(1.7, 0.1, 0.06, C.red, 0, 0.8, r, 2); b.build(g);
  if (van) [1, -1].forEach(q => { const s = sign('MAKON', C.blue, 2.4, 0.85, { both: false }); s.position.set(q * 1.02, 1.75, -0.5); s.rotation.y = q * Math.PI / 2; g.add(s); });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); beam.rotation.x = -Math.PI / 2; beam.position.y = 0.09; g.add(beam); return g;
}

function traffic(w) {
  const { scene, mats } = w, cars = [], o = {}, cols = [C.cyan, C.mag, C.yel, C.grn, C.org, C.vio];
  const lane = (n, hx, hz, r, cz, dir, vans, vmax) => { const L = loopAt(hx, hz, r, 0, {}); for (let i = 0; i < n; i++) { const van = i < vans, m = car(mats, van ? C.blue : cols[(i + n) % 6], van); scene.add(m); cars.push({ m, hx, hz, r, cz, dir, d: L * i / n + rnd(3), L, v: 0, max: vmax * rnd(0.85, 1.1), van, len: van ? 5.2 : 4.6, stop: 0, last: -1, lane: hx }); } };
  lane(w.phone ? 5 : 7, 20.2, 20.2, 3.4, 0, -1, 1, 6.5); lane(w.phone ? 5 : 7, 23.8, 23.8, 5, 0, 1, 3, 7); lane(w.phone ? 6 : 10, 52.3, 50.3, 6, -2, -1, 1, 12); lane(w.phone ? 6 : 10, 55.7, 53.7, 8, -2, 1, 1, 13);
  const stops = [[-12, 23.8], [12, 23.8], [23.8, 4], [-23.8, -4]];   // магазины, склад, хранилище
  w.tick.push((t, dt) => cars.forEach(c => {
    loopAt(c.hx, c.hz, c.r, c.d, o); const x = o.x, z = o.z + c.cz, a = c.dir > 0 ? o.a : o.a + Math.PI, sx = Math.sin(a), sz = Math.cos(a); let goal = c.max;
    cars.forEach(q => { if (q === c || q.lane !== c.lane) return; let g = (q.d - c.d) * c.dir; g = ((g % c.L) + c.L) % c.L; if (g < 11) goal = Math.min(goal, Math.max(0, (g - c.len - 1) * 1.6)); });
    if (c.hx < 30) w.crossers.forEach(r => { const rx = r.position.x - x, rz = r.position.z - z, f = rx * sx + rz * sz, l = Math.abs(rx * sz - rz * sx); if (f > 0 && f < 8 && l < 2) goal = Math.min(goal, Math.max(0, (f - 4) * 1.5)); });
    if (c.van && c.hx === 23.8) { stops.forEach((s, i) => { if (c.last !== i && Math.hypot(s[0] - x, s[1] - z) < 1.2) { c.last = i; c.stop = 3.2; } }); if (c.stop > 0) { c.stop -= dt; goal = 0; } }
    c.v += Math.max(-14 * dt, Math.min(5 * dt, goal - c.v)); if (goal === 0 && c.v < 0.05) c.v = 0; c.d += c.v * dt * c.dir; c.m.position.set(x, 0.05, z); c.m.rotation.y = a;
  }));
}

function drones(w) {
  const { scene, mats } = w, pads = [[-7, 14.6, -38], [39, 10, 6], [-39, 12.2, -4], [0, 9, 34], [-28, 9, 34], [28, 9, 34]];
  for (let i = 0; i < (w.phone ? 4 : 7); i++) {
    const g = new THREE.Group(), b = new Batch(mats), c = pick([C.cyan, C.mag, C.grn, C.yel]); b.box(0.8, 0.24, 0.8, 0xc6d0ea, 0, 0, 0); b.box(2, 0.07, 0.12, 0x2a3050, 0, 0.05, 0, 0, Math.PI / 4); b.box(2, 0.07, 0.12, 0x2a3050, 0, 0.05, 0, 0, -Math.PI / 4); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => b.ntor(0.36, 0.035, c, x * 0.7, 0.12, z * 0.7, 1.7, Math.PI / 2)); b.nsph(0.12, C.red, 0, -0.05, 0.42, 2.4); b.box(0.66, 0.5, 0.5, 0xa88458, 0, -0.45, 0); b.nbox(0.68, 0.08, 0.52, c, 0, -0.45, 0, 1.5); b.build(g); g.scale.setScalar(1.25); scene.add(g);
    let A = new THREE.Vector3(...pads[i % 6]), B = new THREE.Vector3(...pads[(i + 2) % 6]), k = rnd(1), wait = 0, T = 1; const next = () => { A = B; let q; do q = new THREE.Vector3(...pick(pads)); while (q.distanceTo(A) < 5); B = q; k = 0; wait = rnd(1, 3); T = A.distanceTo(B) / 8; }; T = A.distanceTo(B) / 8;
    w.tick.push((t, dt) => { if (wait > 0) wait -= dt; else k += dt / T; if (k >= 1) next(); const e = k * k * (3 - 2 * k); g.position.lerpVectors(A, B, e); g.position.y += Math.sin(e * Math.PI) * (9 + i) + Math.sin(t * 2 + i) * 0.15; g.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); g.rotation.x = Math.sin(e * Math.PI) * 0.22; });
  }
}

function sky(w) {   // летающий транспорт между небоскрёбами
  const N = w.phone ? 36 : 70, bg = new THREE.BoxGeometry(1.5, 0.6, 3.4), a = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: 0x3a4478, roughness: 0.4, metalness: 0.6 }), N), h = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.2, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.6) }), N), r = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.2, 1.2), new THREE.MeshBasicMaterial(), N), M = new THREE.Matrix4(), T = new THREE.Matrix4(), o = {}, col = new THREE.Color();
  const L = Array.from({ length: N }, (_, i) => { const k = i % 4; r.setColorAt(i, col.set(k % 2 ? C.red : pick([C.mag, C.cyan])).multiplyScalar(1.8)); return { hx: 62 + k * 7, y: 19 + k * 7.5, d: rnd(900), v: rnd(13, 24) * (k % 2 ? 1 : -1) }; }); [a, h, r].forEach(m => { m.frustumCulled = false; w.scene.add(m); });
  w.tick.push((t, dt) => { L.forEach((c, i) => { c.d += c.v * dt; loopAt(c.hx, c.hx, 26, c.d, o); M.makeRotationY(c.v > 0 ? o.a : o.a + Math.PI).setPosition(o.x, c.y + Math.sin(t + i) * 0.4, o.z); a.setMatrixAt(i, M); h.setMatrixAt(i, T.makeTranslation(0, 0, 1.75).premultiply(M)); r.setMatrixAt(i, T.makeTranslation(0, -0.25, -1.3).premultiply(M)); }); [a, h, r].forEach(m => { m.instanceMatrix.needsUpdate = true; }); });
}

function links(w) {   // потоки данных: магазины → сервер → хранилище, офис, склад, связь
  const { scene, mats } = w, b = new Batch(mats), P = [], Y = 0.19;
  const run = (pts, c) => { pts = pts.map(p => new THREE.Vector3(p[0], p[2] || Y, p[1])); const len = []; let L = 0; for (let i = 0; i < pts.length - 1; i++) { const d = pts[i].distanceTo(pts[i + 1]); len.push(d); L += d; const m = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5); b.nbox(Math.abs(pts[i].x - pts[i + 1].x) + 0.09, 0.03, Math.abs(pts[i].z - pts[i + 1].z) + 0.09, c, m.x, Y - 0.05, m.z, 0.65); } P.push({ pts, len, L, c }); };
  w.shops.filter(s => s.row).forEach((s, i) => { const x = s.x + 2.2, e = Math.max(-6, Math.min(6, s.x * 0.2 + 1)); run([[x, 31], [x, 28.2], [e * 1.6, 28.2], [e * 1.6, 13 - Math.abs(i - 2.5) * 0.9], [e, 13 - Math.abs(i - 2.5) * 0.9], [e, 7.6]], s.c); });
  run([[-7.6, 2.5], [-32, 2.5]], C.yel); run([[2.5, -7.6], [2.5, -32]], C.mag); run([[7.6, -2.5], [32, -2.5]], C.grn); b.build(scene);
  const K = 4, N = P.length * K, im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), new THREE.MeshBasicMaterial(), N), M = new THREE.Matrix4(), v = new THREE.Vector3(), col = new THREE.Color(); im.frustumCulled = false; P.forEach((p, i) => { for (let k = 0; k < K; k++) im.setColorAt(i * K + k, col.set(p.c).multiplyScalar(2.4)); }); scene.add(im);
  const curve = new THREE.QuadraticBezierCurve3(w.coreAt.clone(), new THREE.Vector3(20, 38, -20), w.towerTop), tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 50, 0.05, 5), new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.5 })); scene.add(tube);
  const S = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(2) })); scene.add(m); return m; });
  w.tick.push(t => { P.forEach((p, i) => { for (let k = 0; k < K; k++) { let q = ((t * 7 + k * p.L / K + i * 3) % p.L), j = 0; while (j < p.len.length - 1 && q > p.len[j]) { q -= p.len[j]; j++; } v.lerpVectors(p.pts[j], p.pts[j + 1], q / p.len[j]); im.setMatrixAt(i * K + k, M.makeTranslation(v.x, v.y, v.z)); } }); im.instanceMatrix.needsUpdate = true; S.forEach((m, i) => curve.getPoint((t * 0.22 + i / 6) % 1, m.position)); });
}

function weather(w) {
  const mo = new Date().getMonth(), snow = mo === 11 || mo < 2, N = w.phone ? 900 : 1900, B = 130, H = 60, pos = new Float32Array(N * (snow ? 3 : 6)), g = new THREE.BufferGeometry(), sp = Array.from({ length: N }, () => rnd(0.7, 1.4)), X = [], Y = [], Z = [];
  for (let i = 0; i < N; i++) { X.push(rnd(-B / 2, B / 2)); Y.push(rnd(H)); Z.push(rnd(-B / 2, B / 2)); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  let tex = null; if (snow) { const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'), r = k.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.5, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = r; k.fillRect(0, 0, 32, 32); tex = new THREE.CanvasTexture(c); }
  const m = snow ? new THREE.Points(g, new THREE.PointsMaterial({ map: tex, size: 0.42, transparent: true, opacity: 0.85, depthWrite: false, color: 0xdde8ff })) : new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x7fb4ff, transparent: true, opacity: 0.32 })); m.frustumCulled = false; w.scene.add(m);
  w.tick.push((t, dt) => { for (let i = 0; i < N; i++) { Y[i] -= dt * sp[i] * (snow ? 2.6 : 38); if (Y[i] < 0) Y[i] += H; const x = X[i] + (snow ? Math.sin(t * 0.6 + i) * 1.1 : 0); if (snow) { pos[i * 3] = x; pos[i * 3 + 1] = Y[i]; pos[i * 3 + 2] = Z[i] + Math.cos(t * 0.5 + i * 1.7); } else { pos[i * 6] = pos[i * 6 + 3] = x; pos[i * 6 + 1] = Y[i]; pos[i * 6 + 4] = Y[i] + 1.1; pos[i * 6 + 2] = pos[i * 6 + 5] = Z[i]; } } g.attributes.position.needsUpdate = true; });
}

function fireworks(w) {
  const N = 110, F = Array.from({ length: 4 }, (_, q) => { const g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.95, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; w.scene.add(m); return { p, g, m, t: 9, wait: q * 1.3, v: Array.from({ length: N }, () => { const a = rnd(6.283), z = rnd(-1, 1), s = Math.sqrt(1 - z * z), k = rnd(0.75, 1.1); return [Math.cos(a) * s * k, z * k, Math.sin(a) * s * k]; }), o: [0, 0, 0] }; });
  const boom = f => { const a = Math.random() * 6.283, R = 46 + Math.random() * 22; f.o = [Math.cos(a) * R, 42 + Math.random() * 16, Math.sin(a) * R]; f.t = 0; f.m.material.color.set(pick([C.mag, C.cyan, C.yel, C.grn, C.red, C.vio])).multiplyScalar(2.6); };
  w.salute = () => F.forEach((f, i) => { f.t = 9; f.wait = i * 0.25; });
  w.tick.push((t, dt) => F.forEach(f => { if (f.t > 2.4) { f.m.visible = false; f.wait -= dt; if (f.wait <= 0) { boom(f); f.wait = 1.5 + Math.random() * 3; } return; } f.m.visible = true; f.t += dt; const k = 13 * (1 - Math.exp(-f.t * 1.9)), y = f.t * f.t * 1.6; for (let i = 0; i < N; i++) { f.p[i * 3] = f.o[0] + f.v[i][0] * k; f.p[i * 3 + 1] = f.o[1] + f.v[i][1] * k - y; f.p[i * 3 + 2] = f.o[2] + f.v[i][2] * k; } f.g.attributes.position.needsUpdate = true; f.m.material.opacity = Math.max(0, 1 - f.t / 2.4); }));
}

function walkers(w) {   // прохожие по тротуарам
  const o = {}; for (let i = 0; i < (w.phone ? 6 : 12); i++) { const r = robot(w.mats, pick([C.cyan, C.mag, C.yel, C.grn, C.org]), i % 3), inn = i % 3 === 0, hx = inn ? 11.2 : 28.6, dir = i % 2 ? 1 : -1, sp = rnd(1.5, 2.3); r.scale.setScalar(1.25); w.scene.add(r); let d = rnd(200); if (i % 4 === 1) r.userData.carry(pick([C.blue, C.org])); w.tick.push((t, dt) => { d += dt * sp * dir; loopAt(hx, inn ? 11.2 : 28.2, 3, d, o); r.position.set(o.x, inn ? 0.14 : 0.04, o.z); r.rotation.y = dir > 0 ? o.a : o.a + Math.PI; r.userData.walk(t * 0.62); }); }
}
