import * as THREE from 'three';
import { KINDS, slotsOf, STEP, THICK } from './piles';

/** The outline of a coin from the middle of its face to the middle of its back: radius, height, and the slope there */
const NEAR: [number, number, number, number][] = [
  [0, 0.40, 0, 1], [0.438, 0.40, 0, 1],
  [0.438, 0.40, -0.75, 0.66], [0.448, 0.50, -0.35, 0.94],
  [0.448, 0.50, 0, 1], [0.482, 0.50, 0.2, 0.98],
  [0.482, 0.50, 0.55, 0.83], [0.5, 0.36, 0.95, 0.3],
  [0.5, 0.36, 1, 0], [0.5, -0.36, 1, 0],
  [0.5, -0.36, 0.95, -0.3], [0.482, -0.5, 0.55, -0.83],
  [0.482, -0.5, 0, -1], [0, -0.5, 0, -1],
];
const FAR: [number, number, number, number][] = [
  [0, 0.5, 0, 1], [0.488, 0.5, 0, 1],
  [0.488, 0.5, 0.6, 0.8], [0.5, 0.36, 0.95, 0.3],
  [0.5, 0.36, 1, 0], [0.5, -0.5, 1, 0],
  [0.5, -0.5, 0, -1], [0, -0.5, 0, -1],
];

/** A disc of unit width and unit thickness, turned on a lathe */
function lathe(outline: typeof NEAR, around: number): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < outline.length; k += 2) {
    const first = at.length / 3;
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * 2 * Math.PI;
      for (const [r, y, nr, ny] of [outline[k], outline[k + 1]]) {
        at.push(r * Math.cos(a), y, r * Math.sin(a));
        normal.push(nr * Math.cos(a), ny, nr * Math.sin(a));
      }
    }
    for (let i = 0; i < around; i++) {
      const p = first + 2 * i;
      if (outline[k][0] > 0) index.push(p, p + 2, p + 1);
      if (outline[k + 1][0] > 0) index.push(p + 1, p + 2, p + 3);
    }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

const FIGURES = 15;

/** A list of coins that is written anew for every picture */
export class CoinList {
  readonly geometry: THREE.InstancedBufferGeometry;
  private readonly buffer: THREE.InstancedInterleavedBuffer;
  count = 0;
  constructor(fine: boolean, around: number, private readonly room: number) {
    this.geometry = lathe(fine ? NEAR : FAR, around);
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(room * FIGURES), FIGURES).setUsage(THREE.DynamicDrawUsage);
    for (const [name, size, from] of [['aPlace', 4, 0], ['aTurn', 4, 4], ['aShape', 4, 8], ['aAway', 3, 12]] as const) {
      this.geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, size, from));
    }
  }
  add(coin: Float32Array) {
    if (this.count >= this.room) return;
    this.buffer.array.set(coin, this.count++ * FIGURES);
  }
  send() {
    this.geometry.instanceCount = this.count;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, this.count * FIGURES);
    this.buffer.needsUpdate = true;
  }
}

export interface Pile { x: number; z: number; turn: number; kind: number; coins: number; bright: number; person: number }

const coin = new Float32Array(FIGURES);
/** How far a leaning coin's foot is from the stack */
const FOOT = 0.47;

/** Every coin of one pile, the last of them a little paler and only as thick as the part of a coin that is left over */
export function layPile(pile: Pile, add: (coin: Float32Array) => void) {
  const slots = slotsOf(pile.kind % KINDS);
  const whole = Math.floor(Math.max(0, pile.coins) + 1e-6);
  const part = Math.max(0, pile.coins - whole);
  const [cos, sin] = [Math.cos(pile.turn), Math.sin(pile.turn)];
  const total = whole + (part > 1e-4 ? 1 : 0);
  const last = slots[Math.max(0, whole - 1)];
  const brim = last.level + STEP * last.ring;
  let middle = 0;
  for (let k = 0; k < total; k++) {
    const slot = slots[k];
    const partial = k === whole;
    const thick = partial ? part * THICK : THICK;
    const chance = ((pile.person * 37 + k * 61) % 997) / 997 + k * 0.00031;
    let { x } = slot;
    let y = slot.level * THICK + thick / 2;
    let tilt = 0;
    if (slot.leans) {
      tilt = Math.min(Math.atan2(middle * THICK, FOOT), 1.08);
      x = 0.5 + FOOT - 0.5 * Math.cos(tilt) + 0.5 * thick * Math.sin(tilt);
      y = 0.5 * Math.sin(tilt) + 0.5 * thick * Math.cos(tilt);
    } else if (slot.ring === 0 && slot.x * slot.x < 0.5) middle++;
    coin[0] = pile.x + x * cos + slot.z * sin;
    coin[1] = y;
    coin[2] = pile.z - x * sin + slot.z * cos;
    // The very smallest amounts are drawn as small bits, or they would look like whole coins from above
    coin[3] = partial ? 0.93 * Math.min(1, Math.cbrt(part / 0.06)) : 1 - 0.018 * chance;
    const spin = pile.turn + (tilt ? 0 : chance * 40);
    const [c1, s1] = [Math.cos(spin / 2), Math.sin(spin / 2)];
    const [c2, s2] = [Math.cos(-tilt / 2), Math.sin(-tilt / 2)];
    coin[4] = s1 * s2;
    coin[5] = s1 * c2;
    coin[6] = c1 * s2;
    coin[7] = c1 * c2;
    coin[8] = thick;
    coin[9] = partial ? 1 : 0;
    coin[10] = chance;
    coin[11] = Math.min(1, Math.max(0, (brim - STEP * (slot.ring + 1) - slot.level) / 14 + 0.3));
    coin[12] = slot.ring ? slot.x * cos + slot.z * sin : 0;
    coin[13] = slot.ring ? -slot.x * sin + slot.z * cos : 0;
    coin[14] = pile.bright;
    add(coin);
  }
}

/** Where the next coin will go: the place on top of the pile */
export function topOf(pile: Pile, out: THREE.Vector3): THREE.Vector3 {
  const slot = slotsOf(pile.kind % KINDS)[Math.floor(Math.max(0, pile.coins) + 1e-6)];
  const [cos, sin] = [Math.cos(pile.turn), Math.sin(pile.turn)];
  return out.set(pile.x + slot.x * cos + slot.z * sin, (slot.level + 0.5) * THICK, pile.z - slot.x * sin + slot.z * cos);
}

/** The height of the highest stack of a pile */
export function heightOf(pile: Pile): number {
  const last = slotsOf(pile.kind % KINDS)[Math.max(0, Math.floor(pile.coins + 1e-6) - 1)];
  return pile.coins < 1 ? 0 : (last.level + STEP * last.ring + 1) * THICK;
}

/** One coin on its own, turned any way */
export function layCoin(at: THREE.Vector3, turn: THREE.Quaternion, amount: number, metal: number, chance: number, add: (coin: Float32Array) => void) {
  const thick = amount * THICK;
  coin.set([at.x, at.y, at.z, amount < 1 ? 0.93 * Math.min(1, Math.cbrt(amount / 0.06)) : 0.99, turn.x, turn.y, turn.z, turn.w, thick, metal, chance, 0, 0, 0, 0]);
  add(coin);
}
