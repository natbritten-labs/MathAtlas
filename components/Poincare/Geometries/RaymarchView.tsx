'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  INRADIUS,
  cellFaces,
  moveForward,
  renormalise,
  startFrame,
  turn,
  wrapIntoCell,
  type Frame,
  type Model,
  type Vec4,
} from '@/lib/poincare/geometries';
import { INK, useAnimationLoop } from '../shared/canvas';
import { FRAGMENT_SOURCE, VERTEX_SOURCE } from './raymarchShader';

/**
 * A WebGL canvas that raymarches the view from inside one of three spaces (see raymarchShader.ts).
 * The camera is a frame from lib/poincare/geometries.ts; every move is followed by `wrapIntoCell`, the
 * same wall-crossing map the shader applies to its rays, so the camera always sits in the cell the
 * shader starts from. Drag to look; W/S or the arrow keys move and turn when the canvas has focus.
 * Without WebGL, or if the shader will not compile, it shows a written description instead.
 */

export type Quality = 'low' | 'medium' | 'high';

/** Drawing-buffer pixels per CSS pixel, and the most march steps per ray. */
const QUALITY: Record<Quality, { scale: number; steps: number; eps: number }> = {
  low: { scale: 0.45, steps: 60, eps: 0.0025 },
  medium: { scale: 0.7, steps: 100, eps: 0.0012 },
  high: { scale: 1, steps: 150, eps: 0.0008 },
};

/** Crossing the cube's walls takes more steps per unit of view, so the flat space gets more (the shader's cap is 200). */
const STEP_FACTOR: Record<Model, number> = { flat: 1.3, spherical: 1, hyperbolic: 1 };

const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];

interface SceneStyle {
  edge: string;
  tube: number;
  ballR: number;
  markR: number;
  /** How far off-centre the marker ball sits, along +x. */
  markAt: number;
  fog: number;
  /** How much each wall crossing tints the view (the faint glass of the faces). */
  tint: number;
  maxDist: number;
  /** Flying speed, distance per second. */
  speed: number;
}

const STYLE: Record<Model, SceneStyle> = {
  flat: { edge: '#cbd5e1', tube: 0.035, ballR: 0.16, markR: 0.07, markAt: 0.5, fog: 0.085, tint: 0.01, maxDist: 28, speed: 0.9 },
  spherical: { edge: INK.spherical, tube: 0.0075, ballR: 0.04, markR: 0.017, markAt: 0.15, fog: 0.32, tint: 0.018, maxDist: 2 * Math.PI, speed: 0.14 },
  hyperbolic: { edge: INK.hyperbolic, tube: 0.03, ballR: 0.13, markR: 0.05, markAt: 0.42, fog: 0.28, tint: 0.03, maxDist: 9, speed: 0.45 },
};

const GEOM_INDEX: Record<Model, number> = { flat: 0, spherical: 1, hyperbolic: 2 };

function markPoint(model: Model): Vec4 {
  const d = STYLE[model].markAt;
  if (model === 'flat') return [d, 0, 0, 1];
  if (model === 'spherical') return [Math.sin(d), 0, 0, Math.cos(d)];
  return [Math.sinh(d), 0, 0, Math.cosh(d)];
}

/** The starting camera: behind the centre ball and a little above it, looking ahead. */
function homeFrame(model: Model): Frame {
  const inr = INRADIUS[model];
  let F = startFrame();
  F = turn(F, 0, Math.PI / 2);
  F = moveForward(model, F, 0.3 * inr);
  F = turn(F, 0, -Math.PI / 2);
  F = moveForward(model, F, -0.85 * inr);
  F = turn(F, 0.3, -0.1);
  return renormalise(model, F);
}

export interface FlightStats {
  travelled: number;
  crossed: number;
}

interface Programs {
  gl: WebGLRenderingContext;
  buffer: WebGLBuffer | null;
  compiled: Partial<Record<Model, { program: WebGLProgram; uniform: (name: string) => WebGLUniformLocation | null }>>;
}

