import type { Feather } from '@/lib/lemons-and-signals/train';

/** How a train is held. `rise` and `open` run from 0 to 1, `size` is its length, `shake` how hard it rattles. */
export interface Hold { rise: number; open: number; size: number; shake: number }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const soft = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

/** Where the train is fixed to the bird, behind his back */
const ROOT = { y: 0.435, z: -0.085 };
/** Folded, it hangs back and a little down: this far from upright */
const DOWN = 1.86;

/** The same feather bends in the shader and here, where it is needed to find what was tapped */
export const POSE = /* glsl */ `
  uniform vec4 uHold;  // rise, open, size, shake
  uniform float uTime;
  float soft(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  vec2 stages(float angle, float lag) {
    float late = 0.42 * lag + 0.20 * abs(angle) / 1.8;
    return vec2(soft(uHold.x * 1.62 - late), soft(uHold.y * 1.62 - late));
  }
  vec3 place(float d, float angle, float lag, float seed) {
    vec2 s = stages(angle, lag);
    float D = d * uHold.z;
    float a = angle * mix(0.02, 1.0, s.y) + s.y * (0.010 * d * sin(uTime * 0.8 + angle * 1.7) + uHold.w * 0.0045 * d * sin(uTime * 61.0 + seed * 6.28));
    float psi = angle * 0.72, w = uHold.z * (0.050 + 0.17 * smoothstep(0.0, 0.7, d) * (1.0 - 0.45 * smoothstep(0.7, 1.2, d))) * min(1.0, d * 12.0);
    // Folded, no two neighbours end at quite the same place
    D += (1.0 - s.y) * uHold.z * 0.085 * sin(angle * 43.0) * min(1.0, d * 2.0);
    vec3 p = vec3(sin(a) * D, cos(a) * D, 0.0);
    p += (1.0 - s.y) * vec3(sin(psi) * w, 0.0, (cos(psi) - 1.0) * w * 0.8);
    p.z += s.y * (0.15 * d * D - 0.02 * lag * d);
    p.y -= s.y * 0.05 * d * D * sin(angle) * sin(angle);
    float b = (1.0 - s.x) * ${DOWN.toFixed(2)};
    p.yz = vec2(p.y * cos(b) + p.z * sin(b), -p.y * sin(b) + p.z * cos(b));
    p += vec3(0.0, ${ROOT.y}, ${ROOT.z});
    // It lies on the ground where it would go into it
    float ground = 0.012 + 0.02 * (1.0 - lag);
    p.y = ground + 0.5 * (p.y - ground + sqrt((p.y - ground) * (p.y - ground) + 0.0012));
    return p;
  }
`;

export function place(f: Feather, lag: number, d: number, h: Hold): [number, number, number] {
  const late = 0.42 * lag + (0.2 * Math.abs(f.angle)) / 1.8;
  const [rise, open] = [soft(h.rise * 1.62 - late), soft(h.open * 1.62 - late)];
  const D = d * h.size + (1 - open) * h.size * 0.085 * Math.sin(f.angle * 43) * Math.min(1, d * 2);
  const a = f.angle * (0.02 + 0.98 * open);
  const psi = f.angle * 0.72;
  const w = h.size * (0.050 + 0.17 * soft(d / 0.7) * (1 - 0.45 * soft((d - 0.7) / 0.5))) * Math.min(1, d * 12);
  const x = Math.sin(a) * D + (1 - open) * Math.sin(psi) * w;
  let y = Math.cos(a) * D - open * 0.05 * d * D * Math.sin(f.angle) ** 2;
  let z = (1 - open) * (Math.cos(psi) - 1) * w * 0.8 + open * (0.15 * d * D - 0.02 * lag * d);
  const b = (1 - rise) * DOWN;
  [y, z] = [y * Math.cos(b) + z * Math.sin(b) + ROOT.y, -y * Math.sin(b) + z * Math.cos(b) + ROOT.z];
  const ground = 0.012 + 0.02 * (1 - lag);
  y = ground + 0.5 * (y - ground + Math.sqrt((y - ground) ** 2 + 0.0012));
  return [x, y, z];
}

/** 0 for the outermost rank, and up to 1 for the scales in the middle */
export const lagOf = (f: Feather) => (f.kind === 'scale' ? 1 : Math.max(0, f.rank) / 9);
