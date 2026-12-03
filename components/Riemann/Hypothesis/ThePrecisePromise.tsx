'use client';

import React, { useMemo, useState } from 'react';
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
  SCHOENFELD_PI_FROM,
  SCHOENFELD_PSI_FROM,
  advanceBoundScan,
  boundScanColumnStart,
  digitsGuaranteed,
  lnErrorScales,
  makeBoundScan,
  provedScalesCrossover,
  schoenfeldPiBound,
  schoenfeldPsiBound,
  type BoundRecord,
} from '@/lib/rh/hypothesis';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline } from '../Explicit/shared';
import { powerOfTen } from './shared';

/**
 * The hypothesis as a promise about the error in counting primes: Schoenfeld's
 * explicit conditional bounds scanned against the true errors, and the three
 * scales of error term (conditional, and the two proved forms) out to 10^1000.
 */

type Which = 'pi' | 'psi';
type View = 'size' | 'digits';

const LIMITS = [
  { value: 1_000_000, label: 'x up to 10^6' },
  { value: 10_000_000, label: 'x up to 10^7' },
];
const WHICH: { value: Which; label: string }[] = [
  { value: 'pi', label: 'π(x) − li(x)' },
  { value: 'psi', label: 'ψ(x) − x' },
];
const VIEWS: { value: View; label: string }[] = [
  { value: 'size', label: 'Size of each bound' },
  { value: 'digits', label: 'Digits of π(x) each pins down' },
];

const VK_COLOUR = SERIES[6];
const SCAN_MARGIN = { left: 50, right: 14, top: 22, bottom: 36 };
const SCALE_MARGIN = { left: 54, right: 14, top: 22, bottom: 36 };
const D_MIN = 5;
const D_MAX = 1000;

const where = (record: BoundRecord) => `${record.below ? 'just below ' : ''}x = ${grouped(record.at)}`;

