'use client';

import { useState, useMemo } from 'react';
import { gcd, lcm } from '@/lib/number-theory/divisibility';
import { primeFactorization } from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

function formatFactors(factors: Array<{ prime: number; exponent: number }>): string {
  return factors.map(({ prime, exponent }) => exponent === 1 ? `${prime}` : `${prime}^${exponent}`).join(' \u00d7 ');
}

export function GCDLCMRelationship() {
  const [a, setA] = useState(36);
  const [b, setB] = useState(48);

  const g = useMemo(() => gcd(a, b), [a, b]);
  const l = useMemo(() => lcm(a, b), [a, b]);
  const facA = useMemo(() => primeFactorization(a), [a]);
  const facB = useMemo(() => primeFactorization(b), [b]);

  // Build maps: prime -> exponent
  const mapA = useMemo(() => {
    const m = new Map<number, number>();
    facA.factors.forEach(f => m.set(f.prime, f.exponent));
    return m;
  }, [facA]);

  const mapB = useMemo(() => {
    const m = new Map<number, number>();
    facB.factors.forEach(f => m.set(f.prime, f.exponent));
    return m;
  }, [facB]);

  // All primes present in either
  const allPrimes = useMemo(() => {
    const s = new Set<number>();
    mapA.forEach((_, p) => s.add(p));
    mapB.forEach((_, p) => s.add(p));
    return [...s].sort((x, y) => x - y);
  }, [mapA, mapB]);

  // Partition into: only-A, shared, only-B
  const onlyA = useMemo(() => allPrimes.filter(p => mapA.has(p) && !mapB.has(p)), [allPrimes, mapA, mapB]);
  const shared = useMemo(() => allPrimes.filter(p => mapA.has(p) && mapB.has(p)), [allPrimes, mapA, mapB]);
  const onlyB = useMemo(() => allPrimes.filter(p => !mapA.has(p) && mapB.has(p)), [allPrimes, mapA, mapB]);

  const renderBadge = (prime: number, exp: number, color: string) => (
    <span key={`${prime}-${exp}`}
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${color}`}>
      {prime}
      {exp > 1 && <sup>{exp}</sup>}
    </span>
  );

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-4 text-lg font-semibold text-foreground">
        GCD &amp; LCM Relationship
      </h3>

      {/* Sliders */}
      <div className="mb-4 space-y-2">
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="w-16 font-medium">a = {a}</span>
          <RangeInput
            min={2}
            max={100}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="flex-1"
          />
        </label>
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="w-16 font-medium">b = {b}</span>
          <RangeInput
            min={2}
            max={100}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="flex-1"
          />
        </label>
      </div>

      {/* Factorizations */}
      <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded bg-blue-50 p-2 dark:bg-blue-900/20">
          <span className="font-semibold text-blue-700 dark:text-blue-300">{a}</span>
          <span className="text-muted-foreground"> = <MathText>{formatFactors(facA.factors)}</MathText></span>
        </div>
        <div className="rounded bg-emerald-50 p-2 dark:bg-emerald-900/20">
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">{b}</span>
          <span className="text-muted-foreground"> = <MathText>{formatFactors(facB.factors)}</MathText></span>
        </div>
      </div>

      {/* Venn diagram */}
      <div className="mb-4 flex items-stretch justify-center gap-0">
        {/* Only A */}
        <div className="flex min-h-[80px] min-w-[80px] flex-col items-center justify-center rounded-l-2xl border-2 border-r-0 border-blue-300 bg-blue-50 px-4 py-3 dark:border-blue-700 dark:bg-blue-900/20">
          <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-blue-500 dark:text-blue-400">
            Only a
          </span>
          <div className="flex flex-wrap justify-center gap-1">
            {onlyA.length === 0 && <span className="text-xs text-gray-400">--</span>}
            {onlyA.map(p => renderBadge(p, mapA.get(p)!, 'bg-blue-200 text-blue-800 dark:bg-blue-800 dark:text-blue-200'))}
          </div>
        </div>

        {/* Shared (intersection = GCD factors) */}
        <div className="flex min-h-[80px] min-w-[100px] flex-col items-center justify-center border-y-2 border-purple-300 bg-purple-50 px-4 py-3 dark:border-purple-700 dark:bg-purple-900/20">
          <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-purple-500 dark:text-purple-400">
            Shared (GCD)
          </span>
          <div className="flex flex-wrap justify-center gap-1">
            {shared.length === 0 && <span className="text-xs text-gray-400">coprime</span>}
            {shared.map(p => {
              const minExp = Math.min(mapA.get(p)!, mapB.get(p)!);
              return renderBadge(p, minExp, 'bg-purple-200 text-purple-800 dark:bg-purple-800 dark:text-purple-200');
            })}
          </div>
        </div>

        {/* Only B */}
        <div className="flex min-h-[80px] min-w-[80px] flex-col items-center justify-center rounded-r-2xl border-2 border-l-0 border-emerald-300 bg-emerald-50 px-4 py-3 dark:border-emerald-700 dark:bg-emerald-900/20">
          <span className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-500 dark:text-emerald-400">
            Only b
          </span>
          <div className="flex flex-wrap justify-center gap-1">
            {onlyB.length === 0 && <span className="text-xs text-gray-400">--</span>}
            {onlyB.map(p => renderBadge(p, mapB.get(p)!, 'bg-emerald-200 text-emerald-800 dark:bg-emerald-800 dark:text-emerald-200'))}
          </div>
        </div>
      </div>

      {/* GCD / LCM values */}
      <div className="mb-3 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-lg bg-purple-50 p-3 dark:bg-purple-900/20">
          <p className="text-xs font-semibold uppercase tracking-wide text-purple-500 dark:text-purple-400">
            gcd({a}, {b})
          </p>
          <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{g}</p>
        </div>
        <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-500 dark:text-amber-400">
            lcm({a}, {b})
          </p>
          <p className="text-2xl font-bold text-module">{l}</p>
        </div>
      </div>

      {/* Key identity */}
      <div className="rounded-lg bg-green-50 p-4 text-center dark:bg-green-900/30">
        <p className="text-sm font-semibold text-green-800 dark:text-green-300">
          gcd({a}, {b}) &times; lcm({a}, {b}) = {g} &times; {l} = {g * l}
        </p>
        <p className="text-sm font-semibold text-green-800 dark:text-green-300">
          {a} &times; {b} = {a * b}
        </p>
        <p className="mt-1 text-xs text-green-600 dark:text-green-400">
          {g * l === a * b ? 'Verified: gcd(a,b) \u00d7 lcm(a,b) = a \u00d7 b' : ''}
        </p>
      </div>
    </div>
  );
}
