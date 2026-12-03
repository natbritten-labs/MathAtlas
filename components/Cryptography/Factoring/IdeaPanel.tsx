'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { factorSmall } from '@/lib/crypto/bigint';
import { combineSquares } from '@/lib/crypto/factoring';
import { INK } from '../shared/canvas';
import { Dark, Line, Num } from './shared';

/**
 * The idea behind the sieve, on the classic n = 1649. Each x just above √1649 ≈ 40.6 gives
 * x² − 1649, a small number. Pick some whose product is a perfect square y²; then
 * (∏x)² ≡ y² (mod 1649), and gcd(∏x − y, 1649) is usually a factor.
 */

const N = BigInt(1649);
const XS = Array.from({ length: 16 }, (_, i) => BigInt(41 + i));

/** A factorisation [prime, exponent][] written with superscripts: 2⁵ · 5². */
function Factored({ f, colour }: { f: [bigint, number][]; colour?: string }) {
  if (!f.length) return <span>1</span>;
  return (
    <span style={{ color: colour }}>
      {f.map(([p, e], i) => (
        <React.Fragment key={String(p)}>
          {i > 0 && ' · '}
          {p.toString()}
          {e > 1 && <sup>{e}</sup>}
        </React.Fragment>
      ))}
    </span>
  );
}

export function IdeaPanel() {
  const [chosen, setChosen] = useState<bigint[]>([BigInt(41), BigInt(43)]);
  const rows = useMemo(() => XS.map((x) => ({ x, v: x * x - N, f: factorSmall(x * x - N) })), []);
  const result = useMemo(() => combineSquares(N, chosen), [chosen]);

  // Exponents of the product, prime by prime.
  const totals = new Map<string, number>();
  for (const x of chosen) for (const [p, e] of factorSmall(x * x - N)) totals.set(p.toString(), (totals.get(p.toString()) ?? 0) + e);
  const totalList = [...totals.entries()].map(([p, e]) => [BigInt(p), e] as [bigint, number]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const odd = totalList.filter(([, e]) => e % 2 === 1).map(([p]) => p.toString());

  const toggle = (x: bigint) => setChosen((c) => (c.includes(x) ? c.filter((v) => v !== x) : [...c, x].sort((a, b) => (a < b ? -1 : 1))));
  const g = result?.g ?? null;
  const success = g !== null && g > BigInt(1) && g < N;

  return (
    <>
      <Dark>
        <div className="text-xs text-slate-300">
          n = 1649. Click values of x to multiply their x² − n together: the aim is a product whose prime exponents are all even.
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {rows.map(({ x, v, f }) => {
            const on = chosen.includes(x);
            return (
              <button
                key={String(x)}
                type="button"
                onClick={() => toggle(x)}
                aria-pressed={on}
                className="rounded-md border px-2 py-1.5 text-left font-mono text-[11px] leading-tight transition-colors"
                style={{ borderColor: on ? INK.accent : 'rgba(148, 163, 184, 0.25)', background: on ? 'rgba(52, 211, 153, 0.12)' : 'transparent' }}
              >
                <div className="text-slate-400">
                  {x.toString()}² − n = <span className="text-slate-100">{v.toString()}</span>
                </div>
                <div className="text-slate-300">
                  = <Factored f={f} />
                </div>
              </button>
            );
          })}
        </div>
        <div className="space-y-1 rounded-lg border p-3 text-xs" style={{ borderColor: success ? INK.attack : 'rgba(148, 163, 184, 0.3)' }}>
          {chosen.length === 0 ? (
            <div className="text-slate-400">Nothing chosen yet.</div>
          ) : (
            <>
              <Line name="product of the chosen x² − n =">
                <span className="font-mono text-slate-100">{result ? result.product.toString() : '—'}</span> ={' '}
                <span className="font-mono">
                  <Factored f={totalList} />
                </span>
              </Line>
              {result && !result.square && (
                <div className="text-slate-400">
                  Not a square yet: the exponent of {odd.join(', ')} is odd.
                </div>
              )}
              {result && result.square && result.y !== null && (
                <>
                  <Line name="x = product of the chosen x, mod n =">
                    <Num value={result.x} colour={INK.plain} />
                  </Line>
                  <Line name="y = √product, mod n =">
                    <Num value={result.y} colour={INK.plain} />
                  </Line>
                  <Line name="so x² ≡ y² (mod n), and gcd(x − y, n) =">
                    <Num value={g} colour={success ? INK.attack : undefined} />
                  </Line>
                  <div style={{ color: success ? INK.attack : '#cbd5e1' }}>
                    {success
                      ? `A factor: 1649 = ${g} × ${N / (g as bigint)}.`
                      : 'Unlucky: x ≡ ±y, so the gcd is 1 or n. Try another combination.'}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setChosen([BigInt(41), BigInt(43)])}>41 and 43 (the classic)</ActionButton>
          <ActionButton onClick={() => setChosen([])}>Clear</ActionButton>
        </div>
        <DemoCallout>
          41² ≡ 32 and 43² ≡ 200, and 32 · 200 = 6400 = 80². So (41 · 43)² ≡ 80² (mod 1649), although 41 · 43 ≢ ±80, and gcd(41 · 43 − 80, 1649) = 17. A
          square-and-a-gcd beats searching for divisors: the sieve finds such products for numbers far too big to test by hand.
        </DemoCallout>
        <DemoNote>
          Green marks the chosen values. Values with a large prime factor such as 467 or 131 can only help if another value supplies the same prime: that is
          why the sieve keeps only values built from small primes.
        </DemoNote>
      </DemoControls>
    </>
  );
}
