import * as THREE from 'three';
import { C, mat } from './materials';
import { box, mesh, rng } from './utils';

const BW = 3.4; // ширина грядки
const BD = 3.0; // глубина грядки
const SOIL_Y = 0.3; // высота поверхности земли

// Общие геометрии — создаются один раз
const carrotBody = new THREE.ConeGeometry(0.2, 0.55, 8).rotateX(Math.PI);
const carrotTop = new THREE.SphereGeometry(0.2, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const carrotLeaf = new THREE.ConeGeometry(0.08, 0.5, 5);
const stakeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.05, 5);
const bushGeo = new THREE.IcosahedronGeometry(0.32, 1);
const tomatoGeo = new THREE.SphereGeometry(0.17, 10, 8);
const stalkGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.7, 4);
const earGeo = new THREE.SphereGeometry(0.085, 6, 5);
const moundGeo = new THREE.SphereGeometry(0.3, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);

type Kind = 'carrot' | 'tomato' | 'wheat';

function frame(): THREE.Group {
  const g = new THREE.Group();
  const t = 0.24;
  const h = 0.4;
  const wood = mat(C.wood);
  const trim = mat(C.woodLight);
  g.add(box(BW, h, t, wood, 0, h / 2, BD / 2 - t / 2));
  g.add(box(BW, h, t, wood, 0, h / 2, -BD / 2 + t / 2));
  g.add(box(t, h, BD - t * 2, wood, BW / 2 - t / 2, h / 2, 0));
  g.add(box(t, h, BD - t * 2, wood, -BW / 2 + t / 2, h / 2, 0));
  // светлая планка сверху — как в референсе
  g.add(box(BW + 0.04, 0.06, t + 0.04, trim, 0, h, BD / 2 - t / 2));
  g.add(box(BW + 0.04, 0.06, t + 0.04, trim, 0, h, -BD / 2 + t / 2));
  g.add(box(t + 0.04, 0.06, BD - t * 2, trim, BW / 2 - t / 2, h, 0));
  g.add(box(t + 0.04, 0.06, BD - t * 2, trim, -BW / 2 + t / 2, h, 0));
  g.add(box(BW - t * 2, SOIL_Y, BD - t * 2, mat(C.soil), 0, SOIL_Y / 2, 0));
  return g;
}

function carrot(x: number, z: number, r: () => number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, SOIL_Y, z);
  g.add(mesh(moundGeo, mat(C.soilDark, { flat: true }), 0, 0, 0));
  g.add(mesh(carrotBody, mat(C.carrot), 0, 0.2, 0));
  g.add(mesh(carrotTop, mat(C.carrot), 0, 0.47, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + r();
    const l = mesh(carrotLeaf, mat(C.leaf, { flat: true }), Math.cos(a) * 0.06, 0.78, Math.sin(a) * 0.06);
    l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
    g.add(l);
  }
  return g;
}

function tomato(x: number, z: number, r: () => number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, SOIL_Y, z);
  g.add(mesh(moundGeo, mat(C.soilDark, { flat: true }), 0, 0, 0));
  g.add(mesh(stakeGeo, mat(C.woodLight), 0, 0.5, -0.12));
  const b = mesh(bushGeo, mat(C.leafDark, { flat: true }), 0, 0.5, 0);
  b.scale.set(1, 1.2, 1);
  g.add(b);
  const spots: [number, number, number][] = [
    [0.18, 0.55, 0.2],
    [-0.2, 0.42, 0.17],
    [0.02, 0.78, 0.22],
  ];
  for (const [tx, ty, tz] of spots) {
    if (r() < 0.15) continue;
    g.add(mesh(tomatoGeo, mat(C.tomato, { rough: 0.45 }), tx, ty, tz));
  }
  return g;
}

function wheat(x: number, z: number, r: () => number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, SOIL_Y, z);
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * 0.2;
    const s = new THREE.Group();
    s.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    s.rotation.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25);
    const h = 0.75 + r() * 0.3;
    const stalk = mesh(stalkGeo, mat(C.wheatStem), 0, h / 2, 0);
    stalk.scale.y = h / 0.7;
    s.add(stalk);
    const ear = mesh(earGeo, mat(C.wheat, { flat: true }), 0, h + 0.12, 0);
    ear.scale.set(1, 3, 1);
    s.add(ear);
    g.add(s);
  }
  return g;
}

function bed(kind: Kind, seed: number): THREE.Group {
  const g = frame();
  const r = rng(seed);
  const cols = kind === 'wheat' ? 4 : 3;
  const rows = kind === 'wheat' ? 3 : 3;
  const iw = BW - 0.9;
  const id = BD - 0.9;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = -iw / 2 + (i * iw) / (cols - 1);
      const z = -id / 2 + (j * id) / (rows - 1);
      g.add(kind === 'carrot' ? carrot(x, z, r) : kind === 'tomato' ? tomato(x, z, r) : wheat(x, z, r));
    }
  return g;
}

export function createBeds(): THREE.Group {
  const g = new THREE.Group();
  const kinds: Kind[] = ['carrot', 'tomato', 'wheat'];
  kinds.forEach((k, i) => {
    const b = bed(k, 11 + i);
    b.position.set((i - 1) * 4.0, 0, 2.7);
    g.add(b);
  });
  return g;
}
