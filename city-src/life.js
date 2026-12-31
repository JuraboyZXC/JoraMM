// Жизнь города: курьеры, фургоны через мост, машины, прохожие, дроны, птицы, воздушный шар, снег, салют
import * as THREE from 'three';
import { C, Batch, rnd, pick, robot, sign, glow } from './core.js';
import { makeCar } from './cars.js';
import { festive } from './buildings.js';

export function life(w) {
  w.people = []; routes(w); signals(w); traffic(w); loader(w); couriers(w); walkers(w); drones(w); air(w); boat(w); if (w.winter) snow(w); if (festive()) fireworks(w);
  let was = w.data.sales; w.upd.push(d => { if (d.sales > was) { w.pulse = 1; w.newSale && w.newSale(d.sales - was); } was = d.sales; });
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
  w.junctions = [A, B, D, W, S].map(s => { R1.at(s, 0, o); return [o.x, o.z]; }); w.yields = [D, W].map(s => { R1.at(s, 0, o); return { x: o.x, z: o.z, tx: Math.sin(o.a), tz: Math.cos(o.a) }; });
  const circ = []; for (let i = 0; i <= 14; i++) { const a = T.a + Math.PI - 0.5 - i / 14 * (Math.PI * 2 - 1); circ.push({ x: T.x + Math.sin(a) * 6.6, y: T.y, z: T.z + Math.cos(a) * 6.6 }); }
  w.rt = {
    cw: route(seg(R1, 0, N, q), true), ccw: route(seg(R1, N, 0, q), true),
    mid: route([...seg(R2, g, last(R2) - g, q), ...seg(R1, B + g, fwd(B, A) - g, q)], true),
    van: route([...seg(R1, D - g + N, D + g, q), ...seg(R3, g, last(R3) - 3, q), ...circ, ...seg(R3, last(R3) - 3, g, q)], true),
    far: route([...seg(R4, 185, g, q), ...seg(R1, W + g, fwd(W, S) - g, q), ...seg(R5, g, 200, q)], false), far2: route([...seg(R5, 200, g, q), ...seg(R1, S - g + (S < W ? N : 0), W + g, q), ...seg(R4, g, 185, q)], false),
  };
}
// ---------- светофоры, остановки ----------
function signals(w) {
  const { R1, R2, R5 } = w.plan, P = w.mats.pool, b = new Batch(w.mats, {}), o = {}; w.lights = [];
  P.def('lamp', new THREE.SphereGeometry(0.17, 12, 9), w.mats.accent);
  P.p.lamp.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.p.lamp.geo.attributes.position.count * 3).fill(1), 3));
  [[R2, 0, 0], [R2, R2.p.length - 1, 5], [R5, 0, 9]].forEach(([r, i, t0]) => {
    const q = r.p[i], s = R1.near(q.x, q.z).s; R1.at(s, 0, o); const L = { x: o.x, z: o.z, tx: Math.sin(o.a), tz: Math.cos(o.a), t0, r: 9, m: [], sd: [] }; w.lights.push(L);
    const post = (road, d, off, face, list) => { road.at(d, off, o); const a = o.a + face, x = o.x, z = o.z; b.cyl(0.08, 0.11, 4.4, 0x353c44, x, 2.2, z, 9); b.at(x, 0, z, a, () => { b.box(0.52, 1.36, 0.3, 0x20262c, 0, 3.75, 0.1); }); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; w.scene.add(g); list.push([0xff3040, 0xffb020, 0x2dff7a].map((c, k) => { P.node('lamp', g, 0, 4.17 - k * 0.42, 0.2, c, 0.16); return P.node('lamp', g, 0, 4.17 - k * 0.42, 0.23, c, 2.4); })); };
    post(R1, s - 9.5, 4.6, Math.PI, L.m); post(R1, s + 9.5, -4.6, 0, L.m); const e = i ? r.p.length - 1 - 9.5 : 9.5; post(r, e, i ? 4.3 : -4.3, i ? Math.PI : 0, L.sd);
  });
  const st = (L, t, main) => { const k = (t + L.t0) % 19; return main ? (k < 9.5 ? 2 : k < 11 ? 1 : 0) : (k >= 12 && k < 17 ? 2 : k >= 17 && k < 18.2 ? 1 : 0); }; w.lightState = st;
  w.tick.push(t => w.lights.forEach(L => [[L.m, true], [L.sd, false]].forEach(([A, m]) => { const s = st(L, t, m); A.forEach(q => q.forEach((n, i) => { n.visible = i === s; })); })));
  // автобусные остановки с пассажирами
  w.busAt = w.stops.map((s, i) => { R1.at(s, 8.1, o); const x = o.x, z = o.z, a = Math.atan2(-o.rx, -o.rz); b.at(x, 0.05, z, a, () => { b.box(5, 0.12, 2.2, 0xb9b2a4, 0, 0.06, 0); b.box(5.2, 0.14, 2.3, 0x2f6fd6, 0, 2.75, 0); [-2.3, 2.3].forEach(q => b.box(0.1, 2.6, 0.1, 0x55606a, q, 1.4, -0.9)); b.box(4.4, 1.7, 0.05, 0x9fc4da, 0, 1.5, -0.95); b.box(3, 0.1, 0.55, 0x9a6b42, -0.4, 0.62, -0.5); b.box(0.12, 2.7, 0.12, 0x55606a, 2.9, 1.4, 0.8); b.box(0.75, 0.75, 0.08, 0x1f66d8, 2.9, 2.8, 0.8); });
    const wait = [0, 1].map(k => { const r = robot(w.mats, pick([C.cyan, C.mag, C.yel, C.grn]), k, 'walker'); r.scale.setScalar(rnd(0.98, 1.1)); r.userData.shade(1.3); w.scene.add(r); const home = [x + Math.cos(a) * (k * 1.5 - 0.5) + Math.sin(a) * 0.5, z - Math.sin(a) * (k * 1.5 - 0.5) + Math.cos(a) * 0.5]; r.position.set(home[0], 0.16, home[1]); r.rotation.y = a; return { r, home, a, st: 0, t: 0 }; }); return { s, wait, a, rx: o.rx, rz: o.rz }; });
  w.tick.push((t, dt) => w.busAt.forEach(B => B.wait.forEach((p, k) => {
    const u = p.r.userData, to = (x, z, v) => { const dx = x - p.r.position.x, dz = z - p.r.position.z, d = Math.hypot(dx, dz); if (d < 0.08) return true; const m = Math.min(d, v * dt); p.r.position.x += dx / d * m; p.r.position.z += dz / d * m; turnTo(p.r, Math.atan2(dx, dz), dt * 8); u.go(m); return false; };
    if (p.st === 0) { u.idle(t); turnTo(p.r, p.a, dt * 4); if (B.bus && B.bus.stop > 1.2 && k === B.pick) { p.st = 1; p.d = [B.bus.x + B.bus.sz * -1 * 0 + B.rx * 1.35 + B.bus.sx * 1.1, B.bus.z + B.rz * 1.35 + B.bus.sz * 1.1]; } }
    else if (p.st === 1) { if (to(p.d[0], p.d[1], 2.6)) { p.r.visible = false; p.st = 2; p.t = rnd(14, 26); } }
    else if (p.st === 2) { p.t -= dt; if (p.t < 0) { const q = k ? 1 : -1; p.r.position.set(p.home[0] + Math.cos(B.a) * q * 9, 0.08, p.home[1] - Math.sin(B.a) * q * 9); p.r.visible = true; p.st = 3; } } else if (to(p.home[0], p.home[1], 1.7)) p.st = 0;
  })));
  w.bays = [[w.site.hub.s, -1], ...w.stops.map(s => [s, 1])]; w.bays.forEach(([s, q]) => { for (let k = -8; k <= 8; k++) { R1.at(s + k, q * 4.4, o); const e = Math.abs(k) > 6 ? 0.55 : 1; b.box(1.6 * e, 0.06, 1.25, 0x4b5057, o.x - o.rx * q * (1 - e) * 0.8, 0.11, o.z - o.rz * q * (1 - e) * 0.8, 0, o.a, 0); if (k % 2 && e === 1) { R1.at(s + k, q * 3.7, o); b.box(0.14, 0.02, 0.9, 0xf4f1e6, o.x, 0.16, o.z, 0, o.a, 0); } } });
  b.build(w.scene);
}

