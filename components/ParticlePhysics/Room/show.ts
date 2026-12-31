import * as THREE from 'three';
import { legAt, radiusAt, seeded, string, type ChamberEvent } from '@/lib/particle-physics/chamber-events';
import { bubbleDensity, chargeOf, momentum, type Leg } from '@/lib/particle-physics/bubble-chamber';
import { make, type Spec } from './events';
import { BUBBLE_FRAGMENT, BUBBLE_VERTEX, DISSOLVE, LINGER } from './shaders';

/** Bubbles along a cm of a fast track. Real ones are far smaller and closer together. */
const PER_CM = 12;
/** One in so many is a large one, and the rest are fine */
const LARGE = 0.12;
/** How far bubbles stray from the path, cm */
const STRAY = 0.032;
/** Seconds of watching for each billionth of a second */
const PACE = 0.8;

/** The first electron is watched from close by and is slowed down further to begin with */
const seconds = (type: Spec['type'], ns: number) => PACE * ns + (type === 'electron' ? 5.6 * (1 - Math.exp(-ns / 0.26)) : 0);

/** One event in the tank, as bubbles */
export interface Shown {
  spec: Spec;
  event: ChamberEvent;
  mesh: THREE.Group;
  start: number;
  end: number;
  /** When the particle reached this place, on the room's clock */
  when(leg: Leg): number;
  uniforms: { uNow: { value: number }; uEnd: { value: number }; uPick: { value: number }; uPicked: { value: number } };
}

/** `fine` below 1 makes do with fewer bubbles */
export function show(spec: Spec, field: number, beam: number, start: number, fine: number, shared: Record<string, THREE.IUniform>): Shown {
  const event = make(spec, field, beam);
  const rng = seeded(spec.seed + 5);
  const perCm = PER_CM * fine;
  const at: number[] = [];
  const life: number[] = [];
  event.tracks.forEach((track, i) => {
    const q = chargeOf(track.kind);
    let n = 0;
    for (const s of string(track, perCm, rng)) {
      const leg = legAt(track, s);
      const next = track.legs[Math.min(track.legs.length - 1, track.legs.indexOf(leg, n) + 1)];
      n = track.legs.indexOf(leg, n);
      const k = next.s > leg.s ? (s - leg.s) / (next.s - leg.s) : 0;
      // In tight curls they are drawn smaller and closer in, so that the turns stay apart
      const curl = Math.max(0.42, Math.min(1, Math.sqrt(radiusAt(leg, field) / 4)));
      // Where they crowd along a slow particle they push one another aside, so its thread is thicker
      const crowd = Math.sqrt(Math.min(9, bubbleDensity(momentum(leg.p) / leg.p[0])));
      const stray = STRAY * curl * (0.4 + 0.6 * crowd ** 1.7);
      for (let j = 0; j < 3; j++) at.push(leg.at[j] + k * (next.at[j] - leg.at[j]) + stray * (rng() + rng() + rng() - 1.5) * 2);
      const size = rng() < LARGE ? 0.085 + 0.055 * rng() : 0.028 + 0.042 * rng() ** 1.5;
      at.push(size * curl * (0.88 + 0.12 * crowd));
      life.push(seconds(spec.type, leg.t) + 0.12 * rng(), rng(), q, i);
    }
  });
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  geometry.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(life), 4));
  geometry.instanceCount = at.length / 4;
  const uniforms = { uNow: { value: 0 }, uEnd: { value: 1e9 }, uPick: { value: -1 }, uPicked: { value: 0 } };
  const mesh = new THREE.Group();
  for (const mirror of [1, 0]) {
    const bubbles = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      vertexShader: BUBBLE_VERTEX, fragmentShader: BUBBLE_FRAGMENT, uniforms: { ...shared, ...uniforms, uMirror: { value: mirror } },
      transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    bubbles.frustumCulled = false;
    bubbles.renderOrder = 2 - mirror;
    mesh.add(bubbles);
  }
  return { spec, event, mesh, start, end: Infinity, uniforms, when: (leg) => start + seconds(spec.type, leg.t) };
}

export const over = (s: Shown, now: number) => now > s.end + LINGER + DISSOLVE;
