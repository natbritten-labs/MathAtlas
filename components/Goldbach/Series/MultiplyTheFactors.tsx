'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { factorNumber, primesUpTo } from '@/lib/abc/factor';
import { primeTable, waysOf } from '@/lib/goldbach/partitions';
import { partialSeries, predictedWays, singularSeries } from '@/lib/goldbach/series';
import { parseEven } from '@/lib/goldbach/window';
import { Board, Key, Plot, TextField, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const LIMIT = 1_000_000;
const PRIMES = primesUpTo(43);
let table: Uint8Array | null = null;

/** Build the singular series for one number, a prime at a time, and test the prediction. */
export function MultiplyTheFactors() {
  const [text, setText] = useState('30030');
  const typed = useMemo(() => {
    const r = parseEven(text, 30);
    return r.n !== null && r.n > BigInt(LIMIT) ? { n: null, error: `the exact count here stops at ${whole(LIMIT)}` } : r;
  }, [text]);
  const [last, setLast] = useState(30_030);
  const n = typed.n === null ? last : Number(typed.n);
  const set = (t: string) => {
    setText(t);
    const r = parseEven(t, 30);
    if (r.n !== null && r.n <= BigInt(LIMIT)) setLast(Number(r.n));
  };
  const steps = useMemo(() => PRIMES.map((p) => ({ p, value: partialSeries(n, p), up: n % p === 0 })), [n]);
  const exact = useMemo(() => waysOf(n, (table ??= primeTable(LIMIT))), [n]);
  const predicted = predictedWays(n);
  const S = singularSeries(n);
  const factors = factorNumber(n).map(([p]) => p).filter((p) => p > 2);
  const top = Math.max(3, S * 1.12);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={300}
          x={[-0.6, PRIMES.length - 0.4]}
          y={[0, top]}
          xTicks={PRIMES.map((_, i) => i)}
          formatX={(i) => String(PRIMES[i])}
          xLabel="after using the primes up to"
          yLabel="product of the factors so far"
          label={`The product of local factors for ${n}, settling at ${S.toFixed(3)}.`}
        >
          {({ x, y, box }) => (
            <>
              <line x1={box.left} x2={box.right} y1={y(1)} y2={y(1)} stroke={INK.slate} strokeDasharray="3 4" />
              {steps.map((s, i) => <rect key={s.p} x={x(i) - (x(1) - x(0)) * 0.38} width={(x(1) - x(0)) * 0.76} y={y(s.value)} height={Math.max(0, box.bottom - y(s.value))} fill={s.up ? INK.good : INK.model} opacity={0.85} />)}
              <line x1={box.left} x2={box.right} y1={y(S)} y2={y(S)} stroke={INK.picked} strokeWidth={2} />
            </>
          )}
        </Plot>
        <Key items={[[INK.good, 'this prime divides n: goes up'], [INK.model, 'it does not: slips down'], [INK.picked, 'where the product settles'], [INK.slate, 'an average number']]} />
      </Board>
      <DemoControls>
        <TextField label="Even number, up to a million" value={text} onChange={set} error={typed.error} maxLength={40} />
        <div className="flex flex-wrap gap-2">
          {[30_030, 30_032, 32_768, 510_510, 999_998].map((v) => <ActionButton key={v} onClick={() => set(String(v))}>{whole(v)}</ActionButton>)}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={S.toFixed(3)} label="singular series" tone="violet" />
          <DemoStat value={predicted.toFixed(predicted < 100 ? 1 : 0)} label="ways predicted" tone="violet" />
          <DemoStat value={whole(exact)} label={`${exact === 1 ? 'way' : 'ways'} for ${whole(n)}, counted`} />
        </div>
        <DemoCallout>
          {factors.length === 0
            ? `${whole(n)} is a power of 2. No odd prime divides it, so its series is the smallest possible, 1.320.`
            : `${factors.length === 1 ? `The only odd prime in ${whole(n)} is ${whole(factors[0])}. It multiplies` : `The odd primes in ${whole(n)} are ${factors.map((p) => whole(p)).join(', ')}. They multiply`} the smallest value, 1.320, by ${(S / 1.3203236316937391).toFixed(3)}. ${n < 1000 ? 'For small numbers the prediction is rough.' : `The prediction is off by ${Math.abs(100 * (predicted / exact - 1)).toFixed(1)}%.`}`}
        </DemoCallout>
        <DemoNote>If your entry cannot be used, the picture keeps the last number that could.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
