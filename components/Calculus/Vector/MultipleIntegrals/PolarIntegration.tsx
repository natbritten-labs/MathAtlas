'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import {
  INK,
  type PlotView,
  clear,
  drawAxes,
  drawLabel,
  drawScreenText,
  makeView,
  pointerPos,
  ramp,
  useCanvas,
} from '../../shared/plot';
import { compile2, parse } from '@/lib/calculus/expr';
import {
  POLAR_REGIONS,
  type PolarCell,
  cartesianSum,
  exactPolar,
  insideRegion,
  polarCells,
  polarSum,
} from '@/lib/calculus/polarIntegrals';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * Polar rectangles. A region is cut into cells r₀ ≤ r ≤ r₁, θ₀ ≤ θ ≤ θ₁,
 * coloured by area: cells far from the origin are bigger, because a cell’s
 * area is ½(r₁² − r₀²)Δθ = r̄ Δr Δθ. The inset magnifies one cell until it is
 * nearly an r̄Δθ × Δr rectangle, which is where dA = r dr dθ comes from. The
 * readouts integrate the same f over the same region with polar cells and
 * with a Cartesian grid of squares, against the exact value.
 */

const HEIGHT = 400;

const PRESETS = [
  { label: 'e^(−(x²+y²))', value: 'e^(-(x^2+y^2))', polar: 'e^(−r²)' },
  { label: 'x² + y²', value: 'x^2 + y^2', polar: 'r²' },
  { label: '1 (area)', value: '1', polar: '1' },
  { label: 'x', value: 'x', polar: 'r cos θ' },
];

type Colouring = 'area' | 'contribution';

/** Trace the outline of a polar cell (outer arc, then inner arc back) in a view centred on the origin. */
function cellPath(ctx: CanvasRenderingContext2D, view: PlotView, c: PolarCell) {
  const ox = view.sx(0);
  const oy = view.sy(0);
  const k = view.scaleX;
  ctx.beginPath();
  // canvas angles run clockwise (y down), so θ maps to −θ
  ctx.arc(ox, oy, c.r1 * k, -c.t0, -c.t1, true);
  if (c.r0 > 0) ctx.arc(ox, oy, c.r0 * k, -c.t1, -c.t0, false);
  else ctx.lineTo(ox, oy);
  ctx.closePath();
}

