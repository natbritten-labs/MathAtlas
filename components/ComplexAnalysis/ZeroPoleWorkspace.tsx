'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Complex } from '@/lib/complex/arithmetic';
import {
  circlePath,
  contourIntegral,
  distanceToPath,
  imageWinding,
  pathWindingNumber,
  residueAt,
  type RationalFunction,
} from '@/lib/complex/rational';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { GLSL_OKLAB_HUE, useShaderCanvas } from './useShaderCanvas';

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */

type Kind = 'zero' | 'pole';
interface Root {
  id: number;
  re: number;
  im: number;
  order: number;
}
type Tool = 'move' | 'zero' | 'pole' | 'draw' | 'circle' | 'rect';
type Coloring = 'phase' | 'rings' | 'shade';

const MAX_ROOTS = 8;
const MAX_ORDER = 5;
const VIEW = 3; // the plane shows [−3, 3] × [−3, 3]
const BOX = 600; // SVG viewBox size
const toX = (re: number) => ((re + VIEW) / (2 * VIEW)) * BOX;
const toY = (im: number) => ((VIEW - im) / (2 * VIEW)) * BOX;

let nextId = 1;
const root = (re: number, im: number, order = 1): Root => ({ id: nextId++, re, im, order });

interface Preset {
  label: string;
  zeros: [number, number, number?][];
  poles: [number, number, number?][];
  contour: Complex[];
}

const PRESETS: Preset[] = [
  {
    label: '(z² − 1)/z',
    zeros: [[1, 0], [-1, 0]],
    poles: [[0, 0]],
    contour: circlePath({ re: 0, im: 0 }, 1.6, 160),
  },
  { label: 'z³', zeros: [[0, 0, 3]], poles: [], contour: circlePath({ re: 0, im: 0 }, 1.5, 160) },
  {
    label: '1/(z² + 1)',
    zeros: [],
    poles: [[0, 1], [0, -1]],
    contour: circlePath({ re: 0, im: 0.6 }, 0.9, 160),
  },
  { label: 'z²/(z − 1)', zeros: [[0, 0, 2]], poles: [[1, 0]], contour: circlePath({ re: 1, im: 0 }, 0.6, 160) },
  {
    label: '(z − i)²/(z + 1)³',
    zeros: [[0, 1, 2]],
    poles: [[-1, 0, 3]],
    contour: circlePath({ re: -0.5, im: 0.4 }, 1.4, 160),
  },
];

