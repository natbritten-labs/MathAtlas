'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { surfaceMaterial, useThreeScene } from '../../shared/three';
import { compile2, diff, parse } from '@/lib/calculus/expr';
import type { Fn2 } from '@/lib/calculus/numeric';
import { dotMesh, dynamicLine, fmt, paren, polygonMesh, setLine, setPolygon } from '../sceneKit';
import { gridGeometry, writeSurface } from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * A microscope on a surface. The window around the point (a, b) shrinks
 * while the camera stays put, so the picture is magnified equally in every
 * direction. A differentiable surface flattens onto its tangent plane: the
 * largest gap between them shrinks like the square of the window. A cone, or
 * a surface with partial derivatives but no tangent plane, looks the same at
 * every magnification.
 */

const HEIGHT = 400;
const N = 48;
const HALF = 2.4;
const ZOOM_MAX = 3; // window from ±2 down to ±0.002
const PLANE = INK.violet;
const ERR_SAMPLES = 41;

interface Preset {
  label: string;
  value: string;
  a: number;
  b: number;
}

const PRESETS: Preset[] = [
  { label: 'x e^(−x²−y²)', value: 'x e^(-x^2-y^2)', a: 0.6, b: -0.3 },
  { label: 'sin x + cos y', value: 'sin(x) + cos(y)', a: 0.7, b: 0.5 },
  { label: 'x² − y²', value: 'x^2 - y^2', a: 0.5, b: 0.4 },
  { label: 'cone √(x² + y²)', value: 'sqrt(x^2 + y^2)', a: 0, b: 0 },
  { label: 'xy/√(x² + y²)', value: 'x y/sqrt(x^2 + y^2)', a: 0, b: 0 },
];

const windowOf = (s: number) => 2 * Math.pow(10, -s);

/** f(a, b), or its limit when the formula is 0/0 there (the average over a tiny circle). */
function valueAt(f: Fn2, a: number, b: number): number {
  const v = f(a, b);
  if (Number.isFinite(v)) return v;
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += f(a + 1e-9 * Math.cos((i * Math.PI) / 8), b + 1e-9 * Math.sin((i * Math.PI) / 8));
  return sum / 16;
}

/** A partial derivative: the symbolic one if it evaluates, else one-sided difference quotients if they agree. */
function partialAt(sym: number, right: number, left: number): number {
  if (Number.isFinite(sym)) return sym;
  return Math.abs(right - left) <= 1e-4 * (1 + Math.abs(right)) ? (right + left) / 2 : NaN;
}

