'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isProbablePrime } from '@/lib/abc/factor';
import { BRUN_ESTIMATES, PENTIUM, firstDifference, reciprocalDigits } from '@/lib/twin-primes/brun';
import { INK } from '../shared/canvas';

/**
 * The Pentium FDIV bug, which Thomas Nicely found in 1994 while summing twin prime reciprocals.
 * Divide 4,195,835 by 3,145,727 correctly and as a flawed Pentium did, check Nicely's twin pair,
 * and set the published estimates of B₂ side by side.
 */

type Chip = 'correct' | 'flawed';

const TIMELINE: readonly [string, string][] = [
  ['13 June 1994', 'Nicely notices that two ways of computing his sums of twin prime reciprocals disagree.'],
  ['19 October 1994', 'Having ruled out other causes, he concludes that the processor is at fault.'],
  ['24 October 1994', 'He reports it to Intel.'],
  ['30 October 1994', 'He emails colleagues asking them to test other chips, and the news spreads.'],
  ['20 December 1994', 'Intel offers to replace every flawed Pentium on request.'],
  ['17 January 1995', 'Intel takes a $475 million charge against earnings.'],
];

function Digits({ value, diffAt, colour }: { value: string; diffAt: number; colour: string }) {
  if (diffAt < 0) return <span style={{ color: colour }}>{value}</span>;
  return (
    <span>
      <span style={{ color: colour }}>{value.slice(0, diffAt)}</span>
      <span style={{ color: INK.claim, textDecoration: 'underline' }}>{value.slice(diffAt)}</span>
    </span>
  );
}

export function PentiumBug() {
  const [chip, setChip] = useState<Chip>('flawed');
  const [checked, setChecked] = useState<null | { low: boolean; high: boolean }>(null);
  const quotient = chip === 'correct' ? PENTIUM.correct : PENTIUM.flawed;
  const diffAt = firstDifference(PENTIUM.correct, PENTIUM.flawed);
  const residual = PENTIUM.numerator - Number(quotient) * PENTIUM.denominator;
  const recip = reciprocalDigits(BigInt(PENTIUM.pairLow), 22);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="rounded border border-border p-3 font-mono text-sm">
            <div className="text-xs text-muted-foreground">x = 4,195,835 and y = 3,145,727</div>
            <div className="mt-2 break-all">
              x / y = <Digits value={quotient} diffAt={chip === 'flawed' ? diffAt : -1} colour={chip === 'flawed' ? INK.data : INK.proved} />
            </div>
            <div className="mt-1 break-all">
              x − (x / y) · y = <span style={{ color: Math.abs(residual) > 1 ? INK.claim : INK.proved }}>{Math.round(residual)}</span>
            </div>
          </div>
          <OptionGroup
            aria-label="Processor"
            options={[
              { value: 'correct', label: 'a correct chip', tone: 'teal' },
              { value: 'flawed', label: 'a flawed 1994 Pentium', tone: 'rose' },
            ]}
            value={chip}
            onValueChange={setChip}
          />
          <div className="rounded border border-border p-3 text-sm">
            <div className="font-mono" style={{ color: INK.twin }}>
              ({PENTIUM.pairLow}, {PENTIUM.pairHigh})
            </div>
            <div className="mt-1 font-mono text-xs break-all">
              1/{PENTIUM.pairLow} = {recip.mantissa} × 10<sup>{recip.exponent}</sup>
            </div>
            <ActionButton className="mt-2" onClick={() => setChecked({ low: isProbablePrime(BigInt(PENTIUM.pairLow)), high: isProbablePrime(BigInt(PENTIUM.pairHigh)) })}>
              Test both for primality
            </ActionButton>
            {checked && (
              <div className="mt-2 text-xs">
                {checked.low && checked.high ? 'Both prime (Miller–Rabin with 20 bases, deterministic at this size): a twin pair.' : 'Not both prime.'}
              </div>
            )}
          </div>
        </div>
        <div className="space-y-3">
          <ol className="space-y-1.5 text-xs">
            {TIMELINE.map(([when, what]) => (
              <li key={when} className="grid grid-cols-[110px_1fr] gap-2">
                <span className="font-mono" style={{ color: INK.data }}>
                  {when}
                </span>
                <span className="text-muted-foreground">{what}</span>
              </li>
            ))}
          </ol>
          <table className="w-full text-left font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2">estimate of B₂</th>
                <th className="py-1 pr-2">twins up to</th>
                <th className="py-1">by</th>
              </tr>
            </thead>
            <tbody>
              {BRUN_ESTIMATES.map((e) => (
                <tr key={e.year} className="border-t border-border">
                  <td className="py-1 pr-2" style={{ color: INK.data }}>
                    {e.digits}
                  </td>
                  <td className="py-1 pr-2">{e.limit}</td>
                  <td className="py-1 font-sans">
                    {e.who} ({e.year})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <DemoCallout tone={chip === 'flawed' ? 'rose' : 'teal'}>
          {chip === 'flawed'
            ? `The flawed chip agrees with the true quotient for only ${diffAt - 1} significant figures (1.333), then goes wrong: multiply back and you are off by ${Math.round(residual)}. Five entries were missing from a lookup table that the Pentium’s division circuit consulted, so only certain bit patterns in the divisor were hit, rarely enough that ordinary use seldom noticed.`
            : 'A correct chip returns 1.3338204491362410, and multiplying back recovers x exactly, to the last bit. Switch to the flawed Pentium.'}
          {checked?.low && checked.high
            ? ' The pair 824,633,702,441 and 824,633,702,443 really are twin primes. They are where Nicely’s two independent computations of the reciprocal sum first disagreed: the processor’s own reciprocals of this pair were wrong.'
            : ''}
        </DemoCallout>
        <DemoNote>
          Dates and the example division from Wikipedia’s “Pentium FDIV bug” (retrieved 8 December 2026); the twin pair from Nicely’s account of the
          discovery. Estimates of B₂ as listed in Wikipedia’s “Brun’s theorem”.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
