// Здания города. Каждое стоит лицом к кольцевой дороге; w.places — список мест для кнопок и карточек
import * as THREE from 'three';
import { C, Batch, sign, glow, rnd, pick, robot, rr } from './core.js';

const NUM = n => Math.round(n || 0).toLocaleString('ru-RU');
const place = (w, id, p) => {   // невидимая коробка для нажатия + точка облёта
  w.places[id] = Object.assign({ id }, p);
  const m = new THREE.Mesh(new THREE.BoxGeometry(...p.size), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(p.at[0], p.size[1] / 2, p.at[1]); m.userData.place = id; w.scene.add(m); w.hits.push(m);
};
const holder = (w, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; w.scene.add(g); return g; };
const put = (g, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };

// живой экран с картинкой-канвасом
function screen(g, wd, h, x, y, z, draw, ry = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / wd); const k = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, 1.15, 1.15) })); put(g, m, x, y, z, ry);
  return d => { k.fillStyle = '#060a1c'; k.fillRect(0, 0, c.width, c.height); draw(k, c.width, c.height, d); t.needsUpdate = true; };
}

export function buildings(w) {
  const { scene, mats } = w; w.upd = [];
  server(w); office(w); vault(w); laptops(w); service(w); tower(w); shops(w); if (festive()) xmas(w);
  w.refresh = () => w.upd.forEach(f => f(w.data));
}
export const festive = () => { const d = new Date(), m = d.getMonth(), q = d.getDate(); return (m === 11 && q >= 20) || (m === 0 && q <= 14); };

// ---------- серверная в центре площади ----------
function server(w) {
  const { scene, mats } = w, g = holder(w, 0, 0, 0), b = new Batch(mats);
  b.box(15, 0.5, 15, 0x1b2140, 0, 0.35, 0); b.edge(15, 15, 0.6, C.cyan, 1.8);
  b.box(14, 0.5, 14, 0x202747, 0, 7.2, 0); b.edge(14, 14, 7.45, C.cyan, 1.8, 0.16);
  [[-6.8, -6.8], [6.8, -6.8], [-6.8, 6.8], [6.8, 6.8]].forEach(([x, z]) => { b.box(0.5, 6.8, 0.5, 0x2b3358, x, 3.8, z); b.nbox(0.1, 6.4, 0.1, C.cyan, x * 1.04, 3.8, z * 1.04, 1.6); });
  b.glass(13.4, 6.4, 0.08, 0, 3.8, -6.8); b.glass(0.08, 6.4, 13.4, 6.8, 3.8, 0); b.glass(0.08, 6.4, 13.4, -6.8, 3.8, 0); b.glass(5, 6.4, 0.08, 4.3, 3.8, 6.8); b.glass(5, 6.4, 0.08, -4.3, 3.8, 6.8);
  // стойки
  const leds = [];
  [-5, -2.9, 2.9, 5].forEach(x => [-4.6, -2.5, -0.4, 1.7, 3.8].forEach(z => {
    b.box(1.2, 4.6, 1.6, 0x0c1022, x, 2.9, z); b.box(1.26, 0.12, 1.66, 0x39426d, x, 5.25, z); b.nbox(1.28, 0.05, 0.05, C.blue, x, 5.15, z + 0.82, 1.4);
    for (let r = 0; r < 9; r++) { [1, -1].forEach(q => { b.box(0.04, 0.36, 1.36, 0x1a2140, x + q * 0.61, 0.95 + r * 0.46, z); for (let k = 0; k < 3; k++) leds.push([x + q * 0.645, 0.95 + r * 0.46, z - 0.45 + k * 0.42]); }); }
  }));
  b.box(2.6, 1.2, 1, 0x1e2647, 0, 1.2, 4.4); b.nbox(2.6, 0.06, 0.06, C.cyan, 0, 1.8, 4.92, 1.8);   // приёмный стол
  b.nbox(3.2, 0.03, 2, C.grn, 0, 0.63, 6, 0.55);
  // крыша: вентиляторы и пьедестал ядра
  [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(([x, z]) => { b.cyl(1, 1, 0.6, 0x151a33, x, 7.7, z, 18); b.ntor(1, 0.05, C.blue, x, 8.02, z, 1.6, Math.PI / 2); });
  b.cyl(2.6, 3.3, 1, 0x1a2040, 0, 7.9, 0, 8); b.ntor(2.7, 0.08, C.mag, 0, 8.42, 0, 2, Math.PI / 2);
  b.build(g);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.09, 0.16), new THREE.MeshBasicMaterial(), leds.length), M = new THREE.Matrix4(), col = new THREE.Color(), pal = [C.grn, C.cyan, C.blue, C.grn, C.yel, C.mag];
  leds.forEach((p, i) => { im.setMatrixAt(i, M.makeTranslation(...p)); im.setColorAt(i, col.set(pick(pal)).multiplyScalar(1.6)); }); g.add(im);
  const fans = [[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([x, z]) => { const q = new Batch(mats), h = new THREE.Group(); for (let i = 0; i < 4; i++) q.box(1.7, 0.05, 0.28, 0x4b567f, 0, 0, 0, 0.3, i * Math.PI / 4); q.build(h); put(g, h, x, 8.05, z); return h; });
  // ядро: шар, каркас, кольца, луч
  const core = new THREE.Group(); core.position.y = 12.4; g.add(core);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(0.95) })); core.add(ball);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.7, 1)), new THREE.LineBasicMaterial({ color: new THREE.Color(C.mag).multiplyScalar(1.7) })); core.add(wire);
  const rings = [[3.5, C.cyan], [4.1, C.vio], [4.7, C.mag]].map(([r, c], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 6, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.9) })); m.rotation.x = 1.1 + i * 0.5; core.add(m); return m; });
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, p: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float t,p; void main(){ float a=pow(1.-u.y,1.6)*(.16+.1*sin(u.y*60.-t*9.)+p*.6*smoothstep(.12,.0,abs(u.y-(1.-p)))); gl_FragColor=vec4(.25,.85,1.,a);}' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 70, 20, 1, true), beamM); beam.position.y = 47; g.add(beam);
  scene.add(glow(C.cyan, 30, 0, 0, 0.4, 0.2));
  const s1 = sign('СЕРВЕР', C.cyan, 8, 1.7, { sub: ' ' }); put(g, s1, 0, 6.6, 7.15); s1.userData.set('СЕРВЕР');
  const s2 = sign('СЕРВЕР', C.cyan, 8, 1.7); put(g, s2, 0, 6.6, -7.15, Math.PI);
  const count = sign('0', C.grn, 6, 2.2, { sub: 'продаж за смену' }); put(g, count, 0, 9.7, 3.4);
  w.upd.push(d => count.userData.set(NUM(d.sales), 'продаж за смену'));
  w.pulse = 0; w.coreAt = new THREE.Vector3(0, 12.4, 0); let k = 0;
  w.tick.push((t, dt) => {
    fans.forEach((f, i) => { f.rotation.y += dt * 7 * (i % 2 ? 1 : -1); }); w.pulse = Math.max(0, w.pulse - dt * 0.9);
    const s = 1 + Math.sin(t * 2.2) * 0.05 + w.pulse * 0.35; ball.scale.setScalar(s); wire.rotation.set(t * 0.3, t * 0.45, 0); rings.forEach((r, i) => { r.rotation.z = t * (0.5 + i * 0.2); r.rotation.y = Math.sin(t * 0.4 + i) * 0.6; });
    core.position.y = 12.4 + Math.sin(t * 1.1) * 0.25; beamM.uniforms.t.value = t; beamM.uniforms.p.value = w.pulse;
    for (let i = 0; i < 26; i++) { k = (k + 37) % leds.length; im.setColorAt(k, Math.random() < 0.3 ? col.set(0x0a1330) : col.set(pick(pal)).multiplyScalar(1.8)); } im.instanceColor.needsUpdate = true;
  });
  place(w, 'server', { name: 'Сервер', icon: '🖥️', color: C.cyan, size: [15, 15, 15], at: [0, 0], cam: [13, 9, 25], look: [0, 5.2, 0] });
}

