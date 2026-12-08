'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { add, degree, isNthPowerOverC, MAX_FERMAT_DEGREE, parsePoly, polyGcd, pow, rootMultiplicities, type Poly } from '@/lib/abc/poly';
import { INK } from '../shared/canvas';
import { PolyInput, PolyText } from './shared';

/**
 * Fermat for polynomials: try a and b, raise to the n-th power, add, and see whether the sum is an
 * n-th power. Over the complex numbers that happens exactly when every root multiplicity of
 * aⁿ + bⁿ is a multiple of n, which Yun's squarefree decomposition reads off exactly.
 */

const PAIRS = [
  { id: 'pyth', label: 't² − 1 and 2t', a: 't^2-1', b: '2t' },
  { id: 'lin', label: 't and t + 1', a: 't', b: 't+1' },
  { id: 'quad', label: 't² + 1 and t³', a: 't^2+1', b: 't^3' },
  { id: 'same', label: 't and t (not coprime)', a: 't', b: 't' },
] as const;
type PairId = (typeof PAIRS)[number]['id'];

type FermatResult =
  | { kind: 'error'; error: string }
  | { kind: 'ok'; c: Poly; d: number; coprime: boolean; mults: { multiplicity: number; count: number }[]; isPower: boolean };

export function FermatPolynomials() {
  const [pair, setPair] = useState<PairId | 'custom'>('pyth');
  const [aText, setAText] = useState<string>(PAIRS[0].a);
  const [bText, setBText] = useState<string>(PAIRS[0].b);
  const [n, setN] = useState(2);

  const pa = useMemo(() => parsePoly(aText), [aText]);
  const pb = useMemo(() => parsePoly(bText), [bText]);

  const result = useMemo((): FermatResult | null => {
    if (!pa.ok || !pb.ok) return null;
    const a = pa.poly;
    const b = pb.poly;
    const d = Math.max(degree(a), degree(b));
    if (d < 1) return { kind: 'error', error: 'Use at least one non-constant polynomial.' };
    if (d * n > MAX_FERMAT_DEGREE) return { kind: 'error', error: `That makes degree ${d * n}; keep n × degree at most ${MAX_FERMAT_DEGREE}.` };
    try {
      const c = add(pow(a, n), pow(b, n));
      const coprime = degree(polyGcd(a, b)) === 0;
      return { kind: 'ok', c, d, coprime, mults: rootMultiplicities(c), isPower: c.length > 0 && isNthPowerOverC(c, n) };
    } catch {
      return { kind: 'error', error: 'Too large to compute here.' };
    }
  }, [pa, pb, n]);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Pairs to try"
          options={[...PAIRS.map((p) => ({ value: p.id as PairId | 'custom', label: p.label })), { value: 'custom' as const, label: 'your own' }]}
          value={pair}
          onValueChange={(v) => {
            setPair(v);
            const p = PAIRS.find((x) => x.id === v);
            if (p) {
              setAText(p.a);
              setBText(p.b);
            }
          }}
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <PolyInput label="a(t)" value={aText} onChange={(v) => { setAText(v); setPair('custom'); }} error={pa.ok ? null : pa.error} colour={INK.a} />
          <PolyInput label="b(t)" value={bText} onChange={(v) => { setBText(v); setPair('custom'); }} error={pb.ok ? null : pb.error} colour={INK.b} />
        </div>
        <LabeledSlider label="Exponent n" value={n} min={1} max={9} step={1} onValueChange={(v) => setN(Math.round(v))} displayValue={`n = ${n}`} />
      </DemoControls>
      <div className="space-y-3 p-4">
        {result?.kind === 'ok' ? (
          <>
            <div className="rounded-lg border p-3">
              <div className="mb-1 text-xs text-muted-foreground">
                c = a<sup>{n}</sup> + b<sup>{n}</sup>
              </div>
              <PolyText p={result.c} colour={INK.c} />
            </div>
            <div className="text-sm">
              <div className="mb-1 text-xs text-muted-foreground">Roots of c, by multiplicity (exact):</div>
              {result.mults.length === 0 ? (
                <span className="text-muted-foreground">c is constant.</span>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {result.mults.map((m) => (
                    <li
                      key={m.multiplicity}
                      className={`rounded border px-2 py-0.5 font-mono text-xs ${m.multiplicity % n === 0 ? 'border-emerald-500/60' : 'border-rose-500/60'}`}
                    >
                      {m.count} root{m.count === 1 ? '' : 's'} × multiplicity {m.multiplicity}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DemoStat value={result.isPower ? 'yes' : 'no'} label={`is c an n-th power?`} tone={result.isPower ? 'emerald' : 'rose'} />
              <DemoStat value={`${n}·${result.d} = ${n * result.d}`} label="n × the degree of a, b" />
              <DemoStat value={3 * result.d - 1} label="most n₀(abc) − 1 could be" />
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{result?.kind === 'error' ? result.error : 'Type two polynomials in t.'}</p>
        )}
      </div>
      <DemoControls>
        {result?.kind === 'ok' && <FermatCallout n={n} d={result.d} isPower={result.isPower} coprime={result.coprime} />}
        <DemoNote>
          If aⁿ + bⁿ = cⁿ with coprime polynomials of degree at most d, Mason–Stothers applied to the triple aⁿ, bⁿ, cⁿ gives
          n·d ≤ n₀(aⁿbⁿcⁿ) − 1 = n₀(abc) − 1 ≤ 3d − 1, impossible once n ≥ 3. A polynomial is an n-th power over the complex
          numbers exactly when every root occurs a multiple of n times.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FermatCallout({ n, d, isPower, coprime }: { n: number; d: number; isPower: boolean; coprime: boolean }) {
  if (!coprime && isPower)
    return (
      <DemoCallout tone="rose">
        c is an n-th power, but a and b share a factor, so this is just a scaled-up trivial solution (like tⁿ + tⁿ = 2tⁿ). Fermat
        for polynomials is about coprime a and b.
      </DemoCallout>
    );
  if (n === 1) return <DemoCallout>With n = 1 anything works: c = a + b is always a first power.</DemoCallout>;
  if (n === 2)
    return isPower ? (
      <DemoCallout tone="emerald">
        Every root of c has even multiplicity, so c is a perfect square: a Pythagorean triple of polynomials. These exist in
        abundance, as for whole numbers, because 2d ≤ 3d − 1 leaves room.
      </DemoCallout>
    ) : (
      <DemoCallout>
        Not a square this time. For n = 2 the counting allows solutions, and (t² − 1)² + (2t)² = (t² + 1)² is one.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="violet">
      {isPower
        ? 'c is an n-th power, which the theorem forbids for coprime non-constant a and b: check that a and b really are coprime and not both constant multiples of one polynomial.'
        : `Some root of c has multiplicity that is not a multiple of ${n}, so c is not an n-th power. It never can be: a solution would need ${n}·${d} = ${n * d} ≤ ${3 * d - 1}, and ${n}d > 3d − 1 for every n ≥ 3.`}
    </DemoCallout>
  );
}