export function PolarIntegration() {
  const [regionId, setRegionId] = useState('disc');
  const [src, setSrc] = useState(PRESETS[0].value);
  const [nr, setNr] = useState(6);
  const [nt, setNt] = useState(16);
  const [nCart, setNCart] = useState(16);
  const [cartesian, setCartesian] = useState(false);
  const [colouring, setColouring] = useState<Colouring>('area');
  const [pick, setPick] = useState<[number, number] | null>(null);
  const region = POLAR_REGIONS.find((r) => r.id === regionId)!;

  const f = useMemo(() => compile2(parse(src, ['x', 'y'])), [src]);
  const cells = useMemo(() => polarCells(region, nr, nt), [region, nr, nt]);
  const exact = useMemo(() => exactPolar(f, region), [f, region]);
  const polar = useMemo(() => polarSum(f, cells), [f, cells]);
  const cart = useMemo(() => cartesianSum(f, region, nCart), [f, region, nCart]);

  // the selected cell: the one containing the picked point, or by default a cell near the rim
  const selected = useMemo(() => {
    if (!cells.length) return null;
    const find = ([x, y]: [number, number]) => {
      const r = Math.hypot(x, y);
      const th = Math.atan2(y, x);
      return (
        cells.find((c) => {
          let a = th;
          while (a < c.t0) a += 2 * Math.PI;
          while (a >= c.t0 + 2 * Math.PI) a -= 2 * Math.PI;
          return a <= c.t1 && r >= c.r0 && r <= c.r1;
        }) ?? null
      );
    };
    if (pick) {
      const c = find(pick);
      if (c) return c;
    }
    // the outermost cell of the middle wedge
    const tm = (region.theta[0] + region.theta[1]) / 2;
    const rr = 0.85 * region.rOut(tm);
    return find([rr * Math.cos(tm), rr * Math.sin(tm)]) ?? cells[cells.length - 1];
  }, [cells, pick, region]);

  const extremes = useMemo(() => {
    let maxA = 0;
    let minA = Infinity;
    let maxC = 0;
    const contrib = cells.map((c) => f(c.rm * Math.cos(c.tm), c.rm * Math.sin(c.tm)) * c.area);
    for (let i = 0; i < cells.length; i++) {
      maxA = Math.max(maxA, cells[i].area);
      minA = Math.min(minA, cells[i].area);
      if (Number.isFinite(contrib[i])) maxC = Math.max(maxC, Math.abs(contrib[i]));
    }
    return { maxA, minA, maxC, contrib };
  }, [cells, f]);

  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const b = region.box;
      const view = makeView({ xMin: b.x0 - 0.15, xMax: b.x1 + 0.15, yMin: b.y0 - 0.15, yMax: b.y1 + 0.15 }, width, height, { equal: true });
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      // polar cells, coloured by area (or by contribution f·ΔA)
      cells.forEach((c, i) => {
        const v =
          colouring === 'area'
            ? c.area / (extremes.maxA || 1)
            : 0.5 + (0.5 * (extremes.contrib[i] || 0)) / (extremes.maxC || 1);
        const [r, g, bl] = ramp(Math.max(0, Math.min(1, v)));
        ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, 0.72)`;
        cellPath(ctx, view, c);
        ctx.fill();
        ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      // the Cartesian squares whose centres are inside, for comparison
      if (cartesian) {
        const hx = (b.x1 - b.x0) / nCart;
        const hy = (b.y1 - b.y0) / nCart;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let j = 0; j < nCart; j++)
          for (let i = 0; i < nCart; i++) {
            const x = b.x0 + i * hx;
            const y = b.y0 + j * hy;
            if (!insideRegion(region, x + hx / 2, y + hy / 2)) continue;
            ctx.rect(view.sx(x), view.sy(y + hy), hx * view.scaleX, hy * view.scaleY);
          }
        ctx.stroke();
      }
      // the true boundary
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const [t0, t1] = region.theta;
      for (let i = 0; i <= 240; i++) {
        const t = t0 + ((t1 - t0) * i) / 240;
        const r = region.rOut(t);
        const px = view.sx(r * Math.cos(t));
        const py = view.sy(r * Math.sin(t));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      if (region.rIn(t0) > 0) {
        ctx.moveTo(view.sx(region.rIn(t1) * Math.cos(t1)), view.sy(region.rIn(t1) * Math.sin(t1)));
        for (let i = 240; i >= 0; i--) {
          const t = t0 + ((t1 - t0) * i) / 240;
          const r = region.rIn(t);
          ctx.lineTo(view.sx(r * Math.cos(t)), view.sy(r * Math.sin(t)));
        }
      } else if (t1 - t0 < 2 * Math.PI - 1e-9) {
        ctx.lineTo(view.sx(0), view.sy(0));
        ctx.closePath();
      }
      ctx.stroke();
      if (selected) {
        cellPath(ctx, view, selected);
        ctx.strokeStyle = INK.highlight;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      drawScreenText(
        ctx,
        colouring === 'area' ? 'colour: cell area (bright = big)' : 'colour: f × cell area',
        8,
        8,
        { color: INK.muted, font: '11px ui-sans-serif, system-ui' }
      );
      drawScreenText(ctx, 'click a cell to magnify it', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [region, cells, colouring, extremes, cartesian, nCart, selected]
  );

  // the inset: the selected cell, turned so its radial direction points up
  const { canvasRef: insetRef } = useCanvas(
    (ctx, width, height) => {
      if (!selected) {
        clear(ctx, { width, height });
        return;
      }
      const c = selected;
      const dr = c.r1 - c.r0;
      const dt = c.t1 - c.t0;
      const arc = c.rm * dt;
      // local coordinates: radial direction up, increasing θ to the left
      const local = (r: number, t: number): [number, number] => [-r * Math.sin(t - c.tm), r * Math.cos(t - c.tm) - c.rm];
      // frame the cell and its rectangle with a margin
      let extent = Math.max(dr, arc) / 2;
      for (let i = 0; i <= 16; i++)
        for (const r of [c.r0, c.r1]) {
          const [x, y] = local(r, c.t0 + (dt * i) / 16);
          extent = Math.max(extent, Math.abs(x), Math.abs(y));
        }
      const half = 1.45 * extent;
      const view = makeView({ xMin: -half, xMax: half, yMin: -half, yMax: half }, width, height, { equal: true });
      clear(ctx, view);
      // faint rays towards the origin, to show the sides converge
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      for (const t of [c.t0, c.t1]) {
        const [ax, ay] = local(c.r1 + half, t);
        const [bx, by] = local(Math.max(0, c.r0 - 2 * half), t);
        ctx.beginPath();
        ctx.moveTo(view.sx(ax), view.sy(ay));
        ctx.lineTo(view.sx(bx), view.sy(by));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // the cell
      ctx.beginPath();
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        const [x, y] = local(c.r1, c.t0 + (dt * i) / steps);
        if (i) ctx.lineTo(view.sx(x), view.sy(y));
        else ctx.moveTo(view.sx(x), view.sy(y));
      }
      for (let i = steps; i >= 0; i--) {
        const [x, y] = local(c.r0, c.t0 + (dt * i) / steps);
        ctx.lineTo(view.sx(x), view.sy(y));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(253, 230, 138, 0.25)';
      ctx.fill();
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 2;
      ctx.stroke();
      // the approximating rectangle r̄Δθ × Δr
      ctx.strokeStyle = INK.violet;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(view.sx(-arc / 2), view.sy(dr / 2), arc * view.scaleX, dr * view.scaleY);
      ctx.setLineDash([]);
      drawLabel(ctx, view, `Δr = ${fmt(dr, 3)}`, arc / 2, 0, { color: INK.violet, dx: 8, dy: 0, baseline: 'middle' });
      drawLabel(ctx, view, `r̄Δθ = ${fmt(arc, 3)}`, 0, -dr / 2, { color: INK.violet, dx: 0, dy: 8, align: 'center', baseline: 'top' });
      drawScreenText(ctx, `cell at r̄ = ${fmt(c.rm, 3)}, θ̄ = ${fmt((c.tm * 180) / Math.PI, 1)}°`, 8, 8, { color: INK.highlight });
      drawScreenText(ctx, `area ½(r₁² − r₀²)Δθ = ${c.area.toPrecision(4)}`, 8, 24, { color: INK.text });
      drawScreenText(ctx, `r̄ · Δr · Δθ = ${(c.rm * dr * dt).toPrecision(4)}`, 8, 40, { color: INK.violet });
      drawScreenText(ctx, '↑ away from the origin', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [selected]
  );

  const polarErr = polar - exact;
  const cartErr = cart.sum - exact;
  const presetPolar = PRESETS.find((p) => p.value === src)?.polar;
  const ratio = extremes.minA > 0 ? extremes.maxA / extremes.minA : Infinity;

  return (
    <DemoFrame embedId="polar-integration">
      <div className="grid md:grid-cols-5">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer touch-none md:col-span-3"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The region divided into polar cells coloured by area; cells far from the origin are larger. Click a cell to magnify it."
          onPointerDown={(e) => {
            const view = viewRef.current;
            if (!view) return;
            const [px, py] = pointerPos(e);
            setPick([view.wx(px), view.wy(py)]);
          }}
        />
        <canvas
          ref={insetRef}
          className="block w-full border-t border-white/5 md:col-span-2 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The selected polar cell magnified, with the rectangle of sides r times delta theta and delta r that it nearly is."
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Region"
          value={regionId}
          options={POLAR_REGIONS.map((r) => ({ value: r.id, label: r.label }))}
          onValueChange={(id) => {
            setRegionId(id);
            setPick(null);
          }}
        />
        <FunctionInput label="f(x, y) =" value={src} vars={['x', 'y']} presets={PRESETS} onChange={(s) => setSrc(s)} />
        <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs">
          ∬<sub>R</sub> f dA = ∫∫ f(r cos θ, r sin θ) <span className="text-violet-400">r</span> dr dθ over {region.text}
          <MathText>{presetPolar ? `, where f = ${presetPolar}` : ''}</MathText>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(exact, 5)} label="exact ∬ f dA" tone="cyan" />
          <DemoStat value={fmt(polar, 5)} label={`polar sum, ${cells.length} cells`} tone="purple" />
          <DemoStat value={fmt(cart.sum, 5)} label={`Cartesian sum, ${cart.count} squares`} tone="amber" />
          <DemoStat value={Number.isFinite(ratio) ? `${fmt(ratio, 1)}×` : '∞'} label="largest ÷ smallest cell" tone="emerald" />
        </div>
        <DemoCallout>
          Polar error {polarErr.toPrecision(2).replace('-', '−')}, Cartesian error {cartErr.toPrecision(2).replace('-', '−')}.{' '}
          {region.id === 'disc' || region.id === 'quarter' || region.id === 'annulus'
            ? 'Polar cells fit a round region exactly, while the squares leave a staircase along the curved edge.'
            : 'Polar cells follow the boundary r = r(θ) wedge by wedge, while the squares make a staircase along it.'}{' '}
          Every polar cell has area exactly r̄ Δr Δθ, so cells grow in proportion to their distance from the origin: here
          the largest is {Number.isFinite(ratio) ? `${fmt(ratio, 1)} times` : 'many times'} the smallest. That growing
          factor r is the r in r dr dθ.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label={<MathText>{'Rings n_r'}</MathText>} aria-label="Rings" value={nr} displayValue={nr} min={1} max={30} step={1} onValueChange={(v) => setNr(Math.round(v))} />
          <LabeledSlider label={<MathText>{'Wedges n_θ'}</MathText>} aria-label="Wedges" value={nt} displayValue={nt} min={3} max={120} step={1} onValueChange={(v) => setNt(Math.round(v))} />
          <LabeledSlider
            label="Cartesian grid n × n"
            value={nCart}
            displayValue={nCart}
            min={4}
            max={120}
            step={1}
            onValueChange={(v) => setNCart(Math.round(v))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Colouring"
            value={colouring}
            options={[
              { value: 'area', label: 'Colour by area' },
              { value: 'contribution', label: 'Colour by f · ΔA' },
            ]}
            onValueChange={setColouring}
          />
          <ToggleButton pressed={cartesian} onPressedChange={setCartesian}>
            Show Cartesian squares
          </ToggleButton>
        </div>
        <DemoNote>
          The polar sum evaluates f at the centre (r̄, θ̄) of each cell; wedges of a region with a curved outer edge use
          the radius at the middle angle of the wedge. The Cartesian sum uses the squares of an n × n grid over the
          bounding box whose centres lie inside R. The exact value is nested adaptive quadrature in polar coordinates.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