// ---------- офис: три открытых этажа ----------
function office(w) {
  const { mats, scene } = w, X = 0, Z = -38, g = holder(w, X, Z, 0), b = new Batch(mats), W = 24, D = 11, H = 4.4;
  b.box(W, 0.3, D, 0x2a3054, 0, 0.15, 0);
  for (let f = 0; f <= 3; f++) { if (f) b.box(W, 0.3, D, 0x262c4e, 0, f * H + 0.15, 0); b.nbox(W + 0.1, 0.09, 0.09, f % 2 ? C.mag : C.cyan, 0, f * H + 0.33, D / 2 + 0.03, 1.8); }
  b.box(W, H * 3, 0.3, 0x1a1f3c, 0, H * 1.5, -D / 2); b.box(0.3, H * 3, D, 0x1d2342, -W / 2, H * 1.5, 0); b.box(0.3, H * 3, D, 0x1d2342, W / 2, H * 1.5, 0);
  for (let f = 0; f < 3; f++) { b.glass(W - 0.6, H - 0.5, 0.06, 0, f * H + H / 2 + 0.2, D / 2 - 0.1); for (let i = -2; i <= 2; i++) b.nbox(3, 0.06, 0.24, 0xcfe0ff, i * 4.6, f * H + H - 0.05, 0.5, 1.15); for (let i = -10; i <= 10; i += 4) b.nbox(2.4, 1.5, 0.05, i % 8 ? 0x27407c : 0x4c2f7c, i, f * H + 2.5, -D / 2 + 0.2, 0.5); }
  b.edge(W, D, H * 3 + 0.32, C.mag, 1.9, 0.16);
  // лифт
  b.box(2.2, H * 3 + 1.4, 2.2, 0x232a4c, W / 2 + 1.3, (H * 3 + 1.4) / 2, -1); b.nbox(0.1, H * 3, 0.1, C.cyan, W / 2 + 2.4, H * 1.5, 0.1, 1.7); b.nbox(0.1, H * 3, 0.1, C.cyan, W / 2 + 0.25, H * 1.5, 0.1, 1.7);
  // рабочие места
  const seats = [];
  const desk = (x, y, z, c) => {
    b.box(2.1, 0.1, 1, 0x3c456e, x, y + 0.95, z); b.box(0.08, 0.9, 0.9, 0x222a48, x - 0.95, y + 0.48, z); b.box(0.08, 0.9, 0.9, 0x222a48, x + 0.95, y + 0.48, z);
    b.box(1.15, 0.7, 0.06, 0x0b0f20, x, y + 1.55, z + 0.28); b.nbox(1.05, 0.6, 0.02, c, x, y + 1.55, z + 0.245, 1.1); b.box(0.8, 0.03, 0.26, 0x10142a, x, y + 1.02, z - 0.2);
    b.box(0.6, 0.1, 0.6, 0x4a2f6e, x, y + 0.6, z - 1); b.box(0.6, 0.8, 0.1, 0x4a2f6e, x, y + 1.05, z - 1.32); b.cyl(0.05, 0.05, 0.5, 0x20253f, x, y + 0.35, z - 1, 6); seats.push([x, y, z - 0.95, c]);
  };
  [-9.5, -6.4, -3.3, 3.6, 6.7, 9.7].forEach((x, i) => desk(x, 0.3, 1.9, [C.cyan, C.blue, C.mag][i % 3])); [-9.5, -6.2, 6.4, 9.6].forEach((x, i) => desk(x, H + 0.3, 2, [C.grn, C.cyan][i % 2]));
  // приёмная и кофе внизу
  b.box(3.2, 1.15, 0.8, 0x343d68, 0, 0.9, -1.4); b.nbox(3.2, 0.06, 0.05, C.mag, 0, 1.45, -0.98, 1.8); b.box(1, 1.9, 0.7, 0x30385f, -11, 1.25, -4.7); b.nbox(0.6, 0.3, 0.04, C.org, -11, 1.6, -4.33, 1.7);
  // переговорная на 2 этаже
  b.box(5, 0.14, 1.9, 0x414b78, 0, H + 1.15, 0.6); b.box(0.5, 0.9, 0.5, 0x222a48, 0, H + 0.7, 0.6); [-1.7, 0, 1.7].forEach(x => { seats.push([x, H + 0.3, -0.9, C.vio]); b.box(0.6, 0.1, 0.6, 0x4a2f6e, x, H + 0.9, -0.95); });
  // кабинет директора на 3 этаже
  b.box(3.4, 0.16, 1.3, 0x5a3d86, 5.6, 2 * H + 1.2, 1.4); b.box(3, 0.9, 0.16, 0x3a2a5e, 5.6, 2 * H + 0.75, 1.9); b.box(0.9, 1.3, 0.2, 0x26163f, 5.6, 2 * H + 1.5, -0.35); b.nbox(0.9, 0.5, 0.04, C.yel, 4.9, 2 * H + 1.6, 1.3, 1.1); seats.push([5.6, 2 * H + 0.3, 0.2, C.yel]);
  b.box(3.6, 0.5, 1.2, 0x35406f, -8.2, 2 * H + 0.6, -3.6); b.box(3.6, 0.7, 0.3, 0x35406f, -8.2, 2 * H + 1.1, -4.2); b.cyl(0.8, 0.8, 0.1, 0x5b679c, -8.2, 2 * H + 0.75, -1.6, 20);
  b.cyl(0.35, 0.28, 0.6, 0x4a567f, 10.6, 2 * H + 0.6, 2.6, 10); b.nsph(0.65, C.grn, 10.6, 2 * H + 1.4, 2.6, 0.5); b.cyl(0.35, 0.28, 0.6, 0x4a567f, -10.8, 0.6, 3.8, 10); b.nsph(0.65, C.grn, -10.8, 1.4, 3.8, 0.5);
  // крыша: антенны, площадка для дронов
  b.cyl(2.6, 2.6, 0.2, 0x1b2142, -7, H * 3 + 0.4, 0, 24); b.ntor(2.4, 0.07, C.grn, -7, H * 3 + 0.52, 0, 1.8, Math.PI / 2); b.nbox(1.6, 0.03, 0.3, C.grn, -7, H * 3 + 0.52, 0, 1.3);
  b.build(g);
  const s = sign('MAKON', C.mag, 13, 3, { sub: 'ОФИС' }); put(g, s, 3.6, H * 3 + 2.4, 3.6); w.upd.push(d => s.userData.set((d.brand || 'MAKON').toUpperCase(), 'ОФИС'));
  const sellers = screen(g, 9.6, 3.3, -2.6, 2 * H + 2.35, -D / 2 + 0.24, (k, cw, ch, d) => {   // график продавцов
    k.font = '700 22px Inter, Arial'; k.fillStyle = '#9fc4ff'; k.textAlign = 'left'; k.fillText('Продажи по продавцам', 16, 28); const L = (d.sellers || []).slice(0, 6), mx = Math.max(1, ...L.map(x => x.n));
    if (!L.length) { k.fillStyle = '#5b6a99'; k.fillText('Пока нет продаж', 16, 90); }
    L.forEach((x, i) => { const bw = (cw - 30) / Math.max(4, L.length), h = (ch - 84) * x.n / mx, X0 = 15 + i * bw; k.fillStyle = x.color || '#19dfff'; k.fillRect(X0 + 6, ch - 30 - h, bw - 12, h); k.fillStyle = '#fff'; k.textAlign = 'center'; k.font = '700 18px Inter, Arial'; k.fillText(x.n, X0 + bw / 2, ch - 36 - h); k.fillStyle = '#9fb2df'; k.font = '600 14px Inter, Arial'; k.fillText(String(x.name).split(' ')[0].slice(0, 9), X0 + bw / 2, ch - 10); });
  });
  const pay = screen(g, 5, 2.3, 0, H + 2.7, -D / 2 + 0.24, (k, cw, ch, d) => { k.textAlign = 'left'; k.font = '700 34px Inter, Arial'; k.fillStyle = '#8b9cff'; k.fillText('Итог смены', 22, 50); k.font = '800 78px Inter, Arial'; k.fillStyle = '#2dff9a'; k.fillText(NUM(d.total) + '$', 22, 136); k.font = '600 26px Inter, Arial'; k.fillStyle = '#c8d4f5'; k.fillText('продажи ' + NUM(d.sum) + '$', 22, 190); });
  w.upd.push(sellers, pay);
  [[-6, 0], [6, 0], [-6, H], [6, H], [0, 2 * H]].forEach(([x, y]) => { const l = new THREE.PointLight(0xbfd0ff, 26, 13, 1.5); put(g, l, x, y + 3.6, 2); });
  // сотрудники-роботы
  const cols = [C.cyan, C.grn, C.mag, C.yel, C.blue, C.org];
  seats.forEach(([x, y, z, c], i) => { const r = robot(mats, i === seats.length - 1 ? C.yel : cols[i % 6], i === seats.length - 1 ? 1 : i % 3); put(g, r, x, y - 0.02, z, 0); r.userData.sit(); w.tick.push(t => r.userData.type(t)); });
  // лифт-кабина
  const q = new Batch(mats), cab = new THREE.Group(); q.box(1.8, 2.6, 0.2, 0x0d1226, 0, 1.3, 1.05); q.nbox(1.5, 2.2, 0.06, C.cyan, 0, 1.3, 1.17, 0.9); q.build(cab); put(g, cab, W / 2 + 1.3, 0.3, -1); w.tick.push(t => { const k = (t * 0.12) % 2, v = k < 1 ? k : 2 - k; cab.position.y = 0.3 + (Math.floor(v * 3) + Math.min(1, ((v * 3) % 1) * 2.5) - 0) * H * 0.7; });
  scene.add(glow(C.mag, [30, 12], X, Z + 9, 0.42, 0.1));
  place(w, 'office', { name: 'Офис', icon: '🏢', color: C.mag, size: [26, 15, 12], at: [X, Z], cam: [5, 11, -6], look: [0, 7.6, -38] });
}

