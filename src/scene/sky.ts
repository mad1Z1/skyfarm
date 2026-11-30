import * as THREE from 'three';
import { C, mat } from './materials';
import { mergeStatic, mesh, rng } from './utils';

/** Градиент неба — рисуем на canvas и ставим фоном сцены (дёшево). */
export function createSkyBackground(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#2f8fe6');
  g.addColorStop(0.55, '#6cc0f7');
  g.addColorStop(1, '#c9ecff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const cloudMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  emissive: 0xdfefff,
  emissiveIntensity: 0.45,
  roughness: 1,
});
const puffGeo = new THREE.IcosahedronGeometry(1, 2);

function makeCloud(seed: number, size: number): THREE.Group {
  const r = rng(seed);
  const g = new THREE.Group();
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5; // -0.5..0.5 вдоль облака
    const s = (1 - Math.abs(t) * 1.1) * (0.9 + r() * 0.5);
    const p = new THREE.Mesh(puffGeo, cloudMat);
    p.position.set(t * 4.2, s * 0.35 + r() * 0.2, (r() - 0.5) * 1.2);
    p.scale.set(s * 1.2, s, s);
    g.add(p);
  }
  const merged = mergeStatic(g, false);
  merged.scale.setScalar(size);
  return merged;
}

function makeMiniIsland(seed: number): THREE.Group {
  const r = rng(seed);
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(2, 1.8, 0.4, 12), mat(C.grass), 0, -0.2, 0));
  const rock = mesh(new THREE.ConeGeometry(1.8, 3.4, 8), mat(C.rockDark, { flat: true }), 0, -2.1, 0);
  rock.rotation.x = Math.PI;
  g.add(rock);
  // деревце
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 6), mat(C.woodDark), -0.7, 0.45, 0.2));
  g.add(mesh(new THREE.IcosahedronGeometry(0.6, 1), mat(C.leaf, { flat: true }), -0.7, 1.1, 0.2));
  // домик-башенка
  if (r() < 0.6) {
    g.add(mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), mat(C.cream), 0.6, 0.45, -0.2));
    const roof = mesh(new THREE.ConeGeometry(0.7, 0.7, 4), mat(C.roof), 0.6, 1.25, -0.2);
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
  } else {
    g.add(mesh(new THREE.IcosahedronGeometry(0.5, 1), mat(C.leafDark, { flat: true }), 0.7, 0.35, -0.3));
  }
  // крошечный водопад
  const fall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.5, 0.05), new THREE.MeshBasicMaterial({ color: 0x8fd6ff, transparent: true, opacity: 0.8 }));
  fall.position.set(0.5, -1.3, 1.72);
  g.add(fall);
  return mergeStatic(g, false);
}

/** Направления «экрана» для камеры с заданными углами. */
function viewBasis(azimuth: number, elevation: number) {
  const right = new THREE.Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
  const back = new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  ); // от острова к камере
  const up = new THREE.Vector3().crossVectors(back, right); // вверх по экрану
  return { right, up, back };
}

/**
 * Облака и далёкие острова. Расставляем их в «экранных» координатах:
 * sx — вправо, sy — вверх, depth — от камеры вглубь. Так они гарантированно в кадре.
 */
export function createSkyLife(azimuth: number, elevation: number) {
  const group = new THREE.Group();
  const { right, up, back } = viewBasis(azimuth, elevation);
  const place = (o: THREE.Object3D, sx: number, sy: number, depth: number) =>
    o.position.copy(right.clone().multiplyScalar(sx)).addScaledVector(up, sy).addScaledVector(back, -depth);
  const SPAN = 26; // облака уплывают за край и возвращаются с другой стороны

  type Cloud = { obj: THREE.Object3D; speed: number; sx: number; sy: number; depth: number };
  const clouds: Cloud[] = [];
  const spots: [number, number, number, number][] = [
    // sx, sy, depth (+ за островом, - перед ним), размер
    [-7, 15, 25, 1.1],
    [9, 11, 30, 0.9],
    [-12, 6, 28, 1.0],
    [4, 19, 35, 1.2],
    [11, 3, 22, 0.8],
    [-8, -13, -20, 1.3],
    [7, -17, -22, 1.5],
    [-2, -22, -25, 1.2],
    [13, -10, 20, 1.0],
  ];
  spots.forEach(([sx, sy, depth, s], i) => {
    const c = makeCloud(100 + i, s);
    place(c, sx, sy, depth);
    group.add(c);
    clouds.push({ obj: c, speed: 0.25 + (i % 3) * 0.12, sx, sy, depth });
  });

  const minis: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];
  const islandSpots: [number, number, number, number][] = [
    [-8.5, 12.5, 40, 0.65],
    [8.5, 15.5, 45, 0.55],
    [9.5, -9, 40, 0.6],
    [-9.5, -13, 40, 0.7],
  ];
  islandSpots.forEach(([sx, sy, depth, s], i) => {
    const m = makeMiniIsland(300 + i);
    place(m, sx, sy, depth);
    m.scale.setScalar(s);
    m.rotation.y = i * 1.3;
    group.add(m);
    minis.push({ obj: m, baseY: m.position.y, phase: i * 1.7 });
  });

  return {
    group,
    update(t: number, dt: number) {
      for (const c of clouds) {
        c.sx += c.speed * dt;
        if (c.sx > SPAN) c.sx = -SPAN;
        place(c.obj, c.sx, c.sy, c.depth);
      }
      for (const m of minis) m.obj.position.y = m.baseY + Math.sin(t * 0.5 + m.phase) * 0.25;
    },
  };
}
