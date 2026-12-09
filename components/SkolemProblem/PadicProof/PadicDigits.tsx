'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { cn } from '@/lib/utils';
import { exampleById } from '@/lib/skolem/data';
import { padicAnalysis } from '@/lib/skolem/padic';
import { type ZeroKind, type ZeroReading, classZeros, usablePrimes } from '@/lib/skolem/padic-proof';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK } from '../shared/canvas';
import { keepPrime, PresetPrimePicker } from './PresetPrimePicker';

/**
 * The p-adic zeros of one class function f(x) = u(r + Tx), digit by digit. Natural zeros end in
 * 0s, negative ones in (p − 1)s; some are fractions that land on a true zero through another
 * class; and some show no pattern at all, which is where the proof loses track of them.
 */

const DEPTH = 16;

const KIND_TEXT: Record<ZeroKind, string> = {
  natural: 'a natural number',
  negative: 'a negative integer',
  'rational-hit': 'a fraction that lands on a true zero',
  rational: 'a fraction, not a zero of the sequence',
  unrecognised: 'no pattern: not recognisably rational',
};

const KIND_STYLE: Record<ZeroKind, string> = {
  natural: 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  negative: 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300',
  'rational-hit': 'border-rose-500/60 bg-teal-500/15 text-teal-700 dark:text-teal-300',
  rational: 'border-teal-500/60 bg-teal-500/15 text-teal-700 dark:text-teal-300',
  unrecognised: 'border-violet-500/70 bg-violet-500/20 text-violet-700 dark:text-violet-300',
};

const frac = (x: { num: bigint; den: bigint }) => (x.den === BigInt(1) ? x.num.toString() : `${x.num}/${x.den}`).replace('-', '−');

