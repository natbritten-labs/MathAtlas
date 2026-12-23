'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  GAP_SCALES,
  advanceGapScan,
  advanceWitnessScan,
  bachBound,
  makeGapScan,
  makeWitnessScan,
} from '@/lib/rh/hypothesis';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { powerOfTen } from './shared';

/**
 * Two consequences that can be computed: a bound on the gaps between primes,
 * from the hypothesis for ζ, and a bound on the least witness in the
 * Miller–Rabin primality test, from the hypothesis for Dirichlet L-functions.
 * Both have been theorems since November 2026.
 */

type Tab = 'gaps' | 'witnesses';

const TABS: { value: Tab; label: string }[] = [
  { value: 'gaps', label: 'Gaps between primes' },
  { value: 'witnesses', label: 'Testing primality' },
];
const GAP_LIMITS = [
  { value: 10_000_000, label: 'primes up to 10^7' },
  { value: 100_000_000, label: 'up to 10^8 (a few seconds)' },
];
const WITNESS_LIMITS = [
  { value: 1_000_000, label: 'odd composites up to 10^6' },
  { value: 3_000_000, label: 'up to 3 × 10^6' },
];

const MARGIN = { left: 50, right: 14, top: 22, bottom: 36 };

const ONCE_CONDITIONAL = [
  'The sharp prime number theorem: π(x) = li(x) + O(√x ln x), which is equivalent to the hypothesis (von Koch, 1901). A theorem since November 2026.',
  'Primes in short intervals: a prime between x and x + C√x ln x for every large x (Cramér, 1920, from the hypothesis). A theorem since November 2026.',
  'The size of class numbers: sharp upper and lower bounds for imaginary quadratic fields (Littlewood, 1928, under the generalised hypothesis for Dirichlet L-functions). A theorem since November 2026.',
  'Artin’s conjecture: 2, or any whole number that is not −1 or a perfect square, is a primitive root for infinitely many primes (Hooley, 1967, under the hypothesis for Dedekind zeta functions). That hypothesis has had Lean proofs, not yet refereed, since December 2026.',
  'Every large odd number is a sum of three primes (Hardy and Littlewood, 1923, under the generalised hypothesis). Vinogradov removed the assumption in 1937, and Helfgott settled every odd number above 5 in 2013: a theorem with no hypothesis.',
];

