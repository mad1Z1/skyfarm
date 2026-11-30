import * as THREE from 'three';
import { C, mat } from './materials';
import { box, mesh } from './utils';

const W = 4.2; // ширина по X
const D = 3.0; // глубина по Z
const BASE = 0.35; // высота фундамента
const TOP = BASE + 2.3; // верх стен
const PITCH = 0.7; // наклон крыши (рад)

export const CHIMNEY_TOP = new THREE.Vector3(-1.3, TOP + 2.45, -0.7);

/** Окно со светящимся стеклом и рамой. Смотрит в +Z. */
function windowFrame(w: number, h: number): THREE.Group {
  const g = new THREE.Group();
  const glow = mat(C.window, { emissive: 0xffb43c, emissiveIntensity: 0.9 });
  const frame = mat(C.woodDark);
  g.add(box(w, h, 0.06, glow));
  const t = 0.1;
  g.add(box(w + t * 2, t, 0.12, frame, 0, h / 2 + t / 2, 0.02));
  g.add(box(w + t * 2, t, 0.12, frame, 0, -h / 2 - t / 2, 0.02));
  g.add(box(t, h, 0.12, frame, -w / 2 - t / 2, 0, 0.02));
  g.add(box(t, h, 0.12, frame, w / 2 + t / 2, 0, 0.02));
  g.add(box(0.06, h, 0.1, frame, 0, 0, 0.03));
  g.add(box(w, 0.06, 0.1, frame, 0, 0, 0.03));
  return g;
}

function flowerBox(w: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(w, 0.25, 0.3, mat(C.woodDark)));
  const petal = new THREE.IcosahedronGeometry(0.1, 0);
  const leaf = new THREE.IcosahedronGeometry(0.12, 0);
  const n = Math.round(w / 0.22);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.12 + (i * (w - 0.24)) / (n - 1);
    g.add(mesh(leaf, mat(C.leaf, { flat: true }), x, 0.17, 0.02));
    if (i % 2 === 0) g.add(mesh(petal, mat(i % 4 ? C.white : C.pink, { flat: true }), x, 0.27, 0.06));
  }
  return g;
}

