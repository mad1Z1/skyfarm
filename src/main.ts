import * as THREE from 'three';
import './style.css';
import { IsoCameraController } from './controls';
import { createDecor, createWater } from './scene/decor';
import { createBeds } from './scene/garden';
import { CHIMNEY_TOP, createHouse, createSmoke } from './scene/house';
import { createIsland } from './scene/island';
import { createSkyBackground, createSkyLife } from './scene/sky';
import { createStall } from './scene/stall';
import { createAppleTree } from './scene/tree';
import { mergeStatic } from './scene/utils';

const app = document.getElementById('app')!;
const isMobile = matchMedia('(pointer: coarse)').matches;

// ---------- Рендерер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 2 : 2));
renderer.setSize(app.clientWidth, app.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = createSkyBackground();

// ---------- Свет ----------
scene.add(new THREE.HemisphereLight(0xd6f0ff, 0x7aa84a, 1.6));
const sun = new THREE.DirectionalLight(0xfff0d0, 2.6);
sun.position.set(9, 16, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
const sc = sun.shadow.camera;
sc.left = -13;
sc.right = 13;
sc.top = 13;
sc.bottom = -13;
sc.near = 1;
sc.far = 50;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
scene.add(sun);

// ---------- Остров «Зелёный приют» ----------
// Всё неподвижное собираем в одну группу и склеиваем по материалам.
const staticWorld = new THREE.Group();
staticWorld.add(createIsland());

const house = createHouse();
house.position.set(-0.5, 0, -3.9);
staticWorld.add(house);

staticWorld.add(createBeds());

const stall = createStall();
stall.position.set(5.6, 0, -2.0);
stall.rotation.y = -0.45;
staticWorld.add(stall);

staticWorld.add(createDecor());
scene.add(mergeStatic(staticWorld));

// Подвижные объекты — отдельно
const tree = createAppleTree();
tree.group.position.set(-5.4, 0, -1.6);
tree.group.traverse((o) => {
  o.castShadow = true;
  o.receiveShadow = true;
});
scene.add(tree.group);

const water = createWater();
scene.add(water.group);

const smoke = createSmoke(CHIMNEY_TOP.clone().add(house.position));
scene.add(smoke.group);

// ---------- Камера ----------
const ELEVATION = THREE.MathUtils.degToRad(33);
const AZIMUTH = THREE.MathUtils.degToRad(24);
const controls = new IsoCameraController(renderer.domElement, {
  elevation: ELEVATION,
  azimuth: AZIMUTH,
  minZoom: 0.75,
  maxZoom: 2.6,
  maxPan: 7,
});

const sky = createSkyLife(AZIMUTH, ELEVATION);
scene.add(sky.group);

function onResize() {
  renderer.setSize(app.clientWidth, app.clientHeight);
  controls.resize();
}
window.addEventListener('resize', onResize);

// Подсказка исчезает через несколько секунд
setTimeout(() => document.getElementById('hint')?.classList.add('hidden'), 4500);

// ---------- Игровой цикл ----------
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;
  controls.update(dt);
  tree.update(t);
  water.update(dt);
  smoke.update(t);
  sky.update(t, dt);
  renderer.render(scene, controls.camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// для отладки из консоли браузера
(window as unknown as { __sky: unknown }).__sky = { scene, renderer, controls };