// ---------- хранилище: круглая дверь, золото ----------
function vault(w) {
  const { mats, scene } = w, X = -39, Z = 0, g = holder(w, X, Z, Math.PI / 2), b = new Batch(mats), W = 19, D = 12, H = 9.5;
  b.box(W, H, 0.6, 0x2c3150, 0, H / 2, -D / 2); b.box(0.6, H, D, 0x2c3150, -W / 2, H / 2, 0); b.box(0.6, H, D, 0x2c3150, W / 2, H / 2, 0); b.box(W, 0.6, D, 0x343a5e, 0, H, 0); b.box(W, 0.3, D, 0x3b3550, 0, 0.12, 0);
  // фасад с круглым проёмом
  const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath(); const ho = new THREE.Path(); ho.absarc(-2.4, 4.1, 3.5, 0, Math.PI * 2, true); sh.holes.push(ho);
  b.add(b.s, new THREE.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false, curveSegments: 40 }), 0x353c62, 1, 0, 0, D / 2 - 0.9);
  b.ntor(3.6, 0.12, C.yel, -2.4, 4.1, D / 2 + 0.05, 1.9); b.edge(W, D, H + 0.35, C.yel, 1.7, 0.16);
  for (let i = -8; i <= 8; i += 4) b.box(0.5, H, 0.35, 0x464e78, i > -6 && i < 2 ? (i < -2 ? -7.3 : 2.2) : i, H / 2, D / 2 + 0.1);
  // золото, пачки, ячейки
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { b.box(1.7, 1.3, 0.2, 0x515a88, -7.6 + c * 1.9, 1.3 + r * 1.6, -D / 2 + 0.5); b.nbox(0.12, 0.12, 0.05, (r * 7 + c) % 5 ? C.grn : C.red, -7.1 + c * 1.9, 1.3 + r * 1.6, -D / 2 + 0.63, 2); }
  const bar = (x, y, z) => b.add(b.n, new THREE.BoxGeometry(0.9, 0.26, 0.42), 0xffb52e, 0.85 + rnd(0.3), x, y, z, 0, rnd(-0.06, 0.06));
  [[-4.6, 0], [-2.4, -1], [-0.2, 0]].forEach(([x, z]) => { for (let l = 0; l < 5; l++) for (let i = 0; i < 5 - l; i++) for (let k = 0; k < 2; k++) bar(x - (4 - l) * 0.25 + i * 0.5 * 1.0, 0.45 + l * 0.27, z + k * 0.5); });
  for (let i = 0; i < 14; i++) b.box(0.8, 0.2, 0.4, 0x3da56b, 4.5 + (i % 3) * 0.95, 0.4 + Math.floor(i / 3) * 0.21, 1.4);
  b.nbox(6, 0.12, 0.4, 0xffe2a0, -2.4, 9.1, 0, 1.7); b.nbox(6, 0.12, 0.4, 0xffe2a0, 5, 9.1, 0, 1.4);
  b.box(3.2, 4.2, 0.2, 0x151a32, 6.2, 3.2, D / 2 + 0.25); b.build(g);
  // дверь на петле
  const hinge = new THREE.Group(); put(g, hinge, 1.4, 4.1, D / 2 + 0.15); const q = new Batch(mats);
  q.cyl(3.4, 3.4, 0.9, 0x6b76a8, -3.7, 0, 0.45, 40, Math.PI / 2); q.cyl(2.7, 2.7, 0.3, 0x525c8c, -3.7, 0, 1, 40, Math.PI / 2); q.ntor(2.75, 0.07, C.yel, -3.7, 0, 1.08, 1.8); q.ntor(3.3, 0.05, C.org, -3.7, 0, 0.94, 1.5);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; q.cyl(0.18, 0.18, 0.3, 0xaab4da, -3.7 + Math.cos(a) * 3.02, Math.sin(a) * 3.02, 0.98, 8, Math.PI / 2); } q.build(hinge);
  const wheel = new THREE.Group(), q2 = new Batch(mats); q2.add(q2.s, new THREE.TorusGeometry(1.2, 0.12, 8, 30), 0xd0d8f5, 1, 0, 0, 0); for (let i = 0; i < 3; i++) q2.box(2.4, 0.16, 0.16, 0xd0d8f5, 0, 0, 0, 0, 0, i * Math.PI / 3); q2.nsph(0.3, C.yel, 0, 0, 0.1, 1.8); q2.build(wheel); put(hinge, wheel, -3.7, 0, 1.4);
  w.tick.push(t => { const c = (t % 26) / 26, o = c < 0.12 ? 0 : c < 0.3 ? (c - 0.12) / 0.18 : c < 0.82 ? 1 : 1 - (c - 0.82) / 0.18, e = o * o * (3 - 2 * o); hinge.rotation.y = e * 1.75; wheel.rotation.z = c < 0.12 ? c * 60 : c > 0.96 ? -c * 60 : wheel.rotation.z; });
  // лазеры внутри
  const L = [1.4, 3, 4.6].map((y, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.red).multiplyScalar(2.2) })); put(g, m, -2.4, y, 3 - i * 0.7); return m; }); w.tick.push(t => L.forEach((m, i) => { m.position.z = 2.8 + Math.sin(t * 0.9 + i * 2) * 1.6; m.position.y = 1.6 + i * 1.7 + Math.sin(t * 1.3 + i) * 0.4; }));
  put(g, sign('ХРАНИЛИЩЕ', C.yel, 12, 2.2), 0, H + 1.7, 4.4); const st = sign('КАССА', C.grn, 3.1, 1.7, { sub: ' ', both: false }); put(g, st, 6.2, 4.2, D / 2 + 0.38); w.upd.push(d => st.userData.set(NUM(d.total) + '$', 'в кассе'));
  [[-7.6, 8], [3.4, 8.2]].forEach(([x, z], i) => { const r = robot(mats, C.red, 2); r.scale.setScalar(1.45); put(g, r, x, 0.1, z, 0); w.tick.push(t => { r.userData.idle(t + i); r.rotation.y = Math.sin(t * 0.5 + i * 2) * 0.7; }); });
  scene.add(glow(C.yel, [14, 24], X + 10, Z, 0.45, 0.1));
  place(w, 'vault', { name: 'Хранилище', icon: '🔐', color: C.yel, size: [12, 11, 19], at: [X, Z], cam: [-14, 8, 10], look: [-37, 4.8, 1] });
}

