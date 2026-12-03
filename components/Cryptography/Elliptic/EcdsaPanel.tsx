'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { toHex, utf8 } from '@/lib/crypto/bytes';
import { ecMultiply } from '@/lib/crypto/ec';
import { ecdsaSignSteps, ecdsaVerifySteps, randomScalar, rfc6979Nonce } from '@/lib/crypto/ecdsa';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { sha256 } from '@/lib/crypto/sha256';
import { ALICE, BOB, INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { capMessage, displayText, StepCard } from '../RSA/shared';
import { Val, protocolCurve, showNum, showPoint, type CurveChoice } from './shared';

/**
 * ECDSA on a real curve: Alice signs the reader's message with her private key d, using an RFC 6979
 * nonce by default (or a seeded random one); Bob verifies what he received with her public key Q.
 * Editing Bob's copy by a single character makes the check fail. Every intermediate value is shown.
 */

const DEFAULT_MESSAGE = 'Meet me by the old clock tower at noon.';
const MAX = 200;

type NonceMode = 'rfc6979' | 'random';

/** Change one character near the middle (a letter's case, or a digit), without splitting an emoji. */
function tamper(text: string): string {
  const chars = Array.from(text);
  if (chars.length === 0) return '.';
  const i = Math.floor(chars.length / 2);
  const ch = chars[i];
  chars[i] = ch === ch.toUpperCase() ? (ch === ch.toLowerCase() ? (ch === '1' ? '2' : '1') : ch.toLowerCase()) : ch.toUpperCase();
  return chars.join('');
}

function shorten(text: string): string {
  const chars = Array.from(displayText(text));
  return chars.length > 40 ? `${chars.slice(0, 40).join('')}…` : chars.join('');
}

export function EcdsaPanel() {
  const [choice, setChoice] = useState<Exclude<CurveChoice, 'toy'>>('p256');
  const curve = protocolCurve(choice);
  const { E, G, n } = curve;
  const [sent, setSent] = useState(DEFAULT_MESSAGE);
  const [received, setReceived] = useState(DEFAULT_MESSAGE);
  const [mode, setMode] = useState<NonceMode>('rfc6979');
  const [nonceSeed, setNonceSeed] = useState(1);
  const sentD = useDeferredValue(sent);
  const receivedD = useDeferredValue(received);

  // Alice's key pair: fixed per curve so the page is the same on every visit.
  const keys = useMemo(() => {
    const d = randomScalar(seededRng(choice === 'p256' ? 256 : 1), n);
    return { d, Q: ecMultiply(E, d, G) };
  }, [choice, E, G, n]);

  const signed = useMemo(() => {
    const hash = sha256(utf8(sentD));
    const k = mode === 'rfc6979' ? rfc6979Nonce(keys.d, hash, n) : randomScalar(seededRng(nonceSeed), n);
    return { hash, k, steps: ecdsaSignSteps(E, G, n, keys.d, hash, k) };
  }, [sentD, mode, nonceSeed, keys, E, G, n]);

  const verified = useMemo(() => {
    const hash = sha256(utf8(receivedD));
    const sig = signed.steps ? { r: signed.steps.r, s: signed.steps.s } : null;
    return { hash, result: sig ? ecdsaVerifySteps(E, G, n, keys.Q, hash, sig) : null };
  }, [receivedD, signed, E, G, n, keys]);

  const same = sentD === receivedD;
  const v = verified.result;

  return (
    <DemoControls className="border-t-0">
      <div className="flex flex-wrap items-center gap-2">
        <OptionGroup<Exclude<CurveChoice, 'toy'>>
          aria-label="Curve"
          options={[
            { value: 'p256', label: 'P-256' },
            { value: 'k1', label: 'secp256k1' },
          ]}
          value={choice}
          onValueChange={setChoice}
        />
        <OptionGroup<NonceMode>
          aria-label="Nonce"
          options={[
            { value: 'rfc6979', label: 'Nonce from RFC 6979' },
            { value: 'random', label: 'Random nonce' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'random' && <ActionButton onClick={() => setNonceSeed(freshSeed())}>New random nonce</ActionButton>}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="block text-xs">
          <span className="mb-1 block font-semibold" style={{ color: ALICE.colour }}>
            Alice signs
          </span>
          <textarea
            value={sent}
            onChange={(e) => setSent(capMessage(e.target.value, MAX))}
            rows={2}
            className="w-full rounded-md border bg-background p-2 font-mono text-sm"
            aria-label="The message Alice signs"
            style={{ color: INK.plain }}
          />
        </label>
        <label className="block text-xs">
          <span className="mb-1 block font-semibold" style={{ color: BOB.colour }}>
            Bob receives
          </span>
          <textarea
            value={received}
            onChange={(e) => setReceived(capMessage(e.target.value, MAX))}
            rows={2}
            className="w-full rounded-md border bg-background p-2 font-mono text-sm"
            aria-label="The message Bob receives and checks"
            style={{ color: INK.plain }}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <ActionButton onClick={() => setReceived(tamper(sent))}>Change one character in transit</ActionButton>
        <ActionButton onClick={() => setReceived(sent)} disabled={sent === received}>
          Deliver Alice’s message unchanged
        </ActionButton>
      </div>
      <div className="text-xs text-muted-foreground">
        {Array.from(sent).length}/{MAX} characters, {utf8(sent).length} bytes in UTF-8 (accents and emoji work).
        {sent.length === 0 && ' An empty message can be signed too: its hash is the hash of nothing.'}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <StepCard index={1} title="Alice signs" lit colour={ALICE.colour}>
          <Val name="private key d =" value={showNum(keys.d, true)} colour={INK.secret} />
          <Val name="SHA-256 of the message =" value={toHex(signed.hash, 4)} colour={INK.hash} />
          <Val name="e = the hash as a number =" value={showNum(signed.steps?.e, true)} colour={INK.hash} />
          <Val name={mode === 'rfc6979' ? 'nonce k (RFC 6979) =' : 'nonce k (random) ='} value={showNum(signed.k, true)} colour={INK.secret} />
          <Val name="R = k·G, r = x(R) mod n =" value={showNum(signed.steps?.r, true)} colour={INK.public} />
          <Val name={<>s = k<sup>−1</sup>(e + r·d) mod n =</>} value={showNum(signed.steps?.s, true)} colour={INK.public} />
          {!signed.steps && <div className="text-xs text-rose-300">This nonce gives r = 0 or s = 0; pick another.</div>}
        </StepCard>
        <StepCard index={2} title="Bob verifies with Alice’s public key" lit colour={BOB.colour}>
          <Val name="public key Q = d·G:" value={showPoint(keys.Q, true)} colour={INK.public} />
          <Val name="SHA-256 of what arrived =" value={toHex(verified.hash, 4)} colour={same ? INK.hash : INK.changed} />
          <Val name={<>w = s<sup>−1</sup> mod n =</>} value={showNum(v?.w, true)} />
          <Val name={<>u<sub>1</sub> = e·w, u<sub>2</sub> = r·w:</>} value={v && v.u1 !== null ? `${showNum(v.u1, true)} and ${showNum(v.u2, true)}` : '—'} />
          <Val name={<>R = u<sub>1</sub>·G + u<sub>2</sub>·Q, x(R) mod n =</>} value={showNum(v?.v, true)} />
          <div className="pt-1 text-sm font-semibold" style={{ color: v?.valid ? INK.accent : INK.attack }}>
            {v === null ? '—' : v.valid ? 'x(R) = r: the signature is valid.' : `x(R) ≠ r: rejected${v.reason ? ` (${v.reason})` : ''}.`}
          </div>
        </StepCard>
      </div>

      <DemoCallout tone={v?.valid ? 'emerald' : 'rose'}>
        {v?.valid
          ? 'Bob’s check passes: only someone with d could have produced r and s for this hash, and anyone with Q can check it.'
          : `Bob received “${shorten(receivedD)}”, not what Alice signed. Its hash is different, so u_1 and R change and x(R) no longer equals r.`}
      </DemoCallout>
      <Legend>
        <Key colour={INK.plain}>message</Key>
        <Key colour={INK.hash}>hash</Key>
        <Key colour={INK.secret}>private (d and the nonce k)</Key>
        <Key colour={INK.public}>public (Q and the signature r, s)</Key>
      </Legend>
      <DemoNote>
        With RFC 6979 the nonce is computed from d and the hash, so signing the same message twice gives the same signature and no random
        number generator can let Alice down. Numbers are hexadecimal in 32-bit groups. In the module’s tests, Node’s own ECDSA accepts these
        signatures and this code accepts Node’s, on both curves; in the browser, everything here is the page’s own code.
      </DemoNote>
    </DemoControls>
  );
}
