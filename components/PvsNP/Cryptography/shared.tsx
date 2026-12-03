'use client';

import React from 'react';
import { squaringChain } from '@/lib/pnp/crypto';
import { duration, fromLog10, grouped, groupedBig } from '../Randomness/shared';
import { INK } from '../shared/canvas';

/** Formatting and small pieces shared by the Secrets and One-Way Functions demos. */

export { duration, fromLog10, grouped, groupedBig };

/** Operations a fast processor core performs in a second: the rate used for every "how long would that take". */
export const OPS_PER_SECOND = 1e9;
const SECONDS_PER_YEAR = 365.25 * 86400;
/** log₁₀ of the operations performed in the age of the universe (13.8 billion years) at OPS_PER_SECOND. */
export const UNIVERSE_LOG10_OPS = Math.log10(13.8e9 * SECONDS_PER_YEAR * OPS_PER_SECOND);

/** A count given by its base-10 logarithm, as a time at OPS_PER_SECOND. */
export function timeForLog10Ops(log10Ops: number): string {
  const log10Seconds = log10Ops - Math.log10(OPS_PER_SECOND);
  if (log10Seconds > 12) return `${fromLog10(log10Seconds - Math.log10(SECONDS_PER_YEAR))} years`;
  return duration(10 ** log10Seconds);
}

/** A whole number of operations: grouped digits when short, powers of ten when long. */
export function count(n: number): string {
  return n < 1e7 ? grouped(Math.round(n)) : fromLog10(Math.log10(n));
}

/** A long number that may wrap anywhere, in monospace. */
export function Num({ value, color }: { value: bigint | string; color?: string }) {
  return (
    <span className="break-all font-mono tabular-nums" style={color ? { color } : undefined}>
      {typeof value === 'bigint' ? value.toString() : value}
    </span>
  );
}

/**
 * base^exp mod m by repeated squaring, one row per binary digit of the
 * exponent. The rows come from the same squaringChain the tests check.
 */
export function SquaringChain({
  base,
  exp,
  modulus,
  color = INK.easy,
  caption,
}: {
  base: bigint;
  exp: bigint;
  modulus: bigint;
  color?: string;
  caption: React.ReactNode;
}) {
  const chain = squaringChain(base, exp, modulus);
  return (
    <div className="rounded-lg border border-white/10 p-3" style={{ background: INK.panel }}>
      <div className="mb-2 text-xs" style={{ color: INK.text }}>
        {caption}
      </div>
      <div className="max-h-52 overflow-auto">
        <table className="w-full border-collapse font-mono text-[11px] tabular-nums" style={{ color: INK.dim }}>
          <thead>
            <tr className="text-left">
              <th className="py-0.5 pr-3 font-normal">bit</th>
              <th className="py-0.5 pr-3 font-normal">step</th>
              <th className="py-0.5 pr-3 font-normal">exponent so far</th>
              <th className="py-0.5 font-normal">value</th>
            </tr>
          </thead>
          <tbody>
            {chain.steps.map((step, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className="py-0.5 pr-3" style={{ color: step.bit ? INK.text : INK.muted }}>
                  {step.bit}
                </td>
                <td className="whitespace-nowrap py-0.5 pr-3">
                  {i === 0 ? 'start' : step.multiplied === null ? 'square' : 'square, × base'}
                </td>
                <td className="py-0.5 pr-3">{step.exponent.toString()}</td>
                <td className="py-0.5" style={{ color: i === chain.steps.length - 1 ? color : INK.text }}>
                  {(step.multiplied ?? step.squared).toString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 text-[11px]" style={{ color: INK.dim }}>
        {chain.steps.length} binary digits, {chain.multiplications} modular multiplications.
      </div>
    </div>
  );
}
