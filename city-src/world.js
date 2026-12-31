// Город: земля, дороги, небо, здания
import * as THREE from 'three';
import { C, Batch, sign, glow, rnd, pick, robot } from './core.js';

export function skyline(scene, mats, low) {
  // небо-градиент
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; float h(vec2 v){return fract(sin(dot(v,vec2(12.98,78.23)))*43758.5);} void main(){ float y=p.y; vec3 a=vec3(.34,.05,.32), b=vec3(.055,.03,.17), c=vec3(.006,.008,.03);
      vec3 col = mix(a,b,smoothstep(-.02,.2,y)); col = mix(col,c,smoothstep(.15,.65,y)); col += vec3(.0,.10,.16)*exp(-pow((y-.06)*9.,2.))*(.5+.5*sin(atan(p.x,p.z)*2.));
      vec2 g=floor(vec2(atan(p.x,p.z)*110., y*170.)); float s=step(.9965,h(g))*smoothstep(.18,.5,y); col+=s*.8*h(g+3.); gl_FragColor=vec4(col,1.); }` }));
  scene.add(sky);
  // луна
  const moon = new THREE.Mesh(new THREE.CircleGeometry(17, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.85, 1.25), fog: false })); moon.position.set(-150, 135, -290); moon.lookAt(0, 0, 0); scene.add(moon);
  // небоскрёбы
  const tex = [0, 1, 2].map(k => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#04050d'; g.fillRect(0, 0, 64, 128);
    const cols = [['#38d5ff', '#8fe9ff', '#2f6cff'], ['#ff4fc4', '#ffb3ea', '#9a5cff'], ['#ffc766', '#ffe9b8', '#ff8a3c']][k];
    for (let y = 3; y < 126; y += 6) for (let x = 3; x < 62; x += 7) if (rnd() < 0.42) { g.fillStyle = pick(cols); g.globalAlpha = rnd(0.25, 1); g.fillRect(x, y, 4, 3); } g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  });
  const n = low ? 46 : 70, M = new THREE.Matrix4(), b = new Batch(mats), spots = [];
  tex.forEach((t, k) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x10142a, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.05, roughness: 0.6, metalness: 0.3 });
    const g = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(g, mat, n);
    for (let i = 0; i < n; i++) {
      let a, R; do { a = rnd(6.283); R = rnd(110, 235); } while (Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * R < 108);
      const w = rnd(11, 22), h = rnd(24, 46) + (R - 100) * rnd(0.12, 0.62), x = Math.cos(a) * R, z = Math.sin(a) * R, d = rnd(11, 22);
      M.makeScale(w, h, d).setPosition(x, h / 2, z); im.setMatrixAt(i, M);
      if (rnd() < 0.5) b.edge(w, d, h, pick([C.cyan, C.mag, C.vio, C.blue, C.org]), 1.5, 0.35, x, z);
      if (rnd() < 0.3) { b.cyl(0.15, 0.3, 9, 0x22263a, x, h + 4.5, z, 6); b.nsph(0.5, C.red, x, h + 9, z, 2.4); }
      if (R < 150 && spots.length < 16 && rnd() < 0.4) spots.push([x, z, w, d, h]);
    }
    scene.add(im);
  });
  // низкие кварталы между дорогой и небоскрёбами
  for (let x = -96; x <= 96; x += 12.8) for (let z = -96; z <= 96; z += 12.8) {
    if (Math.max(Math.abs(x), Math.abs(z)) < 66 || rnd() < 0.18) continue;
    const h = rnd(2.5, 7.5), W = rnd(7, 10), D = rnd(7, 10), c = pick([C.cyan, C.mag, C.vio, C.blue, C.org, C.grn]); b.box(W, h, D, pick([0x1a2040, 0x231c40, 0x18283f]), x, h / 2, z); if (rnd() < 0.6) b.edge(W, D, h, c, 1, 0.14, x, z);
    b.box(1.6, 0.8, 1.6, 0x39427a, x + rnd(-2, 2), h + 0.4, z + rnd(-2, 2)); for (let y = 1.6; y < h - 0.6; y += 1.7) for (let k = -1; k <= 1; k++) { if (rnd() < 0.55) b.nbox(1.2, 0.7, D + 0.08, pick([0xffc766, 0x38d5ff, 0xff6fd0, 0xffe9b8]), x + k * 2.2, y, z, 0.55); if (rnd() < 0.55) b.nbox(W + 0.08, 0.7, 1.2, pick([0xffc766, 0x38d5ff, 0xff6fd0]), x, y, z + k * 2.2, 0.55); }
  }
  b.build(scene);
  const words = ['MAKON', '5G', 'РОБОТЫ', '24/7', 'СМАРТ', 'ONLINE', 'НАСИЯ', 'NEON', 'ТЕХНО', 'MOBILE', 'ГОРОД', 'AI'];
  spots.forEach(([x, z, w, d, h], i) => { const c = pick([C.cyan, C.mag, C.yel, C.grn, C.vio]), s = sign(words[i % words.length], c, 15, 5, { both: false }), a = Math.atan2(-x, -z), q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2); s.rotation.y = q; const o = (Math.abs(Math.sin(q)) > 0.5 ? w : d) / 2 + 0.3; s.position.set(x + Math.sin(q) * o, Math.max(12, h * rnd(0.5, 0.85)), z + Math.cos(q) * o); scene.add(s); });
}

export function ground(scene, mats) {
  const g = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshStandardMaterial({ color: 0x0b0e1c, roughness: 0.35, metalness: 0.5 })); g.rotation.x = -Math.PI / 2; g.position.y = -0.05; scene.add(g);
  const b = new Batch(mats), RD = 0x12152a, SW = 0x252a45;
  b.box(116, 0.08, 116, 0x171b32, 0, -0.03, 0);
  // кольцевая дорога (центр ±22, ширина 8) и выезды из города
  b.box(52, 0.04, 8, RD, 0, 0.03, 22); b.box(52, 0.04, 8, RD, 0, 0.03, -22); b.box(8, 0.04, 36, RD, 22, 0.03, 0); b.box(8, 0.04, 36, RD, -22, 0.03, 0);
  b.box(116, 0.04, 7, RD, 0, 0.025, 50); b.box(116, 0.04, 7, RD, 0, 0.025, -54); b.box(7, 0.04, 116, RD, 54, 0.025, 0); b.box(7, 0.04, 116, RD, -54, 0.025, 0);
  // площадь
  b.box(35, 0.16, 35, SW, 0, 0.06, 0); b.edge(35, 35, 0.16, C.cyan, 1.1, 0.09);
  for (let i = -15; i <= 15; i += 5) { b.nbox(0.05, 0.02, 34, C.vio, i, 0.15, 0, 0.42); b.nbox(34, 0.02, 0.05, C.vio, 0, 0.15, i, 0.42); }
  b.edge(52.6, 52.6, 0.1, C.mag, 1.0, 0.1);
  for (let i = -16; i <= 16; i += 4) { [22, -22].forEach(q => { b.nbox(1.8, 0.02, 0.14, C.yel, i, 0.07, q, 0.9); b.nbox(0.14, 0.02, 1.8, C.yel, q, 0.07, i, 0.9); }); }
  for (let i = -52; i <= 52; i += 5) { b.nbox(2, 0.02, 0.14, C.white, i, 0.06, 50, 0.5); b.nbox(2, 0.02, 0.14, C.white, i, 0.06, -54, 0.5); b.nbox(0.14, 0.02, 2, C.white, 54, 0.06, i, 0.5); b.nbox(0.14, 0.02, 2, C.white, -54, 0.06, i, 0.5); }
  // пешеходные переходы
  [-14, -5, 5, 14].forEach(x => { for (let k = -3; k <= 3; k++) b.nbox(2.2, 0.02, 0.5, C.white, x, 0.075, 22 + k * 1.1, 0.42); });
  for (let k = -3; k <= 3; k++) { b.nbox(2.2, 0.02, 0.5, C.white, 0, 0.075, -22 + k * 1.1, 0.42); b.nbox(0.5, 0.02, 2.2, C.white, 22 + k * 1.1, 0.075, 0, 0.42); b.nbox(0.5, 0.02, 2.2, C.white, -22 + k * 1.1, 0.075, 0, 0.42); }
  // фонари
  const lamp = (x, z, c) => { b.cyl(0.07, 0.12, 5, 0x2a3050, x, 2.5, z, 8); b.nbox(0.7, 0.1, 0.7, c, x, 5, z, 2); b.nbox(0.06, 3, 0.06, c, x + 0.12, 2.6, z, 0.9); scene.add(glow(c, 9, x, z, 0.33, 0.18)); };
  [-26.9, 26.9].forEach(x => [-26.9, -10, 10, 26.9].forEach((z, i) => lamp(x, z, i % 2 ? C.cyan : C.mag))); [-10, 10].forEach(x => lamp(x, -26.9, C.cyan)); [-10, 0, 10].forEach(x => lamp(x, 27.3, C.mag));
  [[-16, -16], [16, -16], [-16, 16], [16, 16]].forEach(([x, z]) => lamp(x, z, C.vio));
  // неоновые деревья и скамейки
  const tree = (x, z, c) => { b.cyl(0.12, 0.2, 1.8, 0x3a2f55, x, 0.9, z, 7); b.nsph(0.95, c, x, 2.5, z, 0.62); b.nsph(0.6, c, x + 0.6, 3.1, z + 0.2, 0.75); b.nsph(0.55, c, x - 0.5, 3.2, z - 0.3, 0.7); };
  [[-13, 13], [-13, -13], [13, -13], [-31, 27], [31, 27], [-20, -31], [20, -31], [-45, 26], [45, 26], [-45, -22], [47, -18]].forEach(([x, z], i) => tree(x, z, [C.mag, C.cyan, C.vio, C.grn][i % 4]));
  [[-9, 13.5], [9, -13.5], [-9, -13.5]].forEach(([x, z]) => { b.box(2.4, 0.14, 0.7, 0x3b4265, x, 0.62, z); b.nbox(2.4, 0.05, 0.05, C.cyan, x, 0.52, z + 0.33, 1.4); });
  b.build(scene);
}
