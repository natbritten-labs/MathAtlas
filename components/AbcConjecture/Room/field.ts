import * as THREE from 'three';
import { STEP, type Stone } from './place';
import { FOAM_FRAGMENT, FOAM_VERTEX, ROCK_FRAGMENT, ROCK_VERTEX } from './shaders';

/** A tube of points: x goes once round, y goes from the tip (0) down to the sea floor (1), closer together near the tip */
function tube(round: number, down: number, bunch: number) {
  const g = new THREE.InstancedBufferGeometry();
  const at: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= down; j++) for (let i = 0; i <= round; i++) at.push(i / round, Math.pow(j / down, bunch), 0);
  for (let j = 0; j < down; j++) for (let i = 0; i < round; i++) {
    const k = j * (round + 1) + i;
    index.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** All the rocks, drawn in three grades of detail, and the foam round those that stand in the sea */
export function createField(scene: THREE.Scene, shared: Record<string, THREE.IUniform>, most: number, small: boolean) {
  const GRADES = small
    ? [{ round: 72, down: 130, many: 8, from: 190 }, { round: 26, down: 46, many: 300, from: 34 }, { round: 10, down: 18, many: most, from: 0 }]
    : [{ round: 112, down: 210, many: 12, from: 250 }, { round: 36, down: 60, many: 420, from: 44 }, { round: 12, down: 20, many: most, from: 0 }];
  const rock = new THREE.ShaderMaterial({ vertexShader: ROCK_VERTEX, fragmentShader: ROCK_FRAGMENT, uniforms: shared, side: THREE.DoubleSide });
  const foam = new THREE.ShaderMaterial({ vertexShader: FOAM_VERTEX, fragmentShader: FOAM_FRAGMENT, uniforms: shared, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const buffer = (g: THREE.InstancedBufferGeometry, name: string, size: number, many: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, order: number) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  const grades = GRADES.map(({ round, down, many, from }) => {
    const g = tube(round, down, 2.1);
    return { from, many, g, stone: buffer(g, 'aStone', 4, many), look: buffer(g, 'aLook', 4, many), mesh: add(g, rock, 0) };
  });
  const collar = tube(small ? 36 : 56, 7, 2);
  const foamStone = buffer(collar, 'aStone', 4, most);
  const foamLook = buffer(collar, 'aLook', 4, most);
  const foamSunk = buffer(collar, 'aSunk', 1, most);
  const collars = add(collar, foam, 3);

  const to = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const sorted: { s: Stone; far: number }[] = [];
  return {
    /** Choose what to draw, and how finely: nearest first, so that what they hide costs nothing */
    update(stones: readonly Stone[], camera: THREE.PerspectiveCamera, rows: number, sea: number, under: boolean, chosen: Stone | null, clock: number) {
      camera.getWorldDirection(ahead);
      const wide = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(1, camera.aspect)) + 0.12;
      const perUnit = rows / 2 / Math.tan((camera.fov * Math.PI) / 360);
      sorted.length = 0;
      for (const s of stones) {
        // From above, rocks deep under water cannot be seen
        if (!under && s.tip < sea - 1.3) continue;
        to.set(s.x, camera.position.y, s.z).sub(camera.position);
        const far = to.length();
        if (under && far > 32) continue;
        // Under water, what stands between the eye and the rock it looks at is left out
        if (under && chosen && s !== chosen) {
          const [cx, cz] = [chosen.x - camera.position.x, chosen.z - camera.position.z];
          const gap = Math.hypot(cx, cz);
          const on = (to.x * cx + to.z * cz) / gap;
          if (on > -1 && on < gap && Math.abs(to.x * cz - to.z * cx) / gap < 2.2 * s.wide + 0.25 * on + 0.3) continue;
        }
        if (far > 2.5 && to.x * ahead.x + to.z * ahead.z < far * Math.cos(Math.min(wide, 1.5)) - 1.2) continue;
        sorted.push({ s, far });
      }
      sorted.sort((a, b) => a.far - b.far);
      const used = [0, 0, 0];
      let rings = 0;
      for (const { s, far } of sorted) {
        const shown = Math.max(s.tip - Math.max(sea, under ? -STEP : sea), 2.5 * s.wide);
        const size = (Math.min(shown, 3.8) * perUnit) / Math.max(far, 0.2);
        let k = size > grades[0].from ? 0 : size > grades[1].from ? 1 : 2;
        while (used[k] >= grades[k].many && k < 2) k++;
        if (used[k] >= grades[k].many) continue;
        const i = used[k]++;
        grades[k].stone.setXYZW(i, s.x, s.z, s.tip, s.wide);
        grades[k].look.setXYZW(i, s.sharp, s.seed, s.grass, s === chosen ? 1 : 0);
        if (!under && far < 70 && (s.tip > sea || clock - s.sunk < 4.5)) {
          foamStone.setXYZW(rings, s.x, s.z, s.tip, s.wide);
          foamLook.setXYZW(rings, s.sharp, s.seed, 0, 0);
          foamSunk.setX(rings++, s.sunk);
        }
      }
      grades.forEach((grade, k) => {
        grade.g.instanceCount = used[k];
        grade.mesh.visible = used[k] > 0;
        for (const a of [grade.stone, grade.look]) { a.clearUpdateRanges(); a.addUpdateRange(0, used[k] * a.itemSize); a.needsUpdate = true; }
      });
      collar.instanceCount = rings;
      collars.visible = rings > 0;
      for (const a of [foamStone, foamLook, foamSunk]) { a.clearUpdateRanges(); a.addUpdateRange(0, rings * a.itemSize); a.needsUpdate = true; }
    },
    /** The water mirrors the rocks only */
    mirror(on: boolean) { collars.visible = !on && collar.instanceCount > 0; },
  };
}