// ---------- склад ноутбуков ----------
function laptops(w) {
  const { mats, scene } = w, X = 39, Z = 0, g = holder(w, X, Z, -Math.PI / 2), b = new Batch(mats), W = 21, D = 12, H = 8;
  b.box(W, 0.3, D, 0x283055, 0, 0.12, 0); b.box(W, H, 0.4, 0x1d2443, 0, H / 2, -D / 2); b.box(0.4, H, D, 0x222a4c, -W / 2, H / 2, 0); b.box(0.4, H, D, 0x222a4c, W / 2, H / 2, 0);
  for (let i = -3; i <= 3; i++) b.box(0.3, 0.35, D, 0x39446f, i * 3.3, H + 0.1, 0); b.box(W, 0.15, D * 0.55, 0x283058, 0, H + 0.35, -D * 0.2); b.edge(W, D, H + 0.4, C.grn, 1.7, 0.16);
  for (let i = -2; i <= 2; i++) b.nbox(2.6, 0.08, 0.3, 0xd9ffef, i * 4, H - 0.2, 1, 1.4);
  for (let i = -2; i <= 2; i++) { b.box(3.2, 0.1, 2.6, 0x16255c, i * 4, H + 0.75, -2.6, -0.2); b.nbox(3.2, 0.03, 0.05, C.cyan, i * 4, H + 0.82, -2.6, 0.8, -0.2); }
  [-1, 1].forEach(q => { for (let k = 0; k < 3; k++) b.nbox(0.05, 0.1, D - 2, C.grn, q * (W / 2 + 0.23), 2 + k * 1.9, 0, 1.2); }); for (let k = -3; k <= 3; k++) b.nbox(1.6, 0.9, 0.05, k % 2 ? C.grn : C.cyan, k * 2.8, 5.6, -D / 2 - 0.23, 0.5);
  const lap = (x, y, z, c, s = 1, open = true) => { b.box(1.1 * s, 0.05, 0.75 * s, 0x9aa6cc, x, y, z); b.box(0.9 * s, 0.02, 0.36 * s, 0x1a2040, x, y + 0.035, z - 0.08 * s); if (open) { b.box(1.1 * s, 0.72 * s, 0.05, 0x8490b8, x, y + 0.37 * s, z - 0.42 * s, -0.22); b.nbox(1 * s, 0.6 * s, 0.02, c, x, y + 0.38 * s, z - 0.385 * s, 1.15, -0.22); } };
  const cols = [C.cyan, C.mag, C.blue, C.grn, C.vio, C.org];
  // стеллажи
  [-4.6, -2].forEach((z, k) => { [-6.9, 0, 6.9].forEach(x0 => { [-2.9, 2.9].forEach(dx => b.box(0.12, 5.6, 1, 0x46528a, x0 + dx, 3, z)); for (let l = 0; l < 4; l++) { b.box(5.9, 0.1, 1.1, 0x3a4678, x0, 0.8 + l * 1.45, z); b.nbox(5.9, 0.04, 0.04, C.grn, x0, 0.8 + l * 1.45, z + 0.56, 1); if (k && l > 1) continue; for (let i = -2; i <= 2; i++) { if (rnd() < 0.82) lap(x0 + i * 1.15, 0.9 + l * 1.45, z + 0.12, pick(cols), 0.9); else for (let q = 0; q < 3; q++) b.box(0.9, 0.2, 0.7, 0x9c7a55, x0 + i * 1.15, 0.97 + l * 1.45 + q * 0.21, z); } } }); });
  // витрина перед входом и коробки
  [-8.6, -7.2].forEach(x => { b.cyl(0.55, 0.65, 1, 0x323c68, x, 0.75, 4.4, 14); lap(x, 1.3, 4.5, pick(cols), 0.95); }); for (let i = 0; i < 11; i++) b.box(1.1, 0.9, 1.1, 0xa07d56, 7 + (i % 3) * 1.2, 0.75 + Math.floor(i / 6) * 0.92, 2.6 + (Math.floor(i / 3) % 2) * 1.2);
  // конвейер
  b.box(13, 0.5, 1.3, 0x2f3966, -0.6, 0.9, 2); b.nbox(13, 0.05, 0.05, C.cyan, -0.6, 1.12, 2.68, 1.7); b.nbox(13, 0.05, 0.05, C.cyan, -0.6, 1.12, 1.32, 1.7); b.box(1.4, 2.2, 1.9, 0x3a4578, -7.2, 1.3, 2); b.nbox(0.05, 1, 1, C.org, -6.48, 1.6, 2, 1.4);
  b.build(g);
  const mv = []; for (let i = 0; i < 7; i++) { const q = new Batch(mats), h = new THREE.Group(), c = cols[i % 6]; q.box(1, 0.05, 0.7, 0xaab5da, 0, 0, 0); q.box(1, 0.66, 0.05, 0x8d99c2, 0, 0.34, -0.38, -0.2); q.nbox(0.9, 0.54, 0.02, c, 0, 0.35, -0.345, 1.2, -0.2); q.build(h); g.add(h); mv.push(h); }
  w.tick.push(t => mv.forEach((h, i) => { h.position.set(-6.4 + ((t * 0.9 + i * 1.72) % 12), 1.2, 2.05); }));
  // рука-робот у конвейера
  const arm = new THREE.Group(), q = new Batch(mats); q.cyl(0.6, 0.75, 0.5, 0xff8a2b, 0, 0.5, 0, 14); q.build(arm); put(g, arm, 6.2, 0.2, 3.6); const sh = new THREE.Group(); sh.position.y = 0.8; arm.add(sh); const q1 = new Batch(mats); q1.box(0.34, 2.3, 0.34, 0xff8a2b, 0, 1.1, 0); q1.nsph(0.26, C.cyan, 0, 2.25, 0, 1.6); q1.build(sh); const el = new THREE.Group(); el.position.y = 2.25; sh.add(el); const q3 = new Batch(mats); q3.box(0.26, 1.9, 0.26, 0xffb067, 0, 0.9, 0); q3.box(0.6, 0.12, 0.3, 0x2a3050, 0, 1.9, 0); q3.nbox(0.1, 0.3, 0.1, C.cyan, 0.25, 2.05, 0, 1.6); q3.nbox(0.1, 0.3, 0.1, C.cyan, -0.25, 2.05, 0, 1.6); q3.build(el);
  w.tick.push(t => { const k = (Math.sin(t * 1.1) + 1) / 2; arm.rotation.y = -2.4 + k * 3; sh.rotation.x = 0.35 + Math.sin(t * 2.2) * 0.22; el.rotation.x = 1.7 + Math.cos(t * 2.2) * 0.25; });
  // погрузчик
  const fk = new THREE.Group(), f = new Batch(mats); f.box(1.3, 0.7, 1.9, 0xffb52e, 0, 0.7, 0); f.box(1.2, 0.1, 1.2, 0x333c60, 0, 2.3, -0.2); [[-0.5, 0.4], [0.5, 0.4], [-0.5, -0.8], [0.5, -0.8]].forEach(([x, z]) => f.box(0.08, 1.3, 0.08, 0x333c60, x, 1.7, z)); f.box(0.1, 2.4, 0.12, 0x4d5988, -0.4, 1.4, 1.05); f.box(0.1, 2.4, 0.12, 0x4d5988, 0.4, 1.4, 1.05); [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]].forEach(([x, z]) => f.cyl(0.34, 0.34, 0.24, 0x10131f, x, 0.34, z, 14, 0, 0, Math.PI / 2)); f.nbox(0.2, 0.12, 0.05, C.white, -0.4, 0.85, 0.96, 2.4); f.nbox(0.2, 0.12, 0.05, C.white, 0.4, 0.85, 0.96, 2.4); f.nsph(0.12, C.org, 0, 2.45, -0.2, 2.4); f.build(fk);
  const ld = new THREE.Group(), f2 = new Batch(mats); f2.box(1.2, 0.08, 1.1, 0x5a4a35, 0, 0, 0); f2.box(1, 0.8, 0.9, 0xb08a5e, 0, 0.45, 0); f2.nbox(1.02, 0.08, 0.92, C.grn, 0, 0.5, 0, 1.2); f2.build(ld); fk.add(ld); const dr = robot(mats, C.org, 0); dr.scale.setScalar(0.8); dr.position.set(0, 0.75, -0.2); dr.userData.sit(); fk.add(dr); g.add(fk);
  w.tick.push(t => { const k = (t * 0.07) % 1, a = k < 0.5 ? k * 2 : 2 - k * 2, e = a * a * (3 - 2 * a); fk.position.set(-8 + e * 17, 0.28, 7.4); fk.rotation.y = k < 0.5 ? Math.PI / 2 : -Math.PI / 2; ld.position.set(0, 0.35 + Math.sin(e * Math.PI) * 0.5, 1.7); dr.userData.type(t); });
  put(g, sign('СКЛАД НОУТБУКОВ', C.grn, 14, 2.2), 0, H + 1.8, 4.4);
  [[-3.6, 3.7], [1.2, 3.7]].forEach(([x, z], i) => { const r = robot(mats, i ? C.grn : C.cyan, i); put(g, r, x, 0.27, z, Math.PI); w.tick.push(t => r.userData.type(t * 0.6)); });
  scene.add(glow(C.grn, [14, 26], X - 10, Z, 0.4, 0.1));
  place(w, 'laptops', { name: 'Склад ноутбуков', icon: '💻', color: C.grn, size: [12, 10, 21], at: [X, Z], cam: [15, 8.5, 9], look: [38, 3.4, 0] });
}

