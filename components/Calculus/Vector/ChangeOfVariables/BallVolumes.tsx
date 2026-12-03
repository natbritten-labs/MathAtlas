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
import {
  INK,
  type PlotView,
  clear,
  drawAxes,
  drawLabel,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { ballVolume, cubeFraction, shellFraction } from '@/lib/calculus/special';
import { MathText } from '@/components/shared/MathText';

/**
 * Balls in n dimensions. The volume of the unit ball, Vₙ = π^(n/2)/Γ(n/2 + 1),
 * rises to a peak at n = 5 and then falls to zero. Darts thrown at the cube
 * [−1, 1]ⁿ show why: the fraction landing inside the ball collapses, because
 * almost all of a high-dimensional cube’s volume is out in its corners. The
 * darts are drawn by their first two coordinates, so even darts that look
 * central are usually outside the ball. A third view shows the share of the
 * ball within ε of its surface, 1 − (1 − ε)ⁿ: high-dimensional oranges are
 * all peel.
 */

const HEIGHT = 380;
const NMAX = 30;
const TRAIL = 2500;
const PER_FRAME = 500;

type Plot = 'volume' | 'cube' | 'peel';

const digits = (n: number, set: string) =>
  String(n)
    .split('')
    .map((d) => set[Number(d)])
    .join('');
const supers = (n: number) => digits(n, '⁰¹²³⁴⁵⁶⁷⁸⁹');
const subs = (n: number) => digits(n, '₀₁₂₃₄₅₆₇₈₉');

export function BallVolumes() {
  const [plot, setPlot] = useState<Plot>('volume');
  const [n, setN] = useState(3);
  const [eps, setEps] = useState(0.1);
  const [running, setRunning] = useState(true);
  const [stats, setStats] = useState({ thrown: 0, hits: 0, shell: 0 });

  const volumes = useMemo(() => Array.from({ length: NMAX + 1 }, (_, k) => (k === 0 ? 1 : ballVolume(k))), []);

  // the darts: counts plus a ring buffer of recent throws for drawing
  const darts = useRef({
    thrown: 0,
    hits: 0,
    shell: 0,
    x: new Float32Array(TRAIL),
    y: new Float32Array(TRAIL),
    kind: new Uint8Array(TRAIL), // 0 outside, 1 inside (core), 2 inside (outer shell)
    head: 0,
    frame: 0,
  });
  const reset = () => {
    const d = darts.current;
    d.thrown = 0;
    d.hits = 0;
    d.shell = 0;
    d.head = 0;
    d.kind.fill(255);
    setStats({ thrown: 0, hits: 0, shell: 0 });
  };

  const inner2 = (1 - eps) * (1 - eps);
  useAnimationFrame(() => {
    const d = darts.current;
    for (let k = 0; k < PER_FRAME; k++) {
      let r2 = 0;
      let x0 = 0;
      let x1 = 0;
      for (let i = 0; i < n; i++) {
        const x = 2 * Math.random() - 1;
        if (i === 0) x0 = x;
        if (i === 1) x1 = x;
        r2 += x * x;
      }
      if (n === 1) x1 = 2 * Math.random() - 1; // jitter, for display only
      const inside = r2 <= 1;
      const inShell = inside && r2 > inner2;
      d.thrown++;
      if (inside) d.hits++;
      if (inShell) d.shell++;
      d.x[d.head] = x0;
      d.y[d.head] = x1;
      d.kind[d.head] = inside ? (inShell ? 2 : 1) : 0;
      d.head = (d.head + 1) % TRAIL;
    }
    d.frame++;
    redrawDarts();
    if (d.frame % 6 === 0) setStats({ thrown: d.thrown, hits: d.hits, shell: d.shell });
  }, running);

  // ---------------------------------------------------------------- left: the plot over n
  const plotViewRef = useRef<PlotView | null>(null);
  const { canvasRef: plotRef } = useCanvas(
    (ctx, width, height) => {
      const yBox =
        plot === 'volume' ? { yMin: -0.5, yMax: 6.2 } : plot === 'cube' ? { yMin: -14.5, yMax: 1.2 } : { yMin: -0.08, yMax: 1.12 };
      const view = makeView({ xMin: -0.6, xMax: NMAX + 0.8, ...yBox }, width, height);
      plotViewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xStep: 5, xLabel: 'n', yStep: plot === 'cube' ? 2 : plot === 'volume' ? 1 : 0.25 });
      const value = (k: number) =>
        plot === 'volume' ? volumes[k] : plot === 'cube' ? Math.log10(cubeFraction(k)) : shellFraction(k, eps);
      for (let k = 1; k <= NMAX; k++) {
        const v = value(k);
        const x0 = view.sx(k - 0.36);
        const w = 0.72 * view.scaleX;
        const top = view.sy(0);
        const yv = view.sy(v);
        const isPeak = plot === 'volume' && k === 5;
        ctx.fillStyle = k === n ? INK.highlight : isPeak ? INK.df : plot === 'peel' ? 'rgba(251, 191, 36, 0.6)' : 'rgba(56, 189, 248, 0.6)';
        ctx.fillRect(x0, Math.min(top, yv), w, Math.abs(yv - top));
      }
      if (plot === 'volume') {
        drawLabel(ctx, view, `V₅ = 8π²/15 ≈ ${volumes[5].toFixed(3)}`, 5, volumes[5], { color: INK.df, dx: 8, dy: -2 });
        drawLabel(ctx, view, 'π', 2, volumes[2], { color: INK.muted, align: 'center', dx: 0, dy: -3 });
        drawLabel(ctx, view, '4π/3', 3, volumes[3], { color: INK.muted, align: 'center', dx: 0, dy: -3 });
        drawScreenText(ctx, 'volume of the unit ball Vₙ', 8, 8, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
      } else if (plot === 'cube') {
        drawScreenText(ctx, 'log₁₀ of the fraction of the cube [−1, 1]ⁿ inside the ball, Vₙ/2ⁿ', 8, height - 20, {
          color: INK.muted,
          font: '11px ui-sans-serif, system-ui',
        });
      } else {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = INK.muted;
        ctx.beginPath();
        ctx.moveTo(0, view.sy(1));
        ctx.lineTo(width, view.sy(1));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, `share of the ball within ε = ${eps.toFixed(2)} of its surface: 1 − (1 − ε)ⁿ`, 8, height - 20, {
          color: INK.muted,
          font: '11px ui-sans-serif, system-ui',
        });
      }
      const v = value(n);
      drawLabel(
        ctx,
        view,
        plot === 'volume' ? `V${subs(n)} = ${v.toPrecision(4)}` : plot === 'cube' ? `${cubeFraction(n).toExponential(2)}` : `${(v * 100).toPrecision(3)}%`,
        n,
        v,
        { color: INK.highlight, dx: 6, dy: plot === 'cube' ? 14 : -14, align: n > 22 ? 'right' : 'left' }
      );
      drawScreenText(ctx, 'click a bar to choose n', width - 8, 8, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui' });
    },
    [plot, n, eps, volumes]
  );

  // ---------------------------------------------------------------- right: the darts
  const { canvasRef: dartRef, redraw: redrawDarts } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -1.15, xMax: 1.15, yMin: -1.15, yMax: 1.15 }, width, height, { equal: true });
      clear(ctx, view);
      // the cube’s shadow and the ball’s
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(view.sx(-1), view.sy(1), 2 * view.scaleX, 2 * view.scaleY);
      ctx.beginPath();
      ctx.arc(view.sx(0), view.sy(0), view.scaleX, 0, 2 * Math.PI);
      ctx.stroke();
      if (plot === 'peel') {
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(view.sx(0), view.sy(0), (1 - eps) * view.scaleX, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const d = darts.current;
      const count = Math.min(d.thrown, TRAIL);
      ctx.globalCompositeOperation = 'lighter';
      const colours = ['rgba(244, 63, 94, 0.55)', 'rgba(52, 211, 153, 0.9)', plot === 'peel' ? 'rgba(251, 191, 36, 0.9)' : 'rgba(52, 211, 153, 0.9)'];
      for (let kind = 0; kind < 3; kind++) {
        ctx.fillStyle = colours[kind];
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          if (d.kind[i] !== kind) continue;
          const px = view.sx(d.x[i]);
          const py = view.sy(d.y[i]);
          const r = kind ? 2.2 : 1.4;
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, 2 * Math.PI);
        }
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      drawScreenText(ctx, n === 1 ? 'n = 1: darts on [−1, 1] (height is jitter)' : `darts in [−1, 1]${supers(n)}, seen by their first two coordinates`, 8, 8, {
        color: INK.muted,
        font: '11px ui-sans-serif, system-ui',
      });
      drawScreenText(ctx, '● inside the ball', 8, height - 36, { color: INK.good, font: '11px ui-sans-serif, system-ui' });
      drawScreenText(ctx, plot === 'peel' ? '● inside, in the outer shell' : '● outside', 8, height - 20, {
        color: plot === 'peel' ? INK.ddf : INK.bad,
        font: '11px ui-sans-serif, system-ui',
      });
    },
    [plot, n, eps]
  );

  const choose = (k: number) => {
    setN(Math.max(1, Math.min(NMAX, Math.round(k))));
    reset();
  };

  const exact = ballVolume(n);
  const fracExact = cubeFraction(n);
  const frac = stats.thrown ? stats.hits / stats.thrown : 0;
  const estimate = Math.pow(2, n) * frac;
  const shellExact = shellFraction(n, eps);
  const shellMeasured = stats.hits ? stats.shell / stats.hits : NaN;
  const dartsPerHit = 1 / fracExact;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={plotRef}
          className="block w-full cursor-pointer touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={
            plot === 'volume'
              ? 'Bar chart of the volume of the unit ball in dimensions 1 to 30, peaking at dimension 5.'
              : plot === 'cube'
                ? 'Bar chart, on a log scale, of the fraction of the cube filled by the ball, falling steeply with dimension.'
                : 'Bar chart of the share of the ball’s volume in a thin outer shell, rising to almost 100 percent.'
          }
          onPointerDown={(e) => {
            const view = plotViewRef.current;
            if (!view) return;
            const [px] = pointerPos(e);
            choose(view.wx(px));
          }}
        />
        <canvas
          ref={dartRef}
          className="block w-full border-t border-white/5 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Random darts thrown at the cube in ${n} dimensions, drawn by their first two coordinates, green inside the ball and red outside.`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Plot"
          value={plot}
          options={[
            { value: 'volume', label: 'Volume Vₙ' },
            { value: 'cube', label: 'Share of the cube' },
            { value: 'peel', label: 'Share in the peel' },
          ]}
          onValueChange={(p) => {
            setPlot(p);
            reset();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={stats.thrown.toLocaleString('en-US')} label={`darts thrown, ${stats.hits.toLocaleString('en-US')} inside`} />
          <DemoStat value={stats.thrown ? estimate.toPrecision(4) : '—'} label={`estimate 2${supers(n)} × hits ÷ darts`} tone="cyan" />
          <DemoStat value={exact.toPrecision(4)} label={<MathText>{`exact V${subs(n)} = π^(n/2)/Γ(n/2 + 1)`}</MathText>} tone="purple" />
          {plot === 'peel' ? (
            <DemoStat
              value={Number.isFinite(shellMeasured) ? `${(shellMeasured * 100).toPrecision(3)}%` : '—'}
              label={`of hits in the peel (exact ${(shellExact * 100).toPrecision(3)}%)`}
              tone="amber"
            />
          ) : (
            <DemoStat value={`${(frac * 100).toPrecision(3)}%`} label={`hit rate (exact ${(fracExact * 100).toPrecision(3)}%)`} tone="emerald" />
          )}
        </div>
        <DemoCallout>
          {plot === 'peel'
            ? `In ${n} dimension${n === 1 ? '' : 's'}, the outer ${Math.round(eps * 100)}% of the radius holds ${(shellExact * 100).toPrecision(3)}% of the volume, because shrinking the radius by a factor 1 − ε shrinks the volume by (1 − ε)ⁿ. ${shellExact > 0.9 ? 'Almost everything is peel: a uniformly random point of a high-dimensional ball is almost certainly near its surface.' : 'Raise n and watch the peel swallow the orange.'}`
            : n <= 3
              ? `In ${n} dimension${n === 1 ? '' : 's'} the ball fills ${(fracExact * 100).toPrecision(3)}% of its cube, and the darts estimate its volume nicely. Raise n: the corners of the cube start to take over.`
              : fracExact > 1e-4
                ? `In ${n} dimensions only ${(fracExact * 100).toPrecision(3)}% of the cube is inside the ball. A corner like (1, 1, …, 1) is at distance √${n} ≈ ${Math.sqrt(n).toFixed(2)} from the centre, while the ball has radius 1. Notice how many red darts land inside the circle: close to the centre in two coordinates, but far out in the others.`
                : `In ${n} dimensions the ball fills ${fracExact.toExponential(1)} of the cube: about one dart in ${dartsPerHit.toExponential(1)} lands inside. Monte Carlo in the cube is hopeless here, even though Vₙ = ${exact.toPrecision(3)} is perfectly finite. Almost all the volume of the cube is in its corners.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Dimension n" value={n} min={1} max={NMAX} step={1} onValueChange={choose} />
          {plot === 'peel' && (
            <LabeledSlider
              label="Peel thickness ε (fraction of the radius)"
              tone="amber"
              value={eps}
              displayValue={eps.toFixed(2)}
              min={0.01}
              max={0.5}
              step={0.01}
              onValueChange={(v) => {
                setEps(v);
                reset();
              }}
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause darts' : 'Throw darts'}
          </ActionButton>
          <ActionButton onClick={reset}>Reset count</ActionButton>
        </div>
        <DemoNote>
          Darts are uniform in the cube [−1, 1]ⁿ ({PER_FRAME} per frame); the right panel shows the most recent{' '}
          {TRAIL.toLocaleString('en-US')} by their first two coordinates, so the circle is the ball’s shadow, not a
          slice of it. Exact volumes use Γ from the Lanczos approximation, accurate to about 15 digits. Vₙ is the
          volume of the ball of radius 1; a ball of radius R has volume Vₙ Rⁿ, so “the volume peaks at n = 5” is a
          statement about the unit radius only.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
