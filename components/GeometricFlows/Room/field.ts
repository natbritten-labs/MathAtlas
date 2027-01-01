import * as THREE from 'three';
import type { Flow } from '@/lib/geometric-flows/agate';
import { EDGE_FRAGMENT, EDGE_VERTEX, FIELD_FRAGMENT, FIELD_VERTEX } from './shaders';

/** How far round the bands the plain rock can reach, and how far from the first line its distance is known */
export const MARGIN = 0.15;

export interface Field {
  /** R: radius of a circle with the area left when the line first came by. G: 1 inside the first line, −1 outside. B: place along the line. A: whether it ever came by. */
  arrival: THREE.WebGLRenderTarget;
  /** R: distance to the nearest place that the line ever reached. G: distance to the first line. */
  edge: THREE.WebGLRenderTarget;
  /** Half the width and height of the picture, in units of the line */
  half: THREE.Vector2;
  dispose(): void;
}

/** Joins each kept line to the next with a strip of triangles */
function strips(rows: number, count: number): THREE.BufferAttribute {
  const index = new Uint32Array((rows - 1) * count * 6);
  let q = 0;
  for (let k = 0; k + 1 < rows; k++) for (let i = 0; i < count; i++) {
    const [a, b] = [k * count + i, k * count + ((i + 1) % count)];
    index.set([a, b, a + count, b, b + count, a + count], q);
    q += 6;
  }
  return new THREE.BufferAttribute(index, 1);
}

/**
 * Draws when the line first came by each place. The area between each line and the next is filled with the time
 * in between, and where the line passes twice, the earlier time wins by standing nearer in the depth buffer.
 */
export function createFielder(renderer: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const flat = { uHalf: { value: new THREE.Vector2() } };
  const fill = new THREE.ShaderMaterial({ vertexShader: FIELD_VERTEX, fragmentShader: FIELD_FRAGMENT, uniforms: flat, side: THREE.DoubleSide });
  const near = new THREE.ShaderMaterial({
    vertexShader: EDGE_VERTEX, fragmentShader: EDGE_FRAGMENT, uniforms: flat, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const clear = new THREE.Color();
  const draw = (target: THREE.WebGLRenderTarget, colour: THREE.Color, alpha: number, pieces: [THREE.BufferGeometry, THREE.Material][]) => {
    const before = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setRenderTarget(target);
    renderer.setClearColor(colour, alpha);
    renderer.clear();
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    for (const [geometry, material] of pieces) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      renderer.render(scene, camera);
      scene.remove(mesh);
      geometry.dispose();
    }
    renderer.autoClear = auto;
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, before);
  };
  return {
    /** `wide`: pixels along the longer side */
    make(flow: Flow, wide: number): Field {
      const { count, lines, times } = flow;
      let [w, h] = [0, 0];
      for (let i = 0; i < 2 * count; i += 2) { w = Math.max(w, Math.abs(lines[i])); h = Math.max(h, Math.abs(lines[i + 1])); }
      const half = new THREE.Vector2(w + MARGIN * 1.2, h + MARGIN * 1.2);
      flat.uHalf.value.copy(half);
      const long = Math.max(half.x, half.y);
      const [pw, ph] = [Math.round((wide * half.x) / long), Math.round((wide * half.y) / long)];
      const linear = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
      const arrival = new THREE.WebGLRenderTarget(pw, ph, { ...linear, depthBuffer: true });
      const edge = new THREE.WebGLRenderTarget(Math.round(pw / 2), Math.round(ph / 2), { ...linear, depthBuffer: false });

      const rows = times.length;
      const inner = new THREE.BufferGeometry();
      inner.setAttribute('spot', new THREE.BufferAttribute(lines, 2));
      inner.setAttribute('moment', new THREE.BufferAttribute(Float32Array.from({ length: rows * count }, (_, i) => times[Math.floor(i / count)]), 1));
      inner.setIndex(strips(rows, count));
      draw(arrival, new THREE.Color(0, 0, 0), 0, [[inner, fill]]);

      // Lines widened to both sides, with the distance on them. The smallest one stays.
      const widened = (frames: number[], reach: number, which: 0 | 1) => {
        const place = new Float32Array(frames.length * (count + 1) * 2 * 4);
        const index = new Uint32Array(frames.length * count * 12);
        let [p, q] = [0, 0];
        for (const k of frames) {
          const first = p / 4;
          for (let i = 0; i <= count; i++) {
            const at = (j: number) => 2 * (k * count + ((j + count) % count));
            const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
            const [dx, dy] = [lines[c] - lines[a], lines[c + 1] - lines[a + 1]];
            const long = Math.hypot(dx, dy) || 1;
            // z: how far out, w: which distance this is
            for (const side of [0, 1]) { place.set([lines[b] + (side * reach * dy) / long, lines[b + 1] - (side * reach * dx) / long, side * reach, which], p); p += 4; }
            if (i < count) { const s = first + 2 * i; index.set([s, s + 1, s + 2, s + 1, s + 3, s + 2], q); q += 6; }
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('spot', new THREE.BufferAttribute(place.slice(0, p), 4));
        g.setIndex(new THREE.BufferAttribute(index.slice(0, q), 1));
        return g;
      };
      const some = Array.from({ length: rows }, (_, k) => k).filter((k) => k % 5 === 0);
      const swept = new THREE.BufferGeometry();
      const still = new Float32Array(rows * count * 4);
      for (let i = 0; i < rows * count; i++) still.set([lines[2 * i], lines[2 * i + 1], 0, 0], 4 * i);
      swept.setAttribute('spot', new THREE.BufferAttribute(still, 4));
      swept.setIndex(strips(rows, count));
      draw(edge, new THREE.Color(MARGIN, MARGIN, 0), 1, [[swept, near], [widened(some, MARGIN, 0), near], [widened([0], MARGIN, 1), near], [widened([0], -MARGIN, 1), near]]);
      return { arrival, edge, half, dispose() { arrival.dispose(); edge.dispose(); } };
    },
    dispose() { fill.dispose(); near.dispose(); },
  };
}
