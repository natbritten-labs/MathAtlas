'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  loopHolonomyOnSphere,
  rotationAngle,
  sphericalPolygonArea,
  su2FromAxisAngle,
} from '@/lib/loop-quantum-gravity/holonomy';
import { Vec3, vec } from '@/lib/loop-quantum-gravity/geometry';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const CANVAS_W = 640;
const CANVAS_H = 250;
const PAD_L = 52;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 30;

/** Loop radii sampled for the plot, in radians on the unit sphere. */
const RHO_MIN = 0.01;
const RHO_MAX = 1.4;
const SAMPLES = 220;

type PlotMode = 'angle' | 'residual';

/** A regular spherical polygon of `n` corners at angular radius `rho` about the north pole. */
function ring(rho: number, n: number): Vec3[] {
  const out: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const theta = (2 * Math.PI * k) / n;
    out.push(vec(Math.sin(rho) * Math.cos(theta), Math.sin(rho) * Math.sin(theta), Math.cos(rho)));
  }
  return out;
}

interface LoopPoint {
  rho: number;
  /** The holonomy angle actually accumulated round the loop. */
  measured: number;
  /** The linear prediction: the flat area of the same corner layout, times the curvature. */
  linear: number;
  residual: number;
}

/**
 * The flat polygon with the same corner layout: `n` corners on a circle of
 * radius `rho`, area (n/2) rho^2 sin(2 pi / n). This is what "area times F"
 * means before anyone worries about the curvature of the region itself.
 */
function flatArea(rho: number, n: number): number {
  return (n / 2) * rho * rho * Math.sin((2 * Math.PI) / n);
}

function loopPoint(rho: number, n: number): LoopPoint {
  const vertices = ring(rho, n);
  // On the unit sphere the Gaussian curvature is 1, so the linear prediction
  // h = 1 + (area) F carries a rotation angle equal to the area.
  const measured = rotationAngle(loopHolonomyOnSphere(vertices));
  const linear = flatArea(rho, n);
  return { rho, measured, linear, residual: measured - linear };
}

function fmt(x: number): string {
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e5) return x.toPrecision(5);
  return x.toExponential(3);
}

interface Column {
  id: 'scalar' | 'point' | 'holonomy';
  title: string;
  smearing: string;
  /** Label for the number in the bar, and the number itself given the region size. */
  measure: string;
  verdict: string;
  metric: string;
}

/**
 * Why the theory smears along a curve instead of over a ball.
 *
 * A quantum field is a distribution, not a function: phi(x) at a sharp point is
 * not an operator, and only the smeared object phi(f) = integral of f phi is. In
 * ordinary field theory that smearing is done over a three-dimensional region,
 * which needs a volume element, which needs a metric. In a background-independent
 * theory the metric is the unknown, so that route is closed.
 *
 * The way out is dimensional. The Ashtekar connection A is a one-form, so it
 * integrates along a curve with no metric at all, giving the holonomy
 * h_e = P exp(integral of A along e). Its partner, the densitised triad E, is a
 * vector density, so it integrates over a surface with no metric either, giving
 * the flux. One dimension plus two dimensions is three, so between them the pair
 * covers a spatial slice without ever using a background. And unlike a field
 * value, a holonomy lives in the compact group SU(2), so it cannot blow up: its
 * matrix elements are bounded by one no matter how wild A is.
 *
 * The second half of this demo checks that nothing was lost. For a small loop
 * h = 1 + (area) F + O(area^2), so the leading behaviour of the holonomy is the
 * curvature. The residual plotted here falls off as the square of the area, which
 * is what that expansion asserts.
 */
