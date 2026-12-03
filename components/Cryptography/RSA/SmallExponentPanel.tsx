'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { bitLength, iroot } from '@/lib/crypto/bigint';
import { fromUtf8, utf8 } from '@/lib/crypto/bytes';
import { seededRng } from '@/lib/crypto/random';
import { encrypt, keyGenSteps, messageToNumber, numberToMessage, randomPad, smallExponentNoPadding, unpad } from '@/lib/crypto/rsa';
import { INK } from '../shared/canvas';
import { Reveal, StepButtons, StepList, useStepper, type AttackStep } from './attack';
import { EveSees, Line, Num, TheFix, Working, capMessage, displayText, useGenerated } from './shared';

/**
 * e = 3 with no padding: a short message m has m³ < n, so c = m³ as an ordinary number and Eve
 * takes its cube root. A long message wraps past n, and random padding makes m nearly as large as
 * n; both defeat the root, and the panel says so.
 */

const MAX_CHARS = 120;
const THREE = BigInt(3);

export function SmallExponentPanel() {
  const gen = useGenerated(() => keyGenSteps(seededRng(3_001_024), 1024, THREE), 'e3-1024');
  const key = gen.value?.key ?? null;
  const [message, setMessage] = useState('Meet me at noon');
  const deferred = useDeferredValue(message);
  const [padded, setPadded] = useState(false);
  const stepper = useStepper(4);

  const run = useMemo(() => {
    if (!key) return null;
    const bytes = utf8(deferred);
    const m = bytes.length === 0 ? null : padded ? randomPad(seededRng(bytes.length + 77), bytes, key.n) : messageToNumber(bytes, key.n);
    if (m === null) return { m: null, c: null, attack: null, bytes };
    const c = encrypt(m, key) as bigint;
    return { m, c, attack: smallExponentNoPadding(c, THREE, key.n), bytes };
  }, [key, deferred, padded]);

  if (!key || !run) {
    return (
      <div style={{ background: INK.background }}>
        <Working>Making a 1024-bit key with e = 3…</Working>
      </div>
    );
  }

  const root = run.c === null ? null : iroot(run.c, 3);
  const recoveredText = run.attack && run.attack.ok ? fromUtf8(numberToMessage(run.attack.value.m)) : null;
  const trueText = run.m === null ? null : padded ? fromUtf8(unpad(run.m, key.n) ?? new Uint8Array(0)) : deferred;

  const steps: AttackStep[] = [
    {
      title: 'Look at c as an ordinary number',
      body: (
        <div className="text-slate-300">
          n has {bitLength(key.n)} bits but c has {run.c === null ? '—' : bitLength(run.c)}. If m³ never reached n, nothing was reduced: c = m³ exactly.
        </div>
      ),
    },
    {
      title: 'Take the integer cube root',
      body: (
        <>
          <Line name="∛c rounded down =">
            <Num value={root} colour={INK.attack} max={50} />
          </Line>
          <Line name="cube it back:">
            <span style={{ color: root !== null && run.c !== null && root * root * root === run.c ? INK.attack : INK.muted }}>
              {root !== null && run.c !== null && root * root * root === run.c ? 'equals c exactly' : 'does not equal c'}
            </span>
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
          truth={trueText === null ? '—' : `“${displayText(trueText)}”${padded ? ' (inside random padding)' : ''}`}
          same={recoveredText !== null && recoveredText === trueText}
        />
      ),
    },
  ];

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <EveSees>
          <Line name="n =">
            <Num value={key.n} colour={INK.public} max={70} />
            <span className="text-slate-500"> (1024 bits)</span>
          </Line>
          <Line name="e =">
            <span className="font-mono" style={{ color: INK.public }}>
              3
            </span>
          </Line>
          <Line name="c =">
            {run.c === null ? <span className="text-slate-400">— {run.bytes.length === 0 ? 'type a message' : padded ? 'the message is too long to pad' : 'the message does not fit below n'}</span> : <Num value={run.c} colour={INK.cipher} max={70} />}
          </Line>
        </EveSees>
        {run.c !== null && <StepList steps={steps} revealed={stepper.revealed} />}
      </div>
      <DemoControls>
        <StepButtons stepper={stepper} />
        <label className="block text-xs text-muted-foreground">
          Alice’s message (up to {MAX_CHARS} characters)
          <input
            type="text"
            value={message}
            onChange={(ev) => {
              setMessage(capMessage(ev.target.value, MAX_CHARS));
              stepper.restart();
            }}
            className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            aria-label="Alice’s message"
          />
        </label>
        <ToggleButton
          pressed={padded}
          onPressedChange={(p) => {
            setPadded(p);
            stepper.restart();
          }}
        >
          Add random padding
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${run.bytes.length}`} label="message bytes" />
          <DemoStat value={run.m === null ? '—' : `${bitLength(run.m)}`} label="bits in m (Alice’s side)" />
          <DemoStat value={run.m === null ? '—' : `${bitLength(run.m * run.m * run.m)}`} label="bits in m³, against 1024 in n" alarming={run.m !== null && run.m * run.m * run.m < key.n} />
          <DemoStat value={run.attack ? (run.attack.ok ? 'broken' : 'failed') : '—'} label="attack" tone={run.attack?.ok ? 'rose' : undefined} />
        </div>
        <DemoCallout>
          Messages up to about 42 bytes have m³ below a 1024-bit n and fall at once. Type a longer message and m³ wraps around n, so the root is meaningless; turn
          on padding and even a one-letter message fills the width of n.
        </DemoCallout>
        <TheFix>
          Never encrypt a message directly. RSA-OAEP (Bellare and Rogaway, 1994) mixes the message with fresh randomness and fills the whole width of n, so mᵉ
          always wraps many times; and RSA normally encrypts only a random AES key.
        </TheFix>
        <DemoNote>
          Rose is the ciphertext, emerald public values, red what Eve computes. The padding here has the shape of PKCS#1 v1.5 (random non-zero bytes before the
          message), a simplified stand-in for OAEP.
        </DemoNote>
      </DemoControls>
    </>
  );
}
