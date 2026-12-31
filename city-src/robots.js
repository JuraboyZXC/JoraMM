// Роботы и общий «пул»: все одинаковые детали рисуются одним вызовом, поэтому их может быть много
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, rnd, pick } from './core.js';

export const RB = (w, h, d, r, s = 1) => new RoundedBoxGeometry(w, h, d, s, r);
export const bake = fn => { const b = new Batch({}); fn(b); return mergeGeometries(b.s, false); };

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), shown = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
export class Pool {
  constructor() { this.p = {}; this.robots = []; }
  def(name, geo, mat, opt = {}) { this.p[name] = { geo, mat, opt, n: [], c: [] }; }
  add(name, node, color = 0xffffff, k = 1) { const p = this.p[name]; p.n.push(node); p.c.push(new THREE.Color(color).multiplyScalar(k)); return node; }
  node(name, parent, x = 0, y = 0, z = 0, color, k) { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return this.add(name, o, color, k); }
  build(scene) { this.list = Object.values(this.p).filter(p => p.n.length).map(p => { const m = p.im = new THREE.InstancedMesh(p.geo, p.mat, p.n.length); m.frustumCulled = false; p.c.forEach((c, i) => m.setColorAt(i, c)); m.receiveShadow = !!p.opt.shadow; m.userData.mover = !!p.opt.shadow; Object.assign(m.userData, p.opt.data || {}); if (p.opt.order) m.renderOrder = p.opt.order; scene.add(m); return p; }); }
  update() { this.list.forEach(p => { p.n.forEach((o, i) => p.im.setMatrixAt(i, shown(o) ? o.matrixWorld : ZERO)); p.im.instanceMatrix.needsUpdate = true; }); }
}

