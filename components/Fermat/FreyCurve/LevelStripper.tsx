'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { freyReport, hypotheticalLevel, stripLevel } from '@/lib/fermat/frey';
import { genusX0 } from '@/lib/langlands/modularity';
import { num } from '@/lib/fermat/text';
import { Board, Ink, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const ODD = [3, 5, 7, 11, 13, 17, 19, 23];
const REAL = [
  { id: 'r1', label: '32 + 211 = 3⁵', A: 243, B: -32 },
  { id: 'r2', label: '5⁵ + 3⁷ = 5312', A: 2187, B: -5312 },
  { id: 'r3', label: '3 + 5³ = 2⁷', A: 3, B: -128 },
] as const;
type Source = 'solution' | (typeof REAL)[number]['id'];

/** Ribet's step as bookkeeping: a prime leaves the level when p divides its exponent. */
export function LevelStripper() {
  const [source, setSource] = useState<Source>('solution');
  const [p, setP] = useState<5 | 7 | 11 | 13>(5);
  const [primes, setPrimes] = useState<readonly number[]>([3, 7, 11]);
  const [e, setE] = useState(1);
  const real = REAL.find((r) => r.id === source);
  const result = useMemo(() => {
    if (real) {
      const r = freyReport(BigInt(real.A), BigInt(real.B))!;
      return { ...stripLevel(r.local, p), before: r.conductor };
    }
    const s = hypotheticalLevel(new Map([[2, e], ...primes.map((q, i) => [q, 1 + (i % 2)] as [number, number])]), p);
    return { ...s, before: s.primes.reduce((n, q) => n * q.prime, BigInt(1)) };
  }, [real, p, primes, e]);
  const level = Number(result.level);
  const room = genusX0(level);
  const kept = result.primes.filter((q) => !q.stripped).map((q) => q.prime);

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-base">{real ? real.label : `suppose aᵖ + bᵖ = cᵖ with p = ${p}`}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {result.primes.map((q) => (
            <div key={q.prime.toString()} className="w-24 rounded-lg border p-2 text-center" style={{ borderColor: q.stripped ? INK.faint : INK.data, opacity: q.stripped ? 0.55 : 1 }}>
              <p className="font-mono text-xl font-bold" style={{ color: q.stripped ? INK.dim : INK.data, textDecoration: q.stripped ? 'line-through' : undefined }}>{q.prime.toString()}</p>
              <p className="font-mono text-xs">exponent {q.exponent}</p>
              <p className="text-[11px]" style={{ color: q.stripped ? INK.z : INK.fails }}>{q.stripped ? `${q.exponent} = ${p} × ${q.exponent / p}` : `not a multiple of ${p}`}</p>
            </div>
          ))}
        </div>
        <p className="text-center font-serif text-xl">
          level {num(result.before)} → <Ink c={room === 0 ? INK.fails : INK.z}>{num(result.level)}</Ink>
        </p>
        <Key items={[[INK.data, 'stays in the level'], [INK.z, 'removed: p divides its exponent']]} />
      </Board>
      <DemoControls>
        <OptionGroup
          aria-label="Where the curve comes from"
          options={[{ value: 'solution', label: 'A supposed solution' }, ...REAL.map((r) => ({ value: r.id as Source, label: r.label }))]}
          value={source}
          onValueChange={(v) => setSource(v)}
        />
        <OptionGroup aria-label="Prime p" options={([5, 7, 11, 13] as const).map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={setP} />
        {!real && (
          <>
            <div>
              <p className="mb-2 text-xs text-muted-foreground">Odd primes that divide a, b or c</p>
              <div className="flex flex-wrap gap-2">
                {ODD.map((q) => (
                  <ToggleButton key={q} aria-label={`${q} divides abc`} pressed={primes.includes(q)} onPressedChange={(on) => setPrimes((s) => (on ? [...s, q] : s.filter((r) => r !== q)))}>
                    {q}
                  </ToggleButton>
                ))}
              </div>
            </div>
            <LabeledSlider label="How often 2 divides the even one" value={e} min={1} max={4} onValueChange={setE} />
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={num(result.level)} label="level after stripping" tone="amber" />
          <DemoStat value={room} label="independent forms at that level" alarming={room === 0} />
        </div>
        <DemoCallout tone={real ? 'emerald' : 'rose'}>
          {real
            ? `A real sum. ${kept.length === result.primes.length ? `No exponent is a multiple of ${p}, so nothing is removed` : `The primes ${kept.join(', ')} stay, because their exponents are not multiples of ${p}`}. Level ${num(result.level)} has room for ${room} independent form${room === 1 ? '' : 's'}, so there is no contradiction.`
            : `In a supposed solution every odd prime of abc enters the discriminant with exponent 2p times something. All of them go, whichever primes you choose. The prime 2 has exponent ${2 * p * e} − 8 = ${2 * p * e - 8}, which is never a multiple of ${p}, so it stays. The level is always 2, and level 2 has no forms.`}
        </DemoCallout>
        <DemoNote>
          The minimal discriminant of the Frey curve of a solution is (abc)²ᵖ/2⁸. Ribet’s theorem also needs the p-torsion of the curve to be irreducible, which Barry Mazur’s work guarantees for p ≥ 5.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