export function PadicDigits() {
  const [preset, setPreset] = useState('berstel');
  const rec = useMemo(() => {
    const e = exampleById(preset);
    return makeRecurrence(e.coeffs, e.init);
  }, [preset]);
  const primes = useMemo(() => usablePrimes(rec), [rec]);
  const [pChoice, setP] = useState(5);
  const p = keepPrime(pChoice, primes);
  const analysis = useMemo(() => padicAnalysis(rec, p, { searchTo: 400 }), [rec, p]);
  const candidates = useMemo(
    () => (analysis?.classes ?? []).filter((c) => c.status !== 'vanishing' && c.status !== 'excluded' && (c.bound ?? 1) > 0),
    [analysis]
  );
  const key = `${preset}/${p}`;
  const [picked, setPicked] = useState<{ key: string; r: number } | null>({ key: 'berstel/5', r: 21 });
  const fallback = (candidates.find((c) => c.status === 'open') ?? candidates[0])?.r ?? 0;
  const r = picked && picked.key === key && candidates.some((c) => c.r === picked.r) ? picked.r : fallback;
  const cls = candidates.find((c) => c.r === r) ?? null;
  const T = analysis?.L ?? 1;
  const readings = useMemo(() => (analysis && cls ? classZeros(rec, p, analysis.L, cls.r, analysis.zerosFound, DEPTH) : null), [rec, p, analysis, cls]);
  const unrecognised = readings?.filter((z) => z.kind === 'unrecognised').length ?? 0;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">
            Classes mod {T} where Strassmann allows a zero (violet: more than were found). The number after the colon is the bound.
          </p>
          <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
            {candidates.map((c) => (
              <button
                key={c.r}
                type="button"
                onClick={() => setPicked({ key, r: c.r })}
                aria-label={`Class ${c.r}`}
                aria-pressed={c.r === r}
                className={cn(
                  'h-7 min-w-[2.25rem] rounded border px-1 font-mono text-[11px] tabular-nums',
                  c.status === 'open'
                    ? 'border-violet-500/70 bg-violet-500/20 text-violet-700 dark:text-violet-300'
                    : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                  c.r === r && 'ring-2 ring-foreground/70'
                )}
              >
                {c.r}
                <span className="opacity-70">:{c.bound ?? '?'}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cls?.bound ?? '–'} label={`Strassmann’s bound for n ≡ ${r} (mod ${T})`} tone="emerald" />
          <DemoStat value={readings ? readings.length : '–'} label={`p-adic zeros found to ${DEPTH} digits`} tone="teal" />
          <DemoStat value={cls ? cls.zeros.join(', ') || 'none' : '–'} label="integer zeros in this class" tone="rose" />
          <DemoStat value={unrecognised} label="with no recognisable pattern" tone="violet" />
        </div>
        <div className="space-y-3">
          {readings === null && <p className="text-sm text-muted-foreground">The precision computed is not enough to read digits for this class.</p>}
          {readings?.length === 0 && <p className="text-sm text-muted-foreground">No p-adic zero in this class: the bound is not attained.</p>}
          {readings?.map((z, i) => <ZeroRow key={i} z={z} p={p} T={T} r={r} />)}
        </div>
      </div>
      <DemoControls>
        <PresetPrimePicker preset={preset} onPreset={setPreset} p={p} onPrime={setP} primes={primes} />
        <Legend>
          <Key colour={INK.zero}>an integer zero: digits end in 0s (natural) or in p − 1s (negative)</Key>
          <Key colour={INK.padic}>a fraction: the digits repeat</Key>
          <Key colour={INK.open}>no repeating pattern in the digits computed</Key>
        </Legend>
        <DigitsCallout readings={readings} p={p} r={r} T={T} />
        <DemoNote>
          Each zero x of f(x) = u({r} + {T}x) in ℤ<sub>p</sub> is written x = d₀ + d₁p + d₂p² + …, digits least significant first, found by Hensel-style lifting: a
          digit is kept only if f stays divisible by enough powers of p, using the exact class series. Repeating digits spell a rational number (for example, base 5
          …2223 is 1/2, since 2·(3 + 2·5 + 2·25 + …) = 1); patterns are recognised with period up to 4 after up to 4 digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ZeroRow({ z, p, T, r }: { z: ZeroReading; p: number; T: number; r: number }) {
  return (
    <div className="space-y-1.5 rounded-lg border p-2.5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={cn('rounded border px-1.5 py-0.5 font-medium', KIND_STYLE[z.kind])}>{KIND_TEXT[z.kind]}</span>
        <span className="text-muted-foreground">{explain(z, p, T, r)}</span>
      </div>
      <div className="flex flex-wrap gap-0.5" aria-label={`Base ${p} digits, least significant first: ${z.digits.join(', ')}`}>
        {z.digits.map((d, i) => (
          <span
            key={i}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded font-mono text-xs tabular-nums',
              z.kind === 'unrecognised' ? 'bg-violet-500/15' : z.kind === 'rational' || z.kind === 'rational-hit' ? 'bg-teal-500/15' : 'bg-rose-500/15'
            )}
          >
            {d}
          </span>
        ))}
        <span className="flex h-7 items-center px-1 text-xs text-muted-foreground">…</span>
      </div>
    </div>
  );
}

function explain(z: ZeroReading, p: number, T: number, r: number): string {
  if (z.kind === 'natural' && z.n !== null) return `x = ${z.x ? frac(z.x) : '?'}, so n = ${r} + ${T}·${z.x ? frac(z.x) : '?'} = ${z.n}`;
  if (z.kind === 'negative' && z.n !== null && z.x) return `x = ${frac(z.x)}, so n = ${r} + ${T}·(${frac(z.x)}) = ${String(z.n).replace('-', '−')}: the sequence run backwards hits zero`;
  if (z.kind === 'rational-hit' && z.x && z.n !== null)
    return `x = ${frac(z.x)}, so n = ${r} + ${T}·(${frac(z.x)}) = ${String(z.n).replace('-', '−')}, a true zero of the class n ≡ ${((z.n % T) + T) % T}`;
  if (z.kind === 'rational' && z.x) return `x = ${frac(z.x)}: ${z.n === null ? `${r} + ${T}x is not an integer` : `n = ${z.n}, but u(${z.n}) ≠ 0`}`;
  return `the first ${z.digits.length} base-${p} digits show no period`;
}

function DigitsCallout({ readings, p, r, T }: { readings: ZeroReading[] | null; p: number; r: number; T: number }) {
  if (!readings || readings.length === 0) {
    return <DemoCallout>Pick a violet class, where Strassmann’s bound is larger than the number of integer zeros found, to see what the extra zeros are.</DemoCallout>;
  }
  const odd = readings.filter((z) => z.kind === 'unrecognised');
  const hit = readings.find((z) => z.kind === 'rational-hit');
  if (odd.length) {
    return (
      <DemoCallout tone="violet">
        Strassmann’s theorem counts {odd.length === 1 ? 'this zero' : 'these zeros'} in the class n ≡ {r}, but the digits never settle. A natural number n would
        give x = (n − {r})/{T} with finitely many nonzero digits, and 0s after them, so a zero whose digits are still busy after {readings[0].digits.length} places
        is not a natural number below about {p}
        <sup>{readings[0].digits.length}</sup>·{T}. It could still be one far beyond that: more digits could turn to 0s at the millionth place. The theorem counts
        zeros without saying where they are, and this is the gap. It is why the proof is ineffective, in the same way as Roth’s theorem: see{' '}
        <Link href="/diophantine-approximation/ineffectivity" className="text-module hover:underline">
          Ineffectivity
        </Link>
        . Ruling such a zero out takes a different argument, a congruence:{' '}
        <Link href="/skolem-problem/skolem-meets-schanuel" className="text-module hover:underline">
          Skolem Meets Schanuel
        </Link>{' '}
        builds those certificates.
      </DemoCallout>
    );
  }
  if (hit && hit.x && hit.n !== null) {
    return (
      <DemoCallout tone="teal">
        A fraction in ℤ<sub>p</sub>: x = {frac(hit.x)}, and {r} + {T}·({frac(hit.x)}) = {hit.n}. The integer residue classes mod {T} are not separate inside ℤ
        <sub>p</sub> when {T} is not a power of {p}: the p-adic function of the class n ≡ {r} also passes through n = {hit.n}, which belongs to the class n ≡{' '}
        {((hit.n % T) + T) % T} as an integer. So this zero is one already counted there, seen a second time. Every zero here is accounted for.
      </DemoCallout>
    );
  }
  const fraction = readings.find((z) => z.kind === 'rational');
  if (fraction && fraction.x) {
    return (
      <DemoCallout tone="teal">
        Strassmann’s bound is met, but not only by integers: x = {frac(fraction.x)} is a zero of the p-adic function, and{' '}
        {fraction.n === null ? `${r} + ${T}x is not even an integer` : `n = ${fraction.n} is not a zero of the sequence`}. The theorem counts every zero in ℤ
        <sub>p</sub>, and fractions with denominators prime to {p} live there too. This one is recognised and harmless; the trouble starts when the digits show no
        pattern.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Every p-adic zero of this class is accounted for: integers whose digits end in 0s or in {p - 1}s, or fractions whose digits repeat. When that holds in every
      class, Strassmann’s bounds prove the list of zeros complete.
    </DemoCallout>
  );
}