// ---------- детали ----------
const D = 0x2a3038, J = 0x4a525c, W = 0xffffff;
export function robotParts(pool, M) {
  const g = M.gloss, n = M.accent, sh = { shadow: true };
  pool.def('torso', bake(b => { b.add(b.s, RB(0.66, 0.56, 0.44, 0.17, 3), W, 1, 0, 0.36, 0); b.add(b.s, RB(0.5, 0.2, 0.36, 0.09), W, 1, 0, 0.02, 0); b.add(b.s, new THREE.CylinderGeometry(0.17, 0.19, 0.16, 14), J, 1, 0, 0.12, 0); b.add(b.s, new THREE.CylinderGeometry(0.09, 0.11, 0.12, 12), J, 1, 0, 0.68, 0); [-1, 1].forEach(q => b.add(b.s, new THREE.SphereGeometry(0.115, 9, 6), J, 1, q * 0.36, 0.48, 0)); }), g, sh);
  pool.def('chest', bake(b => { b.add(b.s, new THREE.CylinderGeometry(0.062, 0.062, 0.03, 16), W, 1, 0, 0.42, 0.222, Math.PI / 2); }), n);
  pool.def('head', bake(b => { b.add(b.s, RB(0.7, 0.54, 0.56, 0.23, 3), W, 1, 0, 0.3, 0); b.add(b.s, RB(0.58, 0.36, 0.14, 0.069, 2), 0x0a0e15, 1, 0, 0.3, 0.232); [-1, 1].forEach(q => { b.add(b.s, new THREE.CylinderGeometry(0.115, 0.125, 0.07, 18), J, 1, q * 0.36, 0.3, 0, 0, 0, Math.PI / 2); }); }), g, sh);
  pool.def('ears', bake(b => [-1, 1].forEach(q => b.add(b.s, new THREE.TorusGeometry(0.075, 0.016, 6, 18), W, 1, q * 0.4, 0.3, 0, 0, Math.PI / 2, 0))), n);
  pool.def('eyes', bake(b => [-1, 1].forEach(q => b.add(b.s, RB(0.085, 0.13, 0.02, 0.0099, 2), W, 1, q * 0.125, 0, 0))), n);
  pool.def('smile', bake(b => b.add(b.s, new THREE.TorusGeometry(0.062, 0.013, 5, 12, Math.PI), W, 1, 0, 0, 0, 0, 0, Math.PI)), n);
  pool.def('ant', bake(b => { b.add(b.s, new THREE.CylinderGeometry(0.013, 0.018, 0.2, 6), 0x9aa3ad, 1, 0.16, 0.65, -0.04); b.add(b.s, new THREE.SphereGeometry(0.045, 8, 6), W, 1, 0.16, 0.77, -0.04); }), n);
  pool.def('uarm', bake(b => { b.add(b.s, new THREE.CapsuleGeometry(0.085, 0.2, 3, 9), W, 1, 0, -0.15, 0); b.add(b.s, new THREE.SphereGeometry(0.075, 8, 6), J, 1, 0, -0.32, 0); }), g, sh);
  pool.def('larm', bake(b => { b.add(b.s, new THREE.CapsuleGeometry(0.082, 0.17, 3, 9), W, 1, 0, -0.14, 0); b.add(b.s, new THREE.SphereGeometry(0.085, 9, 6), D, 1, 0, -0.32, 0.01); b.add(b.s, new THREE.CapsuleGeometry(0.026, 0.06, 3, 7), D, 1, 0.05, -0.32, 0.06, 0.5); }), g, sh);
  pool.def('uleg', bake(b => { b.add(b.s, new THREE.SphereGeometry(0.105, 9, 6), J, 1, 0, 0, 0); b.add(b.s, new THREE.CapsuleGeometry(0.1, 0.16, 3, 9), W, 1, 0, -0.17, 0); b.add(b.s, new THREE.SphereGeometry(0.085, 8, 6), J, 1, 0, -0.35, 0); }), g, sh);
  pool.def('lleg', bake(b => { b.add(b.s, new THREE.CapsuleGeometry(0.098, 0.14, 3, 9), W, 1, 0, -0.15, 0); b.add(b.s, RB(0.22, 0.13, 0.36, 0.06), D, 1, 0, -0.31, 0.05); }), g, sh);
  // одежда
  pool.def('vest', bake(b => { b.add(b.s, RB(0.71, 0.5, 0.49, 0.18, 3), W, 1, 0, 0.35, 0); b.add(b.s, RB(0.73, 0.055, 0.51, 0.025), 0xe8f2f8, 1, 0, 0.24, 0); }), M.cloth, sh);
  pool.def('coat', bake(b => { b.add(b.s, RB(0.72, 0.66, 0.5, 0.18, 3), W, 1, 0, 0.29, 0); b.add(b.s, RB(0.05, 0.56, 0.02, 0.009), 0xf4f1ea, 1, 0, 0.29, 0.25); }), M.cloth, sh);
  pool.def('cap', bake(b => { b.add(b.s, new THREE.SphereGeometry(0.36, 20, 9, 0, 6.3, 0, 1.45), W, 1, 0, 0.36, -0.01); b.add(b.s, RB(0.46, 0.05, 0.3, 0.024), W, 1, 0, 0.42, 0.38, 0.14); }), M.cloth, sh);
  pool.def('helm', bake(b => { b.add(b.s, new THREE.SphereGeometry(0.38, 20, 9, 0, 6.3, 0, 1.45), W, 1, 0, 0.36, 0); b.add(b.s, new THREE.CylinderGeometry(0.44, 0.46, 0.04, 24), W, 1, 0, 0.4, 0.03); b.add(b.s, RB(0.1, 0.08, 0.7, 0.03), 0xf4f6f8, 1, 0, 0.71, 0); }), M.cloth, sh);
  pool.def('beanie', bake(b => { b.add(b.s, new THREE.SphereGeometry(0.37, 18, 9, 0, 6.3, 0, 1.4), W, 1, 0, 0.35, 0); b.add(b.s, new THREE.TorusGeometry(0.34, 0.05, 7, 22), 0xf2efe8, 1, 0, 0.42, 0, Math.PI / 2); b.add(b.s, new THREE.SphereGeometry(0.09, 8, 6), 0xf2efe8, 1, 0, 0.75, 0); }), M.cloth, sh);
  pool.def('scarf', bake(b => { b.add(b.s, new THREE.TorusGeometry(0.2, 0.075, 8, 20), W, 1, 0, 0.66, 0, Math.PI / 2); b.add(b.s, RB(0.13, 0.34, 0.06, 0.028), W, 1, 0.13, 0.46, 0.25, -0.05, 0, 0.1); }), M.cloth, sh);
  pool.def('tie', bake(b => { b.add(b.s, RB(0.1, 0.08, 0.05, 0.02), W, 1, 0, 0.58, 0.225); b.add(b.s, new THREE.CylinderGeometry(0.03, 0.075, 0.3, 4), W, 1, 0, 0.38, 0.238, 0, Math.PI / 4, 0); }), M.cloth, sh);
  pool.def('pack', bake(b => { b.add(b.s, RB(0.62, 0.62, 0.36, 0.07), W, 1, 0, 0.42, -0.42); b.add(b.s, RB(0.63, 0.07, 0.37, 0.03), 0xe8f2f8, 1, 0, 0.55, -0.42); }), M.cloth, sh);
  pool.def('parcel', bake(b => { b.add(b.s, RB(0.62, 0.46, 0.5, 0.025, 2), 0xcfa06a, 1, 0, 0, 0); b.add(b.s, new THREE.BoxGeometry(0.1, 0.47, 0.51), 0xf2e3c4, 1, 0, 0, 0); b.add(b.s, new THREE.BoxGeometry(0.22, 0.14, 0.01), 0xffffff, 1, 0.17, 0.05, 0.255); }), M.cloth, sh);
  pool.def('stripe', bake(b => b.add(b.s, new THREE.BoxGeometry(0.63, 0.07, 0.515), W, 1, 0, -0.1, 0)), M.cloth);
  pool.def('bag', bake(b => { b.add(b.s, RB(0.36, 0.38, 0.16, 0.02, 2), W, 1, 0, -0.55, 0.02); b.add(b.s, new THREE.TorusGeometry(0.08, 0.012, 5, 12, Math.PI), 0xffffff, 1, 0, -0.36, 0.02); }), M.cloth, sh);
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), r = k.createRadialGradient(32, 32, 3, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = r; k.fillRect(0, 0, 64, 64);
  pool.def('blob', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), M.blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x0a0e18, transparent: true, depthWrite: false }), { order: 1 });
}

