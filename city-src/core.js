// Общие помощники: палитра, сборка геометрии в 2 меша (тело + неон), вывески, роботы
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const C = { cyan: 0x19dfff, mag: 0xff2bbd, vio: 0x8b4dff, yel: 0xffc933, grn: 0x2dff9a, org: 0xff7a22, blue: 0x2a78ff, red: 0xff3355, white: 0xdfeaff };
let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = (seed - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
export const pick = a => a[Math.floor(rnd(a.length))];
export const reseed = () => { seed = 7; };

export function makeMats() {
  return {
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
    glass: new THREE.MeshBasicMaterial({ color: 0x4fa8ff, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide }),
  };
}
const GEO = {};
const geo = (k, f) => (GEO[k] || (GEO[k] = f())).clone();

// естественные цвета: тёмно-синие заготовки перекрашиваются в материалы здания (стена, пол, отделка)
function natural(c, p) {
  const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255; if (!(b > r + 8 && b > g + 6)) return c; const l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510;
  if (!p.wall) return c;   // свои цвета
  return l < 0.135 ? p.dark : l < 0.222 ? p.wall : l < 0.3 ? p.wall2 : l < 0.46 ? p.trim : 0xc3c9d0;
}
export class Batch {
  constructor(mats, pal) { this.p = pal; this.m = mats; this.s = []; this.n = []; this.g = []; this.M = new THREE.Matrix4(); }
  at(x, y, z, ry, fn) {
    const o = this.M.clone();
    this.M.multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); fn(this); this.M = o; return this;
  }
  add(list, g, color, k, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (this.p && list === this.s) color = natural(color, this.p);
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)).applyMatrix4(this.M);
    const c = new THREE.Color(color).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); list.push(g); return this;
  }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.add(this.s, new THREE.BoxGeometry(w, h, d), c, 1, x, y, z, rx, ry, rz); }
  nbox(w, h, d, c, x, y, z, k = 1.7, rx, ry, rz) { return this.add(this.n, new THREE.BoxGeometry(w, h, d), c, k, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, c, x, y, z, seg = 16, rx, ry, rz) { return this.add(this.s, new THREE.CylinderGeometry(r1, r2, h, seg), c, 1, x, y, z, rx, ry, rz); }
  ncyl(r1, r2, h, c, x, y, z, seg = 16, k = 1.7, rx, ry, rz) { return this.add(this.n, new THREE.CylinderGeometry(r1, r2, h, seg), c, k, x, y, z, rx, ry, rz); }
  ntor(R, r, c, x, y, z, k = 1.7, rx, ry, rz) { return this.add(this.n, new THREE.TorusGeometry(R, r, 6, 40), c, k, x, y, z, rx, ry, rz); }
  sph(r, c, x, y, z) { return this.add(this.s, new THREE.SphereGeometry(r, 14, 10), c, 1, x, y, z); }
  nsph(r, c, x, y, z, k = 1.7) { return this.add(this.n, new THREE.SphereGeometry(r, 10, 8), c, k, x, y, z); }
  glass(w, h, d, x, y, z, ry) { return this.add(this.g, new THREE.BoxGeometry(w, h, d), 0xffffff, 1, x, y, z, 0, ry); }
  // неоновый контур по верхним рёбрам коробки
  edge(w, d, y, c, k = 1.7, t = 0.12, x = 0, z = 0) {
    if (this.p) { const h = 0.42, q = 0.24, o = this.p.cap || 0xf2efe8; this.box(w + q, h, q, o, x, y + 0.1, z + d / 2); this.box(w + q, h, q, o, x, y + 0.1, z - d / 2); this.box(q, h, d + q, o, x + w / 2, y + 0.1, z); this.box(q, h, d + q, o, x - w / 2, y + 0.1, z); return this; }
    this.nbox(w + t, t, t, c, x, y, z + d / 2, k); this.nbox(w + t, t, t, c, x, y, z - d / 2, k);
    this.nbox(t, t, d + t, c, x + w / 2, y, z, k); this.nbox(t, t, d + t, c, x - w / 2, y, z, k); return this;
  }
  build(parent) {
    const out = {};
    [['s', 'solid'], ['n', 'neon'], ['g', 'glass']].forEach(([k, m]) => {
      if (!this[k].length) return;
      const mesh = new THREE.Mesh(mergeGeometries(this[k], false), this.m[m]);
      this[k].forEach(g => g.dispose()); if (this.p && m === 'solid') { mesh.castShadow = mesh.receiveShadow = true; } parent.add(mesh); out[m] = mesh;
      if (m === 'glass') mesh.renderOrder = 5;
    });
    return out;
  }
}

