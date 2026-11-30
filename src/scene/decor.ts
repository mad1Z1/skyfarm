import * as THREE from 'three';
import { C, mat } from './materials';
import { WATERFALL_ANGLE, edgeRadius } from './island';
import { box, mesh, rng } from './utils';

const r = rng(2024);

/** Забор по дуге края острова от угла a0 до a1 (угол = atan2(z, x)). */
function fenceArc(a0: number, a1: number, k = 0.9): THREE.Group {
  const g = new THREE.Group();
  const wood = mat(C.wood);
  const n = Math.max(2, Math.round(Math.abs(a1 - a0) / 0.16) + 1);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    const rr = edgeRadius(a) * k;
    pts.push(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr));
  }
  pts.forEach((p) => {
    g.add(box(0.2, 0.85, 0.2, wood, p.x, 0.42, p.z));
    g.add(box(0.26, 0.08, 0.26, mat(C.woodDark), p.x, 0.88, p.z));
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = a.distanceTo(b);
    const rot = -Math.atan2(b.z - a.z, b.x - a.x);
    for (const y of [0.35, 0.65]) {
      const rail = box(len, 0.12, 0.08, wood, (a.x + b.x) / 2, y, (a.z + b.z) / 2);
      rail.rotation.y = rot;
      g.add(rail);
    }
  }
  return g;
}

function rock(x: number, z: number, s: number): THREE.Mesh {
  const m = mesh(new THREE.DodecahedronGeometry(1, 0), mat(C.stone, { flat: true }), x, s * 0.35, z);
  m.scale.set(s, s * 0.75, s * 0.9);
  m.rotation.set(r() * 0.4, r() * 3, r() * 0.4);
  return m;
}

const petalGeo = new THREE.SphereGeometry(0.1, 6, 4);
const centerGeo = new THREE.SphereGeometry(0.07, 6, 4);
const leafBlob = new THREE.IcosahedronGeometry(0.28, 0);

function flower(x: number, z: number, color: number = C.white): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const l = mesh(leafBlob, mat(C.leafDark, { flat: true }), 0, 0.1, 0);
  l.scale.set(1.2, 0.5, 1.2);
  g.add(l);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = mesh(petalGeo, mat(color), Math.cos(a) * 0.12, 0.3, Math.sin(a) * 0.12);
    p.scale.set(1, 0.4, 1);
    g.add(p);
  }
  g.add(mesh(centerGeo, mat(C.flowerCenter), 0, 0.33, 0));
  return g;
}

function bush(x: number, z: number, s = 1, flowers = true): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  const geo = new THREE.IcosahedronGeometry(0.5, 1);
  const parts: [number, number, number, number][] = [
    [0, 0.35, 0, 1],
    [0.45, 0.25, 0.1, 0.75],
    [-0.42, 0.25, 0.12, 0.8],
    [0.05, 0.3, 0.4, 0.7],
  ];
  parts.forEach(([px, py, pz, ps], i) => {
    const b = mesh(geo, mat(i % 2 ? C.leaf : C.leafDark, { flat: true }), px, py, pz);
    b.scale.setScalar(ps);
    g.add(b);
  });
  if (flowers)
    for (const [fx, fy, fz] of [
      [0.1, 0.72, 0.25],
      [-0.35, 0.55, 0.38],
      [0.45, 0.5, 0.35],
    ] as const) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(mesh(petalGeo, mat(C.white), fx + Math.cos(a) * 0.09, fy, fz + Math.sin(a) * 0.09));
      }
      g.add(mesh(centerGeo, mat(C.flowerCenter), fx, fy + 0.03, fz));
    }
  return g;
}

function barrel(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 12), mat(C.wood), 0, 0.45, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.0, 12, 1, true), mat(C.wood), 0, 0.45, 0));
  for (const y of [0.15, 0.75]) g.add(mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 12), mat(C.woodDark), 0, y, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 12), mat(C.woodDark), 0, 0.96, 0));
  return g;
}