export function SmearingTheConnection({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logEpsilon, setLogEpsilon] = useState(2);
  const [rho, setRho] = useState(0.45);
  const [corners, setCorners] = useState(4);
  const [mode, setMode] = useState<PlotMode>('angle');

  /** Region size in Planck lengths. */
  const epsilon = 10 ** logEpsilon;

  /**
   * The equal-time two-point function of a free massless scalar goes as
   * 1/|x-y|^2, so smearing it over a ball of radius epsilon gives a variance
   * that scales as epsilon^-2. Quoted as a ratio to the value at one Planck
   * length, so no coefficient has to be invented.
   */
  const scalarVariance = 1 / (epsilon * epsilon);

  /** A curve of length epsilon in a connection of unit strength per Planck length. */
  const edgeHolonomy = useMemo(
    () => su2FromAxisAngle(vec(0, 0, 1), Math.min(epsilon, 1e6)),
    [epsilon]
  );
  const edgeAngle = rotationAngle(edgeHolonomy);

  const samples = useMemo<LoopPoint[]>(() => {
    const out: LoopPoint[] = [];
    for (let k = 0; k <= SAMPLES; k++) {
      const t = k / SAMPLES;
      const r =
        mode === 'residual'
          ? RHO_MIN * (RHO_MAX / RHO_MIN) ** t
          : RHO_MIN + (RHO_MAX - RHO_MIN) * t;
      out.push(loopPoint(r, corners));
    }
    return out;
  }, [corners, mode]);

  const here = useMemo(() => loopPoint(rho, corners), [rho, corners]);
  const trueArea = useMemo(() => sphericalPolygonArea(ring(rho, corners)), [rho, corners]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;

    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.lineWidth = 1;
    ctx.strokeRect(PAD_L, PAD_T, plotW, plotH);
    ctx.font = '10px ui-monospace, monospace';

    if (mode === 'angle') {
      const maxY = Math.max(...samples.map((s) => Math.max(s.measured, s.linear))) * 1.05;
      const x = (r: number) => PAD_L + ((r - RHO_MIN) / (RHO_MAX - RHO_MIN)) * plotW;
      const y = (v: number) => PAD_T + plotH - (v / maxY) * plotH;

      for (let g = 0; g <= 4; g++) {
        const v = (maxY * g) / 4;
        ctx.strokeStyle = 'rgba(148,163,184,0.09)';
        ctx.beginPath();
        ctx.moveTo(PAD_L, y(v));
        ctx.lineTo(PAD_L + plotW, y(v));
        ctx.stroke();
        ctx.fillStyle = 'rgba(148,163,184,0.6)';
        ctx.fillText(v.toFixed(1), 12, y(v) + 3);
      }

      const trace = (pick: (s: LoopPoint) => number, colour: string, dashed: boolean) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.setLineDash(dashed ? [5, 4] : []);
        ctx.beginPath();
        samples.forEach((s, k) => {
          const px = x(s.rho);
          const py = y(pick(s));
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      };

      trace((s) => s.linear, '#fbbf24', true);
      trace((s) => s.measured, '#34d399', false);

      ctx.strokeStyle = 'rgba(244,114,182,0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x(rho), y(here.linear));
      ctx.lineTo(x(rho), y(here.measured));
      ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(x(rho), y(here.measured), 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.fillText('loop radius ρ (radians)', PAD_L + plotW / 2 - 56, CANVAS_H - 10);
      ctx.fillStyle = '#34d399';
      ctx.fillText('measured holonomy angle', PAD_L + 10, PAD_T + 16);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('linear prediction, (area) × F', PAD_L + 10, PAD_T + 30);
    } else {
      const logs = samples.map((s) => Math.log10(Math.max(1e-14, Math.abs(s.residual))));
      const minY = Math.min(...logs);
      const maxY = Math.max(...logs);
      const lx0 = Math.log10(RHO_MIN);
      const lx1 = Math.log10(RHO_MAX);
      const x = (r: number) => PAD_L + ((Math.log10(r) - lx0) / (lx1 - lx0)) * plotW;
      const y = (v: number) => PAD_T + plotH - ((v - minY) / (maxY - minY)) * plotH;

      for (let g = Math.ceil(minY); g <= Math.floor(maxY); g++) {
        ctx.strokeStyle = 'rgba(148,163,184,0.09)';
        ctx.beginPath();
        ctx.moveTo(PAD_L, y(g));
        ctx.lineTo(PAD_L + plotW, y(g));
        ctx.stroke();
        ctx.fillStyle = 'rgba(148,163,184,0.6)';
        ctx.fillText(`1e${g}`, 12, y(g) + 3);
      }

      // Reference slope 4 in rho, anchored at the smallest loop, where the
      // expansion is supposed to hold: this is what "the residual is
      // O(area^2)" looks like on log-log paper.
      const anchorLog = logs[0];
      ctx.strokeStyle = 'rgba(148,163,184,0.5)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x(RHO_MIN), y(anchorLog));
      ctx.lineTo(x(RHO_MAX), y(anchorLog + 4 * (lx1 - lx0)));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      samples.forEach((s, k) => {
        const px = x(s.rho);
        const py = y(logs[k]);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      const hereLog = Math.log10(Math.max(1e-14, Math.abs(here.residual)));
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x(Math.min(RHO_MAX, Math.max(RHO_MIN, rho))), y(hereLog), 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.fillText('loop radius ρ, log scale', PAD_L + plotW / 2 - 54, CANVAS_H - 10);
      ctx.fillStyle = '#f472b6';
      ctx.fillText('|measured − linear|', PAD_L + 10, PAD_T + 16);
      ctx.fillStyle = 'rgba(148,163,184,0.7)';
      ctx.fillText('dashed: slope 4 in ρ, i.e. O(area²)', PAD_L + 10, PAD_T + 30);
    }
  }, [samples, mode, rho, here]);

  useEffect(() => {
    draw();
  }, [draw]);

  const columns: Column[] = [
    {
      id: 'scalar',
      title: 'scalar field, smeared over a ball',
      smearing: '3-dimensional',
      measure: 'variance ⟨φ_ε²⟩, relative to ε = ℓ_P',
      verdict:
        'A perfectly good operator for every ε > 0, and it diverges as ε → 0. The point limit does not exist.',
      metric: 'needs √g d³x, so it needs a metric',
    },
    {
      id: 'point',
      title: 'connection at a point, A(x)',
      smearing: 'none',
      measure: 'not defined',
      verdict:
        'A distribution, not an operator. Products of distributions at coincident points are where the infinities of the naive quantisation come from.',
      metric: 'no smearing at all, so nothing tames it',
    },
    {
      id: 'holonomy',
      title: 'holonomy along a curve of length ε',
      smearing: '1-dimensional',
      measure: 'operator norm of h, exactly',
      verdict:
        'Bounded for every ε, because SU(2) is compact. The ε → 0 limit exists and is the identity; the loop shrinks to nothing but its ratio to the area does not.',
      metric: 'A is a 1-form: it integrates along a curve with no metric',
    },
  ];

  const barFraction = (value: number) => {
    const decades = Math.log10(Math.max(1e-12, value));
    return Math.max(0.02, Math.min(1, (decades + 6) / 12));
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <label className="flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-28">region size ε</span>
        <RangeInput
          min={-3}
          max={6}
          step={0.05}
          value={logEpsilon}
          onChange={(e) => setLogEpsilon(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-28 text-right">
          <MathText>{epsilon < 1e-2 || epsilon >= 1e4 ? epsilon.toExponential(2) : epsilon.toPrecision(3)}</MathText>{' '}
          ℓ<sub>P</sub>
        </span>
      </label>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        {columns.map((column) => {
          const value =
            column.id === 'scalar'
              ? scalarVariance
              : column.id === 'holonomy'
                ? 1
                : Number.POSITIVE_INFINITY;
          const diverging = column.id === 'point' || (column.id === 'scalar' && value > 1e3);
          return (
            <div
              key={column.id}
              className="rounded-lg border border-gray-800 bg-gray-950/60 p-3 flex flex-col"
            >
              <div className="text-xs text-gray-200 font-medium"><MathText>{column.title}</MathText></div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-emerald-400">
                <MathText>{column.smearing}</MathText> smearing
              </div>
              <div className="mt-3 text-[10px] text-gray-500"><MathText>{column.measure}</MathText></div>
              <div
                className={`font-mono text-sm mt-0.5 ${
                  column.id === 'point'
                    ? 'text-red-400'
                    : diverging
                      ? 'text-orange-300'
                      : 'text-emerald-300'
                }`}
              >
                <MathText>{column.id === 'point'
                  ? '∞'
                  : column.id === 'holonomy'
                    ? '1.000000'
                    : fmt(scalarVariance)}</MathText>
              </div>
              <div className="mt-2 h-2.5 bg-gray-800 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    column.id === 'point'
                      ? 'bg-red-500'
                      : diverging
                        ? 'bg-orange-400'
                        : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${
                      (column.id === 'point'
                        ? 1
                        : column.id === 'holonomy'
                          ? barFraction(1)
                          : barFraction(scalarVariance)) * 100
                    }%`,
                  }}
                />
              </div>
              <div className="mt-2 text-[11px] text-gray-500 leading-relaxed">
                <MathText>{column.verdict}</MathText>
              </div>
              <div className="mt-auto pt-2 text-[10px] text-gray-600 font-mono">
                <MathText>{column.metric}</MathText>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 rounded-lg border border-emerald-900/60 bg-emerald-950/20 px-3 py-2 text-[11px] text-gray-400 font-mono">
        holonomy: 1 dimension along a curve &nbsp;+&nbsp; flux: 2 dimensions across a surface
        &nbsp;=&nbsp; 3 dimensions of a spatial slice, with no background metric used anywhere.
        <span className="text-emerald-300"> rotation angle of h on this curve: </span>
        <MathText>{edgeAngle.toFixed(4)}</MathText> rad, and ‖h‖ = 1 whatever ε does.
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-[10px] uppercase tracking-wide text-gray-500">shrink the loop</span>
        {(['angle', 'residual'] as PlotMode[]).map((m) => (
          <ToggleButton pressed={mode === m} onPressedChange={() => setMode(m)} key={m}>
            {m === 'angle' ? 'angle vs radius' : 'residual, log-log'}
          </ToggleButton>
        ))}
        <span className="text-[10px] uppercase tracking-wide text-gray-500 ml-2">corners</span>
        {[3, 4, 6, 24].map((n) => (
          <ToggleButton pressed={corners === n} onPressedChange={() => setCorners(n)} key={n}>
            {n}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full mt-2 rounded-md select-none"
      />

      <label className="flex items-center gap-3 text-xs text-gray-300 mt-2">
        <span className="font-mono whitespace-nowrap w-28">loop radius ρ</span>
        <RangeInput
          min={RHO_MIN}
          max={RHO_MAX}
          step={0.005}
          value={rho}
          onChange={(e) => setRho(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-28 text-right"><MathText>{rho.toFixed(3)}</MathText> rad</span>
      </label>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            flat area × F
          </div>
          <div className="font-mono text-amber-300"><MathText>{fmt(here.linear)}</MathText></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            holonomy angle
          </div>
          <div className="font-mono text-emerald-300"><MathText>{fmt(here.measured)}</MathText></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">residual</div>
          <div className="font-mono text-rose-300"><MathText>{fmt(here.residual)}</MathText></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            residual / area²
          </div>
          <div className="font-mono text-gray-200">
            <MathText>{fmt(here.residual / Math.max(1e-12, trueArea * trueArea))}</MathText>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The three columns are one argument. A field at a sharp point is not an operator; smearing
        it over a ball repairs that but needs a volume element, and in a theory whose unknown is
        the metric there is no volume element to use. A one-form does not care: it integrates
        along a curve using nothing but the curve. That is the whole reason the variables of this
        theory are holonomies and fluxes rather than A and E themselves. In the plot, the
        residual between the measured holonomy angle and the linear prediction tracks the
        dashed reference over the small-loop end of the range: slope 4 in the loop radius,
        which is slope 2 in the area, exactly what h = 1 + (area)F + O(area²) claims. The
        last box holds that ratio steady as you shrink the loop. Shrinking loops do not lose
        the curvature; they are how you recover it.
      </p>
    </div>
  );
}