// ---------- движение ----------
function traffic(w) {
  const { scene, mats } = w, cars = [], o = {}, o2 = {}, ph = w.phone, PAINT = [0xb3261e, 0xeef1f4, 0x1f4e8c, 0x1b1f24, 0x8d969f, 0x2c6e4f, 0xd8dde1, 0xc46a1f, 0x5b2333, 0x3f6f8f];
  const put = (R, list, v) => list.forEach((type, i) => { const m = makeCar(mats, type, type === 'taxi' ? 0xf5b81c : type === 'van' ? 0xf6f8fa : type === 'bus' ? 0x1f8a5b : type === 'truck' ? 0x2a5fa8 : pick(PAINT)), u = m.userData; if (type === 'van') [1, -1].forEach(q => { const s = sign('MAKON', C.blue, 2.5, 0.78, { both: false }); s.position.set(q * 1.05, 1.66, -1); s.rotation.y = q * Math.PI / 2; m.children[0].add(s); }); m.scale.setScalar(0.94); scene.add(m); cars.push({ m, u, R, type, d: R.L * (i + rnd(0.1, 0.5)) / list.length, v: 3, a: 0, max: v * rnd(0.9, 1.1), van: type === 'van', id: cars.length, stop: 0, lat: 0, last: '', idle: 0, ghost: 0, load: 0, turn: 0, tk: rnd(0.4), len: u.len, lim: 9, x: 0, z: 0, sx: 0, sz: 1 }); });
  put(w.rt.van, ph ? ['van', 'van', 'van'] : ['van', 'van', 'van', 'van', 'van'], 9); put(w.rt.cw, ph ? ['bus', 'sedan', 'taxi'] : ['bus', 'sedan', 'taxi', 'hatch', 'suv', 'bus', 'sedan'], 8); put(w.rt.ccw, ph ? ['taxi', 'suv', 'hatch'] : ['taxi', 'suv', 'hatch', 'sedan', 'taxi'], 8.2); put(w.rt.mid, ph ? ['hatch', 'taxi'] : ['hatch', 'taxi', 'sedan', 'suv'], 7.5); put(w.rt.far, ph ? ['truck', 'sedan', 'suv'] : ['truck', 'sedan', 'suv', 'taxi', 'truck', 'hatch'], 11); put(w.rt.far2, ph ? ['sedan', 'truck', 'hatch'] : ['sedan', 'truck', 'hatch', 'suv', 'sedan'], 11);
  const H = w.site.hub, hs = w.rt.van.near(H.x + Math.sin(H.ry) * 11.6, H.z + Math.cos(H.ry) * 11.6), ds = w.rt.van.near(w.dock.x, w.dock.z), bs = w.busAt.map(B => { w.plan.R1.at(B.s, 1.85, o); return w.rt.cw.near(o.x, o.z); }); w.cars = cars; w.hub = { n: 0, van: null };
  // положение по двум осям — длинные машины правильно вписываются в поворот
  const set = c => { const h = c.u.wb / 2; c.R.at(c.d + h, o); c.R.at(c.d - h, o2); c.x = (o.x + o2.x) / 2; c.z = (o.z + o2.z) / 2; c.y = (o.y + o2.y) / 2; c.h = Math.atan2(o.x - o2.x, o.z - o2.z); c.sx = Math.sin(c.h); c.sz = Math.cos(c.h); if (c.lat) { c.x -= c.sz * c.lat; c.z += c.sx * c.lat; } c.p = Math.atan2(o2.y - o.y, c.u.wb); c.fa = o.a; c.fut = [0.6, 2.6, 5, 7.6].map(k => { c.R.at(c.d + c.len / 2 + k, o); return [o.x, o.z, k]; }); }; cars.forEach((c, i) => { c.d = Math.max(c.d, 6); for (let k = 0; k < 60; k++) { set(c); if (!cars.slice(0, i).some(q => Math.hypot(q.x - c.x, q.z - c.z) < 7 + (q.len + c.len) / 4)) break; c.d = c.R.closed ? (c.d + 5) % c.R.L : Math.min(c.d + 5, c.R.L - 7); } });
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), brake = g => Math.sqrt(Math.max(0, 2 * 4.2 * (g - 0.6)));
  w.tick.push((t, dt) => cars.forEach(c => {
    let goal = c.max, why = ''; c.ghost -= dt; c.tk -= dt; const nose = c.len / 2;
    if (c.tk < 0) { c.tk = 0.22; const a1 = c.R.at(c.d + nose + 1, o).a, a2 = c.R.at(c.d + nose + 8, o).a, a3 = c.R.at(c.d + nose + 15, o).a, k = Math.abs(wrap(a2 - a1)); c.lim = k > 0.16 ? Math.max(2.9, Math.sqrt(3.1 * 7 / k)) : 99; const q = wrap(a3 - c.h), j = w.junctions.some(J => (J[0] - c.x) ** 2 + (J[1] - c.z) ** 2 < 380); c.turn = j && Math.abs(q) > 0.62 && c.lim < 9 ? Math.sign(q) : (c.stop > 0 && c.stop < 1.2 ? 1 : 0); }
    goal = Math.min(goal, c.lim);
    for (const q of cars) { if (q === c) continue; const rx = q.x - c.x, rz = q.z - c.z, D = rx * rx + rz * rz; if (D > 500) continue; const f = rx * c.sx + rz * c.sz; if (f <= 0) continue; const l = Math.abs(rx * c.sz - rz * c.sx), dot = q.sx * c.sx + q.sz * c.sz, gap = f - nose - q.len / 2;
      if (dot > 0.45 && l < 1.75) { const g = Math.max(0, Math.min(99, q.v * dot + (gap - 1.8) * 0.85)); if (g < goal) { goal = g; why = 'car'; } } else if (c.ghost < 0 && dot <= 0.45 && dot > -0.72 && l < 1.4 + q.len / 2 && f < nose + 7 && q.id < c.id) { const g = brake(f - nose - 2.2); if (g < goal) { goal = g; why = 'cross'; } } }
    for (const L of w.lights) { const dx = L.x - c.x, dz = L.z - c.z, D = Math.hypot(dx, dz), al = (dx * c.sx + dz * c.sz) / D, gap = D - nose - L.r; if (D > 34 || al < 0.86 || gap < -1.2) continue; const s = w.lightState(L, t, Math.abs(c.sx * L.tx + c.sz * L.tz) > 0.7); if (s === 0 || (s === 1 && gap > c.v * c.v / 11)) { const g = brake(gap); if (g < goal) { goal = g; why = 'light'; } } }
    // выезд со второстепенной дороги: пропускаем тех, кто на главной
    for (const L of w.yields) { const dx = L.x - c.x, dz = L.z - c.z, D = Math.hypot(dx, dz), gap = D - nose - 8; if (D > 26 || gap < -1 || (dx * c.sx + dz * c.sz) / D < 0.86 || Math.abs(c.sx * L.tx + c.sz * L.tz) > 0.7 || c.ghost > 0) continue; if (cars.some(q => { if (q === c || Math.abs(q.sx * L.tx + q.sz * L.tz) < 0.55) return false; const ex = L.x - q.x, ez = L.z - q.z, f = ex * q.sx + ez * q.sz; return Math.hypot(ex, ez) < 24 && f > -9 && f < 6 + q.v * 2.6 && !(q.v < 0.3 && f > 9); })) { const g = brake(gap); if (g < goal) { goal = g; why = 'yield'; } } }
    for (const Z of w.zebras) { if (!Z.wait && !Z.busy) continue; const dx = Z.x - c.x, dz = Z.z - c.z, f = dx * c.sx + dz * c.sz, l = Math.abs(dx * c.sz - dz * c.sx), gap = f - nose - 2.1; if (f < 0 || f > 24 || l > 3.2 || gap < -0.8 || Math.abs(c.sx * Z.tx + c.sz * Z.tz) < 0.75) continue; if (!Z.busy && gap < c.v * c.v / 11) continue; const g = brake(gap); if (g < goal) { goal = g; why = 'zebra'; } }
    for (const r of w.people) { if (r.userData.yld) continue; const rx = r.position.x - c.x, rz = r.position.z - c.z, f = rx * c.sx + rz * c.sz; if (f > 0 && f < nose + 7 && Math.abs(rx * c.sz - rz * c.sx) < (c.lat > 0.3 ? 1.1 : 1.5)) { const g = brake(f - nose - 1.4); if (g < goal) { goal = g; why = 'man'; } } }
    { c.R.at(c.d + nose + 1.6, o); const ax = o.x, az = o.z; c.R.at(c.d + nose + 4, o); const cx = o.x, cz = o.z; c.R.at(c.d + nose + 6.6, o); for (const r of w.people) { if (r.userData.yld) continue; const p = r.position; if ((p.x - ax) ** 2 + (p.z - az) ** 2 < 2.6) { goal = 0; why = 'man'; } else if ((p.x - cx) ** 2 + (p.z - cz) ** 2 < 2.9 || (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < 2.4) { const g = brake((p.x - cx) ** 2 + (p.z - cz) ** 2 < 2.9 ? 2.4 : 4.8); if (g < goal) { goal = g; why = 'man'; } } } }
    const halt = (s, key, sec) => { let gap = s - c.d; if (c.last === key || gap < -0.8 || gap > 26) return false; goal = Math.min(goal, Math.max(0.35, Math.sqrt(2 * 3 * Math.max(0, gap)))); if (key !== 'dock' && gap < 17) c.pull = true; if (gap < 0.3) { c.last = key; c.stop = sec; c.at = key; return true; } };
    if (c.van) {
      if (!w.hub.van || w.hub.van === c || c.last === 'hub') { if (halt(hs, 'hub', 40)) { w.hub.van = c; c.wt = 0; } }
      if (halt(ds, 'dock', 99)) c.un = 0.8;
      if (c.stop > 0 && c.at === 'hub') { c.wt += dt; if (c.load >= 6 || (c.wt > 13 && c.load > 0) || c.wt > 26) { c.stop = 0; w.hub.van = null; } }
      if (c.stop > 0 && c.at === 'dock') { c.un -= dt; if (c.un < 0) { if (c.load > 0) { c.load--; c.un = 0.55; w.pulse = 1; w.fly3(new THREE.Vector3(c.x - c.sx * 2.4, c.y + 1.6, c.z - c.sz * 2.4)); } else c.stop = 0; } }
    } else if (c.type === 'bus') bs.forEach((s, i) => { if (halt(s, 'b' + i, 6.5)) { const B = w.busAt[i]; B.bus = c; B.pick = Math.floor(rnd(2)); } });
    if (c.stop > 0) { goal = 0; if (!c.van) c.stop -= dt; if (c.stop <= 0) { c.out = true; } }
    if (c.van && c.stop === 0 && c.at === 'hub') { c.out = true; c.at = ''; }
    if (c.out && c.lat > 0.2) { c.turn = 1; if (c.lat > 1.5 && c.v < 1 && cars.some(q => { if (q === c) return false; const rx = q.x - c.x, rz = q.z - c.z, f = rx * c.sx + rz * c.sz, l = -(rx * c.sz - rz * c.sx); return q.sx * c.sx + q.sz * c.sz > 0.5 && Math.abs(l) > 0.8 && Math.abs(l) < 3.2 && f < nose + 2 && f > -nose - 3 - q.v * 1.4 && !(q.v < 0.2 && f < -nose); })) { goal = 0; why = 'light'; } }
    if (c.pull && c.stop <= 0) c.turn = -1;
    { const L0 = c.lat, tg = c.pull ? 1.95 : 0; if (c.out && c.v > 0.5) { c.pull = c.out = false; } c.lat += Math.max(-1, Math.min(1, (tg - c.lat) * 1.6)) * dt * Math.min(1, c.v / 2.2); if (!c.pull && c.lat < 0.02) c.lat = 0; c.dl = (c.lat - L0) / dt; }
    const acc = Math.max(-7.5, Math.min(goal > c.v ? 2.6 : 0, (goal - c.v) * 3)); c.v = Math.max(0, c.v + acc * dt); if (goal === 0 && c.v < 0.12) c.v = 0; c.why = why;
    if (c.v < 0.25 && c.stop <= 0 && why !== 'light' && why !== 'zebra' && why !== 'man') { c.idle += dt; if (c.idle > 7) { c.ghost = 2.4; c.idle = 0; } } else c.idle = 0;
    c.d += c.v * dt; if (c.R.closed) { if (c.d > c.R.L) c.d -= c.R.L; } else if (c.d >= c.R.L - 6) c.d = 6; set(c);
    c.m.position.set(c.x, c.y + 0.15, c.z); c.m.rotation.set(c.p, c.h - Math.max(-0.22, Math.min(0.22, (c.dl || 0) / Math.max(2.5, c.v) * 0.9)), 0, 'YXZ'); const st = Math.max(-0.55, Math.min(0.55, wrap(c.fa - c.h) * 2.2)); c.u.brake.visible = acc < -0.7 || (c.v < 0.1 && c.stop <= 0) || c.stop > 0.4; c.u.set(c.v, dt, st, c.turn, t, acc);
  }));
  // посылки влетают в ядро сервера
  const pool = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0xd8a35c })); m.visible = false; m.userData.k = 9; scene.add(m); return m; });
  w.fly3 = p => { const m = pool.find(q => q.userData.k > 1); if (m) { m.userData.k = 0; m.userData.p = p; } };
  w.tick.push((t, dt) => pool.forEach(m => { if (m.userData.k > 1) { m.visible = false; return; } m.userData.k += dt * 0.6; const k = m.userData.k; m.visible = true; m.position.lerpVectors(m.userData.p, w.coreAt, Math.min(1, k)); m.position.y += Math.sin(Math.min(1, k) * Math.PI) * 7; m.rotation.set(t * 4, t * 3, 0); m.scale.setScalar(1.2 - k * 0.7); }));
}

