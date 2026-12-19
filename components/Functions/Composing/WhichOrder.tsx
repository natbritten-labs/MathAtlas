'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { lineThen } from '@/lib/functions/compose';
import { fixed } from '@/lib/functions/format';
import type { Line } from '@/lib/functions/lines';
import { INK } from '../shared/palette';
import { Stage } from '../shared/ui';

type Change = 'coupon' | 'sale' | 'tax';
const money = (v: number) => `$${fixed(v, 2)}`;

/** A till that applies two changes to a price. Does it matter which comes first? */
export function WhichOrder() {
  const [pair, setPair] = useState<'coupon-sale' | 'sale-tax' | 'coupon-tax'>('coupon-sale');
  const [price, setPrice] = useState(80);
  const [off, setOff] = useState(10);
  const [sale, setSale] = useState(20);
  const [tax, setTax] = useState(10);
  const rules: Record<Change, { line: Line; label: string }> = {
    coupon: { line: { m: 1, c: -off }, label: `take ${money(off)} off` },
    sale: { line: { m: 1 - sale / 100, c: 0 }, label: `take ${sale}% off` },
    tax: { line: { m: 1 + tax / 100, c: 0 }, label: `add ${tax}% tax` },
  };
  const [p, q] = pair.split('-') as [Change, Change];
  const orders = [
    [p, q],
    [q, p],
  ].map(([one, two]) => {
    const middle = rules[one].line.m * price + rules[one].line.c;
    const both = lineThen(rules[one].line, rules[two].line);
    return { one, two, middle, end: both.m * price + both.c, both };
  });
  const gap = orders[0].end - orders[1].end;
  const same = Math.abs(gap) < 0.005;
  const colours = [INK.f, INK.g];
  return (
    <DemoFrame>
      <Stage>
        <div className="space-y-3 py-1">
          {orders.map((o, i) => (
            <div key={o.one} className="rounded-lg border p-3" style={{ borderColor: INK.grid }}>
              <p className="mb-2 text-xs" style={{ color: colours[i] }}>
                First {rules[o.one].label}, then {rules[o.two].label}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-sm sm:text-base">
                <span style={{ color: INK.input }}>{money(price)}</span>
                <span className="opacity-60">→</span>
                <span>{money(o.middle)}</span>
                <span className="opacity-60">→</span>
                <span className="text-lg font-semibold sm:text-xl" style={{ color: INK.output }}>
                  {money(o.end)}
                </span>
              </div>
              <div className="mt-2 h-2 rounded-full" style={{ background: INK.grid }}>
                <div className="h-2 rounded-full" style={{ width: `${Math.max(0, Math.min(100, (o.end / 260) * 100))}%`, background: colours[i] }} />
              </div>
            </div>
          ))}
        </div>
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Two changes"
          options={[
            { value: 'coupon-sale', label: 'Coupon and sale' },
            { value: 'sale-tax', label: 'Sale and tax' },
            { value: 'coupon-tax', label: 'Coupon and tax' },
          ]}
          value={pair}
          onValueChange={setPair}
        />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Price" value={price} min={40} max={200} step={5} displayValue={money(price)} onValueChange={setPrice} tone="amber" />
          {pair !== 'sale-tax' && <LabeledSlider label="Coupon" value={off} min={0} max={30} displayValue={money(off)} onValueChange={setOff} />}
          {pair !== 'coupon-tax' && <LabeledSlider label="Sale" value={sale} min={0} max={50} step={5} displayValue={`${sale}%`} onValueChange={setSale} />}
          {pair !== 'coupon-sale' && <LabeledSlider label="Tax" value={tax} min={0} max={25} displayValue={`${tax}%`} onValueChange={setTax} />}
        </div>
        <DemoCallout>
          {same
            ? pair === 'sale-tax'
              ? 'Both orders come to the same price. Two percentages are two multiplications, and those can be done in either order.'
              : 'Both orders come to the same price here, because one of the two changes does nothing.'
            : `The orders differ by ${money(Math.abs(gap))}, and they would for any price. ${pair === 'coupon-sale' ? `If the coupon comes first, the sale shrinks the coupon too: ${sale}% of ${money(off)} is ${money((sale * off) / 100)}.` : `If the coupon comes first, you save the tax on it as well: ${tax}% of ${money(off)} is ${money((tax * off) / 100)}.`}`}
        </DemoCallout>
        <DemoNote>An invented shop. Prices are rounded to the cent only when they are shown.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