function compileProgram(gl: WebGLRenderingContext, model: Model) {
  const make = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('no shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(log ?? 'shader did not compile');
    }
    return shader;
  };
  const vs = make(gl.VERTEX_SHADER, VERTEX_SOURCE);
  const fs = make(gl.FRAGMENT_SHADER, `#define GEOM ${GEOM_INDEX[model]}\n${FRAGMENT_SOURCE}`);
  const program = gl.createProgram();
  if (!program) throw new Error('no program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, 'a_position');
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'program did not link');
  const cache = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
    return cache.get(name) ?? null;
  };
  // Constant uniforms for this geometry.
  gl.useProgram(program);
  const style = STYLE[model];
  const faces = model === 'flat' ? [] : cellFaces(model);
  const flatFaces = new Float32Array(48);
  faces.forEach((n, i) => flatFaces.set(n, 4 * i));
  gl.uniform4fv(uniform('u_n[0]'), flatFaces);
  gl.uniform1f(uniform('u_cadj'), model === 'spherical' ? 0.5 : 0);
  gl.uniform1f(uniform('u_glen'), 2 * Math.sin(Math.PI / 10));
  gl.uniform3fv(uniform('u_edgeColour'), rgb(style.edge));
  gl.uniform3fv(uniform('u_ballColour'), rgb(INK.surface));
  gl.uniform3fv(uniform('u_markColour'), rgb(INK.loop));
  gl.uniform3fv(uniform('u_bg'), rgb(INK.background));
  gl.uniform1f(uniform('u_tube'), style.tube);
  gl.uniform1f(uniform('u_ballR'), style.ballR);
  gl.uniform1f(uniform('u_markR'), style.markR);
  gl.uniform4fv(uniform('u_mark'), markPoint(model));
  gl.uniform1f(uniform('u_fog'), style.fog);
  gl.uniform1f(uniform('u_tint'), style.tint);
  gl.uniform1f(uniform('u_maxDist'), style.maxDist);
  return { program, uniform };
}

interface RaymarchViewProps {
  model: Model;
  quality: Quality;
  autoFly: boolean;
  /** −1, 0 or 1 while a Back or Forward button is held. */
  thrust: number;
  /** Bumped to put the camera back at the start. */
  resetKey: number;
  onStats: (stats: FlightStats) => void;
  /** Called once if the frame rate stays low, so the page can lower the quality. */
  onSlow: () => void;
  onFailed: (failed: boolean) => void;
  failed: boolean;
}

