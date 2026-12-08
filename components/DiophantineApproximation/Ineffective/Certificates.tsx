'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { convergentExponents } from '@/lib/diophantine/approx';
import { measureExponentCap } from '@/lib/diophantine/effective';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';
import { CBRT2_MEASURES } from '@/lib/diophantine/thue';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { tenTo } from './format';

/**
 * Effective against ineffective, for ∛2. An explicit measure |∛2 − p/q| > c·q^(−κ) caps the
 * exponent of every fraction at κ − log c / log q, a curve no convergent can cross. Roth’s
 * theorem gives the better exponent 2 + ε, but only beyond a point nobody can name.
 */

const DIGITS = 800;
type Choice = number | 'roth';

export function Certificates() {
  const [choice, setChoice] = useState<Choice>(CBRT2_MEASURES.length - 1);
  const [eps, setEps] = useState(0.1);
  const [xMax, setXMax] = useState(30);
  const exps = useMemo(() => convergentExponents(numberValue('cbrt2', DIGITS), numberCF('cbrt2', DIGITS)), []);
  const shown = exps.filter((e) => e.log10q <= xMax);
  const yMax = 3.4;

  const measure = choice === 'roth' ? null : CBRT2_MEASURES[choice];
  // The convergent that comes closest to the chosen cap, and how close.
  const closest = useMemo(() => {
    if (!measure) return null;
    let best = { gap: Infinity, log10q: 0, exponent: 0 };
    for (const e of exps) {
      const gap = measureExponentCap(measure.c, measure.kappa, e.log10q) - e.exponent;
      if (gap < best.gap) best = { gap, log10q: e.log10q, exponent: e.exponent };
    }
    return best;
  }, [exps, measure]);
  const rothBeaters = exps.filter((e) => e.exponent > 2 + eps);
  const lastBeater = rothBeaters.length ? rothBeaters[rothBeaters.length - 1] : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, xMax], [2, yMax], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, xMax, 5), [2, 2.4, 2.8, 3.2], { xLabel: 'log₁₀ q', fmtY: (v) => v.toFixed(1) });
      const steps = 240;
      CBRT2_MEASURES.forEach((m, i) => {
        const pts: [number, number][] = [];
        for (let k = 1; k <= steps; k++) {
          const lq = (xMax * k) / steps;
          pts.push([lq, Math.min(yMax + 1, measureExponentCap(m.c, m.kappa, lq))]);
        }
        const active = choice === i;
        drawCurve(ctx, plot, pts, active ? INK.effective : 'rgba(52, 211, 153, 0.28)', active ? 2.5 : 1.2);
      });
      drawCurve(ctx, plot, [[0, 2 + eps], [xMax, 2 + eps]], choice === 'roth' ? INK.ineffective : 'rgba(167, 139, 250, 0.4)', choice === 'roth' ? 2.5 : 1.2, [6, 4]);
      for (const e of shown) {
        const beat = choice === 'roth' && e.exponent > 2 + eps;
        disc(ctx, plot.x(e.log10q), plot.y(Math.min(yMax, e.exponent)), beat ? 3.5 : 2.4, beat ? INK.ineffective : INK.convergent);
      }
      if (measure) {
        const cap = measureExponentCap(measure.c, measure.kappa, xMax);
        if (cap < yMax) label(ctx, `${measure.who} ${measure.year}`, plot.left + plot.width - 4, plot.y(cap) - 10, INK.effective, 'right');
      } else {
        label(ctx, `2 + ε, past an unknown q`, plot.left + plot.width - 4, plot.y(2 + eps) - 10, INK.ineffective, 'right');
      }
    },
    [shown, choice, eps, xMax, measure]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="The exponent achieved by each convergent of the cube root of 2, under the curves allowed by explicit irrationality measures and Roth's line"
        />
        <div className="grid grid-cols-2 content-start gap-3">
          {measure ? (
            <>
              <DemoStat value={measure.kappa} label={`κ, ${measure.who} (${measure.year})`} tone="emerald" />
              <DemoStat value={measure.c} label="explicit constant c" tone="emerald" />
              <DemoStat value={closest ? closest.gap.toFixed(3) : '–'} label="closest any convergent comes to the cap" />
              <DemoStat value={closest ? tenTo(closest.log10q, 1) : '–'} label="at q ≈" />
            </>
          ) : (
            <>
              <DemoStat value={(2 + eps).toFixed(2)} label="Roth’s exponent 2 + ε" tone="violet" />
              <DemoStat value="unknown" label="constant, and where it starts" tone="violet" />
              <DemoStat value={rothBeaters.length} label={`convergents above 2 + ε, q < ${tenTo(exps[exps.length - 1].log10q)}`} />
              <DemoStat value={lastBeater ? tenTo(lastBeater.log10q, 1) : '–'} label="the last of them" />
            </>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Choice>
          aria-label="certificate"
          value={choice}
          onValueChange={setChoice}
          options={[
            ...CBRT2_MEASURES.map((m, i) => ({ value: i as Choice, label: `${m.who} ${m.year}`, tone: 'emerald' as const })),
            { value: 'roth' as Choice, label: 'Roth 1955', tone: 'violet' as const },
          ]}
        />
        {choice === 'roth' && <LabeledSlider label="ε" min={0.02} max={0.5} step={0.01} value={eps} displayValue={eps.toFixed(2)} onValueChange={setEps} />}
        <LabeledSlider label="show q up to 10^x" min={3} max={300} step={1} value={xMax} displayValue={tenTo(xMax)} onValueChange={setXMax} />
        <Legend>
          <Key colour={INK.convergent}>convergents of ∛2</Key>
          <Key colour={INK.effective}>an explicit measure: no fraction crosses it</Key>
          <Key colour={INK.ineffective} dashed>
            Roth: true beyond some q nobody knows
          </Key>
        </Legend>
        <CertificateCallout measure={measure} closest={closest} eps={eps} beaters={rothBeaters.length} />
        <DemoNote>
          The cap at q is κ − log₁₀ c / log₁₀ q, from |∛2 − p/q| &gt; c·q<sup>−κ</sup>. Only convergents are drawn, since any fraction that comes within 1/(2q²) of ∛2 is
          one. Sources: Baker, Quart. J. Math. 15 (1964); Easton (1986); Bennett, J. Austral. Math. Soc. 62 (1997); Voutier, J. Théor. Nombres Bordeaux 19 (2007).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CertificateCallout({
  measure,
  closest,
  eps,
  beaters,
}: {
  measure: (typeof CBRT2_MEASURES)[number] | null;
  closest: { gap: number; log10q: number } | null;
  eps: number;
  beaters: number;
}) {
  if (!measure) {
    return (
      <DemoCallout tone="violet">
        Roth’s line at {(2 + eps).toFixed(2)} is far lower than any certificate, and {beaters} convergent{beaters === 1 ? '' : 's'} in the computed range rise
        above it. Roth says only finitely many ever do. But the theorem comes with no constant and no starting point, so this line certifies nothing about any
        particular fraction: it cannot tell you that the last violet point is the last one.
      </DemoCallout>
    );
  }
  if (measure.kappa >= 3) {
    return (
      <DemoCallout tone="emerald">
        Liouville’s bound holds for every q and is trivial to prove, but its exponent is 3, the degree of ∛2. That is too weak to say anything about x³ − 2y³ = m:
        see Thue Equations.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {measure.who}’s measure holds for every q, with an explicit constant: no convergent crosses the green curve, and the closest comes within {closest?.gap.toFixed(3)}{' '}
      of it. Its exponent {measure.kappa} is worse than Roth’s, but it is effective, which is what solving an equation needs. Try Liouville for contrast.
    </DemoCallout>
  );
}
