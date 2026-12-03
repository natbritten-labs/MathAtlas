'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { chebyshevPsi, li, primeFlags, riemannR, vonMangoldt } from '@/lib/rh/primes';
import {
  KNOWN_PRIME_COUNTS,
  advancePrimeCountJob,
  chebyshevTheta,
  lcmUpTo,
  legendrePhi,
  legendreTerms,
  lnBigInt,
  makePrimeCountJob,
  primeCountProgress,
  type PrimeCountJob,
} from '@/lib/rh/prime-counting';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, PanelHeading, Progress, grouped, powerOfTen, signed } from './shared';

/**
 * Two ways of counting primes without looking at them one by one. Chebyshev's
 * weighing, ψ(x), turns the staircase into something that hugs the line y = x;
 * and Legendre's inclusion–exclusion, organised as a dynamic programme over
 * the values ⌊x/k⌋, finds π(x) up to 10¹³ from about 2√x stored numbers.
 */

// --- Chebyshev's weighing ---------------------------------------------------------

const PSI_RANGES = [2, 3, 4, 5, 6].map((k) => ({ value: k, label: `x ≤ ${powerOfTen(k)}` }));
const LCM_MAX = 60;
const LAMBDA_SMALL = vonMangoldt(LCM_MAX);
const PSI_SMALL = chebyshevPsi(LCM_MAX);
const THETA_COLOUR = '#fb923c';

