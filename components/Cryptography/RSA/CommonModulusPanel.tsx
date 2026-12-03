'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitLength, gcd, modPow } from '@/lib/crypto/bigint';
import { fromUtf8, utf8 } from '@/lib/crypto/bytes';
import { seededRng } from '@/lib/crypto/random';
import { commonModulus, keyGenSteps, messageToNumber, numberToMessage } from '@/lib/crypto/rsa';
import { INK, SERIES } from '../shared/canvas';
import { Reveal, StepButtons, StepList, useStepper, type AttackStep } from './attack';
import { EveSees, Line, Num, TheFix, Working, capMessage, displayText, useGenerated } from './shared';

/**
 * Common modulus: two people are given the same n with different public exponents e₁ and e₂, and
 * Alice sends both the same message. With a·e₁ + b·e₂ = 1 (extended Euclid), Eve computes
 * c₁ᵃ · c₂ᵇ = m^(a·e₁ + b·e₂) = m mod n without ever factoring n.
 */

const BITS = 512;
const MAX_CHARS = 60;
const SECOND_EXPONENTS = [17, 257, 3, 5, 7].map((x) => BigInt(x));

const minus = (x: bigint) => x.toString().replace('-', '−');

export function CommonModulusPanel() {
  const gen = useGenerated(() => keyGenSteps(seededRng(2_000_512), BITS), 'common-512');
  const key = gen.value?.key ?? null;
  const [message, setMessage] = useState('Salaries rise 4% in June');
  const deferred = useDeferredValue(message);
  const stepper = useStepper(4);

  const run = useMemo(() => {
    if (!key) return null;
    const e2 = SECOND_EXPONENTS.find((x) => gcd(x, key.lambda) === BigInt(1)) ?? null;
    const m = deferred ? messageToNumber(utf8(deferred), key.n) : null;
    if (e2 === null || m === null) return { e2, m, c1: null, c2: null, attack: null };
    const c1 = modPow(m, key.e, key.n);
    const c2 = modPow(m, e2, key.n);
    return { e2, m, c1, c2, attack: commonModulus(c1, c2, key.e, e2, key.n) };
  }, [key, deferred]);

  if (!key || !run) {
    return (
      <div style={{ background: INK.background }}>
        <Working>Making a {BITS}-bit modulus…</Working>
      </div>
    );
  }

  const ok = run.attack && run.attack.ok ? run.attack.value : null;
  const recoveredText = ok ? fromUtf8(numberToMessage(ok.m)) : null;

  const steps: AttackStep[] = [
    {
      title: 'Find a and b with a·e₁ + b·e₂ = 1',
      body: ok ? (
        <div className="font-mono text-slate-300">
          ({minus(ok.a)}) × {key.e.toString()} + ({minus(ok.b)}) × {run.e2?.toString()} = {(ok.a * key.e + ok.b * (run.e2 ?? BigInt(0))).toString()}
          <div className="font-sans text-[11px] text-slate-400">The extended Euclidean algorithm finds them because gcd(e₁, e₂) = 1. One of a, b is negative.</div>
        </div>
      ) : (
        <div className="text-slate-300">{run.attack && !run.attack.ok ? run.attack.reason : '—'}</div>
      ),
      colour: INK.attack,
    },
    {
      title: 'Combine: c₁ᵃ × c₂ᵇ mod n',
      body: (
        <>
          <div className="text-slate-300">
            c<sub>1</sub>
            <sup>a</sup>c<sub>2</sub>
            <sup>b</sup> = m<sup>a·e₁</sup>m<sup>b·e₂</sup> = m<sup>a·e₁ + b·e₂</sup> = m<sup>1</sup> (mod n). A negative power means a power of the inverse
            modulo n.
          </div>
          <Line name="result =">
            <Num value={ok ? ok.m : null} colour={INK.attack} max={50} />
          </Line>
        </>
      ),
      colour: INK.attack,
    },
    {
      title: 'Read the number as text',
      body: (
        <div className="break-all text-sm" style={{ color: INK.attack }}>
          {recoveredText === null ? '—' : `“${displayText(recoveredText)}”`}
        </div>
      ),
      colour: INK.attack,
    },
    {
      title: 'Check against the truth',
      body: (
        <Reveal
          recovered={recoveredText === null ? '— nothing' : `“${displayText(recoveredText)}”`}
          truth={`“${displayText(deferred)}”`}
          same={recoveredText !== null && recoveredText === deferred}
        />
      ),
    },
  ];

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <EveSees>
          <Line name="the shared n =">
            <Num value={key.n} colour={INK.public} max={70} />
            <span className="text-slate-500"> ({bitLength(key.n)} bits)</span>
          </Line>
          {[
            { e: key.e, c: run.c1 },
            { e: run.e2, c: run.c2 },
          ].map((x, i) => (
            <div key={i} className="rounded border border-slate-700 p-1.5">
              <div className="text-[11px] font-semibold" style={{ color: SERIES[i] }}>
                Person {i + 1}
              </div>
              <Line name={<>e<sub>{i + 1}</sub> =</>}>
                <Num value={x.e} colour={INK.public} />
              </Line>
              <Line name={<>c<sub>{i + 1}</sub> =</>}>
                {x.c === null ? <span className="text-slate-400">— {deferred ? 'the message does not fit below n' : 'type a message'}</span> : <Num value={x.c} colour={INK.cipher} max={44} />}
              </Line>
            </div>
          ))}
        </EveSees>
        {run.c1 !== null && <StepList steps={steps} revealed={stepper.revealed} />}
      </div>
      <DemoControls>
        <StepButtons stepper={stepper} />
        <label className="block text-xs text-muted-foreground">
          The message Alice sends to both (up to {MAX_CHARS} characters)
          <input
            type="text"
            value={message}
            onChange={(ev) => {
              setMessage(capMessage(ev.target.value, MAX_CHARS));
              stepper.restart();
            }}
            className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            aria-label="Message sent to both"
          />
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bitLength(key.n)}`} label="bits in n (never factored)" />
          <DemoStat value={ok ? `${minus(ok.a)}, ${minus(ok.b)}` : '—'} label="Bézout coefficients a, b" />
          <DemoStat value="2" label="modular powers Eve computes" />
          <DemoStat value={run.attack ? (run.attack.ok ? 'broken' : 'failed') : '—'} label="attack" tone={run.attack?.ok ? 'rose' : undefined} />
        </div>
        <DemoCallout>
          Eve never learns p, q or either private exponent, yet reads the message. Sharing n is worse still: either person can use their own d to factor n and
          read the other’s mail.
        </DemoCallout>
        <TheFix>Give every key its own modulus n, made from fresh primes. (Padding with fresh randomness also stops this particular attack.)</TheFix>
        <DemoNote>Rose is ciphertext, emerald public values, red what Eve computes. The modulus is a seeded {BITS}-bit one made for this demonstration.</DemoNote>
      </DemoControls>
    </>
  );
}
