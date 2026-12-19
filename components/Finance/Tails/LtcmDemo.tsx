'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { LTCM, equityAfter, rescueResidual } from '@/lib/finance/tails';
import { Plot } from '../shared/Plot';
import { ControlGrid, StatRow } from '../shared/controls';
import { fmt, money, moneyTick, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const MAX_LOSS = 0.05;
const bn = (v: number, d = 1) => `${v < 0 ? '−' : ''}$${Math.abs(v).toFixed(d)}bn`;
const DATES = LTCM.equity;

/** A balance sheet like LTCM's: what a small fall in assets does to the owners' capital. */
export function LtcmDemo() {
  const [equity, setEquity] = useState<number>(DATES[1].equity);
  const [assets, setAssets] = useState<number>(LTCM.assets);
  const [loss, setLoss] = useState(0.0145);
  const left = equityAfter(assets, equity, loss);
  const lev = assets / equity;
  const after = left > 0 ? (assets * (1 - loss)) / left : null;
  const toSell = after !== null ? Math.max(0, assets * (1 - loss) - lev * left) : null;
  const ruin = equity / assets;
  const line = (e: number) => [[0, e], [MAX_LOSS, e - assets * MAX_LOSS]] as [number, number][];
  const top = Math.max(6, equity * 1.2);
  const low = Math.min(-top * 0.5, (equity - assets * MAX_LOSS) * 1.08);

  return (
    <DemoFrame>
      <Plot
        label={`Assets of ${bn(assets, 0)} on capital of ${bn(equity)}: a fall of ${pct(loss, 2)} leaves ${bn(left)}. The capital is gone at a fall of ${pct(ruin, 1)}.`}
        x={[0, MAX_LOSS]}
        y={[low, top]}
        height={310}
        xLabel="Fall in the value of everything the fund owns"
        yLabel="Owners’ capital left, billions of dollars"
        fx={(v) => `${+(v * 100).toFixed(1)}%`}
        fy={(v) => moneyTick(v)}
        readout={false}
        onPick={(v) => setLoss(Math.round(v * 10000) / 10000)}
        areas={[{ pts: [[0, 0], [MAX_LOSS, 0]], base: [[0, low], [MAX_LOSS, low]], color: 'rgba(251, 113, 133, 0.16)' }]}
        lines={[{ pts: line(equity), color: FIN.stock, label: `at ${fmt(lev, 0)} to 1`, width: 2.8 }]}
        vRules={ruin <= MAX_LOSS ? [{ at: ruin, color: FIN.loss, label: `gone at ${pct(ruin, 1)}` }] : []}
        points={[{ x: loss, y: left, color: left > 0 ? FIN.stock : FIN.loss, r: 7, label: bn(left) }]}
      />
      <DemoControls>
        <StatRow>
          <DemoStat value={`${fmt(lev, 1)} to 1`} label="assets over capital, before" />
          <DemoStat value={bn(assets * loss)} label={`lost on the assets, ${pct(loss, 2)} of them`} tone="rose" />
          <DemoStat value={pct(Math.min(1, (assets * loss) / equity), 0)} label="of the owners’ capital" tone="rose" />
          <DemoStat value={after === null ? 'insolvent' : `${after > 999 ? 'over 999' : fmt(after, 0)} to 1`} label="assets over capital, after" tone="orange" />
        </StatRow>
        <DemoCallout>
          {left <= 0 ? (
            <>The assets fell by {pct(loss, 2)} and the owners’ money is gone. From here the losses belong to the lenders, which is why they cared so much.</>
          ) : loss === 0 ? (
            <>Nothing lost yet. At {fmt(lev, 0)} to 1, each 1% off the assets takes {pct(Math.min(1, lev / 100), 0)} off the capital.</>
          ) : (
            <>
              A {pct(loss, 2)} fall in the assets took {pct((assets * loss) / equity, 0)} of the capital, and leverage went up on its own, from {fmt(lev, 0)} to {fmt(after ?? 0, 0)}. Getting back to {fmt(lev, 0)} to 1 means selling {money((toSell ?? 0) * 1e9)} of assets, into a market that
              is already falling and knows you have to sell.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {DATES.map((d) => (
            <ActionButton key={d.date} onClick={() => { setEquity(d.equity); setAssets(LTCM.assets); }}>
              Capital on {d.date}: {bn(d.equity)}
            </ActionButton>
          ))}
          <ActionButton onClick={() => { setEquity(DATES[1].equity); setAssets(LTCM.assets); setLoss(0.0145); }}>A loss the size of August’s</ActionButton>
        </div>
        <ControlGrid>
          <LabeledSlider label="Fall in value of the assets" value={loss} displayValue={pct(loss, 2)} min={0} max={MAX_LOSS} step={0.0005} onValueChange={(v) => setLoss(+v.toFixed(4))} tone="rose" />
          <LabeledSlider label="Owners’ capital" value={equity} displayValue={bn(equity)} min={1} max={30} step={0.1} onValueChange={(v) => setEquity(+v.toFixed(1))} />
          <LabeledSlider label="Assets" value={assets} displayValue={bn(assets, 0)} min={30} max={200} step={5} onValueChange={setAssets} tone="cyan" />
        </ControlGrid>
        <DemoNote>
          Capital at each date, and assets of just over $125 billion at the end of August 1998, are from the President’s Working Group on Financial Markets, April 1999. Assets on the other dates are taken as the same for simplicity. The rescuers’{' '}
          {bn(LTCM.rescue.invested)} for 90% valued what the old owners kept at about {bn(rescueResidual())}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