// ---------- сервис: ремонт телефонов ----------
function service(w) {
  const { mats, scene } = w, X = -37, Z = -37, g = holder(w, X, Z, Math.PI / 4), b = new Batch(mats), W = 13, D = 8, H = 5.6;
  b.box(W, 0.3, D, 0x2b3054, 0, 0.12, 0); b.box(W, H, 0.4, 0x22274a, 0, H / 2, -D / 2); b.box(0.4, H, D, 0x262c50, -W / 2, H / 2, 0); b.box(0.4, H, D, 0x262c50, W / 2, H / 2, 0); b.box(W + 0.6, 0.4, D + 1, 0x2e3560, 0, H, 0.4); b.edge(W + 0.6, D + 1, H + 0.25, C.org, 1.8, 0.15, 0, 0.4);
  b.box(8, 0.16, 1.6, 0x46507e, 0, 1.15, 1.2); b.box(7.6, 0.9, 1.2, 0x2a3158, 0, 0.7, 1.2); b.nbox(8, 0.05, 0.05, C.org, 0, 1.2, 2.02, 1.8);
  for (let i = -3; i <= 3; i++) { b.box(0.5, 0.06, 0.95, 0x12172e, i * 1.05, 1.28, 1.3); b.nbox(0.42, 0.02, 0.8, [C.cyan, C.mag, C.grn][(i + 3) % 3], i * 1.05, 1.32, 1.3, 0.75); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) b.nbox(0.7, 0.5, 0.1, [0x274d8a, 0x7a3d8a, 0x2f7a66][(r + c) % 3], -4.8 + c * 1.2, 2.3 + r * 0.95, -D / 2 + 0.3, 0.65);
  b.nbox(4, 0.08, 0.3, 0xffe6c9, 0, H - 0.3, 1, 1.5); b.build(g); put(g, sign('СЕРВИС', C.org, 8, 1.9), 0, H + 1.5, 4);
  [-2.4, 0.4, 2.8].forEach((x, i) => { const r = robot(mats, [C.org, C.cyan, C.yel][i], i); put(g, r, x, 0.25, -0.1); w.tick.push(t => r.userData.type(t * 0.7 + i)); });
  const n = 26, pos = new Float32Array(n * 3), v = Array.from({ length: n }, () => [0, 0, 0, 0]), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const sp = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color(3, 2, 0.8), size: 0.13, transparent: true })); sp.frustumCulled = false; g.add(sp);
  w.tick.push((t, dt) => { for (let i = 0; i < n; i++) { const q = v[i]; q[3] -= dt; if (q[3] <= 0) { if ((t % 2.6) < 1.5) { pos[i * 3] = -2.4; pos[i * 3 + 1] = 1.35; pos[i * 3 + 2] = 1.1; q[0] = (Math.random() - 0.5) * 4; q[1] = 1.5 + Math.random() * 3; q[2] = (Math.random() - 0.2) * 3; q[3] = 0.25 + Math.random() * 0.5; } else pos[i * 3 + 1] = -5; } else { q[1] -= 9 * dt; pos[i * 3] += q[0] * dt; pos[i * 3 + 1] += q[1] * dt; pos[i * 3 + 2] += q[2] * dt; } } pg.attributes.position.needsUpdate = true; });
  scene.add(glow(C.org, 18, X + 6, Z + 6, 0.42, 0.1));
  place(w, 'service', { name: 'Сервис', icon: '🔧', color: C.org, size: [13, 7, 13], at: [X, Z], cam: [-19, 8, -26], look: [-37, 2.8, -37] });
}

