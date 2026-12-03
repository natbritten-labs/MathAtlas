'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { formatBig } from '@/lib/set-theory/counting';
import { MAX_DECODE_BITS, ackermannCode, braceLength, fromAckermann, nameOf, onBits, parseBraces } from '@/lib/set-theory/pure-sets';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SetBubbles } from './SetBubbles';
import { BraceLine } from './parts';

/**
 * Everything from nothing, tab four: Ackermann's numbering. Type a natural number n: its binary
 * digits are shown with bit i under each, and every 1-bit i puts the set coded by i into the set
 * coded by n (tap a lit bit to go down to i). Type a set to get its number back. The first sixteen
 * numbers and their sets are a strip of buttons.
 */

const SHOWN_BITS = 48;
const MAX_DRAWN = 700;
const MAX_DIGITS_SHOWN = 700;
const STRIP = Array.from({ length: 16 }, (_, i) => i);

export function AckermannPanel() {
  const [typed, setTyped] = useState('11');
  const [typedSet, setTypedSet] = useState('{0, {1}}');

  const decoded = useMemo(() => {
    const clean = typed.replace(/[\s,_]/g, '');
    if (clean === '') return { error: 'Type a whole number such as 11.' };
    if (!/^\d+$/.test(clean)) return { error: 'Only the digits 0 to 9: codes are natural numbers.' };
    if (clean.length > 1300) return { error: 'That number is too long; try one with fewer than 1 300 digits.' };
    const n = BigInt(clean);
    const set = fromAckermann(n);
    if (!set) return { error: `That number has more than ${MAX_DECODE_BITS} binary digits; try a smaller one.` };
    return { n, set, bits: onBits(n), length: n.toString(2).length };
  }, [typed]);

  const encoded = useMemo(() => {
    const r = parseBraces(typedSet);
    if ('error' in r) return { error: r.error };
    return { set: r.set, code: ackermannCode(r.set) };
  }, [typedSet]);

  return (
    <>
      <div className="space-y-3 p-3 md:p-4" style={{ background: INK.background }}>
        <label className="flex flex-wrap items-center gap-2 text-sm" style={{ color: INK.text }}>
          <span>Number n =</span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            inputMode="numeric"
            spellCheck={false}
            className="w-full max-w-xs rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
            aria-label="A natural number to decode into a set"
          />
        </label>
        {'error' in decoded ? (
          <p className="text-sm text-rose-400">{decoded.error}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <div className="flex w-max flex-row-reverse gap-0.5" aria-label={`The binary digits of ${decoded.n}, lowest on the right`} role="img">
                {Array.from({ length: Math.min(decoded.length, SHOWN_BITS) }, (_, i) => {
                  const on = decoded.bits.includes(i);
                  return (
                    <div key={i} className="flex w-7 flex-col items-center">
                      <span
                        className="grid h-7 w-7 place-items-center rounded font-mono text-sm"
                        style={{ background: on ? INK.result : INK.universeSoft, color: on ? INK.background : INK.dim }}
                      >
                        {on ? 1 : 0}
                      </span>
                      <span className="font-mono text-[10px]" style={{ color: INK.muted }}>
                        {i}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            {decoded.length > SHOWN_BITS && (
              <p className="text-xs" style={{ color: INK.muted }}>
                Showing the lowest {SHOWN_BITS} of {decoded.length} binary digits.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs" style={{ color: INK.muted }}>
                {decoded.bits.length ? 'Each 1-bit i adds the set coded by i (tap to go there):' : 'No 1-bits, so no members: n = 0 codes ∅.'}
              </span>
              {decoded.bits.slice(0, 40).map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setTyped(String(i))}
                  aria-label={`Bit ${i}: the set coded by ${i}, ${nameOf(fromAckermann(BigInt(i))!)}. Go to ${i}.`}
                  className="rounded border px-1.5 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ borderColor: INK.result, color: INK.text }}
                >
                  {i} ↦ {nameOf(fromAckermann(BigInt(i))!)}
                </button>
              ))}
              {decoded.bits.length > 40 && <span className="text-xs text-muted-foreground">and {decoded.bits.length - 40} more</span>}
            </div>
            {braceLength(decoded.set) <= MAX_DRAWN ? (
              <SetBubbles set={decoded.set} maxHeight={180} ariaLabel={`The set coded by ${decoded.n}: ${nameOf(decoded.set)}`} />
            ) : (
              <p className="text-xs" style={{ color: INK.muted }}>
                Too big to draw.
              </p>
            )}
            <BraceLine set={decoded.set} numerals prefix={`set number ${formatBig(decoded.n)} = `} className="text-xs" />
            <BraceLine set={decoded.set} prefix="in full: " className="text-xs text-muted-foreground" />
          </>
        )}
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="The first sixteen numbers and their sets">
          {STRIP.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setTyped(String(i))}
              aria-label={`Go to ${i}, the set ${nameOf(fromAckermann(BigInt(i))!)}`}
              className="rounded border px-1.5 py-0.5 font-mono text-xs hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="text-muted-foreground">{i}:</span> {nameOf(fromAckermann(BigInt(i))!)}
            </button>
          ))}
        </div>
        <label className="block space-y-1 text-sm">
          <span>And back: type a set to find its number</span>
          <input
            value={typedSet}
            onChange={(e) => setTypedSet(e.target.value)}
            spellCheck={false}
            className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm"
            aria-label="A set to encode as a number"
          />
        </label>
        {'error' in encoded ? (
          <p className="text-xs text-rose-400">{encoded.error}</p>
        ) : encoded.code === null ? (
          <DemoCallout tone="amber">
            {nameOf(encoded.set)} has a number, but it has more than about 6 000 digits: a member’s own number is over 20 000, and that becomes a power of two.
          </DemoCallout>
        ) : (
          <DemoCallout tone="emerald">
            <span className="break-all">
              {nameOf(encoded.set)} is set number{' '}
              <strong>
                {encoded.code.toString().length <= MAX_DIGITS_SHOWN
                  ? formatBig(encoded.code)
                  : `a number with ${formatBig(encoded.code.toString().length)} digits`}
              </strong>
              : the sum of 2 to the power of each member’s number
              {encoded.set.members.length > 0 && encoded.set.members.length <= 8 && (
                <>
                  {' '}
                  <MathText>
                    {`(${encoded.set.members
                      .map((x) => {
                        const c = ackermannCode(x)!;
                        return c.toString().length <= 6 ? `2^${c}` : '2^(…)';
                      })
                      .join(' + ')})`}
                  </MathText>
                </>
              )}
              .
            </span>
          </DemoCallout>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={'error' in decoded ? '—' : decoded.set.members.length} label="members (1-bits of n)" />
          <DemoStat value={'error' in decoded ? '—' : decoded.set.rank} label="rank" />
          <DemoStat value={'error' in decoded ? '—' : formatBig(braceLength(decoded.set))} label="characters written down to ∅" />
        </div>
        <Legend>
          <Key colour={INK.result}>a 1-bit, and the member it adds</Key>
        </Legend>
        <DemoNote>
          Every natural number codes exactly one set, and every hereditarily finite set gets exactly one number: the 1-bits of n say which smaller-numbered sets are
          its members. The von Neumann numerals 0, 1, 2, 3, 4 are numbers 0, 1, 3, 11 and 2059; the numeral 5 is number 2059 + 2<sup>2059</sup>, which has 620 digits.
        </DemoNote>
      </DemoControls>
    </>
  );
}
