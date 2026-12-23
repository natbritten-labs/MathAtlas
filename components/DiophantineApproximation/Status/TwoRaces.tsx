'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { bestExponentAt, TIMELINE } from '@/lib/diophantine/status';
import { CBRT2_MEASURES } from '@/lib/diophantine/thue';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Two races for ∛2, drawn over time. Violet: the best exponent μ for which |∛2 − p/q| < q^(−μ) is
 * known to have only finitely many solutions, by any proof. Emerald: the best exponent with an
 * explicit constant valid for every q, so that the exceptions can actually be listed. The violet
 * curve reached 2 in 1955; the emerald one, the published record, has stood above 2.43 since 2007.
 * The sky point is the effective Roth theorem proved in Lean in December 2026, not yet refereed.
 */

const Y0 = 1840;
const Y1 = 2030;
/** Liouville’s theorem: where both curves start. */
const START = 1844;

function effectiveAt(year: number): { mu: number; who: string; c: number } {
  let best = { mu: 3, who: 'Liouville', c: CBRT2_MEASURES[0].c };
  for (const m of CBRT2_MEASURES) if (m.year <= year && m.kappa < best.mu) best = { mu: m.kappa, who: m.who, c: m.c };
  return best;
}

function stepCurve(f: (y: number) => number): [number, number][] {
  const pts: [number, number][] = [];
  let prev = f(START);
  pts.push([START, prev]);
  for (let y = START + 1; y <= Y1; y++) {
    const v = f(y);
    if (v !== prev) {
      pts.push([y, prev], [y, v]);
      prev = v;
    }
  }
  pts.push([Y1, prev]);
  return pts;
}

const INEFFECTIVE = stepCurve((y) => bestExponentAt(3, y).mu);
const EFFECTIVE = stepCurve((y) => effectiveAt(y).mu);

export function TwoRaces() {
  const [year, setYear] = useState(2026);
  const any = bestExponentAt(3, year);
  const eff = effectiveAt(year);
  const events = TIMELINE.filter((e) => e.year <= year);
  const latest = events[events.length - 1];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [Y0, Y1], [1.8, 3.15], { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [1850, 1900, 1950, 2000], [2, 2.5, 3], { xLabel: 'year', fmtY: (v) => v.toFixed(1) });
      // the year cursor
      ctx.save();
      ctx.strokeStyle = INK.dim;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(year), plot.top);
      ctx.lineTo(plot.x(year), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      drawCurve(ctx, plot, [...INEFFECTIVE.filter(([x]) => x <= year), [year, any.mu]], INK.ineffective, 2.5);
      drawCurve(ctx, plot, [...EFFECTIVE.filter(([x]) => x <= year), [year, eff.mu]], INK.effective, 2.5);
      if (year >= 2026) {
        disc(ctx, plot.x(2026), plot.y(2), 5, INK.claim);
        label(ctx, 'Lean proof, 2026', plot.x(2026) - 8, plot.y(2) + 14, INK.claim, 'right');
      }
      // labels on the steps that have happened
      for (const m of CBRT2_MEASURES.slice(1)) {
        if (m.year > year) continue;
        disc(ctx, plot.x(m.year), plot.y(m.kappa), 3, INK.effective);
      }
      const side = year > 1990 ? -4 : 4;
      const align = year > 1990 ? 'right' : 'left';
      label(ctx, `${eff.mu}`, plot.x(year) + side, plot.y(eff.mu) - 9, INK.effective, align);
      if (year < 2026 || any.mu > 2) label(ctx, any.mu === 2 ? '2 + ε' : any.mu.toFixed(3), plot.x(year) + side, plot.y(any.mu) + 10, INK.ineffective, align);
    },
    [year]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Best known exponents for the cube root of 2 over time" />
        <div className="grid grid-cols-2 content-start gap-3 lg:grid-cols-1">
          <DemoStat value={any.mu === 2 ? '2 + ε' : any.mu.toFixed(3)} label={`finitely many exceptions (${any.who})`} tone="violet" />
          <DemoStat value={eff.mu} label={`explicit for every q (${eff.who})`} tone="emerald" />
          <div className="col-span-2 text-xs text-muted-foreground lg:col-span-1">
            {latest ? (
              <>
                <span className="font-semibold text-foreground">
                  {latest.year}, {latest.who}:
                </span>{' '}
                {latest.what}
              </>
            ) : null}
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="year" min={START} max={Y1 - 4} value={year} onValueChange={(v) => setYear(Math.round(v))} />
        <Legend>
          <Key colour={INK.ineffective}>best exponent by any proof</Key>
          <Key colour={INK.effective}>best exponent with an explicit constant</Key>
          <Key colour={INK.claim}>effective 2 + ε: Lean proof, not yet refereed</Key>
        </Legend>
        <RaceCallout year={year} any={any.mu} eff={eff.mu} />
        <DemoNote>
          Exponents for ∛2. By any proof: Liouville (1844), Thue (1909), Siegel (1921; no gain at degree 3), Dyson and Gelfond (1947), Roth (1955). With
          explicit constants valid for every q: Baker (1964), Easton (Math. Comp., 1986), Bennett (J. Austral. Math. Soc., 1997), Voutier (J. Théor. Nombres
          Bordeaux, 2007).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RaceCallout({ year, any, eff }: { year: number; any: number; eff: number }) {
  if (year < 1909) {
    return (
      <DemoCallout tone="emerald">
        In {year} the two curves are one: Liouville’s exponent 3 comes with an explicit constant, so everything known is effective. It is also too weak to
        say anything about x³ − 2y³ = m.
      </DemoCallout>
    );
  }
  if (year < 1964) {
    return (
      <DemoCallout tone="violet">
        By {year} the exponent is down to {any === 2 ? '2 + ε' : any.toFixed(3)}, but every improvement since Liouville is ineffective: it proves the
        exceptions are finite without saying how large they can be. The emerald curve has not moved for {year - 1844} years.
      </DemoCallout>
    );
  }
  if (year < 2026) {
    return (
      <DemoCallout tone="emerald">
        Special methods for ∛2 give an explicit exponent of {eff} by {year}, enough to solve x³ − 2y³ = m completely. The gap between {eff} and Roth’s 2 is
        the gap between what can be computed and what is only known to exist.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="cyan">
      The sky point is the effective Roth theorem of December 2026: exponent 2 + ε with an explicit threshold, for every algebraic number. If it stands, it
      closes the gap. Lean has checked the proof and mathematicians have not yet refereed it, so the emerald curve, the published record, stays at {eff}. The
      threshold is far too large to search, so for solving x³ − 2y³ = m the older bounds are still the ones to use.
    </DemoCallout>
  );
}