// ---------- пункт отправки: штабель коробок и грузчик ----------
function loader(w) {
  const H = w.site.hub, g = new THREE.Group(), P = w.mats.pool; g.position.set(H.x, 0.1, H.z); g.rotation.y = H.ry; w.scene.add(g); g.updateMatrixWorld(true);
  const pile = []; for (let i = 0; i < 12; i++) { const n = P.node('parcel', g, 2.7 + (i % 3) * 0.72 - 0.4, 0.24 + Math.floor(i / 6) * 0.47, 5.2 + (Math.floor(i / 3) % 2) * 0.62); n.rotation.y = (i % 4 - 1.5) * 0.05; P.add('stripe', n, [C.cyan, C.mag, C.yel, C.grn, C.org, C.vio][i % 6]); pile.push(n); }
  const r = robot(w.mats, C.org, 1, 'mech'), u = r.userData; u.carry(C.blue).visible = false; u.shade(1.4); g.add(r); r.scale.setScalar(1.15); r.position.set(3.4, 0, 6.9); let st = 0, wt = 0; const v = new THREE.Vector3();
  const to = (x, z, dt) => { const dx = x - r.position.x, dz = z - r.position.z, d = Math.hypot(dx, dz); if (d < 0.1) return true; const m = Math.min(d, 3.3 * dt); r.position.x += dx / d * m; r.position.z += dz / d * m; turnTo(r, Math.atan2(dx, dz), dt * 9); u.go(m); return false; };
  w.tick.push((t, dt) => {
    pile.forEach((n, i) => { n.visible = i < w.hub.n; }); const c = w.hub.van, ready = c && c.stop > 0 && c.v < 0.05;
    if (st === 0) { if (ready && w.hub.n > 0 && c.load < 6) { if (to(3.1, 6.7, dt)) { u.reach(t); wt += dt; turnTo(r, Math.PI, dt * 8); if (wt > 0.55) { wt = 0; w.hub.n--; u.box.visible = true; st = 1; } } } else if (to(3.4, 6.9, dt)) { u.idle(t); turnTo(r, 0, dt * 3); } }
    else { if (!ready) { if (to(3.4, 6.9, dt)) { u.idle(t); w.hub.n++; u.box.visible = false; st = 0; } return; } v.set(c.x - c.sx * 3.4, 0, c.z - c.sz * 3.4); g.worldToLocal(v); if (to(v.x, v.z, dt)) { wt += dt; u.idle(t); if (wt > 0.35) { wt = 0; u.box.visible = false; c.load++; st = 0; } } }
  });
}

