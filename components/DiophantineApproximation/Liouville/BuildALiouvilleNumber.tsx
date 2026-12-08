'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { digitsOf, GROWTHS, truncations, type Growth } from '@/lib/diophantine/liouville';
import { INK, disc, drawAxes, drawCurve, intTicks, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Build a number Σ b^(−g(k)) by choosing how fast the gaps between its 1s grow. The exponent each
 * truncation achieves is about g(k+1)/g(k): unbounded for k! (a Liouville number), 3 for 3^k (beyond
 * Liouville’s reach for cubics, but enough for Roth), 2 for 2^k and less for k².
 */

const ORDER: readonly Growth[] = ['factorial', 'cubic-exp', 'double', 'square'];
const COUNT = 8;
const Y_MAX = 9;

export function BuildALiouvilleNumber() {
  const [growth, setGrowth] = useState<Growth>('cubic-exp');
  const [base, setBase] = useState(2);
  const rows = useMemo(() => truncations(growth, base, COUNT), [growth, base]);
  const digits = useMemo(() => digitsOf(growth, 90), [growth]);
  const last = rows[rows.length - 1];
  const limit = last ? last.exponent : Number.NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, COUNT + 0.5], [0, Y_MAX], { left: 36, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, intTicks(1, COUNT, 8), intTicks(0, Y_MAX, 5), { xLabel: 'truncation k', yLabel: 'exponent' });
      drawCurve(ctx, plot, [[0.5, 2], [COUNT + 0.5, 2]], INK.bound, 1.5, [6, 4]);
      label(ctx, '2: Roth', plot.left + plot.width - 4, plot.y(2) - 10, INK.bound, 'right');
      const pts = rows.map((r) => [r.k, Math.min(r.exponent, Y_MAX)] as [number, number]);
      drawCurve(ctx, plot, pts, INK.convergentSoft, 1.5);
      for (const r of rows) disc(ctx, plot.x(r.k), plot.y(Math.min(r.exponent, Y_MAX)), 4, r.exponent > 2 + 1e-6 ? INK.convergent : INK.muted);
    },
    [rows]
  );

  return (
    <DemoFrame>
      <div className="px-4 pt-4">
        <div className="break-all rounded bg-black/30 p-2 font-mono text-xs leading-relaxed">
          0.
          {digits.split('').map((c, i) => (
            <span key={i} className={c === '1' ? 'font-bold text-teal-300' : 'text-foreground/40'}>
              {c}
            </span>
          ))}
          … <span className="text-muted-foreground">in base {base}</span>
        </div>
      </div>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[240px] w-full rounded" role="img" aria-label="Exponent of each truncation" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`Σ ${base}^(−${GROWTHS[growth].label})`} label="the number" />
          <DemoStat value={Number.isFinite(limit) ? limit.toFixed(4) : '—'} label={`exponent at k = ${last?.k ?? 0}`} />
          <DemoStat value={verdict(growth).short} label="what the truncations prove" tone={growth === 'factorial' || growth === 'cubic-exp' ? 'emerald' : 'amber'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="where the 1s go"
          value={growth}
          onValueChange={setGrowth}
          options={ORDER.map((g) => ({ value: g, label: `1s at ${GROWTHS[g].label}` }))}
        />
        <LabeledSlider label="base b" min={2} max={10} value={base} onValueChange={setBase} />
        <Legend>
          <Key colour={INK.convergent}>exponent above 2</Key>
          <Key colour={INK.muted}>exponent 2 or less</Key>
          <Key colour={INK.bound} dashed>
            Roth’s threshold
          </Key>
        </Legend>
        <DemoCallout tone={growth === 'factorial' || growth === 'cubic-exp' ? 'emerald' : 'amber'}>{verdict(growth).long}</DemoCallout>
        <DemoNote>
          The k-th truncation is p/q with q = b<sup>g(k)</sup>; the first digit it gets wrong is at place g(k + 1), so |α − p/q| ≈ b<sup>−g(k+1)</sup> and the exponent is
          about g(k + 1)/g(k), whatever the base. The digits shown are the first 90 places.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function verdict(g: Growth): { short: string; long: string } {
  switch (g) {
    case 'factorial':
      return {
        short: 'transcendental',
        long: 'The gaps grow factorially and the exponents grow without bound: a Liouville number. Liouville’s 1844 theorem alone proves it is transcendental, in every base.',
      };
    case 'cubic-exp':
      return {
        short: 'transcendental (Roth)',
        long: 'Each truncation achieves exponent 3. Liouville’s theorem only rules out degrees 1 and 2, since a cubic is allowed exponent 3. Roth’s theorem allows no algebraic number any exponent above 2, so this number is transcendental too, but it took until 1955 to know it this way.',
      };
    case 'double':
      return {
        short: 'nothing',
        long: 'Exponent 2 is what every irrational number gets from its convergents, so these truncations prove nothing. The number is in fact transcendental, but that needed other methods (Kempner in 1916 for base 2, Mahler in 1929 for every base).',
      };
    default:
      return {
        short: 'nothing',
        long: 'The exponents fall towards 1: the gaps grow too slowly, and these truncations are worse than the convergents of any irrational number. Approximation by them says nothing about this number.',
      };
  }
}
