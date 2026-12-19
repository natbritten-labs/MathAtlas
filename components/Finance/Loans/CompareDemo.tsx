'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { amortise, monthlyPayment, rateWithFee, totalInterest } from '@/lib/finance/time-value';
import { Plot } from '../shared/Plot';
import { RateSlider } from '../shared/controls';
import { money, moneyTick, pct, yearsMonths } from '../shared/format';
import { FIN } from '../shared/palette';

const PRINCIPAL = 200000;

interface Offer {
  rate: number;
  years: number;
  fee: number;
}

const PRESETS: { name: string; offers: [Offer, Offer] }[] = [
  { name: 'A fee for a lower rate', offers: [{ rate: 0.06, years: 30, fee: 0 }, { rate: 0.055, years: 30, fee: 6000 }] },
  { name: 'Half the term', offers: [{ rate: 0.06, years: 30, fee: 0 }, { rate: 0.06, years: 15, fee: 0 }] },
  { name: 'One point on the rate', offers: [{ rate: 0.05, years: 30, fee: 0 }, { rate: 0.06, years: 30, fee: 0 }] },
];

function price(o: Offer) {
  const months = o.years * 12;
  const schedule = amortise(PRINCIPAL, o.rate, months);
  let cost = o.fee;
  const path: [number, number][] = [[0, cost], ...schedule.map((m, i) => [(i + 1) / 12, (cost += m.interest)] as [number, number])];
  return { payment: monthlyPayment(PRINCIPAL, o.rate, months), interest: totalInterest(schedule), apr: rateWithFee(PRINCIPAL, o.rate, months, o.fee), path, months };
}

/** Two loan offers side by side, and what each has cost if you clear it after any number of years. */
export function CompareDemo() {
  const [offers, setOffers] = useState(PRESETS[0].offers);
  const [a, b] = useMemo(() => offers.map(price), [offers]);
  const change = (i: number, patch: Partial<Offer>) => setOffers((os) => os.map((o, j) => (j === i ? { ...o, ...patch } : o)) as [Offer, Offer]);
  const costAt = (p: typeof a, m: number) => p.path[Math.min(m, p.months)][1];
  // Where the cheaper offer changes hands, if it does.
  let swap: number | null = null;
  const first = Math.sign(costAt(a, 1) - costAt(b, 1));
  for (let m = 2; m <= Math.max(a.months, b.months) && first !== 0; m++) {
    if (Math.sign(costAt(a, m) - costAt(b, m)) === -first) {
      swap = m;
      break;
    }
  }
  const end = Math.max(...offers.map((o) => o.years));
  const top = Math.max(a.interest + offers[0].fee, b.interest + offers[1].fee, 1000);
  const totals = [a.interest + offers[0].fee, b.interest + offers[1].fee];
  const cheap = totals[0] <= totals[1] ? 'A' : 'B';
  const hold = (p: typeof a) => (p.months < end * 12 ? [...p.path, [end, p.path[p.months][1]] as [number, number]] : p.path);

  return (
    <DemoFrame>
      <Plot
        label={`Interest and fees paid so far on two loans of ${money(PRINCIPAL)}. Over the full terms, A costs ${money(totals[0])} and B costs ${money(totals[1])}.`}
        x={[0, end]}
        y={[0, top * 1.08]}
        xLabel="Years since borrowing"
        yLabel="Interest and fees so far"
        fy={moneyTick}
        readX={(v) => `year ${v.toFixed(1)}`}
        readY={(v) => money(v)}
        lines={[
          { pts: hold(a), color: FIN.bond, label: 'offer A', width: 2.6 },
          { pts: hold(b), color: FIN.pink, label: 'offer B', width: 2.6 },
        ]}
        points={swap ? [{ x: swap / 12, y: costAt(a, swap), color: FIN.model, label: yearsMonths(swap) }] : []}
      />
      <DemoControls>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-right font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-sans font-normal">Offer</th>
                <th className="font-sans font-normal">A month</th>
                <th className="font-sans font-normal">Interest + fee</th>
                <th className="font-sans font-normal">Rate with fee</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {[a, b].map((p, i) => (
                <tr key={i} className="border-t">
                  <td className="py-1.5 text-left font-sans" style={{ color: 'inherit' }}>
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: i ? FIN.pink : FIN.bond }} />
                    {i ? 'B' : 'A'}
                  </td>
                  <td>{money(p.payment)}</td>
                  <td>{money(totals[i])}</td>
                  <td>{pct(p.apr, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {swap ? (
            <>
              The cheaper offer depends on how long you keep the loan. Clear it, by moving house or refinancing, before {yearsMonths(swap)} and {first < 0 ? 'A' : 'B'} has cost less; after that, {first < 0 ? 'B' : 'A'} has.
            </>
          ) : Math.abs(totals[0] - totals[1]) < 1 ? (
            <>The two offers cost the same. Change one of them.</>
          ) : (
            <>
              Offer {cheap} costs {money(Math.abs(totals[0] - totals[1]))} less over its full term.{' '}
              {(cheap === 'A' ? a.payment > b.payment : b.payment > a.payment) ? (
                <>In return it asks for {money(Math.abs(a.payment - b.payment))} more each month{(cheap === 'A' ? a.months < b.months : b.months < a.months) ? ', because the loan is paid off faster' : ''}.</>
              ) : Math.abs(a.payment - b.payment) < 0.5 ? (
                <>The monthly payments are the same.</>
              ) : (
                <>It is also {money(Math.abs(a.payment - b.payment))} cheaper each month.</>
              )}
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setOffers(p.offers)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {offers.map((o, i) => (
            <div key={i} className="space-y-3" role="group" aria-label={`Offer ${i ? 'B' : 'A'}`}>
              <p className="text-xs font-semibold text-foreground">Offer {i ? 'B' : 'A'}</p>
              <RateSlider label="Interest rate a year" value={o.rate} onValue={(rate) => change(i, { rate })} tone={i ? 'fuchsia' : 'cyan'} step={0.00125} digits={3} />
              <LabeledSlider label="Term" value={o.years} displayValue={`${o.years} years`} min={5} max={40} onValueChange={(years) => change(i, { years })} tone={i ? 'fuchsia' : 'cyan'} />
              <LabeledSlider label="Fee up front" value={o.fee} displayValue={money(o.fee)} min={0} max={20000} step={250} onValueChange={(fee) => change(i, { fee })} tone={i ? 'fuchsia' : 'cyan'} />
            </div>
          ))}
        </div>
        <DemoNote>
          Both offers lend {money(PRINCIPAL)}. “Rate with fee” is the rate at which the payments are worth what you received after the fee, the idea behind an annual percentage rate. Laws differ on which charges a quoted APR must include. The
          chart adds dollars paid in different years without discounting them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
