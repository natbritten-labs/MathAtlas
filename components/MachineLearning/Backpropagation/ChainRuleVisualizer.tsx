'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Visualizes a single chain f(g(h(x))) and the chain rule:
 *   df/dx = f&apos;(g(h(x))) * g&apos;(h(x)) * h&apos;(x)
 *
 * Three plots show h(x), g(h(x)), and f(g(h(x))). A draggable x slider moves
 * three balls in lockstep. Below, each derivative factor is computed
 * numerically and color-coded so the student can see the multiplication
 * directly.
 */

const PLOT_W = 200;
const PLOT_H = 140;
const X_MIN = -2.5;
const X_MAX = 2.5;

type FnSpec = {
  key: string;
  label: string;
  /** value of the function */
  f: (x: number) => number;
  /** derivative */
  df: (x: number) => number;
  /** y-range for plotting */
  yRange: [number, number];
};

const H_OPTIONS: FnSpec[] = [
  {
    key: 'square',
    label: 'h(x) = x²',
    f: (x) => x * x,
    df: (x) => 2 * x,
    yRange: [0, 6.25],
  },
  {
    key: 'sin',
    label: 'h(x) = sin(x)',
    f: Math.sin,
    df: Math.cos,
    yRange: [-1.2, 1.2],
  },
  {
    key: 'linear',
    label: 'h(x) = 2x − 1',
    f: (x) => 2 * x - 1,
    df: () => 2,
    yRange: [-6, 4],
  },
];

const G_OPTIONS: FnSpec[] = [
  {
    key: 'sin',
    label: 'g(u) = sin(u)',
    f: Math.sin,
    df: Math.cos,
    yRange: [-1.2, 1.2],
  },
  {
    key: 'tanh',
    label: 'g(u) = tanh(u)',
    f: Math.tanh,
    df: (u) => 1 - Math.tanh(u) ** 2,
    yRange: [-1.2, 1.2],
  },
  {
    key: 'exp',
    label: 'g(u) = exp(u)',
    f: Math.exp,
    df: Math.exp,
    yRange: [0, 8],
  },
];

const F_OPTIONS: FnSpec[] = [
  {
    key: 'square',
    label: 'f(v) = v²',
    f: (v) => v * v,
    df: (v) => 2 * v,
    yRange: [0, 1.5],
  },
  {
    key: 'sigmoid',
    label: 'f(v) = sigmoid(v)',
    f: (v) => 1 / (1 + Math.exp(-v)),
    df: (v) => {
      const s = 1 / (1 + Math.exp(-v));
      return s * (1 - s);
    },
    yRange: [0, 1.05],
  },
];

const COLORS = {
  h: '#34d399', // emerald
  g: '#22d3ee', // cyan
  f: '#a78bfa', // violet
  marker: '#fbbf24', // amber
} as const;

function plotXY(
  ctx: CanvasRenderingContext2D,
  fn: (x: number) => number,
  xRange: [number, number],
  yRange: [number, number],
  color: string,
) {
  const [xMin, xMax] = xRange;
  const [yMin, yMax] = yRange;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  let started = false;
  for (let px = 0; px <= PLOT_W; px++) {
    const x = xMin + (px / PLOT_W) * (xMax - xMin);
    const y = fn(x);
    if (!Number.isFinite(y)) continue;
    const py = PLOT_H - ((y - yMin) / (yMax - yMin)) * PLOT_H;
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
}

function drawAxes(ctx: CanvasRenderingContext2D, yRange: [number, number]) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, PLOT_W, PLOT_H);

  ctx.strokeStyle = 'rgba(148,163,184,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  // x-axis if 0 in range
  const [yMin, yMax] = yRange;
  if (yMin <= 0 && yMax >= 0) {
    const py = PLOT_H - ((0 - yMin) / (yMax - yMin)) * PLOT_H;
    ctx.moveTo(0, py);
    ctx.lineTo(PLOT_W, py);
  }
  // y-axis at x=0
  const px = ((0 - X_MIN) / (X_MAX - X_MIN)) * PLOT_W;
  ctx.moveTo(px, 0);
  ctx.lineTo(px, PLOT_H);
  ctx.stroke();
}