function presetState(p: Preset) {
  return {
    zeros: p.zeros.map(([re, im, o]) => root(re, im, o ?? 1)),
    poles: p.poles.map(([re, im, o]) => root(re, im, o ?? 1)),
    contour: p.contour,
  };
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const clean = (x: number, d: number) => {
  const s = x.toFixed(d);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
};
function fmtNum(x: number, d = 2) {
  return clean(x, d).replace('-', '−');
}

function fmtComplex(z: Complex, d = 3) {
  const re = Math.abs(z.re) < 0.5 * 10 ** -d ? 0 : z.re;
  const im = Math.abs(z.im) < 0.5 * 10 ** -d ? 0 : z.im;
  if (im === 0) return fmtNum(re, d);
  const imPart = `${Math.abs(im) === 1 && d === 0 ? '' : clean(Math.abs(im), d)}i`;
  if (re === 0) return `${im < 0 ? '−' : ''}${imPart}`;
  return `${fmtNum(re, d)} ${im < 0 ? '−' : '+'} ${imPart}`;
}

/** "z − 1", "z + i", "z − (0.5 + 1.2i)" */
function factor(r: Root) {
  const re = Number(r.re.toFixed(2));
  const im = Number(r.im.toFixed(2));
  let body: string;
  if (re === 0 && im === 0) body = 'z';
  else if (im === 0) body = `z ${re > 0 ? '−' : '+'} ${clean(Math.abs(re), Number.isInteger(re) ? 0 : 2)}`;
  else if (re === 0) {
    const mag = Math.abs(im) === 1 ? '' : clean(Math.abs(im), Number.isInteger(im) ? 0 : 2);
    body = `z ${im > 0 ? '−' : '+'} ${mag}i`;
  } else body = `z − (${fmtComplex({ re, im }, 2)})`;
  const sup = r.order > 1 ? SUP[r.order] : '';
  return body === 'z' ? `z${sup}` : sup ? `(${body})${sup}` : `(${body})`;
}

function formula(zeros: Root[], poles: Root[]) {
  const num = zeros.length ? zeros.map(factor).join('') : '1';
  if (!poles.length) return `f(z) = ${num}`;
  return `f(z) = ${num} / ${poles.map(factor).join('')}`;
}

/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
#define MAXR ${MAX_ROOTS}
uniform vec2 u_zeros[MAXR];
uniform float u_zord[MAXR];
uniform int u_nz;
uniform vec2 u_poles[MAXR];
uniform float u_pord[MAXR];
uniform int u_np;
uniform float u_view;
uniform float u_pixel;   // world units per device pixel
uniform int u_mode;      // 0 phase only, 1 modulus rings, 2 light/dark modulus
uniform float u_lines;   // phase lines on/off
const float PI = 3.141592653589793;
${GLSL_OKLAB_HUE}
void main() {
  vec2 z = (v_uv * 2.0 - 1.0) * u_view;
  float logm = 0.0;
  float ph = 0.0;
  vec2 dlog = vec2(0.0); // f'/f = Σ m/(z − a) − Σ n/(z − b)
  for (int i = 0; i < MAXR; i++) {
    if (i >= u_nz) break;
    vec2 d = z - u_zeros[i];
    float r2 = max(dot(d, d), 1e-30);
    logm += 0.5 * u_zord[i] * log(r2);
    ph += u_zord[i] * atan(d.y, d.x);
    dlog += u_zord[i] * vec2(d.x, -d.y) / r2;
  }
  for (int i = 0; i < MAXR; i++) {
    if (i >= u_np) break;
    vec2 d = z - u_poles[i];
    float r2 = max(dot(d, d), 1e-30);
    logm -= 0.5 * u_pord[i] * log(r2);
    ph -= u_pord[i] * atan(d.y, d.x);
    dlog -= u_pord[i] * vec2(d.x, -d.y) / r2;
  }
  ph = mod(ph, 2.0 * PI);
  // |∇ arg f| = |∇ log|f|| = |f'/f|, so this converts level-set distances to pixels
  float grad = max(length(dlog), 1e-6);

  vec3 col;
  if (u_mode == 1) {
    // Rings: brightness ramps up through each band |f| ∈ [2^k, 2^(k+1))
    float t = logm / log(2.0);
    float f = fract(t);
    float edge = min(f, 1.0 - f) * log(2.0) / (grad * u_pixel); // pixels to the nearest ring edge
    float ramp = mix(f, 0.5, 1.0 - smoothstep(0.0, 1.5, edge));
    col = phaseColor(ph, 0.56 + 0.26 * ramp);
  } else if (u_mode == 2) {
    // Zeros fade to black, poles to white
    float s = 0.5 + 0.5 * tanh(0.55 * logm);
    float L = mix(0.08, 0.99, s);
    vec3 c = phaseColor(ph, L);
    float chroma = 1.0 - pow(abs(2.0 * s - 1.0), 3.0);
    col = mix(oklabToSrgb(vec3(L, 0.0, 0.0)), c, chroma);
  } else {
    col = phaseColor(ph, 0.74);
  }
  if (u_lines > 0.5) {
    float q = ph / (PI / 6.0);
    float px = abs(q - floor(q + 0.5)) * (PI / 6.0) / (grad * u_pixel);
    col = mix(col, vec3(0.04, 0.04, 0.1), 0.5 * (1.0 - smoothstep(0.4, 1.4, px)));
  }
  outColor = vec4(col, 1.0);
}`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function resample(points: Complex[], spacing: number, maxPoints = 400): Complex[] {
  const closed = [...points, points[0]];
  let length = 0;
  for (let i = 1; i < closed.length; i++) {
    length += Math.hypot(closed[i].re - closed[i - 1].re, closed[i].im - closed[i - 1].im);
  }
  const n = Math.max(48, Math.min(maxPoints, Math.round(length / spacing)));
  const step = length / n;
  const out: Complex[] = [];
  let seg = 1;
  let segStart = 0;
  for (let k = 0; k < n; k++) {
    const target = k * step;
    while (seg < closed.length) {
      const a = closed[seg - 1];
      const b = closed[seg];
      const len = Math.hypot(b.re - a.re, b.im - a.im);
      if (segStart + len >= target || seg === closed.length - 1) {
        const t = len === 0 ? 0 : Math.min(1, (target - segStart) / len);
        out.push({ re: a.re + t * (b.re - a.re), im: a.im + t * (b.im - a.im) });
        break;
      }
      segStart += len;
      seg++;
    }
  }
  return out;
}

function signedArea(path: Complex[]) {
  let a = 0;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const q = path[(i + 1) % path.length];
    a += p.re * q.im - q.re * p.im;
  }
  return a / 2;
}

function pathD(path: Complex[], close = true) {
  if (!path.length) return '';
  return (
    path.map((p, i) => `${i ? 'L' : 'M'}${toX(p.re).toFixed(1)},${toY(p.im).toFixed(1)}`).join('') +
    (close ? 'Z' : '')
  );
}

const asRational = (zeros: Root[], poles: Root[]): RationalFunction => ({
  gain: { re: 1, im: 0 },
  zeros,
  poles,
});

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type Drag =
  | { type: 'root'; kind: Kind; id: number; dx: number; dy: number }
  | { type: 'contour'; start: Complex; base: Complex[] }
  | { type: 'draw'; points: Complex[] }
  | { type: 'circle'; center: Complex }
  | { type: 'rect'; corner: Complex };

const TOOL_OPTIONS = [
  { value: 'move' as const, label: 'Move' },
  { value: 'zero' as const, label: '+ Zero' },
  { value: 'pole' as const, label: '+ Pole' },
  { value: 'draw' as const, label: 'Draw curve' },
  { value: 'circle' as const, label: 'Circle' },
  { value: 'rect' as const, label: 'Rectangle' },
];

const COLORING_OPTIONS = [
  { value: 'phase' as const, label: 'Phase only' },
  { value: 'rings' as const, label: 'Modulus rings' },
  { value: 'shade' as const, label: 'Zeros dark, poles light' },
];

export function ZeroPoleWorkspace() {
  const initial = useMemo(() => presetState(PRESETS[0]), []);
  const [zeros, setZeros] = useState<Root[]>(initial.zeros);
  const [poles, setPoles] = useState<Root[]>(initial.poles);
  const [contour, setContour] = useState<Complex[]>(initial.contour);
  const [draft, setDraft] = useState<Complex[] | null>(null);
  const [selected, setSelected] = useState<{ kind: Kind; id: number } | null>(null);
  const [tool, setTool] = useState<Tool>('move');
  const [coloring, setColoring] = useState<Coloring>('rings');
  const [phaseLines, setPhaseLines] = useState(false);
  const [tracing, setTracing] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);

  const { canvasRef, requestDraw, failed } = useShaderCanvas(FRAGMENT);

  /* ----- GPU domain coloring ----- */
  useEffect(() => {
    requestDraw(({ gl, uniform, width }) => {
      const pack = (roots: Root[]) => {
        const pos = new Float32Array(MAX_ROOTS * 2);
        const ord = new Float32Array(MAX_ROOTS);
        roots.slice(0, MAX_ROOTS).forEach((r, i) => {
          pos[2 * i] = r.re;
          pos[2 * i + 1] = r.im;
          ord[i] = r.order;
        });
        return { pos, ord };
      };
      const z = pack(zeros);
      const p = pack(poles);
      gl.uniform2fv(uniform('u_zeros'), z.pos);
      gl.uniform1fv(uniform('u_zord'), z.ord);
      gl.uniform1i(uniform('u_nz'), Math.min(zeros.length, MAX_ROOTS));
      gl.uniform2fv(uniform('u_poles'), p.pos);
      gl.uniform1fv(uniform('u_pord'), p.ord);
      gl.uniform1i(uniform('u_np'), Math.min(poles.length, MAX_ROOTS));
      gl.uniform1f(uniform('u_view'), VIEW);
      gl.uniform1f(uniform('u_pixel'), (2 * VIEW) / width);
      gl.uniform1i(uniform('u_mode'), coloring === 'phase' ? 0 : coloring === 'rings' ? 1 : 2);
      gl.uniform1f(uniform('u_lines'), phaseLines ? 1 : 0);
    });
  }, [zeros, poles, coloring, phaseLines, requestDraw]);

  /* ----- Mathematics of the current contour ----- */
  const f = useMemo(() => asRational(zeros, poles), [zeros, poles]);

  const analysis = useMemo(() => {
    const image = imageWinding(f, contour);
    const windingOf = (r: Root) => pathWindingNumber(contour, r, 1e-9);
    const nearCurve = [...zeros, ...poles].some((r) => distanceToPath(contour, r) < 0.04);
    const zeroWinds = zeros.map(windingOf);
    const poleWinds = poles.map(windingOf);
    const undefinedCount = [...zeroWinds, ...poleWinds].some((n) => n === null);
    const Z = zeros.reduce((s, r, i) => s + r.order * (zeroWinds[i] ?? 0), 0);
    const P = poles.reduce((s, r, i) => s + r.order * (poleWinds[i] ?? 0), 0);
    const winds = [...zeroWinds, ...poleWinds].filter((n): n is number => n !== null && n !== 0);
    const clockwise = winds.length > 0 && winds.every((n) => n < 0);
    const unusual = !clockwise && winds.some((n) => n !== 1);
    const enclosedPoles = poles
      .map((p, i) => ({ pole: p, n: poleWinds[i] ?? 0, res: residueAt(f, p) }))
      .filter((e) => e.n !== 0);
    const resSum = enclosedPoles.reduce(
      (s, e) => ({ re: s.re + e.n * e.res.re, im: s.im + e.n * e.res.im }),
      { re: 0, im: 0 },
    );
    const predicted = { re: -2 * Math.PI * resSum.im, im: 2 * Math.PI * resSum.re };
    const integral = undefinedCount ? null : contourIntegral(f, contour);

    // Tracer data: arclength along γ and running turn count of f(γ)
    const pts = image.points;
    const vals = image.values;
    const arc: number[] = [0];
    const turns: number[] = [0];
    for (let k = 1; k <= pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k % pts.length];
      arc.push(arc[k - 1] + Math.hypot(b.re - a.re, b.im - a.im));
      const u = vals[k - 1];
      const v = vals[k % vals.length];
      const dArg = Math.atan2(v.im * u.re - v.re * u.im, v.re * u.re + v.im * u.im);
      turns.push(turns[k - 1] + (Number.isFinite(dArg) ? dArg / (2 * Math.PI) : 0));
    }
    return {
      winding: image.winding,
      points: pts,
      values: vals,
      arc,
      turns,
      Z,
      P,
      undefinedCount,
      nearCurve,
      unusual,
      enclosedPoles,
      resSum,
      predicted,
      integral,
      clockwise,
    };
  }, [f, contour, zeros, poles]);

  /* ----- Image curve f(γ), radially compressed ----- */
  const INSET = 260;
  const insetR = 112;
  const imageCurve = useMemo(() => {
    const mags = analysis.values
      .map((v) => Math.hypot(v.re, v.im))
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    const scale = mags.length ? Math.max(mags[Math.floor(mags.length / 2)], 1e-9) : 1;
    const map = (w: Complex) => {
      const m = Math.hypot(w.re, w.im);
      if (!Number.isFinite(m)) return { x: INSET / 2, y: INSET / 2 };
      const r = (m / (m + scale)) * insetR;
      const a = Math.atan2(w.im, w.re);
      return { x: INSET / 2 + r * Math.cos(a), y: INSET / 2 - r * Math.sin(a) };
    };
    // Keep a point whenever the image has moved at least ~1 px, so detail survives where f(γ) moves fast
    const pts: string[] = [];
    let last: { x: number; y: number } | null = null;
    for (const v of analysis.values) {
      const p = map(v);
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < 0.8) continue;
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      last = p;
    }
    return { d: pts.length ? `M${pts.join('L')}Z` : '', map, scale };
  }, [analysis.values]);

  /* ----- Tracer animation (direct DOM updates; no React re-render per frame) ----- */
  const dotMainRef = useRef<SVGCircleElement>(null);
  const dotImageRef = useRef<SVGCircleElement>(null);
  const rayRef = useRef<SVGLineElement>(null);
  const turnTextRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const { points, values, arc, turns } = analysis;
    const total = arc[arc.length - 1];
    if (!tracing || points.length < 2 || !(total > 0)) return;
    let raf = 0;
    let s = 0;
    let last = performance.now();
    let k = 0;
    const speed = Math.max(total / 7, 0.4); // world units per second; a lap takes ≤ 7 s
    const tick = (now: number) => {
      s += (Math.min(now - last, 50) / 1000) * speed;
      last = now;
      if (s >= total) {
        s -= total;
        k = 0;
      }
      while (k < points.length - 1 && arc[k + 1] < s) k++;
      const p = points[k];
      const m = imageCurve.map(values[k]);
      dotMainRef.current?.setAttribute('cx', toX(p.re).toFixed(1));
      dotMainRef.current?.setAttribute('cy', toY(p.im).toFixed(1));
      dotImageRef.current?.setAttribute('cx', m.x.toFixed(1));
      dotImageRef.current?.setAttribute('cy', m.y.toFixed(1));
      rayRef.current?.setAttribute('x2', m.x.toFixed(1));
      rayRef.current?.setAttribute('y2', m.y.toFixed(1));
      if (turnTextRef.current) {
        turnTextRef.current.textContent = fmtNum(turns[k], 2);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [analysis, tracing, imageCurve]);

  /* ----- Pointer interaction ----- */
  const toWorld = useCallback((e: React.PointerEvent) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      p: {
        re: -VIEW + ((e.clientX - rect.left) / rect.width) * 2 * VIEW,
        im: VIEW - ((e.clientY - rect.top) / rect.height) * 2 * VIEW,
      },
      pxPerUnit: rect.width / (2 * VIEW),
    };
  }, []);

  const clamp = (v: number) => Math.max(-VIEW + 0.05, Math.min(VIEW - 0.05, v));

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const { p, pxPerUnit } = toWorld(e);
    const hit = (e.pointerType === 'touch' ? 28 : 18) / pxPerUnit;
    svgRef.current?.setPointerCapture(e.pointerId);

    // Grab the nearest zero or pole, whatever the tool
    let best: { kind: Kind; r: Root; d: number } | null = null;
    for (const [kind, list] of [['zero', zeros], ['pole', poles]] as const) {
      for (const r of list) {
        const d = Math.hypot(r.re - p.re, r.im - p.im);
        if (d < hit && (!best || d < best.d)) best = { kind, r, d };
      }
    }
    if (best) {
      dragRef.current = { type: 'root', kind: best.kind, id: best.r.id, dx: best.r.re - p.re, dy: best.r.im - p.im };
      setSelected({ kind: best.kind, id: best.r.id });
      return;
    }
    if (tool === 'move' && distanceToPath(contour, p) < hit) {
      dragRef.current = { type: 'contour', start: p, base: contour };
      return;
    }
    if (tool === 'zero' || tool === 'pole') {
      const list = tool === 'zero' ? zeros : poles;
      if (list.length >= MAX_ROOTS) return;
      const r = root(p.re, p.im);
      (tool === 'zero' ? setZeros : setPoles)([...list, r]);
      setSelected({ kind: tool, id: r.id });
      dragRef.current = { type: 'root', kind: tool, id: r.id, dx: 0, dy: 0 };
      return;
    }
    if (tool === 'draw') {
      dragRef.current = { type: 'draw', points: [p] };
      setDraft([p]);
      return;
    }
    if (tool === 'circle') {
      dragRef.current = { type: 'circle', center: p };
      setDraft([p]);
      return;
    }
    if (tool === 'rect') {
      dragRef.current = { type: 'rect', corner: p };
      setDraft([p]);
      return;
    }
    setSelected(null);
  };

  const rectPath = (a: Complex, b: Complex) => {
    const x0 = Math.min(a.re, b.re);
    const x1 = Math.max(a.re, b.re);
    const y0 = Math.min(a.im, b.im);
    const y1 = Math.max(a.im, b.im);
    return [
      { re: x0, im: y0 },
      { re: x1, im: y0 },
      { re: x1, im: y1 },
      { re: x0, im: y1 },
    ];
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { p } = toWorld(e);
    if (drag.type === 'root') {
      const update = (list: Root[]) =>
        list.map((r) => (r.id === drag.id ? { ...r, re: clamp(p.re + drag.dx), im: clamp(p.im + drag.dy) } : r));
      if (drag.kind === 'zero') setZeros(update);
      else setPoles(update);
    } else if (drag.type === 'contour') {
      const dx = p.re - drag.start.re;
      const dy = p.im - drag.start.im;
      setContour(drag.base.map((q) => ({ re: q.re + dx, im: q.im + dy })));
    } else if (drag.type === 'draw') {
      const lastPt = drag.points[drag.points.length - 1];
      if (Math.hypot(p.re - lastPt.re, p.im - lastPt.im) > 0.015) {
        drag.points.push(p);
        setDraft([...drag.points]);
      }
    } else if (drag.type === 'circle') {
      const r = Math.hypot(p.re - drag.center.re, p.im - drag.center.im);
      setDraft(circlePath(drag.center, Math.max(r, 0.01), 96));
    } else if (drag.type === 'rect') {
      setDraft(rectPath(drag.corner, p));
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId);
    if (!drag) return;
    if (drag.type === 'draw' && drag.points.length > 8) {
      const path = resample(drag.points, 0.03);
      // Reject taps and scribbles too small to be a curve (a figure eight has zero net area, so test size instead)
      const xs = path.map((q) => q.re);
      const ys = path.map((q) => q.im);
      const extent = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      if (extent > 0.2) setContour(path);
    } else if (drag.type === 'circle' && draft && draft.length > 3) {
      const r = Math.hypot(draft[0].re - drag.center.re, draft[0].im - drag.center.im);
      if (r > 0.08) setContour(circlePath(drag.center, r, 160));
    } else if (drag.type === 'rect' && draft && draft.length === 4) {
      if (Math.abs(signedArea(draft)) > 0.02) setContour(draft);
    }
    setDraft(null);
  };

  /* ----- Editing the selected zero or pole ----- */
  const selectedRoot = selected
    ? (selected.kind === 'zero' ? zeros : poles).find((r) => r.id === selected.id) ?? null
    : null;
  const editSelected = (fn: (r: Root) => Root | null) => {
    if (!selected) return;
    const apply = (list: Root[]) =>
      list.flatMap((r) => {
        if (r.id !== selected.id) return [r];
        const next = fn(r);
        return next ? [next] : [];
      });
    if (selected.kind === 'zero') setZeros(apply);
    else setPoles(apply);
  };
  const removeSelected = () => {
    editSelected(() => null);
    setSelected(null);
  };

  const loadPreset = (p: Preset) => {
    const s = presetState(p);
    setZeros(s.zeros);
    setPoles(s.poles);
    setContour(s.contour);
    setSelected(null);
  };

  /* ----- Rendering ----- */
  const contourD = pathD(contour);
  const draftD = draft ? pathD(draft, dragRef.current?.type !== 'draw') : '';
  const arrows = useMemo(() => {
    const out: { x: number; y: number; angle: number }[] = [];
    const n = contour.length;
    if (n < 3) return out;
    for (let k = 0; k < 4; k++) {
      const i = Math.floor((k * n) / 4);
      const a = contour[i];
      const b = contour[(i + 1) % n];
      const mid = { re: (a.re + b.re) / 2, im: (a.im + b.im) / 2 };
      out.push({
        x: toX(mid.re),
        y: toY(mid.im),
        angle: (Math.atan2(-(b.im - a.im), b.re - a.re) * 180) / Math.PI,
      });
    }
    return out;
  }, [contour]);

  const agree = analysis.winding !== null && Math.abs(analysis.winding - (analysis.Z - analysis.P)) < 1e-6;
  const integralGap =
    analysis.integral &&
    Math.hypot(analysis.integral.re - analysis.predicted.re, analysis.integral.im - analysis.predicted.im);

  const cursor =
    tool === 'move' ? 'cursor-grab' : tool === 'zero' || tool === 'pole' ? 'cursor-copy' : 'cursor-crosshair';

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* The plane */}
        <div className="mx-auto w-full max-w-[600px]">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#0a0a1a]">
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
            {failed && (
              <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
                This demo needs WebGL2, which this browser did not provide.
              </div>
            )}
            <svg
              ref={svgRef}
              viewBox={`0 0 ${BOX} ${BOX}`}
              className={`absolute inset-0 h-full w-full touch-none select-none ${cursor}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
                  e.preventDefault();
                  removeSelected();
                }
              }}
              role="application"
              aria-label="Complex plane: drag zeros and poles, or draw a closed curve"
            >
              {/* axes and unit ticks */}
              <g stroke="rgba(255,255,255,0.35)" strokeWidth={1}>
                <line x1={0} y1={toY(0)} x2={BOX} y2={toY(0)} />
                <line x1={toX(0)} y1={0} x2={toX(0)} y2={BOX} />
                {[-2, -1, 1, 2].map((t) => (
                  <g key={t}>
                    <line x1={toX(t)} y1={toY(0) - 5} x2={toX(t)} y2={toY(0) + 5} />
                    <line x1={toX(0) - 5} y1={toY(t)} x2={toX(0) + 5} y2={toY(t)} />
                  </g>
                ))}
              </g>
              <g fill="rgba(255,255,255,0.7)" fontSize={13} fontFamily="ui-monospace, monospace">
                <text x={toX(2) - 4} y={toY(0) + 20}>2</text>
                <text x={toX(0) + 8} y={toY(2) + 4}>2i</text>
              </g>

              {/* the contour γ */}
              <path
                d={contourD}
                fill="none"
                stroke="transparent"
                strokeWidth={26}
                pointerEvents="stroke"
                className={tool === 'move' ? 'cursor-move' : undefined}
              />
              <path d={contourD} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={6} strokeLinejoin="round" pointerEvents="none" />
              <path d={contourD} fill="none" stroke="white" strokeWidth={2.5} strokeLinejoin="round" pointerEvents="none" />
              {arrows.map((a, i) => (
                <path
                  key={i}
                  d="M-7,-6 L5,0 L-7,6 Z"
                  fill="white"
                  stroke="rgba(0,0,0,0.6)"
                  strokeWidth={1.2}
                  transform={`translate(${a.x},${a.y}) rotate(${a.angle})`}
                />
              ))}
              {draft && (
                <path d={draftD} fill="none" stroke="white" strokeWidth={2} strokeDasharray="6 5" />
              )}
              {/* zeros: rings; poles: crosses */}
              {zeros.map((r) => {
                const sel = selected?.kind === 'zero' && selected.id === r.id;
                return (
                  <g key={r.id} transform={`translate(${toX(r.re)},${toY(r.im)})`}>
                    {sel && <circle r={19} fill="none" stroke="white" strokeWidth={2} strokeDasharray="4 3" />}
                    <circle r={10} fill="rgba(10,10,26,0.35)" stroke="black" strokeWidth={5} />
                    <circle r={10} fill="none" stroke="white" strokeWidth={2.5} />
                    {r.order > 1 && (
                      <text x={13} y={-11} fill="white" stroke="black" strokeWidth={3} paintOrder="stroke" fontSize={15} fontWeight={700}>
                        {r.order}
                      </text>
                    )}
                  </g>
                );
              })}
              {poles.map((r) => {
                const sel = selected?.kind === 'pole' && selected.id === r.id;
                return (
                  <g key={r.id} transform={`translate(${toX(r.re)},${toY(r.im)})`}>
                    {sel && <circle r={19} fill="none" stroke="white" strokeWidth={2} strokeDasharray="4 3" />}
                    <path d="M-8,-8 L8,8 M-8,8 L8,-8" stroke="black" strokeWidth={6} strokeLinecap="round" />
                    <path d="M-8,-8 L8,8 M-8,8 L8,-8" stroke="white" strokeWidth={2.5} strokeLinecap="round" />
                    {r.order > 1 && (
                      <text x={11} y={-11} fill="white" stroke="black" strokeWidth={3} paintOrder="stroke" fontSize={15} fontWeight={700}>
                        {r.order}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* tracer */}
              {tracing && (
                <circle ref={dotMainRef} r={7} fill="#fbbf24" stroke="black" strokeWidth={2} cx={-20} cy={-20} />
              )}
            </svg>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-sm text-foreground">
            <span className="break-all">{formula(zeros, poles)}</span>
            <span className="text-xs text-muted-foreground">○ zero &nbsp; × pole &nbsp; small number = order</span>
          </div>
        </div>

        {/* Side panel: image curve and readouts */}
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">The image curve f(γ)</div>
            <svg viewBox={`0 0 ${INSET} ${INSET}`} className="w-full max-w-[280px] rounded-lg bg-[#0a0a1a]" role="img" aria-label="Image of the contour under f, winding around the origin">
              <circle cx={INSET / 2} cy={INSET / 2} r={insetR / 2} fill="none" stroke="rgba(255,255,255,0.15)" strokeDasharray="3 4" />
              <circle cx={INSET / 2} cy={INSET / 2} r={insetR} fill="none" stroke="rgba(255,255,255,0.1)" />
              <line x1={10} y1={INSET / 2} x2={INSET - 10} y2={INSET / 2} stroke="rgba(255,255,255,0.25)" />
              <line x1={INSET / 2} y1={10} x2={INSET / 2} y2={INSET - 10} stroke="rgba(255,255,255,0.25)" />
              <path d={imageCurve.d} fill="none" stroke="#38bdf8" strokeWidth={1.6} strokeLinejoin="round" />
              {tracing && (
                <>
                  <line ref={rayRef} x1={INSET / 2} y1={INSET / 2} x2={INSET / 2} y2={INSET / 2} stroke="#fbbf24" strokeWidth={1.5} />
                  <circle ref={dotImageRef} r={5} fill="#fbbf24" stroke="black" strokeWidth={1.5} cx={-20} cy={-20} />
                </>
              )}
              <circle cx={INSET / 2} cy={INSET / 2} r={4} fill="white" />
              <text x={INSET / 2 + 6} y={INSET / 2 + 15} fill="rgba(255,255,255,0.75)" fontSize={11}>0</text>
            </svg>
            <DemoNote className="mt-1">
              Distances from 0 are squeezed so the whole curve fits (dashed circle: |f| ={' '}
              {imageCurve.scale < 1e-3 || imageCurve.scale > 1e4 ? imageCurve.scale.toExponential(1) : fmtNum(imageCurve.scale, 2)}
              ); every angle is exact.
              {tracing && (
                <>
                  {' '}Turns so far: <span ref={turnTextRef} className="font-mono text-foreground">0</span>
                </>
              )}
            </DemoNote>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-3">
            <DemoStat
              value={analysis.winding === null ? 'undefined' : fmtNum(analysis.winding, 3)}
              label="turns of f(γ) around 0 (tracked from arg f)"
              tone="cyan"
            />
            <DemoStat
              value={analysis.undefinedCount ? 'undefined' : `${analysis.Z} − ${analysis.P} = ${analysis.Z - analysis.P}`}
              label="zeros − poles inside γ (from positions)"
              tone="amber"
            />
            <div className="col-span-2 text-xs">
              {analysis.winding === null || analysis.undefinedCount ? (
                <span className="text-rose-500">γ runs through a zero or pole, so neither count is defined.</span>
              ) : agree ? (
                <span className="text-emerald-600 dark:text-emerald-400">They agree: the argument principle.</span>
              ) : (
                <span className="text-rose-500">Mismatch (numerical trouble near the curve).</span>
              )}
              {analysis.clockwise && !analysis.undefinedCount && (
                <span className="block text-muted-foreground">γ runs clockwise around everything it encloses, so every count comes out negative.</span>
              )}
              {analysis.unusual && !analysis.clockwise && (
                <span className="block text-muted-foreground">
                  γ winds around some points more than once or clockwise; each zero or pole counts as many times as
                  γ winds around it, negative for clockwise.
                </span>
              )}
              {analysis.nearCurve && !analysis.undefinedCount && (
                <span className="block text-amber-600 dark:text-amber-400">
                  A zero or pole is very close to γ: watch f(γ) swing past 0 or out to infinity.
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-xs">
            <div className="font-medium text-foreground">Residues of poles inside γ</div>
            {analysis.enclosedPoles.length === 0 ? (
              <div className="text-muted-foreground">No poles inside γ.</div>
            ) : (
              <ul className="space-y-1 font-mono text-foreground">
                {analysis.enclosedPoles.map((e) => (
                  <li key={e.pole.id}>
                    Res at {fmtComplex(e.pole, 2)}
                    {e.pole.order > 1 ? ` (order ${e.pole.order})` : ''} = {fmtComplex(e.res, 3)}
                    {e.n !== 1 ? ` × ${e.n}` : ''}
                  </li>
                ))}
              </ul>
            )}
            <div className="grid grid-cols-1 gap-1 border-t pt-2 font-mono">
              <div>
                <span className="text-muted-foreground">∮ f dz (numerical) = </span>
                <span className="text-foreground">{analysis.integral ? fmtComplex(analysis.integral, 4) : 'undefined'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">2πi · Σ Res = </span>
                <span className="text-foreground">{analysis.undefinedCount ? 'undefined' : fmtComplex(analysis.predicted, 4)}</span>
              </div>
              {integralGap !== null && integralGap !== undefined && (
                <div className="text-muted-foreground">difference: {integralGap < 1e-12 ? '< 10⁻¹²' : integralGap.toExponential(1)}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Tool</span>
          <OptionGroup options={TOOL_OPTIONS} value={tool} onValueChange={setTool} aria-label="Tool" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedRoot ? (
            <>
              <span className="text-xs text-muted-foreground">
                Selected {selected!.kind} at <span className="font-mono text-foreground">{fmtComplex(selectedRoot, 2)}</span>, order{' '}
                <span className="font-mono text-foreground">{selectedRoot.order}</span>
              </span>
              <ActionButton
                onClick={() => editSelected((r) => ({ ...r, order: Math.max(1, r.order - 1) }))}
                disabled={selectedRoot.order <= 1}
                aria-label="Lower the order"
              >
                Order −
              </ActionButton>
              <ActionButton
                onClick={() => editSelected((r) => ({ ...r, order: Math.min(MAX_ORDER, r.order + 1) }))}
                disabled={selectedRoot.order >= MAX_ORDER}
                aria-label="Raise the order"
              >
                Order +
              </ActionButton>
              <ActionButton onClick={removeSelected}>Delete</ActionButton>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">
              Tap a zero or pole to select it and change its order. Up to {MAX_ROOTS} of each.
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Coloring</span>
          <OptionGroup options={COLORING_OPTIONS} value={coloring} onValueChange={setColoring} aria-label="Coloring" />
          <ToggleButton pressed={phaseLines} onPressedChange={setPhaseLines}>
            Phase lines
          </ToggleButton>
          <ToggleButton pressed={tracing} onPressedChange={setTracing}>
            Trace γ
          </ToggleButton>
          <ActionButton onClick={() => setContour((c) => [...c].reverse())}>Reverse γ</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Start from</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => loadPreset(p)} className="font-mono">
              {p.label}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setZeros([]);
              setPoles([]);
              setSelected(null);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <DemoNote>
          Hue is the argument of f (red for positive reals, then yellow, green, blue as the angle grows); with rings
          on, each band is a doubling of |f|. Turns are counted by following arg f in small steps along γ; the
          integral uses Gauss–Legendre quadrature on the drawn polygon, and residues of higher-order poles are
          computed exactly from the factored form.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
