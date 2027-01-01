import * as THREE from 'three';

const geometry = (data: Record<string, [number[], number]>, index: number[]) => {
  const g = new THREE.BufferGeometry();
  for (const [name, [list, size]] of Object.entries(data)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(index);
  return g;
};

/** One neck: a tube (part 0) with soft fins down its back (1) and a few leaves (2). The shader bends it. */
export function neckShape(rings: number, sides: number, leaves: number, fins: number): THREE.BufferGeometry {
  const position: number[] = [], part: number[] = [], index: number[] = [];
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= sides; k++) {
    position.push(k / sides, i / rings, 0);
    part.push(0, 0, 0);
    if (i && k) { const o = i * (sides + 1) + k; index.push(o, o - 1, o - sides - 2, o, o - sides - 2, o - sides - 1); }
  }
  for (let f = 0; f < fins; f++) {
    const o = part.length / 3, t = 0.06 + (0.86 * f) / fins;
    position.push(0, t, 0, 0, t + 0.9 / fins, 0, 1, t + 1.25 / fins, 0);
    part.push(1, 0, 0, 1, 1, 0, 1, 0.5, 1);
    index.push(o, o + 1, o + 2);
  }
  for (let l = 0; l < leaves; l++) {
    const o = part.length / 3, t = 0.22 + (0.6 * (l + 0.3)) / leaves, turn = l * 2.4;
    for (let i = 0; i <= 4; i++) for (let j = -1; j <= 1; j++) {
      position.push(turn, t, i / 4);
      part.push(2, j, i / 4);
      if (i && j > -1) { const q = o + i * 3 + j + 1; index.push(q, q - 1, q - 4, q, q - 4, q - 3); }
    }
  }
  return geometry({ position: [position, 3], aPart: [part, 3] }, index);
}

/** A flower with a small face in its middle. Petals are (across, along, ring) and bent by the shader, the rest is solid. */
export function flowerShape(fine: boolean): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], part: number[] = [], index: number[] = [];
  // Ring 3 is the green cup behind the petals, and ring 2 the fringe round the face
  const rings = fine ? [[11, 7, 6], [9, 6, 6], [26, 1, 3], [7, 2, 4]] : [[9, 3, 4], [7, 2, 4], [12, 1, 2], [5, 1, 2]];
  rings.forEach(([many, wide, long], ring) => {
    for (let n = 0; n < many; n++) {
      const o = position.length / 3;
      for (let i = 0; i <= long; i++) for (let j = 0; j <= wide; j++) {
        position.push((2 * j) / wide - 1, i / long, ring);
        normal.push(0, 0, 1);
        part.push(0, ((n + ring * 0.5) / many) * 2 * Math.PI, n);
        if (i && j) { const q = o + i * (wide + 1) + j; index.push(q, q - 1, q - wide - 2, q, q - wide - 2, q - wide - 1); }
      }
    }
  });
  const ball = (which: number, rows: number, sides: number, place: (x: number, y: number, z: number) => [number, number, number]) => {
    const o = position.length / 3;
    const at = (i: number, j: number) => {
      const a = (i / rows) * Math.PI, b = (j / sides) * 2 * Math.PI;
      return new THREE.Vector3(...place(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)));
    };
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) {
      const p = at(i, j);
      const e = 0.02;
      const across = at(Math.min(rows - 0.02, Math.max(0.02, i)), j + e).sub(at(Math.min(rows - 0.02, Math.max(0.02, i)), j - e));
      const along = at(Math.min(rows, i + e), j).sub(at(Math.max(0, i - e), j));
      const n = along.cross(across).normalize();
      position.push(p.x, p.y, p.z);
      normal.push(n.x, n.y, n.z);
      part.push(which, j / sides, i / rows);
      if (i && j) { const q = o + i * (sides + 1) + j; index.push(q, q - 1, q - sides - 2, q, q - sides - 2, q - sides - 1); }
    }
  };
  // A short, broad muzzle, higher at the brow, with full cheeks
  ball(1, fine ? 22 : 9, fine ? 28 : 12, (x, y, z) => {
    const front = Math.max(0, z);
    const snout = front ** 2;
    const wide = 0.335 * (1 - 0.30 * snout) * (1 + 0.10 * Math.max(0, -y) * front);
    return [x * wide, y * 0.285 * (1 - 0.20 * snout) - 0.055 * snout + 0.02, z > 0 ? z * 0.44 : z * 0.2];
  });
  for (const s of [-1, 1]) {
    ball(s < 0 ? 2 : 3, fine ? 14 : 6, fine ? 18 : 9, (x, y, z) => [s * 0.172 + x * 0.116, 0.112 + y * 0.124, 0.235 + z * 0.116]);
  }
  return geometry({ position: [position, 3], normal: [normal, 3], aPart: [part, 3] }, index);
}

/** One loose petal, curled a little */
export function petalShape(): THREE.BufferGeometry {
  const position: number[] = [], index: number[] = [];
  for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) {
    position.push(j - 1, i / 3, 0);
    if (i && j) { const q = i * 3 + j; index.push(q, q - 1, q - 4, q, q - 4, q - 3); }
  }
  return geometry({ position: [position, 3] }, index);
}