export function ThePrecisePromise() {
  const [limit, setLimit] = useState(10_000_000);
  const [run, setRun] = useState(0);
  const [which, setWhich] = useState<Which>('pi');
  const [view, setView] = useState<View>('size');
  const [digitsOfX, setDigitsOfX] = useState(100);
  const [, setTick] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scan = useMemo(() => makeBoundScan(limit), [limit, run]);
  useChunkedLoop(
    (budgetMs) => {
      const more = advanceBoundScan(scan, budgetMs);
      setTick((t) => t + 1);
      return more;
    },
    !scan.done,
    { budgetMs: 5 },
  );

  const track = which === 'pi' ? scan.pi : scan.psi;
  const from = which === 'pi' ? SCHOENFELD_PI_FROM : SCHOENFELD_PSI_FROM;
  const bound = which === 'pi' ? schoenfeldPiBound : schoenfeldPsiBound;
  const reached = Math.min(scan.next - 1, limit);
  const crossover = useMemo(() => provedScalesCrossover(), []);

  // --- Panel 1: the true error against Schoenfeld's bound ------------------------------

  const scanRef = useCanvas(
    (ctx, width, height) => {
      const x0 = Math.log10(2);
      const x1 = Math.log10(limit);
      const top = Math.ceil(Math.log10(bound(limit)) + 0.2);
      const plot = makePlot(width, height, [x0, x1], [-1.5, top], SCAN_MARGIN);
      const xTicks: number[] = [];
      for (let v = 1; v <= x1 + 1e-9; v++) xTicks.push(v);
      const yTicks: number[] = [];
      for (let v = -1; v <= top; v++) yTicks.push(v);
      // Below the theorem's range.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(plot.left, plot.top, plot.x(Math.log10(from)) - plot.left, plot.height);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'x', fmtX: powerOfTen, fmtY: powerOfTen });
      hairline(ctx, plot, Math.log10(from), INK.open);

      const edge: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const u = x0 + ((x1 - x0) * i) / 200;
        edge.push([u, Math.log10(bound(10 ** u))]);
      }
      drawCurve(ctx, plot, edge, INK.open, 1.6, [6, 4]);

      const errors: [number, number][] = [];
      for (let c = 0; c < scan.columns; c++) {
        const start = boundScanColumnStart(scan, c);
        if (start > reached) break;
        const u = Math.log10(boundScanColumnStart(scan, c + 0.5));
        const size = track.error[c];
        errors.push([u, size > 0 ? Math.max(-1.5, Math.log10(size)) : NaN]);
        if (track.ratio[c] >= 1) disc(ctx, plot.x(u), plot.y(Math.log10(size)), 2.6, INK.error);
      }
      drawCurve(ctx, plot, errors, INK.prime, 1.6);
      if (Number.isFinite(track.worst.at)) {
        const u = Math.log10(track.worst.at);
        const y = Math.log10(Math.abs(track.worst.error));
        ctx.save();
        ctx.strokeStyle = INK.computed;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(plot.x(u), plot.y(y), 6, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
        label(ctx, 'closest', plot.x(u) + 9, plot.y(y) + 10, INK.computed);
      }
      label(ctx, 'not covered', plot.left + 4, plot.top + plot.height - 10, INK.dim);
      label(
        ctx,
        which === 'pi' ? 'largest |π(x) − li(x)| in each column, and √x ln x / 8π' : 'largest |ψ(x) − x| in each column, and √x ln² x / 8π',
        plot.left + 2,
        10,
        INK.dim,
      );
    },
    [scan, reached, which, limit],
  );

  // --- Panel 2: three scales of error term ----------------------------------------------

  const L = digitsOfX * Math.LN10;
  const chosen = lnErrorScales(L);
  const rows = [
    {
      key: 'count',
      status: 'the thing being estimated',
      colour: INK.prime,
      ln: chosen.count,
    },
    {
      key: 'classical',
      status: 'proved before 2026 (form: de la Vallée Poussin, 1899; these constants: Fiori, Kadiri and Swidinsky, 2023)',
      colour: INK.proved,
      ln: chosen.classical,
    },
    {
      key: 'vinogradov-korobov',
      status: 'proved before 2026 (form: Vinogradov and Korobov, 1958; these constants: Johnston and Yang, 2023)',
      colour: VK_COLOUR,
      ln: chosen.vinogradovKorobov,
    },
    {
      key: 'riemann',
      status: 'a theorem since November 2026 (derived from the Riemann hypothesis by Schoenfeld, 1976)',
      colour: INK.open,
      ln: chosen.riemann,
    },
  ];
  const totalDigits = chosen.count / Math.LN10;

  const scaleRef = useCanvas(
    (ctx, width, height) => {
      const yRange: [number, number] = view === 'size' ? [0, D_MAX] : [-1, 3];
      const plot = makePlot(width, height, [0, D_MAX], yRange, SCALE_MARGIN);
      drawAxes(ctx, plot, [0, 200, 400, 600, 800, 1000], view === 'size' ? [0, 250, 500, 750, 1000] : [-1, 0, 1, 2, 3], {
        xLabel: 'x',
        fmtX: powerOfTen,
        fmtY: view === 'size' ? powerOfTen : (v) => String(Number((10 ** v).toPrecision(1))),
      });
      const curve = (pick: (L: number) => number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 400; i++) {
          const d = D_MIN + ((D_MAX - D_MIN) * i) / 400;
          const lnX = d * Math.LN10;
          const value = pick(lnX);
          if (view === 'size') pts.push([d, value / Math.LN10]);
          else {
            const digits = digitsGuaranteed(lnX, value);
            pts.push([d, digits > 0 ? Math.max(-1, Math.log10(digits)) : NaN]);
          }
        }
        return pts;
      };
      // A bound of 1 (logarithm 0) pins down every digit, so in the digits view this is the number π(x) has.
      drawCurve(ctx, plot, curve(view === 'size' ? (l) => lnErrorScales(l).count : () => 0), INK.prime, 2.5);
      drawCurve(ctx, plot, curve((l) => lnErrorScales(l).vinogradovKorobov), VK_COLOUR, 1.6);
      drawCurve(ctx, plot, curve((l) => lnErrorScales(l).classical), INK.proved, 1.6);
      drawCurve(ctx, plot, curve((l) => lnErrorScales(l).riemann), INK.open, 1.8, [6, 4]);
      hairline(ctx, plot, digitsOfX, INK.accent);
      if (view === 'size') {
        label(ctx, 'earlier bounds: barely below π(x) itself', plot.x(430), plot.y(560), INK.proved, 'right');
        label(ctx, 'the hypothesis, now proved: half the height', plot.x(520), plot.y(190), INK.open);
        label(ctx, 'size of π(x) and of each bound on the error in li(x)', plot.left + 2, 10, INK.dim);
      } else {
        label(ctx, 'leading digits of π(x) that li(x) is guaranteed to get right', plot.left + 2, 10, INK.dim);
      }
    },
    [view, digitsOfX, which],
  );

  const pickX = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const [px] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [0, D_MAX], [0, 1], SCALE_MARGIN);
    setDigitsOfX(Math.max(D_MIN, Math.min(D_MAX, Math.round(plot.xInv(px) / 5) * 5)));
  };

  const worst = track.worst;
  const failure = track.lastFailure;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={scanRef}
          className="h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label={`The true error in ${which === 'pi' ? 'the prime count against the logarithmic integral' : 'Chebyshev’s function against x'} up to ${grouped(reached)}, on logarithmic axes, below the bound Schoenfeld derived from the Riemann hypothesis`}
        />
      </div>

      <DemoControls>
        {!scan.done && (
          <Progress fraction={reached / limit} name="Progress of the scan">
            sieving and checking: {grouped(reached)} of {grouped(limit)}
          </Progress>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={WHICH} value={which} onValueChange={setWhich} aria-label="Which error to test" />
          <OptionGroup options={LIMITS} value={limit} onValueChange={setLimit} aria-label="How far to scan" />
          <ActionButton onClick={() => setRun((r) => r + 1)}>Scan again</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(scan.primeCount)} label={`primes found up to ${grouped(reached)}`} tone="amber" />
          <DemoStat
            value={Number.isFinite(worst.at) ? fixed(worst.ratio, 4) : '—'}
            label={Number.isFinite(worst.at) ? `largest error ÷ bound in the theorem’s range, ${where(worst)}` : 'largest error ÷ bound: not there yet'}
            tone="emerald"
          />
          <DemoStat
            value={grouped(track.failuresInRange)}
            label={`places from x = ${from} on where the bound is broken`}
            alarming={track.failuresInRange > 0}
          />
          <DemoStat
            value={failure ? fixed(failure.ratio, 3) : '—'}
            label={failure ? `error ÷ bound at the last failure before that, ${where(failure)}` : 'no failure below the range yet'}
            tone="rose"
          />
        </div>

        <DemoCallout>
          {which === 'pi' ? (
            <>
              Schoenfeld showed in 1976 that the Riemann hypothesis gives |π(x) − li(x)| &lt; √x ln x / 8π for every x ≥
              2657. Since the hypothesis was proved in November 2026, this is a theorem. The scan checks it at every whole number, and just below every whole number, where the error is
              largest. The true error comes closest right at the start of the range and then falls away: the promise
              is being kept with room to spare. Below 2657 the bound really is broken (rose dots), which is why the
              theorem starts where it does.
            </>
          ) : (
            <>
              Schoenfeld showed in 1976 that the Riemann hypothesis gives |ψ(x) − x| &lt; √x ln² x / 8π for every x ≥
              73.2. Since the hypothesis was proved in November 2026, this is a theorem. The scan finds no exception there, and finds the last failure a little earlier than the stated
              range, {failure ? where(failure) : 'below 73'}. Chebyshev’s ψ is the natural thing to test: the explicit formula is about ψ, and
              the bound for π(x) is derived from this one.
            </>
          )}{' '}
          Passing this test up to ten million was never the proof, and says nothing about larger x: a zero off the
          line far up the strip would not have shown here at all.
        </DemoCallout>
      </DemoControls>

      <div style={{ background: INK.background }}>
        <canvas
          ref={scaleRef}
          className="h-[300px] w-full cursor-crosshair touch-pan-y sm:h-[340px]"
          role="img"
          aria-label="Three bounds on the error in the prime number theorem compared for x up to ten to the thousand: the two bounds proved before 2026 are almost as large as the count of primes, the one that follows from the Riemann hypothesis about its square root"
          onPointerDown={pickX}
          onPointerMove={pickX}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What to plot" />
        </div>
        <LabeledSlider
          label="Choose x (or drag across the chart)"
          value={digitsOfX}
          displayValue={`x = 10^${digitsOfX}`}
          min={D_MIN}
          max={D_MAX}
          step={5}
          onValueChange={setDigitsOfX}
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">At x = 10<sup>{digitsOfX}</sup></th>
                <th className="py-1 pr-3 font-medium">Status</th>
                <th className="py-1 pr-3 text-right font-medium">Size</th>
                <th className="py-1 text-right font-medium">Digits of π(x) pinned down</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.key} className="border-t align-top">
                  <td className="py-1.5 pr-3">
                    <Key colour={row.colour} dashed={i === 3}>
                      {i === 0 ? (
                        'π(x) itself, about x / ln x'
                      ) : i === 1 ? (
                        <>9.2211 x √(ln x) exp(−0.8476 √(ln x))</>
                      ) : i === 2 ? (
                        <>
                          0.028 x (ln x)<sup>0.801</sup> exp(−0.1853 (ln x)<sup>3/5</sup> (ln ln x)<sup>−1/5</sup>)
                        </>
                      ) : (
                        '√x ln x / 8π'
                      )}
                    </Key>
                  </td>
                  <td className="py-1.5 pr-3 text-muted-foreground">{row.status}</td>
                  <td className="py-1.5 pr-3 text-right font-mono tabular-nums">
                    10<sup>{fixed(row.ln / Math.LN10, 1)}</sup>
                  </td>
                  <td className="py-1.5 text-right font-mono tabular-nums">
                    {i === 0 ? `it has ${grouped(Math.floor(totalDigits) + 1)}` : fixed(digitsGuaranteed(L, row.ln), 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoCallout>
          At x = 10<sup>{digitsOfX}</sup> the count π(x) has {grouped(Math.floor(totalDigits) + 1)} digits. The bounds
          proved before 2026 guarantee that li(x) gets the first{' '}
          {fixed(Math.max(digitsGuaranteed(L, chosen.classical), digitsGuaranteed(L, chosen.vinogradovKorobov)), 1)} of
          them right; the Riemann hypothesis guarantees {fixed(digitsGuaranteed(L, chosen.riemann), 1)}, about
          half. The earlier bounds do not save a power of x: until 2026 no one could prove that the error is O(x<sup>0.999</sup>),
          and to do so was to prove that no zero has real part above 0.999.
        </DemoCallout>

        <Legend>
          <Key colour={INK.prime}>counted exactly by the sieve; the size of π(x)</Key>
          <Key colour={INK.open} dashed>
            from the Riemann hypothesis: a theorem since 2026
          </Key>
          <Key colour={INK.proved}>proved before 2026: the classical form</Key>
          <Key colour={VK_COLOUR}>proved before 2026: the Vinogradov–Korobov form</Key>
          <Key colour={INK.error}>the bound broken (outside the theorem’s range)</Key>
          <Key colour={INK.computed}>where the error comes closest to the bound</Key>
        </Legend>
        <DemoNote>
          Upper chart: a segmented sieve run in this browser, with li(x) carried along step by step; each point is the
          largest error in one of {scan.columns} columns of the logarithmic axis. Lower chart: each bound is evaluated
          through its logarithm, because 10<sup>1000</sup> does not fit in a double. The vertical axis of the first
          view is the number of digits in each quantity. With today’s published constants the classical form is the
          smaller of the two earlier bounds until ln x is about {sig(crossover, 2)}, far off the right-hand edge;
          beyond that the Vinogradov–Korobov form wins, as its shape says it must. The sieve is double-precision
          arithmetic and a demonstration, not a proof; the bounds in the table are theorems with the constants as
          published.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
