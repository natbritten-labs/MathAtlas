import * as THREE from 'three';
import { createStage, screenFiller, SCREEN_VERTEX, smooth, type Room, type RoomOptions } from '@/components/shared/room/stage';
import { lineWavelength, type Orbital } from '@/lib/quantum-mechanics/hydrogen';
import { look, stateOf, waveAt, type State } from '@/lib/quantum-mechanics/looks';
import { CLOUD_FRAGMENT, LOOK_FRAGMENT, LOOK_VERTEX } from './shaders';

/** The electron goes round this list: down to level 2, up to another level, down again. Every jump is one that light allows. */
const LADDER: Orbital[] = [
  { n: 4, l: 2, m: 1, real: true }, { n: 2, l: 1, m: 0, real: false },
  { n: 5, l: 2, m: 0, real: false }, { n: 2, l: 1, m: 1, real: true },
  { n: 3, l: 2, m: 2, real: true }, { n: 2, l: 1, m: 1, real: false },
  { n: 5, l: 2, m: 2, real: false }, { n: 2, l: 1, m: 1, real: false },
];
/** The three colours of hydrogen's light that you can see, by the upper level */
const LIGHT: Record<number, { name: string; colour: string }> = {
  3: { name: 'red', colour: '#ff2a1c' }, 4: { name: 'blue-green', colour: '#19c8ff' }, 5: { name: 'violet', colour: '#6a35ff' },
};

/** The first looks come one by one, and the cloud fills in behind them. In seconds. */
const CLOUD_FROM = 8.5;
const CLOUD_BY = 13;
const JUMP = 3.4;
/** How fast the wave turns, and how fast two waves drift apart in a jump. Slowed down about 10¹⁵ times. */
const TURN = 0.9;
const BEAT = 5.2;

