'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { utf8 } from '@/lib/crypto/bytes';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { randomScalar, schnorrSign, schnorrVerifySignature } from '@/lib/crypto/zero-knowledge';
import { INK } from '../shared/canvas';
import { Field, Hex, MAX_TEXT, Num } from './shared';
import { GROUP, PEGGY, keysFor } from './schnorr';

/**
 * The Fiat–Shamir transform: replace Victor's random challenge by a hash of the commitment, the
 * public key and a message, c = SHA-256(t ‖ y ‖ message) mod q. No one has to be online to ask the
 * question, so (t, s) becomes a signature anyone can check, and changing the message changes c.
 */

const { x: X, y: Y } = keysFor(1);

function clampText(s: string): string {
  return Array.from(s).slice(0, MAX_TEXT).join('');
}

function Step({ title, colour, children }: { title: React.ReactNode; colour: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border-l-2 bg-muted/20 px-3 py-1.5" style={{ borderColor: colour }}>
      <div className="text-[11px] font-semibold" style={{ color: colour }}>
        {title}
      </div>
      <div className="text-xs">{children}</div>
    </div>
  );
}

export function SignPanel() {
  const [message, setMessage] = useState('Meet at noon by the clock tower');
  const [received, setReceived] = useState('Meet at noon by the clock tower');
  const [tamperS, setTamperS] = useState(false);
  const [nonceSeed, setNonceSeed] = useState(3);
  const signedText = useDeferredValue(message);
  const receivedText = useDeferredValue(received);

  const r = useMemo(() => randomScalar(GROUP, seededRng(nonceSeed * 7741 + 2)), [nonceSeed]);
  const sig = useMemo(() => schnorrSign(GROUP, X, utf8(signedText), r), [signedText, r]);
  const sSent = tamperS ? (sig.s + BigInt(1)) % GROUP.q : sig.s;
  const check = useMemo(() => schnorrVerifySignature(GROUP, Y, utf8(receivedText), sig.t, sSent), [receivedText, sig.t, sSent]);
  const changed = receivedText !== signedText;

  return (
    <>
      <div className="grid gap-3 p-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="text-sm font-semibold" style={{ color: PEGGY.colour }}>
            Peggy signs
          </div>
          <label className="block text-xs text-muted-foreground">
            Message ({Array.from(message).length}/{MAX_TEXT})
            <textarea
              className="mt-1 h-16 w-full resize-none rounded-md border bg-background px-2 py-1 text-sm text-foreground"
              value={message}
              maxLength={MAX_TEXT * 2}
              onChange={(e) => {
                const v = clampText(e.target.value);
                setMessage(v);
                setReceived(v);
              }}
            />
          </label>
          <Step title="1. a fresh secret r, and t = gʳ mod p" colour={INK.hash}>
            <Field name="r =">
              <Num value={r} colour={INK.secret} />
            </Field>
            <Field name="t =">
              <Num value={sig.t} colour={INK.hash} />
            </Field>
          </Step>
          <Step title="2. the challenge is a hash: SHA-256(t ‖ y ‖ message)" colour={INK.hash}>
            <Hex bytes={sig.digest} colour={INK.hash} />
          </Step>
          <Step title="3. c = that hash, as a number, mod q" colour={INK.public}>
            <Num value={sig.c} colour={INK.public} />
          </Step>
          <Step title="4. s = r + c·x mod q; the signature is (t, s)" colour={INK.public}>
            <Num value={sig.s} colour={INK.public} />
          </Step>
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold" style={{ color: INK.public }}>
            Anyone verifies, knowing only y
          </div>
          <label className="block text-xs text-muted-foreground">
            Message as received (edit it to tamper)
            <textarea
              className="mt-1 h-16 w-full resize-none rounded-md border bg-background px-2 py-1 text-sm text-foreground"
              value={received}
              maxLength={MAX_TEXT * 2}
              onChange={(e) => setReceived(clampText(e.target.value))}
            />
          </label>
          <Step title="1. recompute c′ = SHA-256(t ‖ y ‖ received) mod q" colour={changed ? INK.attack : INK.public}>
            <Num value={check.c} colour={check.c === sig.c ? INK.public : INK.attack} />
            {check.c !== sig.c && <span style={{ color: INK.attack }}> (not the c Peggy used)</span>}
          </Step>
          <Step title={<>2. compare g<sup>s</sup> with t·y<sup>c′</sup> (mod p)</>} colour={check.valid ? INK.public : INK.attack}>
            <Field name={<>g<sup>s</sup> =</>}>
              <Num value={check.left} colour={INK.measured} />
            </Field>
            <Field name={<>t·y<sup>c′</sup> =</>}>
              <Num value={check.right} colour={check.valid ? INK.measured : INK.attack} />
            </Field>
          </Step>
          <Step title="public key" colour={INK.public}>
            <Field name="y =">
              <Num value={Y} colour={INK.public} />
            </Field>
          </Step>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setNonceSeed(freshSeed())}>Sign again with a fresh r</ActionButton>
          <ActionButton onClick={() => setReceived(message)} disabled={received === message}>
            Restore the message
          </ActionButton>
          <ToggleButton pressed={tamperS} onPressedChange={setTamperS} tone="rose">
            Add 1 to s in transit
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={check.valid ? 'valid' : 'invalid'} label="signature check" alarming={!check.valid} />
          <DemoStat value={changed ? 'changed' : 'as signed'} label="message" alarming={changed} />
          <DemoStat value={`${utf8(signedText).length} bytes`} label="message signed (UTF-8)" />
          <DemoStat value="2 numbers" label="signature: t and s" />
        </div>
        <DemoCallout tone={check.valid ? 'emerald' : 'rose'}>
          {check.valid
            ? 'Valid. The hash plays Victor: Peggy cannot predict c before fixing t, because c depends on t, so she can only answer it if she knows x. And anyone holding y can check, at any time.'
            : changed
              ? 'Invalid: a changed message gives a different hash, so a different challenge c′, and Peggy’s s answers only the c she was given. The signature is tied to these exact bytes.'
              : 'Invalid: s no longer answers the challenge, so gˢ ≠ t·yᶜ. Without x no one can produce the right s.'}
        </DemoCallout>
        <DemoNote>
          Violet is a commitment or hash, orange the secret nonce r, emerald public values, red what fails. Messages may contain any characters
          (they are signed as UTF-8 bytes) up to {MAX_TEXT} characters. The nonce r must be fresh and secret for every signature: signing two
          messages with the same r gives x away, as in the previous tab. Real Schnorr signatures (Ed25519, Bitcoin’s BIP 340) use 256-bit
          elliptic-curve groups.
        </DemoNote>
      </DemoControls>
    </>
  );
}
