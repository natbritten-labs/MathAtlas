import type { Bounds, Charge } from '@/lib/electromagnetism/charges';
import { K_E } from '@/lib/electromagnetism/constants';
import { makeGpu } from '../shared/gl';

/** The backdrop of the field table on the graphics card: potential, equipotentials and thousands of drifting specks. */

export const MAX_CHARGES = 12;
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec3 u_q[${MAX_CHARGES}];
uniform int u_n;
uniform vec4 u_box;
vec3 field(vec2 p) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < u_n; i++) {
    vec2 d = p - u_q[i].xy;
    float r = max(0.002, length(d));
    s += vec3(d / r, 1.0) * vec3(vec2(u_q[i].z / (r * r)), u_q[i].z / r);
  }
  return s;
}
`;
const MOVE = `${HEAD}
uniform sampler2D u_p;
uniform float u_dt;
uniform float u_seed;
out vec4 o;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 s = texelFetch(u_p, c, 0);
  vec2 p = s.xy;
  vec2 e = field(p).xy;
  float m = length(e);
  float v = 0.012 * pow(m * 0.02, 0.35);
  vec2 q = p + (m > 0.0 ? e / m : vec2(0.0)) * min(v, 0.12) * u_dt;
  float life = s.z - u_dt;
  bool gone = life < 0.0 || q.x < u_box.x || q.x > u_box.y || q.y < u_box.z || q.y > u_box.w;
  for (int i = 0; i < u_n; i++) if (distance(q, u_q[i].xy) < 0.0045) gone = true;
  if (gone) {
    vec2 k = vec2(c) + u_seed * 17.0;
    q = mix(u_box.xz, u_box.yw, vec2(hash(k), hash(k + 71.3)));
    p = q;
    life = 1.0 + 4.0 * hash(k + 13.7);
  }
  o = vec4(q, life, m);
}`;
const POINT_V = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D u_p;
uniform vec4 u_box;
uniform float u_size;
in vec2 a_pos;
out float v_a;
void main() {
  int w = textureSize(u_p, 0).x;
  vec4 s = texelFetch(u_p, ivec2(gl_VertexID % w, gl_VertexID / w), 0);
  vec2 u = (s.xy - u_box.xz) / (u_box.yw - u_box.xz);
  gl_Position = vec4(2.0 * u - 1.0 + 0.0 * a_pos, 0.0, 1.0);
  gl_PointSize = u_size;
  v_a = clamp(0.10 + 0.16 * log2(1.0 + s.w * 0.004), 0.05, 0.75);
}`;
const POINT_F = `#version 300 es
precision highp float;
in float v_a;
out vec4 o;
void main() { vec2 d = gl_PointCoord - 0.5; float a = v_a * smoothstep(0.5, 0.1, length(d)); o = vec4(vec3(1.0, 0.78, 0.25) * a, a); }`;
const FADE = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D u_old;
uniform float u_keep;
out vec4 o;
void main() { o = max(vec4(0.0), texelFetch(u_old, ivec2(gl_FragCoord.xy), 0) * u_keep - 0.0015); }`;
const SHOW = `${HEAD}
uniform sampler2D u_trail;
uniform float u_step;
uniform float u_lines;
in vec2 v_uv;
out vec4 o;
void main() {
  vec2 p = vec2(mix(u_box.x, u_box.y, v_uv.x), mix(u_box.w, u_box.z, v_uv.y));
  float v = field(p).z;
  float t = v / (abs(v) + 900.0);
  vec3 c = vec3(0.039, 0.039, 0.102) + (t > 0.0 ? vec3(0.42, 0.13, 0.17) : vec3(0.06, 0.23, 0.42)) * abs(t);
  float f = v / u_step;
  float w = fwidth(f);
  float near = abs(fract(f - 0.5) - 0.5) / max(w, 1e-6);
  float line = (1.0 - smoothstep(0.5, 1.5, near)) * (1.0 - smoothstep(0.12, 0.35, w)) * u_lines;
  c = mix(c, t > 0.0 ? vec3(0.98, 0.55, 0.62) : vec3(0.35, 0.78, 0.98), 0.42 * line);
  vec3 g = texture(u_trail, vec2(v_uv.x, 1.0 - v_uv.y)).rgb;
  c += 0.62 * g / (1.0 + 1.1 * g.r);
  o = vec4(c, 1.0);
}`;

export interface Backdrop {
  frame(charges: readonly Charge[], box: Bounds, dt: number, options: { dust: boolean; lines: boolean }): void;
  dispose(): void;
}

export function gpuBackdrop(canvas: HTMLCanvasElement, side: number): Backdrop | null {
  const g = makeGpu(canvas);
  if (!g) return null;
  const { gl } = g;
  const move = g.pass(MOVE, { u_p: 0 });
  const fade = g.pass(FADE, { u_old: 0 });
  const show = g.pass(SHOW, { u_trail: 0 });
  const points = g.program(POINT_V, POINT_F);
  if (!move || !fade || !show || !points) return null;
  const place = [g.texture(side, side, null), g.texture(side, side, null)];
  const placeAt = place.map((t) => g.frame(t));
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
  let trail: (WebGLTexture | null)[] = [];
  let trailAt: (WebGLFramebuffer | null)[] = [];
  let size = [0, 0];
  let a = 0;
  let b = 0;
  let seed = 1;
  const q = new Float32Array(3 * MAX_CHARGES);
  const uni = { box: gl.getUniformLocation(points, 'u_box'), size: gl.getUniformLocation(points, 'u_size'), p: gl.getUniformLocation(points, 'u_p') };
  return {
    frame(charges, box, dt, { dust, lines }) {
      const [w, h] = [canvas.width, canvas.height];
      if (size[0] !== w || size[1] !== h) {
        trail = [g.texture(w, h, null, true), g.texture(w, h, null, true)];
        trailAt = trail.map((t) => g.frame(t));
        for (const f of trailAt) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        size = [w, h];
      }
      charges.slice(0, MAX_CHARGES).forEach((c, i) => q.set([c.x, c.y, K_E * c.q], 3 * i));
      const n = Math.min(MAX_CHARGES, charges.length);
      const common = (p: typeof move) => {
        p.use();
        gl.uniform3fv(p.at('u_q'), q);
        gl.uniform1i(p.at('u_n'), n);
        gl.uniform4f(p.at('u_box'), box.x0, box.x1, box.y0, box.y1);
      };
      if (dt > 0) {
        common(move);
        gl.uniform1f(move.at('u_dt'), Math.min(0.04, dt));
        gl.uniform1f(move.at('u_seed'), (seed = (seed * 1.37 + 0.71) % 97));
        g.bind(0, place[a]);
        move.draw(placeAt[1 - a], side, side);
        a = 1 - a;
        fade.use();
        gl.uniform1f(fade.at('u_keep'), dust ? 0.955 : 0);
        g.bind(0, trail[b]);
        fade.draw(trailAt[1 - b], w, h);
        b = 1 - b;
        if (dust) {
          gl.useProgram(points);
          gl.uniform1i(uni.p, 0);
          gl.uniform4f(uni.box, box.x0, box.x1, box.y0, box.y1);
          gl.uniform1f(uni.size, Math.max(1.6, w / 640));
          g.bind(0, place[a]);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.drawArrays(gl.POINTS, 0, side * side);
          gl.disable(gl.BLEND);
        }
      }
      common(show);
      gl.uniform1f(show.at('u_step'), 100);
      gl.uniform1f(show.at('u_lines'), lines ? 1 : 0);
      g.bind(0, trail[b]);
      show.draw(null, w, h);
    },
    dispose: () => g.dispose(),
  };
}
