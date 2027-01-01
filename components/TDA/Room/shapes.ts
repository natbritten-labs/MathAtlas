import * as THREE from 'three';

/** Meshes of the water garden, in units that their shaders stretch */

function build(attributes: Record<string, [number[], number]>, index: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, [data, width]] of Object.entries(attributes)) g.setAttribute(name, new THREE.Float32BufferAttribute(data, width));
  g.setIndex(index);
  return g;
}

/** Joins rows of points, each with the same number, into a sheet */
function sheet(index: number[], start: number, rows: number, across: number) {
  for (let j = 0; j + 1 < rows; j++) {
    for (let i = 0; i + 1 < across; i++) {
      const a = start + j * across + i;
      index.push(a, a + across, a + 1, a + 1, a + across, a + across + 1);
    }
  }
}

/**
 * A round leaf. `aRing` is how far out, how high up the rim (0 to 1), how far in from the rim’s outer face, and whether this is the outer face.
 * The rim leans inwards, so that from above nothing of it reaches outside the true disc.
 */
export function leafShape(): THREE.BufferGeometry {
  const rings: [number, number, number, number][] = [
    [0, 0, 0, 0], [0.12, 0, 0, 0], [0.34, 0, 0, 0], [0.58, 0, 0, 0], [0.76, 0, 0, 0], [0.84, 0, 0, 0],
    [0.9, 0.18, 0.055, 0], [0.9, 0.6, 0.035, 0], [1, 0.95, 0.022, 0], [1, 1, 0.01, 0], [1, 1, 0, 1], [1, 0.5, 0, 1], [1, 0, 0, 1],
  ];
  const around = 72;
  const position: number[] = [];
  const ring: number[] = [];
  const index: number[] = [];
  for (const r of rings) {
    for (let k = 0; k <= around; k++) {
      const a = (k / around) * 2 * Math.PI;
      position.push(Math.cos(a), 0, Math.sin(a));
      ring.push(...r);
    }
  }
  sheet(index, 0, rings.length, around + 1);
  return build({ position: [position, 3], aRing: [ring, 4] }, index);
}

/** A water lily. `aPetal` is across (−1 to 1), along (0 to 1), which way it points, and its whorl; whorl 9 is the stamens. */
export function flowerShape(fine: boolean): THREE.BufferGeometry {
  const petal: number[] = [];
  const index: number[] = [];
  const add = (whorl: number, turn: number, rows: number, across: number) => {
    const start = petal.length / 4;
    for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) petal.push((i / (across - 1)) * 2 - 1, j / (rows - 1), turn, whorl);
    sheet(index, start, rows, across);
  };
  const counts = fine ? [8, 8, 7, 6] : [5, 5];
  counts.forEach((n, whorl) => {
    for (let k = 0; k < n; k++) add(whorl, ((k + (whorl % 2) * 0.5) / n) * 2 * Math.PI + whorl * 0.13 + 0.16 * Math.sin(k * 5.3 + whorl), fine ? 11 : 9, fine ? 7 : 5);
  });
  if (fine) for (let k = 0; k < 26; k++) add(9, k * 2.39996, 3, 2);
  return build({ position: [petal.flatMap((_, i) => (i % 4 === 0 ? [0, 0, 0] : [])), 3], aPetal: [petal, 4] }, index);
}

/** A carp that swims towards −z, one unit from nose to the root of its tail. `aSkin` is along, around, and 0 for the body or 1 for a fin. */
export function carpShape(): THREE.BufferGeometry {
  const stations = [
    [0, 0.014], [0.02, 0.040], [0.06, 0.062], [0.12, 0.080], [0.2, 0.102], [0.3, 0.116], [0.42, 0.117], [0.55, 0.103], [0.68, 0.082], [0.8, 0.059], [0.9, 0.042], [1, 0.030],
  ];
  const around = 14;
  const position: number[] = [];
  const skin: number[] = [];
  const index: number[] = [];
  for (const [s, w] of stations) {
    for (let k = 0; k <= around; k++) {
      const a = (k / around) * 2 * Math.PI;
      position.push(Math.sin(a) * w, Math.cos(a) * w * 1.15, s);
      skin.push(s, a, 0);
    }
  }
  sheet(index, 0, stations.length, around + 1);
  /** A fan of a fin: from a root out to an edge given as points */
  const fin = (root: [number, number, number], edge: [number, number, number][]) => {
    const start = position.length / 3;
    position.push(...root);
    skin.push(0, 0.5, 1);
    edge.forEach((p, i) => { position.push(...p); skin.push(1, i / (edge.length - 1), 1); });
    for (let i = 0; i + 1 < edge.length; i++) index.push(start, start + 1 + i, start + 2 + i);
  };
  for (const side of [-1, 1]) {
    fin([0.075 * side, -0.02, 0.22], [[0.13 * side, -0.01, 0.2], [0.2 * side, -0.02, 0.24], [0.225 * side, -0.03, 0.30], [0.20 * side, -0.035, 0.355], [0.14 * side, -0.03, 0.375], [0.085 * side, -0.03, 0.34]]);
    fin([0.07 * side, -0.05, 0.56], [[0.10 * side, -0.05, 0.56], [0.135 * side, -0.06, 0.61], [0.125 * side, -0.06, 0.66], [0.07 * side, -0.06, 0.66]]);
  }
  // The tail is upright in life. Here it leans, as it does in the stroke, so that it can be seen from above.
  fin([0, 0, 0.95], [[-0.02, 0.05, 1.03], [-0.07, 0.11, 1.17], [-0.105, 0.14, 1.31], [-0.055, 0.07, 1.25], [0.0, 0.0, 1.19], [0.05, -0.06, 1.25], [0.095, -0.12, 1.30], [0.065, -0.1, 1.16], [0.02, -0.05, 1.03]]);
  fin([0, 0.11, 0.34], [[0, 0.118, 0.34], [0.012, 0.165, 0.43], [0.016, 0.15, 0.55], [0.01, 0.085, 0.70]]);
  return build({ position: [position, 3], aSkin: [skin, 3] }, index);
}

/** Copies of a shape, each with its own numbers */
export function copies(shape: THREE.BufferGeometry, most: number, widths: Record<string, number>) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = shape.index;
  for (const [name, a] of Object.entries(shape.attributes)) geometry.setAttribute(name, a);
  const sets = Object.fromEntries(Object.entries(widths).map(([name, width]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(most * width), width).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return [name, a];
  }));
  geometry.instanceCount = 0;
  return { geometry, sets };
}
