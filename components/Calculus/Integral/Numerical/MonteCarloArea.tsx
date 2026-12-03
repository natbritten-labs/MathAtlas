'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { INK, clear, drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { seededRandom, type Fn1 } from '@/lib/calculus/numeric';
import { dartsToReach, monteCarloStandardError, quadrature } from '@/lib/calculus/quadrature';
import { MathText } from '@/components/shared/MathText';

/**
 * Hit-or-miss Monte Carlo. Darts land uniformly in a box; the fraction that
 * fall under the curve, times the box’s area, estimates the area. On the
 * right the running estimate wanders inside a funnel of ±1 and ±2 standard
 * errors that narrows only like 1/√N, which is why a hundred times more
 * darts buys just one more correct digit.
 */

const CAP = 200_000;

interface Region {
  id: string;
  label: string;
  f: Fn1;
  a: number;
  b: number;
  top: number;
  /** the estimate is scale × (hit fraction) */
  scale: number;
  truth: number;
  quantity: string;
}

const REGIONS: Region[] = [
  {
    id: 'pi', label: 'Quarter circle → π', f: (x) => Math.sqrt(Math.max(0, 1 - x * x)), a: 0, b: 1, top: 1,
    scale: 4, truth: Math.PI, quantity: 'π',
  },
  {
    id: 'gauss', label: 'Under e^(−x²) on [0, 2]', f: (x) => Math.exp(-x * x), a: 0, b: 2, top: 1,
    scale: 2, truth: 0.882081390762422, quantity: 'area',
  },
  {
    id: 'sine', label: 'Under sin x on [0, π]', f: Math.sin, a: 0, b: Math.PI, top: 1,
    scale: Math.PI, truth: 2, quantity: 'area',
  },
];

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function sci(v: number, d = 1): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  let e = Math.floor(Math.log10(Math.abs(v)));
  let m = v / 10 ** e;
  if (Math.abs(m) >= 10 - 0.5 * 10 ** -d) {
    m /= 10;
    e += 1;
  }
  return `${m.toFixed(d)}×10${(e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map((c) => SUP[+c]).join('')}`;
}

interface Darts {
  xs: Float32Array;
  ys: Float32Array;
  hit: Uint8Array;
  n: number;
  hits: number;
  rng: () => number;
  /** (N, estimate) checkpoints, log-spaced */
  history: [number, number][];
  nextCheckpoint: number;
  carry: number;
}

function freshDarts(seed: number): Darts {
  return {
    xs: new Float32Array(CAP),
    ys: new Float32Array(CAP),
    hit: new Uint8Array(CAP),
    n: 0,
    hits: 0,
    rng: seededRandom(seed),
    history: [],
    nextCheckpoint: 1,
    carry: 0,
  };
}

