'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import {
  INK,
  type PlotView,
  clamp,
  clear,
  diverging,
  drawArrow,
  drawAxes,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { type Expr, compile2, diff, mul, parse, simplify, sub, toText } from '@/lib/calculus/expr';
import { cellImage, signedArea } from '@/lib/calculus/changeOfVariables';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * How a map stretches area. A map T(u, v) = (x, y) carries the uv-grid on
 * the left to the curved grid on the right, coloured by the local area
 * factor |det J| (rose where the map flips orientation). One small cell is
 * highlighted; its image is a curved quadrilateral, and the parallelogram
 * spanned by T_u Δu and T_v Δv, the linear approximation, is drawn over it.
 * Shrink the cell and the measured area ratio closes in on |det J|. The
 * morph slider slides from the identity to T so the grid visibly warps.
 */

const HEIGHT = 380;
const LINES = 14;
const CELLS = 28;
const U_COL = INK.f;
const V_COL = INK.df;

interface Domain {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

interface Preset {
  id: string;
  label: string;
  x: string;
  y: string;
  domain: Domain;
  names: [string, string];
  blurb: string;
}

const PRESETS: Preset[] = [
  {
    id: 'polar',
    label: 'Polar',
    x: 'u cos(v)',
    y: 'u sin(v)',
    domain: { u0: 0.2, u1: 2, v0: 0, v1: 2 * Math.PI },
    names: ['r', 'θ'],
    blurb: 'u is the radius r and v the angle θ. det J = r: cells far from the origin are stretched the most, and at r = 0 a whole edge collapses to a point.',
  },
  {
    id: 'shear',
    label: 'Shear',
    x: 'u + 0.8v',
    y: 'v',
    domain: { u0: -1.5, u1: 1.5, v0: -1.5, v1: 1.5 },
    names: ['u', 'v'],
    blurb: 'A shear slides each row sideways in proportion to its height. Squares become parallelograms of the same base and height, so det J = 1 everywhere.',
  },
  {
    id: 'linear',
    label: 'Linear (matrix)',
    x: '',
    y: '',
    domain: { u0: -1, u1: 1, v0: -1, v1: 1 },
    names: ['u', 'v'],
    blurb: 'A linear map stretches every cell by the same factor, the determinant ad − bc. Make it negative and the grid turns inside out.',
  },
  {
    id: 'square',
    label: 'Complex squaring',
    x: 'u^2 - v^2',
    y: '2u v',
    domain: { u0: 0, u1: 1.3, v0: -1.3, v1: 1.3 },
    names: ['u', 'v'],
    blurb: 'z ↦ z² with z = u + iv. It doubles angles and squares lengths; det J = 4(u² + v²), so area near the origin is crushed and far away is blown up. Right angles stay right angles.',
  },
  {
    id: 'elliptic',
    label: 'Elliptical',
    x: 'cosh(u) cos(v)',
    y: 'sinh(u) sin(v)',
    domain: { u0: 0, u1: 1.2, v0: 0, v1: 2 * Math.PI },
    names: ['μ', 'ν'],
    blurb: 'Elliptical coordinates: curves of constant u are confocal ellipses, curves of constant v are hyperbolas with the same foci (±1, 0). det J = sinh²u + sin²v.',
  },
  {
    id: 'fold',
    label: 'Fold',
    x: 'u',
    y: 'v^2 - 0.5',
    domain: { u0: -1, u1: 1, v0: -1, v1: 1 },
    names: ['u', 'v'],
    blurb: 'The plane folded along v = 0: the lower half lands on top of the upper half, upside down. det J = 2v changes sign across the crease, where it is zero.',
  },
];

function linearFormula(a: number, b: number, c: number, d: number): [string, string] {
  const term = (k: number, v: string, first: boolean) => {
    const s = Number(k.toFixed(2));
    if (first) return `${s}${v}`;
    return `${s < 0 ? '-' : '+'} ${Math.abs(s)}${v}`;
  };
  return [`${term(a, 'u', true)} ${term(b, 'v', false)}`, `${term(c, 'u', true)} ${term(d, 'v', false)}`];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Map a signed area factor to a colour: sky for orientation kept, rose for flipped, brighter for bigger. */
function factorColour(d: number, max: number, alpha = 0.8): string {
  const t = Math.log1p(Math.abs(d)) / Math.log1p(Math.max(max, 1e-9));
  const [r, g, b] = diverging(Math.sign(d) * (0.25 + 0.75 * clamp(t, 0, 1)));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function JacobianWarp() {
  const [presetId, setPresetId] = useState('polar');
  const [xSrc, setXSrc] = useState(PRESETS[0].x);
  const [ySrc, setYSrc] = useState(PRESETS[0].y);
  const [domain, setDomain] = useState<Domain>(PRESETS[0].domain);
  const [names, setNames] = useState<[string, string]>(PRESETS[0].names);
  const [mat, setMat] = useState<[number, number, number, number]>([1.2, 0.6, -0.4, 0.9]);
  const [centre, setCentre] = useState<[number, number]>([1.3, 0.9]);
  const [sizeK, setSizeK] = useState(0.15);
  const [s, setS] = useState(1);
  const [playing, setPlaying] = useState(false);
  const dirRef = useRef(1);
  const preset = PRESETS.find((p) => p.id === presetId);

  useAnimationFrame((dt) => {
    let next = s + dirRef.current * dt * 0.35;
    if (next >= 1) {
      next = 1;
      dirRef.current = -1;
    } else if (next <= 0) {
      next = 0;
      dirRef.current = 1;
    }
    setS(next);
  }, playing);

  const map = useMemo(() => {
    const X = parse(xSrc, ['u', 'v']);
    const Y = parse(ySrc, ['u', 'v']);
    const parts: Expr[] = [diff(X, 'u'), diff(X, 'v'), diff(Y, 'u'), diff(Y, 'v')];
    const det = simplify(sub(mul(parts[0], parts[3]), mul(parts[1], parts[2])));
    const [xu, xv, yu, yv] = parts.map((e) => compile2(e, 'u', 'v'));
    return {
      x: compile2(X, 'u', 'v'),
      y: compile2(Y, 'u', 'v'),
      xu,
      xv,
      yu,
      yv,
      texts: parts.map((e) => toText(e)),
      detText: toText(det),
    };
  }, [xSrc, ySrc]);

  const { u0, u1, v0, v1 } = domain;
  const du = sizeK * (u1 - u0);
  const dv = sizeK * (v1 - v0);
  const cu = clamp(centre[0], u0 + du / 2, u1 - du / 2);
  const cv = clamp(centre[1], v0 + dv / 2, v1 - dv / 2);

  // the map at morph stage s, its Jacobian, and its determinant
  const T = useMemo(
    () => (u: number, v: number): [number, number] => [lerp(u, map.x(u, v), s), lerp(v, map.y(u, v), s)],
    [map, s]
  );
  const J = (u: number, v: number): [number, number, number, number] => [
    1 - s + s * map.xu(u, v),
    s * map.xv(u, v),
    s * map.yu(u, v),
    1 - s + s * map.yv(u, v),
  ];
  const detAt = (u: number, v: number) => {
    const [a, b, c, d] = J(u, v);
    return a * d - b * c;
  };

  // the bounding boxes of the grid before and after, to frame the morph
  const boxes = useMemo(() => {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let j = 0; j <= 24; j++)
      for (let i = 0; i <= 24; i++) {
        const u = u0 + ((u1 - u0) * i) / 24;
        const v = v0 + ((v1 - v0) * j) / 24;
        const x = map.x(u, v);
        const y = map.y(u, v);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    const lim = 50;
    const after = Number.isFinite(x0)
      ? { x0: clamp(x0, -lim, lim), x1: clamp(x1, -lim, lim), y0: clamp(y0, -lim, lim), y1: clamp(y1, -lim, lim) }
      : { x0: -1, x1: 1, y0: -1, y1: 1 };
    return { before: { x0: u0, x1: u1, y0: v0, y1: v1 }, after };
  }, [map, u0, u1, v0, v1]);

  // measurements on the highlighted cell
  const measure = useMemo(() => {
    const pts = cellImage(T, cu - du / 2, cv - dv / 2, du, dv, 32);
    const area = signedArea(pts);
    return { pts, area, ratio: area / (du * dv) };
  }, [T, cu, cv, du, dv]);
  const det = detAt(cu, cv);
  const relErr = Math.abs(Math.abs(measure.ratio) - Math.abs(det)) / Math.max(1e-12, Math.abs(det));

  // ---------------------------------------------------------------- left: the uv-plane
  const uvViewRef = useRef<PlotView | null>(null);
  const { canvasRef: uvRef } = useCanvas(
    (ctx, width, height) => {
      const pu = 0.08 * (u1 - u0);
      const pv = 0.08 * (v1 - v0);
      const view = makeView({ xMin: u0 - pu, xMax: u1 + pu, yMin: v0 - pv, yMax: v1 + pv }, width, height);
      uvViewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: names[0], yLabel: names[1] });
      // the domain, coloured by the area factor of T (the full map)
      const hu = (u1 - u0) / CELLS;
      const hv = (v1 - v0) / CELLS;
      let max = 0;
      const vals = new Float64Array(CELLS * CELLS);
      for (let j = 0; j < CELLS; j++)
        for (let i = 0; i < CELLS; i++) {
          const u = u0 + (i + 0.5) * hu;
          const v = v0 + (j + 0.5) * hv;
          const d = map.xu(u, v) * map.yv(u, v) - map.xv(u, v) * map.yu(u, v);
          vals[j * CELLS + i] = d;
          if (Number.isFinite(d)) max = Math.max(max, Math.abs(d));
        }
      for (let j = 0; j < CELLS; j++)
        for (let i = 0; i < CELLS; i++) {
          const d = vals[j * CELLS + i];
          if (!Number.isFinite(d)) continue;
          ctx.fillStyle = factorColour(d, max, 0.32);
          const x = view.sx(u0 + i * hu);
          const y = view.sy(v0 + (j + 1) * hv);
          ctx.fillRect(x, y, hu * view.scaleX + 0.5, hv * view.scaleY + 0.5);
        }
      // grid lines
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k <= LINES; k++) {
        const u = u0 + ((u1 - u0) * k) / LINES;
        const v = v0 + ((v1 - v0) * k) / LINES;
        ctx.moveTo(view.sx(u), view.sy(v0));
        ctx.lineTo(view.sx(u), view.sy(v1));
        ctx.moveTo(view.sx(u0), view.sy(v));
        ctx.lineTo(view.sx(u1), view.sy(v));
      }
      ctx.stroke();
      // the highlighted cell, with its u-edge and v-edge in their colours
      const a = [cu - du / 2, cv - dv / 2];
      ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
      ctx.fillRect(view.sx(a[0]), view.sy(a[1] + dv), du * view.scaleX, dv * view.scaleY);
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(view.sx(a[0]), view.sy(a[1] + dv), du * view.scaleX, dv * view.scaleY);
      const w = Math.max(du * view.scaleX, 18);
      const h = Math.max(dv * view.scaleY, 18);
      drawArrow(ctx, view, a[0], a[1], a[0] + w / view.scaleX, a[1], { color: U_COL, width: 2, head: 7 });
      drawArrow(ctx, view, a[0], a[1], a[0], a[1] + h / view.scaleY, { color: V_COL, width: 2, head: 7 });
      drawScreenText(ctx, `${names[0]}${names[1]}-plane (drag the cell)`, 8, 8, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
      drawScreenText(ctx, `Δ${names[0]} × Δ${names[1]} = ${(du * dv).toPrecision(3)}`, 8, height - 20, { color: INK.highlight, font: '11px ui-sans-serif, system-ui' });
    },
    [map, domain, names, cu, cv, du, dv]
  );

  // ---------------------------------------------------------------- right: the image
  const { canvasRef: xyRef } = useCanvas(
    (ctx, width, height) => {
      const { before, after } = boxes;
      const bx0 = lerp(before.x0, after.x0, s);
      const bx1 = lerp(before.x1, after.x1, s);
      const by0 = lerp(before.y0, after.y0, s);
      const by1 = lerp(before.y1, after.y1, s);
      const px = 0.08 * Math.max(bx1 - bx0, 0.5);
      const py = 0.08 * Math.max(by1 - by0, 0.5);
      const view = makeView({ xMin: bx0 - px, xMax: bx1 + px, yMin: by0 - py, yMax: by1 + py }, width, height, { equal: true });
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      // nodes of the image grid
      const N = CELLS;
      const gx = new Float64Array((N + 1) * (N + 1));
      const gy = new Float64Array((N + 1) * (N + 1));
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const [x, y] = T(u0 + ((u1 - u0) * i) / N, v0 + ((v1 - v0) * j) / N);
          gx[j * (N + 1) + i] = x;
          gy[j * (N + 1) + i] = y;
        }
      // image cells coloured by the local area factor of T at this stage
      const dets = new Float64Array(N * N);
      let max = 0;
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const d = detAt(u0 + ((i + 0.5) * (u1 - u0)) / N, v0 + ((j + 0.5) * (v1 - v0)) / N);
          dets[j * N + i] = d;
          if (Number.isFinite(d)) max = Math.max(max, Math.abs(d));
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const d = dets[j * N + i];
          const k = j * (N + 1) + i;
          const corners = [k, k + 1, k + N + 2, k + N + 1];
          if (!Number.isFinite(d) || corners.some((c) => !Number.isFinite(gx[c] + gy[c]))) continue;
          ctx.fillStyle = factorColour(d, max, d < 0 ? 0.5 : 0.42);
          ctx.beginPath();
          corners.forEach((c, n) => (n ? ctx.lineTo(view.sx(gx[c]), view.sy(gy[c])) : ctx.moveTo(view.sx(gx[c]), view.sy(gy[c]))));
          ctx.closePath();
          ctx.fill();
        }
      // the warped grid lines
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1;
      const samples = 64;
      for (let k = 0; k <= LINES; k++) {
        const uc = u0 + ((u1 - u0) * k) / LINES;
        const vc = v0 + ((v1 - v0) * k) / LINES;
        for (const constU of [true, false]) {
          ctx.beginPath();
          let pen = false;
          for (let i = 0; i <= samples; i++) {
            const t = i / samples;
            const [x, y] = constU ? T(uc, lerp(v0, v1, t)) : T(lerp(u0, u1, t), vc);
            if (!Number.isFinite(x) || !Number.isFinite(y)) {
              pen = false;
              continue;
            }
            if (pen) ctx.lineTo(view.sx(x), view.sy(y));
            else ctx.moveTo(view.sx(x), view.sy(y));
            pen = true;
          }
          ctx.stroke();
        }
      }
      // the image of the cell
      const drawCell = (v: PlotView, lw: number) => {
        ctx.beginPath();
        measure.pts.forEach(([x, y], i) => (i ? ctx.lineTo(v.sx(x), v.sy(y)) : ctx.moveTo(v.sx(x), v.sy(y))));
        ctx.closePath();
        ctx.fillStyle = 'rgba(253, 230, 138, 0.4)';
        ctx.fill();
        ctx.strokeStyle = INK.highlight;
        ctx.lineWidth = lw;
        ctx.stroke();
      };
      // the tangent parallelogram about T(centre), spanned by T_u Δu and T_v Δv
      const [cx, cy] = T(cu, cv);
      const [a, b, c, d] = J(cu, cv);
      const eu: [number, number] = [a * du, c * du];
      const ev: [number, number] = [b * dv, d * dv];
      const p0: [number, number] = [cx - (eu[0] + ev[0]) / 2, cy - (eu[1] + ev[1]) / 2];
      const drawPara = (v: PlotView, head: number) => {
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = INK.violet;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(v.sx(p0[0]), v.sy(p0[1]));
        ctx.lineTo(v.sx(p0[0] + eu[0]), v.sy(p0[1] + eu[1]));
        ctx.lineTo(v.sx(p0[0] + eu[0] + ev[0]), v.sy(p0[1] + eu[1] + ev[1]));
        ctx.lineTo(v.sx(p0[0] + ev[0]), v.sy(p0[1] + ev[1]));
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        drawArrow(ctx, v, p0[0], p0[1], p0[0] + eu[0], p0[1] + eu[1], { color: U_COL, width: 2, head });
        drawArrow(ctx, v, p0[0], p0[1], p0[0] + ev[0], p0[1] + ev[1], { color: V_COL, width: 2, head });
      };
      drawCell(view, 1.5);
      drawPara(view, 7);

      // a magnifier on the cell, bottom right
      const inset = Math.min(150, Math.floor(width * 0.36));
      const ix = width - inset - 8;
      const iy = height - inset - 8;
      let ext = 1e-12;
      for (const [x, y] of measure.pts) ext = Math.max(ext, Math.abs(x - cx), Math.abs(y - cy));
      for (const [x, y] of [p0, [p0[0] + eu[0] + ev[0], p0[1] + eu[1] + ev[1]], [p0[0] + eu[0], p0[1] + eu[1]], [p0[0] + ev[0], p0[1] + ev[1]]])
        ext = Math.max(ext, Math.abs(x - cx), Math.abs(y - cy));
      ext *= 1.25;
      const k = inset / (2 * ext);
      const iv: PlotView = {
        ...view,
        sx: (x) => ix + inset / 2 + (x - cx) * k,
        sy: (y) => iy + inset / 2 - (y - cy) * k,
      };
      ctx.fillStyle = 'rgba(10, 10, 26, 0.92)';
      ctx.fillRect(ix, iy, inset, inset);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ix + 0.5, iy + 0.5, inset - 1, inset - 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ix, iy, inset, inset);
      ctx.clip();
      drawCell(iv, 1.5);
      drawPara(iv, 6);
      ctx.restore();
      drawScreenText(ctx, `magnified ×${fmt(k / view.scaleX, k / view.scaleX < 10 ? 1 : 0)}`, ix + 4, iy + 4, {
        color: INK.muted,
        font: '10px ui-sans-serif, system-ui',
      });
      drawScreenText(ctx, s < 1 ? `morph ${Math.round(s * 100)}% of the way to T` : 'xy-plane: the image under T', 8, 8, {
        color: INK.muted,
        font: '11px ui-sans-serif, system-ui',
      });
    },
    [boxes, T, measure, cu, cv, du, dv, s, map, domain]
  );

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id)!;
    setPresetId(id);
    setDomain(p.domain);
    setNames(p.names);
    const [x, y] = id === 'linear' ? linearFormula(...mat) : [p.x, p.y];
    setXSrc(x);
    setYSrc(y);
    setCentre([lerp(p.domain.u0, p.domain.u1, 0.7), lerp(p.domain.v0, p.domain.v1, 0.62)]);
  };
  const setMatrix = (k: number, value: number) => {
    const next = [...mat] as [number, number, number, number];
    next[k] = value;
    setMat(next);
    const [x, y] = linearFormula(...next);
    setXSrc(x);
    setYSrc(y);
  };

  const dragTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = uvViewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    setCentre([view.wx(px), view.wy(py)]);
  };

  const flipped = det < 0;
  const [n0, n1] = names;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={uvRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`The ${n0}${n1}-plane with a square grid and one highlighted cell, which you can drag.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragTo(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) dragTo(e);
          }}
        />
        <canvas
          ref={xyRef}
          className="block w-full border-t border-white/5 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The image of the grid under the map, coloured by the area factor, with the image of the highlighted cell and its tangent parallelogram."
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Map"
          value={presetId}
          options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Your own' }]}
          onValueChange={(id) => (id === 'custom' ? setPresetId('custom') : choose(id))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput
            label="x(u, v) ="
            value={xSrc}
            vars={['u', 'v']}
            onChange={(src) => {
              setXSrc(src);
              setPresetId('custom');
            }}
          />
          <FunctionInput
            label="y(u, v) ="
            value={ySrc}
            vars={['u', 'v']}
            onChange={(src) => {
              setYSrc(src);
              setPresetId('custom');
            }}
          />
        </div>
        {presetId === 'linear' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['a', 'b', 'c', 'd'] as const).map((name, k) => (
              <LabeledSlider
                key={name}
                label={<MathText>{`${name} (${['x_u', 'x_v', 'y_u', 'y_v'][k]})`}</MathText>}
                aria-label={name}
                value={mat[k]}
                displayValue={fmt(mat[k], 2)}
                min={-2}
                max={2}
                step={0.05}
                onValueChange={(v) => setMatrix(k, v)}
              />
            ))}
          </div>
        )}
        <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 font-mono text-xs sm:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">J =</span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-x border-muted-foreground/40 px-2">
              <span className="text-sky-400">{map.texts[0]}</span>
              <span className="text-pink-400">{map.texts[1]}</span>
              <span className="text-sky-400">{map.texts[2]}</span>
              <span className="text-pink-400">{map.texts[3]}</span>
            </div>
          </div>
          <div className="flex items-center break-all">det J = <MathText>{map.detText}</MathText></div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`(${fmt(cu, 2)}, ${fmt(cv, 2)})`} label={`cell centre (${n0}, ${n1})`} tone="amber" />
          <DemoStat value={fmt(det, 4)} label={s < 1 ? 'det J of the morphed map' : 'det J at the centre'} tone="purple" alarming={flipped} />
          <DemoStat value={fmt(measure.ratio, 4)} label="measured image area ÷ Δu Δv (signed)" tone="cyan" />
          <DemoStat value={`${(relErr * 100).toPrecision(2)}%`} label="ratio vs |det J|" tone="emerald" />
        </div>
        <DemoCallout tone={flipped ? 'rose' : undefined}>
          {flipped
            ? `det J is negative here: the map flips orientation, so the cell’s image is traversed clockwise (its sky ${n0}-edge and pink ${n1}-edge have swapped sides). Area still scales by |det J| = ${fmt(Math.abs(det), 3)}. `
            : `The image cell has ${fmt(Math.abs(measure.ratio), 3)} times the area of the original; the tangent parallelogram has exactly |det J| = ${fmt(Math.abs(det), 3)} times. `}
          {relErr < 0.005
            ? 'They agree to better than half a percent: on a small enough cell the map is practically linear.'
            : 'Shrink the cell and the curved quadrilateral straightens into the parallelogram, and the two numbers converge.'}{' '}
          {s === 1 && preset ? preset.blurb : ''}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Cell size (fraction of the domain)"
            value={-Math.log10(sizeK)}
            displayValue={sizeK.toPrecision(2)}
            min={0.4}
            max={2.5}
            step={0.01}
            onValueChange={(v) => setSizeK(10 ** -v)}
          />
          <div className="flex items-end gap-2">
            <LabeledSlider
              className="flex-1"
              label="Morph: identity → T"
              value={s}
              displayValue={`${Math.round(s * 100)}%`}
              min={0}
              max={1}
              step={0.01}
              onValueChange={(v) => {
                setPlaying(false);
                setS(v);
              }}
            />
            <ActionButton primary={!playing} onClick={() => setPlaying((p) => !p)}>
              {playing ? 'Pause' : 'Animate'}
            </ActionButton>
          </div>
        </div>
        <DemoNote>
          Colour shows the area factor: sky where the map keeps orientation, rose where it reverses it, brighter where
          area is stretched more (on a log scale). The morph is (1 − s)(u, v) + s T(u, v), so midway the readouts refer
          to that blended map. The image area is measured by the shoelace formula on 128 points around the curved
          boundary; the partial derivatives in J are exact, from the symbolic differentiator.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
