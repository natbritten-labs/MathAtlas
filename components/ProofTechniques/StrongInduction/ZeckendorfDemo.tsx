'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { countFibonacciSums, countNonConsecutiveSums, fibonacciUpTo, hasConsecutive, listFibonacciSums, zeckendorf, zeckendorfWord } from '@/lib/proofs/zeckendorf';
import { parseNatural } from '@/lib/proofs/naturalInput';
import { INK } from '../shared/palette';

/**
 * Zeckendorf representations for any number the reader types (BigInt, up to 300 digits). The
 * greedy steps are shown as the strong-induction proof of existence, and every way of writing n
 * as a sum of distinct Fibonacci numbers is listed, so the reader can see that exactly one of them
 * avoids consecutive Fibonacci numbers.
 */

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUBSCRIPTS[Number(d)]).join('');
const MAX_CELLS = 30;
const MAX_STEPS_SHOWN = 10;
const MAX_SUMS_SHOWN = 12;
const BIG_DEMO = '1' + '0'.repeat(99);

function short(n: bigint): string {
  const s = n.toString();
  return s.length > 24 ? `${s.slice(0, 10)}…${s.slice(-8)} (${s.length} digits)` : s;
}

export function ZeckendorfDemo() {
  const [text, setText] = useState('100');
  const parsed = parseNatural(text, { min: 1 });
  const n = parsed.ok ? parsed.value : null;

  const data = useMemo(() => {
    if (n === null) return null;
    const z = zeckendorf(n);
    const f = fibonacciUpTo(n);
    const count = countFibonacciSums(n);
    const clean = countNonConsecutiveSums(n);
    const sums = listFibonacciSums(n, MAX_SUMS_SHOWN);
    return { z, f, count, clean, sums, isFib: z.indices.length === 1 };
  }, [n]);

  const set = (v: bigint) => setText(v.toString());
  const smallFibs = data ? data.z.indices[0] <= 30 : false;
  const termText = (j: number) => (data && smallFibs ? data.f[j].toString() : `F${sub(j)}`);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4 text-sm" style={{ background: INK.background, color: INK.text }}>
        <label className="block">
          <span className="mb-1 block text-xs" style={{ color: INK.dim }}>
            A whole number n ≥ 1 (up to 300 digits)
          </span>
          <input className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={text} spellCheck={false} inputMode="numeric" aria-label="Number to represent" onChange={(e) => setText(e.target.value)} />
        </label>
        {!parsed.ok && <p style={{ color: INK.fails }}>{parsed.error[0].toUpperCase() + parsed.error.slice(1)}.</p>}
        {data && (
          <>
            {data.z.indices[0] < MAX_CELLS + 2 ? (
              <svg viewBox={`0 0 ${(data.z.indices[0] - 1) * 30 + 10} 58`} width="100%" style={{ maxHeight: 90 }} role="img" aria-label={`Zeckendorf digits of ${n}: ${zeckendorfWord(data.z.indices)}`}>
                {Array.from({ length: data.z.indices[0] - 1 }, (_, i) => {
                  const j = data.z.indices[0] - i;
                  const used = data.z.indices.includes(j);
                  return (
                    <g key={j}>
                      <rect x={5 + i * 30} y={6} width={26} height={26} rx={3} fill={used ? INK.object : INK.panel} stroke={used ? INK.object : INK.grid} />
                      <text x={18 + i * 30} y={24} fontSize={12} textAnchor="middle" fill={used ? INK.background : INK.muted} fontFamily="monospace">
                        {used ? 1 : 0}
                      </text>
                      <text x={18 + i * 30} y={48} fontSize={8} textAnchor="middle" fill={INK.dim}>
                        {data.f[j].toString().length <= 5 ? data.f[j].toString() : `F${sub(j)}`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: INK.object }}>
                {zeckendorfWord(data.z.indices)}
              </p>
            )}
            <div className="rounded-md p-3" style={{ background: INK.panel }}>
              <p className="mb-1 font-semibold" style={{ color: INK.step }}>
                The proof, run on n
              </p>
              <ol className="space-y-1 font-mono text-xs">
                {data.z.steps.slice(0, MAX_STEPS_SHOWN).map((s, i) => (
                  <li key={i} className="[overflow-wrap:anywhere]">
                    {short(s.remaining)} = F{sub(s.index)} + {short(s.rest)}
                    <span style={{ color: INK.dim }}>
                      {s.rest > BigInt(0) ? `, and ${short(s.rest)} < F${sub(s.index - 1)} = ${short(s.bound)}, so the rest uses F${sub(s.index - 2)} at most` : ', done'}
                    </span>
                  </li>
                ))}
                {data.z.steps.length > MAX_STEPS_SHOWN && <li style={{ color: INK.dim }}>… {data.z.steps.length - MAX_STEPS_SHOWN} more steps of the same kind</li>}
              </ol>
            </div>
            <div className="rounded-md p-3" style={{ background: INK.panel }}>
              <p className="mb-1 font-semibold" style={{ color: INK.second }}>
                Every way to write n as a sum of distinct Fibonacci numbers{data.count > BigInt(MAX_SUMS_SHOWN) ? ` (the first ${MAX_SUMS_SHOWN})` : ''}
              </p>
              <ul className="space-y-0.5 font-mono text-xs">
                {data.sums.map((s, i) => {
                  const clean = !hasConsecutive(s);
                  return (
                    <li key={i} className="[overflow-wrap:anywhere]" style={{ color: clean ? INK.object : INK.text }}>
                      {s.slice(0, 16).map((j, k) => (
                        <span key={k} style={{ color: !clean && ((k > 0 && s[k - 1] - j === 1) || (k + 1 < s.length && j - s[k + 1] === 1)) ? INK.fails : undefined }}>
                          {k > 0 ? ' + ' : ''}
                          {termText(j)}
                        </span>
                      ))}
                      {s.length > 16 ? ` + … (${s.length} terms)` : ''}
                      {clean ? '   ← no two consecutive' : ''}
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => n !== null && n > BigInt(1) && set(n - BigInt(1))}>n − 1</ActionButton>
          <ActionButton onClick={() => n !== null && set(n + BigInt(1))}>n + 1</ActionButton>
          <ActionButton onClick={() => setText('100')}>100</ActionButton>
          <ActionButton onClick={() => setText('832040')}>F₃₀</ActionButton>
          <ActionButton onClick={() => setText(BIG_DEMO)}>10⁹⁹</ActionButton>
        </div>
        {data && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={data.z.indices.length} label="Fibonacci numbers in the representation" />
            <DemoStat value={data.count.toString().length > 12 ? `${data.count.toString().length} digits` : data.count.toString()} label="Sums of distinct Fibonacci numbers in all" />
            <DemoStat value={data.clean.toString()} label="Of those, with no two consecutive (counted)" tone="emerald" />
          </div>
        )}
        <DemoCallout tone={data ? undefined : 'rose'}>
          {!data ? (
            'Type a whole number of at least 1. Very long numbers are fine, up to 300 digits.'
          ) : data.isFib ? (
            <>
              {short(data.z.n)} is itself a Fibonacci number, F{sub(data.z.indices[0])}, so the proof stops after one step.{' '}
              {data.z.indices[0] >= 4
                ? `It can still be written in ${data.count.toString()} ways as a sum of distinct Fibonacci numbers, for instance as F${sub(data.z.indices[0] - 1)} + F${sub(data.z.indices[0] - 2)}; all but one of those use two neighbours.`
                : 'The smallest numbers have only one sum of distinct Fibonacci numbers at all.'}
            </>
          ) : (
            <>
              The greedy steps are the strong-induction proof of existence: after taking the largest Fibonacci number, what is left is smaller than n, so the hypothesis for
              every smaller number covers it. It is also smaller than the next Fibonacci number down, which is why no two chosen numbers are neighbours. Of the{' '}
              {data.count > BigInt(10 ** 12) ? 'very many' : data.count.toString()} sums of distinct Fibonacci numbers for this n, exactly one, in teal, has no two
              consecutive; every other one has a neighbouring pair, in rose.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Everything is exact integer arithmetic. Both counts, of all sums (OEIS A000119) and of those with no two consecutive, are computed by recursion on the largest
          Fibonacci number allowed, remembering results already found, so they stay fast even for 300-digit n. The second count is a check on the theorem, not a proof of it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