function groupDigits(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function ChebyshevWeighing() {
  const [power, setPower] = useState(3);
  const [showTheta, setShowTheta] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [n, setN] = useState(30);
  const limit = 10 ** power;

  const psi = useMemo(() => chebyshevPsi(limit), [limit]);
  const theta = useMemo(() => (showTheta ? chebyshevTheta(limit) : null), [showTheta, limit]);
  const plotRef = useRef<{ xInv: (px: number) => number } | null>(null);

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, limit], [0, limit * 1.04], { left: 62, right: 14, top: 16, bottom: 38 });
      plotRef.current = plot;
      const ticks = niceTicks(0, limit, w < 480 ? 2 : 5);
      drawAxes(ctx, plot, ticks, niceTicks(0, limit, 4), {
        xLabel: 'x',
        yLabel: 'ψ(x): ln p added at every power of a prime p',
        fmtX: grouped,
        fmtY: grouped,
      });
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [limit, limit],
        ],
        INK.smooth,
        1.75,
      );
      const stairs = (table: Float64Array, colour: string, lineWidth: number) => {
        const pts: [number, number][] = [];
        if (limit <= 4 * plot.width) {
          pts.push([0, 0]);
          for (let m = 1; m <= limit; m++) {
            if (table[m] !== table[m - 1]) pts.push([m, table[m - 1]], [m, table[m]]);
          }
          pts.push([limit, table[limit]]);
        } else {
          const columns = Math.ceil(plot.width);
          for (let i = 0; i <= columns; i++) {
            const x = (limit * i) / columns;
            pts.push([x, table[Math.floor(x)]]);
          }
        }
        drawCurve(ctx, plot, pts, colour, lineWidth);
      };
      if (theta) stairs(theta, THETA_COLOUR, 1.25);
      stairs(psi, INK.prime, 2);
      label(ctx, 'y = x', plot.x(limit * 0.8) - 8, plot.y(limit * 0.8) - 12, INK.smooth, 'right');
      if (n <= limit && limit <= 1000) {
        const px = plot.x(n);
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
        disc(ctx, px, plot.y(psi[n]), 3.5, INK.accent);
      }
      if (hover !== null) {
        const m = Math.max(1, Math.min(limit, Math.floor(hover)));
        const px = plot.x(hover);
        ctx.strokeStyle = INK.muted;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        disc(ctx, px, plot.y(psi[m]), 3.5, INK.prime);
        const right = px > plot.left + plot.width * 0.6;
        label(ctx, `ψ(${grouped(m)}) = ${fixed(psi[m], 2)}`, px + (right ? -8 : 8), plot.top + 14, INK.prime, right ? 'right' : 'left');
        label(ctx, `ψ(x) − x = ${signed(psi[m] - m, 2)}`, px + (right ? -8 : 8), plot.top + 30, INK.error, right ? 'right' : 'left');
      }
    },
    [psi, theta, limit, hover, n],
  );

  const lcm = useMemo(() => lcmUpTo(n), [n]);
  const chips = useMemo(() => {
    const out: { m: number; prime: number | null }[] = [];
    for (let m = 2; m <= n; m++) out.push({ m, prime: LAMBDA_SMALL[m] > 0 ? Math.round(Math.exp(LAMBDA_SMALL[m])) : null });
    return out;
  }, [n]);

  return (
    <>
      <PanelHeading step="1" title="Chebyshev’s weighing: count each prime power as ln p">
        Move over the chart to read ψ(x) against x. The staircase now climbs a straight line instead of a curve.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[300px] w-full touch-pan-y sm:h-[360px]"
          role="img"
          aria-label={`Chebyshev's function psi of x up to ${grouped(limit)}, where it equals ${fixed(psi[limit], 1)}, against the line y equals x`}
          onPointerMove={(e) => {
            const x = plotRef.current?.xInv(pointerPos(e)[0]);
            setHover(x !== undefined && x >= 1 && x <= limit ? x : null);
          }}
          onPointerDown={(e) => {
            const x = plotRef.current?.xInv(pointerPos(e)[0]);
            setHover(x !== undefined && x >= 1 && x <= limit ? x : null);
          }}
          onPointerLeave={() => setHover(null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={PSI_RANGES} value={power} onValueChange={setPower} aria-label="Range of the chart" />
          <ToggleButton pressed={showTheta} onPressedChange={setShowTheta} tone="orange">
            θ(x): primes only, no powers
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(psi[limit], 2)} label={`ψ(${grouped(limit)}), summed here`} tone="amber" />
          <DemoStat value={fixed(psi[limit] / limit, 5)} label="ψ(x)/x at the right edge: the prime number theorem says this tends to 1" tone="cyan" />
          <DemoStat value={signed(psi[limit] - limit, 2)} label="ψ(x) − x at the right edge" tone="rose" />
          <DemoStat value={signed((psi[limit] - limit) / Math.sqrt(limit), 3)} label="the same, divided by √x" tone="rose" />
        </div>

        <LabeledSlider
          label="n, for the identity ψ(n) = ln lcm(1, 2, …, n)"
          value={n}
          displayValue={`n = ${n}`}
          min={2}
          max={LCM_MAX}
          step={1}
          onValueChange={setN}
        />
        <div className="rounded-lg border p-3">
          <div className="flex flex-wrap gap-1" aria-label={`The numbers from 2 to ${n}; powers of primes are marked with the prime they contribute`}>
            {chips.map(({ m, prime }) => (
              <span
                key={m}
                className="rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums"
                style={
                  prime
                    ? { background: INK.primeSoft, color: INK.prime }
                    : { color: 'var(--muted-foreground)', opacity: 0.6 }
                }
              >
                {m}
                {prime ? ` ×${prime}` : ''}
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm text-foreground">
            lcm(1, …, {n}) = <span className="break-all font-mono">{groupDigits(lcm.toString())}</span>
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={fixed(lnBigInt(lcm), 6)} label={`ln lcm(1, …, ${n}), from the exact integer`} />
            <DemoStat value={fixed(PSI_SMALL[n], 6)} label={`ψ(${n}), from adding the weights`} tone="amber" />
            <DemoStat value={fixed(PSI_SMALL[n] / n, 3)} label="ψ(n)/n" tone="cyan" />
          </div>
        </div>
        <DemoNote>
          Amber is ψ(x), which adds ln p whenever x passes a prime p or one of its powers; sky is the line y = x. The
          least common multiple of 1, …, n is multiplied by p exactly when n reaches a power of p (the amber chips), so
          its logarithm is ψ(n): the prime number theorem says that lcm(1, …, n) grows like e<sup>n</sup>. The lcm is
          computed exactly with big integers; the range of the chart is capped at a million.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// --- Legendre's inclusion–exclusion -------------------------------------------------

const SIEVING = [2, 3, 5, 7];
const HUNDRED_FLAGS = primeFlags(100);
const TERM_LABELS = ['all the numbers', 'struck by one prime', 'struck twice, so added back', 'added back once too often', 'multiples of all four'];

function LegendreIdea() {
  const [chosen, setChosen] = useState<number[]>(SIEVING);
  const terms = useMemo(() => legendreTerms(100, chosen), [chosen]);
  const phi = useMemo(() => legendrePhi(100, chosen), [chosen]);
  const groups = useMemo(() => {
    const out: { size: number; parts: typeof terms; total: number }[] = [];
    for (const term of terms) {
      if (!out[term.size]) out[term.size] = { size: term.size, parts: [], total: 0 };
      out[term.size].parts.push(term);
      out[term.size].total += term.multiples;
    }
    return out;
  }, [terms]);
  const cells = useMemo(() => {
    const out = [];
    for (let m = 1; m <= 100; m++) {
      const struckBy = chosen.find((p) => m % p === 0) ?? null;
      out.push({ m, struckBy, prime: HUNDRED_FLAGS[m] === 1 });
    }
    return out;
  }, [chosen]);
  const survivors = cells.filter((c) => c.struckBy === null);
  const impostors = survivors.filter((c) => !c.prime && c.m > 1).map((c) => c.m);
  const complete = chosen.length === SIEVING.length;

  return (
    <>
      <PanelHeading step="2" title="Legendre’s idea: count what is left without looking at it">
        Switch the sieving primes on and off. The count of survivors on the right never looks at the grid: it only
        divides 100 by products of the chosen primes.
      </PanelHeading>
      <div className="grid gap-4 px-4 pb-4 md:grid-cols-[minmax(0,340px)_1fr]">
        <div
          className="grid grid-cols-10 gap-0.5 rounded-lg p-2"
          style={{ background: INK.background }}
          role="img"
          aria-label={`The numbers 1 to 100 with the multiples of ${chosen.join(', ') || 'no primes'} struck out; ${survivors.length} survive`}
        >
          {cells.map(({ m, struckBy, prime }) => {
            const survivor = struckBy === null;
            return (
              <span
                key={m}
                className="flex aspect-square items-center justify-center rounded-sm font-mono text-[10px] tabular-nums sm:text-[11px]"
                style={
                  survivor
                    ? prime
                      ? { background: INK.primeSoft, color: INK.prime }
                      : { background: INK.errorSoft, color: INK.error }
                    : prime
                      ? { color: INK.prime, opacity: 0.55, textDecoration: 'line-through' }
                      : { color: INK.muted, opacity: 0.5, textDecoration: 'line-through' }
                }
              >
                {m}
              </span>
            );
          })}
        </div>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Strike out multiples of</span>
            {SIEVING.map((p) => (
              <ToggleButton
                key={p}
                pressed={chosen.includes(p)}
                onPressedChange={(on) => setChosen((c) => (on ? [...c, p].sort((x, y) => x - y) : c.filter((q) => q !== p)))}
                aria-label={`Strike out multiples of ${p}`}
              >
                {p}
              </ToggleButton>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[300px] font-mono text-xs tabular-nums">
              <tbody>
                {groups.map((group) => (
                  <tr key={group.size} className="border-b border-border/50 align-top">
                    <td className="w-16 py-1 pr-2 text-right text-sm font-bold" style={{ color: group.size % 2 ? INK.error : INK.computed }}>
                      {group.size % 2 ? '−' : '+'}
                      {group.total}
                    </td>
                    <td className="py-1 pr-2 text-muted-foreground">
                      {group.parts.map((t) => (t.divisor === 1 ? '100' : `⌊100/${t.divisor}⌋ = ${t.multiples}`)).join(',  ')}
                    </td>
                    <td className="hidden py-1 text-right font-sans text-muted-foreground sm:table-cell">{TERM_LABELS[group.size]}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-1 pr-2 text-right text-sm font-bold" style={{ color: INK.computed }}>
                    = {phi}
                  </td>
                  <td className="py-1 font-sans text-muted-foreground" colSpan={2}>
                    by the formula; the grid has {survivors.length} survivors
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <DemoCallout tone={complete ? undefined : 'rose'}>
            {complete ? (
              <>
                Every composite number up to 100 has a prime factor of at most 10, so the survivors are the number 1
                and the primes above 7. Put back the four sieving primes and take away the 1: π(100) = {phi} + 4 − 1 ={' '}
                {phi + 3}. Nobody listed the primes between 10 and 100.
              </>
            ) : (
              <>
                With a sieving prime missing, composites slip through
                {impostors.length > 0 && <> (in rose: {impostors.slice(0, 6).join(', ')}{impostors.length > 6 ? ', …' : ''})</>}
                . To count the primes up to x the formula needs every prime up to √x, and its number of terms doubles
                with each one.
              </>
            )}
          </DemoCallout>
        </div>
      </div>
    </>
  );
}

// --- The dynamic programme -----------------------------------------------------------

const POWERS = [6, 7, 8, 9, 10, 11, 12, 13].map((k) => ({ value: k, label: powerOfTen(k) }));
const OPENING_RUNS = [1e6, 1e7, 1e8, 1e9];

interface Result {
  x: number;
  pi: number;
  ms: number;
  stored: number;
  primesUsed: number;
  trace: number[];
}

function CountingFar() {
  const [power, setPower] = useState(10);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const queue = useRef<number[]>([]);
  const job = useRef<PrimeCountJob | null>(null);
  const shown = useRef<{ x: number; trace: number[]; pi: number | null } | null>(null);

  useEffect(() => {
    queue.current = [...OPENING_RUNS];
    setRunning(true);
    return () => {
      queue.current = [];
      job.current = null;
    };
  }, []);

  useChunkedLoop(
    (budgetMs) => {
      if (!job.current) {
        const next = queue.current.shift();
        if (next === undefined) return false;
        job.current = makePrimeCountJob(next);
      }
      const current = job.current;
      const more = advancePrimeCountJob(current, budgetMs);
      shown.current = { x: current.x, trace: current.trace, pi: more ? null : current.survivors };
      if (!more) {
        const result: Result = {
          x: current.x,
          pi: current.survivors,
          ms: current.elapsedMs,
          stored: 2 * current.root,
          primesUsed: current.primesUsed,
          trace: current.trace,
        };
        setResults((rows) => [...rows.filter((r) => r.x !== result.x), result].sort((p, q) => p.x - q.x));
        job.current = null;
        if (queue.current.length === 0) return false;
      }
      setTick((t) => t + 1);
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const run = (x: number) => {
    job.current = null;
    queue.current = [x];
    setRunning(true);
  };
  const stop = () => {
    job.current = null;
    queue.current = [];
    setRunning(false);
  };

  const current = job.current;
  const view = shown.current;
  const traceLength = view ? view.trace.length : 0;

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      if (!view || view.trace.length < 2) {
        label(ctx, 'press Run', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const x = view.x;
      const xMax = Math.log10(Math.sqrt(x));
      const plot = makePlot(w, h, [Math.log10(2), xMax], [0, 0.54], { left: 48, right: 16, top: 16, bottom: 38 });
      const xTicks: number[] = [];
      for (let k = 1; k <= xMax; k++) xTicks.push(k);
      drawAxes(ctx, plot, xTicks, [0, 0.1, 0.2, 0.3, 0.4, 0.5], {
        xLabel: 'p: the largest prime sieved by so far (logarithmic)',
        fmtX: (v) => powerOfTen(v),
        fmtY: (v) => `${Math.round(100 * v)}%`,
      });
      const target = li(x) / x;
      drawCurve(
        ctx,
        plot,
        [
          [Math.log10(2), target],
          [xMax, target],
        ],
        INK.smooth,
        1.25,
        [5, 4],
      );
      label(ctx, `li(x)/x = ${fixed(100 * target, 2)}%`, plot.left + plot.width - 6, plot.y(target) - 10, INK.smooth, 'right');
      const pts: [number, number][] = [];
      for (let i = 0; i < view.trace.length; i += 2) pts.push([Math.log10(view.trace[i]), view.trace[i + 1] / x]);
      drawCurve(ctx, plot, pts, INK.computed, 2);
      const last = pts[pts.length - 1];
      disc(ctx, plot.x(last[0]), plot.y(last[1]), 3.5, INK.computed);
      label(
        ctx,
        `share of 1 … x not yet struck out, x = ${powerOfTen(Math.round(Math.log10(x)))}`,
        plot.left + 8,
        plot.top + 12,
        INK.computed,
      );
      if (view.pi !== null) {
        label(ctx, `what is left is π(x) = ${grouped(view.pi)}`, plot.left + plot.width - 6, plot.y(last[1]) + 14, INK.computed, 'right');
      }
    },
    [view?.x, view?.pi, traceLength],
  );

  return (
    <>
      <PanelHeading step="3" title="The same idea, organised: π(x) far beyond any list">
        Choose x and press Run. Sieving by p removes the multiples p·m whose m has no smaller prime factor, and how
        many of those there are is itself a count of the same kind, for x/p in place of x. So only the counts at x,
        x/2, x/3, … are ever needed.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[230px] w-full sm:h-[260px]"
          role="img"
          aria-label={
            view
              ? `The share of the numbers up to ${grouped(view.x)} that survive sieving, falling as the sieving prime grows${view.pi !== null ? `, down to the ${grouped(view.pi)} primes` : ''}`
              : 'The share of numbers that survive sieving; not run yet'
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">x =</span>
          <OptionGroup options={POWERS} value={power} onValueChange={setPower} aria-label="Count the primes up to this power of ten" />
          <ActionButton primary onClick={() => run(10 ** power)} disabled={running}>
            Run
          </ActionButton>
          {running && <ActionButton onClick={stop}>Stop</ActionButton>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Progress
            fraction={current ? primeCountProgress(current) : results.length ? 1 : 0}
            idle={current || running ? undefined : results.length ? 'done' : 'not run yet'}
            name="Progress of the prime count"
          />
          {current && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              x = {powerOfTen(Math.round(Math.log10(current.x)))}: sieving by p = {grouped(Math.min(current.p, current.root))} of{' '}
              {grouped(current.root)}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-right font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-1 pr-3 text-left font-normal">x</th>
                <th className="px-3 py-1 font-normal">π(x), computed here</th>
                <th className="px-3 py-1 font-normal">published value</th>
                <th className="px-3 py-1 font-normal">li(x)</th>
                <th className="px-3 py-1 font-normal">R(x)</th>
                <th className="px-3 py-1 font-normal">π(x) − li(x)</th>
                <th className="px-3 py-1 font-normal">÷ (√x/ln x)</th>
                <th className="px-3 py-1 font-normal">numbers stored</th>
                <th className="py-1 pl-3 font-normal">time</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-2 text-center font-sans text-muted-foreground">
                    The first runs are starting.
                  </td>
                </tr>
              )}
              {results.map((row) => {
                const smooth = li(row.x);
                const known = KNOWN_PRIME_COUNTS[row.x];
                return (
                  <tr key={row.x} className="border-b border-border/50">
                    <td className="py-1 pr-3 text-left">{powerOfTen(Math.round(Math.log10(row.x)))}</td>
                    <td className="px-3 py-1 font-bold" style={{ color: INK.computed }}>
                      {grouped(row.pi)}
                    </td>
                    <td className="px-3 py-1" style={{ color: known === row.pi ? undefined : INK.error }}>
                      {known === undefined ? '—' : known === row.pi ? 'agrees' : grouped(known)}
                    </td>
                    <td className="px-3 py-1" style={{ color: INK.smooth }}>
                      {grouped(smooth)}
                    </td>
                    <td className="px-3 py-1">{grouped(riemannR(row.x))}</td>
                    <td className="px-3 py-1" style={{ color: INK.error }}>
                      {signed(row.pi - smooth, 0)}
                    </td>
                    <td className="px-3 py-1" style={{ color: INK.error }}>
                      {signed(((row.pi - smooth) * Math.log(row.x)) / Math.sqrt(row.x), 2)}
                    </td>
                    <td className="px-3 py-1">{grouped(row.stored)}</td>
                    <td className="py-1 pl-3">{row.ms < 10 ? `${fixed(row.ms, 1)} ms` : row.ms < 1000 ? `${Math.round(row.ms)} ms` : `${fixed(row.ms / 1000, 1)} s`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Key colour={INK.computed}>computed in this page, just now</Key>
          <Key colour={INK.smooth} dashed>
            li(x)
          </Key>
          <Key colour={INK.error}>the error</Key>
        </div>
        <DemoNote>
          Lime is what this page computed. The method keeps, for each v of the form ⌊x/k⌋, the count of numbers up to v
          that are prime or have no prime factor up to p, and updates the counts as p rises to √x; what is left at x
          is π(x). It stores about 2√x numbers and takes roughly x<sup>3/4</sup> steps, so it never holds a list of
          the primes up to x: for x = 10<sup>13</sup> that list would have 346 billion entries. The cap here is 10
          <sup>13</sup>, where the two tables take about 50 MB. On the laptop this was written on, 10<sup>11</sup> took
          about a tenth of a second and 10<sup>13</sup> about two seconds; a phone may need several times longer. The
          published values are from the literature and are only compared with, never used. All arithmetic is exact:
          every count is a whole number below 2<sup>53</sup>.
        </DemoNote>
      </DemoControls>
    </>
  );
}

export function CountingWithoutListing() {
  return (
    <DemoFrame>
      <ChebyshevWeighing />
      <LegendreIdea />
      <CountingFar />
    </DemoFrame>
  );
}