export function RaymarchView({ model, quality, autoFly, thrust, resetKey, onStats, onSlow, onFailed, failed }: RaymarchViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const programs = useRef<Programs | null>(null);
  const frame = useRef<Frame>(homeFrame(model));
  const stats = useRef<FlightStats>({ travelled: 0, crossed: 0 });
  const keys = useRef(new Set<string>());
  const [keyCount, setKeyCount] = useState(0);
  const [visible, setVisible] = useState(true);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const pending = useRef(0);
  const slowWatch = useRef({ frames: 0, time: 0, reported: false });
  const props = useRef({ model, quality, onStats, onSlow, onFailed });
  props.current = { model, quality, onStats, onSlow, onFailed };

  const draw = useCallback(() => {
    const ctx = programs.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    const { gl } = ctx;
    const m = props.current.model;
    let entry = ctx.compiled[m];
    if (!entry) {
      try {
        entry = compileProgram(gl, m);
        ctx.compiled[m] = entry;
      } catch (error) {
        console.error(error);
        props.current.onFailed(true);
        return;
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(entry.program);
    const F = frame.current;
    gl.uniform2f(entry.uniform('u_res'), canvas.width, canvas.height);
    gl.uniform4fv(entry.uniform('u_p'), F.p);
    gl.uniform4fv(entry.uniform('u_r'), F.r);
    gl.uniform4fv(entry.uniform('u_u'), F.u);
    gl.uniform4fv(entry.uniform('u_f'), F.f);
    const q = QUALITY[props.current.quality];
    gl.uniform1i(entry.uniform('u_steps'), Math.min(200, Math.round(q.steps * STEP_FACTOR[m])));
    gl.uniform1f(entry.uniform('u_eps'), q.eps);
    gl.uniform1f(entry.uniform('u_zoom'), 1.1);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, []);

  /** Draw on the next animation frame (coalescing several requests). */
  const requestDraw = useCallback(() => {
    if (pending.current) return;
    pending.current = requestAnimationFrame(() => {
      pending.current = 0;
      draw();
    });
  }, [draw]);

  // Set up WebGL once.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl || gl.isContextLost()) {
      props.current.onFailed(true);
      return;
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    programs.current = { gl, buffer, compiled: {} };
    // Highp floats in fragment shaders are optional in WebGL 1; without them the walls would shimmer badly.
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!hp || hp.precision < 16) {
      props.current.onFailed(true);
      return;
    }
    const lost = (e: Event) => {
      e.preventDefault();
      props.current.onFailed(true);
    };
    canvas.addEventListener('webglcontextlost', lost);
    const resize = () => {
      const scale = QUALITY[props.current.quality].scale * Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      requestDraw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver((entries) => setVisible(entries.some((e) => e.isIntersecting)));
    io.observe(canvas);
    const pendingFrame = pending;
    return () => {
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      cancelAnimationFrame(pendingFrame.current);
      // Clear the handle, or requestDraw would think a frame is still queued and never draw again.
      pendingFrame.current = 0;
      const p = programs.current;
      if (p) {
        for (const entry of Object.values(p.compiled)) if (entry) p.gl.deleteProgram(entry.program);
        p.gl.deleteBuffer(p.buffer);
        // No loseContext(): React may run this effect again on the same canvas (Strict Mode), and a lost
        // context cannot be revived. The browser frees the context with the canvas element.
      }
      programs.current = null;
    };
  }, [requestDraw]);

  // A new geometry or a reset: back to the start.
  useEffect(() => {
    frame.current = homeFrame(model);
    stats.current = { travelled: 0, crossed: 0 };
    props.current.onStats({ ...stats.current });
    slowWatch.current = { frames: 0, time: 0, reported: slowWatch.current.reported };
    requestDraw();
  }, [model, resetKey, requestDraw]);

  // A new quality: resize the drawing buffer and redraw.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !programs.current) return;
    const scale = QUALITY[quality].scale * Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    slowWatch.current = { frames: 0, time: 0, reported: slowWatch.current.reported };
    requestDraw();
  }, [quality, requestDraw]);

  const apply = (next: Frame, distance: number) => {
    const m = props.current.model;
    const w = wrapIntoCell(m, next);
    frame.current = renormalise(m, w.frame);
    stats.current = { travelled: stats.current.travelled + Math.abs(distance), crossed: stats.current.crossed + w.crossed };
  };

  const lastReport = useRef(0);
  const running = visible && !failed && (autoFly || thrust !== 0 || keyCount > 0);
  useAnimationLoop((dt) => {
    const m = props.current.model;
    const speed = STYLE[m].speed;
    const k = keys.current;
    const forward = (autoFly ? 1 : 0) + thrust + (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const yawRate = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    const pitchRate = (k.has('r') ? 1 : 0) - (k.has('f') ? 1 : 0);
    let F = frame.current;
    if (yawRate || pitchRate) F = turn(F, yawRate * 1.2 * dt, pitchRate * 1.2 * dt);
    if (autoFly) F = turn(F, 0.16 * dt, 0.05 * Math.sin(stats.current.travelled / speed / 3) * dt);
    const d = Math.max(-1, Math.min(1.5, forward)) * speed * dt;
    apply(moveForward(m, F, d), d);
    draw();
    // Watch the frame rate: if it stays under about 24 frames a second, ask for lower quality once.
    const watch = slowWatch.current;
    if (!watch.reported && props.current.quality !== 'low') {
      watch.frames++;
      watch.time += dt;
      if (watch.frames >= 45) {
        if (watch.time / watch.frames > 1 / 24) {
          watch.reported = true;
          props.current.onSlow();
        }
        watch.frames = 0;
        watch.time = 0;
      }
    }
    lastReport.current += dt;
    if (lastReport.current > 0.12) {
      lastReport.current = 0;
      props.current.onStats({ ...stats.current });
    }
  }, running);

  // When motion stops, report the final numbers.
  useEffect(() => {
    if (!running) props.current.onStats({ ...stats.current });
  }, [running]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    const k = 2.4 / Math.max(200, e.currentTarget.clientHeight);
    frame.current = renormalise(props.current.model, turn(frame.current, -dx * k, dy * k));
    if (!running) requestDraw();
  };
  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };
  const MOVE_KEYS = ['w', 'a', 's', 'd', 'r', 'f', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
  const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const key = e.key.toLowerCase();
    if (!MOVE_KEYS.includes(key)) return;
    e.preventDefault();
    if (!keys.current.has(key)) {
      keys.current.add(key);
      setKeyCount(keys.current.size);
    }
  };
  const onKeyUp = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const key = e.key.toLowerCase();
    if (keys.current.delete(key)) setKeyCount(keys.current.size);
  };
  const onBlur = () => {
    keys.current.clear();
    setKeyCount(0);
  };

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={onBlur}
      aria-label="View from inside the space: drag to look around; with the view focused, W and S or the up and down arrows fly, A and D or left and right turn, R and F look up and down"
      className={`block h-[320px] w-full cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[440px] ${failed ? 'hidden' : ''}`}
      style={{ background: INK.background }}
    />
  );
}
