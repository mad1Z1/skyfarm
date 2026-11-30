import * as THREE from 'three';
import { C, mat } from './materials';
import { mergeStatic, mesh, rng } from './utils';

/** Яблоня. Возвращает группу и функцию анимации покачивания. */
export function createAppleTree() {
  const root = new THREE.Group();
  const pivot = new THREE.Group(); // точка вращения у основания ствола
  root.add(pivot);

  // Ствол + корни + ветка
  const trunkParts = new THREE.Group();
  const bark = mat(C.woodDark);
  trunkParts.add(mesh(new THREE.CylinderGeometry(0.32, 0.5, 2.4, 9), bark, 0, 1.2, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const root1 = mesh(new THREE.ConeGeometry(0.22, 0.9, 6), bark, Math.cos(a) * 0.42, 0.15, Math.sin(a) * 0.42);
    root1.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
    trunkParts.add(root1);
  }
  const branch = mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.1, 6), bark, 0.45, 2.3, 0.1);
  branch.rotation.z = -0.8;
  trunkParts.add(branch);
  pivot.add(mergeStatic(trunkParts));

  // Крона — набор пухлых шаров + яблоки
  const canopyPivot = new THREE.Group();
  canopyPivot.position.y = 2.2;
  pivot.add(canopyPivot);
  const canopy = new THREE.Group();
  const blobs: [number, number, number, number][] = [
    [0, 1.0, 0, 1.55],
    [1.05, 0.75, 0.25, 1.1],
    [-1.05, 0.8, 0.2, 1.15],
    [0.2, 1.1, -0.95, 1.15],
    [0.25, 1.95, 0.15, 1.05],
    [-0.5, 0.55, 0.95, 1.0],
    [0.65, 0.55, 0.95, 0.95],
  ];
  const blobGeo = new THREE.IcosahedronGeometry(1, 2);
  blobs.forEach(([x, y, z, s], i) => {
    const b = mesh(blobGeo, mat(i % 2 ? C.leafLight : C.leaf, { flat: true }), x, y, z);
    b.scale.setScalar(s);
    canopy.add(b);
  });
  const appleGeo = new THREE.SphereGeometry(0.21, 10, 8);
  const stemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.12, 4);
  const r = rng(42);
  let placed = 0;
  while (placed < 12) {
    const [bx, by, bz, bs] = blobs[Math.floor(r() * blobs.length)];
    const dir = new THREE.Vector3(r() - 0.5, r() * 0.9 - 0.3, r() - 0.5).normalize();
    const p = new THREE.Vector3(bx, by, bz).addScaledVector(dir, bs * 0.97);
    // яблоко должно быть снаружи кроны (не внутри другого шара)
    const hidden = blobs.some(([cx, cy, cz, cs]) => p.distanceTo(new THREE.Vector3(cx, cy, cz)) < cs * 0.9);
    if (hidden) continue;
    canopy.add(mesh(appleGeo, mat(C.apple, { rough: 0.4 }), p.x, p.y, p.z));
    canopy.add(mesh(stemGeo, mat(C.woodDark), p.x, p.y + 0.22, p.z));
    placed++;
  }
  canopyPivot.add(mergeStatic(canopy));

  return {
    group: root,
    /** t — время в секундах. Покачивание очень мягкое, чтобы не раздражать. */
    update(t: number) {
      pivot.rotation.z = Math.sin(t * 0.8) * 0.012;
      pivot.rotation.x = Math.sin(t * 0.6 + 1.0) * 0.008;
      canopyPivot.rotation.z = Math.sin(t * 1.1 + 0.5) * 0.03;
      canopyPivot.rotation.x = Math.sin(t * 0.9 + 2.0) * 0.02;
    },
  };
}