const SHELL = [0xc4cedb, 0xf4f6fa, 0x59636f], PASTEL = [0xf4f6fa, 0xd5e3ee, 0xf3e2cf, 0xcfe5d6, 0xe9d3dc, 0x5d6875, 0xf0dfa9, 0xbfd3ea];
// role: courier | guard | mech | helm | office | boss | walker
export function robot(mats, color, kind = 0, role) {
  const P = mats.pool, g = new THREE.Group(), body = new THREE.Group(), sc = role === 'walker' ? pick(PASTEL) : SHELL[kind % 3]; g.add(body); g.scale.setScalar(1.15);
  const o = (par, x, y, z) => { const q = new THREE.Object3D(); q.position.set(x, y, z); par.add(q); return q; };
  const tr = o(body, 0, 0.82, 0), hd = o(tr, 0, 0.72, 0), la = o(tr, -0.42, 0.48, 0), ra = o(tr, 0.42, 0.48, 0), le = o(la, 0, -0.32, 0), re = o(ra, 0, -0.32, 0), ll = o(body, -0.16, 0.78, 0), rl = o(body, 0.16, 0.78, 0), lk = o(ll, 0, -0.35, 0), rk = o(rl, 0, -0.35, 0), ey = o(hd, 0, 0.33, 0.305);
  P.add('torso', tr, sc); P.add('head', hd, sc); P.add('uarm', la, sc); P.add('uarm', ra, sc); P.add('larm', le, sc); P.add('larm', re, sc); P.add('uleg', ll, sc); P.add('uleg', rl, sc); P.add('lleg', lk, sc); P.add('lleg', rk, sc);
  P.add('ears', hd, color, 1.2); P.add('eyes', ey, color, 1.6); const sm = P.node('smile', hd, 0, 0.21, 0.303, color, 1.3); P.add('ant', hd, color, 1.2);
  const wear = (n, par, c) => P.add(n, par, c), win = mats.winter;
  if (role === 'courier') { wear('vest', tr, color); wear('cap', hd, color); wear('pack', tr, color); }
  else if (role === 'guard') { wear('coat', tr, 0x26314a); wear('cap', hd, 0x26314a); } else if (role === 'mech') { wear('vest', tr, 0xf07a28); wear('helm', hd, 0xf6b52e); } else if (role === 'helm') { wear('vest', tr, 0x2f8f5a); wear('helm', hd, 0xf6f8fa); }
  else if (role === 'office') wear('tie', tr, pick([0xc8452f, 0x2f6cae, 0x3a7f5b, 0x7a4fa8])); else if (role === 'boss') { wear('coat', tr, 0x2b2f3a); wear('tie', tr, 0xd9a520); }
  else if (role === 'walker') { const c = pick([0xc8452f, 0x2f6cae, 0x3a7f5b, 0xe07b35, 0x7a4fa8, 0xd9a520, 0x35404d, 0xc45a86]); if (rnd() < 0.7) wear('coat', tr, c); if (win) { if (rnd() < 0.6) wear('scarf', tr, pick([0xc8452f, 0xf0c33c, 0x2f8f8a, 0xf4f1ea])); if (rnd() < 0.55) wear('beanie', hd, c); } else if (rnd() < 0.35) wear('cap', hd, c); }
  if (!role || role === 'walker' || role === 'office') P.add('chest', tr, color, 1.2);
  const u = { body, tr, hd, la, ra, le, re, ll, rl, lk, rk, ey, ph: rnd(6.28), box: null, bag: null, look: 0, col: color }; g.userData = u; let step = rnd(6.28);
  const arms = (a, b, c, d) => { la.rotation.x = a; le.rotation.x = b; ra.rotation.x = c; re.rotation.x = d; }, hold = () => u.box && u.box.visible, legs0 = () => { ll.rotation.x = rl.rotation.x = lk.rotation.x = rk.rotation.x = 0; };
  // шаг привязан к пройденному пути — ноги не скользят
  u.go = dist => { step += dist * 4.3 / g.scale.x; const s = Math.sin(step), c = Math.cos(step); ll.rotation.x = -s * 0.55; rl.rotation.x = s * 0.55; lk.rotation.x = Math.max(0, c) * 0.95 + 0.06; rk.rotation.x = Math.max(0, -c) * 0.95 + 0.06; body.position.y = Math.abs(c) * 0.035 - 0.03; tr.rotation.set(0.06, s * 0.07, 0); hd.rotation.y = -s * 0.06 + u.look; ra.rotation.z = la.rotation.z = 0; if (hold()) arms(-0.75, -0.85, -0.75, -0.85); else arms(s * 0.5, -0.35 - Math.max(0, -s) * 0.3, -s * 0.5, -0.35 - Math.max(0, s) * 0.3); };
  let lt = null; u.walk = t => { u.go(lt == null ? 0 : Math.max(0, Math.min(0.2, (t - lt) * 2.2))); lt = t; };
  u.type = t => { const a = Math.sin(t * 13 + u.ph), b = Math.cos(t * 11 + u.ph); arms(-0.62 + a * 0.05, -0.95 + a * 0.08, -0.62 + b * 0.05, -0.95 + b * 0.08); la.rotation.z = 0.12; ra.rotation.z = -0.12; tr.rotation.set(0.05 + Math.sin(t * 0.9 + u.ph) * 0.02, 0, 0); hd.rotation.y = Math.sin(t * 0.5 + u.ph) * 0.28 * (Math.sin(t * 0.23 + u.ph) > 0.4 ? 1 : 0.1); hd.rotation.x = 0.1; };
  u.sit = () => { ll.rotation.x = rl.rotation.x = -1.5; lk.rotation.x = rk.rotation.x = 1.45; body.position.y = -0.16; };
  u.wave = t => { legs0(); arms(0.05, -0.2, 0, -0.35); ra.rotation.z = 2.55; re.rotation.z = Math.sin(t * 9 + u.ph) * 0.45; hd.rotation.z = Math.sin(t * 2) * 0.06; body.position.y = Math.abs(Math.sin(t * 4.5)) * 0.03; };
  u.idle = t => { legs0(); ra.rotation.z = la.rotation.z = re.rotation.z = 0; const s = Math.sin(t * 1.7 + u.ph); if (hold()) arms(-0.75, -0.85, -0.75, -0.85); else arms(s * 0.05, -0.18, -s * 0.05, -0.18); body.position.y = 0; tr.rotation.set(s * 0.015, 0, Math.sin(t * 0.8 + u.ph) * 0.02); const q = Math.sin(t * 0.37 + u.ph * 3); hd.rotation.set(0, (Math.abs(q) > 0.55 ? Math.sign(q) * 0.5 : 0) * 0.8 + u.look, 0); };
  u.talk = (t, on) => { legs0(); body.position.y = 0; const s = Math.sin(t * 5 + u.ph); if (on) arms(-0.5 + s * 0.2, -0.9 + s * 0.25, -0.35 - s * 0.2, -0.9 - s * 0.2); else arms(0, -0.2, 0, -0.2); hd.rotation.set(on ? s * 0.05 : Math.max(0, Math.sin(t * 3)) * 0.13, 0, on ? s * 0.05 : 0); tr.rotation.set(0, 0, s * 0.015); };
  u.reach = t => { legs0(); const s = Math.sin(t * 3.2 + u.ph); arms(-1.0 + s * 0.35, -0.4, -1.0 - s * 0.35, -0.4); tr.rotation.set(0.12 + s * 0.05, s * 0.15, 0); };
  u.carry = c => { const h = o(tr, 0, 0.2, 0.55); P.add('parcel', h); P.add('stripe', h, c); u.box = h; return h; };
  u.giveBag = c => { if (!u.bag) { u.bag = o(re, 0, 0, 0); P.add('bag', u.bag, c); u.bag.visible = false; } return u.bag; };
  u.shade = s => { const b = P.node('blob', g, 0, 0.05, 0); b.scale.set(s, 1, s); u.blob = b; };
  let bl = rnd(1, 5); u.face = dt => { bl -= dt; ey.scale.y = bl < 0.13 && bl > 0 ? 0.12 : 1; if (bl < 0) bl = rnd(1.6, 5.5); }; u.smile = sm; P.robots.push(u); return g;
}
