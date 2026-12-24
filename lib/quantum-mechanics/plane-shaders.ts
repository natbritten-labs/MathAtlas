/**
 * The scheme of plane.ts as WebGL 2 shaders. One texture holds ψ: red is R, green is I, blue is I
 * half a step earlier. A second holds the scene: red the potential, green 1 for wall, blue the
 * absorbing edge's factor. Both have the first row of the grid at the top of the picture.
 */

export const PLANE_VERTEX = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() { v_uv = vec2(0.5 + 0.5 * a_pos.x, 0.5 - 0.5 * a_pos.y); gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FETCH = `
uniform sampler2D u_psi;
uniform sampler2D u_scene;
uniform ivec2 u_size;
vec4 psi(ivec2 p) {
  if (p.x < 0 || p.y < 0 || p.x >= u_size.x || p.y >= u_size.y) return vec4(0.0);
  return texelFetch(u_psi, p, 0);
}`;

/** One half step. u_part 0 advances R from I; 1 advances I from R. u_f is dt/ħ (halved to start), u_c is ħ²/2mh². */
export const PLANE_STEP = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;
uniform int u_part;
uniform float u_f;
uniform float u_c;
${FETCH}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 w = texelFetch(u_psi, p, 0);
  vec4 s = texelFetch(u_scene, p, 0);
  if (s.g > 0.5) { o = vec4(0.0); return; }
  vec4 n = psi(p + ivec2(1, 0)) + psi(p - ivec2(1, 0)) + psi(p + ivec2(0, 1)) + psi(p - ivec2(0, 1));
  float d = 4.0 * u_c + s.r;
  if (u_part == 0) o = vec4((w.r + u_f * (d * w.g - u_c * n.g)) * s.b, w.g, w.b, 1.0);
  else o = vec4(w.r, (w.g - u_f * (d * w.r - u_c * n.r)) * s.b, w.g, 1.0);
}`;

/** Sums the density over blocks of cells, so that totals can be read back cheaply. */
export const PLANE_REDUCE = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;
uniform int u_block;
${FETCH}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * u_block;
  float s = 0.0;
  for (int j = 0; j < u_block; j++) for (int i = 0; i < u_block; i++) {
    vec4 w = psi(b + ivec2(i, j));
    s += w.r * w.r + w.g * w.b;
  }
  o = vec4(s, 0.0, 0.0, 1.0);
}`;

/** Draws ψ: phase as hue from a table, the square root of the density as brightness, matter on top. */
export const PLANE_DRAW = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 v_uv;
out vec4 o;
uniform float u_gain;
uniform int u_mode;
uniform sampler2D u_wheel;
${FETCH}
vec4 cell(ivec2 p) { return psi(p); }
void main() {
  vec2 q = v_uv * vec2(u_size) - 0.5;
  ivec2 a = ivec2(floor(q));
  vec2 t = q - vec2(a);
  vec4 w = mix(mix(cell(a), cell(a + ivec2(1, 0)), t.x), mix(cell(a + ivec2(0, 1)), cell(a + ivec2(1, 1)), t.x), t.y);
  vec4 s = texelFetch(u_scene, clamp(ivec2(v_uv * vec2(u_size)), ivec2(0), u_size - 1), 0);
  float im = 0.5 * (w.g + w.b);
  float b = clamp(u_gain * sqrt(w.r * w.r + im * im), 0.0, 1.0);
  float phase = atan(im, w.r) / 6.28318530718;
  vec3 hue = u_mode == 0 ? texture(u_wheel, vec2(fract(phase + 1.0), 0.5)).rgb : vec3(0.95, 0.97, 1.0);
  vec3 ground = vec3(0.039, 0.039, 0.102);
  if (s.r > 0.0) ground += vec3(0.42, 0.26, 0.10) * min(1.0, 0.45 + 1.2 * s.r);
  if (s.r < 0.0) ground += vec3(0.06, 0.24, 0.40) * min(1.0, 0.45 - 1.2 * s.r);
  vec3 c = mix(ground, hue, b);
  if (s.g > 0.5) c = vec3(0.58, 0.64, 0.72);
  o = vec4(c, 1.0);
}`;
