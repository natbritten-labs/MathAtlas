import * as THREE from 'three';
import type { Still } from '@/lib/algebraic-topology/still';
import { upAt, type World } from '@/lib/algebraic-topology/winds';
import { cross, dist, unit, type Vec } from '@/lib/polytopes/vec';
import { smooth } from '@/components/shared/room/stage';
import { SHADERS } from './shaders';

const ROOM = 420;
/** What a mark can look like, as the shader knows it */
export const LOOK = { ring: 0, walk: 1, arrow: 2, figure: 3 } as const;

/** +1, +2, −1 and −2 in white, each with a soft dark edge for reading over clouds */
export function createFigures(): THREE.Texture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [512, 128];
  const ink = canvas.getContext('2d')!;
  ink.fillStyle = '#000';
  ink.fillRect(0, 0, 512, 128);
  ink.globalCompositeOperation = 'lighter';
  ink.font = 'bold 84px Georgia,serif';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ['+1', '+2', '−1', '−2'].forEach((words, i) => {
    ink.shadowColor = '#0f0';
    ink.shadowBlur = 20;
    ink.fillStyle = '#0f0';
    for (let k = 0; k < 3; k++) ink.fillText(words, 64 + 128 * i, 68);
    ink.shadowBlur = 0;
    ink.fillStyle = '#f00';
    ink.fillText(words, 64 + 128 * i, 68);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

export function createMarks(figures: THREE.Texture) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const make = (name: string, n: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * n), n);
    a.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return a;
  };
  const [at, up, along, kind] = [make('aAt', 3), make('aUp', 3), make('aAlong', 3), make('aKind', 4)];
  const uniforms = { uFigures: { value: figures }, uPixels: { value: new THREE.Vector2() } };
  const material = new THREE.ShaderMaterial({
    ...SHADERS.marks, uniforms, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  let n = 0;
  return {
    mesh, uniforms,
    begin() { n = 0; },
    put(p: Vec, normal: Vec, way: Vec, count: number, size: number, shown: number, look: number) {
      if (n === ROOM || shown < 0.004) return;
      at.setXYZ(n, p[0], p[1], p[2]);
      up.setXYZ(n, normal[0], normal[1], normal[2]);
      along.setXYZ(n, way[0], way[1], way[2]);
      kind.setXYZW(n++, count, size, shown, look);
    },
    end() {
      geometry.instanceCount = n;
      for (const a of [at, up, along, kind]) a.needsUpdate = true;
    },
  };
}

/** A still spot followed from one count to the next, so that its ring can come and go softly */
export interface Mark { at: number[]; up: number[]; way: number[]; count: number; age: number; gone: number; /** how far the nearest other spot is */ room: number }

export function follow(world: World, marks: Mark[], spots: readonly Still[], dt: number): Mark[] {
  const left = new Set(marks.filter((m) => !m.gone));
  const next = spots.map((s): Mark => {
    let [best, near]: [Mark | null, number] = [null, 0.16];
    for (const m of left) {
      const d = m.count === s.count ? dist(m.at, s.at) : 9;
      if (d < near) [best, near] = [m, d];
    }
    if (best) left.delete(best);
    const up = upAt(world, s.at);
    const way = unit(cross(Math.abs(up[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0], up));
    return { at: s.at, up, way, count: s.count, age: (best?.age ?? 0) + dt, gone: 0, room: 9 };
  });
  next.forEach((m, i) => { m.room = Math.min(9, ...next.map((o, j) => (j === i ? 9 : dist(o.at, m.at)))); });
  // What has gone out fades, but no longer counts
  return [...next, ...marks.filter((m) => m.gone || left.has(m)).map((m) => ({ ...m, gone: m.gone + dt })).filter((m) => m.gone < 0.35)];
}
/** Two spots that have only just parted are drawn faintly, as they come out of one point */
export const shownOf = (m: Mark): number => smooth(m.age / 0.5) * (1 - m.gone / 0.35) * (0.25 + 0.75 * smooth((m.room - 0.02) / 0.07));
