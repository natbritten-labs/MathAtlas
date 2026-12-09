'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { formatBig } from '@/lib/skolem/bigint';
import { findRecurrence, generatingFunction, seriesOf } from '@/lib/skolem/closed-form';
import { OEIS_SEQUENCES } from '@/lib/skolem/data';
import { formatPoly, trim } from '@/lib/skolem/poly';

/** A generating function in ascending powers, with the denominator's constant term made positive. */
function fraction(num: readonly bigint[], den: readonly bigint[]): string {
  const flip = (trim(den)[0] ?? BigInt(1)) < BigInt(0);
  const neg = (p: readonly bigint[]) => p.map((c) => -c);
  const n = flip ? neg(num) : [...num];
  const d = flip ? neg(den) : [...den];
  const wrap = (p: bigint[]) => {
    const s = formatPoly(p, 'x', true);
    return trim(p).filter((c) => c !== BigInt(0)).length > 1 ? `(${s})` : s;
  };
  return `${wrap(n)} / ${wrap(d)}`;
}
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { formatRecurrence } from '../shared/format';

/**
 * Paste the first terms of a sequence and find the shortest linear recurrence they satisfy, by the
 * Berlekamp–Massey algorithm in exact rational arithmetic, then its rational generating function.
 */

const EXTRA: { label: string; text: string }[] = [
  { label: 'Squares', text: '0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121' },
  { label: 'Primes', text: '2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53' },
];

const MAX_TERMS = 60;
/** Berlekamp–Massey over ℚ grows quickly with the size of the input; this keeps a run near 0.1 s even on a phone-class CPU. */
const MAX_DIGITS = 300;

function parse(text: string): { values: bigint[]; error: string | null; note: string | null } {
  const parts = text
    .split(/[\s,;]+/)
    .map((s) => s.replace('−', '-').trim())
    .filter(Boolean);
  const values: bigint[] = [];
  let digits = 0;
  for (const p of parts.slice(0, MAX_TERMS)) {
    if (!/^-?\d{1,60}$/.test(p)) return { values, error: `“${p.slice(0, 20)}” is not a whole number`, note: null };
    digits += p.replace('-', '').length;
    if (digits > MAX_DIGITS) return { values, error: null, note: `Using the first ${values.length} terms: at most ${MAX_DIGITS} digits in all.` };
    values.push(BigInt(p));
  }
  return { values, error: null, note: null };
}

export function GuessTheRule() {
  const [text, setText] = useState(OEIS_SEQUENCES[0].terms.slice(0, 12).join(', '));
  const { values, error, note } = useMemo(() => parse(text), [text]);
  const found = useMemo(() => (values.length ? findRecurrence(values) : null), [values]);
  const gf = useMemo(() => {
    if (!found?.coeffs || found.order === 0 || values.length < found.order) return null;
    try {
      return generatingFunction(makeRecurrence(found.coeffs, values.slice(0, found.order)));
    } catch {
      return null;
    }
  }, [found, values]);
  const confirmed = !!found && found.order > 0 && values.length >= 2 * found.order + 2;
  const next = useMemo(() => (gf ? seriesOf(gf.numerator, gf.denominator, values.length + 5).slice(values.length) : []), [gf, values.length]);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <label className="block text-xs text-muted-foreground">
          Terms, separated by commas (up to {MAX_TERMS})
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            spellCheck={false}
            className="mt-1 block w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
          />
        </label>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
        {found && !error && (
          <div className="space-y-1 font-mono text-xs break-all">
            <p>
              <span className="text-muted-foreground">shortest recurrence: </span>
              {found.order === 0 ? 'u(n) = 0' : found.coeffs ? formatRecurrence(found.coeffs) : `coefficients ${found.rational.join(', ')}`}
            </p>
            {gf && (
              <p>
                <span className="text-muted-foreground">generating function: Σ u(n)xⁿ = </span>{fraction(gf.numerator, gf.denominator)}
              </p>
            )}
            {next.length > 0 && (
              <p>
                <span className="text-muted-foreground">it predicts next: </span>
                <span className="text-amber-600 dark:text-amber-400">{next.map((v) => formatBig(v, 16)).join(', ')}, …</span>
              </p>
            )}
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={values.length} label="terms given" />
          <DemoStat value={found ? found.order : '–'} label="order found" />
          <DemoStat value={found ? (confirmed ? 'yes' : 'no') : '–'} label="confirmed: at least 2 × order + 2 terms" tone={confirmed ? 'emerald' : 'violet'} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-1.5">
          {OEIS_SEQUENCES.map((s) => (
            <ActionButton key={s.id} onClick={() => setText(s.terms.slice(0, 14).join(', '))} title={`${s.name}, OEIS ${s.id}`}>
              {s.name.replace(' numbers', '').replace(' sequence', '')}
            </ActionButton>
          ))}
          {EXTRA.map((e) => (
            <ActionButton key={e.label} onClick={() => setText(e.text)}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <GuessCallout order={found?.order ?? 0} determined={confirmed} integral={!!found?.coeffs} count={values.length} />
        <DemoNote>
          Berlekamp–Massey (1968–69) finds the shortest recurrence in exact rational arithmetic. A recurrence of order L is pinned down by 2L terms, and almost any 2L numbers fit some
          recurrence of order L, so a guess is only confirmed by terms beyond those. Sequence data from the OEIS (oeis.org, CC BY-SA 4.0): Fibonacci A000045, Pell A000129, Tribonacci A000073,
          Padovan A000931, Perrin A001608, Berstel A007420.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function GuessCallout({ order, determined, integral, count }: { order: number; determined: boolean; integral: boolean; count: number }) {
  if (count === 0) return <DemoCallout>Type or paste some terms.</DemoCallout>;
  if (!determined) {
    return (
      <DemoCallout tone="violet">
        The shortest rule that fits has order {order}, about half the number of terms given, which is what any list of numbers allows. That is the signature of a
        sequence with no linear recurrence at all (the primes have none), or of too few terms: add more and see whether the order settles.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      {count} terms fit a recurrence of order {order}, with terms to spare
      {integral ? ' with integer coefficients' : ', though its coefficients are not all integers'}. Its generating function is a ratio of polynomials whose
      denominator is the characteristic polynomial read backwards, and expanding it reproduces every term.
    </DemoCallout>
  );
}
