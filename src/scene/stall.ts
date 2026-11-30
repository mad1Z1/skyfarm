import * as THREE from 'three';
import { C, mat } from './materials';
import { box, mesh } from './utils';

/** Торговый прилавок с полосатым навесом. Лицом в +Z. */
export function createStall(): THREE.Group {
  const g = new THREE.Group();
  const wood = mat(C.wood);
  const dark = mat(C.woodDark);
  const light = mat(C.woodLight);

  // Прилавок
  g.add(box(2.6, 0.95, 1.1, wood, 0, 0.475, 0));
  for (let i = 0; i < 4; i++) g.add(box(0.6, 0.75, 0.06, light, -0.96 + i * 0.64, 0.45, 0.56));
  g.add(box(2.85, 0.1, 1.3, dark, 0, 1.0, 0));

  // Столбы (задние выше — навес наклонный)
  const postGeo = new THREE.CylinderGeometry(0.07, 0.08, 1, 6);
  for (const sx of [-1.3, 1.3]) {
    const front = mesh(postGeo, dark, sx, 1.1, 0.55);
    front.scale.y = 2.2;
    g.add(front);
    const back = mesh(postGeo, dark, sx, 1.3, -0.55);
    back.scale.y = 2.6;
    g.add(back);
  }
  // Полка сзади
  g.add(box(2.6, 0.08, 0.35, dark, 0, 1.65, -0.5));

  // Навес из полос
  const stripes = 7;
  const aw = 3.0;
  const al = 1.8;
  const tilt = 0.32;
  for (let i = 0; i < stripes; i++) {
    const sw = aw / stripes;
    const x = -aw / 2 + sw / 2 + i * sw;
    const m = mat(i % 2 ? C.white : C.roof);
    const s = box(sw, 0.08, al, m, x, 2.42, 0.05);
    s.rotation.x = tilt;
    g.add(s);
    // фестоны спереди
    const v = mesh(new THREE.CylinderGeometry(sw / 2, sw / 2, 0.06, 10, 1, false, Math.PI / 2, Math.PI), m, x, 2.1, 0.05 + (al / 2) * Math.cos(tilt) + 0.01);
    v.rotation.x = Math.PI / 2;
    v.rotation.z = 0;
    g.add(v);
  }

  // Товары: ящики с овощами
  const crate = (x: number, color: number, geo: THREE.BufferGeometry) => {
    g.add(box(0.6, 0.28, 0.5, light, x, 1.19, 0.15));
    for (let i = 0; i < 4; i++) g.add(mesh(geo, mat(color, { rough: 0.5 }), x - 0.14 + (i % 2) * 0.28, 1.38, 0.05 + Math.floor(i / 2) * 0.22));
  };
  crate(-0.8, C.apple, new THREE.SphereGeometry(0.13, 8, 6));
  crate(0, C.tomato, new THREE.SphereGeometry(0.13, 8, 6));
  crate(0.8, C.carrot, new THREE.ConeGeometry(0.1, 0.3, 6).rotateX(Math.PI / 2));
  // Банки на полке
  const jar = new THREE.CylinderGeometry(0.12, 0.12, 0.28, 8);
  [-0.9, -0.5, 0.4, 0.85].forEach((x, i) => g.add(mesh(jar, mat(i % 2 ? 0xf5a623 : 0xd95b43), x, 1.83, -0.5)));

  // Ящик и мешок рядом
  g.add(box(0.7, 0.55, 0.6, light, 1.75, 0.275, 0.35));
  g.add(box(0.74, 0.06, 0.64, dark, 1.75, 0.56, 0.35));
  const sack = mesh(new THREE.SphereGeometry(0.38, 10, 8), mat(C.sack), -1.7, 0.33, 0.4);
  sack.scale.set(1, 1.15, 0.9);
  g.add(sack);
  return g;
}