export function MonteCarloArea() {
  const [regionId, setRegionId] = useState('pi');
  const [rate, setRate] = useState(2.5); // log₁₀ darts per second
  const [running, setRunning] = useState(true);
  const [seed, setSeed] = useState(1);
  const [, setFrame] = useState(0);
  const [version, setVersion] = useState(0);
  const region = REGIONS.find((r) => r.id === regionId)!;
  const dartsRef = useRef<Darts>(freshDarts(1));
  const layerRef = useRef<{ canvas: HTMLCanvasElement; key: string; drawn: number } | null>(null);

  const p = region.truth / region.scale;
  const sigma1 = region.scale * Math.sqrt(p * (1 - p));
  const simpson = useMemo(() => {
    const est = (quadrature(region.f, region.a, region.b, 10, 'simpson') * region.scale) / ((region.b - region.a) * region.top);
    const err = Math.abs(est - region.truth);
    return { err, darts: dartsToReach(region.scale, p, err) };
  }, [region, p]);

  const reset = useCallback((s: number) => {
    dartsRef.current = freshDarts(s);
    if (layerRef.current) layerRef.current.drawn = -1;
    setVersion((k) => k + 1);
  }, []);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const D = dartsRef.current;
      clear(ctx, { width, height });
      const pad = 14;
      // side by side on wide screens, board above chart on narrow ones
      const stacked = width < 560;
      const boardSize = stacked
        ? Math.min(width - 2 * pad, height * 0.5 - 2 * pad)
        : Math.min(height - 2 * pad, (width - 3 * pad) * 0.48);
      const bw = boardSize;
      const bh = boardSize * Math.min(1, (region.top / (region.b - region.a)) * 1.6);
      const bx = stacked ? (width - bw) / 2 : pad;
      const by = stacked ? pad : (height - bh) / 2;
      const board = makeView({ xMin: region.a, xMax: region.b, yMin: 0, yMax: region.top }, bw, bh);

      // dart layer, drawn incrementally with additive glow
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const key = `${Math.round(bw)}x${Math.round(bh)}x${dpr}x${region.id}`;
      if (!layerRef.current || layerRef.current.key !== key) {
        const c = layerRef.current?.canvas ?? document.createElement('canvas');
        c.width = Math.round(bw * dpr);
        c.height = Math.round(bh * dpr);
        layerRef.current = { canvas: c, key, drawn: -1 };
      }
      const layer = layerRef.current;
      const lctx = layer.canvas.getContext('2d')!;
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (layer.drawn < 0) {
        lctx.clearRect(0, 0, bw, bh);
        layer.drawn = 0;
      }
      lctx.globalCompositeOperation = 'lighter';
      const dot = D.n > 20000 ? 1.1 : 1.6;
      for (const wantHit of [1, 0]) {
        lctx.fillStyle = wantHit ? 'rgba(52, 211, 153, 0.55)' : 'rgba(244, 63, 94, 0.45)';
        for (let i = layer.drawn; i < D.n; i++) {
          if (D.hit[i] !== wantHit) continue;
          lctx.fillRect(board.sx(D.xs[i]) - dot / 2, board.sy(D.ys[i]) - dot / 2, dot, dot);
        }
      }
      layer.drawn = D.n;

      ctx.fillStyle = INK.panel;
      ctx.fillRect(bx, by, bw, bh);
      ctx.drawImage(layer.canvas, bx, by, bw, bh);
      ctx.strokeStyle = INK.gridStrong;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const x = region.a + ((region.b - region.a) * i) / 200;
        const px = bx + board.sx(x);
        const py = by + board.sy(region.f(x));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();

      // the convergence chart
      const cx = stacked ? pad + 26 : bx + bw + 2 * pad + 26;
      const cw = width - cx - pad;
      const cy = stacked ? by + bh + 2 * pad : pad;
      const ch = height - cy - pad - 20;
      const half = (2.2 * sigma1) / Math.sqrt(10);
      const chart = makeView({ xMin: 0, xMax: Math.log10(CAP), yMin: region.truth - half, yMax: region.truth + half }, cw, ch);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      ctx.clip();
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, cw, ch);
      // ±1σ band and ±2σ lines
      for (const [k, style] of [[1, 'rgba(129, 140, 248, 0.22)'], [2, 'rgba(129, 140, 248, 0.10)']] as const) {
        ctx.fillStyle = style;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const lx = (Math.log10(CAP) * i) / 120;
          const s = (k * sigma1) / Math.sqrt(10 ** lx);
          const px = chart.sx(lx);
          const py = chart.sy(region.truth + s);
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        for (let i = 120; i >= 0; i--) {
          const lx = (Math.log10(CAP) * i) / 120;
          const s = (k * sigma1) / Math.sqrt(10 ** lx);
          ctx.lineTo(chart.sx(lx), chart.sy(region.truth - s));
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(0, chart.sy(region.truth));
      ctx.lineTo(cw, chart.sy(region.truth));
      ctx.stroke();
      ctx.setLineDash([]);
      // the estimate so far
      const pts = D.n ? [...D.history, [D.n, (region.scale * D.hits) / D.n] as [number, number]] : D.history;
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      pts.forEach(([n, est], i) => {
        const px = chart.sx(Math.log10(n));
        const py = Math.max(-10, Math.min(ch + 10, chart.sy(est)));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      // chart axes and labels
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let k = 0; k <= 5; k++) ctx.fillText(k === 0 ? '1' : `10${SUP[k]}`, cx + chart.sx(k), cy + ch + 4);
      drawScreenText(ctx, 'darts N', cx + cw, cy + ch + 4, { color: INK.muted, align: 'right', font: '10px ui-sans-serif, system-ui, sans-serif' });
      ctx.save();
      ctx.translate(cx - 8, cy + ch / 2);
      ctx.rotate(-Math.PI / 2);
      drawScreenText(ctx, `estimate of ${region.quantity}`, 0, 0, { color: INK.muted, align: 'center', baseline: 'bottom', font: '10px ui-sans-serif, system-ui, sans-serif' });
      ctx.restore();
      drawScreenText(ctx, `true ${region.quantity} = ${region.truth.toFixed(4)}`, cx + 6, cy + chart.sy(region.truth) - 16, { color: INK.text, font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'band: ±1 and ±2 standard errors ∝ 1/√N', cx + 6, cy + 4, { color: INK.areaStrong, font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [region, sigma1, version]
  );

  useAnimationFrame((dt) => {
    const D = dartsRef.current;
    if (D.n >= CAP) {
      setRunning(false);
      return;
    }
    D.carry += dt * 10 ** rate;
    const add = Math.min(CAP - D.n, Math.floor(D.carry));
    D.carry -= add;
    const w = region.b - region.a;
    for (let k = 0; k < add; k++) {
      const x = region.a + w * D.rng();
      const y = region.top * D.rng();
      const h = y <= region.f(x) ? 1 : 0;
      D.xs[D.n] = x;
      D.ys[D.n] = y;
      D.hit[D.n] = h;
      D.hits += h;
      D.n += 1;
      if (D.n >= D.nextCheckpoint) {
        D.history.push([D.n, (region.scale * D.hits) / D.n]);
        D.nextCheckpoint = Math.max(D.n + 1, Math.ceil(D.n * 1.03));
      }
    }
    redraw();
    setFrame((k) => k + 1);
  }, running);

  const D = dartsRef.current;
  const estimate = D.n ? (region.scale * D.hits) / D.n : NaN;
  const se = monteCarloStandardError(region.scale, p, D.n);
  const z = D.n ? (estimate - region.truth) / se : 0;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Random darts in a box around ${region.label}, with the running estimate plotted against the number of darts`}
        className="block h-[640px] w-full sm:h-[420px]"
      />
      <DemoControls>
        <OptionGroup
          aria-label="Region"
          value={regionId}
          onValueChange={(id) => {
            setRegionId(id);
            reset(seed);
            setRunning(true);
          }}
          options={REGIONS.map((r) => ({ value: r.id, label: <MathText>{r.label}</MathText> }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={D.n.toLocaleString('en-US')} label="darts thrown" />
          <DemoStat value={Number.isFinite(estimate) ? estimate.toFixed(4) : '—'} label={`estimate of ${region.quantity}`} />
          <DemoStat value={Number.isFinite(estimate) ? Math.abs(estimate - region.truth).toFixed(4) : '—'} label="actual error" />
          <DemoStat value={D.n ? se.toFixed(4) : '—'} label="standard error, ∝ 1/√N" />
        </div>
        <DemoCallout>
          {D.n > 0 && (
            <>
              The estimate is {Math.abs(z).toFixed(1)} standard errors from the truth{Math.abs(z) < 2 ? ', well inside the funnel' : ''}.{' '}
            </>
          )}
          Simpson’s rule with n = 10, just 11 function values, is off by {sci(simpson.err)}. To expect that accuracy
          from darts you would need about {sci(simpson.darts)} of them.
          {region.id === 'pi' && ' (The quarter circle has a vertical tangent at x = 1, which slows Simpson down; for a smooth integrand the gap is far wider.)'}
        </DemoCallout>
        <LabeledSlider
          label="Darts per second"
          value={rate}
          min={1}
          max={5}
          step={0.1}
          onValueChange={setRate}
          displayValue={Math.round(10 ** rate).toLocaleString('en-US')}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={D.n >= CAP}>
            {running ? 'Pause' : 'Throw'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              const s = seed + 1;
              setSeed(s);
              reset(s);
              setRunning(true);
            }}
          >
            New random seed
          </ActionButton>
          <ActionButton onClick={() => reset(seed)}>Start again (same seed)</ActionButton>
        </div>
        <DemoNote>
          Darts come from a seeded generator (Mulberry32, seed {seed}), so “Start again” replays exactly the same
          throws. The run stops at {CAP.toLocaleString('en-US')} darts. Green darts are under the curve, red ones
          above it. The standard error is (box area)·√(p(1 − p)/N), where p is the true fraction of the box under
          the curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
