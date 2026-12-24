'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { partRecords } from '@/lib/goldbach/partitions';
import { EVEN_RECORDS } from '@/lib/goldbach/records';
import { Board, Key, Plot, pathThrough, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const logs = EVEN_RECORDS.map(([n]) => Math.log10(Number(n)));

/** The even numbers that needed a larger first prime than anything before them. */
export function RecordHolders() {
  const [i, setI] = useState(4);
  const [e, setE] = useState(12);
  const N = Math.round(10 ** (e / 2));
  const mine = useMemo(() => partRecords(N), [N]);
  const agree = mine.every((r, j) => String(r.n) === EVEN_RECORDS[j][0] && r.p === EVEN_RECORDS[j][1]);
  const [n, p] = EVEN_RECORDS[i];
  const big = BigInt(n);
  const guess = (l10: number) => {
    const L = l10 * Math.LN10;
    return L * L * Math.log(L);
  };
  const L = logs[i] * Math.LN10;

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={330}
          x={[0, 19]}
          y={[0, 10_500]}
          xTicks={[0, 3, 6, 9, 12, 15, 18]}
          yTicks={[0, 2500, 5000, 7500, 10_000]}
          formatX={(v) => (v ? `10${superscript(v)}` : '1')}
          formatY={(v) => whole(v)}
          xLabel="even number n"
          yLabel="smallest prime that works"
          label={`${EVEN_RECORDS.length} record holders. Number ${i + 1} is ${n}, which needs the prime ${p}.`}
        >
          {({ x, y }) => (
            <>
              <path d={pathThrough(Array.from({ length: 90 }, (_, j) => 1 + j / 5).filter((v) => guess(v) < 10_500).map((v) => [x(v), y(guess(v))] as const))} fill="none" stroke={INK.model} strokeWidth={2} strokeDasharray="6 4" />
              {EVEN_RECORDS.map(([m, q], j) => <circle key={m} cx={x(logs[j])} cy={y(q)} r={j === i ? 7 : 4} fill={j === i ? INK.picked : j < mine.length ? INK.good : INK.sum} />)}
            </>
          )}
        </Plot>
        <p className="[overflow-wrap:anywhere]">
          <span className="font-mono" style={{ color: INK.sum }}>{whole(big)}</span> = <span className="font-mono" style={{ color: INK.picked }}>{whole(p)}</span> + <span className="font-mono" style={{ color: INK.prime }}>{whole(big - BigInt(p))}</span>
        </p>
        <Key items={[[INK.good, 'recomputed on this page'], [INK.sum, 'published record'], [INK.picked, 'your choice'], [INK.model, '(log n)² · log log n, a rough guide']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Record" value={i + 1} displayValue={`${i + 1} of ${EVEN_RECORDS.length}`} min={1} max={EVEN_RECORDS.length} onValueChange={(v) => setI(v - 1)} />
        <LabeledSlider label="Recompute the records up to" value={e} displayValue={whole(N)} min={4} max={13} onValueChange={setE} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(p)} label="smallest prime that works" />
          <DemoStat value={agree ? `${mine.length} match` : 'mismatch'} label="records recomputed, against the published list" tone="emerald" alarming={!agree} />
        </div>
        <DemoCallout>
          {i === EVEN_RECORDS.length - 1
            ? 'This is the hardest even number up to 4 × 10^18. Every prime below 9781 fails for it, and there are 1,205 of those.'
            : i === 0
              ? 'The list starts at 4 = 2 + 2, the only even number that needs the prime 2.'
              : `${whole(big)} is the first even number that no prime below ${whole(p)} can split. ${L > 12 ? `Even so, ${whole(p)} is tiny beside a number with ${n.length} digits.` : 'Records come quickly among small numbers and then get rarer.'}`}
        </DemoCallout>
        <DemoNote>Records: OEIS <a className="underline" href="https://oeis.org/A025018">A025018</a> and <a className="underline" href="https://oeis.org/A025019">A025019</a>, and Oliveira e Silva, Herzog and Pardi (2014). OEIS data © The OEIS Foundation, CC BY-SA 4.0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