// ---------- курьеры: магазин → пункт отправки ----------
function couriers(w) {
  const R = w.plan.R1, H = w.site.hub, o = {}, rank = { '-1': 0, 1: 0 }, make = (s, i, late) => { const hs = s.s < H.s ? -1 : 1;
    const r = robot(w.mats, s.c, (i + late) % 3, 'courier'), u = r.userData, box = u.carry(s.c); r.scale.setScalar(1.12); u.shade(1.4); w.scene.add(r); w.people.push(r); const off = -5.4 - late * 0.7 - (i % 2) * 0.35, side = late ? 1 : -1, sd = s.s + side * 1.3, hd = H.s + hs * (hs > 0 ? 0.55 : 0.5) + hs * 0.88 * rank[hs]++, sp = rnd(2.2, 2.9);
    const P = [[sd, -7.8], [sd, off], [hd, off], [hd, -7.4]], len = P.slice(1).map((p, k) => Math.hypot(p[0] - P[k][0], p[1] - P[k][1])), L = len.reduce((a, b) => a + b, 0); let st = 0, d = 0, wait = rnd(5) + late * 6;
    const at = q => { let k = 0; while (k < 2 && q > len[k]) { q -= len[k]; k++; } const m = Math.min(1, q / len[k]); R.at(P[k][0] + (P[k + 1][0] - P[k][0]) * m, P[k][1] + (P[k + 1][1] - P[k][1]) * m, o); r.position.set(o.x, 0.08, o.z); }; at(0); r.rotation.y = s.ry; box.visible = false; let px = r.position.x, pz = r.position.z;
    return (t, dt) => {
      const q = (w.data.stores || []).find(x => x.name === s.name), busy = q && q.n;
      if (st === 0) { wait -= dt; if (busy && wait < 1.4 && wait > 0) { turnTo(r, s.ry + Math.PI, dt * 6); u.reach(t); } else { turnTo(r, s.ry, dt * 4); if (!busy && (t + i * 3) % 10 < 2.5) u.wave(t); else u.idle(t); } if (!busy) { box.visible = false; return; } if (wait < 0.3) box.visible = true; if (wait <= 0) st = 1; }
      else if (st === 2) { wait -= dt; turnTo(r, H.ry + Math.PI, dt * 6); if (w.hub.n >= 12) { wait = 0.8; u.idle(t); return; } if (wait < 0.6 && box.visible) { box.visible = false; w.hub.n++; } if (box.visible) u.idle(t); else u.reach(t * 0.4); if (wait <= 0) st = 3; }
      else { d += dt * sp * (st === 1 ? 0.88 : -1.08); at(Math.max(0, Math.min(L, d))); const dx = r.position.x - px, dz = r.position.z - pz, m = Math.hypot(dx, dz); if (m > 1e-4) turnTo(r, Math.atan2(dx, dz), dt * 8); u.go(m); if (st === 1 && d >= L) { st = 2; wait = 1.5; } if (st === 3 && d <= 0) { st = 0; wait = rnd(5, 15); } }
      px = r.position.x; pz = r.position.z;
    };
  };
  w.shops.forEach((s, i) => { w.tick.push(make(s, i, 0)); const q = w.data.stores[i]; if (q && q.n > 2) w.tick.push(make(s, i, 1)); });
}