function sack(x: number, z: number, s = 1): THREE.Mesh {
  const m = mesh(new THREE.SphereGeometry(0.35, 10, 8), mat(C.sack), x, 0.32 * s, z);
  m.scale.set(s, s * 1.1, s * 0.9);
  return m;
}

function banner(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const dark = mat(C.woodDark);
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.6, 7), mat(C.wood), 0, 1.8, 0));
  g.add(box(1.3, 0.14, 0.14, dark, 0.45, 3.35, 0));
  g.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), dark, 0, 3.65, 0));
  // флаг с «ласточкиным хвостом»
  const shape = new THREE.Shape();
  shape.moveTo(-0.45, 0);
  shape.lineTo(0.45, 0);
  shape.lineTo(0.45, -1.4);
  shape.lineTo(0, -1.1);
  shape.lineTo(-0.45, -1.4);
  shape.closePath();
  const flag = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), mat(C.yellow), 0.55, 3.28, 0.05);
  g.add(flag);
  const leaf = mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(C.leaf), 0.55, 2.65, 0.12);
  leaf.scale.set(0.7, 1.2, 0.3);
  leaf.rotation.z = 0.5;
  g.add(leaf);
  return g;
}

function pathStones(): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(1, 1, 0.1, 7);
  const add = (x: number, z: number, s: number) => {
    const m = mesh(geo, mat(r() < 0.5 ? C.stone : C.stoneDark, { flat: true }), x, 0.03, z);
    m.scale.set(s * (0.9 + r() * 0.3), 1, s);
    m.rotation.y = r() * 3;
    g.add(m);
  };
  // от двери к грядкам
  for (let i = 0; i < 3; i++) add(-0.15 + (r() - 0.5) * 0.3, -1.4 + i * 0.75, 0.38);
  // поперечная тропинка перед грядками
  for (let i = 0; i < 11; i++) add(-5.2 + i * 1.05 + (r() - 0.5) * 0.2, 0.55 + (r() - 0.5) * 0.25, 0.36);
  return g;
}

/** Статичный декор (склеивается в main.ts). */
export function createDecor(): THREE.Group {
  const g = new THREE.Group();
  // заборы — оставляем «проходы» спереди и у водопада
  g.add(fenceArc(2.25, 3.55));
  g.add(fenceArc(1.72, 2.0));
  g.add(fenceArc(-0.55, 0.62));
  g.add(fenceArc(-1.95, -1.25));

  g.add(rock(-7.0, 1.7, 0.85));
  g.add(rock(-2.6, 7.0, 0.75));
  g.add(rock(6.9, 3.8, 0.5));
  g.add(rock(-3.6, -6.4, 0.6));

  for (const [x, z] of [
    [-6.3, 3.6],
    [-1.2, 5.6],
    [5.6, 5.4],
    [7.4, -1.3],
    [-4.2, -4.2],
    [2.2, -6.2],
    [-7.6, -2.6],
    [0.9, 7.4],
  ])
    g.add(flower(x, z));
  g.add(flower(-5.0, 5.9, C.pink));
  g.add(flower(3.3, -2.0, C.pink));

  g.add(bush(7.0, 0.6, 1.1));
  g.add(bush(-3.2, -2.6, 0.9));
  g.add(bush(-7.4, 4.1, 0.8, false));
  g.add(bush(4.4, -5.6, 0.9));

  g.add(barrel(2.4, -2.2));
  g.add(barrel(2.95, -2.75));
  g.add(sack(2.0, -1.65, 0.9));
  g.add(sack(3.2, -1.95, 0.75));

  g.add(banner(3.6, -4.6));
  g.add(pathStones());
  return g;
}

// ---------- Вода ----------

function waterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5cc4ff';
  ctx.fillRect(0, 0, 64, 256);
  const rr = rng(5);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rr() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(40,140,220,0.5)';
    ctx.fillRect(Math.floor(rr() * 60), Math.floor(rr() * 256), 2 + Math.floor(rr() * 4), 20 + rr() * 60);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Прудик + ручей + водопад с края острова. Анимируется через update. */
export function createWater() {
  const g = new THREE.Group();
  const aw = WATERFALL_ANGLE; // спереди справа
  const dir = new THREE.Vector3(Math.cos(aw), 0, Math.sin(aw));
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const pondR = 6.6;
  const edge = edgeRadius(aw) + 0.05;

  const flowTex = waterTexture();
  flowTex.repeat.set(1, 2);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: flowTex, roughness: 0.25, emissive: 0x1a6fb0, emissiveIntensity: 0.25 });

  // пруд
  const pondPos = dir.clone().multiplyScalar(pondR);
  const pond = mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.1, 20), mat(C.water, { rough: 0.2 }), pondPos.x, 0.02, pondPos.z);
  pond.receiveShadow = true;
  g.add(pond);
  const stones = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const p = pondPos.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 1.25);
    // не ставим камни на выходе ручья
    const toEdge = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).dot(dir);
    if (toEdge > 0.8) continue;
    const s = mesh(new THREE.DodecahedronGeometry(0.28, 0), mat(C.stone, { flat: true }), p.x, 0.1, p.z);
    s.scale.set(1, 0.6, 1);
    stones.add(s);
  }
  // крупные камни по бокам водопада
  for (const sgn of [-1, 1]) {
    const p = dir.clone().multiplyScalar(edge - 0.4).addScaledVector(side, sgn * 0.85);
    const s = mesh(new THREE.DodecahedronGeometry(0.5, 0), mat(C.stone, { flat: true }), p.x, 0.25, p.z);
    s.scale.set(1, 0.85, 1);
    stones.add(s);
  }
  stones.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  g.add(stones);

  // ручей от пруда к краю
  const len = edge - pondR;
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(0.9, len + 0.6), waterMat);
  stream.rotation.x = -Math.PI / 2;
  const holder = new THREE.Group();
  holder.add(stream);
  holder.position.copy(dir.clone().multiplyScalar(pondR + len / 2 + 0.1));
  holder.position.y = 0.075;
  holder.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI;
  g.add(holder);

  // сам водопад — вертикальная лента, вода «бежит» вниз
  const fallTex = waterTexture();
  fallTex.repeat.set(1, 3);
  const fallMat = new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
  // градиент прозрачности внизу через alphaMap
  const ac = document.createElement('canvas');
  ac.width = 4;
  ac.height = 128;
  const actx = ac.getContext('2d')!;
  const grd = actx.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#fff');
  grd.addColorStop(0.6, '#fff');
  grd.addColorStop(1, '#000');
  actx.fillStyle = grd;
  actx.fillRect(0, 0, 4, 128);
  fallMat.alphaMap = new THREE.CanvasTexture(ac);

  const H = 11;
  const fallGeo = new THREE.PlaneGeometry(1.0, H, 1, 12);
  // лёгкий изгиб наружу — вода «вылетает» с края
  const p = fallGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = (H / 2 - y) / H; // 0 сверху → 1 снизу
    p.setZ(i, Math.sqrt(k) * 0.9);
    p.setX(i, p.getX(i) * (1 + k * 0.6));
  }
  fallGeo.computeVertexNormals();
  const fall = new THREE.Mesh(fallGeo, fallMat);
  fall.position.copy(dir.clone().multiplyScalar(edge + 0.05));
  fall.position.y = 0.08 - H / 2;
  fall.rotation.y = Math.atan2(dir.x, dir.z);
  fall.renderOrder = 2;
  g.add(fall);

  return {
    group: g,
    update(dt: number) {
      flowTex.offset.y -= dt * 0.35;
      fallTex.offset.y += dt * 0.9;
    },
  };
}
