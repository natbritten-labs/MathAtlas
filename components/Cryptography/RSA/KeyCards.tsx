'use client';

import React from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { bitLength } from '@/lib/crypto/bigint';
import { inverseSteps, millerRabinTrace, type KeyGenProgress, type Outcome, type PrimeSearchStats, type RsaKey } from '@/lib/crypto/rsa';
import { INK } from '../shared/canvas';
import { Line, Num, StepCard } from './shared';

/**
 * Cards 1–5 of the key builder: the primes, n, φ and λ, the public exponent, and d with the
 * extended Euclidean algorithm. Public values are emerald, private ones orange.
 */

/** Below this many bits a prime is proved prime by the fixed Miller–Rabin bases (3.3 × 10²⁴ ≈ 2⁸¹). */
const PROOF_BITS = 81;

function PrimeLine({ name, p, stats }: { name: string; p: bigint; stats: PrimeSearchStats | null }) {
  const small = bitLength(p) <= 32;
  const trace = small ? millerRabinTrace(p, BigInt(2)) : null;
  return (
    <div className="space-y-0.5">
      <Line name={`${name} =`}>
        <Num value={p} colour={INK.secret} max={80} /> <span className="text-slate-500">({bitLength(p)} bits)</span>
      </Line>
      {stats && (
        <div className="text-[11px] text-slate-400">
          {stats.candidates.toLocaleString('en-US')} odd candidate{stats.candidates === 1 ? '' : 's'} tried: {stats.smallFactor.toLocaleString('en-US')}{' '}
          divisible by a prime below 100, {stats.failedMillerRabin.toLocaleString('en-US')} failed Miller–Rabin
          {stats.badForE > 0 ? `, ${stats.badForE} prime but unsuitable for e` : ''}.
        </div>
      )}
      {trace && (
        <div className="break-all font-mono text-[11px] text-slate-400">
          {name} − 1 = 2<sup>{trace.s}</sup> · {trace.d.toString()}; base 2: {trace.sequence.map((x) => (x === p - BigInt(1) ? `${name}−1` : x.toString())).join(' → ')}{' '}
          <span style={{ color: trace.passes ? INK.public : INK.attack }}>{trace.passes ? 'passes' : 'fails'}</span>
        </div>
      )}
    </div>
  );
}

export function KeyCards({
  base,
  built,
  progress,
  lit,
  e,
  onPrimesForE,
}: {
  /** The primes and generation record (built with the exponent the primes were drawn for). */
  base: RsaKey;
  /** The key for the currently chosen e, or why that e is refused for these primes. */
  built: Outcome<RsaKey>;
  progress: KeyGenProgress | null;
  lit: number;
  e: bigint;
  onPrimesForE: () => void;
}) {
  const { p, q, n, phi, lambda } = base;
  const primeBits = bitLength(p);
  const euclid = built.ok && bitLength(n) <= 64 ? inverseSteps(e, lambda) : null;
  return (
    <>
      <StepCard index={1} title="Two secret primes p and q" lit={lit >= 1} colour={INK.secret}>
        <PrimeLine name="p" p={p} stats={progress?.p ?? null} />
        <PrimeLine name="q" p={q} stats={progress?.q ?? null} />
        <div className="text-[11px] text-slate-400">
          {primeBits <= PROOF_BITS
            ? 'Miller–Rabin with the twelve bases 2, 3, 5, …, 37 is a proof of primality at this size.'
            : 'Probably prime: twelve fixed Miller–Rabin bases and sixteen random ones; a composite survives each random base with chance at most 1 in 4.'}
        </div>
      </StepCard>

      <StepCard index={2} title="Multiply: n = p × q (public)" lit={lit >= 2} colour={INK.public}>
        <Line name="n =">
          <Num value={n} colour={INK.public} max={120} />
        </Line>
        <div className="text-[11px] text-slate-400">
          {bitLength(n)} bits, {n.toString().length} decimal digits. Multiplying took one step; undoing it is factoring.
        </div>
      </StepCard>

      <StepCard index={3} title="φ(n) and λ(n) (private)" lit={lit >= 3} colour={INK.secret}>
        <Line name="φ(n) = (p − 1)(q − 1) =">
          <Num value={phi} colour={INK.secret} max={120} />
        </Line>
        <Line name="λ(n) = lcm(p − 1, q − 1) =">
          <Num value={lambda} colour={INK.secret} max={120} />
        </Line>
        <div className="text-[11px] text-slate-400">
          λ(n) divides φ(n) (here φ/λ = {(phi / lambda).toString()}). Anyone who knows p and q can compute these; from n alone, no one knows how.
        </div>
      </StepCard>

      <StepCard index={4} title="Public exponent e" lit={lit >= 4} colour={INK.public}>
        <Line name="e =">
          <Num value={e} colour={INK.public} />
          <span className="text-slate-500"> = {e.toString(2)} in binary</span>
        </Line>
        {built.ok ? (
          <div className="text-[11px] text-slate-400">gcd(e, λ(n)) = 1, so e has an inverse modulo λ(n). The public key is the pair (n, e).</div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs" style={{ color: INK.attack }}>
              Refused: {built.reason}
            </div>
            <ActionButton onClick={onPrimesForE}>New primes that suit e = {e.toString()}</ActionButton>
          </div>
        )}
      </StepCard>

      <StepCard index={5} title="Private exponent d = e⁻¹ mod λ(n)" lit={lit >= 5} colour={INK.secret}>
        {built.ok ? (
          <>
            <Line name="d =">
              <Num value={built.value.d} colour={INK.secret} max={120} />
            </Line>
            <div className="text-[11px] text-slate-400">
              Check: e × d mod λ(n) = {((e * built.value.d) % lambda).toString()}. CRT parts: d mod (p − 1), d mod (q − 1) and q⁻¹ mod p.
            </div>
            {euclid && (
              <div className="relative overflow-x-auto">
                <table className="mt-1 w-full font-mono text-[11px]">
                  <thead>
                    <tr className="text-left text-slate-500">
                      <th className="pr-3 font-normal">quotient</th>
                      <th className="pr-3 font-normal">remainder r</th>
                      <th className="font-normal">t, with r ≡ t·e</th>
                    </tr>
                  </thead>
                  <tbody>
                    {euclid.rows.map((row, i) => (
                      <tr key={i} style={{ color: row.r === BigInt(1) ? INK.secret : undefined }} className="text-slate-300">
                        <td className="pr-3">{row.quotient === null ? '' : row.quotient.toString()}</td>
                        <td className="pr-3">{row.r.toString()}</td>
                        <td>{row.t.toString().replace('-', '−')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="text-[11px] text-slate-400">
                  Extended Euclid on λ(n) and e: the row with remainder 1 gives t ≡ e⁻¹; reduced mod λ(n) that is d.
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-xs text-slate-400">— no d exists for this e with these primes.</div>
        )}
      </StepCard>
    </>
  );
}
