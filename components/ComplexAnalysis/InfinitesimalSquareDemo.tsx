'use client';

import React, { useMemo, useRef, useState } from 'react';
import type { Complex } from '@/lib/complex/arithmetic';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/* ------------------------------------------------------------------ */
/* Functions                                                           */
/* ------------------------------------------------------------------ */

type FnId = 'square' | 'exp' | 'sin' | 'inverse' | 'conj' | 'modsq' | 'stretch' | 'mixed';

interface FnDef {
  label: string;
  analytic: boolean;
  f: (z: Complex) => Complex;
}

const FNS: Record<FnId, FnDef> = {
  square: { label: 'z²', analytic: true, f: (z) => ({ re: z.re * z.re - z.im * z.im, im: 2 * z.re * z.im }) },
  exp: { label: 'eᶻ', analytic: true, f: (z) => ({ re: Math.exp(z.re) * Math.cos(z.im), im: Math.exp(z.re) * Math.sin(z.im) }) },
  sin: {
    label: 'sin z',
    analytic: true,
    f: (z) => ({ re: Math.sin(z.re) * Math.cosh(z.im), im: Math.cos(z.re) * Math.sinh(z.im) }),
  },
  inverse: {
    label: '1/z',
    analytic: true,
    f: (z) => {
      const d = z.re * z.re + z.im * z.im;
      return { re: z.re / d, im: -z.im / d };
    },
  },
  conj: { label: 'z̄', analytic: false, f: (z) => ({ re: z.re, im: -z.im }) },
  modsq: { label: '|z|²', analytic: false, f: (z) => ({ re: z.re * z.re + z.im * z.im, im: 0 }) },
  stretch: { label: 'x + 2iy', analytic: false, f: (z) => ({ re: z.re, im: 2 * z.im }) },
  mixed: {
    label: 'z² + ½z̄',
    analytic: false,
    f: (z) => ({ re: z.re * z.re - z.im * z.im + 0.5 * z.re, im: 2 * z.re * z.im - 0.5 * z.im }),
  },
};
const FN_ORDER: FnId[] = ['square', 'exp', 'sin', 'inverse', 'conj', 'modsq', 'stretch', 'mixed'];

/**
 * Jacobian of f at z₀ by central differences, and its split into the parts
 * that act on dz and on its conjugate: df = a·dz + b·dz̄ with
 * a = ∂f/∂z = ½(fₓ − i f_y), b = ∂f/∂z̄ = ½(fₓ + i f_y). The Cauchy–Riemann
 * equations say exactly that b = 0.
 */
function jacobian(f: (z: Complex) => Complex, z: Complex, h = 1e-5) {
  const fxp = f({ re: z.re + h, im: z.im });
  const fxm = f({ re: z.re - h, im: z.im });
  const fyp = f({ re: z.re, im: z.im + h });
  const fym = f({ re: z.re, im: z.im - h });
  const fx = { re: (fxp.re - fxm.re) / (2 * h), im: (fxp.im - fxm.im) / (2 * h) };
  const fy = { re: (fyp.re - fym.re) / (2 * h), im: (fyp.im - fym.im) / (2 * h) };
  return {
    ux: fx.re,
    vx: fx.im,
    uy: fy.re,
    vy: fy.im,
    a: { re: (fx.re + fy.im) / 2, im: (fx.im - fy.re) / 2 },
    b: { re: (fx.re - fy.im) / 2, im: (fx.im + fy.re) / 2 },
  };
}

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */

const BOX = 360;
const VIEW = 2;
const toX = (re: number) => ((re + VIEW) / (2 * VIEW)) * BOX;
const toY = (im: number) => ((VIEW - im) / (2 * VIEW)) * BOX;

const fmt = (x: number, d = 2) => {
  const s = x.toFixed(d);
  return (/^-0\.?0*$/.test(s) ? s.slice(1) : s).replace('-', '−');
};

const EDGE_COLORS = ['#f97316', '#22d3ee', '#a78bfa', '#a3e635'];

/** The four edges of the square [−½, ½]² (in units of its side), counterclockwise from the bottom. */
function squareEdges(n: number): Complex[][] {
  const c: Complex[] = [
    { re: -0.5, im: -0.5 },
    { re: 0.5, im: -0.5 },
    { re: 0.5, im: 0.5 },
    { re: -0.5, im: 0.5 },
  ];
  return c.map((p, k) => {
    const q = c[(k + 1) % 4];
    return Array.from({ length: n + 1 }, (_, i) => ({ re: p.re + ((q.re - p.re) * i) / n, im: p.im + ((q.im - p.im) * i) / n }));
  });
}

