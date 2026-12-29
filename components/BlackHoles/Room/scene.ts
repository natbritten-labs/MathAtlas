import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { colourTable } from '@/lib/black-holes/disk';
import { cameraFrame, type Vec3 } from '@/lib/black-holes/raytrace';
import { firstOnDisk } from '@/lib/black-holes/room';
import { FLASHES, HOLE_FRAGMENT } from './shader';

/** How many units of the hole's own time (GM/c³) pass in a second */
const PACE = 9;

export function createRoom(container: HTMLElement, { calm }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.09, radius: 0.6, threshold: 0.8 }, glow: 0.12, sharpness: { max: 1.75, min: 0.6 },
  });
  if (!stage) return null;
  const table = colourTable();
  const flashes = Array.from({ length: FLASHES }, () => new THREE.Vector4());
  const uniforms = {
    uAspect: { value: 1 }, uPos: { value: new THREE.Vector3() }, uForward: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
    uTan: { value: 0.4 }, uShift: { value: 0 }, uMass: { value: 0 }, uDisk: { value: 0 }, uDiskTime: { value: 0 },
    uSky: { value: 0 }, uPixel: { value: 0.001 }, uFlash: { value: flashes },
    uColours: { value: Array.from({ length: table.length / 3 }, (_, i) => new THREE.Vector3(...table.slice(i * 3, i * 3 + 3))) },
  };
  stage.scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: HOLE_FRAGMENT, uniforms, depthTest: false, depthWrite: false,
  })));

  let azimuth = 0.5;
  let inclination = 1.43;
  const drift = { a: 0, i: 0 };
  let skip = 0;
  let next = 0;
  const born: number[] = [];
  let now = 0;
  let view = cameraFrame({ r: 34, inclination, azimuth, yaw: 0, pitch: 0, fov: 0.72 });
  const aim = () => {
    // On a narrow screen step back, so the disk still fits
    const aspect = stage.size.w / stage.size.h;
    const r = 36 * Math.max(1, Math.pow(1.45 / aspect, 0.8));
    view = cameraFrame({ r, inclination, azimuth, yaw: 0, pitch: 0, fov: 0.72 });
    uniforms.uAspect.value = aspect;
    uniforms.uShift.value = 0.17;
    uniforms.uTan.value = view.tanHalf;
    uniforms.uPixel.value = (2 * view.tanHalf) / stage.rows;
    uniforms.uPos.value.set(...view.pos);
    uniforms.uForward.value.set(...view.forward);
    uniforms.uRight.value.set(...view.right);
    uniforms.uUp.value.set(...view.up);
  };
  const flash = (at: Vec3) => {
    const slot = next++ % FLASHES;
    flashes[slot].set(Math.hypot(...at), Math.atan2(at[2], at[0]), 0, 1);
    born[slot] = now;
  };

  stage.run((dt, clock) => {
    now = clock + skip;
    uniforms.uSky.value = smooth(now / 1.6);
    uniforms.uMass.value = smooth((now - 3.6) / 4.2);
    uniforms.uDisk.value = smooth((now - 8.6) / 3);
    if (!calm) uniforms.uDiskTime.value = now * PACE;
    azimuth += (drift.a + (calm ? 0 : 0.028)) * dt;
    inclination = Math.min(1.72, Math.max(0.12, inclination + drift.i * dt));
    drift.a *= Math.exp(-dt * 3);
    drift.i *= Math.exp(-dt * 3);
    aim();
    flashes.forEach((f, i) => {
      if (born[i] === undefined || calm) return;
      const age = now - born[i];
      f.z = age * PACE;
      f.w = Math.exp(-age / 9) * smooth(age / 0.35) * smooth((40 - age) / 5);
    });
  });

  // Whoever reaches in before the opening is over gets the whole room straight away
  const arrive = () => { if (now < 11.6) skip += 11.6 - now; };
  return {
    drag(dx, dy) {
      arrive();
      azimuth += dx * 0.005;
      inclination = Math.min(1.72, Math.max(0.12, inclination - dy * 0.0026));
      if (!calm) { drift.a = dx * 0.05; drift.i = -dy * 0.02; }
    },
    tap(x, y) {
      arrive();
      const { w, h } = stage.size;
      const sx = ((2 * x) / w - 1) * (w / h) * view.tanHalf;
      const sy = (1 - (2 * y) / h + uniforms.uShift.value) * view.tanHalf;
      const d = [0, 1, 2].map((k) => view.forward[k] + sx * view.right[k] + sy * view.up[k]);
      const size = Math.hypot(...d);
      // A tap that misses the disk lights the gas that faces you
      flash(firstOnDisk(view, d.map((v) => v / size) as Vec3) ?? [9 * Math.cos(azimuth), 0, 9 * Math.sin(azimuth)]);
    },
    dispose: stage.dispose,
  };
}
