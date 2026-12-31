import * as THREE from 'three';

/** Rows and columns of each part of the plant */
interface Detail { petal: [number, number]; stem: [number, number]; leaf: [number, number]; leaves: number; heart: boolean }
/** For the one flower that is being sold, which may fill half the picture */
export const HERO: Detail = { petal: [30, 40], stem: [16, 16], leaf: [10, 30], leaves: 3, heart: true };
export const CLOSE: Detail = { petal: [14, 18], stem: [10, 10], leaf: [4, 14], leaves: 3, heart: true };
export const MIDDLE: Detail = { petal: [8, 11], stem: [5, 5], leaf: [2, 7], leaves: 3, heart: false };
export const DISTANT: Detail = { petal: [4, 6], stem: [3, 2], leaf: [2, 4], leaves: 2, heart: false };

/** A sheet for every petal, leaf and stem. The vertex shader bends them into a plant: x and y say where on the sheet, z says which part. */
function plant({ petal, stem, leaf, leaves, heart }: Detail): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const index: number[] = [];
  const sheet = (part: number, [across, along]: [number, number]) => {
    const first = at.length / 3;
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) at.push((2 * i) / across - 1, j / along, part);
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
      const p = first + j * (across + 1) + i;
      index.push(p, p + 1, p + across + 1, p + 1, p + across + 2, p + across + 1);
    }
  };
  for (let i = 0; i < 6; i++) sheet(i, petal);
  sheet(6, stem);
  for (let i = 0; i < leaves; i++) sheet(7 + i, leaf);
  if (heart) for (let i = 0; i < 7; i++) sheet(10 + i, [6, 5]);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

export interface Tulip {
  x: number;
  z: number;
  /** Height of the soil or water it stands in, and of the middle of its flower */
  foot: number;
  head: number;
  turn: number;
  /** 0 is a bud, 1 wide open */
  open: number;
  size: number;
  seed: number;
  /** Which painting its petals have */
  paint: number;
  ruffle: number;
  point: number;
  leanX: number;
  leanZ: number;
  /** Height of the flowers around it, which take its light */
  crowd: number;
  bright: number;
}

const FIGURES = 15;

/** Plants that are listed anew for every picture */
export class Bunch {
  readonly geometry: THREE.InstancedBufferGeometry;
  private readonly buffer: THREE.InstancedInterleavedBuffer;
  count = 0;
  constructor(detail: Detail, readonly room: number) {
    this.geometry = plant(detail);
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(room * FIGURES), FIGURES).setUsage(THREE.DynamicDrawUsage);
    for (const [name, size, from] of [['aSpot', 4, 0], ['aForm', 4, 4], ['aLook', 4, 8], ['aLean', 3, 12]] as const) {
      this.geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, size, from));
    }
  }
  add(t: Tulip) {
    if (this.count >= this.room) return;
    const a = this.buffer.array;
    let i = this.count++ * FIGURES;
    a[i++] = t.x; a[i++] = t.foot; a[i++] = t.z; a[i++] = t.turn;
    a[i++] = t.head; a[i++] = t.open; a[i++] = t.size; a[i++] = t.seed;
    a[i++] = t.paint; a[i++] = t.ruffle; a[i++] = t.point; a[i++] = t.bright;
    a[i++] = t.leanX; a[i++] = t.leanZ; a[i] = t.crowd;
  }
  send() {
    this.geometry.instanceCount = this.count;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.count * FIGURES);
    this.buffer.needsUpdate = true;
  }
}
