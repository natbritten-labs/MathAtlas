import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { FLAT_VERTEX } from './shaders';

/**
 * The kinds of tulip. Colours are linear: the ground of the petal, the flame painted on it, how much of
 * the petal the flame takes, how far it feathers in from the edge, the colour at the foot, and the hem,
 * towards which the ground pales near its edge. Quiet kinds have no flame.
 */
interface Kind {
  ground: [number, number, number];
  flame: [number, number, number];
  much: number;
  feather: number;
  foot: [number, number, number];
  hem: [number, number, number];
}
type Colour = [number, number, number];
const quiet = (ground: Colour, hem: Colour, foot: Colour): Kind => ({ ground, flame: ground, much: 0, feather: 0, foot, hem });
const flamed = (ground: Colour, flame: Colour, much: number, feather: number, foot: Colour): Kind => ({ ground, flame, much, feather, foot, hem: ground });

export const KINDS = {
  crimsonFlame: flamed([0.86, 0.79, 0.68], [0.38, 0.006, 0.018], 0.36, 0.42, [0.72, 0.72, 0.42]),
  scarletFlame: flamed([0.90, 0.50, 0.060], [0.52, 0.030, 0.006], 0.42, 0.22, [0.72, 0.58, 0.08]),
  deepRed: quiet([0.36, 0.008, 0.016], [0.50, 0.030, 0.040], [0.10, 0.02, 0.05]),
  ivory: quiet([0.50, 0.41, 0.26], [0.66, 0.55, 0.38], [0.36, 0.40, 0.14]),
  apricot: quiet([0.80, 0.33, 0.13], [0.90, 0.56, 0.30], [0.78, 0.58, 0.18]),
  rose: quiet([0.68, 0.17, 0.23], [0.86, 0.50, 0.48], [0.82, 0.74, 0.56]),
  violetFlame: flamed([0.84, 0.79, 0.78], [0.17, 0.014, 0.18], 0.36, 0.42, [0.66, 0.68, 0.46]),
  nearlyBlack: quiet([0.075, 0.007, 0.040], [0.13, 0.016, 0.070], [0.04, 0.02, 0.04]),
  lilac: quiet([0.44, 0.21, 0.42], [0.66, 0.44, 0.62], [0.68, 0.64, 0.54]),
  strawFlame: flamed([0.86, 0.66, 0.26], [0.20, 0.020, 0.045], 0.34, 0.26, [0.72, 0.58, 0.12]),
  dusk: quiet([0.18, 0.070, 0.23], [0.34, 0.18, 0.39], [0.36, 0.32, 0.30]),
  plum: quiet([0.21, 0.022, 0.15], [0.36, 0.080, 0.27], [0.30, 0.24, 0.26]),
} satisfies Record<string, Kind>;
const LIST: Kind[] = Object.values(KINDS);
/** Differently painted petals of each kind */
const PAINTINGS = 2;
/** The place of a kind among the paintings */
export const paintOf = (kind: keyof typeof KINDS) => Object.keys(KINDS).indexOf(kind);

