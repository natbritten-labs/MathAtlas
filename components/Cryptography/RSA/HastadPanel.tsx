'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { bitLength, crt, iroot } from '@/lib/crypto/bigint';
import { fromUtf8, utf8 } from '@/lib/crypto/bytes';
import { seededRng } from '@/lib/crypto/random';
import { encrypt, hastadBroadcast, keyGenSteps, messageToNumber, numberToMessage, randomPad, type RsaKey } from '@/lib/crypto/rsa';
import { INK, SERIES } from '../shared/canvas';
import { Reveal, StepButtons, StepList, useStepper, type AttackStep } from './attack';
import { EveSees, Line, Num, TheFix, Working, capMessage, displayText, useGenerated } from './shared';

/**
 * Håstad's broadcast attack: Alice sends the same message, unpadded, to three people whose keys
 * all have e = 3. The Chinese remainder theorem turns the three ciphertexts into m³ modulo
 * n₁n₂n₃; m is below each nᵢ, so m³ is below the product and comes out exactly. Fresh random
 * padding per recipient makes the three numbers different and the cube root fails.
 */

const BITS = 512;
const MAX_CHARS = 50;
const THREE = BigInt(3);
const RECIPIENTS = ['Recipient 1', 'Recipient 2', 'Recipient 3'];

function* threeKeys(): Generator<unknown, RsaKey[], void> {
  const rng = seededRng(3_000_512);
  const keys: RsaKey[] = [];
  while (keys.length < 3) {
    const { key } = yield* keyGenSteps(rng, BITS, THREE);
    keys.push(key);
  }
  return keys;
}

