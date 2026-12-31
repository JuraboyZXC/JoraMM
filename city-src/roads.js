// План города: извилистые улицы, река, рельеф
import * as THREE from 'three';
export const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

export class Road {   // точки через 1 м: x, z, касательная, y
  constructor(pts, closed, half, walk) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal'), L = c.getLength(), n = Math.round(L); this.closed = closed; this.half = half; this.walk = walk; this.L = n; c.arcLengthDivisions = 600;
    this.p = []; for (let i = 0; i < n + (closed ? 0 : 1); i++) { const u = i / n, a = c.getPointAt(u), t = c.getTangentAt(u); this.p.push({ x: a.x, z: a.z, tx: t.x, tz: t.z, y: 0 }); }
  }
  at(s, off, o = {}) {   // off > 0 — вправо по ходу
    const N = this.p.length; if (this.closed) s = ((s % N) + N) % N; else s = Math.max(0, Math.min(N - 1.001, s)); const i = Math.floor(s), k = s - i, a = this.p[i], b = this.p[(i + 1) % N];
    const tx = mix(a.tx, b.tx, k), tz = mix(a.tz, b.tz, k); o.x = mix(a.x, b.x, k) - tz * off; o.z = mix(a.z, b.z, k) + tx * off; o.y = mix(a.y, b.y, k); o.a = Math.atan2(tx, tz); o.rx = -tz; o.rz = tx; return o;
  }
  near(x, z) { let d = 1e9, s = 0; for (let i = 0; i < this.p.length; i += 3) { const q = this.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; s = i; } } for (let i = Math.max(0, s - 3); i <= Math.min(this.p.length - 1, s + 3); i++) { const q = this.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < d) { d = e; s = i; } } return { d: Math.sqrt(d), s, y: this.p[s].y }; }
}

export function plan() {
  const R1 = new Road([[-68, 18], [-40, 35], [0, 31], [36, 38], [68, 23], [77, -8], [56, -38], [16, -47], [-26, -42], [-61, -33], [-79, -6]], true, 3.7, 6.4);
  const j = (x, z) => { const q = R1.p[R1.near(x, z).s]; return [q.x, q.z]; };
  const R2 = new Road([j(-78, -2), [-50, -1], [-14, -9], [18, -3], [48, -9], j(77, -8)], false, 3.4, 5.8);
  const SERVER = { x: 169, z: -80 };
  const R3 = new Road([j(68, -26), [92, -31], [114, -46], [130, -62], [144, -68.5]], false, 3.4, 0);
  const R4 = new Road([j(-76, 6), [-104, 14], [-140, 2], [-190, 16], [-260, 6]], false, 3.5, 0);
  const R5 = new Road([j(38, 37), [45, 62], [35, 98], [54, 146], [44, 205], [60, 270]], false, 3.5, 0);
  const R6 = new Road([j(-30, -42), [-33, -62], [-54, -80], [-88, -82], [-112, -68]], false, 2.8, 0);
  const river = new Road([[-270, -170], [-150, -140], [-60, -118], [16, -94], [70, -78], [98, -52], [124, -18], [136, 26], [126, 74], [146, 140], [168, 260]], false, 8, 0);
  const cross = R3.p.reduce((b, q, i) => { const d = river.near(q.x, q.z).d; return d < b.d ? { d, i } : b; }, { d: 1e9, i: 0 }).i;
  R3.p.forEach((q, i) => { q.y = smooth(R3.L * 0.45, R3.L * 0.97, i) * 4.6 + smooth(18, 6, Math.abs(i - cross)) * 1.1; });
  const roads = [R1, R2, R3, R4, R5, R6];
  const ground = (x, z) => {
    const d = Math.hypot(x * 0.86, z * 1.02), n = noise(x * 0.021 + 9, z * 0.021 + 4) * 0.65 + noise(x * 0.06, z * 0.06) * 0.35; let y = smooth(112, 235, d) * (8 + 34 * n) + smooth(60, 120, d) * noise(x * 0.05, z * 0.05) * 1.6;
    y = mix(4.55, y, smooth(34, 64, Math.hypot(x - SERVER.x, z - SERVER.z)));
    [R3, R4, R5, R6].forEach(r => { const q = r.near(x, z); if (q.d < 42) y = mix(q.y - 0.05, y, smooth(6, r === R3 ? 22 : 42, q.d)); }); [R1, R2].forEach(r => { const q = r.near(x, z); if (q.d < 16) y = mix(-0.02, y, smooth(8, 16, q.d)); });
    const rv = river.near(x, z).d; if (rv < 24) y = mix(-3.4, y, smooth(5.5, rv < 24 ? 15 : 24, rv)); return y;
  };
  return { R1, R2, R3, R4, R5, R6, river, roads, cross, SERVER, ground, roadDist: (x, z) => Math.min(...roads.map(r => r.near(x, z).d - r.half)) };
}

export function ribbon(road, half, lift, color, opt = {}) {
  const n = road.p.length, pos = [], idx = [], N = road.closed ? n : n - 1, step = opt.step || 1, rows = []; for (let i = 0; i <= N; i += step) rows.push(Math.min(i, N));
  rows.forEach(i => { const q = road.p[i % n], y = (opt.y != null ? opt.y : q.y) + lift; pos.push(q.x + q.tz * half, y, q.z - q.tx * half, q.x - q.tz * half, y, q.z + q.tx * half); });
  for (let i = 0; i < rows.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, opt.mat || new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}