/** Paints a petal flat, from its foot (below) to its tip. The fourth channel is the relief of its fibres. */
const PETAL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uGround, uFlame, uFoot, uHem;
  uniform float uMuch, uFeather, uSeed;
  vec2 hash2(vec2 p) {
    p += uSeed * 17.3;
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0;
  }
  /** Smooth noise without the square corners that show when it is stretched along a petal */
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return 0.5 + 0.72 * mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
      mix(dot(hash2(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash2(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
  }
  void main() {
    float u = vUv.x * 2.0 - 1.0, v = vUv.y;
    // Fibres run from the foot and fan out, a little unsteadily
    float lane = u + 0.05 * (noise(vec2(u * 2.0, v * 2.0)) - 0.5) + 0.012 * (noise(vec2(u * 9.0, v * 6.0)) - 0.5);
    float side = abs(lane);
    // Fine fibres of several widths, each much longer than it is wide
    float broad = noise(vec2(lane * 8.0, v * 1.3 + 3.0));
    float fine = noise(vec2(lane * 26.0 + 5.0, v * 1.9));
    float hair = noise(vec2(lane * 70.0, v * 3.0 + 9.0));
    float silk = noise(vec2(lane * 150.0, v * 5.0 + 1.0));
    float fibre = 0.40 * broad + 0.30 * fine + 0.20 * hair + 0.10 * silk;
    // The flame climbs the middle rib and frays outwards along the fibres, thinner and paler as it goes
    float body = uMuch * smoothstep(0.02, 0.36, v) * (1.10 - 0.75 * smoothstep(0.45, 1.0, v));
    float reach = body - side + 0.75 * (fibre - 0.5) * smoothstep(0.02, 0.35, v);
    float flame = smoothstep(-0.055, 0.085, reach) * (0.72 + 0.28 * smoothstep(0.0, 0.3, reach));
    // From the edge, finer strokes slant down and inwards
    float slant = lane - sign(lane) * 0.26 * (1.0 - v);
    float stroke = 0.5 * noise(vec2(slant * 24.0 + 17.0, v * 2.2)) + 0.32 * noise(vec2(slant * 62.0, v * 3.6)) + 0.18 * noise(vec2(slant * 140.0, v * 5.0));
    float edge = min(1.0 - side, (1.0 - v) * 1.7 + 0.02);
    float feather = smoothstep(-0.06, 0.09, uFeather * smoothstep(0.15, 0.7, v) * (stroke * 2.4 - 0.62) - edge * 0.75) * 0.85;
    float paint = (uMuch > 0.0 ? max(flame, feather) : 0.0);
    vec3 ground = mix(uGround, uHem, smoothstep(0.42, 0.0, edge + 0.22 * (fibre - 0.5)));
    // Quiet kinds have no flame, but their fibres still carry more colour near the rib
    if (uMuch == 0.0) ground *= mix(vec3(1.0), uGround / max(max(uGround.r, uGround.g), uGround.b) * 0.80, smoothstep(0.40, 0.66, 0.5 * fibre + 0.5 * stroke + 0.10 * (0.5 - side)) * 0.75 * smoothstep(0.0, 0.3, edge));
    ground *= 0.90 + 0.20 * noise(vec2(lane * 3.0, v * 2.0 + 4.0));
    // Colour that has run a little way out of the flame
    ground *= mix(vec3(1.0), uFlame / max(max(uFlame.r, uFlame.g), uFlame.b), 0.30 * smoothstep(-0.42, 0.05, reach) * step(0.001, uMuch));
    vec3 c = mix(ground, uFlame * (0.80 + 0.40 * fine), paint);
    c = mix(uFoot, c, smoothstep(0.0, 0.24, v + 0.10 * (fine - 0.5) - 0.03 * side));
    // Veins branch from the rib. The rib itself is a soft groove.
    float vein = pow(1.0 - abs(2.0 * fract(lane * 9.0 + 0.6 * noise(vec2(lane * 5.0, v * 2.4))) - 1.0), 7.0);
    float rib = exp(-lane * lane * 260.0) * (1.0 - smoothstep(0.55, 0.95, v));
    c *= 0.95 + 0.10 * hair - 0.055 * vein - 0.10 * rib;
    // Pale and thin along the very edge
    c = mix(c, c * 0.65 + 0.30, 0.32 * smoothstep(0.07, 0.0, edge));
    float relief = 0.5 + 0.34 * (hair - 0.5) + 0.26 * (silk - 0.5) + 0.22 * (fine - 0.5) - 0.13 * vein - 0.15 * rib;
    gl_FragColor = vec4(sqrt(clamp(c, 0.0, 1.0)), clamp(relief, 0.0, 1.0));
  }
`;

/** Every petal that can be seen in the hall, painted once at the start */
export function paintPetals(renderer: THREE.WebGLRenderer, small: boolean): THREE.WebGLArrayRenderTarget {
  const target = new THREE.WebGLArrayRenderTarget(small ? 256 : 512, small ? 512 : 1024, LIST.length * PAINTINGS, {
    depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: small ? 4 : 8,
  });
  const uniforms = {
    uGround: { value: new THREE.Vector3() }, uFlame: { value: new THREE.Vector3() }, uFoot: { value: new THREE.Vector3() }, uHem: { value: new THREE.Vector3() },
    uMuch: { value: 0 }, uFeather: { value: 0 }, uSeed: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ vertexShader: FLAT_VERTEX, fragmentShader: PETAL_FRAGMENT, uniforms, depthTest: false, depthWrite: false });
  const easel = new THREE.Scene().add(screenFiller(material));
  const camera = new THREE.Camera();
  const before = renderer.getRenderTarget();
  LIST.forEach((kind, k) => {
    for (let p = 0; p < PAINTINGS; p++) {
      const layer = k * PAINTINGS + p;
      uniforms.uGround.value.fromArray(kind.ground);
      uniforms.uFlame.value.fromArray(kind.flame);
      uniforms.uFoot.value.fromArray(kind.foot);
      uniforms.uHem.value.fromArray(kind.hem);
      uniforms.uMuch.value = kind.much * (0.8 + 0.35 * p);
      uniforms.uFeather.value = kind.feather * (1.1 - 0.25 * p);
      uniforms.uSeed.value = 1 + layer;
      // The smaller copies are made once, after the last painting
      target.texture.generateMipmaps = layer === LIST.length * PAINTINGS - 1;
      renderer.setRenderTarget(target, layer);
      renderer.render(easel, camera);
    }
  });
  renderer.setRenderTarget(before);
  easel.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  material.dispose();
  return target;
}
