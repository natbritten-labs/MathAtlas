'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CURVES, countPoints, discriminant, listPoints, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { primesUpTo } from '@/lib/langlands/arith';
import { CellGrid } from '../shared/CellGrid';
import { Board, Ink, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const SHOWN = CURVES.filter((c) => ['11a', '14a', '15a', '20a', '32a'].includes(c.label));
const PRIMES = primesUpTo(61);

/** The points of a curve on a clock with p hours, and the number aₚ that records how many there are. */
export function PointCounter() {
  const [label, setLabel] = useState('11a');
  const [i, setI] = useState(6);
  const c = SHOWN.find((k) => k.label === label)!;
  const p = PRIMES[i];
  const points = useMemo(() => new Set(listPoints(c.curve, p).flatMap((q) => (q ? [`${q.x},${q.y}`] : []))), [c, p]);
  const colour = useCallback((x: number, y: number) => (points.has(`${x},${y}`) ? INK.z : 'rgba(148,163,184,0.10)'), [points]);
  const N = countPoints(c.curve, p);
  const a = p + 1 - N;
  const bad = discriminant(c.curve) % p === 0;
  const fmt = (v: number) => String(v).replace('-', '−');

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-lg">{c.equation}</p>
        <CellGrid from={0} count={p} colour={colour} label={`Solutions of ${c.equation} modulo ${p}.`} max={320} />
        <Key items={[[INK.z, `points modulo ${p}`], [INK.data, 'aₚ, the shortfall from p + 1']]} />
        <div className="overflow-x-auto">
          <table className="font-mono text-xs">
            <tbody>
              <tr style={{ color: INK.dim }}>
                <th className="pr-2 text-left font-normal">p</th>
                {PRIMES.map((q, j) => (
                  <td key={q} className="px-1.5 text-center" style={{ color: j === i ? INK.picked : undefined }}>{q}</td>
                ))}
              </tr>
              <tr>
                <th className="pr-2 text-left font-normal" style={{ color: INK.dim }}>aₚ</th>
                {PRIMES.map((q, j) => (
                  <td key={q} className="px-1.5 text-center" style={{ color: j === i ? INK.picked : INK.data }}>{fmt(traceOfFrobenius(c.curve, q))}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={SHOWN.map((k) => ({ value: k.label, label: `conductor ${k.conductor}` }))} value={label} onValueChange={setLabel} />
        <LabeledSlider label="Prime p" value={i} min={0} max={PRIMES.length - 1} displayValue={p} onValueChange={setI} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={N} label="points, with the one at infinity" />
          <DemoStat value={p + 1} label="p + 1, the average" />
          <DemoStat value={fmt(a)} label="aₚ = p + 1 − points" tone="amber" />
        </div>
        <DemoCallout tone={bad ? 'rose' : 'emerald'}>
          {bad
            ? `${p} divides the discriminant, so this curve is singular modulo ${p}. Such bad primes are the ones that divide the conductor, ${c.conductor}.`
            : `The curve has ${N} points modulo ${p}: ${points.size} in the grid and one at infinity. Hasse’s bound says aₚ lies between ${fmt(-Math.floor(2 * Math.sqrt(p)))} and ${Math.floor(2 * Math.sqrt(p))}, and here it is ${fmt(a)}. The list of all the aₚ looks random. A product of powers of q produces the same list.`}
        </DemoCallout>
        <DemoNote>Only a finite table is involved at each prime: every pair x, y is tried. The curve is an elliptic curve, a smooth cubic with a rational point.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
