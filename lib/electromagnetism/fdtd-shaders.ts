/** The scheme of fdtd.ts as WebGL 2 shaders: red and green are the two parts of Ez, blue Hx, alpha Hy. Row 0 is the top of the picture. */
import { DT, PML } from './fdtd';

export const FULL_VERTEX = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() { v_uv = vec2(0.5 + 0.5 * a_pos.x, 0.5 - 0.5 * a_pos.y); gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D u_f;
uniform sampler2D u_matter;
uniform ivec2 u_size;
const float DT = ${DT.toFixed(4)};
const float D = ${PML.toFixed(1)};
vec4 at(ivec2 p) { return (p.x < 0 || p.y < 0 || p.x >= u_size.x || p.y >= u_size.y) ? vec4(0.0) : texelFetch(u_f, p, 0); }
float rate(float p, int n) { float d = max(max(D - 0.5 - p, p - (float(n) - 0.5 - D)), 0.0) / D; return ${(4 * 9.2).toFixed(2)} * d * d * d / (2.0 * D); }
vec2 pair(float r) { float a = exp(-r * DT); return vec2(a, r > 1e-6 ? (1.0 - a) / r : DT); }
`;

export const TANK_H = `${HEAD}
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 f = texelFetch(u_f, p, 0);
  vec4 r = at(p + ivec2(1, 0));
  vec4 b = at(p + ivec2(0, 1));
  vec2 x = pair(rate(float(p.x) + 0.5, u_size.x));
  vec2 y = pair(rate(float(p.y) + 0.5, u_size.y));
  float e = f.r + f.g;
  o = vec4(f.r, f.g, y.x * f.b - y.y * (b.r + b.g - e), x.x * f.a + x.y * (r.r + r.g - e));
}`;

/** u_feed[i] = (x, y, value, 0); u_beam = (x, y0, half-width, on) with u_wave = (sin, cos of phase, k sin θ). */
export const TANK_E = `${HEAD}
uniform vec4 u_feed[16];
uniform int u_feeds;
uniform vec4 u_beam;
uniform vec4 u_wave;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 f = texelFetch(u_f, p, 0);
  vec4 m = texelFetch(u_matter, p, 0);
  if (m.g > 0.5) { o = vec4(0.0, 0.0, f.b, f.a); return; }
  vec2 x = pair(rate(float(p.x), u_size.x) + m.b);
  vec2 y = pair(rate(float(p.y), u_size.y) + m.b);
  float a = x.x * f.r + m.r * x.y * (f.a - at(p - ivec2(1, 0)).a);
  float b = y.x * f.g - m.r * y.y * (f.b - at(p - ivec2(0, 1)).b);
  float s = 0.0;
  for (int i = 0; i < u_feeds; i++) {
    vec2 d = vec2(p) - u_feed[i].xy;
    float q = dot(d, d);
    if (q < 9.0) s += u_feed[i].z * exp(-q / 1.5);
  }
  if (u_beam.w > 0.5 && p.x == int(u_beam.x)) {
    float v = (float(p.y) - u_beam.y) / u_beam.z;
    float ph = u_wave.z * (float(p.y) - u_beam.y);
    s += u_wave.w * exp(-v * v) * (u_wave.x * cos(ph) - u_wave.y * sin(ph));
  }
  o = vec4(a + 0.5 * DT * s, b + 0.5 * DT * s, f.b, f.a);
}`;

/** Running average of E², for the brightness of a steady wave. */
export const TANK_GLOW = `${HEAD}
uniform sampler2D u_old;
uniform float u_mix;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 f = texelFetch(u_f, p, 0);
  float e = f.r + f.g;
  o = vec4(mix(texelFetch(u_old, p, 0).r, 2.0 * e * e, u_mix), 0.0, 0.0, 1.0);
}`;

export const TANK_DRAW = `${HEAD}
uniform sampler2D u_glow;
uniform float u_gain;
uniform float u_edge;
uniform int u_mode;
in vec2 v_uv;
out vec4 o;
vec2 cell(ivec2 p) { p = clamp(p, ivec2(0), u_size - 1); vec4 f = texelFetch(u_f, p, 0); return vec2(f.r + f.g, texelFetch(u_glow, p, 0).r); }
void main() {
  // Only the open part of the tank: the absorbing edge is left out of the picture.
  vec2 at = u_edge + v_uv * (vec2(u_size) - 2.0 * u_edge);
  vec2 q = at - 0.5;
  ivec2 a = ivec2(floor(q));
  vec2 t = q - vec2(a);
  vec2 w = mix(mix(cell(a), cell(a + ivec2(1, 0)), t.x), mix(cell(a + ivec2(0, 1)), cell(a + ivec2(1, 1)), t.x), t.y);
  vec4 m = texelFetch(u_matter, clamp(ivec2(at), ivec2(0), u_size - 1), 0);
  vec3 ground = vec3(0.039, 0.039, 0.102);
  if (m.r < 0.95) ground = vec3(0.07, 0.17, 0.24);
  if (m.b > 0.01) ground = vec3(0.13, 0.10, 0.09);
  vec3 c;
  if (u_mode == 0) {
    float v = clamp(u_gain * w.x, -1.5, 1.5);
    float s = 1.0 - exp(-1.6 * abs(v));
    vec3 hot = v > 0.0 ? vec3(0.98, 0.75, 0.14) : vec3(0.49, 0.36, 0.98);
    c = mix(ground, hot, s) + vec3(1.0, 0.95, 0.9) * pow(s, 6.0) * 0.55;
  } else {
    float s = 1.0 - exp(-1.8 * u_gain * sqrt(max(0.0, w.y)));
    c = mix(ground, vec3(0.75, 0.52, 0.99), s) + vec3(0.6, 0.65, 0.5) * pow(s, 4.0);
  }
  if (m.g > 0.5) c = vec3(0.58, 0.64, 0.72);
  o = vec4(c, 1.0);
}`;
