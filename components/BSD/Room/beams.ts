import * as THREE from 'three';
import { smooth } from '@/components/shared/room/stage';
import { BEAM_FRAGMENT, BEAM_VERTEX } from './shaders';
import { FLAME } from './lamps';
import type { Spot } from './place';

const WARM = [0.62, 0.36, 0.15];
/** The glimmer that goes across to the mirror image */
const COOL = [0.07, 0.105, 0.17];
interface Beam { a: Spot; b: Spot; from: number; slow: number; stay: number; cool: boolean; lands: () => void; landed: boolean; wide: number }

/** Up to ten beams at a time. Each grows from its first lamp, stays for a while, and fades. */
export function createBeams(scene: THREE.Scene, shared: Record<string, THREE.IUniform>) {
  const square = new THREE.PlaneGeometry(2, 2, 40, 1);
  const slots = Array.from({ length: 10 }, () => {
    const own = { ...shared, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uWide: { value: 0.075 }, uOn: { value: 0 }, uInk: { value: new THREE.Vector3() } };
    const mesh = new THREE.Mesh(square, new THREE.ShaderMaterial({
      vertexShader: BEAM_VERTEX, fragmentShader: BEAM_FRAGMENT, uniforms: own, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    scene.add(mesh);
    return { own, mesh, beam: null as Beam | null };
  });
  return {
    /** From a to b, in the world. `lands` is called when it arrives. */
    send(a: Spot, b: Spot, now: number, { slow = 1, stay = 1.2, cool = false, wide = 0.075, lands = () => {} } = {}) {
      const slot = slots.find((s) => !s.beam) ?? slots.reduce((x, y) => (x.beam!.from < y.beam!.from ? x : y));
      const before = slot.beam;
      slot.beam = { a, b, from: now, slow, stay, cool, lands, landed: false, wide };
      // A beam that has to make way lands at once
      if (before && !before.landed) { before.landed = true; before.lands(); }
    },
    clear() { for (const s of slots) s.beam = null; },
    step(now: number, calm: boolean) {
      // The ground shows the light of the first six
      let below = 0;
      shared.uBeamOn.value.fill(0);
      slots.forEach((slot) => {
        const { own, mesh, beam } = slot;
        mesh.visible = false;
        if (!beam) return;
        const age = now - beam.from;
        if (age < 0) return;
        const grown = calm ? 1 : smooth(age / beam.slow);
        if (grown >= 0.97 && !beam.landed) { beam.landed = true; beam.lands(); }
        const on = calm ? 1 : smooth(age / 0.35) * (1 - smooth((age - beam.slow - beam.stay) / 1.3));
        if (on <= 0 && age > beam.slow) { slot.beam = null; return; }
        mesh.visible = true;
        const { a, b } = beam;
        const end = { x: a.x + (b.x - a.x) * grown, z: a.z + (b.z - a.z) * grown };
        own.uFrom.value.set(a.x, FLAME, a.z);
        own.uTo.value.set(end.x, FLAME, end.z);
        own.uOn.value = on;
        own.uWide.value = beam.wide;
        own.uInk.value.fromArray(beam.cool ? COOL : WARM);
        if (beam.cool || below === 6) return;
        shared.uBeamAt.value[below].set(a.x, a.z, end.x, end.z);
        shared.uBeamOn.value[below++] = on;
      });
    },
  };
}