// ---------- башня связи: облако и Telegram ----------
function tower(w) {
  const { mats, scene } = w, X = 37, Z = -37, g = holder(w, X, Z, -Math.PI / 4), b = new Batch(mats);
  b.cyl(4.2, 4.8, 0.8, 0x252c50, 0, 0.4, 0, 8); b.ntor(4.2, 0.09, C.blue, 0, 0.85, 0, 1.8, Math.PI / 2); b.box(5, 3, 3.4, 0x2a3260, 0, 2.2, 0); b.nbox(3.6, 1, 0.05, C.blue, 0, 2.4, 1.73, 0.9);
  for (let l = 0; l < 7; l++) { const r = 2.1 - l * 0.24, y = 3.8 + l * 2.6; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; b.cyl(0.09, 0.11, 2.7, 0x7683b8, Math.cos(a) * r, y + 1.3, Math.sin(a) * r, 6); } b.ntor(r * 0.98, 0.05, l % 2 ? C.blue : C.cyan, 0, y, 0, 1.6, Math.PI / 2); }
  b.cyl(0.07, 0.12, 5, 0x9aa6d6, 0, 24, 0, 6); b.nsph(0.4, C.red, 0, 26.6, 0, 2.6); [[1.6, 12, 0.4], [-1.5, 15, 2.6], [0.4, 9.4, 1.6]].forEach(([x, y, r]) => b.add(b.s, new THREE.SphereGeometry(1.25, 16, 8, 0, Math.PI * 2, 0, 1.1), 0xc3cdf0, 1, x, y, 0.9, 1.6, r, 0)); b.build(g);
  const s = sign('СВЯЗЬ', C.blue, 7, 2.2, { sub: 'облако' }); put(g, s, 0, 5.2, 3); w.upd.push(d => s.userData.set('СВЯЗЬ', d.cloud ? 'облако подключено' : 'облако: нет связи'));
  const waves = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 60), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cyan).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; put(g, m, 0, 22, 0); m.rotation.x = Math.PI / 2; return m; });
  w.tick.push(t => waves.forEach((m, i) => { const k = (t * 0.32 + i / 4) % 1; m.scale.setScalar(1 + k * 15); m.material.opacity = (1 - k) * 0.75; m.position.y = 22 + k * 3; })); w.towerTop = new THREE.Vector3(X, 22, Z);
  scene.add(glow(C.blue, 20, X - 4, Z + 4, 0.42, 0.1));
  place(w, 'tower', { name: 'Башня связи', icon: '📡', color: C.blue, size: [10, 25, 10], at: [X, Z], cam: [17, 13, -10], look: [37, 10, -37] });
}