export function createHouse(): THREE.Group {
  const g = new THREE.Group();
  const timber = mat(C.woodDark);

  // Фундамент и стены
  g.add(box(W + 0.3, BASE, D + 0.3, mat(C.stone, { flat: true }), 0, BASE / 2, 0));
  g.add(box(W, TOP - BASE, D, mat(C.cream), 0, (BASE + TOP) / 2, 0));

  // Балки фахверка
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) g.add(box(0.22, TOP - BASE, 0.22, timber, (sx * W) / 2, (BASE + TOP) / 2, (sz * D) / 2));
  g.add(box(W + 0.2, 0.2, 0.2, timber, 0, TOP, D / 2 + 0.02));
  g.add(box(W + 0.2, 0.2, 0.2, timber, 0, TOP, -D / 2 - 0.02));
  g.add(box(0.2, 0.2, D + 0.2, timber, W / 2 + 0.02, TOP, 0));
  g.add(box(0.2, 0.2, D + 0.2, timber, -W / 2 - 0.02, TOP, 0));
  g.add(box(W, 0.14, 0.14, timber, 0, BASE + 0.12, D / 2 + 0.03));
  // диагональные укосины на фасаде
  for (const sx of [-1, 1]) {
    const b = box(0.14, 1.2, 0.12, timber, sx * 1.75, BASE + 0.75, D / 2 + 0.04);
    b.rotation.z = sx * 0.55;
    g.add(b);
  }

  // Фронтон: треугольная призма над стенами
  const rise = (D / 2) * Math.tan(PITCH);
  const tri = new THREE.Shape();
  tri.moveTo(-D / 2, 0);
  tri.lineTo(D / 2, 0);
  tri.lineTo(0, rise);
  tri.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(tri, { depth: W, bevelEnabled: false });
  gableGeo.translate(0, 0, -W / 2);
  gableGeo.rotateY(Math.PI / 2);
  g.add(mesh(gableGeo, mat(C.cream), 0, TOP, 0));
  // окошко во фронтоне (сторона +X видна камере)
  const gw = windowFrame(0.5, 0.5);
  gw.rotation.y = Math.PI / 2;
  gw.position.set(W / 2 + 0.04, TOP + 0.5, 0);
  g.add(gw);

  // Крыша: два ската + полоски «черепицы» + конёк
  const over = D / 2 + 0.5;
  const roofRise = over * Math.tan(PITCH);
  const L = over / Math.cos(PITCH) + 0.15;
  const ridgeY = TOP + roofRise;
  const th = 0.26;
  for (const s of [1, -1]) {
    const rot = s * PITCH;
    const nrm = new THREE.Vector3(0, Math.cos(PITCH), s * Math.sin(PITCH));
    const slab = box(W + 0.8, th, L, mat(C.roof), 0, ridgeY - roofRise / 2 + nrm.y * th * 0.5 - 0.06, (s * over) / 2 + nrm.z * th * 0.5);
    slab.rotation.x = rot;
    g.add(slab);
    for (let k = 1; k <= 4; k++) {
      const f = k / 4.6;
      const strip = box(
        W + 0.85,
        0.09,
        0.16,
        mat(C.roofDark),
        0,
        ridgeY - roofRise * f + nrm.y * (th + 0.02) - 0.06,
        s * over * f + nrm.z * (th + 0.02),
      );
      strip.rotation.x = rot;
      g.add(strip);
    }
  }
  const ridge = mesh(new THREE.CylinderGeometry(0.2, 0.2, W + 0.9, 10), mat(C.roofDark), 0, ridgeY + 0.2, 0);
  ridge.rotation.z = Math.PI / 2;
  g.add(ridge);

  // Труба
  const stone = mat(C.stone, { flat: true });
  g.add(box(0.8, 2.9, 0.8, stone, CHIMNEY_TOP.x, TOP + 1.0, CHIMNEY_TOP.z));
  g.add(box(1.0, 0.18, 1.0, mat(C.stoneDark, { flat: true }), CHIMNEY_TOP.x, TOP + 2.45, CHIMNEY_TOP.z));
  g.add(box(0.3, 0.2, 0.06, mat(C.stoneDark, { flat: true }), CHIMNEY_TOP.x - 0.15, TOP + 1.9, CHIMNEY_TOP.z + 0.42));
  g.add(box(0.26, 0.18, 0.06, mat(C.stoneDark, { flat: true }), CHIMNEY_TOP.x + 0.18, TOP + 1.55, CHIMNEY_TOP.z + 0.42));

  // Дверь с аркой
  const doorX = 0.35;
  const doorZ = D / 2 + 0.05;
  const doorMat = mat(C.wood);
  g.add(box(1.15, 1.45, 0.08, timber, doorX, BASE + 0.72, doorZ - 0.01));
  g.add(box(0.95, 1.35, 0.1, doorMat, doorX, BASE + 0.68, doorZ));
  const archGeo = new THREE.CylinderGeometry(0.475, 0.475, 0.1, 14, 1, false, -Math.PI / 2, Math.PI);
  const arch = mesh(archGeo, doorMat, doorX, BASE + 1.35, doorZ);
  arch.rotation.x = -Math.PI / 2;
  g.add(arch);
  const archFrame = mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 14, 1, false, -Math.PI / 2, Math.PI), timber, doorX, BASE + 1.35, doorZ - 0.01);
  archFrame.rotation.x = -Math.PI / 2;
  g.add(archFrame);
  for (const dx of [-0.24, 0, 0.24]) g.add(box(0.04, 1.3, 0.04, timber, doorX + dx, BASE + 0.7, doorZ + 0.06));
  g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(C.yellow), doorX + 0.32, BASE + 0.75, doorZ + 0.09));

  // Ступеньки
  g.add(box(1.5, 0.18, 0.5, stone, doorX, 0.09, D / 2 + 0.4));
  g.add(box(1.3, 0.18, 0.35, stone, doorX, 0.27, D / 2 + 0.25));

  // Окна на фасаде и цветочный ящик
  const w1 = windowFrame(0.75, 0.75);
  w1.position.set(-1.25, BASE + 1.25, D / 2 + 0.04);
  g.add(w1);
  const fb = flowerBox(1.05);
  fb.position.set(-1.25, BASE + 0.62, D / 2 + 0.18);
  g.add(fb);
  // боковое окно (+X)
  const w2 = windowFrame(0.7, 0.7);
  w2.rotation.y = Math.PI / 2;
  w2.position.set(W / 2 + 0.04, BASE + 1.25, 0.2);
  g.add(w2);
  const fb2 = flowerBox(0.95);
  fb2.rotation.y = Math.PI / 2;
  fb2.position.set(W / 2 + 0.18, BASE + 0.65, 0.2);
  g.add(fb2);

  // Фонарь на кронштейне
  g.add(box(0.7, 0.08, 0.08, timber, -W / 2 - 0.3, TOP - 0.25, D / 2 - 0.1));
  g.add(box(0.04, 0.25, 0.04, timber, -W / 2 - 0.55, TOP - 0.4, D / 2 - 0.1));
  g.add(box(0.26, 0.34, 0.26, mat(C.window, { emissive: 0xffa53c, emissiveIntensity: 1.2 }), -W / 2 - 0.55, TOP - 0.68, D / 2 - 0.1));
  const lampCap = mesh(new THREE.ConeGeometry(0.24, 0.2, 4), timber, -W / 2 - 0.55, TOP - 0.42, D / 2 - 0.1);
  lampCap.rotation.y = Math.PI / 4;
  g.add(lampCap);
  g.add(box(0.3, 0.05, 0.3, timber, -W / 2 - 0.55, TOP - 0.86, D / 2 - 0.1));

  return g;
}

/** Дымок из трубы: несколько пухлых шариков, которые поднимаются и тают. */
export function createSmoke(origin: THREE.Vector3) {
  const group = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(0.3, 1);
  const puffs: THREE.Mesh[] = [];
  const N = 5;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 1, depthWrite: false }),
    );
    puffs.push(m);
    group.add(m);
  }
  return {
    group,
    update(t: number) {
      puffs.forEach((p, i) => {
        const k = (t * 0.22 + i / N) % 1;
        p.position.set(origin.x + k * 0.9 + Math.sin(t + i) * 0.08, origin.y + 0.2 + k * 2.6, origin.z - k * 0.3);
        p.scale.setScalar(0.5 + k * 1.3);
        (p.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - k) * Math.min(1, k * 6);
      });
    },
  };
}
