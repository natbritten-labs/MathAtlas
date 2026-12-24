'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { goldbachFactor, residuePairs } from '@/lib/goldbach/series';
import { Board, Caption, Key } from '../shared/Plot';
import { INK } from '../shared/palette';

/** Remainders mod p that two primes can have when they add to n. */
export function RemainderGrid() {
  const [p, setP] = useState(5);
  const [n, setN] = useState(24);
  const r = n % p;
  const live = residuePairs(n, p);
  const factor = goldbachFactor(n, p);

  return (
    <DemoFrame>
      <Board>
        <Caption>Rows: remainder of the first number. Columns: remainder of the second. All mod {p}.</Caption>
        <div className="mx-auto grid gap-1 text-center font-mono text-xs tabular-nums" style={{ maxWidth: Math.min(420, 44 * (p + 1)), gridTemplateColumns: `repeat(${p + 1}, minmax(0, 1fr))` }}>
          <div />
          {Array.from({ length: p }, (_, b) => <div key={b} style={{ color: b ? INK.prime : INK.slate }}>{b}</div>)}
          {Array.from({ length: p }, (_, a) => (
            <React.Fragment key={a}>
              <div className="flex items-center justify-center" style={{ color: a ? INK.prime : INK.slate }}>{a}</div>
              {Array.from({ length: p }, (_, b) => {
                const hit = (a + b) % p === r;
                const dead = a === 0 || b === 0;
                return <div key={b} className="aspect-square rounded-sm" title={`${a} + ${b}`} style={{ background: hit ? (dead ? INK.bad : INK.sum) : dead ? INK.faint : 'rgba(56, 189, 248, 0.25)' }} />;
              })}
            </React.Fragment>
          ))}
        </div>
        <Key items={[[INK.sum, `adds to n, both can be large primes (${live})`], [INK.bad, `adds to n, but one is a multiple of ${p} (${p - live})`], ['rgba(56, 189, 248, 0.45)', 'other sums, no multiples'], [INK.faint, `other sums with a multiple of ${p}`]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Prime" value={p} onValueChange={setP} options={[2, 3, 5, 7, 11, 13].map((v) => ({ value: v, label: `mod ${v}` }))} />
        <LabeledSlider label="Number n to split" value={n} min={4} max={120} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r} label={`remainder of ${n} mod ${p}`} />
          <DemoStat value={`${live} of ${p}`} label="ways to share the remainder that can work" />
          <DemoStat value={factor.toFixed(3)} label={`factor from the prime ${p}`} tone="violet" />
        </div>
        <DemoCallout>
          {p === 2
            ? r === 0
              ? `${n} is even, so both numbers can be odd. The factor is 2: twice as good as pairs chosen without regard to parity.`
              : `${n} is odd. One of the two numbers must be even, and 2 is the only even prime. The factor is 0.`
            : r === 0
              ? `${p} divides ${n}. If the first number avoids multiples of ${p}, so does the second, automatically. That lifts the count by a factor ${p}/${p - 1}.`
              : `${p} does not divide ${n}. The two numbers can each fall on a multiple of ${p} in different ways, so two sharings are lost instead of one, and the factor drops below 1.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