// ---------- магазины из программы ----------
function shops(w) {
  const { mats, scene } = w, L = (w.data.stores || []).slice(0, 10), n = Math.max(1, Math.min(6, L.length)); w.shops = [];
  const cols = [C.cyan, C.vio, C.blue, C.yel, C.mag, C.grn, C.org, C.red, C.cyan, C.vio];
  L.forEach((s, i) => {
    let X, Z, ry; if (i < 6) { X = (i - (n - 1) / 2) * 11.2; Z = 35.5; ry = Math.PI; } else { X = (i % 2 ? 1 : -1) * 38; Z = 24 + Math.floor((i - 6) / 2) * 12; ry = i % 2 ? -Math.PI / 2 : Math.PI / 2; if (i > 7) { X = (i % 2 ? 1 : -1) * 21; Z = -38; ry = 0; } }
    const g = holder(w, X, Z, ry), b = new Batch(mats), c = cols[i], W = 9.4, D = 8, H = 4.6;
    b.box(W, 0.3, D, 0x2a3058, 0, 0.12, 0); b.box(W, H, 0.35, 0x20264a, 0, H / 2, -D / 2); b.box(0.35, H, D, 0x252b52, -W / 2, H / 2, 0); b.box(0.35, H, D, 0x252b52, W / 2, H / 2, 0); b.box(W + 0.5, 0.35, D + 0.4, 0x2d3562, 0, H, 0); b.edge(W + 0.5, D + 0.4, H + 0.22, c, 1.9, 0.15);
    b.box(W, 0.12, 1.8, 0x323a6b, 0, 3.7, D / 2 + 0.8, 0.22); for (let k = -4; k <= 4; k += 2) b.nbox(0.9, 0.05, 1.7, c, k, 3.77, D / 2 + 0.8, 0.8, 0.22);
    b.box(6.4, 1.1, 0.9, 0x39437a, -0.8, 0.8, 1.6); b.nbox(6.4, 0.05, 0.05, c, -0.8, 1.34, 2.06, 1.8);
    for (let k = 0; k < 7; k++) { b.box(0.34, 0.05, 0.62, 0x0c1022, -3.6 + k * 0.92, 1.4, 1.7, -0.25); b.nbox(0.29, 0.02, 0.54, [C.cyan, C.mag, C.yel, C.grn][(k + i) % 4], -3.6 + k * 0.92, 1.44, 1.7, 0.95, -0.25); }
    for (let r = 0; r < 3; r++) { b.box(8.4, 0.08, 0.7, 0x3a4578, 0, 1 + r * 1.05, -3.5); for (let k = 0; k < 9; k++) if (rnd() < 0.85) { b.box(0.44, 0.76, 0.07, 0x0a0e1e, -3.9 + k * 0.97, 1.44 + r * 1.05, -3.5, -0.12); b.nbox(0.38, 0.68, 0.02, pick([C.cyan, C.blue, C.mag, C.vio, C.org, C.grn]), -3.9 + k * 0.97, 1.44 + r * 1.05, -3.455, 0.8, -0.12); } }
    b.nbox(6, 0.08, 0.3, 0xe5ecff, 0, H - 0.35, 0.6, 1.5);
    b.box(W, 0.5, 0.1, 0x343d70, 0, 0.6, -D / 2 - 0.2); b.nbox(W, 0.07, 0.07, c, 0, 0.95, -D / 2 - 0.24, 1.6);
    [-3.2, 0, 3.2].forEach((x, k) => { b.box(2.5, 2.5, 0.1, 0x0b0f22, x, 2.6, -D / 2 - 0.2); if (k === 1) { b.box(1, 1.9, 0.08, 0x343d70, x, 2.6, -D / 2 - 0.27); b.nbox(0.86, 1.7, 0.03, c, x, 2.6, -D / 2 - 0.32, 0.9); } else for (let q = 0; q < 5; q++) b.nbox(1.9 - q * 0.28, 0.12, 0.03, pick([c, C.white, C.cyan]), x, 3.4 - q * 0.38, -D / 2 - 0.27, 0.8); });
    b.box(1.6, 0.8, 1.6, 0x39427a, 2.6, H + 0.55, -2); b.cyl(0.6, 0.6, 0.12, 0x151a33, 2.6, H + 1, -2, 16); b.box(0.9, 0.5, 0.9, 0x39427a, 0.4, H + 0.4, -2.4);
    // большой телефон на крыше
    b.box(1.7, 3, 0.24, 0x0c1022, -3.2, H + 1.9, -1.6); b.nbox(1.5, 2.75, 0.03, c, -3.2, H + 1.9, -1.46, 0.6); b.nbox(1.5, 2.75, 0.03, c, -3.2, H + 1.9, -1.74, 0.6); b.box(0.5, 0.12, 0.05, 0x05070f, -3.2, H + 3.1, -1.44); b.build(g);
    const sg = sign(s.name, c, 7.2, 2, { sub: ' ' }); put(g, sg, 0.9, H + 1.5, 3); w.upd.push(d => { const q = (d.stores || []).find(x => x.name === s.name) || s; sg.userData.set(s.name, q.n ? q.n + ' шт · ' + NUM(q.r) + '$' : 'ждём продаж'); });
    const sel = robot(mats, c, i % 3); put(g, sel, -0.8, 0.27, 0.4); const buy = robot(mats, pick(cols), (i + 1) % 3); put(g, buy, -1.6 + rnd(2), 0.27, 3.3, Math.PI); w.tick.push(t => { const k = (t + i * 2.3) % 9; if (k < 2) sel.userData.wave(t); else { sel.userData.ra.rotation.z = 0; sel.userData.type(t * 0.5); } buy.userData.idle(t); buy.rotation.y = Math.PI + Math.sin(t * 0.7 + i) * 0.35; });
    scene.add(glow(c, [11, 9], X + Math.sin(ry) * 6.6, Z + Math.cos(ry) * 6.6, 0.42, 0.1));
    const fx = Math.sin(ry), fz = Math.cos(ry); w.shops.push({ name: s.name, x: X + fx * 5.6, z: Z + fz * 5.6, c, fx, fz, row: i < 6 });
    place(w, 'shop' + i, { name: s.name, shop: s.name, icon: '📱', color: c, size: Math.abs(fx) > 0.5 ? [9, 7, 10] : [10, 7, 9], at: [X, Z], cam: [X + fx * 17 + fz * 5, 7, Z + fz * 17 + fx * 5], look: [X, 3, Z] });
  });
}

