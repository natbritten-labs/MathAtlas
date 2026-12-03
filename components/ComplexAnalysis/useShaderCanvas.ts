'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** What a render callback gets: the context, the linked program, and a cached uniform lookup. */
export interface ShaderSurface {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
  /** Drawing-buffer size in device pixels. */
  width: number;
  height: number;
}

const VERTEX_SOURCE = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log ?? 'shader compile failed');
  }
  return shader;
}

/**
 * A full-screen-quad WebGL2 canvas driven by one fragment shader. The fragment
 * shader receives `v_uv` in [0, 1]² (origin bottom left). Call `requestDraw`
 * with a render callback whenever inputs change; draws are coalesced to one per
 * animation frame, and the canvas redraws itself at device-pixel resolution
 * when it is resized. Everything is released on unmount.
 */
export function useShaderCanvas(fragmentSource: string) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<ShaderSurface | null>(null);
  const renderRef = useRef<((surface: ShaderSurface) => void) | null>(null);
  const frameRef = useRef(0);
  const [failed, setFailed] = useState(false);

  const drawNow = useCallback(() => {
    const surface = surfaceRef.current;
    const render = renderRef.current;
    if (!surface || !render) return;
    const { gl } = surface;
    gl.viewport(0, 0, surface.width, surface.height);
    gl.useProgram(surface.program);
    render(surface);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, []);

  const requestDraw = useCallback(
    (render: (surface: ShaderSurface) => void) => {
      renderRef.current = render;
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = 0;
        drawNow();
      });
    },
    [drawNow],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) {
      setFailed(true);
      return;
    }

    let program: WebGLProgram;
    let vs: WebGLShader;
    let fs: WebGLShader;
    try {
      vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SOURCE);
      fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
      program = gl.createProgram()!;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? 'program link failed');
      }
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uniforms = new Map<string, WebGLUniformLocation | null>();
    surfaceRef.current = {
      gl,
      program,
      width: canvas.width,
      height: canvas.height,
      uniform: (name) => {
        if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
        return uniforms.get(name) ?? null;
      },
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (surfaceRef.current) {
        surfaceRef.current.width = w;
        surfaceRef.current.height = h;
      }
      drawNow();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
      surfaceRef.current = null;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [fragmentSource, drawNow]);

  return { canvasRef, requestDraw, failed };
}

/** GLSL: OKLab → sRGB hue wheel with constant lightness and chroma, so no hue looks brighter than another. */
export const GLSL_OKLAB_HUE = `
vec3 oklabToSrgb(vec3 lab) {
  float l_ = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m_ = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s_ = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  float l = l_ * l_ * l_;
  float m = m_ * m_ * m_;
  float s = s_ * s_ * s_;
  vec3 lin = vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
  lin = clamp(lin, 0.0, 1.0);
  vec3 lo = lin * 12.92;
  vec3 hi = 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), lin));
}
// Hue for an argument in radians; arg 0 (positive reals) is red.
vec3 phaseColor(float a, float lightness) {
  float h = a + 0.5;
  return oklabToSrgb(vec3(lightness, 0.15 * cos(h), 0.15 * sin(h)));
}
`;