const hex = c => '#' + new THREE.Color(c).getHexString();
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// вывеска: текст на тёмной панели с неоновой рамкой; set() меняет текст на ходу
export function sign(text, color, w, h, opt = {}) {
  const cv = document.createElement('canvas'), S = Math.min(1024 / w, 110); cv.width = Math.round(w * S); cv.height = Math.round(h * S);
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  let last = null;
  const set = (t, sub) => {
    const key = t + '|' + (sub || ''); if (key === last) return; last = key;
    const W = cv.width, H = cv.height, col = hex(color); g.clearRect(0, 0, W, H);
    if (!opt.bare) { g.fillStyle = opt.dark ? '#1b2230' : '#' + new THREE.Color(color).multiplyScalar(0.52).getHexString(); rr(g, 4, 4, W - 8, H - 8, H * 0.12); g.fill(); g.lineWidth = Math.max(4, H * 0.035); g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); }
    const line = (s, y, fs, fill) => {
      g.font = '800 ' + fs + 'px Inter, -apple-system, "Segoe UI", Arial, sans-serif'; const tw = g.measureText(s).width, mx = W * 0.88;
      if (tw > mx) { fs = fs * mx / tw; g.font = '800 ' + fs + 'px Inter, -apple-system, "Segoe UI", Arial, sans-serif'; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, W / 2, y);
    };
    if (sub) { line(t, H * 0.36, H * 0.4, '#fff'); line(sub, H * 0.74, H * 0.27, 'rgba(255,255,255,.88)'); } else line(t, H * 0.53, H * 0.56, '#fff');
    tex.needsUpdate = true;
  };
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(0.98, 0.98, 0.98) });
  const grp = new THREE.Group(), pg = new THREE.PlaneGeometry(w, h), a = new THREE.Mesh(pg, mat); grp.add(a);
  if (opt.both !== false) { const b = new THREE.Mesh(pg, mat); b.rotation.y = Math.PI; b.position.z = -0.16; grp.add(b); }
  set(text, opt.sub); grp.userData.set = set; return grp;
}

let glowTex = null;
export function glow(color, size, x, z, op = 0.5, y = 0.06) {   // световое пятно на мокром асфальте
  if (!glowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c);
  }
  const sx = Array.isArray(size) ? size[0] : size, sz = Array.isArray(size) ? size[1] : size;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; m.userData.night = op; m.visible = false; return m;
}
export function resetShared() { if (glowTex) glowTex.dispose(); glowTex = null; }

