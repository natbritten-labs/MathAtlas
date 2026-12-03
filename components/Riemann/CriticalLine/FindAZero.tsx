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
  extendZeroSearch,
  hardyZ,
  meanZeroSpacing,
  theta,
  zeroCountSmooth,
  zeroSearchState,
  zetaOnCriticalLine,
  zetaZerosUpTo,
} from '@/lib/rh/zeta';
import {
  bracketNextSignChange,
  eulerMaclaurinTerms,
  fastZ,
  refineBracket,
  sharedDecimals,
  startBracket,
  type Bracket,
  type RefineMethod,
} from '@/lib/rh/riemann-siegel';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, formatComplex, grouped, height } from './shared';

/**
 * ζ(½ + it) as a path in the plane and, after the twist by θ(t), as the real
 * curve Z(t). The reader brackets a sign change of Z and closes in on the zero
 * one evaluation at a time.
 */

const T_MAX = 10000;
const SEARCH_TO = 500;
const DONE_WIDTH = 1e-9;
const Z_MARGIN = { left: 44, right: 12, top: 18, bottom: 36 };
const TWO_PI = 2 * Math.PI;

const SPANS = [
  { value: 12, label: '12' },
  { value: 40, label: '40' },
  { value: 120, label: '120' },
];

const METHODS: { value: RefineMethod; label: string }[] = [
  { value: 'bisection', label: 'Bisection' },
  { value: 'false-position', label: 'False position' },
];

const JUMPS = [0, 100, 1000, 10000];

/** The two ends of a bracket, with the digits they share picked out. */
function BracketEnds({ a, b }: { a: number; b: number }) {
  const x = a.toFixed(10);
  const y = b.toFixed(10);
  let prefix = 0;
  if (x.length === y.length) while (prefix < x.length && x[prefix] === y[prefix]) prefix++;
  const row = (text: string, name: string) => (
    <div className="flex items-baseline gap-2">
      <span className="w-4 text-xs text-muted-foreground">{name}</span>
      <span className="font-mono text-base tabular-nums">
        <span className="font-bold text-foreground">{text.slice(0, prefix)}</span>
        <span className="text-muted-foreground/60">{text.slice(prefix)}</span>
      </span>
    </div>
  );
  return (
    <div>
      {row(x, 'a')}
      {row(y, 'b')}
    </div>
  );
}

