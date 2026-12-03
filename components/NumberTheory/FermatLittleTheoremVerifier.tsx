'use client';

import { useState, useMemo } from 'react';
import { modPow } from '@/lib/number-theory/modular';
import { RangeInput } from '@/components/shared/DemoControls';

const SMALL_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

export function FermatLittleTheoremVerifier() {
  const [p, setP] = useState(7);
  const [a, setA] = useState(3);
  const [showCarmichael, setShowCarmichael] = useState(false);

  const sequence = useMemo(() => {
    const m = showCarmichael ? 561 : p;
    const exp = showCarmichael ? 560 : p - 1;
    const values: Array<{ exp: number; value: number }> = [];
    for (let e = 1; e <= exp; e++) {
      values.push({ exp: e, value: modPow(a, e, m) });
    }
    return values;
  }, [a, p, showCarmichael]);

  const modulus = showCarmichael ? 561 : p;
  const finalExp = showCarmichael ? 560 : p - 1;
  const finalValue = sequence.length > 0 ? sequence[sequence.length - 1].value : 0;

  const carmichaelBases = useMemo(() => {
    if (!showCarmichael) return [];
    const bases: number[] = [];
    for (let b = 2; b < 561; b++) {
      if (modPow(b, 560, 561) === 1) bases.push(b);
    }
    return bases.slice(0, 20);
  }, [showCarmichael]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-md dark:bg-gray-800 space-y-4">
      <h3 className="text-lg font-semibold text-foreground">
        {"Fermat's Little Theorem Verifier"}
      </h3>

      <p className="text-sm text-muted-foreground">
        For prime <em>p</em> and 1 &le; <em>a</em> &lt; <em>p</em>:&ensp;
        <span className="font-mono font-semibold">a<sup>p-1</sup> &equiv; 1 (mod p)</span>
      </p>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="text-muted-foreground">
          Prime p
          <select
            value={p}
            onChange={(e) => {
              const newP = Number(e.target.value);
              setP(newP);
              setA((prev) => Math.min(prev, newP - 1));
            }}
            className="ml-2 rounded border border-gray-300 px-2 py-1 font-mono dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          >
            {SMALL_PRIMES.map((pr) => (
              <option key={pr} value={pr}>
                {pr}
              </option>
            ))}
          </select>
        </label>

        <label className="text-muted-foreground flex items-center gap-2">
          Base a = {a}
          <RangeInput
            min={1}
            max={p - 1}
            value={Math.min(a, p - 1)}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-32"
          />
        </label>

        <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={showCarmichael}
            onChange={(e) => setShowCarmichael(e.target.checked)}
            className="rounded accent-primary"
          />
          Carmichael n=561
        </label>
      </div>

      {showCarmichael && (
        <div className="rounded bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-900/20 dark:text-rose-300">
          561 = 3 &times; 11 &times; 17 is composite, yet a<sup>560</sup> &equiv; 1 (mod 561)
          for many bases. First few: {carmichaelBases.map((b) => b).join(', ')}...
        </div>
      )}

      <div className="text-sm text-muted-foreground">
        Sequence: {a}<sup>1</sup>, {a}<sup>2</sup>, &hellip;, {a}
        <sup>{finalExp}</sup> mod {modulus}
      </div>

      <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
        {sequence.map(({ exp, value }) => {
          const isFinal = exp === finalExp;
          const hue = (value / modulus) * 360;
          return (
            <span
              key={exp}
              className={
                'inline-flex items-center justify-center rounded-md px-2 py-1 text-xs font-mono transition-all ' +
                (isFinal
                  ? 'ring-2 ring-amber-500 bg-amber-100 text-amber-900 font-bold dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-400'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300')
              }
              style={
                !isFinal
                  ? { backgroundColor: `hsl(${hue}, 30%, 90%)` }
                  : undefined
              }
              title={`${a}^${exp} mod ${modulus} = ${value}`}
            >
              {value}
            </span>
          );
        })}
      </div>

      <div className="rounded bg-amber-50 px-4 py-3 text-center dark:bg-amber-900/20">
        <span className="text-sm text-muted-foreground">
          {a}<sup>{finalExp}</sup> mod {modulus} =
        </span>{' '}
        <span
          className={
            'text-2xl font-bold ' +
            (finalValue === 1
              ? 'text-green-600 dark:text-green-400'
              : 'text-rose-600 dark:text-rose-400')
          }
        >
          {finalValue}
        </span>
        <span className="ml-2 text-sm text-muted-foreground">
          {finalValue === 1 ? '(= 1 as expected)' : '(\u2260 1)'}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        {"Fermat's little theorem guarantees a"}
        <sup>p&minus;1</sup> &equiv; 1 (mod p) when p is prime and gcd(a, p) = 1.
        Carmichael numbers are composites that fool this test for many bases.
      </p>
    </div>
  );
}
