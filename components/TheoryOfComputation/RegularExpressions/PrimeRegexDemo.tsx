'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { INK } from '../shared/palette';
import { isPrime, primeRegexMatch } from '@/lib/computation/backreferences';

/**
 * A "regular expression" from real software that recognises a language no finite automaton can:
 * the strings of n ones with n not prime. The pattern ^1?$|^(11+?)\1+$ is run by the browser's
 * own regex engine; the back-reference \1 demands a second copy of whatever the group matched,
 * so a match is a factorisation n = d × k with d, k ≥ 2.
 */

const MAX_N = 200;

export function PrimeRegexDemo() {
  const [limit, setLimit] = useState(60);
  const [pick, setPick] = useState(51);
  const results = useMemo(() => Array.from({ length: limit + 1 }, (_, n) => primeRegexMatch(n)), [limit]);
  const n = Math.min(pick, limit);
  const chosen = results[n];
  const primes = results.filter((r) => !r.matched).length;
  const agree = results.every((r, k) => r.matched === !isPrime(k));

  let callout: React.ReactNode;
  if (n < 2) callout = `n = ${n}: the first alternative ^1?$ matches the empty string and a single 1, so 0 and 1 count as not prime.`;
  else if (chosen.factor !== null)
    callout = (
      <>
        n = {n}: the group (11+?) grabbed {chosen.factor} ones and \1+ repeated that block to fill the string, so {n} = {chosen.factor} × {n / chosen.factor}.{' '}
        <strong style={{ color: INK.reject }}>Matched: not prime.</strong>
      </>
    );
  else
    callout = (
      <>
        n = {n}: the engine tried every block length from 2 up and none divides {n} evenly. <strong style={{ color: INK.accept }}>No match: {n} is prime.</strong>
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <div className="font-mono text-sm" style={{ color: INK.symbol }}>
          ^1?$|^(11+?)\1+$
        </div>
        <PixelSvg
          height={(w) => {
            const cols = Math.max(8, Math.floor((w - 4) / 34));
            return Math.ceil((limit + 1) / cols) * 34 + 6;
          }}
          label={`Which strings of 0 to ${limit} ones the pattern matches`}
        >
          {(w) => {
            const cols = Math.max(8, Math.floor((w - 4) / 34));
            const size = (w - 4) / cols;
            return results.map((r, k) => {
              const x = 2 + (k % cols) * size;
              const y = 2 + Math.floor(k / cols) * 34;
              const c = r.matched ? INK.reject : INK.accept;
              return (
                <g key={k} onClick={() => setPick(k)} style={{ cursor: 'pointer' }}>
                  <rect x={x + 1} y={y + 1} width={size - 2} height={30} rx={4} fill={`${c}${k === n ? '66' : '26'}`} stroke={k === n ? INK.current : c} strokeWidth={k === n ? 2 : 1} />
                  <text x={x + size / 2} y={y + 21} textAnchor="middle" fontSize={12} fill={INK.text} fontFamily="ui-monospace, monospace">
                    {k}
                  </text>
                </g>
              );
            });
          }}
        </PixelSvg>
        <div className="flex flex-wrap gap-4 text-xs" style={{ color: INK.text }}>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5" style={{ background: INK.reject }} /> matched (not prime)
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-2.5" style={{ background: INK.accept }} /> no match (prime)
          </span>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Test every n up to" value={limit} min={10} max={MAX_N} onValueChange={(v) => setLimit(Math.round(v))} />
        <LabeledSlider label="Look closely at n" value={n} min={0} max={limit} onValueChange={(v) => setPick(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={limit + 1} label="strings tested" />
          <DemoStat value={primes} label="not matched" tone="emerald" />
          <DemoStat value={agree ? 'yes' : 'no'} label="unmatched exactly the primes?" tone={agree ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each string 1ⁿ is tested by your browser’s JavaScript regex engine. Tap a square, or use the second slider, to see the factor the engine found.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