export function TangentPlane() {
  const [src, setSrc] = useState(PRESETS[0].value);
  const [ab, setAb] = useState<[number, number]>([PRESETS[0].a, PRESETS[0].b]);
  const [s, setS] = useState(0.15);
  const [playing, setPlaying] = useState(false);

  const calc = useMemo(() => {
    const e = parse(src, ['x', 'y']);
    return { f: compile2(e), fx: compile2(diff(e, 'x')), fy: compile2(diff(e, 'y')) };
  }, [src]);

  const [a, b] = ab;
  const model = useMemo(() => {
    const { f } = calc;
    const f0 = valueAt(f, a, b);
    const h = 1e-6;
    const F = (x: number, y: number) => {
      const v = f(x, y);
      return Number.isFinite(v) ? v : f0;
    };
    const fx = partialAt(calc.fx(a, b), (F(a + h, b) - f0) / h, (f0 - F(a - h, b)) / h);
    const fy = partialAt(calc.fy(a, b), (F(a, b + h) - f0) / h, (f0 - F(a, b - h)) / h);
    const exists = Number.isFinite(fx) && Number.isFinite(fy);
    // the plane: the tangent plane if both partials exist, else the level plane z = f(a, b) for comparison
    const px = exists ? fx : 0;
    const py = exists ? fy : 0;
    const plane = (x: number, y: number) => f0 + px * (x - a) + py * (y - b);
    const gap = (w: number) => {
      let m = 0;
      for (let j = 0; j < ERR_SAMPLES; j++)
        for (let i = 0; i < ERR_SAMPLES; i++) {
          const x = a - w + (2 * w * i) / (ERR_SAMPLES - 1);
          const y = b - w + (2 * w * j) / (ERR_SAMPLES - 1);
          m = Math.max(m, Math.abs(F(x, y) - plane(x, y)));
        }
      return m;
    };
    const curve = Array.from({ length: 49 }, (_, i) => {
      const w = windowOf((ZOOM_MAX * i) / 48);
      return [w, gap(w)] as const;
    });
    return { F, f0, fx, fy, px, py, exists, plane, gap, curve };
  }, [calc, a, b]);

  const w = windowOf(s);
  const E = model.gap(w);

  const sRef = useRef(s);
  sRef.current = s;
  useAnimationFrame((dt) => {
    const next = Math.min(ZOOM_MAX, sRef.current + dt * 0.45);
    sRef.current = next;
    setS(next);
    if (next >= ZOOM_MAX) setPlaying(false);
  }, playing);

  const stateRef = useRef({ model, w, a, b, version: 0 });
  stateRef.current = { model, w, a, b, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [5.6, -6.6, 4.4], target: [0, 0, 0] }, ({ scene }) => {
    const geometry = gridGeometry(N);
    const surface = new THREE.Mesh(geometry, surfaceMaterial({ opacity: 1 }));
    const plane = polygonMesh(4, PLANE, 0.42);
    const outline = dynamicLine(5, PLANE);
    const dot = dotMesh(INK.white, 0.07);
    const frame = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(
        [[-1, -1], [1, -1], [1, -1], [1, 1], [1, 1], [-1, 1], [-1, 1], [-1, -1]].map(([x, y]) => new THREE.Vector3(x * HALF, y * HALF, -2.6))
      ),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.4 })
    );
    scene.add(surface, plane, outline, dot, frame);
    let seen = -1;
    return () => {
      const st = stateRef.current;
      if (st.version === seen) return;
      seen = st.version;
      const { model: m, w: win, a: A, b: B } = st;
      const k = HALF / win;
      // a fixed vertical squash for steep planes, the same at every zoom
      const zs = 1 / Math.max(1, Math.hypot(m.px, m.py));
      const Z = (z: number) => clamp((z - m.f0) * k * zs, -4, 4);
      writeSurface(
        geometry,
        N,
        (u, v, out) => {
          const x = A - win + 2 * win * u;
          const y = B - win + 2 * win * v;
          out[0] = (2 * u - 1) * HALF;
          out[1] = (2 * v - 1) * HALF;
          out[2] = Z(m.F(x, y));
        },
        // colour by the gap to the plane, in scene units: uniform once they coincide
        (sx, sy, sz) => {
          const x = A + sx / k;
          const y = B + sy / k;
          return 0.18 + Math.min(0.82, Math.abs(sz - Z(m.plane(x, y))) / 1.2);
        }
      );
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [
        u * HALF,
        v * HALF,
        Z(m.plane(A + u * win, B + v * win)),
      ]) as [number, number, number][];
      setPolygon(plane, corners);
      setLine(outline, [...corners, corners[0]]);
      dot.position.set(0, 0, 0);
    };
  });

  // log–log plot of the gap against the window
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const pts = model.curve.map(([ww, e]) => [Math.log10(ww), Math.log10(Math.max(e, 1e-16))] as const);
      const ys = pts.map((p) => p[1]).filter((y) => y > -15.5);
      const yMax = Math.max(0.5, ...ys) + 0.5;
      const yMin = Math.min(yMax - 3, ...ys) - 0.5;
      const view = makeView({ xMin: Math.log10(windowOf(ZOOM_MAX)) - 0.15, xMax: Math.log10(2) + 0.15, yMin, yMax }, width, height, { pad: 6 });
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'log₁₀ w', yLabel: 'log₁₀ max gap', xStep: 1, yStep: yMax - yMin > 10 ? 2 : 1 });
      // reference slopes through the right-hand end of the curve
      const [x1, y1] = pts[0];
      const x0 = view.xMin;
      drawSegment(ctx, view, x0, y1 - 2 * (x1 - x0), x1, y1, { color: INK.good, width: 1, dash: [5, 4] });
      drawSegment(ctx, view, x0, y1 - (x1 - x0), x1, y1, { color: INK.bad, width: 1, dash: [5, 4] });
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        const py = view.sy(Math.max(y, view.yMin));
        if (i) ctx.lineTo(view.sx(x), py);
        else ctx.moveTo(view.sx(x), py);
      });
      ctx.stroke();
      drawPoint(ctx, view, Math.log10(w), Math.max(view.yMin, Math.log10(Math.max(E, 1e-16))), { color: INK.white, r: 5 });
      drawScreenText(ctx, 'slope 2: gap ∝ w² (tangent plane)', width - 8, height - 38, { color: INK.good, align: 'right', font: '11px ui-sans-serif, system-ui' });
      drawScreenText(ctx, 'slope 1: gap ∝ w (no tangent plane)', width - 8, height - 22, { color: INK.bad, align: 'right', font: '11px ui-sans-serif, system-ui' });
    },
    [model, w, E]
  );

  const zoom = 2 / w;
  const flat = E / w;
  const differentiable = model.exists && model.curve[48][1] / model.curve[48][0] < 1e-2;
  const planeText = model.exists
    ? `z = ${fmt(model.f0, 3)} + ${paren(model.fx, 3)}(x − ${paren(a)}) + ${paren(model.fy, 3)}(y − ${paren(b)})`
    : 'no tangent plane: a partial derivative does not exist';

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-5">
        <div
          ref={containerRef}
          className="w-full touch-none md:col-span-3"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The surface near the point, magnified, with the tangent plane as a translucent violet square."
        />
        <canvas
          ref={canvasRef}
          className="block w-full border-t border-white/5 md:col-span-2 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Log–log plot of the largest gap between the surface and the plane against the window size, with reference slopes 1 and 2."
        />
      </div>
      <DemoControls>
        <FunctionInput
          label="f(x, y) ="
          value={src}
          vars={['x', 'y']}
          presets={PRESETS.map(({ label, value }) => ({ label, value }))}
          onChange={(v) => {
            setSrc(v);
            const preset = PRESETS.find((p) => p.value === v);
            if (preset) setAb([preset.a, preset.b]);
            setS(0.15);
          }}
        />
        <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs" style={{ color: PLANE }}>
          <MathText>{planeText}</MathText>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`×${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}`} label={`magnification (window ±${w < 0.01 ? w.toExponential(1) : fmt(w, 3)})`} />
          <DemoStat value={E < 1e-3 ? E.toExponential(2) : fmt(E, 4)} label="largest gap |f − plane| in the window" tone="cyan" />
          <DemoStat value={fmt(flat, 4)} label="gap ÷ w (how it looks on screen)" tone={flat < 0.05 ? 'emerald' : 'rose'} />
          <DemoStat value={fmt(E / (w * w), 3)} label="gap ÷ w²" tone="violet" />
        </div>
        <DemoCallout tone={differentiable ? 'emerald' : 'rose'}>
          <MathText>{differentiable
            ? `On screen the gap is gap ÷ w = ${fmt(flat, 4)} of the window. Each tenfold zoom divides it by about ten, because the gap itself shrinks like w² (gap ÷ w² stays near ${fmt(E / (w * w), 2)}). Zoom far enough and the surface cannot be told from its tangent plane: that is what differentiable means.`
            : model.exists
              ? `Both partial derivatives exist here (f_x = ${fmt(model.fx, 3)}, f_y = ${fmt(model.fy, 3)}), so there is a candidate plane, but gap ÷ w stays at ${fmt(flat, 3)} however far you zoom. The surface never flattens: f is not differentiable at this point.`
              : `At this point a partial derivative does not exist (the one-sided slopes disagree), so there is no tangent plane; the violet square is just the level plane z = ${fmt(model.f0, 3)}. Zoom in: the picture never changes, because the surface is a cone at every scale.`}</MathText>
        </DemoCallout>
        <LabeledSlider
          label="Zoom (log scale)"
          value={s}
          displayValue={`×${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}`}
          min={0}
          max={ZOOM_MAX}
          step={0.01}
          onValueChange={(v) => {
            setPlaying(false);
            setS(v);
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="a" value={a} displayValue={fmt(a)} min={-1.5} max={1.5} step={0.01} onValueChange={(v) => setAb([v, b])} />
          <LabeledSlider label="b" value={b} displayValue={fmt(b)} min={-1.5} max={1.5} step={0.01} onValueChange={(v) => setAb([a, v])} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (s >= ZOOM_MAX - 1e-6) setS(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Zoom in'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setS(0);
            }}
          >
            Zoom out
          </ActionButton>
        </div>
        <DemoNote>
          The window is the square a − w ≤ x ≤ a + w, b − w ≤ y ≤ b + w, drawn the same size at every zoom with equal
          magnification in all three directions (steep planes are squashed vertically by a fixed factor). The surface
          is coloured by its distance from the plane on screen. The gap is measured on a {ERR_SAMPLES} × {ERR_SAMPLES}{' '}
          grid. Where the formula reads 0/0, as for xy/√(x² + y²) at the origin, f takes its limiting value 0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
