'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { isProbablePrime } from '@/lib/abc/factor';
import { twoSquaresDescent } from '@/lib/fermat/descent';
import { parseWhole } from '@/lib/fermat/input';
import { shortBig } from '@/lib/fermat/text';
import { Board, Ink, NumberField } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRESETS = ['13', '97', '1009', '1000000009', '170141183460469231731687303715884105757'];

/** Fermat's other descent: from a multiple of p that is x² + 1 down to p itself as a sum of two squares. */
export function TwoSquares() {
  const [text, setText] = useState('1009');
  const parsed = useMemo(() => parseWhole(text, { min: 2, max: BigInt(10) ** BigInt(60) }), [text]);
  const p = parsed.ok ? parsed.value : null;
  const prime = useMemo(() => p !== null && isProbablePrime(p), [p]);
  const steps = useMemo(() => (p !== null && prime ? twoSquaresDescent(p) : null), [p, prime]);
  const last = steps?.[steps.length - 1];
  const size = (k: bigint) => k.toString().length + Number(k.toString().slice(0, 1)) / 10;
  const top = steps ? size(steps[0].k) : 1;

  let callout = 'Type a prime number.';
  if (p !== null && !prime) callout = `${shortBig(p)} is not prime. Try 13, 17, 29 or 37.`;
  else if (p !== null && steps && last)
    callout = `${steps.length === 1 ? 'No descent needed' : `The multiple shrank from ${shortBig(steps[0].k)} to 1 in ${steps.length - 1} step${steps.length === 2 ? '' : 's'}`}, and ${shortBig(p)} = ${shortBig(last.x)}² + ${shortBig(last.y)}². This descent stops because 1 is a legitimate place to stop. In the first demo there is no such place.`;
  else if (p !== null) callout = p === BigInt(2) ? '2 = 1² + 1². The descent is for odd primes.' : `${shortBig(p)} leaves 3 when divided by 4. Squares leave 0 or 1, so two of them can never add up to it.`;

  return (
    <DemoFrame>
      <Board>
        {steps && p !== null ? (
          <ol className="space-y-2 font-mono text-xs">
            {steps.map((s, i) => (
              <li key={i}>
                <div className="flex items-center gap-2">
                  <div className="h-2 rounded" style={{ width: `${Math.max(2, (90 * size(s.k)) / top)}%`, background: s.k === BigInt(1) ? INK.z : INK.data }} />
                </div>
                <p className="mt-0.5 [overflow-wrap:anywhere]">
                  <Ink c={INK.x}>{shortBig(s.x)}²</Ink> + <Ink c={INK.y}>{shortBig(s.y)}²</Ink> = <Ink c={s.k === BigInt(1) ? INK.z : INK.data}>{shortBig(s.k)}</Ink> × p
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-8 text-center" style={{ color: INK.dim }}>No descent for this number.</p>
        )}
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((s) => (
            <ActionButton key={s} onClick={() => setText(s)}>
              {s.length > 12 ? 'a 39-digit prime' : Number(s).toLocaleString('en-US')}
            </ActionButton>
          ))}
        </div>
        <NumberField label="A prime p" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <DemoCallout tone={steps ? 'emerald' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>The bar shows how many digits the multiplier k has. Each step reduces x and y modulo k and combines two sums of squares into one, which at least halves k.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
