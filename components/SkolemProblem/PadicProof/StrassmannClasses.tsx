'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { cn } from '@/lib/utils';
import { exampleById } from '@/lib/skolem/data';
import { type ClassReport, padicAnalysis } from '@/lib/skolem/padic';
import { usablePrimes } from '@/lib/skolem/padic-proof';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';
import { keepPrime, PresetPrimePicker } from './PresetPrimePicker';

/**
 * Strassmann’s theorem on every residue class: the coefficient valuations of each class’s power
 * series, the index N where the smallest valuation last occurs, and the bound N on the zeros in
 * that class, against the zeros an exact search finds (natural and negative).
 */

const STATUS_STYLE: Record<string, string> = {
  closed: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  open: 'border-violet-500/70 bg-violet-500/20 text-violet-700 dark:text-violet-300',
  vanishing: 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  excluded: 'border-border bg-muted text-muted-foreground',
};

function defaultClass(classes: readonly ClassReport[]): number {
  return (classes.find((c) => c.status === 'open') ?? classes.find((c) => c.zeros.length > 0) ?? classes[0])?.r ?? 0;
}

export function StrassmannClasses() {
  const [preset, setPreset] = useState('berstel');
  const rec = useMemo(() => {
    const e = exampleById(preset);
    return makeRecurrence(e.coeffs, e.init);
  }, [preset]);
  const primes = useMemo(() => usablePrimes(rec), [rec]);
  const [pChoice, setP] = useState(3);
  const p = keepPrime(pChoice, primes);
  const analysis = useMemo(() => padicAnalysis(rec, p, { searchTo: 400 }), [rec, p]);
  const [picked, setPicked] = useState<{ key: string; r: number } | null>(null);
  const key = `${preset}/${p}`;
  const classes = analysis?.classes ?? [];
  const r = picked && picked.key === key ? picked.r : defaultClass(classes);
  const cls = classes.find((c) => c.r === r) ?? null;
  const series = cls?.series ?? null;
  const zerosTotal = analysis?.zerosFound.length ?? 0;
  const negatives = analysis?.zerosFound.filter((n) => n < 0) ?? [];
  const openClasses = classes.filter((c) => c.status === 'open');

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!series) {
        label(ctx, 'No series for this class', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const vals = series.valuations;
      const J = vals.length - 1;
      const finite = vals.filter((v): v is number => v !== null);
      const top = Math.max(series.floor, ...finite) + 1;
      const plot = makePlot(width, height, [-0.7, J + 0.7], [0, top], { left: 40, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, intTicks(0, J, 9), intTicks(0, top, 6), { xLabel: 'i, the power of x' });
      const mu = cls?.bound !== null && finite.length ? Math.min(...finite) : null;
      const w = Math.max(3, (plot.width / (J + 2)) * 0.6);
      vals.forEach((v, i) => {
        const known = v !== null;
        const height0 = known ? v : series.floor;
        const isN = cls?.bound === i;
        ctx.fillStyle = !known ? 'rgba(148, 163, 184, 0.18)' : isN ? INK.proved : v === mu ? INK.padic : 'rgba(45, 212, 191, 0.45)';
        // Valuation 0 still gets a sliver so the bar is visible.
        const y = plot.y(Math.max(height0, 0.12));
        ctx.fillRect(plot.x(i) - w / 2, y, w, plot.y(0) - y);
      });
      if (mu !== null) {
        drawCurve(
          ctx,
          plot,
          [
            [-0.7, mu],
            [J + 0.7, mu],
          ],
          INK.padic,
          1.5,
          [5, 4]
        );
        // Top left, where the bars are short: the bars climb with i, so labels at the right or over bar N would collide.
        label(ctx, `smallest valuation ${mu} (dashed)`, plot.left + 6, plot.top + 8, INK.padic, 'left');
      }
      if (cls?.bound !== null && cls?.bound !== undefined) label(ctx, `N = ${cls.bound}, its last index (green bar)`, plot.left + 6, plot.top + 26, INK.proved, 'left');
    },
    [series, cls]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">
            The {analysis?.L ?? '–'} residue classes mod T. Each cell shows Strassmann’s bound for its class; pick one to see its power series.
          </p>
          <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto">
            {classes.map((c) => (
              <button
                key={c.r}
                type="button"
                onClick={() => setPicked({ key, r: c.r })}
                title={`n ≡ ${c.r}: bound ${c.bound ?? '–'}, zeros ${c.zeros.join(', ') || 'none'}`}
                aria-label={`Class ${c.r}`}
                aria-pressed={c.r === r}
                className={cn(
                  'h-7 min-w-[2.25rem] rounded border px-1 font-mono text-[11px] tabular-nums',
                  STATUS_STYLE[c.status],
                  c.r === r && 'ring-2 ring-foreground/70'
                )}
              >
                {c.r}
                <span className="opacity-70">:{c.status === 'vanishing' ? '∞' : (c.bound ?? '?')}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
          <canvas
            ref={ref}
            className="h-[220px] w-full rounded"
            role="img"
            aria-label="Bars giving the p-adic valuation of each coefficient of the chosen class's power series, with the smallest valuation and Strassmann's index N marked"
          />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={cls?.bound ?? '–'} label={`Strassmann’s bound for n ≡ ${r}`} tone="emerald" />
            <DemoStat value={cls ? cls.zeros.join(', ') || 'none' : '–'} label="zeros found in this class" tone="rose" />
            <DemoStat value={analysis?.totalBound ?? '–'} label="sum of the bounds over all classes" tone="teal" />
            <DemoStat value={zerosTotal} label={`zeros found (${negatives.length} negative)`} tone="rose" />
          </div>
        </div>
      </div>
      <DemoControls>
        <PresetPrimePicker preset={preset} onPreset={setPreset} p={p} onPrime={setP} primes={primes} />
        <Legend>
          <Key colour={INK.proved}>class closed: bound = zeros found, and the index N</Key>
          <Key colour={INK.open}>class open: the bound allows more zeros than were found</Key>
          <Key colour={INK.padic}>
            <span>coefficient valuations v<sub>p</sub>(aᵢ), smallest in full colour</span>
          </Key>
          <Key colour="rgba(148, 163, 184, 0.5)">beyond the precision computed (valuation at least that high)</Key>
        </Legend>
        {analysis && (
          <StrassmannCallout
            p={p}
            T={analysis.L}
            certified={analysis.certified}
            totalBound={analysis.totalBound}
            zeros={analysis.zerosFound}
            open={openClasses}
            cls={cls}
          />
        )}
        <DemoNote>
          On the class n ≡ r (mod T) the sequence is f(x) = u(r + Tx) = Σ aᵢxⁱ, a power series whose coefficients tend to 0 p-adically. Strassmann (1928): if the
          smallest valuation among the aᵢ last occurs at i = N, then f has at most N zeros in ℤ<sub>p</sub>. The coefficients are exact BigInt computations from the
          Mahler series of finite differences, truncated where the neglected terms can no longer change them. Zeros found by exact search for n from −200 to 399.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function StrassmannCallout({
  p,
  T,
  certified,
  totalBound,
  zeros,
  open,
  cls,
}: {
  p: number;
  T: number;
  certified: boolean;
  totalBound: number | null;
  zeros: number[];
  open: ClassReport[];
  cls: ClassReport | null;
}) {
  const list = zeros.join(', ');
  if (certified) {
    return (
      <DemoCallout tone="emerald">
        Certified. With p = {p} every class is closed: the {T} bounds add up to {totalBound}, and exactly that many zeros were found ({list}). A function on ℤ
        <sub>p</sub> cannot have more zeros than its bound, natural or negative, so this list is complete. That is a proof, by computation, that the sequence has no
        other zeros at all.
      </DemoCallout>
    );
  }
  const here = cls && cls.status === 'open' ? ` The class n ≡ ${cls.r} allows ${cls.bound} zero${cls.bound === 1 ? '' : 's'} and holds ${cls.zeros.length}.` : '';
  return (
    <DemoCallout tone="violet">
      Not certified with p = {p}: the bounds add up to {totalBound ?? 'more than the precision can tell'}, but only {zeros.length} zeros were found ({list || 'none'}).
      {open.length} class{open.length === 1 ? '' : 'es'} {open.length === 1 ? 'allows' : 'allow'} more zeros than were found.{here} Strassmann counts zeros in ℤ
      <sub>p</sub>, and some p-adic zeros are not integers at all. The bound says how many, never which. Try another prime: some give an exact match.
    </DemoCallout>
  );
}
