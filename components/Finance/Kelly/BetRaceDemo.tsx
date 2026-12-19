'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { betOutcomes, betSpread, kellyFraction, logWealth } from '@/lib/finance/kelly';
import { Plot } from '../shared/Plot';
import { ControlGrid } from '../shared/controls';
import { money, moneyTick, pct } from '../shared/format';
import { FIN } from '../shared/palette';

const START = 100;
/** Below a cent there is nothing left to stake. */
const FLOOR = 0.01;

/** Four bettors with different stakes meet exactly the same wins and losses. */
export function BetRaceDemo() {
  const [p, setP] = useState(0.6);
  const [n, setN] = useState(200);
  const [own, setOwn] = useState(0.3);
  const [seed, setSeed] = useState(1);
  const bet = { p, odds: 1 };
  const k = kellyFraction(bet);
  const outcomes = useMemo(() => betOutcomes(p, n, seed), [p, n, seed]);
  const runners = [
    { name: 'half Kelly', f: k / 2, color: FIN.bond },
    { name: 'Kelly', f: k, color: FIN.cash },
    { name: 'twice Kelly', f: Math.min(0.99, 2 * k), color: FIN.loss },
    { name: 'your stake', f: own, color: FIN.option },
  ].map((r) => ({ ...r, path: logWealth(outcomes, 1, r.f).map((l) => Math.max(FLOOR, START * Math.exp(l))), spread: betSpread(bet, r.f, n) }));
  const hi = Math.min(1e15, Math.max(START * 2, ...runners.map((r) => r.path.reduce((a, b) => Math.max(a, b), 0))) * 2);
  const lo = Math.max(FLOOR, Math.min(START / 2, ...runners.map((r) => r.path.reduce((a, b) => Math.min(a, b), Infinity))) / 2);
  const order = [...runners].sort((a, b) => b.path[n] - a.path[n]);
  const wins = outcomes.filter(Boolean).length;
  const mine = runners[3];
  const short = (v: number) => (v >= 1e15 ? 'over $10¹⁵' : v < 0.01 ? 'under 1¢' : moneyTick(v));

  return (
    <DemoFrame>
      <Plot
        label={`${n} bets, ${wins} won. ${runners.map((r) => `${r.name}: ${short(r.path[n])}`).join(', ')}, each from ${money(START)}.`}
        x={[0, n]}
        y={[lo, hi]}
        logY
        height={320}
        left={58}
        xLabel="Bets"
        yLabel="Money (log scale)"
        fy={moneyTick}
        readX={(v) => `bet ${Math.round(v)}`}
        readY={(v) => short(v)}
        lines={runners.map((r) => ({ pts: r.path.map((v, i) => [i, v] as [number, number]), color: r.color, label: r.name, width: r.name === 'your stake' ? 2.8 : 2 }))}
        hRules={[{ at: START, color: FIN.dim }]}
      />
      <DemoControls>
        <div className="overflow-x-auto">
          <table className="w-full text-right font-mono text-xs tabular-nums">
            <caption className="pb-1 text-left font-sans text-xs text-muted-foreground">This race, and the exact odds over all possible races of {n} bets</caption>
            <thead className="font-sans text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-normal">Stake</th>
                <th className="pl-2 align-bottom font-normal">This race</th>
                <th className="pl-2 align-bottom font-normal">Median</th>
                <th className="pl-2 align-bottom font-normal">Ends down</th>
                <th className="pl-2 align-bottom font-normal">Loses 90%</th>
              </tr>
            </thead>
            <tbody>
              {runners.map((r) => (
                <tr key={r.name} className="border-t">
                  <td className="py-1.5 text-left font-sans">
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: r.color }} />
                    {r.name} <span className="text-muted-foreground">{pct(r.f, 0)}</span>
                  </td>
                  <td>{short(r.path[n])}</td>
                  <td>{short(START * r.spread.median)}</td>
                  <td>{pct(r.spread.loss, 0)}</td>
                  <td>{pct(r.spread.disaster, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {k === 0 ? (
            <>No edge, so Kelly stakes nothing and stays at {money(START)}. Anyone who does bet can only be lucky.</>
          ) : mine.f > 2 * k ? (
            <>
              Your stake has the highest average of the four: {mine.spread.mean > 1e9 ? `over ${money(1e11)}` : money(START * mine.spread.mean)} across all possible races. Yet you end down in {pct(mine.spread.loss, 0)} of them. The average is carried by a few races with incredible luck.
            </>
          ) : (
            <>
              Everyone saw the same {wins} wins and {n - wins} losses. {order[0].name === 'your stake' ? 'You' : `“${order[0].name}”`} came out ahead this time. Try other histories: twice Kelly wins now and then, on lucky runs, and does no better than stand still in a typical one.
            </>
          )}
        </DemoCallout>
        <ActionButton primary onClick={() => setSeed((s) => s + 1)}>New history</ActionButton>
        <ControlGrid>
          <LabeledSlider label="Your stake" value={own} displayValue={pct(own, 0)} min={0} max={0.99} step={0.01} onValueChange={(v) => setOwn(+v.toFixed(2))} tone="orange" />
          <LabeledSlider label="Chance of winning" value={p} displayValue={pct(p, 0)} min={0.4} max={0.8} step={0.01} onValueChange={(v) => setP(+v.toFixed(2))} />
          <LabeledSlider label="Number of bets" value={n} min={20} max={1000} step={10} onValueChange={setN} />
        </ControlGrid>
        <DemoNote>A win doubles the stake and a loss takes it. Everyone starts with {money(START)} and the chart stops at one cent.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
