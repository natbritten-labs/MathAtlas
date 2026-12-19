'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fitLine, GLUEBALLS_BY_N, GLUEBALLS_LARGE_N, type Channel } from '@/lib/yang-mills/data';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';

const CHANNELS: { value: Channel; label: string; color: string }[] = [
  { value: '0++', label: '0^(++)', color: C.gauge },
  { value: '2++', label: '2^(++)', color: C.data },
  { value: '0-+', label: '0^(−+)', color: C.matter },
  { value: '0++*', label: '0^(++) excited', color: C.alert },
  { value: '2-+', label: '2^(−+)', color: C.sampled },
  { value: '1+-', label: '1^(+−)', color: C.open },
];

/** Glueball masses for eight gauge groups against 1/N², with a live extrapolation to infinitely many colours. */
export function ManyColours() {
  const [channel, setChannel] = useState<Channel>('0++');
  const [from, setFrom] = useState(3);
  const all = GLUEBALLS_BY_N.filter((g) => g.masses[channel]).map((g) => ({ n: g.n, x: 1 / g.n ** 2, y: g.masses[channel]! }));
  const used = all.filter((p) => p.n >= from);
  const fit = fitLine(used)!;
  const paper = GLUEBALLS_LARGE_N[channel];
  const su2 = all.find((p) => p.n === 2);
  const three = all.find((p) => p.n === 3)!;

  return (
    <DemoFrame>
      <Chart
        label="Glueball masses against one over N squared"
        x={[-0.006, 0.262]}
        y={[2.5, 7.5]}
        xLabel="1/N²"
        yLabel="mass ÷ √σ"
        height={350}
        xTicks={[0, 1 / 25, 1 / 9, 1 / 4]}
        formatX={(v) => (v === 0 ? 'N = ∞' : `N = ${Math.round(1 / Math.sqrt(v))}`)}
        series={[
          ...CHANNELS.filter((c) => c.value !== channel).map((c) => ({ kind: 'dots' as const, color: c.color, opacity: 0.28, points: GLUEBALLS_BY_N.filter((g) => g.masses[c.value]).map((g) => [1 / g.n ** 2, g.masses[c.value]![0]] as const) })),
          { kind: 'line', color: C.exact, name: 'fit in 1/N²', points: [[0, fit.intercept[0]], [0.262, fit.intercept[0] + 0.262 * fit.slope]] },
          { kind: 'dots', color: CHANNELS.find((c) => c.value === channel)!.color, name: `${CHANNELS.find((c) => c.value === channel)!.label} glueball`, points: all.map((p) => [p.x, p.y[0]]), errors: all.map((p) => p.y[1]), width: 4.5 },
          { kind: 'dots', color: C.exact, name: 'infinitely many colours', points: [[0, fit.intercept[0]]], errors: [fit.intercept[1]], width: 5, hollow: true },
        ]}
      />
      <DemoControls>
        <OptionGroup aria-label="Glueball" options={CHANNELS.map(({ value, label }) => ({ value, label }))} value={channel} onValueChange={setChannel} itemClassName="text-base" />
        <LabeledSlider label="Fit the groups from SU(N) upwards, N =" value={from} displayValue={`${from}`} min={2} max={6} step={1} onValueChange={setFrom} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={fit.intercept[0].toFixed(3)} label={`your limit, ± ${fit.intercept[1].toFixed(3)}`} tone="emerald" />
          <DemoStat value={paper ? paper[0].toFixed(3) : '–'} label={paper ? `the paper’s, ± ${paper[1].toFixed(3)}` : 'limit not copied here'} tone="amber" />
          <DemoStat value={`${fit.chi2.toFixed(1)} / ${fit.dof}`} label="χ² and degrees of freedom" tone="violet" />
        </div>
        <DemoCallout>
          <strong>Every group tried has a gap.</strong> The {CHANNELS.find((c) => c.value === channel)!.label} mass changes by {Math.abs(100 * (three.y[0] / fit.intercept[0] - 1)).toFixed(0)}% between three colours and the limit{su2 ? `, and by ${Math.abs(100 * (su2.y[0] / fit.intercept[0] - 1)).toFixed(0)}% from two` : ''}. Gerard ’t Hooft argued in 1974 that SU(N) simplifies as N grows, with corrections in powers of 1/N².
          {fit.chi2 / fit.dof > 2.5 && ' These points do not lie on a straight line within their errors, so the fit should not be taken too seriously.'}
        </DemoCallout>
        <DemoNote>Data: continuum limits for N = 2 to 12 from Athenodorou and Teper, arXiv:2106.00364 (2021), Tables 34 and 35. The Millennium problem asks for a gap for every compact simple group.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