export function FindAZero() {
  const [start, setStart] = useState(0);
  const [span, setSpan] = useState(40);
  const [t, setT] = useState(10);
  const [playing, setPlaying] = useState(false);

  const [method, setMethod] = useState<RefineMethod>('bisection');
  const [pending, setPending] = useState<number | null>(null);
  const [bracket, setBracket] = useState<Bracket | null>(null);
  const [refining, setRefining] = useState(false);
  const [message, setMessage] = useState('');
  const [found, setFound] = useState<{ zero: number; evaluations: number; method: RefineMethod }[]>([]);

  const [searching, setSearching] = useState(false);
  const [reached, setReached] = useState(0);
  const [allZeros, setAllZeros] = useState<number[]>([]);
  const [searchMs, setSearchMs] = useState(0);

  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const clock = useRef(0);

  const end = start + span;
  const clampStart = (value: number, width = span) => Math.max(0, Math.min(T_MAX - width, value));

  // --- The curve, sampled across the window ------------------------------------------

  const samples = useMemo(() => {
    const spacing = meanZeroSpacing(Math.max(start + span, 20));
    const n = Math.max(240, Math.min(1500, Math.ceil((span / spacing) * 18)));
    const ts = new Float64Array(n + 1);
    const zs = new Float64Array(n + 1);
    const angles = new Float64Array(n + 1);
    let peak = 1.6;
    for (let i = 0; i <= n; i++) {
      const tau = start + (span * i) / n;
      ts[i] = tau;
      zs[i] = fastZ(tau);
      angles[i] = theta(tau);
      if (Math.abs(zs[i]) > peak) peak = Math.abs(zs[i]);
    }
    return { ts, zs, angles, n, peak };
  }, [start, span]);

  const zNow = hardyZ(t);
  const thetaNow = theta(t);
  const zetaNow = zetaOnCriticalLine(t);
  const turn = ((thetaNow % TWO_PI) + TWO_PI) % TWO_PI;
  const spacingNow = t > 12 ? meanZeroSpacing(t) : NaN;

  // --- Play ----------------------------------------------------------------------------

  useAnimationLoop((dt) => {
    const next = Math.min(T_MAX, t + (dt * span) / 14);
    setT(next);
    if (next > start + 0.8 * span) setStart(clampStart(next - 0.8 * span));
    if (next >= T_MAX) setPlaying(false);
  }, playing);

  const moveWindow = (nextStart: number, width = span) => {
    const s = clampStart(nextStart, width);
    setStart(s);
    setT((value) => Math.max(s, Math.min(s + width, value)));
  };

  // --- The hunt ------------------------------------------------------------------------

  const finish = (b: Bracket, how: RefineMethod) => {
    const zero = (b.a + b.b) / 2;
    setRefining(false);
    setFound((list) =>
      list.some((entry) => Math.abs(entry.zero - zero) < 1e-6)
        ? list
        : [...list, { zero, evaluations: b.evaluations, method: how }].sort((p, q) => p.zero - q.zero),
    );
    setMessage(
      `A zero at t = ${height(zero, 9)}, pinned between two values of Z with opposite signs ${sig(b.b - b.a, 1)} apart, after ${b.evaluations} evaluations of Z.`,
    );
  };

  const step = () => {
    if (!bracket || bracket.b - bracket.a <= DONE_WIDTH) return;
    const next = refineBracket(hardyZ, bracket, method);
    setBracket(next);
    if (next.b - next.a <= DONE_WIDTH) finish(next, method);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.14) return;
    clock.current = 0;
    step();
  }, refining && !!bracket);

  const tap = (value: number) => {
    setRefining(false);
    if (pending === null) {
      setBracket(null);
      setPending(value);
      setMessage(`First end at t = ${fixed(value, 3)}, where Z is ${hardyZ(value) > 0 ? 'positive' : 'negative'}. Now tap a point where Z has the other sign.`);
      return;
    }
    const b = startBracket(hardyZ, pending, value);
    setPending(null);
    if (!b) {
      setMessage(
        `Z has the same sign at t = ${fixed(pending, 3)} and t = ${fixed(value, 3)}, so nothing guarantees a zero between them. Tap two points on opposite sides of the axis.`,
      );
      return;
    }
    setBracket(b);
    setMessage(
      `Z changes sign between ${fixed(b.a, 3)} and ${fixed(b.b, 3)}. Z is continuous, so it is zero somewhere in between. Step to close in.`,
    );
  };

  const bracketNext = () => {
    setRefining(false);
    setPending(null);
    const from = Math.max(t, 1);
    const b = bracketNextSignChange(hardyZ, from, (tau) => meanZeroSpacing(tau) / 6, T_MAX);
    if (!b) {
      setMessage('No sign change between here and the top of the range.');
      return;
    }
    setBracket(b);
    if (b.b > end - 0.05 * span) moveWindow(b.a - 0.5 * span);
    setMessage(
      `Walking up from t = ${fixed(from, 3)} in steps of a sixth of the mean spacing, Z first changes sign between ${fixed(b.a, 3)} and ${fixed(b.b, 3)}: ${b.evaluations} evaluations so far.`,
    );
  };

  const resetHunt = () => {
    setRefining(false);
    setPending(null);
    setBracket(null);
    setFound([]);
    setMessage('');
  };

  // --- Find all zeros up to T ------------------------------------------------------------

  useChunkedLoop(
    (budgetMs) => {
      const t0 = performance.now();
      while (performance.now() - t0 < budgetMs) {
        if (zeroSearchState().reached >= SEARCH_TO) {
          setAllZeros(zetaZerosUpTo(SEARCH_TO));
          setReached(SEARCH_TO);
          setSearchMs((ms) => ms + performance.now() - t0);
          return false;
        }
        extendZeroSearch(10);
      }
      setReached(Math.min(SEARCH_TO, zeroSearchState().reached));
      setSearchMs((ms) => ms + performance.now() - t0);
    },
    searching,
    { budgetMs: 10, onDone: () => setSearching(false) },
  );

  const indexOf = (zero: number) => {
    const i = allZeros.findIndex((z) => Math.abs(z - zero) < 1e-6);
    return i < 0 ? null : i + 1;
  };

  // --- The path of ζ(½ + it) --------------------------------------------------------------

  const pathRef = useCanvas(
    (ctx, width, heightPx) => {
      const { ts, zs, angles, n, peak } = samples;
      const cx = width / 2;
      const cy = heightPx / 2 + 6;
      const scale = (Math.min(width, heightPx) / 2 - 26) / peak;
      const X = (re: number) => cx + re * scale;
      const Y = (im: number) => cy - im * scale;

      // Axes and a ring at each whole number.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let r = 1; r <= peak; r += peak > 6 ? 2 : 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * scale, 0, TWO_PI);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(8, cy);
      ctx.lineTo(width - 8, cy);
      ctx.moveTo(cx, 8);
      ctx.lineTo(cx, heightPx - 8);
      ctx.stroke();
      label(ctx, 'Re', width - 12, cy - 10, INK.dim, 'right');
      label(ctx, 'Im', cx + 6, 14, INK.dim);

      // The trail: the last few mean spacings of the path, fading towards the past.
      const trail = Math.min(t - start, 5 * meanZeroSpacing(Math.max(t, 20)));
      const from = t - trail;
      let previous: [number, number] | null = null;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (let i = 0; i <= n; i++) {
        if (ts[i] < from) continue;
        if (ts[i] > t) break;
        const point: [number, number] = [X(zs[i] * Math.cos(angles[i])), Y(-zs[i] * Math.sin(angles[i]))];
        if (previous) {
          const age = trail > 0 ? (t - ts[i]) / trail : 0;
          ctx.strokeStyle = `rgba(52, 211, 153, ${(0.95 - 0.8 * age).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(previous[0], previous[1]);
          ctx.lineTo(point[0], point[1]);
          ctx.stroke();
        }
        previous = point;
      }
      const zx = X(zetaNow.re);
      const zy = Y(zetaNow.im);
      if (previous) {
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(previous[0], previous[1]);
        ctx.lineTo(zx, zy);
        ctx.stroke();
      }

      // The twist: turning ζ(½ + it) through θ(t) lands it on the real axis at Z(t).
      const radius = Math.abs(zNow) * scale;
      if (radius > 3) {
        const angle = Math.atan2(zetaNow.im, zetaNow.re);
        ctx.save();
        ctx.strokeStyle = INK.dim;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, -angle, -(angle + turn), true);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = INK.line;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(zx, zy);
      ctx.stroke();
      ctx.strokeStyle = INK.computed;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(X(zNow), cy);
      ctx.stroke();
      disc(ctx, zx, zy, 5, INK.line);
      disc(ctx, X(zNow), cy, 5, INK.computed);
      disc(ctx, cx, cy, 3, INK.zero);
      label(ctx, 'ζ(½ + it)', zx + 9, zy + (zetaNow.im >= 0 ? -11 : 12), INK.line);
      label(ctx, 'Z(t)', X(zNow), cy + (zetaNow.im >= 0 ? 14 : -13), INK.computed, 'center');

      // The dial: the angle θ(t), a full turn every time it grows by 2π.
      const dx = width - 38;
      const dy = 40;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dx, dy, 24, 0, TWO_PI);
      ctx.stroke();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.arc(dx, dy, 24, 0, -turn, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx + 24 * Math.cos(turn), dy - 24 * Math.sin(turn));
      ctx.stroke();
      label(ctx, 'θ(t)', dx, dy + 36, INK.text, 'center');
      label(ctx, 'the path of ζ(½ + it)', 10, 14, INK.dim);
    },
    [samples, t, start, zNow, zetaNow.re, zetaNow.im, turn],
  );

  // --- Z(t) ---------------------------------------------------------------------------------

  const zRef = useCanvas(
    (ctx, width, heightPx) => {
      const { ts, zs, n, peak } = samples;
      const top = peak * 1.08;
      const plot = makePlot(width, heightPx, [start, end], [-top, top], Z_MARGIN);
      drawAxes(ctx, plot, niceTicks(start, end, width < 420 ? 4 : 6), niceTicks(-top, top, 4), {
        xLabel: 't',
        fmtX: (v) => grouped(v),
        fmtY: (v) => fixed(v, 0),
      });
      drawCurve(ctx, plot, [[start, 0], [end, 0]], INK.axis, 1.2);

      // The bracket under test.
      if (bracket) {
        const xa = Math.max(plot.left, plot.x(bracket.a));
        const xb = Math.min(plot.left + plot.width, plot.x(bracket.b));
        if (xb > plot.left && xa < plot.left + plot.width) {
          ctx.fillStyle = INK.errorSoft;
          ctx.fillRect(xa, plot.top, Math.max(1.5, xb - xa), plot.height);
          ctx.strokeStyle = INK.error;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(xa, plot.top, Math.max(1.5, xb - xa), plot.height);
        }
      }

      const pts: [number, number][] = [];
      for (let i = 0; i <= n; i++) pts.push([ts[i], zs[i]]);
      drawCurve(ctx, plot, pts, INK.computed, 1.8);

      // Zeros from the search (small) and the reader's own (ringed).
      const y0 = plot.y(0);
      for (const zero of allZeros) {
        if (zero < start || zero > end) continue;
        disc(ctx, plot.x(zero), y0, 2.5, INK.zero);
      }
      for (const entry of found) {
        if (entry.zero < start || entry.zero > end) continue;
        disc(ctx, plot.x(entry.zero), y0, 4.5, INK.zero);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(plot.x(entry.zero), y0, 4.5, 0, TWO_PI);
        ctx.stroke();
      }

      if (pending !== null && pending >= start && pending <= end) {
        drawCurve(ctx, plot, [[pending, -top], [pending, top]], INK.error, 1.2, [3, 3]);
        disc(ctx, plot.x(pending), plot.y(Math.max(-top, Math.min(top, hardyZ(pending)))), 4, INK.error);
      }
      if (bracket) {
        for (const [value, fv] of [[bracket.a, bracket.fa], [bracket.b, bracket.fb]] as const) {
          if (value < start || value > end) continue;
          label(ctx, fv > 0 ? '+' : '−', plot.x(value), plot.top + 9, INK.error, 'center');
        }
      }

      // The marker.
      if (t >= start && t <= end) {
        drawCurve(ctx, plot, [[t, -top], [t, top]], INK.text, 1, [2, 3]);
        disc(ctx, plot.x(t), plot.y(zNow), 5, INK.computed);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(plot.x(t), plot.y(zNow), 5, 0, TWO_PI);
        ctx.stroke();
      }

      // A ruler one mean spacing long.
      const spacing = meanZeroSpacing(Math.max((start + end) / 2, 20));
      const bar = (spacing / span) * plot.width;
      if (bar > 6 && start + span / 2 > 20) {
        const bx = plot.left + plot.width - bar - 8;
        const by = plot.top + plot.height - 12;
        ctx.strokeStyle = INK.smooth;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, by - 4);
        ctx.lineTo(bx, by + 4);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bar, by);
        ctx.moveTo(bx + bar, by - 4);
        ctx.lineTo(bx + bar, by + 4);
        ctx.stroke();
        label(ctx, `mean spacing ${fixed(spacing, 2)}`, bx - 6, by, INK.smooth, 'right');
      }
      label(ctx, 'Z(t), the same values turned onto the real axis', plot.left + 4, 9, INK.dim);
    },
    [samples, start, end, span, t, zNow, bracket, pending, found, allZeros],
  );

  const plotFor = (canvas: HTMLCanvasElement) =>
    makePlot(canvas.clientWidth, canvas.clientHeight, [start, end], [-1, 1], Z_MARGIN);

  const done = !!bracket && bracket.b - bracket.a <= DONE_WIDTH;
  const settled = bracket ? Math.min(10, sharedDecimals(bracket.a, bracket.b, 10)) : 0;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" style={{ background: INK.background }}>
        <canvas
          ref={pathRef}
          className="h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label={`The path of zeta of one half plus i t in the complex plane, now at ${formatComplex(zetaNow.re, zetaNow.im, 3)} for t = ${fixed(t, 2)}, with the rotation by theta that carries it to the real number Z of t`}
        />
        <canvas
          ref={zRef}
          className="h-[300px] w-full cursor-crosshair touch-none sm:h-[340px]"
          role="img"
          aria-label={`Hardy's function Z of t for t from ${grouped(start)} to ${grouped(end)}. Tap two points with opposite signs to bracket a zero; drag to pan.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: pointerPos(e)[0], start, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = pointerPos(e)[0] - d.x;
            if (!d.moved && Math.abs(dx) < 6) return;
            d.moved = true;
            setPlaying(false);
            const plot = plotFor(e.currentTarget);
            moveWindow(d.start - (dx / plot.width) * span);
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d || d.moved) return;
            const value = plotFor(e.currentTarget).xInv(pointerPos(e)[0]);
            if (value >= start && value <= end) tap(value);
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && t >= T_MAX) {
                setStart(0);
                setT(0);
              }
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <span className="ml-1 text-xs text-muted-foreground">Window width in t:</span>
          <OptionGroup
            options={SPANS}
            value={span}
            onValueChange={(value) => {
              setSpan(value);
              const s = Math.max(0, Math.min(T_MAX - value, t - value / 2));
              setStart(s);
              setT((current) => Math.max(s, Math.min(s + value, current)));
            }}
            aria-label="Width of the window in t"
          />
          <span className="ml-1 text-xs text-muted-foreground">Go to height:</span>
          {JUMPS.map((value) => (
            <ActionButton
              key={value}
              onClick={() => {
                setPlaying(false);
                const s = clampStart(value);
                setStart(s);
                setT(s + (value === 0 ? 10 : 0.25 * span));
              }}
            >
              {grouped(value)}
            </ActionButton>
          ))}
        </div>

        <LabeledSlider
          label="t, the height on the critical line (drag the right-hand plot to go further)"
          value={t}
          displayValue={`t = ${height(t, 3)}`}
          min={start}
          max={end}
          step={span / 4000}
          onValueChange={(value) => {
            setPlaying(false);
            setT(value);
          }}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={formatComplex(zetaNow.re, zetaNow.im, 4)} label="ζ(½ + it)" tone="emerald" className="col-span-2 sm:col-span-1" />
          <DemoStat value={fixed(zNow, 5)} label="Z(t), with |Z| = |ζ|" tone="emerald" />
          <DemoStat value={fixed(thetaNow, 3)} label={`θ(t): ${fixed(turn / TWO_PI, 3)} of a turn`} />
          <DemoStat value={Number.isFinite(spacingNow) ? fixed(spacingNow, 3) : '—'} label="mean spacing of zeros, 2π/ln(t/2π)" tone="blue" />
          <DemoStat value={grouped(eulerMaclaurinTerms(t))} label="terms added for one value here" />
        </div>

        <div className="rounded-lg border p-3">
          <div className="mb-2 text-sm font-semibold text-foreground">The hunt</div>
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton primary onClick={bracketNext} disabled={refining}>
              Bracket the next sign change
            </ActionButton>
            <OptionGroup options={METHODS} value={method} onValueChange={setMethod} aria-label="How to refine the bracket" />
            <ActionButton onClick={step} disabled={!bracket || done || refining}>
              Step
            </ActionButton>
            <ActionButton
              onClick={() => {
                clock.current = 0;
                setRefining((r) => !r);
              }}
              disabled={!bracket || done}
            >
              {refining ? 'Pause' : 'Refine to the end'}
            </ActionButton>
            <ActionButton onClick={resetHunt} disabled={!bracket && !found.length && pending === null}>
              Reset
            </ActionButton>
          </div>
          {bracket ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
              <BracketEnds a={bracket.a} b={bracket.b} />
              <div className="grid grid-cols-3 gap-3">
                <DemoStat value={sig(bracket.b - bracket.a, 2)} label="width of the bracket, b − a" tone="rose" />
                <DemoStat value={String(settled)} label="decimal places settled" />
                <DemoStat value={String(bracket.evaluations)} label="evaluations of Z used" />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              Tap the right-hand plot at a point where the curve is above the axis and at a point where it is below, or
              press the first button.
            </p>
          )}
          {found.length > 0 && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[340px] text-left text-xs">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Zeros you have found</th>
                    <th className="py-1 pr-3 font-medium">Evaluations</th>
                    <th className="py-1 pr-3 font-medium">Method</th>
                    <th className="py-1 font-medium">In the full list</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {found.map((entry) => (
                    <tr key={entry.zero} className="border-t">
                      <td className="py-1 pr-3 text-foreground">½ + {height(entry.zero, 9)}i</td>
                      <td className="py-1 pr-3">{entry.evaluations}</td>
                      <td className="py-1 pr-3 font-sans">{entry.method === 'bisection' ? 'bisection' : 'false position'}</td>
                      <td className="py-1 font-sans">
                        {indexOf(entry.zero) ? `zero number ${indexOf(entry.zero)}` : allZeros.length && entry.zero <= SEARCH_TO ? 'not matched' : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {message && <DemoCallout tone={done ? 'fuchsia' : 'rose'}>{message}</DemoCallout>}

        <div className="rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton
              onClick={() => {
                if (!searching && allZeros.length === 0) setSearchMs(0);
                setSearching((s) => !s);
              }}
              disabled={allZeros.length > 0}
            >
              {searching ? 'Pause' : `Find all zeros up to t = ${SEARCH_TO}`}
            </ActionButton>
            <span className="text-xs text-muted-foreground">
              {allZeros.length > 0
                ? `${allZeros.length} sign changes of Z up to t = ${SEARCH_TO}, in ${fixed(searchMs, 0)} ms. The smooth count θ(T)/π + 1 at T = ${SEARCH_TO} is ${fixed(zeroCountSmooth(SEARCH_TO), 2)}.`
                : searching || reached > 0
                  ? `Scanning: reached t = ${fixed(reached, 0)} of ${SEARCH_TO}.`
                  : 'The same search, automated: scan Z on a grid of eight points per mean spacing and refine every sign change.'}
            </span>
          </div>
          {allZeros.length > 0 && (
            <div className="mt-3 max-h-36 overflow-y-auto rounded border p-2">
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[11px] tabular-nums text-muted-foreground sm:grid-cols-4">
                {allZeros.map((zero, i) => (
                  <button
                    key={zero}
                    type="button"
                    className="text-left hover:text-foreground"
                    onClick={() => {
                      setPlaying(false);
                      const s = clampStart(zero - span / 2);
                      setStart(s);
                      setT(zero);
                    }}
                  >
                    <span className="mr-1 inline-block w-7 text-right opacity-60">{i + 1}</span>
                    {fixed(zero, 6)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <Legend>
          <Key colour={INK.line}>ζ(½ + it), a point moving in the plane</Key>
          <Key colour={INK.computed}>Z(t), the same number turned through θ(t)</Key>
          <Key colour={INK.zero}>a zero: the path is at the origin and Z crosses the axis</Key>
          <Key colour={INK.error}>the bracket being narrowed</Key>
          <Key colour={INK.smooth}>one mean spacing</Key>
        </Legend>
        <DemoNote>
          Left: ζ(½ + it) as t rises, with the last five mean spacings of its path; the dashed arc is the turn through
          θ(t), shown on the dial, that carries it to the real number Z(t). Right: Z(t) against t. Drag that plot
          sideways to pan (up to t = 10,000) and tap it to place the ends of a bracket. Every value in the hunt and
          in the readouts is an Euler–Maclaurin sum of about t terms in double precision; above t = 200 the curve
          itself is drawn with the Riemann–Siegel formula of the third demo, which agrees with it to better than a
          hundred-millionth. A bracket is finished when it is 10<sup>−9</sup> wide.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
