'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { bestExponentBy, RACE, type RaceId } from '@/lib/diophantine/roth';
import { convergentExponents } from '@/lib/diophantine/approx';
import { numberCF, numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The exponent race. For degree d, each theorem caps the exponent μ for which an algebraic number
 * can have infinitely many p/q with |α − p/q| < q^(−μ). Slide through the years to watch the cap
 * fall from d to 2, and compare with what the convergents of real algebraic numbers achieve.
 */

const D_MAX = 12;
const Y_MAX = 12;

const COLOURS: Record<RaceId, string> = {
  liouville: INK.effective,
  thue: INK.semi,
  siegel: INK.data,
  dyson: INK.ineffective,
  roth: INK.bound,
};

/** An algebraic number of each degree offered, for the measured dots. */
const SAMPLES: { d: number; id: NumberId; label: string }[] = [
  { d: 2, id: 'sqrt2', label: '√2' },
  { d: 3, id: 'cbrt2', label: '∛2' },
  { d: 4, id: 'root4of2', label: '⁴√2' },
];

export function ExponentRace() {
  const [year, setYear] = useState(1844);
  const [d, setD] = useState(3);
  const best = bestExponentBy(year, d);

  // The largest exponent any convergent with 10^20 < q < 10^100 achieves, for √2, ∛2 and ⁴√2.
  const measured = useMemo(
    () =>
      SAMPLES.map((s) => {
        const ex = convergentExponents(numberValue(s.id, 260), numberCF(s.id, 260)).filter((e) => e.log10q > 20 && e.log10q < 100);
        return { ...s, max: ex.length ? Math.max(...ex.map((e) => e.exponent)) : Number.NaN };
      }),
    []
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, D_MAX], [0, Y_MAX], { left: 36, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(2, D_MAX, 6), intTicks(0, Y_MAX, 6), { xLabel: 'degree d of α', yLabel: 'exponent μ' });
      for (const r of RACE) {
        const pts: [number, number][] = [];
        for (let x = 2; x <= D_MAX + 1e-9; x += r.id === 'siegel' ? 1 : 0.1) pts.push([x, r.exponent(x)]);
        const on = r.year <= year;
        drawCurve(ctx, plot, pts, on ? COLOURS[r.id] : 'rgba(148,163,184,0.15)', on ? 2 : 1);
      }
      // the chosen degree
      ctx.strokeStyle = INK.grid;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(d), plot.top);
      ctx.lineTo(plot.x(d), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, plot.x(d), plot.y(best.value), 6, COLOURS[best.entry.id]);
      label(ctx, `${best.value.toFixed(3)}`, plot.x(d) + 9, plot.y(best.value) - 10, COLOURS[best.entry.id]);
      for (const m of measured) if (Number.isFinite(m.max)) disc(ctx, plot.x(m.d), plot.y(m.max), 3.5, INK.convergent);
    },
    [year, d, best, measured]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[290px] w-full rounded" role="img" aria-label="The exponent bounds of Liouville, Thue, Siegel, Dyson and Roth by degree" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={best.value.toFixed(4)} label={`best exponent for degree ${d} by ${year}`} />
          <DemoStat value={best.entry.who} label={`${best.entry.year}, ${best.entry.formula}`} />
          {measured.map((m) => (
            <DemoStat key={m.id} value={Number.isFinite(m.max) ? m.max.toFixed(4) : '—'} label={`${m.label}: largest exponent, q from 10²⁰ to 10¹⁰⁰`} tone="teal" />
          ))}
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="year" min={1844} max={1960} value={year} onValueChange={setYear} />
        <LabeledSlider label="degree d" min={2} max={D_MAX} value={d} onValueChange={setD} />
        <Legend>
          {RACE.map((r) => (
            <Key key={r.id} colour={COLOURS[r.id]}>
              {r.who} {r.year}: {r.formula}
            </Key>
          ))}
          <Key colour={INK.convergent}>measured: convergents of √2, ∛2, ⁴√2</Key>
        </Legend>
        <RaceCallout year={year} d={d} value={best.value} id={best.entry.id} />
        <DemoNote>
          Siegel’s exponent is the minimum of d/(s + 1) + s over whole numbers s, roughly 2√d; it is drawn only at whole d. Liouville’s bound comes
          with an explicit constant; every later one is ineffective (see the Ineffectivity lesson). The teal dots are computed live from α to 260
          certain digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RaceCallout({ year, d, value, id }: { year: number; d: number; value: number; id: RaceId }) {
  if (d === 2) {
    return (
      <DemoCallout>
        For quadratic numbers Liouville’s exponent 2 is already the truth, with an explicit constant: every later theorem agrees with it at d = 2. The
        race is about degree 3 and up. Move the degree slider.
      </DemoCallout>
    );
  }
  if (id === 'liouville') {
    return (
      <DemoCallout>
        In {year}, the best known for degree {d} is Liouville’s exponent {d}. A Thue equation F(x, y) = m of degree {d} makes x/y approximate a root
        to within about y<sup>−{d}</sup>, exactly the size Liouville allows, so his theorem cannot rule out infinitely many solutions. Slide past 1909.
      </DemoCallout>
    );
  }
  if (id === 'roth') {
    return (
      <DemoCallout tone="emerald">
        From 1955 the answer is 2 for every degree, the same as for almost every real number: no algebraic number can be approximated noticeably
        better than a random one. The teal dots agree, sitting just above 2 even out at q = 10¹⁰⁰. What Roth’s proof cannot give is a bound on how
        large the exceptions can be.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="amber">
      By {year}, degree {d} is capped at {value.toFixed(3)}, below Liouville’s {d}.{' '}
      {d >= 3 ? 'Anything below d is enough to prove a Thue equation of degree d has only finitely many solutions, which is what Thue wanted.' : 'For quadratics Liouville’s 2 was already the truth.'}{' '}
      The cap is still far above the measured exponents, which stay near 2.
    </DemoCallout>
  );
}
