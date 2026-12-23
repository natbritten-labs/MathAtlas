/**
 * Phase portraits: every point z is painted with a colour for the argument of f(z), and its
 * modulus shows as shading. The colour rule exists twice, here for the processor and as GLSL for
 * the graphics card, and both are fed by the same formula (see formula.ts and glsl.ts).
 */
import type { Complex } from './arithmetic';
import { GLSL_LIBRARY, programGlsl } from './glsl';
import type { Formula, Program } from './formula';

/** The part of the plane on show: its centre, and half its width. The height follows from the picture's shape. */
export interface View {
  re: number;
  im: number;
  half: number;
}

/**
 * 'wheel': hues of equal lightness, red for positive reals, then yellow-green for i, cyan for −1, violet for −i.
 * 'blue-yellow': no red–green differences at all. Positive reals are light, i is yellow, −1 is dark, −i is blue.
 */
export type Palette = 'wheel' | 'blue-yellow';

export interface Shading {
  palette: Palette;
  /** Steps of shading: one per doubling of |f| and twelve per turn of the phase. */
  contours: boolean;
}

const fract = (v: number) => v - Math.floor(v);
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gammaCurve = (v: number) => {
  const c = Math.max(0, Math.min(1, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
};

/** OKLab to 8-bit sRGB. */
function oklab(L: number, a: number, b: number, out: Uint8ClampedArray | number[], o: number) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  out[o] = 255 * gammaCurve(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  out[o + 1] = 255 * gammaCurve(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  out[o + 2] = 255 * gammaCurve(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}

/** Paint the value w into out[o..o+3] as RGBA. Undefined values are grey. */
export function paintValue(w: Complex, shading: Shading, out: Uint8ClampedArray | number[], o: number): void {
  out[o + 3] = 255;
  const m = Math.hypot(w.re, w.im);
  if (Number.isNaN(m)) {
    out[o] = out[o + 1] = out[o + 2] = 70;
    return;
  }
  const phase = m === 0 || m === Infinity ? 0 : Math.atan2(w.im, w.re);
  paintPhase(phase, m === 0 ? -1e6 : m === Infinity ? 1e6 : Math.log2(m), shading, out, o);
}

function paintPhase(phase: number, log2m: number, { palette, contours }: Shading, out: Uint8ClampedArray | number[], o: number) {
  let L: number;
  let a: number;
  let b: number;
  if (palette === 'wheel') {
    L = 0.72;
    a = 0.135 * Math.cos(phase + 0.5);
    b = 0.135 * Math.sin(phase + 0.5);
  } else {
    L = 0.62 + 0.26 * Math.cos(phase);
    a = 0;
    b = 0.15 * Math.sin(phase);
  }
  if (contours) {
    L *= (0.82 + 0.18 * fract(log2m)) * (0.9 + 0.1 * fract((phase * 6) / Math.PI));
  }
  const far = smooth(4, 13, Math.abs(log2m));
  const end = log2m < 0 ? 0.1 : 0.98;
  L += (end - L) * far;
  const keep = 1 - 0.85 * far;
  oklab(L, a * keep, b * keep, out, o);
}

/** A CSS colour for a phase angle, at modulus 1: for arrows, wheels and legends. */
export function phaseCss(phase: number, palette: Palette): string {
  const c = [0, 0, 0, 0];
  paintPhase(phase, 0, { palette, contours: false }, c, 0);
  return `rgb(${c.slice(0, 3).map(Math.round).join(', ')})`;
}

/** Fill rows [from, to) of an RGBA image of the portrait of f, sampled at pixel centres. */
export function paintRows(
  f: (re: number, im: number) => Complex,
  view: View,
  width: number,
  height: number,
  shading: Shading,
  data: Uint8ClampedArray,
  from = 0,
  to = height,
): void {
  const px = (2 * view.half) / width;
  for (let j = from; j < to; j++) {
    const im = view.im + (height / 2 - j - 0.5) * px;
    for (let i = 0; i < width; i++) paintValue(f(view.re + (i + 0.5 - width / 2) * px, im), shading, data, 4 * (j * width + i));
  }
}

/**
 * Whether single precision still separates neighbouring pixels of this view. Beyond that the
 * picture is painted by the processor, which has twice the digits.
 */
export function gpuResolves(view: View, width: number): boolean {
  const pixel = (2 * view.half) / Math.max(1, width);
  return pixel > 4e-7 * Math.max(Math.abs(view.re) + view.half, Math.abs(view.im) + view.half);
}

/** Smallest half-width a portrait zooms to: past this, double precision shows its grain too. */
export const minHalf = (view: View) => 1e-11 * Math.max(1, Math.abs(view.re), Math.abs(view.im));
export const MAX_HALF = 1e4;

export const PORTRAIT_VERTEX = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

/** The fragment shader that paints one program. */
export function portraitFragment(p: Program): string {
  return `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;
uniform vec2 u_centre;
uniform vec2 u_size;
uniform float u_pixel;
uniform int u_palette;
uniform int u_contours;
uniform vec2 u_param[${Math.max(1, p.params.length)}];
${GLSL_LIBRARY}
${programGlsl(p)}
vec3 srgb(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  vec3 c = clamp(vec3(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s), 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
void main() {
  vec2 q = u_centre + (gl_FragCoord.xy - 0.5 * u_size) * u_pixel;
  vec3 w = f_eval(nrm(q.x, q.y, 0.0));
  if (abs(w.z) > 1.0e8) { outColor = vec4(vec3(70.0 / 255.0), 1.0); return; }
  bool zero = w.x == 0.0 && w.y == 0.0;
  float phase = zero ? 0.0 : angle(w.y, w.x);
  float lm = zero ? -1.0e6 : 0.5 * log2(w.x * w.x + w.y * w.y) + w.z;
  vec3 lab = u_palette == 0 ? vec3(0.72, 0.135 * cos(phase + 0.5), 0.135 * sin(phase + 0.5)) : vec3(0.62 + 0.26 * cos(phase), 0.0, 0.15 * sin(phase));
  if (u_contours == 1) lab.x *= (0.82 + 0.18 * fract(lm)) * (0.9 + 0.1 * fract(phase * 6.0 / PI));
  float far = smoothstep(4.0, 13.0, abs(lm));
  lab.x = mix(lab.x, lm < 0.0 ? 0.1 : 0.98, far);
  lab.yz *= 1.0 - 0.85 * far;
  outColor = vec4(srgb(lab), 1.0);
}`;
}

/** Anything a portrait can be drawn of: a formula (drawn by the graphics card when it can) or any function of x and y. */
export type Paintable = Formula | ((re: number, im: number) => Complex);