// ---------- прохожие: гуляют, смотрят витрины, болтают, переходят по зебре ----------
function walkers(w) {
  const P = w.plan, o = {}, A = [], n = w.phone ? 14 : 34, slots = w.site.shops.map(s => s.s), N = P.R1.p.length; w.walk = A;
  w.zebras.forEach(Z => { Z.r.at(Z.s, 0, o); Z.x = o.x; Z.z = o.z; Z.tx = Math.sin(o.a); Z.tz = Math.cos(o.a); });
  for (let i = 0; i < n; i++) {
    const r = robot(w.mats, pick([C.cyan, C.mag, C.yel, C.grn, C.org]), i % 3, 'walker'), u = r.userData; r.scale.setScalar(rnd(0.9, 1.14)); u.shade(1.3); w.scene.add(r); const bag = u.giveBag(pick([0x1f66d8, 0xe0447c, 0xf0b52e, 0x2f8f5a])); bag.visible = rnd() < 0.2;
    if (i % 6 === 5) { const S = w.site.park, R = rnd(9.5, 10.7), dir = i % 4 < 2 ? 1 : -1, sp = rnd(1.1, 1.7); let a = rnd(6.28); w.tick.push((t, dt) => { a += dt * sp * dir / R; r.position.set(S.x + Math.cos(a) * R, 0.12, S.z + Math.sin(a) * R); r.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir); u.go(dt * sp); }); continue; }
    const R = i % 3 === 2 ? P.R2 : P.R1; w.people.push(r); A.push({ r, u, R, bag, d: rnd(12, R.p.length - 12), dir: i % 2 ? 1 : -1, side: i % 4 < 2 ? 1 : -1, base: R.walk - rnd(0.75, 1.45), lat: 0, off: null, sp: rnd(1.2, 1.9), st: 'go', t: 0, cd: rnd(6), id: i });
  }
  const goto = (p, d, off, sp, dt) => { const cur = p.off, dd = d - p.d, df = off - cur, L = Math.hypot(dd, df); if (L < 0.06) return true; const m = Math.min(L, sp * dt); p.d += dd / L * m; p.off += df / L * m; p.mv = m; return false; };
  A.forEach(p => { p.off = p.side * p.base; let px = null, pz = 0; w.tick.push((t, dt) => {
    p.t -= dt; p.cd -= dt; const N2 = p.R.p.length; let still = false;
    if (p.st === 'go') {
      let slow = 1, lat = 0; for (const q of A) { if (q === p || q.R !== p.R || q.side !== p.side || q.st === 'cross') continue; const g = (q.d - p.d) * p.dir; if (g > 0 && g < 2.6 && Math.abs(q.off - p.off) < 0.62) { lat = p.dir * p.side > 0 ? -0.55 : 0.55; if (q.dir === p.dir) slow = Math.min(slow, g < 1.1 ? 0.35 : 0.85); if (q.st === 'go' && q.dir !== p.dir && p.cd < 0 && q.cd < 0 && g < 1.7 && rnd() < 0.3) { const T = rnd(5, 9); [p, q].forEach((e, k) => { e.st = 'talk'; e.t = T; e.mate = k ? p : q; e.first = !k; e.cd = T + rnd(12, 25); }); } } }
      p.u.yld = false; p.R.at(p.d + p.dir * 1.1, p.off, o);   // у поворота смотрим, не едет ли машина
      const me = p.r.position, inWay = w.cars.some(c => c.v > 0.2 && c.fut.some(q => (q[0] - me.x) ** 2 + (q[1] - me.z) ** 2 < 3.2));   // уже на пути — не замираем, а доходим
      if (!inWay && w.cars.some(c => { const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 170) return false; const f = dx * c.sx + dz * c.sz, l = Math.abs(dx * c.sz - dz * c.sx); return (l < 1.25 && Math.abs(f) < c.len / 2 + 0.3) || c.fut.some(q => q[2] < 0.8 + c.v * 1.25 && c.v > 0.4 && (q[0] - o.x) ** 2 + (q[1] - o.z) ** 2 < 2.6); })) { slow = 0; still = true; p.u.yld = (p.yt = (p.yt || 0) + dt) < 7; p.u.idle(t); } else p.yt = 0;
      p.lat += (lat - p.lat) * Math.min(1, dt * 2.5); p.d += dt * p.sp * p.dir * slow; p.off += (p.side * (p.base + (p.R === P.R1 && w.bays.some(q => q[1] === p.side && Math.abs(q[0] - p.d) < 9) ? 0.75 : 0)) + p.lat - p.off) * Math.min(1, dt * 3);
      if (!p.R.closed) { if (p.d > N2 - 10) p.dir = -1; if (p.d < 10) p.dir = 1; } else p.d = ((p.d % N2) + N2) % N2;
      if (p.cd < 0) { const Z = w.zebras.find(z => z.r === p.R && Math.abs(z.s - p.d) < 0.4); if (Z) { p.cd = 5; if (rnd() < 0.55) { p.st = 'curb'; p.Z = Z; p.t = 9; Z.wait++; } } else if (p.R === P.R1 && p.side < 0) { const s = slots.find(q => Math.abs(q + 1.9 - p.d) < 0.4); if (s != null) { p.cd = 4; if (rnd() < 0.4) { p.st = 'shop'; p.s = s + 1.9; p.t = 99; p.in = false; } } } }
    } else if (p.st === 'talk') { p.u.talk(t, Math.floor(p.t / 1.7) % 2 === (p.first ? 0 : 1)); const q = p.mate.r.position; turnTo(p.r, Math.atan2(q.x - p.r.position.x, q.z - p.r.position.z), dt * 6); still = true; if (p.t < 0) p.st = 'go'; else if (p.t < 1 && p.first) p.u.wave(t); }
    else if (p.st === 'shop') { if (!p.in) { if (goto(p, p.s, -8.05, p.sp, dt)) { p.in = true; p.t = rnd(4, 8); } } else { still = true; p.R.at(p.d, 0, o); turnTo(p.r, Math.atan2(-o.rx, -o.rz), dt * 5); if (p.t < 1.4) p.u.reach(t * 0.5); else p.u.idle(t); if (p.t < 0) { p.bag.visible = rnd() < 0.65 || p.bag.visible; p.st = 'go'; p.cd = 8; } } }
    else if (p.st === 'curb') { const Z = p.Z; if (goto(p, Z.s + (p.id % 3 - 1) * 0.8, p.side * (p.R.half + 0.55), p.sp, dt)) { still = true; p.u.idle(t); p.R.at(p.d, 0, o); turnTo(p.r, Math.atan2(-o.rx * p.side, -o.rz * p.side), dt * 6); const bad = w.cars.some(c => { const dx = Z.x - c.x, dz = Z.z - c.z, f = dx * c.sx + dz * c.sz, l = Math.abs(dx * c.sz - dz * c.sx); return l < 3.4 && f > -c.len / 2 - 1.6 && f - c.len / 2 < 3 + c.v * 2.6 && !(c.v < 0.35 && f - c.len / 2 > 1.5); }); if (!bad) { Z.wait--; Z.busy++; p.st = 'cross'; } else if (p.t < 0) { Z.wait--; p.st = 'go'; p.cd = 10; } } }
    else if (p.st === 'cross') { if (goto(p, p.d, -p.side * p.base, p.sp * 1.25, dt)) { p.side = -p.side; p.Z.busy--; p.st = 'go'; p.cd = 9; p.lat = 0; if (rnd() < 0.5) p.dir = -p.dir; } }
    p.R.at(p.d, p.off, o); p.r.position.set(o.x, Math.abs(p.off) < p.R.half ? 0.15 : 0.08, o.z); if (px != null) { const dx = o.x - px, dz = o.z - pz, m = Math.hypot(dx, dz); if (!still && m > 1e-5) { turnTo(p.r, Math.atan2(dx, dz), dt * 7); p.u.go(Math.min(m, 0.3)); } } px = o.x; pz = o.z;
  }); });
}

