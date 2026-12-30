import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { fromRapidity, gamma, rapidity } from '@/lib/relativity/minkowski';
import { crossing, LIGHT_SIZE, lightTable, roomStars, SPEEDS } from '@/lib/relativity/room';
import { travellerDoppler } from '@/lib/relativity/seeing';
import { BAY, BAYS, HALL_FRAGMENT, STAR_FRAGMENT, STAR_VERTEX } from './shaders';

/** Eye height above the water */
const HEIGHT = 1.75;
/** The hall repeats, so the numbers can stay small */
const REPEAT = BAYS * BAY;
/** The opening: at these seconds, go to that speed */
const OPENING: [number, number][] = [[7.5, 1], [12.5, 2], [20, 3], [30.5, 2]];
/** Where the opening ends, because at 90% there is still something to see behind you */
const HOME = 2;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.1, radius: 0.25, threshold: 0.8 }, sharpness: { max: 1.5, min: 0.6 }, glow: 0.25,
  });
  if (!stage) return null;
  const table = new THREE.DataTexture(Uint16Array.from(lightTable(), THREE.DataUtils.toHalfFloat), LIGHT_SIZE, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  table.minFilter = table.magFilter = THREE.LinearFilter;
  table.needsUpdate = true;
  const uniforms = {
    uAspect: { value: 1 }, uTan: { value: 0.7 }, uShift: { value: 0.12 }, uLook: { value: new THREE.Matrix3() },
    uBeta: { value: 0 }, uGamma: { value: 1 }, uPixel: { value: 0.001 }, uClock: { value: 0 }, uShow: { value: 0 },
    uEye: { value: new THREE.Vector3(0, HEIGHT, (calm ? 3.05 : 1.6) * BAY) }, uLight: { value: table }, uDark: { value: 0 }, uSharp: { value: 1 },
  };
  const hall = screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: HALL_FRAGMENT, uniforms, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  hall.renderOrder = 1;
  const stars = roomStars(3000);
  const points = new THREE.BufferGeometry();
  // Turned so that north is up on the left, and the southern half is under the water
  points.setAttribute('position', new THREE.Float32BufferAttribute(stars.flatMap(({ dir: [x, y, z] }) => [y, 0.6 * z + 0.8 * x, 0.8 * z - 0.6 * x]), 3));
  points.setAttribute('aStar', new THREE.Float32BufferAttribute(stars.flatMap((s) => [s.mag, s.kelvin]), 2));
  for (const flip of [1, -1]) {
    const sky = new THREE.Points(points, new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms: { ...uniforms, uFlip: { value: flip } },
      depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    sky.frustumCulled = false;
    stage.scene.add(sky);
  }
  stage.scene.add(hall);

  // ---- the speed, and what it does to a journey, in words
  const shade = document.createElement('div');
  shade.setAttribute('aria-hidden', 'true');
  const dim = (size: string, at: string) => `radial-gradient(${size} at 50% ${at},rgb(4 5 12/.86),rgb(4 5 12/.82) 40%,rgb(4 5 12/.6) 62%,rgb(4 5 12/.25) 82%,transparent)`;
  shade.style.cssText = `position:absolute;inset:0;pointer-events:none;background:${dim('min(27rem,78vw) 8.5rem', 'max(8.3rem,calc(7.5svh + 4rem))')},${dim('min(15rem,60vw) 5rem', 'calc(100% - 3.7rem)')}`;
  container.appendChild(shade);
  const readout = document.createElement('div');
  readout.setAttribute('aria-hidden', 'true');
  readout.style.cssText = 'position:absolute;left:0;right:0;bottom:4.4rem;text-align:center;pointer-events:none;font:italic 1rem/1.45 Georgia,serif;color:rgb(255 255 255/.82);text-shadow:0 0 3px rgb(4 5 12),0 0 12px rgb(4 5 12),0 0 22px rgb(4 5 12);font-variant-numeric:tabular-nums;transition:opacity 1.2s;opacity:0';
  container.appendChild(readout);

  let step = calm ? HOME : 0;
  let pace = calm ? rapidity(SPEEDS[step]) : 0; // rapidity: equal pushes add equal amounts to it
  let yaw = 0;
  let pitch = 0;
  const drift = { yaw: 0, pitch: 0 };
  let waiting = calm ? [] : [...OPENING];
  let speed = 0.5;
  let lookedBack = false;
  let hint = 0; // when to go back to saying what you can do
  let now = 0;
  const words = (line: string, clock: number) => { say(line); hint = clock + 10; };
  const look = () => {
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    // Columns: right, up, ahead. x runs to the right when you face along +z.
    uniforms.uLook.value.set(cy, -sy * sp, sy * cp, 0, cp, sp, -sy, -cy * sp, cy * cp);
  };
  const tell = () => {
    const beta = fromRapidity(pace);
    const percent = 100 * beta;
    readout.style.opacity = percent < 0.5 ? '0' : '1';
    if (percent < 0.5) return;
    const text = `${percent.toFixed(percent < 98.95 ? 0 : 1).replace(/\.0$/, '')}% of the speed of light, shown slowed down`;
    if (readout.textContent !== text) readout.textContent = text;
  };

  stage.run((dt, clock) => {
    while (waiting.length && clock > waiting[0][0]) step = waiting.shift()![1];
    const goal = rapidity(SPEEDS[step]);
    pace = calm ? goal : pace + Math.sign(goal - pace) * Math.min(Math.abs(goal - pace), dt * (0.12 + 0.9 * Math.min(1, Math.abs(goal - pace))));
    const beta = fromRapidity(pace);
    uniforms.uBeta.value = beta;
    uniforms.uGamma.value = gamma(beta);
    if (!calm) {
      speed += (0.55 + 5.5 * beta - speed) * Math.min(1, dt);
      uniforms.uEye.value.z = (uniforms.uEye.value.z + speed * dt) % REPEAT;
      // About the time light needs, in the hall, to cover what you fly in a second at these speeds
      uniforms.uClock.value = clock * 6;
    }
    yaw += drift.yaw * dt;
    pitch = Math.max(-1, Math.min(1, pitch + drift.pitch * dt));
    drift.yaw *= Math.exp(-dt * 3);
    drift.pitch *= Math.exp(-dt * 3);
    uniforms.uShow.value = calm ? 1 : smooth(clock / 2.5);
    look();
    // Looking into the dark, the eye opens up, though not without end
    const behind = Math.log(travellerDoppler(Math.acos(Math.cos(yaw) * Math.cos(pitch)), beta));
    const open = smooth(-behind / 1.2);
    uniforms.uDark.value += (open - uniforms.uDark.value) * (calm ? 1 : Math.min(1, dt * 1.5));
    if (behind < -0.9 && !lookedBack) {
      lookedBack = true;
      words(beta > 0.97
        ? 'Behind you it looks dark. The lamps are still lit, but their light reaches you as infrared, which eyes cannot see.'
        : 'This is behind you. Its light is shifted to red, and most of it on to infrared, which eyes cannot see.', clock);
    }
    if (hint && clock > hint) { hint = 0; say('Drag to look around, and behind you. Tap to change speed.'); }
    now = clock;
    tell();
  }, () => {
    const aspect = stage.size.w / stage.size.h;
    uniforms.uAspect.value = aspect;
    uniforms.uTan.value = aspect < 1 ? 0.84 : 0.72;
    uniforms.uPixel.value = (2 * uniforms.uTan.value) / stage.rows;
    uniforms.uSharp.value = stage.rows / stage.size.h;
  });

  return {
    drag(dx, dy) {
      const turn = (2 * uniforms.uTan.value) / stage.size.h * 1.6;
      yaw -= dx * turn;
      pitch = Math.max(-1, Math.min(1, pitch + dy * turn));
      if (!calm) { drift.yaw = -dx * turn * 6; drift.pitch = dy * turn * 6; }
    },
    tap() {
      step = waiting.length ? HOME : (step + 1) % SPEEDS.length;
      waiting = [];
      lookedBack = false;
      if (!step) { words('Almost at rest again. Every pillar stands straight, and the lamps are gold.', now); return; }
      const { theirs, yours } = crossing(100, SPEEDS[step]);
      const speeds = ['', 'half', '90% of', '99% of', '99.9% of'];
      words(`At ${speeds[step]} the speed of light, a journey of 100 light years takes ${Math.round(theirs)} years by the clocks in the hall, and ${yours < 10 ? yours.toFixed(1) : Math.round(yours)} by yours.`, now);
    },
    dispose() {
      shade.remove();
      readout.remove();
      table.dispose();
      stage.dispose();
    },
  };
}
