'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bitLength } from '@/lib/crypto/bigint';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { buildKey, keyGenSteps, keySizeTable } from '@/lib/crypto/rsa';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { EncryptCards, runEncryption } from './EncryptCards';
import { KeyCards } from './KeyCards';
import { MAX_MESSAGE, Working, capMessage, useGenerated } from './shared';

/**
 * Build an RSA key step by step: two primes, n, φ and λ, e, d, then encrypt and decrypt the
 * reader's message. Key generation runs across animation frames (one prime candidate per step),
 * so even 2048-bit keys do not freeze the page; the time shown is the computation time measured
 * while it ran. The seven cards light up in order when the reader presses Play.
 */

const SIZES = [16, 32, 64, 128, 512, 1024, 2048];
const EXPONENTS = ['65537', '17', '3'] as const;
type Exponent = (typeof EXPONENTS)[number];
const CARDS = 7;
const SECONDS_PER_CARD = 0.9;

export function MakeAKeyPair() {
  const [bits, setBits] = useState(32);
  const [seed, setSeed] = useState(1);
  const [eChoice, setEChoice] = useState<Exponent>('65537');
  /** The exponent the current primes were drawn to suit. */
  const [primeE, setPrimeE] = useState<Exponent>('65537');
  const [message, setMessage] = useState('Hi!');
  const deferred = useDeferredValue(message);
  const [lit, setLit] = useState(CARDS);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);

  const gen = useGenerated(() => keyGenSteps(seededRng(seed * 4099 + bits), bits, BigInt(primeE)), `${seed}:${bits}:${primeE}`);
  const base = gen.value?.key ?? null;
  const e = BigInt(eChoice);
  const built = useMemo(() => (base ? buildKey(base.p, base.q, e) : null), [base, e]);
  const key = built && built.ok ? built.value : null;
  const run = useMemo(() => (key ? runEncryption(key, deferred) : null), [key, deferred]);

  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t >= SECONDS_PER_CARD) {
      const next = Math.min(CARDS, lit + 1);
      setClock(0);
      setLit(next);
      if (next >= CARDS) setRunning(false);
    } else setClock(t);
  }, running);

  const newPrimes = (e0: Exponent = eChoice) => {
    setPrimeE(e0);
    setSeed(freshSeed());
  };

  const table = keySizeTable();
  const nBits = base ? bitLength(base.n) : bits;
  // Trial division needs up to √n divisions: about 2^(bits/2).
  const trialDivisionLog10 = (nBits / 2) * Math.log10(2);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        {!base || !built ? (
          <Working>
            Searching for two {Math.floor(bits / 2)}-bit primes
            {gen.progress ? ` (${(gen.progress.p.candidates + gen.progress.q.candidates).toLocaleString('en-US')} candidates so far)` : ''}…
          </Working>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <KeyCards base={base} built={built} progress={gen.value?.progress ?? null} lit={lit} e={e} onPrimesForE={() => newPrimes(eChoice)} />
            {key && run ? (
              <EncryptCards key_={key} run={run} lit={lit} />
            ) : (
              <div className="rounded-lg border-2 border-slate-700 p-3 text-xs text-slate-400 md:col-span-2">
                Encryption needs a key: choose another e or draw new primes.
              </div>
            )}
          </div>
        )}
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && lit >= CARDS) {
              setLit(0);
              setClock(0);
            }
            setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            setLit((l) => (l >= CARDS ? 1 : l + 1));
          }}
          onReset={() => {
            setRunning(false);
            setLit(0);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<number>
            aria-label="Size of n in bits"
            options={SIZES.map((b) => ({ value: b, label: `${b}` }))}
            value={bits}
            onValueChange={(b) => {
              setBits(b);
              setPrimeE(eChoice);
            }}
          />
          <span className="text-xs text-muted-foreground">bits</span>
          <ActionButton onClick={() => newPrimes()}>New primes</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Public exponent e:</span>
          <OptionGroup<Exponent>
            aria-label="Public exponent"
            options={EXPONENTS.map((x) => ({ value: x, label: x }))}
            value={eChoice}
            onValueChange={setEChoice}
          />
        </div>
        <label className="block text-xs text-muted-foreground">
          Message to encrypt (up to {MAX_MESSAGE} characters)
          <input
            type="text"
            value={message}
            onChange={(ev) => setMessage(capMessage(ev.target.value))}
            className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            aria-label="Message to encrypt"
          />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={base ? `${nBits}` : '—'} label="bits in n" />
          <DemoStat value={base ? base.n.toString().length.toLocaleString('en-US') : '—'} label="decimal digits in n" />
          <DemoStat value={gen.ms !== null ? `${gen.ms < 10 ? gen.ms.toFixed(1) : Math.round(gen.ms).toLocaleString('en-US')} ms` : '—'} label="time to find the primes here" />
          <DemoStat
            value={run && run.blocks.length ? (run.identity && run.allMatch ? 'holds' : 'fails') : '—'}
            label="check: m^(ed) ≡ m (mod n)"
            alarming={!!run && run.blocks.length > 0 && !(run.identity && run.allMatch)}
          />
        </div>
        <DemoCallout tone={nBits < 2048 ? 'rose' : undefined}>
          {nBits < 2048 ? (
            <>
              A {nBits}-bit n is a toy: trial division alone needs at most √n ≈ 10<sup>{trialDivisionLog10.toFixed(1)}</sup> divisions, and the factoring methods
              in the next lesson are far faster. Real keys are 2048 bits or more.
            </>
          ) : (
            <>
              2048 bits is today’s minimum size for real RSA keys (about 112-bit security). Trial division would need about 10<sup>{trialDivisionLog10.toFixed(0)}</sup>{' '}
              divisions; the best known method, the number field sieve, needs roughly 2<sup>112</sup> operations.
            </>
          )}
        </DemoCallout>
        <div className="relative overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="pr-3 font-normal">RSA modulus</th>
                <th className="pr-3 font-normal">comparable security</th>
                <th className="font-normal" />
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r) => (
                <tr key={r.modulusBits} className={r.modulusBits === nBits ? 'font-semibold text-module' : ''}>
                  <td className="pr-3 font-mono">{r.modulusBits.toLocaleString('en-US')} bits</td>
                  <td className="pr-3 font-mono">{r.securityBits} bits</td>
                  <td className="text-muted-foreground">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-[10px] text-muted-foreground">Source: {table.source}.</div>
        </div>
        <DemoNote>
          Emerald values are public, orange ones private; sky is the message, rose the ciphertext. d is taken modulo λ(n), which PKCS#1 allows (modulo φ(n) works
          too). These primes come from a seeded generator so the page is repeatable; real keys need a secure random generator.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
