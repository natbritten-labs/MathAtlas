import * as THREE from 'three';
import type { P2 } from '@/lib/calculus/lineIntegrals';
import { LOOP_FRAGMENT, LOOP_VERTEX, MARK_FRAGMENT, MARK_VERTEX, ROUND_FRAGMENT, ROUND_VERTEX } from './shaders';

const MOST = 512;
const LIGHTEN = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;

/** The loop of light on the field: the thread itself, and the map of its light that the stalks read */
export function createLoop(renderer: THREE.WebGLRenderer, scene: THREE.Scene, pixel: { value: number }, side: number) {
  const segment = new THREE.InstancedBufferGeometry();
  segment.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  segment.setIndex([0, 1, 2, 2, 1, 3]);
  const ends = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const gone = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2).setUsage(THREE.DynamicDrawUsage);
  segment.setAttribute('aEnds', ends);
  segment.setAttribute('aGone', gone);
  segment.instanceCount = 0;

  const shared = { uPixel: pixel, uDrawn: { value: 1 }, uHead: { value: -1 }, uHigh: { value: 0.42 } };
  const threads = [
    // Among the stalks, which hide parts of it, and faintly through them so that it can always be followed
    { bright: 1, wide: 0.05, depthTest: true },
    { bright: 0.42, wide: 0.03, depthTest: false },
  ].map(({ bright, wide, depthTest }) => {
    const own = { ...shared, uWide: { value: wide }, uBright: { value: 0 } };
    const mesh = new THREE.Mesh(segment, new THREE.ShaderMaterial({ vertexShader: LOOP_VERTEX, fragmentShader: LOOP_FRAGMENT, uniforms: own, depthTest, side: THREE.DoubleSide, ...LIGHTEN }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    scene.add(mesh);
    return { own, bright };
  });

  const map = new THREE.WebGLRenderTarget(side, side, { type: THREE.HalfFloatType, depthBuffer: false });
  const flat = new THREE.Scene();
  const eye = new THREE.Camera();
  const glow = new THREE.Mesh(segment, new THREE.ShaderMaterial({ vertexShader: MARK_VERTEX, fragmentShader: MARK_FRAGMENT, side: THREE.DoubleSide, depthTest: false, ...LIGHTEN }));
  const fan = new THREE.BufferGeometry();
  const corners = new THREE.BufferAttribute(new Float32Array(MOST * 9), 3).setUsage(THREE.DynamicDrawUsage);
  fan.setAttribute('position', corners);
  const round = new THREE.Mesh(fan, new THREE.ShaderMaterial({
    vertexShader: ROUND_VERTEX, fragmentShader: ROUND_FRAGMENT, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }));
  glow.frustumCulled = round.frustumCulled = false;
  round.renderOrder = 1;
  flat.add(glow, round);

  return {
    map: map.texture,
    uniforms: shared,
    /** Lay a line through these places, closed or still being drawn */
    lay(points: readonly P2[], closed: boolean) {
      const n = Math.min(MOST, closed ? points.length : points.length - 1);
      let far = 0;
      const steps = Array.from({ length: Math.max(0, n) }, (_, i) => {
        const [a, b] = [points[i], points[(i + 1) % points.length]];
        ends.setXYZW(i, a[0], a[1], b[0], b[1]);
        return (far += Math.hypot(b[0] - a[0], b[1] - a[1]));
      });
      steps.forEach((s, i) => gone.setXY(i, i ? steps[i - 1] / far : 0, s / far));
      segment.instanceCount = Math.max(0, n);
      ends.needsUpdate = gone.needsUpdate = true;
      const [ox, oy] = points[0] ?? [0, 0];
      for (let i = 0; i < n; i++) {
        const [a, b] = [points[i], points[(i + 1) % points.length]];
        corners.set([ox, oy, 0, a[0], a[1], 0, b[0], b[1], 0], i * 9);
      }
      corners.needsUpdate = true;
      fan.setDrawRange(0, closed ? n * 3 : 0);
      round.visible = closed;
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(map);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      if (n > 0) renderer.render(flat, eye);
      renderer.setRenderTarget(before);
    },
    shine(bright: number) { for (const t of threads) t.own.uBright.value = t.bright * bright; },
    dispose() {
      map.dispose();
      fan.dispose();
      (glow.material as THREE.Material).dispose();
      (round.material as THREE.Material).dispose();
    },
  };
}
