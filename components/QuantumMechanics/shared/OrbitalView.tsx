'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { phaseCss, type Palette } from '@/lib/complex/portrait';
import { makeCloud, type Cloud } from '@/lib/quantum-mechanics/cloud';
import type { Orbital } from '@/lib/quantum-mechanics/hydrogen';
import { BOHR } from '@/lib/quantum-mechanics/units';
import { INK, disc, fmt, label, line, useCanvas } from './kit';
import { Turntable, type View } from './Turntable';

/**
 * A hydrogen state, or a mixture of two, as a cloud: rays marched through the exact wave, hue for
 * its phase and thickness for its density. Without WebGL2 the middle slice is drawn instead.
 */

const VERTEX = `#version 300 es
layout(location = 0) in vec2 a_pos;
out vec2 v_p;
void main() { v_p = a_pos; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 v_p;
out vec4 o;
uniform sampler3D u_cloud;
uniform sampler2D u_wheel;
uniform vec4 u_c;      // weights of the two states: re, im, re, im
uniform vec4 u_view;   // cos and sin of turn, cos and sin of tilt
uniform float u_gain;
uniform float u_cut;
vec4 wave(vec3 p) {
  vec3 q = p * 0.5 + 0.5;
  vec4 s = texture(u_cloud, q);
  float re = u_c.x * s.r - u_c.y * s.g + u_c.z * s.b - u_c.w * s.a;
  float im = u_c.x * s.g + u_c.y * s.r + u_c.z * s.a + u_c.w * s.b;
  return vec4(re, im, re * re + im * im, 0.0);
}
vec3 place(vec2 xy, float depth) {
  // Undo the tilt, then the turn. At rest x points right, z up, and y away from the reader.
  float z = xy.y * u_view.z + depth * u_view.w;
  float b = xy.y * u_view.w - depth * u_view.z;
  return vec3(xy.x * u_view.x + b * u_view.y, b * u_view.x - xy.x * u_view.y, z);
}
vec3 hue(vec4 w) { return texture(u_wheel, vec2(fract(atan(w.y, w.x) / 6.28318530718 + 1.0), 0.5)).rgb; }
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 ground = vec3(0.039, 0.039, 0.102);
  float r2 = dot(v_p, v_p);
  if (r2 >= 1.0) { o = vec4(ground, 1.0); return; }
  float far = sqrt(1.0 - r2);
  float near = u_cut > 0.5 ? 0.0 : far;
  const int STEPS = 110;
  float dt = (near + far) / float(STEPS);
  vec3 c = vec3(0.0);
  float left = 1.0;
  if (u_cut > 0.5) {
    // The cut face: the wave in the plane itself, bright where it is dense.
    vec4 w = wave(place(v_p, 0.0));
    float a = clamp(sqrt(w.z) * sqrt(u_gain) * 0.42, 0.0, 0.96);
    c = hue(w) * a;
    left = 1.0 - a;
  }
  float t = near - dt * noise(gl_FragCoord.xy);
  for (int i = 0; i < STEPS; i++) {
    if (left < 0.01) break;
    vec4 w = wave(place(v_p, t));
    float a = 1.0 - exp(-u_gain * w.z * dt);
    float light = u_cut > 0.5 ? 0.4 : 0.62 + 0.38 * (t + 1.0) * 0.5;
    c += left * a * hue(w) * light;
    left *= 1.0 - a;
    t -= dt;
  }
  o = vec4(c + left * ground, 1.0);
}`;

/** IEEE half-precision floats, which every WebGL2 card can smooth between. */
function halfFloats(data: Float32Array, scale: number): Uint16Array {
  const out = new Uint16Array(data.length);
  const f = new Float32Array(1);
  const u = new Uint32Array(f.buffer);
  for (let i = 0; i < data.length; i++) {
    f[0] = data[i] * scale;
    const x = u[0];
    const e = ((x >>> 23) & 255) - 112;
    if (e > 0) out[i] = ((x >>> 16) & 0x8000) | (e << 10) | ((x >>> 13) & 0x3ff);
    else if (e > -10) out[i] = ((x >>> 16) & 0x8000) | (((x & 0x7fffff) | 0x800000) >>> (14 - e));
  }
  return out;
}

