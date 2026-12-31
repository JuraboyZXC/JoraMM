// 3D-город Makon: открывается из меню, только читает цифры программы и ничего не меняет
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { robotParts } from './robots.js';
import { carParts } from './cars.js';
import { glow, makeMats, reseed, resetShared } from './core.js';
import { terrain, forest, windows, houses, street, daylight, nowTime, winter } from './world.js';
import { buildings } from './buildings.js';
import { life } from './life.js';
import { hud } from './hud.js';

let cur = null;
export function close() { if (cur) { cur.stop(); cur = null; } }
export function open(getData, onClose, onStore) {
  close(); reseed();
  const root = document.createElement('div'); root.id = 'makonCity'; document.body.appendChild(root);
  const phone = Math.min(innerWidth, innerHeight) < 600;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: !phone, powerPreference: 'high-performance' }); }
  catch (e) { root.remove(); throw new Error('этот браузер не показывает 3D'); }
  const cv = renderer.domElement; root.appendChild(cv);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.75);
  const scene = new THREE.Scene(); 
  const cam = new THREE.PerspectiveCamera(phone && innerHeight > innerWidth ? 62 : 43, 1, 1, 1200); cam.position.set(-120, 95, 150);
  const pm = new THREE.PMREMGenerator(renderer), re = new RoomEnvironment(), envT = pm.fromScene(re, 0.03); pm.dispose(); re.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  const mats = makeMats(envT.texture, phone); mats.winter = window.__cityWinter != null ? window.__cityWinter : winter(); robotParts(mats.pool, mats); carParts(mats.pool, mats);
  { const q = glow(0xffe9bd, 1, 0, 0); mats.pool.def('beam', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), q.material, { order: 2, data: { night: 0.42 } }); }
  const ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.dampingFactor = 0.06; ctl.maxPolarAngle = 1.45; ctl.minDistance = 9; ctl.maxDistance = 230; ctl.autoRotateSpeed = 0.35; ctl.autoRotate = true; ctl.target.set(0, 4, 0); ctl.zoomToCursor = false;
  const w = { scene, mats, cam, ctl, root, phone, renderer, THREE, getData, tick: [], places: {}, hits: [], winter: mats.winter, dyn: !phone };
  w.season = () => { const k = w.time; window.__cityWinter = !w.winter; open(getData, onClose, onStore).w.setTime(k); const b = document.querySelector('#makonCity .cd [data-k="' + k + '"]'); document.querySelectorAll('#makonCity .cd button').forEach(q => q.classList.toggle('on', q === b)); };
  w.data = getData(); windows(w); terrain(w); buildings(w); houses(w); street(w); w.winBuild(); forest(w); life(w); mats.pool.build(scene);
  const casters = v => { w.dyn = v; mats.pool.list.forEach(p => { if (p.opt.shadow) p.im.castShadow = v; }); renderer.shadowMap.needsUpdate = true; }; casters(w.dyn); scene.matrixWorldAutoUpdate = false;
  // облёт к месту
  let fly = null;
  w.flyTo = (pos, target, sec = 1.8) => { fly = { a: cam.position.clone(), b: pos, c: ctl.target.clone(), d: target, t: 0, sec }; ctl.autoRotate = false; };
  w.home = () => { const k = innerHeight > innerWidth ? 1.25 : 1; w.flyTo(new THREE.Vector3(-34 * k, 58 * k, 112 * k), new THREE.Vector3(16, 0, -6), 2.8); fly.auto = true; };
  cv.addEventListener('pointerdown', () => { fly = null; ctl.autoRotate = false; });
  const comp = new EffectComposer(renderer); comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.9); comp.addPass(bloom); w.bloom = bloom; comp.addPass(new OutputPass());
  const size = () => { const W = innerWidth, H = innerHeight; cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(W, H); comp.setPixelRatio(ratio); comp.setSize(W, H); };
  daylight(w); w.setTime(nowTime());
  const ui = hud(w, () => { close(); if (onClose) onClose(); }, onStore && (n => { close(); if (onClose) onClose(); onStore(n); }));
  size(); addEventListener('resize', size);
  // нажатие на здание
  let down = null; const ray = new THREE.Raycaster();
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
    const h = ray.intersectObjects(w.hits, false)[0]; if (h) ui.show(h.object.userData.place);
  });
  let raf = 0, last = performance.now(), t = 0, fr = 0, ft = 0, low = 0, dt5 = 0;
  const step = dt => {
    t += dt; w.tick.forEach(f => f(t, dt));
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.sec); const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; cam.position.lerpVectors(fly.a, fly.b, k); ctl.target.lerpVectors(fly.c, fly.d, k); if (fly.t >= 1) { if (fly.auto) ctl.autoRotate = true; fly = null; } }
    ctl.update(dt); { const T = ctl.target; T.x = Math.max(-130, Math.min(190, T.x)); T.z = Math.max(-130, Math.min(150, T.z)); cam.position.y = Math.max(cam.position.y, w.plan.ground(cam.position.x, cam.position.z) + 3.5); }
    mats.pool.robots.forEach(u => u.face(dt)); scene.updateMatrixWorld(); mats.pool.update(); if (w.dyn && w.time !== 'night') renderer.shadowMap.needsUpdate = true; comp.render(dt);
  };
  const loop = now => {
    raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000), real = (now - last) / 1000; last = now; if (document.hidden) return;
    dt5 += dt; if (dt5 > 2) { dt5 = 0; try { w.data = getData(); w.refresh && w.refresh(); ui.refresh(); } catch (e) {} }
    step(dt);
    // слабое устройство — снижаем чёткость, потом свечение
    if (real < 0.5) { fr++; ft += real; } if (ft > 2.5) { const fps = fr / ft; fr = ft = 0; if (fps < 32 && low < 4 && !window.__cityTest) { low++; if (w.dyn) { casters(false); w.setTime(w.time); } else if (low < 4) { ratio = Math.max(0.75, ratio * 0.78); size(); } else { bloom.enabled = false; w.lowEnd = true; } } }
  };
  const keyH = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); if (onClose) onClose(); } }; addEventListener('keydown', keyH, true);
  const oldOv = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  cur = { w, step, stop() {
    cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', keyH, true); document.documentElement.style.overflow = oldOv; ctl.dispose();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { if (x.map) x.map.dispose(); if (x.emissiveMap) x.emissiveMap.dispose(); x.dispose(); }); });
    envT.dispose(); bloom.dispose(); comp.dispose(); renderer.dispose(); renderer.forceContextLoss(); resetShared(); root.remove();
  } };
  w.refresh && w.refresh(); w.home(); raf = requestAnimationFrame(loop); return cur;
}
