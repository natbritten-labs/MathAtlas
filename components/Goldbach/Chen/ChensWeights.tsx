'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { chenWeights, partners, type Weighted } from '@/lib/goldbach/sieve';
import { omegaTable } from '@/lib/twin-primes/omega';
import { Board, Key, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 60_000;
type Filter = 'mixed' | 'positive' | 'none';
const signed = (v: number) => (v < 0 ? `−${Math.abs(v)}` : String(v));

/** Chen's scoring of the partners: a positive total forces one with at most two prime factors. */
export function ChensWeights() {
  const [half, setHalf] = useState(5000);
  const [filter, setFilter] = useState<Filter>('mixed');
  const n = 2 * half;
  const omega = useMemo(() => omegaTable(MAX), []);
  const w = useMemo(() => chenWeights(n, partners(n, omega)), [n, omega]);
  const rows = useMemo(() => {
    const pick = (test: (x: Weighted) => boolean, k: number) => w.items.filter(test).slice(0, k);
    if (filter === 'positive') return pick((x) => x.weight > 0, 9);
    if (filter === 'none') return pick((x) => x.weight <= 0, 9);
    return [...pick((x) => x.weight === 1, 3), ...pick((x) => x.weight === 0.5, 3), ...pick((x) => x.weight <= 0, 3)];
  }, [w, filter]);
  const positive = w.items.filter((x) => x.weight > 0).length;

  return (
    <DemoFrame>
      <Board>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums sm:text-sm">
            <thead style={{ color: INK.dim }}>
              <tr><th className="py-1 pr-2 font-normal">p</th><th className="pr-2 font-normal">n − p</th><th className="pr-2 font-normal">factors</th><th className="text-right font-normal">score</th></tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((x) => (
                <tr key={x.p} style={{ borderTop: `1px solid ${INK.faint}` }}>
                  <td className="py-1.5 pr-2" style={{ color: INK.prime }}>{x.p}</td>
                  <td className="pr-2">{x.m}</td>
                  <td className="pr-2">{x.factors.map((q, i) => <React.Fragment key={i}>{i > 0 && '·'}<span style={{ color: q < w.y ? INK.bad : INK.good }}>{q}</span></React.Fragment>)}{x.triple && <span style={{ color: INK.model }}> triple</span>}</td>
                  <td className="text-right font-bold" style={{ color: x.weight > 0 ? INK.sum : INK.dim }}>{signed(x.weight)}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} className="py-3" style={{ color: INK.dim }}>No partners of this kind for {whole(n)}.</td></tr>}
            </tbody>
          </table>
        </div>
        <Key items={[[INK.bad, `middle factor, below ${w.y.toFixed(0)}: costs ½`], [INK.good, 'large factor: free'], [INK.model, 'one middle and two large: costs another ½'], [INK.sum, 'positive score']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Even number n" value={half} displayValue={whole(n)} min={50} max={MAX / 2} step={50} onValueChange={setHalf} />
        <OptionGroup aria-label="Rows to show" value={filter} onValueChange={setFilter} options={[{ value: 'mixed', label: 'Some of each' }, { value: 'positive', label: 'Positive scores' }, { value: 'none', label: 'Zero or below' }]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(w.items.length)} label={`partners with no factor below ${w.z.toFixed(1)}`} />
          <DemoStat value={signed(w.total)} label="total of all the scores" tone={w.total > 0 ? 'emerald' : 'rose'} />
          <DemoStat value={whole(positive)} label="partners with a positive score" />
        </div>
        <DemoCallout>
          {`${w.total > 0 ? `The total is above zero, so some partner of ${whole(n)} has a positive score.` : 'The total is not above zero, so this argument alone proves nothing here.'} A positive score leaves no room for three prime factors. Chen could not list the partners of a huge n, but he could prove that the total is positive.`}
        </DemoCallout>
        <DemoNote>Factors below n<sup>1/10</sup> are sieved out first, and “middle” means from there up to n<sup>1/3</sup>. A repeated middle factor is charged each time. Chen charged it once and showed that repeats are too rare to matter for large n.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