export function InfinitesimalSquareDemo() {
  const [fnId, setFnId] = useState<FnId>('square');
  const [z0, setZ0] = useState<Complex>({ re: 0.8, im: 0.5 });
  const [logSize, setLogSize] = useState(-0.5); // side = 10^logSize
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const fn = FNS[fnId];
  // 1/z blows up at 0: keep the square from containing it
  const side = fnId === 'inverse' ? Math.min(10 ** logSize, Math.hypot(z0.re, z0.im)) : 10 ** logSize;
  const J = useMemo(() => jacobian(fn.f, z0), [fn, z0]);
  const absA = Math.hypot(J.a.re, J.a.im);
  const absB = Math.hypot(J.b.re, J.b.im);

  // Exact image of the square, magnified by 1/side about f(z₀)
  const image = useMemo(() => {
    const w0 = fn.f(z0);
    return squareEdges(24).map((edge) =>
      edge.map((p) => {
        const w = fn.f({ re: z0.re + side * p.re, im: z0.im + side * p.im });
        return { re: (w.re - w0.re) / side, im: (w.im - w0.im) / side };
      }),
    );
  }, [fn, z0, side]);
  // The linear approximation: the Jacobian applied to the unit square
  const linear = squareEdges(1).map((edge) =>
    edge.map((p) => ({ re: J.ux * p.re + J.uy * p.im, im: J.vx * p.re + J.vy * p.im })),
  );

  // Image panel scale: fit the linear image with some room
  const extent = Math.max(
    0.4,
    ...image.flat().map((p) => Math.max(Math.abs(p.re), Math.abs(p.im))),
    ...linear.flat().map((p) => Math.max(Math.abs(p.re), Math.abs(p.im))),
  );
  const R = Math.min(extent * 1.25, 50);
  const ix = (re: number) => ((re + R) / (2 * R)) * BOX;
  const iy = (im: number) => ((R - im) / (2 * R)) * BOX;

  // Angle and edge stretches of the image at the marked (bottom-left) corner, from the Jacobian
  const e1 = { re: J.ux, im: J.vx };
  const e2 = { re: J.uy, im: J.vy };
  const s1 = Math.hypot(e1.re, e1.im);
  const s2 = Math.hypot(e2.re, e2.im);
  const angle =
    s1 > 1e-9 && s2 > 1e-9 ? (Math.acos(Math.max(-1, Math.min(1, (e1.re * e2.re + e1.im * e2.im) / (s1 * s2)))) * 180) / Math.PI : NaN;
  const orientation = J.ux * J.vy - J.uy * J.vx;
  const cr1 = J.ux - J.vy;
  const cr2 = J.uy + J.vx;
  const crHolds = Math.abs(cr1) < 1e-4 && Math.abs(cr2) < 1e-4;

  const pathOf = (pts: Complex[], mx: (n: number) => number, my: (n: number) => number) =>
    pts.map((p, i) => `${i ? 'L' : 'M'}${mx(p.re).toFixed(1)},${my(p.im).toFixed(1)}`).join('');

  const toWorld = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const lim = VIEW - 0.05;
    const p = {
      re: Math.max(-lim, Math.min(lim, -VIEW + ((e.clientX - r.left) / r.width) * 2 * VIEW)),
      im: Math.max(-lim, Math.min(lim, VIEW - ((e.clientY - r.top) / r.height) * 2 * VIEW)),
    };
    const m = Math.hypot(p.re, p.im);
    if (fnId === 'inverse' && m < 0.2) return m === 0 ? { re: 0.2, im: 0 } : { re: (0.2 * p.re) / m, im: (0.2 * p.im) / m };
    return p;
  };

  const domainSquare = squareEdges(1).map((edge) => edge.map((p) => ({ re: z0.re + side * p.re, im: z0.im + side * p.im })));
  const pxSide = (side / (2 * VIEW)) * BOX;

  let verdict: string;
  if (crHolds && absA > 1e-6) {
    verdict = `Cauchy–Riemann holds: the square only rotates by ${fmt((Math.atan2(J.a.im, J.a.re) * 180) / Math.PI, 1)}° and scales by ${fmt(absA, 2)}.`;
  } else if (crHolds) {
    verdict = 'Cauchy–Riemann holds, but f′(z₀) = 0: the square is crushed to a point at this scale.';
  } else if (Math.abs(orientation) < 1e-6) {
    verdict = 'Cauchy–Riemann fails: the square is flattened onto a line.';
  } else if (orientation < 0) {
    verdict = 'Cauchy–Riemann fails: the square is flipped over (orientation reversed), so it cannot be a rotation.';
  } else {
    verdict =
      'Cauchy–Riemann fails: the square is stretched more in some directions than others, so small circles become ellipses and most angles change. Zooming in will not fix it.';
  }

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-xs text-muted-foreground">z-plane: drag the square</div>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${BOX} ${BOX}`}
            className="aspect-square w-full touch-none select-none rounded-lg bg-[#0a0a1a] cursor-grab"
            onPointerDown={(e) => {
              dragging.current = true;
              svgRef.current?.setPointerCapture(e.pointerId);
              setZ0(toWorld(e));
            }}
            onPointerMove={(e) => dragging.current && setZ0(toWorld(e))}
            onPointerUp={(e) => {
              dragging.current = false;
              if (svgRef.current?.hasPointerCapture(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId);
            }}
            onPointerCancel={() => (dragging.current = false)}
            role="application"
            aria-label="Domain: drag to move the small square"
          >
            {[-1, 0, 1].map((t) => (
              <g key={t} stroke={t === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.1)'}>
                <line x1={0} y1={toY(t)} x2={BOX} y2={toY(t)} />
                <line x1={toX(t)} y1={0} x2={toX(t)} y2={BOX} />
              </g>
            ))}
            {domainSquare.map((edge, k) => (
              <path key={k} d={pathOf(edge, toX, toY)} stroke={EDGE_COLORS[k]} strokeWidth={3} fill="none" />
            ))}
            <circle cx={toX(z0.re)} cy={toY(z0.im)} r={pxSide < 10 ? 9 : 4} fill="white" stroke="black" strokeWidth={1.5} />
            <circle cx={toX(z0.re - side / 2)} cy={toY(z0.im - side / 2)} r={3.5} fill="white" />
          </svg>
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Its image under <span className="font-mono text-foreground">f(z) = {fn.label}</span>, magnified ×
            {fmt(1 / side, side < 0.1 ? 0 : 1)} about f(z₀)
          </div>
          <svg viewBox={`0 0 ${BOX} ${BOX}`} className="aspect-square w-full rounded-lg bg-[#0a0a1a]" role="img" aria-label="Magnified image of the square">
            <line x1={0} y1={iy(0)} x2={BOX} y2={iy(0)} stroke="rgba(255,255,255,0.12)" />
            <line x1={ix(0)} y1={0} x2={ix(0)} y2={BOX} stroke="rgba(255,255,255,0.12)" />
            {linear.map((edge, k) => (
              <path key={k} d={pathOf(edge, ix, iy)} stroke="white" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="5 4" fill="none" />
            ))}
            {image.map((edge, k) => (
              <path key={k} d={pathOf(edge, ix, iy)} stroke={EDGE_COLORS[k]} strokeWidth={3} fill="none" strokeLinejoin="round" />
            ))}
            <circle cx={ix(image[0][0].re)} cy={iy(image[0][0].im)} r={3.5} fill="white" />
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t px-4 py-3 sm:grid-cols-4">
        <DemoStat
          value={Number.isFinite(angle) ? `${fmt(angle, 1)}°` : '—'}
          label="angle at the white corner"
          tone={Number.isFinite(angle) && Math.abs(angle - 90) < 0.05 && orientation > 0 ? 'emerald' : 'rose'}
        />
        <DemoStat value={`${fmt(s1, 2)} / ${fmt(s2, 2)}`} label="stretch of bottom / left edge" />
        <DemoStat value={`${fmt(cr1, 3)}, ${fmt(cr2, 3)}`} label={<MathText>{'uₓ − v_y,  u_y + vₓ (both 0 ⇔ C–R)'}</MathText>} tone={crHolds ? 'emerald' : 'rose'} />
        <DemoStat value={`${fmt(absA, 2)} / ${fmt(absB, 2)}`} label="|∂f/∂z| / |∂f/∂z̄|" />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">f(z)</span>
          <OptionGroup
            options={FN_ORDER.map((id) => ({ value: id, label: FNS[id].label, tone: FNS[id].analytic ? undefined : 'rose' }))}
            value={fnId}
            onValueChange={(id) => {
              setFnId(id);
              if (id === 'inverse' && Math.hypot(z0.re, z0.im) < 0.2) setZ0({ re: 0.8, im: 0.5 });
            }}
            aria-label="Function"
          />
        </div>
        <LabeledSlider
          label="Square size (zoom in by shrinking it)"
          value={logSize}
          min={-3}
          max={-0.2}
          step={0.05}
          onValueChange={setLogSize}
          displayValue={fmt(side, side < 0.01 ? 4 : 3)}
          className="max-w-md"
        />
        <p className="text-sm text-foreground">{verdict}</p>
        <DemoNote>
          Colored edges: the exact image of the square, magnified so it stays the same size as you shrink it. Dashed: the
          Jacobian&apos;s prediction. As the square shrinks the two agree, so what you see is the derivative itself. Any
          real-linear map can be written dz ↦ a·dz + b·dz̄; it is a rotation and scaling exactly when b = ∂f/∂z̄ = 0, which is
          the Cauchy–Riemann equations in one line. Non-analytic functions are shown in rose.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
