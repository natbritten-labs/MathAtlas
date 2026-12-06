'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { multiplierRounds, stimulusEffect, type MultiplierSettings } from '@/lib/macroeconomics/fiscal';
import { fmt, intLabel, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * The Keynesian multiplier with every leak in place. A dollar of government
 * spending becomes someone's income; they pay some in tax, spend some on
 * imports, save some, and spend the rest, which becomes someone else's
 * income. A central bank that raises rates against the stimulus adds one
 * more leak; at the zero lower bound it does not.
 */

type Kind = 'spending' | 'transfers' | 'balanced';

export function Multipliers() {
  const [s, setS] = useState<MultiplierSettings>({ mpc: 0.8, tax: 0.2, imports: 0.1, offset: 0.3 });
  const [zlb, setZlb] = useState(false);
  const [kind, setKind] = useState<Kind>('spending');
  const [amount, setAmount] = useState(100);
  const set = (k: keyof MultiplierSettings) => (v: number) => setS((x) => ({ ...x, [k]: v }));
  const eff: MultiplierSettings = { ...s, offset: zlb ? 0 : s.offset };
  const e = stimulusEffect(eff, amount, kind);
  const first = kind === 'spending' ? amount : kind === 'transfers' ? amount * s.mpc : amount * (1 - s.mpc);
  const rounds = useMemo(() => multiplierRounds(eff, first, 15), [eff.mpc, eff.tax, eff.imports, eff.offset, first]); // eslint-disable-line react-hooks/exhaustive-deps
  const cumulative = rounds.reduce<number[]>((acc, x) => [...acc, (acc.at(-1) ?? 0) + x], []);
  const lines = [
    { pts: cumulative.map((v, k) => [k + 1, v] as [number, number]), color: ECON.output, label: 'extra output so far ($bn)', width: 2.4 },
    { pts: rounds.map((v, k) => [k + 1, v] as [number, number]), color: ECON.demand, label: 'this round’s spending', width: 1.4 },
  ];

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[1, 15]}
        yRange={[Math.min(0, ...rounds), Math.max(e.output, first, 1) * 1.45]}
        xLabel="Round of spending"
        yLabel="Billions of dollars"
        xFormat={intLabel}
        recessions={false}
        hLines={[{ y: e.output, color: ECON.counterfactual, label: `total ${fmt(e.output, 0)}` }]}
        hoverLabel={(x) => `round ${Math.round(x)}`}
        digits={1}
        height={280}
        ariaLabel={`A $${amount} billion stimulus raising output by ${fmt(e.output, 0)} billion.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(e.multiplier, 2)} label="multiplier" tone="teal" />
          <DemoStat value={`$${fmt(e.output, 0)}bn`} label="extra output" tone="teal" />
          <DemoStat value={`$${fmt(e.revenue, 0)}bn`} label="comes back as tax revenue" tone="emerald" />
          <DemoStat value={`${signed(e.deficit, 0)}bn`} label="net change in the deficit" tone="rose" />
        </div>
        <DemoCallout>
          {kind === 'balanced'
            ? `Spending $${amount}bn and raising taxes by the same amount still raises output by $${fmt(e.output, 0)}bn: the government spends all of it, while taxpayers would have saved part. With no other leaks this balanced-budget multiplier is exactly 1 (Trygve Haavelmo, 1945).`
            : zlb
              ? `At the zero lower bound the central bank does not lean against the stimulus, so the multiplier rises to ${fmt(e.multiplier, 2)}. This is why many economists, including Christina Romer and Jared Bernstein in January 2009, argued for large fiscal stimulus when interest rates were at zero.`
              : e.multiplier < 1
                ? `The multiplier is only ${fmt(e.multiplier, 2)}: each round leaks into taxes, imports, saving and higher interest rates, so a dollar of ${kind === 'spending' ? 'spending' : 'transfers'} raises output by less than a dollar. Valerie Ramey’s survey of US evidence (Journal of Economic Perspectives, 2019) puts most estimates for spending between 0.6 and 1.`
                : `A multiplier of ${fmt(e.multiplier, 2)}. ${kind === 'transfers' ? 'Transfers start smaller than spending because recipients save part of the first dollar.' : ''} Of the $${amount}bn cost, $${fmt(e.revenue, 0)}bn comes back in taxes on the extra income, so the stimulus never pays for itself unless the multiplier exceeds 1/tax rate = ${fmt(1 / Math.max(0.01, s.tax), 1)}.`}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup
            aria-label="Kind of stimulus"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: 'spending', label: 'Government spending' },
              { value: 'transfers', label: 'Tax cut or transfer' },
              { value: 'balanced', label: 'Tax-financed spending' },
            ]}
          />
          <ToggleButton pressed={zlb} onPressedChange={setZlb}>
            Rates stuck at zero
          </ToggleButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Size of stimulus" value={amount} displayValue={`$${fmt(amount, 0)}bn`} min={0} max={1000} step={10} onValueChange={setAmount} />
          <LabeledSlider label="Marginal propensity to consume" value={s.mpc} displayValue={fmt(s.mpc, 2)} min={0} max={0.95} step={0.01} onValueChange={set('mpc')} tone="teal" />
          <LabeledSlider label="Marginal tax rate" value={s.tax} displayValue={`${fmt(s.tax * 100, 0)}%`} min={0} max={0.6} step={0.01} onValueChange={set('tax')} tone="emerald" />
          <LabeledSlider label="Share spent on imports" value={s.imports} displayValue={`${fmt(s.imports * 100, 0)}%`} min={0} max={0.4} step={0.01} onValueChange={set('imports')} tone="cyan" />
          <LabeledSlider label="Central bank offset" value={s.offset} displayValue={zlb ? 'none (zero bound)' : fmt(s.offset, 2)} min={0} max={1} step={0.01} onValueChange={set('offset')} tone="violet" disabled={zlb} />
        </div>
        <DemoNote>
          Spending multiplier = 1 / (1 − c(1 − t) + m + offset); transfers × c; tax-financed spending × (1 − c). A textbook
          model: it leaves out expectations, supply limits and how the stimulus is financed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