export function createRoom(container: HTMLElement, { calm, say }: RoomOptions): Room | null {
  const stage = createStage(container, {
    calm, bloom: { strength: 0.3, radius: 0.65, threshold: 0.6 }, sharpness: { max: 1.25, min: 0.6 }, glow: 0.4,
  });
  if (!stage) return null;
  const { scene, size } = stage;
  const small = Math.min(container.clientWidth, container.clientHeight) < 560;

  const rows = new Float32Array(1024 * 2 * 4);
  const tables = new THREE.DataTexture(rows, 1024, 2, THREE.RGBAFormat, THREE.FloatType);
  tables.minFilter = tables.magFilter = THREE.NearestFilter;
  const shared = { uTan: { value: 0.4 }, uShift: { value: 0.1 }, uScale: { value: 10 }, uAspect: { value: 1 } };
  const cloud = {
    ...shared, uTurn: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() }, uTime: { value: 0 },
    uTables: { value: tables }, uReach: { value: new THREE.Vector2(1, 1) }, uPolyA: { value: new THREE.Vector4() }, uPolyB: { value: new THREE.Vector4() },
    uM: { value: [0, 0] }, uReal: { value: [0, 0] }, uMix: { value: new THREE.Vector4(1, 0, 0, 0) }, uGain: { value: 1 }, uLight: { value: 0 }, uLevels: { value: new THREE.Vector3() },
    uWave: { value: new THREE.Color() }, uRings: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  scene.add(screenFiller(new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX, fragmentShader: CLOUD_FRAGMENT, uniforms: cloud, depthTest: false, depthWrite: false,
  })));

  const COUNT = small ? 9000 : 22000;
  const places = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  const when = new THREE.BufferAttribute(new Float32Array(COUNT * 2).map((_, i) => (i % 2 ? 1 : -1e6)), 2);
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', places);
  dust.setAttribute('aWhen', when);
  const dots = {
    ...shared, uBack: { value: new THREE.Matrix3() }, uClock: { value: 0 }, uFar: { value: 6 }, uRows: { value: 800 }, uSize: { value: 6 }, uSpeck: { value: 1 },
  };
  const specks = new THREE.Points(dust, new THREE.ShaderMaterial({
    vertexShader: LOOK_VERTEX, fragmentShader: LOOK_FRAGMENT, uniforms: dots,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  specks.frustumCulled = false;
  specks.renderOrder = 1;
  scene.add(specks);

  /** How wide to draw a state, in Bohr radii to a unit; and what makes its typical places equally bright */
  const fit = new Map<State, { scale: number; gain: number; levels: number[] }>();
  const fitOf = (s: State) => {
    let f = fit.get(s);
    if (!f) {
      const seen = Array.from({ length: 1500 }, () => look(s, s, 0, 0));
      const far = seen.map((p) => Math.hypot(...p)).sort((a, b) => a - b);
      const thick = seen.map((p) => { const [x, y] = waveAt(s, ...p); return x * x + y * y; }).sort((a, b) => a - b);
      const gain = 1.1 / thick[Math.floor(1500 * 0.4)];
      // The electron is inside the shells with chances of 25%, 55% and 85%
      const levels = [0.75, 0.45, 0.15].map((q) => Math.log(thick[Math.floor(1500 * q)] * gain));
      fit.set(s, (f = { scale: far[Math.floor(1500 * 0.95)] / 1.55, gain, levels }));
    }
    return f;
  };
  const load = (row: 0 | 1, s: State) => {
    for (let i = 0; i < 1024; i++) rows[(row * 1024 + i) * 4] = s.table[i];
    tables.needsUpdate = true;
    cloud.uReach.value.setComponent(row, s.reach);
    (row ? cloud.uPolyB : cloud.uPolyA).value.fromArray([0, 1, 2, 3].map((k) => s.polynomial[k] ?? 0));
    cloud.uM.value[row] = s.orbital.m;
    cloud.uReal.value[row] = s.orbital.real ? 1 : 0;
  };

  let step = 0;
  let here = stateOf(LADDER[0]);
  let next = here;
  load(0, here);
  let scale = fitOf(here).scale;
  let jump = -1; // when the present jump began
  let share = 0;
  let angle = 0;
  let next1 = 0; // the next speck to be replaced
  let owed = 0;
  const find = (now: number, life: number) => {
    const p = look(here, next, jump >= 0 ? share : 0, angle);
    places.array.set(p, next1 * 3);
    when.array.set([now, life], next1 * 2);
    next1 = (next1 + 1) % COUNT;
  };
  const refill = () => { for (let i = 0; i < COUNT; i++) find(-1e3 * Math.random(), 1e7); places.needsUpdate = when.needsUpdate = true; };

  let azimuth = 0.7;
  let height = 0.30;
  const drift = { a: 0, h: 0 };
  const FAR = 6.2;
  let skip = 0;
  let now = 0;
  const wavelength = () => {
    const [a, b] = [here.orbital.n, next.orbital.n];
    return { up: b > a, upper: Math.max(a, b), nm: Math.round(lineWavelength(Math.max(a, b), Math.min(a, b))) };
  };
  const land = () => {
    const { up, upper, nm } = wavelength();
    const { name } = LIGHT[upper];
    say(up
      ? `It took in ${name} light of exactly ${nm} nanometres, and now it is in a higher level. Tap to let it drop.`
      : `It gave out ${name} light, ${nm} nanometres. Astronomers find hydrogen in the stars by colours like that. Tap to lift it again.`);
    here = next;
    load(0, here);
    jump = -1;
    share = 0;
  };
  if (calm) refill();

  stage.run((dt, clock) => {
    now = clock + skip;
    const turning = calm ? 0.4 : now * TURN;
    const rings = cloud.uRings.value;
    if (jump >= 0) {
      const s = (now - jump) / JUMP;
      share = calm ? 1 : smooth(s) ;
      angle = (now - jump) * BEAT;
      const { up, upper } = wavelength();
      cloud.uWave.value.set(LIGHT[upper].colour);
      // Going down, light leaves while the cloud sways. Going up, it arrives first.
      const run = (now - jump) * 2.3;
      if (up) rings.set(8.6 - run, 8, 0.36, smooth((8.6 - run) / 2));
      else rings.set(run - 0.2, 8, 0.36, 1);
      if (share >= 1) { land(); if (calm) refill(); }
    } else if (rings.w > 0) {
      rings.x += dt * 2.3 * (LADDER[step].n > 2 ? -1 : 1);
      rings.w = Math.max(0, rings.w - dt * 0.35);
      if (calm) rings.w = 0;
    }
    const [a, b] = [Math.sqrt(1 - share), Math.sqrt(share)];
    cloud.uMix.value.set(a * Math.cos(turning), -a * Math.sin(turning), b * Math.cos(angle - turning), b * Math.sin(angle - turning));
    const [f, g] = [fitOf(here), fitOf(next)];
    const mixed = jump >= 0 ? share : 0;
    cloud.uGain.value = Math.exp(Math.log(f.gain) * (1 - mixed) + Math.log(g.gain) * mixed);
    cloud.uLevels.value.fromArray(f.levels.map((v, i) => v * (1 - mixed) + g.levels[i] * mixed));
    // The view follows the atom's size a little late, so that you see it shrink or grow
    const want = jump >= 0 ? Math.exp(Math.log(f.scale) * (1 - mixed) + Math.log(g.scale) * mixed) : f.scale;
    scale = calm ? want : scale * Math.pow(want / scale, 1 - Math.exp(-dt * 1.5));
    shared.uScale.value = scale;
    cloud.uLight.value = calm ? 1 : smooth((now - CLOUD_FROM) / (CLOUD_BY - CLOUD_FROM));

    if (!calm) {
      // One look at a time to begin with, then more and more
      const pace = now < 1 ? 0 : now < 4.5 ? 1.8 : Math.min(COUNT / 6, 1.8 * Math.exp((now - 4.5) * 1.35));
      owed = Math.min(owed + dt * pace, 700);
      const life = now < CLOUD_FROM ? 14 : 5;
      while (owed >= 1) { find(now, life * (0.6 + 0.8 * Math.random())); owed--; }
      places.needsUpdate = when.needsUpdate = true;
    }
    const crowd = calm ? 1 : smooth((now - 4.5) / 5);
    dots.uClock.value = calm ? 0 : now;
    dots.uSize.value = 7 - 4.4 * crowd;
    dots.uSpeck.value = 1 - 0.45 * crowd;

    azimuth += (drift.a + (calm ? 0 : 0.13)) * dt;
    height = Math.max(-1.45, Math.min(1.45, height + drift.h * dt));
    drift.a *= Math.exp(-dt * 3);
    drift.h *= Math.exp(-dt * 3);
    const back = new THREE.Vector3(Math.cos(height) * Math.cos(azimuth), Math.cos(height) * Math.sin(azimuth), Math.sin(height));
    const right = new THREE.Vector3(-Math.sin(azimuth), Math.cos(azimuth), 0);
    const up = back.clone().cross(right);
    cloud.uEye.value.copy(back).multiplyScalar(FAR);
    cloud.uTurn.value.set(right.x, up.x, back.x, right.y, up.y, back.y, right.z, up.z, back.z);
    dots.uBack.value.copy(cloud.uTurn.value).transpose();
    dots.uFar.value = FAR;
    dots.uRows.value = stage.rows;
    cloud.uTime.value = calm ? 0 : clock;
  }, () => {
    const aspect = size.w / size.h;
    shared.uAspect.value = aspect;
    shared.uTan.value = 0.40 * Math.max(1, 0.74 / aspect);
    shared.uShift.value = 0.15;
  });

  return {
    drag(dx, dy) {
      azimuth -= dx * 0.005;
      height = Math.max(-1.45, Math.min(1.45, height + dy * 0.005));
      if (!calm) { drift.a = -dx * 0.09; drift.h = dy * 0.09; }
    },
    tap() {
      if (jump >= 0) return;
      if (!calm && now < CLOUD_BY) {
        skip += CLOUD_BY - now;
        for (let i = 0; i < COUNT; i++) find(CLOUD_BY - 0.3 - 3 * Math.random(), 5);
        return;
      }
      step = (step + 1) % LADDER.length;
      next = stateOf(LADDER[step]);
      load(1, next);
      fitOf(next);
      jump = now;
      share = angle = 0;
      say(wavelength().up ? 'Light comes in, and the electron takes it.' : 'As the electron drops, its cloud sways, and light goes out.');
    },
    dispose() {
      tables.dispose();
      stage.dispose();
    },
  };
}