function drones(w) {
  const S = w.site, up = (q, y) => new THREE.Vector3(q.x, w.plan.ground(q.x, q.z) + y, q.z), pads = [up(S.office, 15), up(S.laptops, 11), up(S.vault, 12), up(S.hub, 7.5), up(S.service, 8), up(S.server, 10)];
  for (let i = 0; i < (w.phone ? 4 : 6); i++) {
    const g = new THREE.Group(), b = new Batch(w.mats), c = pick([C.cyan, C.org, C.grn]); b.box(0.8, 0.24, 0.8, 0xf3f5f7, 0, 0, 0); b.box(2, 0.07, 0.12, 0x33393f, 0, 0.05, 0, 0, Math.PI / 4); b.box(2, 0.07, 0.12, 0x33393f, 0, 0.05, 0, 0, -Math.PI / 4); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => b.cyl(0.4, 0.4, 0.03, 0x9fb2c0, x * 0.7, 0.14, z * 0.7, 14)); b.nsph(0.12, C.red, 0, -0.05, 0.42, 2.2); b.box(0.7, 0.5, 0.55, 0xc79a63, 0, -0.45, 0); b.box(0.72, 0.1, 0.57, 0x2f6fd6, 0, -0.45, 0); b.build(g); g.scale.setScalar(1.35); w.scene.add(g);
    let A = pads[i % 6], B = pads[(i + 2) % 6], k = rnd(1), wait = 0, T = A.distanceTo(B) / 9; w.tick.push((t, dt) => { if (wait > 0) wait -= dt; else k += dt / T; if (k >= 1) { A = B; do B = pick(pads); while (B === A); k = 0; wait = rnd(1, 3); T = A.distanceTo(B) / 9; } const e = k * k * (3 - 2 * k); g.position.lerpVectors(A, B, e); g.position.y += Math.sin(e * Math.PI) * (22 + i * 2.5) + Math.sin(t * 2 + i) * 0.15; turnTo(g, Math.atan2(B.x - A.x, B.z - A.z), dt * 3); });
  }
}