export function WhatWouldFollow() {
  const [tab, setTab] = useState<Tab>('gaps');
  const [gapLimit, setGapLimit] = useState(10_000_000);
  const [witnessLimit, setWitnessLimit] = useState(1_000_000);
  const [gapRun, setGapRun] = useState(0);
  const [witnessRun, setWitnessRun] = useState(0);
  const [visited, setVisited] = useState(false);
  const [, setTick] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const gaps = useMemo(() => makeGapScan(gapLimit), [gapLimit, gapRun]);
  // The table of primes for the witness scan is only built once that tab is opened.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const witnesses = useMemo(() => (visited ? makeWitnessScan(witnessLimit) : null), [visited, witnessLimit, witnessRun]);

  useChunkedLoop(
    (budgetMs) => {
      const more = advanceGapScan(gaps, budgetMs);
      setTick((t) => t + 1);
      return more;
    },
    tab === 'gaps' && !gaps.done,
    { budgetMs: 5 },
  );
  useChunkedLoop(
    (budgetMs) => {
      if (!witnesses) return false;
      const more = advanceWitnessScan(witnesses, budgetMs);
      setTick((t) => t + 1);
      return more;
    },
    tab === 'witnesses' && witnesses !== null && !witnesses.done,
    { budgetMs: 5 },
  );

  const gapReached = Math.min(gaps.next - 1, gapLimit);
  const witnessReached = witnesses ? Math.min(witnesses.next - 1, witnessLimit) : 0;

  // --- Gaps between primes ---------------------------------------------------------------

  const gapRef = useCanvas(
    (ctx, width, height) => {
      const x1 = Math.log10(gapLimit);
      const top = Math.ceil(Math.log10(GAP_SCALES.riemann(gapLimit)) + 0.1);
      const plot = makePlot(width, height, [0, x1], [0, top], MARGIN);
      const xTicks: number[] = [];
      for (let v = 0; v <= x1 + 1e-9; v++) xTicks.push(v);
      const yTicks: number[] = [];
      for (let v = 0; v <= top; v++) yTicks.push(v);
      drawAxes(ctx, plot, xTicks, yTicks, { xLabel: 'prime p', fmtX: powerOfTen, fmtY: powerOfTen });
      const curve = (f: (x: number) => number, from: number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 160; i++) {
          const u = from + ((x1 - from) * i) / 160;
          pts.push([u, Math.log10(f(10 ** u))]);
        }
        return pts;
      };
      drawCurve(ctx, plot, curve(GAP_SCALES.riemann, Math.log10(5)), INK.open, 1.6, [6, 4]);
      drawCurve(ctx, plot, curve(GAP_SCALES.bakerHarmanPintz, 1), INK.proved, 1.6);
      drawCurve(ctx, plot, curve(GAP_SCALES.conjectured, Math.log10(3)), INK.smooth, 1.6, [2, 3]);
      // The record gap so far, as a staircase in p.
      const steps: [number, number][] = [];
      let best = NaN;
      for (const { gap, after } of gaps.records) {
        const u = Math.log10(after);
        if (Number.isFinite(best)) steps.push([u, Math.log10(best)]);
        steps.push([u, Math.log10(gap)]);
        best = gap;
      }
      if (Number.isFinite(best)) steps.push([Math.log10(Math.max(gapReached, 2)), Math.log10(best)]);
      drawCurve(ctx, plot, steps, INK.primeSoft, 1.2);
      for (const { gap, after } of gaps.records) disc(ctx, plot.x(Math.log10(after)), plot.y(Math.log10(gap)), 3, INK.prime);
      const edge = plot.left + plot.width - 6;
      label(ctx, '(22/25) √p ln p, from the hypothesis: a theorem', edge, plot.y(Math.log10(GAP_SCALES.riemann(gapLimit))) + 26, INK.open, 'right');
      label(ctx, 'p^0.525, proved in 2001 for large p', edge, plot.y(Math.log10(GAP_SCALES.bakerHarmanPintz(gapLimit))) + 22, INK.proved, 'right');
      label(ctx, 'ln² p, conjectured', edge, plot.y(Math.log10(GAP_SCALES.conjectured(gapLimit))) - 12, INK.smooth, 'right');
      label(ctx, 'each record gap between consecutive primes, against three sizes', plot.left + 2, 10, INK.dim);
    },
    [gaps, gapReached, gaps.records.length, gapLimit, tab],
  );

  // --- Least witnesses -------------------------------------------------------------------

  const witnessRef = useCanvas(
    (ctx, width, height) => {
      const x1 = Math.log10(witnessLimit);
      const plot = makePlot(width, height, [0.9, x1], [0, 3], MARGIN);
      const xTicks: number[] = [];
      for (let v = 1; v <= x1 + 1e-9; v++) xTicks.push(v);
      drawAxes(ctx, plot, xTicks, [0, 1, 2, 3], {
        xLabel: 'odd composite n',
        fmtX: powerOfTen,
        fmtY: (v) => String(10 ** v),
      });
      const edge: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const u = 0.9 + ((x1 - 0.9) * i) / 160;
        edge.push([u, Math.log10(bachBound(10 ** u))]);
      }
      drawCurve(ctx, plot, edge, INK.open, 1.6, [6, 4]);
      label(ctx, 'Bach’s bound, 2 ln² n', plot.left + plot.width - 6, plot.y(Math.log10(bachBound(witnessLimit))) + 30, INK.open, 'right');
      if (witnesses) {
        const steps: [number, number][] = [];
        let best = NaN;
        for (const { n, witness } of witnesses.records) {
          const u = Math.log10(n);
          if (Number.isFinite(best)) steps.push([u, Math.log10(best)]);
          steps.push([u, Math.log10(witness)]);
          best = witness;
        }
        if (Number.isFinite(best)) steps.push([Math.log10(Math.max(witnessReached, 9)), Math.log10(best)]);
        drawCurve(ctx, plot, steps, INK.prime, 2);
        for (const { n, witness } of witnesses.records) {
          const px = plot.x(Math.log10(n));
          const py = plot.y(Math.log10(witness));
          disc(ctx, px, py, 3.5, INK.prime);
          label(ctx, `n = ${grouped(n)} needs ${witness}`, Math.min(px + 6, plot.left + plot.width - 4), py - 11, INK.prime, px > plot.left + plot.width * 0.6 ? 'right' : 'left');
        }
      }
      label(ctx, 'the largest least witness met so far, against Bach’s bound', plot.left + 2, 10, INK.dim);
    },
    [witnesses, witnessReached, witnesses?.records.length, witnessLimit, tab],
  );

  const lastGap = gaps.records.length ? gaps.records[gaps.records.length - 1] : null;
  const lastWitness = witnesses && witnesses.records.length ? witnesses.records[witnesses.records.length - 1] : null;
  const tally = witnesses?.tally ?? [];
  const beyondThree = tally.reduce((sum, count, a) => sum + (a > 3 ? count ?? 0 : 0), 0);
  const pastThree = witnesses?.records.find((record) => record.witness > 3);

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          options={TABS}
          value={tab}
          onValueChange={(next) => {
            setTab(next);
            if (next === 'witnesses') setVisited(true);
          }}
          aria-label="Which consequence to compute"
        />
      </div>

      {tab === 'gaps' ? (
        <>
          <div style={{ background: INK.background }}>
            <canvas
              ref={gapRef}
              className="h-[320px] w-full sm:h-[380px]"
              role="img"
              aria-label={`Record gaps between consecutive primes up to ${grouped(gapReached)} on logarithmic axes, far below the bound that follows from the Riemann hypothesis and close to the conjectured size`}
            />
          </div>
          <DemoControls>
            {!gaps.done && (
              <Progress fraction={gapReached / gapLimit} name="Progress of the sieve">
                sieving: {grouped(gapReached)} of {grouped(gapLimit)}
              </Progress>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <OptionGroup options={GAP_LIMITS} value={gapLimit} onValueChange={setGapLimit} aria-label="How far to sieve" />
              <ActionButton onClick={() => setGapRun((r) => r + 1)}>Sieve again</ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={grouped(gaps.primeCount)} label={`primes found up to ${grouped(gapReached)}`} tone="amber" />
              <DemoStat
                value={lastGap ? grouped(lastGap.gap) : '—'}
                label={lastGap ? `longest gap so far, after the prime ${grouped(lastGap.after)}` : 'longest gap so far'}
                tone="amber"
              />
              <DemoStat
                value={lastGap ? grouped(GAP_SCALES.riemann(lastGap.after)) : '—'}
                label="the longest the hypothesis allows there: (22/25) √p ln p"
                tone="violet"
              />
              <DemoStat
                value={lastGap ? fixed(lastGap.gap / GAP_SCALES.conjectured(lastGap.after), 3) : '—'}
                label="that gap ÷ ln² p, Cramér’s conjectured size"
                tone="blue"
              />
            </div>

            <div className="max-h-56 overflow-auto rounded-md border">
              <table className="w-full min-w-[420px] text-right font-mono text-xs tabular-nums">
                <thead className="sticky top-0 bg-card font-sans text-muted-foreground">
                  <tr>
                    <th className="px-2 py-1 font-medium">record gap</th>
                    <th className="px-2 py-1 font-medium">after the prime</th>
                    <th className="px-2 py-1 font-medium">÷ ln² p</th>
                    <th className="px-2 py-1 font-medium">÷ (22/25) √p ln p</th>
                  </tr>
                </thead>
                <tbody>
                  {gaps.records.map(({ gap, after }) => (
                    <tr key={after} className="border-t">
                      <td className="px-2 py-0.5">{grouped(gap)}</td>
                      <td className="px-2 py-0.5">{grouped(after)}</td>
                      <td className="px-2 py-0.5">{fixed(gap / GAP_SCALES.conjectured(after), 3)}</td>
                      <td className="px-2 py-0.5">{after > 3 ? fixed(gap / GAP_SCALES.riemann(after), 4) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <DemoCallout>
              Cramér showed in 1920 that the Riemann hypothesis makes the gap after a prime p never longer than a
              constant times √p ln p, and Carneiro, Milinovich and Soundararajan showed in 2019 that the constant
              22/25 will do for every p above 3. Since the hypothesis was proved in November 2026, that is a
              theorem. Before then the best exponent proved was 0.525 (Baker, Harman and Pintz, 2001). The record
              gaps your browser has just found are nowhere near either: they follow ln² p, the size Cramér
              conjectured in 1936, which is still a conjecture. Even proved, the Riemann hypothesis leaves the
              truth about gaps far out of reach.
            </DemoCallout>
            <Legend>
              <Key colour={INK.prime}>record gaps, found by a sieve in this browser</Key>
              <Key colour={INK.open} dashed>
                from the Riemann hypothesis: a theorem since 2026
              </Key>
              <Key colour={INK.proved}>the exponent proved in 2001, without it</Key>
              <Key colour={INK.smooth} dashed>
                Cramér’s conjecture, still open
              </Key>
            </Legend>
            <DemoNote>
              A record gap is one longer than every gap before it. The teal curve is p<sup>0.525</sup> with constant
              1: the theorem says only that there is a prime between x and x + x<sup>0.525</sup> once x is large
              enough, with no explicit starting point, so read it as a slope. Only the gaps after 2, 3 and 7 are
              longer than ln² p.
            </DemoNote>
          </DemoControls>
        </>
      ) : (
        <>
          <div style={{ background: INK.background }}>
            <canvas
              ref={witnessRef}
              className="h-[320px] w-full sm:h-[380px]"
              role="img"
              aria-label={`The largest least Miller–Rabin witness among odd composites up to ${grouped(witnessReached)}, against Bach’s bound of two times the square of the natural logarithm of n`}
            />
          </div>
          <DemoControls>
            {witnesses && !witnesses.done && (
              <Progress fraction={witnessReached / witnessLimit} name="Progress of the scan">
                testing: {grouped(witnessReached)} of {grouped(witnessLimit)}
              </Progress>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <OptionGroup
                options={WITNESS_LIMITS}
                value={witnessLimit}
                onValueChange={setWitnessLimit}
                aria-label="How far to scan"
              />
              <ActionButton onClick={() => setWitnessRun((r) => r + 1)}>Scan again</ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={grouped(witnesses?.composites ?? 0)} label="odd composites tested" tone="amber" />
              <DemoStat value={grouped(tally[2] ?? 0)} label="exposed at once by base 2" tone="amber" />
              <DemoStat
                value={`${grouped(tally[3] ?? 0)} / ${grouped(beyondThree)}`}
                label="fool base 2 but not 3 / fool both 2 and 3"
                tone="rose"
              />
              <DemoStat
                value={lastWitness ? `${lastWitness.witness} of ${grouped(bachBound(lastWitness.n))}` : '—'}
                label={lastWitness ? `largest least witness (at n = ${grouped(lastWitness.n)}) against 2 ln² n there` : 'largest least witness'}
                tone="violet"
              />
            </div>
            <DemoCallout>
              The Miller–Rabin test picks a base a and checks a condition that every prime n passes. An odd composite
              passes for at most a quarter of the bases; a base it fails for is a witness that n is composite. Chosen
              at random, bases make a fast test that is very probably right. Miller (1976) showed that,
              given the generalised Riemann hypothesis, every odd composite has a witness below a constant times ln² n,
              and Bach (1990) that 2 ln² n will do. So trying every base up to there is a proof. This needs the
              hypothesis for Dirichlet L-functions, not only for ζ, and the Lean library of November 2026 proves it for
              them too.{' '}
              {witnesses && witnesses.fooledByTwo.length > 0 && (
                <>
                  In this scan the first composites to fool base 2 are {witnesses.fooledByTwo.slice(0, 6).map(grouped).join(', ')}
                  …; base 3 catches each of them
                  {pastThree
                    ? `, and the first to fool both 2 and 3 is ${grouped(pastThree.n)}, caught by ${pastThree.witness}.`
                    : '. Scan further to meet the first one that fools both.'}
                </>
              )}
            </DemoCallout>
            <Legend>
              <Key colour={INK.prime}>the largest least witness so far, computed here</Key>
              <Key colour={INK.open} dashed>
                Bach’s bound, from the generalised Riemann hypothesis
              </Key>
            </Legend>
            <DemoNote>
              For each odd composite n the scan tries a = 2, 3, 4, … until one exposes it, in exact whole-number
              arithmetic. The vertical axis is logarithmic: the witnesses needed are tiny beside the bound. The
              statement about zeros of L-functions turns a randomised algorithm into a proved deterministic one.
              Long before it was proved, in 2002, Agrawal, Kayal and Saxena found a deterministic polynomial-time primality test by quite
              different means, with no hypothesis at all.
            </DemoNote>
          </DemoControls>
        </>
      )}

      <div className="border-t p-4">
        <div className="mb-2 text-xs font-medium text-muted-foreground">
          A few more theorems that began “assume the hypothesis”, and where each stands now
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          {ONCE_CONDITIONAL.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </DemoFrame>
  );
}
