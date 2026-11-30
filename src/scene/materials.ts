import * as THREE from 'three';

/** Палитра игры — все цвета в одном месте, чтобы легко подкручивать стиль. */
export const C = {
  grass: 0x7fd23c,
  grassDark: 0x5db52e,
  dirtTop: 0xb07443,
  rock: 0x9c6a45,
  rockDark: 0x7a4f33,
  soil: 0x5a3a24,
  soilDark: 0x462c1a,
  wood: 0xb8773f,
  woodLight: 0xd49a5c,
  woodDark: 0x7d4a24,
  cream: 0xf5e6c8,
  roof: 0xe0483c,
  roofDark: 0xb7352c,
  stone: 0xc2bdb3,
  stoneDark: 0x9d978d,
  leaf: 0x6cc236,
  leafLight: 0x8ad94a,
  leafDark: 0x4e9e2a,
  apple: 0xe8322a,
  carrot: 0xff8a1e,
  tomato: 0xf0402e,
  wheat: 0xf2c344,
  wheatStem: 0xd8b04a,
  white: 0xffffff,
  flowerCenter: 0xffd23f,
  pink: 0xff8fb8,
  yellow: 0xffc93c,
  water: 0x4cb8f5,
  sack: 0xd9bf8c,
  window: 0xffc65a,
} as const;

const cache = new Map<string, THREE.MeshStandardMaterial>();

/**
 * Возвращает общий (закешированный) материал. Одинаковые материалы = меньше
 * переключений на видеокарте и проще склеивать геометрию.
 */
export function mat(
  color: number,
  opts: { flat?: boolean; emissive?: number; emissiveIntensity?: number; rough?: number } = {},
): THREE.MeshStandardMaterial {
  const key = `${color}|${opts.flat ?? false}|${opts.emissive ?? 0}|${opts.emissiveIntensity ?? 0}|${opts.rough ?? 0.85}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.rough ?? 0.85,
      metalness: 0,
      flatShading: opts.flat ?? false,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
    cache.set(key, m);
  }
  return m;
}
