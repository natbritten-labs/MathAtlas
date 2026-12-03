'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { mod } from '@/lib/crypto/bigint';
import { squareRootStep } from '@/lib/crypto/factoring';
import { INK } from '../shared/canvas';
import { Dark, Line, Num } from './shared';
import type { SieveRun } from './TheSieve';

/**
 * The last stage: a dependency gives relations X₁² ≡ v₁, …, Xₖ² ≡ vₖ (mod n) whose values multiply
 * to a perfect square. Then x = X₁⋯Xₖ and y = √(v₁⋯vₖ), computed from the halved exponents, satisfy
 * x² ≡ y² (mod n). If x ≢ ±y, gcd(x − y, n) is a proper factor; otherwise try the next dependency.
 */

const SHOW = 8;

export function RootPanel({ run }: { run: SieveRun }) {
  const { n, p, q, qs } = run;
  const { base, relations, dependencies } = qs.state;
  const [index, setIndex] = useState(0);
  const deps = dependencies;
  const rows = deps[index] ?? null;
  const step = useMemo(() => (rows ? squareRootStep(n, base, relations, rows) : null), [n, base, relations, rows]);

  if (!rows || !step) {
    return (
      <Dark>
        <div className="py-6 text-center text-sm text-slate-400">No dependency to show (—): the sieve found none for this number. Try a new number.</div>
      </Dark>
    );
  }

  // Exponents of the product, then halved for y.
  const totals = new Array<number>(base.length + 1).fill(0);
  for (const r of rows) relations[r].exponents.forEach((e, i) => (totals[i] += e));
  const plusY = step.x === step.y;
  const minusY = step.x === mod(-step.y, n);
  const split = step.g > BigInt(1) && step.g < n;

  return (
    <>
      <Dark>
        <div className="text-xs text-slate-300">
          Dependency {index + 1} of {deps.length}: relations {rows.map((r) => r + 1).join(', ')}.
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full font-mono text-[11px]">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="pr-2 font-normal">#</th>
                <th className="pr-2 font-normal">X</th>
                <th className="font-normal">X² − n, factored</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, SHOW).map((r) => {
                const rel = relations[r];
                return (
                  <tr key={r} className="text-slate-200">
                    <td className="pr-2 align-top text-slate-500">{r + 1}</td>
                    <td className="break-all pr-2 align-top" style={{ color: INK.plain }}>
                      {rel.X.toString()}
                    </td>
                    <td className="break-all align-top">
                      {rel.exponents[0] % 2 ? '−' : ''}
                      {base
                        .map((b, j) => [b.p, rel.exponents[j + 1]] as [number, number])
                        .filter(([, e]) => e > 0)
                        .map(([pp, e], j) => (
                          <React.Fragment key={pp}>
                            {j > 0 && ' · '}
                            {pp}
                            {e > 1 && <sup>{e}</sup>}
                          </React.Fragment>
                        ))}
                    </td>
                  </tr>
                );
              })}
              {rows.length > SHOW && (
                <tr>
                  <td colSpan={3} className="font-sans text-slate-500">
                    … and {rows.length - SHOW} more
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="space-y-1 rounded-lg border p-3 text-xs" style={{ borderColor: 'rgba(148, 163, 184, 0.35)' }}>
          <Line name="the product of the values is a square:">
            <span className="break-all font-mono">
              {totals[0] % 2 ? '−' : ''}
              {base
                .map((b, j) => [b.p, totals[j + 1]] as [number, number])
                .filter(([, e]) => e > 0)
                .map(([pp, e], j) => (
                  <React.Fragment key={pp}>
                    {j > 0 && ' · '}
                    {pp}
                    <sup>{e}</sup>
                  </React.Fragment>
                ))}
            </span>
            <span className="text-slate-400"> (every exponent even)</span>
          </Line>
          <Line name="x = product of the X, mod n =">
            <Num value={step.x} colour={INK.plain} />
          </Line>
          <Line name="y = the same primes with half the exponents, mod n =">
            <Num value={step.y} colour={INK.plain} />
          </Line>
          <Line name="check: x² − y² mod n =">
            <span className="font-mono">{mod(step.x * step.x - step.y * step.y, n).toString()}</span>
          </Line>
          <Line name="gcd(x − y, n) =">
            <Num value={step.g} colour={split ? INK.attack : undefined} />
          </Line>
          <div style={{ color: split ? INK.attack : '#cbd5e1' }}>
            {split
              ? `Split: n = ${step.g} × ${n / step.g}.`
              : plusY
                ? 'Unlucky: x ≡ y (mod n), so the gcd is n. Try the next dependency.'
                : minusY
                  ? 'Unlucky: x ≡ −y (mod n), so the gcd is 1. Try the next dependency.'
                  : 'The gcd is trivial. Try the next dependency.'}
          </div>
          {split && (
            <Line name="true primes (revealed):">
              <Num value={p} colour={INK.secret} /> <span className="text-slate-400">and</span> <Num value={q} colour={INK.secret} />
            </Line>
          )}
        </div>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setIndex((i) => (i + deps.length - 1) % deps.length)} disabled={deps.length < 2}>
            Previous dependency
          </ActionButton>
          <ActionButton primary onClick={() => setIndex((i) => (i + 1) % deps.length)} disabled={deps.length < 2}>
            Next dependency
          </ActionButton>
        </div>
        <DemoCallout>
          x² ≡ y² means n divides (x − y)(x + y). Each of p and q divides one of the two factors; when they go to different factors, the gcd splits n. For a
          random dependency that happens about half the time, so a handful of spare dependencies makes failure very unlikely.
        </DemoCallout>
        <DemoNote>
          y is computed from the exponents, never by taking a square root modulo n (which would itself need the factors). Blue numbers are what Eve computes;
          the true primes, in orange, are shown only as a check.
        </DemoNote>
      </DemoControls>
    </>
  );
}
