'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { trinity, type Regime, type TrinitySettings } from '@/lib/macroeconomics/open';
import { fmt, signed } from '../shared/chart';

/**
 * Robert Mundell's impossible trinity: a country cannot have a fixed
 * exchange rate, free capital flows and its own monetary policy all at
 * once. The anchor country (think the US) raises rates. Choose which pair
 * to keep and see which corner gives way.
 */

const CORNERS = [
  { key: 'exchange rate', label: 'Fixed exchange rate', x: 150, y: 24 },
  { key: 'capital mobility', label: 'Free capital flows', x: 24, y: 236 },
  { key: 'monetary independence', label: 'Own monetary policy', x: 276, y: 236 },
] as const;
const KEEPS: Record<Regime, string[]> = {
  float: ['capital mobility', 'monetary independence'],
  peg: ['exchange rate', 'capital mobility'],
  controls: ['exchange rate', 'monetary independence'],
};
const EXAMPLES: Record<Regime, string> = {
  float: 'the US, the euro area, Japan, the UK since 1992',
  peg: 'Hong Kong since 1983, Denmark, the euro area’s members with one another',
  controls: 'China; Bretton Woods, 1944–71',
};

export function Trinity() {
  const [s, setS] = useState<TrinitySettings>({ regime: 'peg', foreignRise: 3, homeRateChange: 0, reserves: 12, controls: 0.7 });
  const set = (k: keyof TrinitySettings) => (v: number | Regime) => setS((x) => ({ ...x, [k]: v }));
  const o = trinity(s);
  const keeps = KEEPS[s.regime];

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 items-center md:grid-cols-[300px_1fr]">
        <svg viewBox="0 0 300 260" className="mx-auto block w-full max-w-[300px] p-3" role="img" aria-label={`Impossible trinity: ${o.gaveWay} gave way.`}>
          <polygon points="150,40 40,220 260,220" fill="rgba(56,189,248,0.06)" stroke="rgba(148,163,184,0.5)" strokeWidth="1.5" />
          {(() => {
            const [a, b] = keeps.map((k) => CORNERS.find((c) => c.key === k)!);
            const pt = (c: (typeof CORNERS)[number]) => (c.key === 'exchange rate' ? [150, 40] : c.key === 'capital mobility' ? [40, 220] : [260, 220]);
            const [x1, y1] = pt(a);
            const [x2, y2] = pt(b);
            return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ECON.money} strokeWidth="5" strokeLinecap="round" />;
          })()}
          {CORNERS.map((c) => {
            const [cx, cy] = c.key === 'exchange rate' ? [150, 40] : c.key === 'capital mobility' ? [40, 220] : [260, 220];
            const broke = o.gaveWay === c.key;
            const kept = keeps.includes(c.key) && !broke;
            return (
              <g key={c.key}>
                <circle cx={cx} cy={cy} r={9} fill={broke ? ECON.inflation : kept ? ECON.money : 'rgba(148,163,184,0.5)'} />
                <text x={c.x} y={c.key === 'exchange rate' ? c.y : c.y + 14} textAnchor={c.key === 'capital mobility' ? 'start' : c.key === 'exchange rate' ? 'middle' : 'end'} fontSize="12" fill={broke ? ECON.inflation : ECON.text}>
                  {c.label}
                  {broke ? ' ✕' : ''}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="grid grid-cols-2 gap-3 p-4">
          <DemoStat value={`${signed(o.homeRate, 2)} pts`} label="home interest rate" tone="violet" />
          <DemoStat value={`${signed(o.depreciation, 1)}%`} label="home currency falls" tone="cyan" alarming={o.pegBroken} />
          <DemoStat value={`${fmt(o.reservesLost, 1)} months`} label="reserves spent (of imports)" tone="amber" alarming={o.pegBroken} />
          <DemoStat value={`${signed(o.output, 1)}%`} label="effect on output" tone="teal" alarming={o.output < -1} />
        </div>
      </div>
      <DemoControls>
        <DemoCallout>
          {s.regime === 'peg'
            ? `With a fixed rate and open capital markets, money flows to wherever interest is higher, so the home central bank must match the anchor’s ${fmt(s.foreignRise, 1)}-point rise or lose the peg. It gives up monetary independence: output falls ${fmt(-o.output, 1)}% whether or not the home economy needed tighter money. Hong Kong has imported US rates this way since 1983.`
            : s.regime === 'float'
              ? `A floating currency lets the central bank choose its own rate. ${s.homeRateChange < s.foreignRise ? `Holding back while the anchor tightens, the home currency falls ${fmt(o.depreciation, 1)}%, which makes imports dearer but helps exporters.` : 'Matching or exceeding the anchor keeps the currency steady or stronger, at the cost of tighter money at home.'}`
              : o.pegBroken
                ? `The controls leak: ${fmt((1 - s.controls) * 100, 0)}% of the outflow gets through, draining more than the ${fmt(s.reserves, 0)} months of reserves available, and the peg breaks with a ${fmt(o.depreciation, 1)}% devaluation. Britain, without capital controls, gave up its peg within a day of the final attack on 16 September 1992.`
                : `Capital controls block most of the outflow, so the central bank can keep its own rate and its peg, spending ${fmt(o.reservesLost, 1)} months of reserves on the leakage. The price is closed capital markets. China has run this way for decades.`}{' '}
          Examples of this pair: {EXAMPLES[s.regime]}.
        </DemoCallout>
        <OptionGroup
          aria-label="Which two to keep"
          value={s.regime}
          onValueChange={set('regime')}
          options={[
            { value: 'peg', label: 'Peg + open capital' },
            { value: 'float', label: 'Float + own policy' },
            { value: 'controls', label: 'Peg + own policy (controls)' },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Anchor country raises rates by" value={s.foreignRise} displayValue={`${fmt(s.foreignRise, 2)} pts`} min={-3} max={8} step={0.25} onValueChange={set('foreignRise')} tone="violet" />
          <LabeledSlider label="Home central bank changes its rate by" value={s.homeRateChange} displayValue={`${signed(s.homeRateChange, 2)} pts`} min={-3} max={8} step={0.25} onValueChange={set('homeRateChange')} tone="violet" disabled={s.regime === 'peg'} />
          <LabeledSlider label="Reserves (months of imports)" value={s.reserves} displayValue={fmt(s.reserves, 0)} min={0} max={30} step={1} onValueChange={set('reserves')} tone="amber" disabled={s.regime !== 'controls'} />
          <LabeledSlider label="Strength of capital controls" value={s.controls} displayValue={`${fmt(s.controls * 100, 0)}%`} min={0} max={1} step={0.05} onValueChange={set('controls')} tone="rose" disabled={s.regime !== 'controls'} />
        </div>
        <DemoNote>
          Stylised: each point of interest gap left open pushes a floating currency down 4%, or drains 6 months of reserves a year from
          a defended peg (less what controls block). Output falls 0.5% per point of higher rates and rises 0.1% per 1% of
          depreciation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
