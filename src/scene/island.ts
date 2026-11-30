import * as THREE from 'three';
import { C, mat } from './materials';
import { mesh, rng } from './utils';

export const ISLAND_R = 9.2;
/** Угол (atan2(z, x)), где с острова стекает водопад. */
export const WATERFALL_ANGLE = 1.1;

/** Неровность края острова: сумма синусов с целыми частотами → без шва. */
export function wobble(a: number): number {
  return 0.34 * Math.sin(3 * a + 1.3) + 0.2 * Math.sin(5 * a + 0.4) + 0.1 * Math.sin(8 * a + 2.1);
}

/** Радиус края острова в направлении угла a (угол = atan2(z, x)). */
export function edgeRadius(a: number, base = ISLAND_R): number {
  return base * (1 + wobble(a) / ISLAND_R);
}

/** Шум, зависящий только от позиции вершины (дубли на шве сдвигаются одинаково). */
function noise(x: number, y: number, z: number): number {
  return Math.sin(x * 1.9 + y * 1.3) * Math.cos(z * 1.7 - y * 0.9);
}

function reshape(geo: THREE.BufferGeometry, f: (r: number, y: number, a: number, x: number, z: number) => number) {
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const a = Math.atan2(z, x);
    const nr = f(r, y, a, x, z);
    p.setXYZ(i, Math.cos(a) * nr, y, Math.sin(a) * nr);
  }
  geo.computeVertexNormals();
}

export function createIsland(): THREE.Group {
  const g = new THREE.Group();
  const R = ISLAND_R;
  const rand = rng(7);

  // 1) Травяная шапка (верх на y = 0)
  const grassGeo = new THREE.CylinderGeometry(R + 0.15, R, 0.6, 48, 1);
  reshape(grassGeo, (r, _y, a) => r * (1 + wobble(a) / R));
  g.add(mesh(grassGeo, mat(C.grass), 0, -0.3, 0));

  // 2) Верхний слой земли/камня
  const topGeo = new THREE.CylinderGeometry(R - 0.1, R - 1.0, 1.8, 22, 2);
  reshape(topGeo, (r, y, a, x, z) => r * (1 + wobble(a) / R) + 0.25 * noise(x, y, z));
  g.add(mesh(topGeo, mat(C.rock, { flat: true }), 0, -1.5, 0));

  // 3) Средняя скала — массивная, почти отвесная
  const midGeo = new THREE.CylinderGeometry(R - 1.0, R - 3.2, 4.5, 18, 3);
  reshape(midGeo, (r, y, a, x, z) => r * (1 + wobble(a) / R) + 0.55 * noise(x, y, z));
  g.add(mesh(midGeo, mat(C.rockDark, { flat: true }), 0, -4.65, 0));

  // 4) Нижняя часть, сужается в «сосульку»
  const lowGeo = new THREE.CylinderGeometry(R - 3.2, 1.0, 4.5, 14, 3);
  reshape(lowGeo, (r, y, a, x, z) => r * (1 + wobble(a) / R) + 0.5 * noise(x, y, z) * (r / R + 0.3));
  g.add(mesh(lowGeo, mat(C.rock, { flat: true }), 0, -9.15, 0));

  // Кончик снизу
  const tip = mesh(new THREE.ConeGeometry(1.0, 2.0, 7), mat(C.rockDark, { flat: true }), 0.2, -12.4, -0.1);
  tip.rotation.x = Math.PI;
  g.add(tip);

  // Выступающие каменные глыбы на боках скалы
  const chunkGeo = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.4;
    const y = -2.6 - rand() * 4.5;
    const r = edgeRadius(a) - 1.3 - (-y - 2.4) * 0.45;
    const c = mesh(chunkGeo, mat(i % 2 ? C.rock : C.rockDark, { flat: true }), Math.cos(a) * r, y, Math.sin(a) * r);
    const s = 0.9 + rand() * 0.6;
    c.scale.set(s, s * 1.3, s);
    c.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    g.add(c);
  }

  // «Свисающая» трава по краю — даёт мягкий мультяшный бортик
  const dripGeo = new THREE.SphereGeometry(1, 10, 7);
  const n = 52;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.05;
    const r = edgeRadius(a) + 0.02;
    const s = 0.38 + rand() * 0.22;
    if (Math.abs(a - WATERFALL_ANGLE) < 0.1) continue; // не закрываем водопад
    const d = mesh(dripGeo, mat(i % 3 === 0 ? C.grassDark : C.grass), Math.cos(a) * r, -0.5 - rand() * 0.1, Math.sin(a) * r);
    d.scale.set(s, s * 0.75, s);
    g.add(d);
  }

  // Лианы, свисающие со скалы
  const leafGeo = new THREE.IcosahedronGeometry(0.17, 0);
  const vineAngles = [0.55, 1.75, 2.35, 0.05];
  for (const a0 of vineAngles) {
    const len = 7 + Math.floor(rand() * 5);
    for (let k = 0; k < len; k++) {
      const y = -0.7 - k * 0.38;
      const a = a0 + Math.sin(k * 0.9) * 0.02;
      const r = edgeRadius(a) - 0.05 - k * 0.11;
      const side = k % 2 ? 0.12 : -0.12;
      const leaf = mesh(
        leafGeo,
        mat(k % 2 ? C.leaf : C.leafDark, { flat: true }),
        Math.cos(a) * r - Math.sin(a) * side,
        y,
        Math.sin(a) * r + Math.cos(a) * side,
      );
      leaf.scale.set(1, 0.7, 1.2);
      g.add(leaf);
    }
  }

  return g;
}