// ---------- новогодняя ёлка ----------
function xmas(w) {
  const { mats, scene } = w, g = holder(w, 12, 12, 0), b = new Batch(mats); b.cyl(0.35, 0.45, 1.4, 0x4a3350, 0, 0.8, 0, 8);
  for (let l = 0; l < 5; l++) { b.cyl(0.05, 2.7 - l * 0.48, 2.3 - l * 0.12, 0x0f7d5a, 0, 2.3 + l * 1.25, 0, 9); b.ntor(2.55 - l * 0.46, 0.045, [C.cyan, C.mag, C.yel, C.grn, C.cyan][l], 0, 1.35 + l * 1.28, 0, 1.6, Math.PI / 2); }
  { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.42 : 1; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } st.closePath(); b.add(b.n, new THREE.ExtrudeGeometry(st, { depth: 0.2, bevelEnabled: false }), C.yel, 1.5, 0, 9.3, -0.1); }
  [[1.9, 1.9, C.mag], [-1.8, 2, C.cyan], [2.4, -0.6, C.yel], [-0.2, 2.8, C.grn]].forEach(([x, z, c]) => { b.box(0.9, 0.8, 0.9, 0x323b6c, x, 0.55, z); b.nbox(0.95, 0.82, 0.14, c, x, 0.55, z, 1.4); b.nbox(0.14, 0.82, 0.95, c, x, 0.55, z, 1.4); }); b.build(g);
  const N = 90, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial(), N), M = new THREE.Matrix4(), col = new THREE.Color(), P = [C.red, C.yel, C.cyan, C.mag, C.white];
  for (let i = 0; i < N; i++) { const k = i / N, a = i * 2.4, r = 2.5 * (1 - k) + 0.12; im.setMatrixAt(i, M.makeTranslation(Math.cos(a) * r, 1.5 + k * 6.6, Math.sin(a) * r)); im.setColorAt(i, col.set(P[i % 5]).multiplyScalar(2)); } g.add(im);
  let k = 0; w.tick.push(t => { g.rotation.y = t * 0.12; for (let i = 0; i < 4; i++) { k = (k + 7) % N; im.setColorAt(k, col.set(P[(k + Math.floor(t * 2)) % 5]).multiplyScalar(Math.random() < 0.3 ? 0.25 : 2.2)); } im.instanceColor.needsUpdate = true; });
  scene.add(glow(C.grn, 12, 12, 12, 0.45, 0.2));
}
