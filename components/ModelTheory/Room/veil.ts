import * as THREE from 'three';
import { chainPlace, type Chain } from '@/lib/model-theory/beyond';

const RAD = Math.PI / 180;
/** Steps along a chain are this far apart, where it runs away into the distance */
export const GAP = 3.1;
/** How sharply a chain turns where it is nearest */
const BEND = 0.62;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const toward = (right: number, up: number) => new THREE.Vector3(Math.sin(right * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), -Math.cos(right * RAD) * Math.cos(up * RAD));

/** How the veil opens, seen from the place where the picture rests: directions in degrees, for the first chain and for the last */
export interface Fan { near: [[number, number], [number, number]]; left: [[number, number], [number, number]]; right: [[number, number], [number, number]] }
export const WIDE: Fan = { near: [[-4, 1.5], [-12, 12.2]], left: [[-31, 2.6], [-37, 26]], right: [[21, 0.8], [17, 7.5]] };
export const TALL: Fan = { near: [[0, 2.0], [-3, 14]], left: [[-15, 3.2], [-19, 24]], right: [[13, 1.0], [11, 9]] };

/** One chain as a curve in space. Seen from the resting place, a chain's curve depends on its order alone, so no two cross. */
export interface Strand {
  chain: Chain;
  across: number;
  depth: number;
  far: number;
  middle: THREE.Vector3;
  left: THREE.Vector3;
  right: THREE.Vector3;
  colour: THREE.Color;
}

// Paper from ivory to plum, in the order of the chains
const PAPERS: [number, [number, number, number]][] = [
  [0, [1.0, 0.74, 0.42]], [0.16, [1.0, 0.62, 0.27]], [0.42, [1.0, 0.47, 0.13]], [0.54, [1.0, 0.33, 0.07]], [0.66, [1.0, 0.19, 0.045]], [0.84, [0.88, 0.10, 0.085]], [1, [0.60, 0.085, 0.27]],
];
function paperAt(across: number) {
  const i = Math.max(1, PAPERS.findIndex(([at]) => at >= across));
  const [[a, one], [b, two]] = [PAPERS[i - 1], PAPERS[i]];
  const t = (across - a) / (b - a);
  return new THREE.Color(mix(one[0], two[0], t), mix(one[1], two[1], t), mix(one[2], two[2], t));
}

export function strandOf(chain: Chain, fan: Fan): Strand {
  const { across, depth } = chainPlace(chain);
  const turn = ([a, b]: Fan['near']) => toward(mix(a[0], b[0], across), mix(a[1], b[1], across));
  const [near, left, right] = [turn(fan.near), turn(fan.left), turn(fan.right)];
  // The chains of c × c hang a little further off, so that none of them covers another
  const far = 15.5 * Math.pow(1.82, depth - (chain.power === 2 ? 0.55 : 1));
  const middle = near.addScaledVector(left, -BEND / 2).addScaledVector(right, -BEND / 2).multiplyScalar(far);
  return { chain, across, depth, far, middle, left, right, colour: paperAt(across) };
}

/** Chains begin to be counted a little to one side or the other, so that their lanterns do not stand in columns. c itself is in the middle. */
const shiftOf = (across: number) => ((across * 50 + 0.5) % 1) - 0.5;
/** Where step `step` of a chain hangs, counted from the resting eye */
export function hang(s: Strand, step: number, out = new THREE.Vector3()) {
  const t = ((step + shiftOf(s.across)) * GAP) / s.far;
  const root = Math.sqrt(t * t + BEND * BEND);
  out.copy(s.middle).addScaledVector(s.right, (s.far * (root + t)) / 2).addScaledVector(s.left, (s.far * (root - t)) / 2);
  out.y += s.far * 0.022 * Math.sin(2.1 * t + 3.5 * s.across) * Math.exp(-0.45 * t * t);
  return out;
}

/** The same, for the graphics card. Each column of uStrands is one chain. */
export const HANG = /* glsl */ `
  uniform sampler2D uStrands;
  uniform vec3 uRest;
  vec3 hang(int strand, float step_) {
    vec4 m = texelFetch(uStrands, ivec2(strand, 0), 0), l = texelFetch(uStrands, ivec2(strand, 1), 0), r = texelFetch(uStrands, ivec2(strand, 2), 0);
    float far = m.w, t = (step_ + fract(l.w * 50.0 + 0.5) - 0.5) * ${GAP.toFixed(2)} / far, root = sqrt(t * t + ${(BEND * BEND).toFixed(5)});
    vec3 p = uRest + m.xyz + r.xyz * far * (root + t) * 0.5 + l.xyz * far * (root - t) * 0.5;
    p.y += far * 0.022 * sin(2.1 * t + 3.5 * l.w) * exp(-0.45 * t * t);
    return p;
  }
`;
