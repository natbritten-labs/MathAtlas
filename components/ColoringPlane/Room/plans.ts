import * as THREE from 'three';
import { fieldAt, hexagons, keyOf, type Planting } from '@/lib/coloring-plane/fields';

/** How wide a field may be made, in steps */
export const SIZES = [0.5, 1.2] as const;
const REACH = 32;

/** Hands the plantings to the graphics card: the one that is there, the one that spreads over it, and the fields planted by hand */
export function createPlans(first: Planting) {
  const spots = new Uint8Array((2 * REACH) ** 2 * 4);
  const painted = new THREE.DataTexture(spots, 2 * REACH, 2 * REACH);
  painted.needsUpdate = true;
  const uniforms = {
    uOld: { value: new THREE.Vector4() }, uNew: { value: new THREE.Vector4() },
    uOldTable: { value: new Int32Array(49) }, uNewTable: { value: new Int32Array(49) },
    uPainted: { value: painted }, uFront: { value: new THREE.Vector3(0, 0, 1e4) }, uFresh: { value: new THREE.Vector3(99, 99, 9) },
  };
  let now = first;
  const write = (planting: Planting, head: THREE.Vector4, table: Int32Array, channel: 0 | 1) => {
    for (let i = channel; i < spots.length; i += 4) spots[i] = 0;
    painted.needsUpdate = true;
    if (planting.kind === 'drifts') { head.set(0, 0, 0, 0); return; }
    head.set(planting.size, planting.across, 0, 0);
    table.fill(0);
    planting.table.forEach((color, i) => { table[i] = color; });
    for (const [key, color] of planting.painted) {
      const [i, j] = key.split(',').map(Number);
      if (Math.abs(i) < REACH && Math.abs(j) < REACH) spots[((j + REACH) * 2 * REACH + i + REACH) * 4 + channel] = color + 1;
    }
  };
  write(first, uniforms.uOld.value, uniforms.uOldTable.value, 0);
  write(first, uniforms.uNew.value, uniforms.uNewTable.value, 1);
  return {
    uniforms,
    get now() { return now; },
    /** Whether the new flowers have still to come up within so far of a place in the world */
    busy(x: number, z: number, within: number) {
      const [front, fresh] = [uniforms.uFront.value, uniforms.uFresh.value];
      return front.z < Math.hypot(x - front.x, z - front.y) + within || fresh.z < 0.8;
    },
    /** Plant the whole country again, outwards from a place in the world */
    spread(to: Planting, x: number, z: number) {
      write(now, uniforms.uOld.value, uniforms.uOldTable.value, 0);
      write(to, uniforms.uNew.value, uniforms.uNewTable.value, 1);
      now = to;
      uniforms.uFront.value.set(x, z, 0);
    },
    /** Change the planting where it stands */
    alter(to: Planting) {
      write(to, uniforms.uNew.value, uniforms.uNewTable.value, 1);
      now = to;
    },
    /** Plant the field at a place in the next color, and say which field and color that is */
    paint(x: number, y: number): { cell: [number, number]; color: number; first: boolean } | null {
      if (now.kind === 'drifts') return null;
      const cell = fieldAt(now.size, x, y);
      const own = hexagons(now.count, now.size);
      const home = own.table[(((cell[1] % own.across) + own.across) % own.across) * own.across + (((cell[0] % own.across) + own.across) % own.across)];
      const key = keyOf(...cell);
      const color = ((now.painted.get(key) ?? home) + 1) % now.count;
      const hands = new Map(now.painted);
      if (color === home) hands.delete(key);
      else hands.set(key, color);
      this.alter({ ...now, painted: hands });
      uniforms.uFresh.value.set(cell[0], cell[1], 0);
      return { cell, color, first: color === home };
    },
    step(dt: number, calm: boolean) {
      const front = uniforms.uFront.value;
      // It starts slowly, one field after the other, and then runs to the horizon
      if (front.z < 9000) front.z = calm ? 1e4 : front.z + dt * (14 + front.z * 0.95);
      if (front.z > 2500) front.z = 1e4;
      uniforms.uFresh.value.z = calm ? 9 : uniforms.uFresh.value.z + dt * 1.1;
    },
    dispose() { painted.dispose(); },
  };
}