export function HastadPanel() {
  const gen = useGenerated(threeKeys, 'hastad-3x512');
  const keys = gen.value;
  const [message, setMessage] = useState('The vault code is 4271');
  const deferred = useDeferredValue(message);
  const [padded, setPadded] = useState(false);
  const stepper = useStepper(4);

  const run = useMemo(() => {
    if (!keys) return null;
    const bytes = utf8(deferred);
    const rng = seededRng(bytes.length + 5);
    const ms = keys.map((k) => (bytes.length === 0 ? null : padded ? randomPad(rng, bytes, k.n) : messageToNumber(bytes, k.n)));
    if (ms.some((m) => m === null)) return { ms, cs: null, attack: null, bytes };
    const cs = keys.map((k, i) => encrypt(ms[i] as bigint, k) as bigint);
    return { ms, cs, attack: hastadBroadcast(cs, keys.map((k) => k.n), THREE), bytes };
  }, [keys, deferred, padded]);

  if (!keys || !run) {
    return (
      <div style={{ background: INK.background }}>
        <Working>Making three {BITS}-bit keys with e = 3…</Working>
      </div>
    );
  }

  const product = keys.reduce((a, k) => a * k.n, BigInt(1));
  // The join is shown even when the attack fails at the root.
  const crtValue = run.cs ? crt(run.cs, keys.map((k) => k.n)) : null;
  const root = crtValue === null ? null : iroot(crtValue, 3);
  const recoveredText = run.attack && run.attack.ok ? fromUtf8(numberToMessage(run.attack.value.m)) : null;

  const steps: AttackStep[] = [
    {
      title: 'Join the three ciphertexts with the Chinese remainder theorem',
      body: (
        <>
          <div className="text-slate-300">
            Find the one number C below n<sub>1</sub>n<sub>2</sub>n<sub>3</sub> ({bitLength(product)} bits) with C ≡ c<sub>i</sub> (mod n<sub>i</sub>) for each i.
          </div>
          <Line name="C =">
            <Num value={crtValue} colour={INK.attack} max={50} />
            <span className="text-slate-500"> ({crtValue === null ? '—' : bitLength(crtValue)} bits)</span>
          </Line>
        </>
      ),
      colour: INK.attack,
    },
    {
      title: 'C is m³ itself, so take the cube root',
      body: (
        <>
          {padded ? (
            <div className="text-slate-300">
              Eve hopes each c<sub>i</sub> is m³ mod n<sub>i</sub> for one m. With padding, each recipient got a different number m<sub>i</sub>, so C is not a
              cube.
            </div>
          ) : (
            <div className="text-slate-300">
              Each c<sub>i</sub> is m³ mod n<sub>i</sub>, so C ≡ m³ modulo the product. As m is below every n<sub>i</sub>, m³ is below the product: C = m³
              exactly.
            </div>
          )}
          <Line name="∛C =">
            <Num value={root} colour={INK.attack} max={50} />
            <span className="text-slate-500"> {root !== null && crtValue !== null && root * root * root === crtValue ? '(exact)' : '(not exact)'}</span>
          </Line>
        </>
      ),
      colour: INK.attack,
    },
    {
      title: run.attack && run.attack.ok ? 'Read the root as text' : 'The attack fails',
      body:
        run.attack && run.attack.ok ? (
          <div className="break-all text-sm" style={{ color: INK.attack }}>
            “{displayText(recoveredText ?? '')}”
          </div>
        ) : (
          <div className="text-slate-300">{run.attack && !run.attack.ok ? run.attack.reason : '—'}</div>
        ),
      colour: run.attack && run.attack.ok ? INK.attack : INK.muted,
    },
    {
      title: 'Check against the truth',
      body: (
        <Reveal
          recovered={recoveredText === null ? '— nothing' : `“${displayText(recoveredText)}”`}
          truth={`“${displayText(deferred)}”${padded ? ' (padded differently for each recipient)' : ''}`}
          same={recoveredText !== null && recoveredText === deferred}
        />
      ),
    },
  ];

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <EveSees>
          <div className="text-slate-400">e = 3 for all three, and</div>
          {keys.map((k, i) => (
            <div key={i} className="rounded border border-slate-700 p-1.5">
              <div className="text-[11px] font-semibold" style={{ color: SERIES[i] }}>
                {RECIPIENTS[i]}
              </div>
              <Line name={<>n<sub>{i + 1}</sub> =</>}>
                <Num value={k.n} colour={INK.public} max={44} />
              </Line>
              <Line name={<>c<sub>{i + 1}</sub> =</>}>
                {run.cs ? <Num value={run.cs[i]} colour={INK.cipher} max={44} /> : <span className="text-slate-400">— {run.bytes.length === 0 ? 'type a message' : 'the message is too long'}</span>}
              </Line>
            </div>
          ))}
        </EveSees>
        {run.cs && <StepList steps={steps} revealed={stepper.revealed} />}
      </div>
      <DemoControls>
        <StepButtons stepper={stepper} />
        <label className="block text-xs text-muted-foreground">
          The message Alice broadcasts (up to {MAX_CHARS} characters)
          <input
            type="text"
            value={message}
            onChange={(ev) => {
              setMessage(capMessage(ev.target.value, MAX_CHARS));
              stepper.restart();
            }}
            className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            aria-label="Broadcast message"
          />
        </label>
        <ToggleButton
          pressed={padded}
          onPressedChange={(p) => {
            setPadded(p);
            stepper.restart();
          }}
        >
          Pad separately for each recipient
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value="3" label="ciphertexts Eve needs when e = 3" />
          <DemoStat value={`${bitLength(product)}`} label="bits in n₁n₂n₃" />
          <DemoStat value={run.ms[0] === null ? '—' : `${bitLength((run.ms[0] as bigint) ** THREE)}`} label="bits in m³ (Alice’s side)" />
          <DemoStat value={run.attack ? (run.attack.ok ? 'broken' : 'failed') : '—'} label="attack" tone={run.attack?.ok ? 'rose' : undefined} />
        </div>
        <DemoCallout>
          Here each message is short enough that m³ is below one 512-bit n anyway, but the broadcast attack does not need that: it works for any m below all three
          moduli, up to the full 512 bits.
        </DemoCallout>
        <TheFix>
          Pad each encryption with fresh randomness (OAEP), so the three recipients receive three unrelated numbers; a larger e such as 65537 also means Eve would
          need 65,537 copies.
        </TheFix>
        <DemoNote>
          Rose is ciphertext, emerald public values, red what Eve computes. The keys are seeded 512-bit keys made for this demonstration.
        </DemoNote>
      </DemoControls>
    </>
  );
}
