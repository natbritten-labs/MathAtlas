import * as THREE from 'three';

export type Three = [number, number, number];
const THREADS = 14;
const JOINTS = 40;
const BEADS = 40;

/** Fine lines and points of light, written afresh for every picture */
export function createLights(threadMaterial: THREE.Material, beadMaterial: THREE.Material) {
  const flexible = (n: number, each: number) => new THREE.BufferAttribute(new Float32Array(n * each), each).setUsage(THREE.DynamicDrawUsage);
  const lines = new THREE.BufferGeometry();
  const corners = 2 * THREADS * JOINTS;
  const [at, next, side, light] = [flexible(corners, 3), flexible(corners, 3), flexible(corners, 1), flexible(corners, 3)];
  lines.setAttribute('position', at);
  lines.setAttribute('aNext', next);
  lines.setAttribute('aSide', side);
  lines.setAttribute('aLight', light);
  lines.setIndex(Array.from({ length: THREADS }, (_, t) => Array.from({ length: JOINTS - 1 }, (_, j) => {
    const i = 2 * (t * JOINTS + j);
    return [i, i + 1, i + 2, i + 2, i + 1, i + 3];
  })).flat(2));
  const points = new THREE.BufferGeometry();
  const [spot, glow] = [flexible(BEADS, 3), flexible(BEADS, 4)];
  points.setAttribute('position', spot);
  points.setAttribute('aGlow', glow);
  const meshes = [new THREE.Mesh(lines, threadMaterial), new THREE.Points(points, beadMaterial)];
  for (const m of meshes) { m.frustumCulled = false; m.renderOrder = 5; }
  let threads = 0;
  let beads = 0;
  return {
    meshes,
    begin() { threads = beads = 0; },
    /** A line through the points path(0) to path(shown), with a light of this colour and power */
    thread(path: (t: number) => Three, colour: Three, power: number, shown = 1, fade: (t: number) => number = () => 1) {
      if (threads >= THREADS || power < 0.004 || shown <= 0) return;
      let here = path(0);
      for (let j = 0; j < JOINTS; j++) {
        const t = (shown * j) / (JOINTS - 1);
        const ahead = path((shown * (j + 1)) / (JOINTS - 1));
        for (const s of [0, 1]) {
          const i = 2 * (threads * JOINTS + j) + s;
          at.setXYZ(i, ...here);
          next.setXYZ(i, ...ahead);
          side.setX(i, 2 * s - 1);
          const p = power * fade(t);
          light.setXYZ(i, colour[0] * p, colour[1] * p, colour[2] * p);
        }
        here = ahead;
      }
      threads++;
    },
    bead(p: Three, colour: Three, power: number, wide: number) {
      if (beads >= BEADS || power < 0.004) return;
      spot.setXYZ(beads, ...p);
      glow.setXYZW(beads++, colour[0] * power, colour[1] * power, colour[2] * power, wide);
    },
    end() {
      lines.setDrawRange(0, threads * (JOINTS - 1) * 6);
      points.setDrawRange(0, beads);
      for (const a of [at, next, side, light, spot, glow]) a.needsUpdate = true;
    },
  };
}