interface Drawer {
  load(c: Cloud, scale: number): void;
  wheel(p: Palette): void;
  draw(weights: [number, number, number, number], view: View, gain: number, cut: boolean): void;
  dispose(): void;
}

function makeDrawer(canvas: HTMLCanvasElement): Drawer | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  const p = gl.createProgram();
  if (!vs || !fs || !p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p);
  const at = (n: string) => gl.getUniformLocation(p, n);
  const [uC, uView, uGain, uCut] = ['u_c', 'u_view', 'u_gain', 'u_cut'].map(at);
  gl.uniform1i(at('u_cloud'), 0);
  gl.uniform1i(at('u_wheel'), 1);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const cloud = gl.createTexture();
  const wheel = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, cloud);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, wheel);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  return {
    load(c, scale) {
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, c.n, c.n, c.n, 0, gl.RGBA, gl.HALF_FLOAT, halfFloats(c.data, scale));
    },
    wheel(palette) {
      const px = new Uint8Array(256 * 4);
      for (let i = 0; i < 256; i++) {
        const m = phaseCss((i / 256) * 2 * Math.PI, palette).match(/\d+(\.\d+)?/g) ?? ['255', '255', '255'];
        px.set([Number(m[0]), Number(m[1]), Number(m[2]), 255], 4 * i);
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    },
    draw(w, v, gain, cut) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(uC, ...w);
      gl.uniform4f(uView, Math.cos(v.turn), Math.sin(v.turn), Math.cos(v.tilt), Math.sin(v.tilt));
      gl.uniform1f(uGain, gain);
      gl.uniform1f(uCut, cut ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** The slice facing the reader, for browsers without WebGL2, on a coarse grid of points. */
function drawSlice(ctx: CanvasRenderingContext2D, side: number, c: Cloud, w: [number, number, number, number], v: View, gain: number, palette: Palette) {
  const N = 120;
  const cell = side / N;
  const [ca, sa, ct, st] = [Math.cos(v.turn), Math.sin(v.turn), Math.cos(v.tilt), Math.sin(v.tilt)];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const X = (2 * (i + 0.5)) / N - 1;
      const Y = 1 - (2 * (j + 0.5)) / N;
      if (X * X + Y * Y > 1) continue;
      const b = Y * st;
      const at = [X * ca + b * sa, b * ca - X * sa, Y * ct].map((q) => Math.min(c.n - 1, Math.max(0, Math.floor(((q + 1) / 2) * c.n))));
      const k = 4 * (at[2] * c.n * c.n + at[1] * c.n + at[0]);
      const [p, q, r, s] = [c.data[k], c.data[k + 1], c.data[k + 2], c.data[k + 3]];
      const re = w[0] * p - w[1] * q + w[2] * r - w[3] * s;
      const im = w[0] * q + w[1] * p + w[2] * s + w[3] * r;
      const a = Math.min(0.96, Math.hypot(re, im) * Math.sqrt(gain) * 0.42);
      if (a < 0.02) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = phaseCss(Math.atan2(im, re), palette);
      ctx.fillRect(i * cell, j * cell, cell + 0.7, cell + 0.7);
    }
  ctx.globalAlpha = 1;
}

export function OrbitalView({ a, b = null, weights, view, onView, cut, exposure = 1, mark, name }: {
  a: Orbital;
  b?: Orbital | null;
  /** Complex amounts of the two states now: re, im, re, im. */
  weights: [number, number, number, number];
  view: View;
  onView: (v: View) => void;
  /** Take away the half nearest the reader. */
  cut: boolean;
  /** Brighter above 1. */
  exposure?: number;
  /** A place to mark, in Bohr radii: the average position. */
  mark?: [number, number, number];
  name: string;
}) {
  const palette = usePalette();
  const holder = useRef<HTMLDivElement>(null);
  const drawer = useRef<Drawer | null>(null);
  const [state, setState] = useState<'wait' | 'gpu' | 'flat'>('wait');
  const [loaded, setLoaded] = useState(0);
  const keyA = JSON.stringify(a);
  const keyB = JSON.stringify(b);
  const cloud = useMemo(() => makeCloud(JSON.parse(keyA) as Orbital, JSON.parse(keyB) as Orbital | null, Math.max(a.n, b?.n ?? 0) > 2 ? 88 : 64), [keyA, keyB, a.n, b?.n]);
  // Typical size of |ψ| in the cloud, not its peak, which for an s state is a spike at the nucleus.
  const scale = useMemo(() => {
    let s4 = 0;
    let s2 = 0;
    for (let i = 0; i < cloud.data.length; i += 4) {
      const d = cloud.data[i] ** 2 + cloud.data[i + 1] ** 2 + cloud.data[i + 2] ** 2 + cloud.data[i + 3] ** 2;
      s2 += d;
      s4 += d * d;
    }
    return 1 / Math.sqrt(s4 / s2 || 1);
  }, [cloud]);
  const gain = 14 * exposure * (b ? 2 : 1);

  useEffect(() => {
    const box = holder.current;
    if (!box) return;
    // A fresh canvas each time: one whose context was given up can never have another.
    const c = document.createElement('canvas');
    c.width = c.height = 680;
    c.className = 'h-full w-full';
    box.appendChild(c);
    let d: Drawer | null = null;
    try {
      d = makeDrawer(c);
    } catch {
      d = null;
    }
    drawer.current = d;
    setState(d ? 'gpu' : 'flat');
    const lost = (e: Event) => {
      e.preventDefault();
      drawer.current = null;
      setState('flat');
    };
    c.addEventListener('webglcontextlost', lost);
    return () => {
      c.removeEventListener('webglcontextlost', lost);
      drawer.current = null;
      d?.dispose();
      c.remove();
    };
  }, []);
  useEffect(() => {
    drawer.current?.load(cloud, scale);
    setLoaded((k) => k + 1);
  }, [cloud, scale, state]);
  useEffect(() => {
    drawer.current?.wheel(palette);
    drawer.current?.draw(weights, view, gain, cut);
    // The colours are sent only when they change; the picture is drawn by the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, state]);
  useEffect(() => {
    drawer.current?.draw(weights, view, gain, cut);
  }, [weights, view, gain, cut, loaded, palette, state]);

  const over = useCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const side = Math.min(w, h);
      const [cx, cy] = [w / 2, h / 2];
      const R = side / 2;
      if (state === 'flat') {
        ctx.save();
        ctx.translate(cx - R, cy - R);
        drawSlice(ctx, side, cloud, weights.map((v) => v * scale) as [number, number, number, number], view, gain, palette);
        ctx.restore();
      }
      const [ct, st] = [Math.cos(view.tilt), Math.sin(view.tilt)];
      const z = (v: number) => cy - R * v * ct;
      line(ctx, cx, z(0.88), cx, z(0.99), INK.axis, 1.4);
      line(ctx, cx, z(-0.88), cx, z(-0.99), INK.axis, 1.4);
      label(ctx, 'z', cx + 9, z(0.95), INK.dim);
      if (mark) {
        const [x, y, zz] = mark.map((v) => v / cloud.half);
        const [ca, sa] = [Math.cos(view.turn), Math.sin(view.turn)];
        disc(ctx, cx + R * (x * ca - y * sa), cy - R * (zz * ct + (x * sa + y * ca) * st), 5, '#ffffff');
      }
      const total = cloud.half * 2 * BOHR;
      const bar = [0.1, 0.2, 0.5, 1, 2, 5].find((v) => v > total * 0.12) ?? 5;
      const px = (bar / total) * side;
      line(ctx, 14, h - 16, 14 + px, h - 16, INK.text, 2);
      label(ctx, `${fmt(bar, bar < 1 ? 1 : 0)} nm`, 14, h - 28, INK.text);
    },
    [state, view, cloud, scale, gain, palette, weights, mark],
  );

  return (
    <Turntable view={view} onChange={onView} label={name} className="relative h-[340px] w-full overflow-hidden">
      <div ref={holder} aria-hidden className={`absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 ${state === 'flat' ? 'hidden' : ''}`} />
      <canvas ref={over} className="absolute inset-0 h-full w-full" role="img" aria-label={name} />
      {state === 'flat' && <p className="absolute right-3 top-3 text-xs text-slate-400">The slice through the middle: this browser cannot draw the cloud.</p>}
    </Turntable>
  );
}
