import * as THREE from 'three';

/** Floats per slice in each of the five instanced attributes */
const WIDTH = 4;

/**
 * The surface of any slice, as rows of points round the axis. The vertex
 * shader puts every row at its height and radius, so one shape serves discs,
 * rings, curved slices of the sphere and the two cones.
 * `position` holds (cos, sin, how far along the part), `aPart` says which part.
 */
export function createSlabs(round: number, rows: number, most: number) {
  const parts = [rows, 2, Math.max(2, rows >> 1), 2, 2, 2, 2, 2];
  const [points, part, index]: [number[], number[], number[]] = [[], [], []];
  parts.forEach((count, which) => {
    const first = part.length;
    for (let j = 0; j < count; j++) for (let i = 0; i <= round; i++) {
      const a = (2 * Math.PI * i) / round;
      points.push(Math.cos(a), Math.sin(a), j / (count - 1));
      part.push(which);
    }
    for (let j = 0; j + 1 < count; j++) for (let i = 0; i < round; i++) {
      const at = first + j * (round + 1) + i;
      index.push(at, at + 1, at + round + 1, at + 1, at + round + 2, at + round + 1);
    }
  });
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  geometry.setIndex(index);
  const sheet = (name: string) => {
    const attribute = new THREE.InstancedBufferAttribute(new Float32Array(most * WIDTH), WIDTH);
    attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
    return attribute;
  };
  const sheets = [sheet('iPlace'), sheet('iCut'), sheet('iState'), sheet('iNear'), sheet('iTurn')];
  return {
    geometry,
    /** Hand over the slices of this moment */
    fill(slabs: readonly Slab[]) {
      slabs.forEach((s, i) => {
        sheets[0].setXYZW(i, s.x, s.y, s.z, s.cone ? 1 : 0);
        sheets[1].setXYZW(i, s.h, s.half, s.q, s.open);
        sheets[2].setXYZW(i, s.curved, s.bevel, s.lit, 0);
        sheets[3].setXYZW(i, s.above, s.below, s.edgeAbove, s.edgeBelow);
        sheets[4].setXYZW(i, s.lean, s.bank, s.turned, 0);
      });
      geometry.instanceCount = slabs.length;
      sheets.forEach((a) => { a.needsUpdate = true; });
    },
  };
}

export interface Slab {
  /** Where its middle is in the hall */
  x: number; y: number; z: number;
  /** Its middle height in the uncut block, half its thickness, and the height that sets its radius */
  h: number; half: number; q: number;
  /** From 0, a disc, to 1, a ring of the bored cylinder */
  open: number;
  /** 1 for sides that follow the solid, 0 for straight ones */
  curved: number;
  /** How far its edges are eased, from 0 to 1 */
  bevel: number;
  /** Turned towards the eye, and to the side, in radians */
  lean: number; bank: number;
  /** From 0 to 1, how far its veins have become those of the place where it lies turned over */
  turned: number;
  /** Extra light, for the slices picked out */
  lit: number;
  cone: boolean;
  /** Free space above and below it, and how wide its neighbours there are */
  above: number; below: number; edgeAbove: number; edgeBelow: number;
}