function air(w) {   // воздушный шар и птицы
  const g = new THREE.Group(), b = new Batch(w.mats), s = 7; for (let i = 0; i < 12; i++) b.add(b.s, new THREE.SphereGeometry(s, 3, 14, i * Math.PI / 6, Math.PI / 6), i % 2 ? 0xf4f6f9 : 0x1f66d8, 1, 0, 0, 0); b.cyl(3.4, 1.3, 3.4, 0x1f66d8, 0, -7, 0, 12); b.box(2, 1.6, 2, 0x9a6b42, 0, -11.4, 0); [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(([x, z]) => b.cyl(0.05, 0.05, 2.6, 0x5a4636, x * 0.9, -9.6, z * 0.9, 5)); b.build(g); const sg = sign('MAKON', C.blue, 9, 2.6, { both: false }); sg.position.set(0, 0, s + 0.25); g.add(sg); const s2 = sign('MAKON', C.blue, 9, 2.6, { both: false }); s2.position.set(0, 0, -s - 0.25); s2.rotation.y = Math.PI; g.add(s2); const p = robot(w.mats, C.yel, 1, 'courier'); p.position.y = -12; g.add(p); w.scene.add(g);
  w.tick.push(t => { const a = t * 0.022 + 3.6; g.position.set(Math.cos(a) * 105 + 20, 58 + Math.sin(t * 0.25) * 3, Math.sin(a) * 90 - 15); g.rotation.y = Math.sin(t * 0.1) * 0.5; p.userData.wave(t); });
  const N = 22, bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, -1.1, 0.25, -0.2, 0, 0, -0.25, 0, 0, 0.35, 0, 0, -0.25, 1.1, 0.25, -0.2], 3)); const m = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0x3a4048, side: THREE.DoubleSide }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), B = Array.from({ length: N }, () => [rnd(-9, 9), rnd(-4, 4), rnd(-9, 9), rnd(6)]); m.frustumCulled = false; w.scene.add(m);
  w.tick.push(t => { m.visible = w.time !== 'night'; const a = t * 0.07, cx = Math.cos(a) * 70, cz = Math.sin(a) * 60, h = Math.atan2(-Math.sin(a), Math.cos(a)); q.setFromEuler(e.set(0, h, 0)); B.forEach((p, i) => { M.compose(v.set(cx + p[0], 44 + p[1] + Math.sin(t + p[3]), cz + p[2]), q, sc.set(1, 1 + Math.sin(t * 8 + p[3]) * 3.4, 1)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; });
}

function boat(w) {
  const g = new THREE.Group(), b = new Batch(w.mats); b.box(2.2, 0.8, 5, 0xf4f6f9, 0, 0.2, 0); b.box(2.24, 0.24, 5.04, 0xc8452f, 0, 0.36, 0); b.box(1.4, 0.8, 1.4, 0xf4f6f9, 0, 0.2, 3, 0, Math.PI / 4); b.box(1.6, 1.3, 1.8, 0x2f6fd6, 0, 1.1, -0.9); b.box(1.8, 0.14, 2, 0xf4f6f9, 0, 1.8, -0.9); b.build(g); const r = robot(w.mats, C.org, 1, 'guard'); r.position.set(0, 0.5, 1.1); g.add(r); w.scene.add(g); const R = w.plan.river, o = {}, a = 130, z = R.p.length - 150;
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