function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  xRange: [number, number],
  yRange: [number, number],
  color: string,
) {
  const [xMin, xMax] = xRange;
  const [yMin, yMax] = yRange;
  const px = ((x - xMin) / (xMax - xMin)) * PLOT_W;
  const py = PLOT_H - ((y - yMin) / (yMax - yMin)) * PLOT_H;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function ChainRuleVisualizer({ className = '' }: { className?: string }) {
  const hRef = useRef<HTMLCanvasElement>(null);
  const gRef = useRef<HTMLCanvasElement>(null);
  const fRef = useRef<HTMLCanvasElement>(null);

  const [hKey, setHKey] = useState<string>('square');
  const [gKey, setGKey] = useState<string>('tanh');
  const [fKey, setFKey] = useState<string>('square');
  const [x, setX] = useState(0.7);

  const h = useMemo(() => H_OPTIONS.find((o) => o.key === hKey)!, [hKey]);
  const g = useMemo(() => G_OPTIONS.find((o) => o.key === gKey)!, [gKey]);
  const f = useMemo(() => F_OPTIONS.find((o) => o.key === fKey)!, [fKey]);

  const hVal = h.f(x);
  const gVal = g.f(hVal);
  const fVal = f.f(gVal);

  // Each factor of the chain rule
  const hPrime = h.df(x);
  const gPrime = g.df(hVal);
  const fPrime = f.df(gVal);
  const total = fPrime * gPrime * hPrime;

  // Output range for f depends on g's range, but use f.yRange as the y-axis
  // and use g's output as the input domain: we plot f(v) for v in g.yRange.
  useEffect(() => {
    // Plot h(x) over [X_MIN, X_MAX]
    const ch = hRef.current;
    if (ch) {
      const ctx = ch.getContext('2d');
      if (ctx) {
        drawAxes(ctx, h.yRange);
        plotXY(ctx, h.f, [X_MIN, X_MAX], h.yRange, COLORS.h);
        drawDot(ctx, x, hVal, [X_MIN, X_MAX], h.yRange, COLORS.marker);
      }
    }
    // Plot g(u) over h's output range
    const cg = gRef.current;
    if (cg) {
      const ctx = cg.getContext('2d');
      if (ctx) {
        drawAxes(ctx, g.yRange);
        plotXY(ctx, g.f, h.yRange, g.yRange, COLORS.g);
        drawDot(ctx, hVal, gVal, h.yRange, g.yRange, COLORS.marker);
      }
    }
    // Plot f(v) over g's output range
    const cf = fRef.current;
    if (cf) {
      const ctx = cf.getContext('2d');
      if (ctx) {
        drawAxes(ctx, f.yRange);
        plotXY(ctx, f.f, g.yRange, f.yRange, COLORS.f);
        drawDot(ctx, gVal, fVal, g.yRange, f.yRange, COLORS.marker);
      }
    }
  }, [x, h, g, f, hVal, gVal, fVal]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      {/* Function selectors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <FnPicker label="inner h(x)" options={H_OPTIONS} value={hKey} onChange={setHKey} accent={COLORS.h} />
        <FnPicker label="middle g(u)" options={G_OPTIONS} value={gKey} onChange={setGKey} accent={COLORS.g} />
        <FnPicker label="outer f(v)" options={F_OPTIONS} value={fKey} onChange={setFKey} accent={COLORS.f} />
      </div>

      {/* Plots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <PlotCard
          title={`h(x) = ${h.label.split('= ')[1]}`}
          subtitle={`x → h(x)`}
          accent={COLORS.h}
          canvasRef={hRef}
          readout={`h(${x.toFixed(2)}) = ${hVal.toFixed(3)}`}
        />
        <PlotCard
          title={`g(u) = ${g.label.split('= ')[1]}`}
          subtitle={`u = h(x) → g(u)`}
          accent={COLORS.g}
          canvasRef={gRef}
          readout={`g(${hVal.toFixed(2)}) = ${gVal.toFixed(3)}`}
        />
        <PlotCard
          title={`f(v) = ${f.label.split('= ')[1]}`}
          subtitle={`v = g(h(x)) → f(v)`}
          accent={COLORS.f}
          canvasRef={fRef}
          readout={`f(${gVal.toFixed(2)}) = ${fVal.toFixed(3)}`}
        />
      </div>

      {/* x slider */}
      <div className="mt-4 flex items-center gap-3">
        <label className="text-xs font-mono text-gray-400">x</label>
        <RangeInput
          min={X_MIN}
          max={X_MAX}
          step={0.01}
          value={x}
          onChange={(e) => setX(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono text-sm text-amber-400 w-16 text-right">{x.toFixed(2)}</span>
      </div>

      {/* Chain rule readout */}
      <div className="mt-4 bg-gray-800 rounded-md p-4 text-xs">
        <div className="text-gray-400 mb-2 font-mono">
          chain rule: df/dx = f&apos;(g(h(x))) &middot; g&apos;(h(x)) &middot; h&apos;(x)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center font-mono">
          <Factor label="f&apos;(v)" value={fPrime} color={COLORS.f} />
          <Factor label="g&apos;(u)" value={gPrime} color={COLORS.g} />
          <Factor label="h&apos;(x)" value={hPrime} color={COLORS.h} />
          <div className="bg-gray-900 rounded-md px-3 py-2 border border-amber-700/50">
            <div className="text-[10px] text-amber-400/70 uppercase tracking-wide">df/dx</div>
            <div className="text-amber-300 text-base">{total.toFixed(4)}</div>
          </div>
        </div>
        <div className="mt-3 text-gray-500 leading-relaxed">
          Slide x. The amber dot moves through every plot. Each factor above is the
          local derivative at that plot&apos;s marked point — multiply them to get
          the gradient that backpropagation would compute for x.
        </div>
      </div>
    </div>
  );
}

function FnPicker({
  label,
  options,
  value,
  onChange,
  accent,
}: {
  label: string;
  options: FnSpec[];
  value: string;
  onChange: (v: string) => void;
  accent: string;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide mb-1" style={{ color: accent }}>
        {label}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-gray-800 border border-gray-700 rounded-md text-xs px-2 py-1.5 text-gray-200"
      >
        {options.map((o) => (
          <option key={o.key} value={o.key}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

function PlotCard({
  title,
  subtitle,
  accent,
  canvasRef,
  readout,
}: {
  title: string;
  subtitle: string;
  accent: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  readout: string;
}) {
  return (
    <div className="bg-gray-950 rounded-md p-2 border border-gray-800">
      <div className="text-xs font-mono mb-1" style={{ color: accent }}>{title}</div>
      <div className="text-[10px] text-gray-500 mb-2">{subtitle}</div>
      <canvas ref={canvasRef} width={PLOT_W} height={PLOT_H} className="w-full rounded" />
      <div className="text-[11px] font-mono text-gray-300 mt-1">{readout}</div>
    </div>
  );
}

function Factor({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-gray-900 rounded-md px-3 py-2 border border-gray-700">
      <div className="text-[10px] uppercase tracking-wide" style={{ color }}>{label}</div>
      <div className="text-gray-200 text-base">{value.toFixed(4)}</div>
    </div>
  );
}