// ---------- робот ----------
export function robot(mats, color, kind = 0) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const shell = kind === 1 ? 0xf0f3fa : kind === 2 ? 0x3a4058 : 0xb9c3d8, dark = 0x23283c;
  let b = new Batch(mats);
  b.box(0.62, 0.62, 0.42, shell, 0, 1.12, 0); b.box(0.5, 0.16, 0.36, dark, 0, 0.74, 0); b.box(0.28, 0.42, 0.18, dark, 0, 1.12, -0.28);
  b.cyl(0.09, 0.09, 0.12, dark, 0, 1.47, 0, 8); b.box(0.56, 0.44, 0.46, shell, 0, 1.74, 0);
  b.box(0.46, 0.24, 0.05, 0x05070f, 0, 1.75, 0.23);
  b.nbox(0.09, 0.09, 0.03, color, -0.11, 1.76, 0.26, 2.4); b.nbox(0.09, 0.09, 0.03, color, 0.11, 1.76, 0.26, 2.4);
  b.nbox(0.2, 0.05, 0.03, color, 0, 1.18, 0.22, 2); b.cyl(0.02, 0.02, 0.24, dark, 0.18, 2.06, 0, 6); b.nsph(0.055, color, 0.18, 2.2, 0, 2.4);
  b.nbox(0.03, 0.2, 0.3, color, 0.3, 1.74, 0, 1.4); b.nbox(0.03, 0.2, 0.3, color, -0.3, 1.74, 0, 1.4);
  b.build(body);
  const limb = (x, y, len, w) => { const p = new THREE.Group(); p.position.set(x, y, 0); const q = new Batch(mats); q.box(w, len, w, shell, 0, -len / 2, 0); q.box(w * 1.25, 0.14, w * 1.7, dark, 0, -len, w * 0.2); q.build(p); body.add(p); return p; };
  const la = limb(-0.42, 1.36, 0.56, 0.15), ra = limb(0.42, 1.36, 0.56, 0.15), ll = limb(-0.17, 0.7, 0.6, 0.18), rl = limb(0.17, 0.7, 0.6, 0.18);
  const u = { body, la, ra, ll, rl, ph: rnd(6.28), box: null };
  g.userData = u; g.scale.setScalar(1.15);
  u.walk = (t, k = 1) => { const s = Math.sin(t * 9 + u.ph) * 0.6 * k; ll.rotation.x = s; rl.rotation.x = -s; body.position.y = Math.abs(Math.cos(t * 9 + u.ph)) * 0.06 * k; if (u.box && u.box.visible) { la.rotation.x = ra.rotation.x = -1.35; } else { la.rotation.x = -s; ra.rotation.x = s; } };
  u.type = t => { la.rotation.x = -1.2 + Math.sin(t * 14 + u.ph) * 0.12; ra.rotation.x = -1.2 + Math.cos(t * 12 + u.ph) * 0.12; body.rotation.z = Math.sin(t * 1.3 + u.ph) * 0.025; };
  u.sit = () => { ll.rotation.x = rl.rotation.x = -1.5; body.position.y = -0.18; };
  u.wave = t => { ra.rotation.x = 0; ra.rotation.z = 2.5 + Math.sin(t * 6 + u.ph) * 0.35; la.rotation.x = 0; ll.rotation.x = rl.rotation.x = 0; };
  u.idle = t => { ra.rotation.z = 0; ll.rotation.x = rl.rotation.x = 0; const s = Math.sin(t * 2 + u.ph) * 0.08; la.rotation.x = ra.rotation.x = u.box && u.box.visible ? -1.35 : s; body.position.y = Math.sin(t * 2 + u.ph) * 0.02; };
  u.carry = c => { const q = new Batch(mats), h = new THREE.Group(); q.box(0.56, 0.4, 0.44, 0x151a2e, 0, 0, 0); q.nbox(0.6, 0.06, 0.48, c, 0, 0.06, 0, 2); q.nbox(0.06, 0.42, 0.46, c, 0, 0, 0, 2); q.build(h); h.position.set(0, 1.28, 0.62); body.add(h); u.box = h; return h; };
  return g;
}

// путь по скруглённому прямоугольнику
export function loopAt(hx, hz, r, d, out) {
  const a = 2 * (hx - r), b = 2 * (hz - r), q = Math.PI * r / 2, L = 2 * a + 2 * b + 4 * q; d = ((d % L) + L) % L;
  const segs = [[a, 0], [q, 1], [b, 2], [q, 3], [a, 4], [q, 5], [b, 6], [q, 7]]; let i = 0; while (d > segs[i][0]) { d -= segs[i][0]; i++; }
  const X = hx - r, Z = hz - r;
  const arc = (cx, cz, s) => { const t = s + d / r; out.x = cx + Math.cos(t) * r; out.z = cz + Math.sin(t) * r; out.a = Math.atan2(-Math.sin(t), Math.cos(t)); };
  if (i === 0) { out.x = -X + d; out.z = -hz; out.a = Math.PI / 2; } else if (i === 1) arc(X, -Z, -Math.PI / 2);
  else if (i === 2) { out.x = hx; out.z = -Z + d; out.a = 0; } else if (i === 3) arc(X, Z, 0);
  else if (i === 4) { out.x = X - d; out.z = hz; out.a = -Math.PI / 2; } else if (i === 5) arc(-X, Z, Math.PI / 2);
  else if (i === 6) { out.x = -hx; out.z = Z - d; out.a = Math.PI; } else arc(-X, -Z, Math.PI);
  return L;
}
