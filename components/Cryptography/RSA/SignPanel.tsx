'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitLength, modInv } from '@/lib/crypto/bigint';
import { bigToBytes, fromUtf8, printable, toHex, utf8 } from '@/lib/crypto/bytes';
import { seededRng } from '@/lib/crypto/random';
import { sha256 } from '@/lib/crypto/sha256';
import {
  hashToNumber,
  messageToNumber,
  multiplySignatures,
  openSignature,
  randomResidue,
  sign,
  signNumber,
  type RsaKey,
} from '@/lib/crypto/rsa';
import { ALICE, BOB, EVE, INK } from '../shared/canvas';
import { Line, MAX_MESSAGE, Num, capMessage, displayText } from './shared';

/**
 * One tab of "Sign and Verify". Alice signs; Bob receives a message and a signature, either of
 * which the reader can change; Bob opens the signature with the public key (sᵉ mod n) and compares
 * it with what it should be: the message as a number (textbook) or SHA-256 of the message mod n
 * (hash-then-sign). Below, Eve tries two forgeries that work on textbook signatures only.
 */

export type SignMode = 'hashed' | 'textbook';

const DEFAULT_MESSAGE = 'Pay Bob £10';
const EVE_TARGET = 'Pay Eve £1000';
const EVE_HASHED_PAIR = ['Pay Eve £1', 'Pay Eve £1000?'];

/** What the signature should open to for this message, or null when the message does not fit below n. */
function expected(mode: SignMode, text: string, n: bigint): bigint | null {
  const bytes = utf8(text);
  return mode === 'hashed' ? hashToNumber(bytes, n) : messageToNumber(bytes, n);
}

function signText(mode: SignMode, text: string, key: RsaKey): bigint | null {
  if (mode === 'hashed') return sign(utf8(text), key);
  const m = messageToNumber(utf8(text), key.n);
  return m === null ? null : signNumber(m, key);
}

/** Two numbers as rows of bytes, the bytes that differ outlined in yellow. */
function ByteCompare({ a, b, width, aColour, bColour, aName, bName }: { a: bigint | null; b: bigint | null; width: number; aColour: string; bColour: string; aName: string; bName: string }) {
  const ab = a === null ? null : bigToBytes(a, width);
  const bb = b === null ? null : bigToBytes(b, width);
  const row = (bytes: Uint8Array | null, other: Uint8Array | null, colour: string, name: string) => (
    <div>
      <div className="mb-0.5 text-[11px] text-slate-400">{name}</div>
      {bytes ? (
        <div className="flex flex-wrap gap-[2px] font-mono text-[10px]">
          {Array.from(bytes).map((x, i) => {
            const diff = other !== null && other[i] !== x;
            return (
              <span key={i} className="rounded-sm px-[2px]" style={{ color: colour, outline: diff ? `1px solid ${INK.changed}` : undefined, background: 'rgba(30, 41, 59, 0.7)' }}>
                {x.toString(16).padStart(2, '0')}
              </span>
            );
          })}
        </div>
      ) : (
        <div className="text-xs text-slate-500">—</div>
      )}
    </div>
  );
  return (
    <div className="space-y-2">
      {row(ab, bb, aColour, aName)}
      {row(bb, ab, bColour, bName)}
    </div>
  );
}

export function SignPanel({ mode, rsa }: { mode: SignMode; rsa: RsaKey }) {
  const hashed = mode === 'hashed';
  const width = Math.ceil(bitLength(rsa.n) / 8);
  const limit = width - 1;
  const [draft, setDraft] = useState(DEFAULT_MESSAGE);
  const [signedText, setSignedText] = useState(DEFAULT_MESSAGE);
  const [received, setReceived] = useState(DEFAULT_MESSAGE);
  const deferredReceived = useDeferredValue(received);
  const [flipped, setFlipped] = useState<number | null>(null);
  const [tamperCount, setTamperCount] = useState(0);
  const [eveSeed, setEveSeed] = useState(1);
  const [eveTried, setEveTried] = useState<'none' | 'random' | 'multiply'>('none');

  const signature = useMemo(() => signText(mode, signedText, rsa), [mode, signedText, rsa]);
  const sentSignature = signature === null ? null : flipped === null ? signature : signature ^ (BigInt(1) << BigInt(flipped));
  const shouldBe = useMemo(() => expected(mode, deferredReceived, rsa.n), [mode, deferredReceived, rsa.n]);
  const opened = sentSignature === null ? null : openSignature(sentSignature, rsa);
  const valid = shouldBe !== null && opened !== null && opened === shouldBe;
  const draftBytes = utf8(draft).length;
  const draftTooLong = !hashed && draftBytes > limit;
  const digest = useMemo(() => toHex(sha256(utf8(deferredReceived)), 4), [deferredReceived]);

  const doSign = () => {
    if (draftTooLong) return;
    setSignedText(draft);
    setReceived(draft);
    setFlipped(null);
  };

  const changeOneCharacter = () => {
    const chars = Array.from(received);
    if (chars.length === 0) {
      setReceived('x');
      return;
    }
    const rng = seededRng(tamperCount + 17);
    const i = Math.floor(rng() * chars.length);
    const c = chars[i];
    chars[i] = c === 'z' ? 'a' : /[a-y0-8A-Y]/.test(c) ? String.fromCharCode(c.charCodeAt(0) + 1) : 'x';
    setReceived(chars.join(''));
    setTamperCount((t) => t + 1);
  };

  const flipOneBit = () => {
    const rng = seededRng(tamperCount + 101);
    setFlipped(Math.floor(rng() * (bitLength(rsa.n) - 1)));
    setTamperCount((t) => t + 1);
  };

  // Eve's forgeries.
  const eve = useMemo(() => {
    const rng = seededRng(eveSeed * 7717);
    // 1. Pick any s: it is a valid signature of whatever sᵉ mod n is.
    const s = randomResidue(rng, rsa.n);
    const m = openSignature(s, rsa) as bigint;
    // 2. Multiply two signatures Alice gave.
    let multiply: { m1: bigint; m2: bigint; s: bigint; target: bigint | null; opens: bigint; ok: boolean };
    if (!hashed) {
      const target = messageToNumber(utf8(EVE_TARGET), rsa.n) as bigint;
      let m1 = randomResidue(rng, rsa.n);
      let inv = modInv(m1, rsa.n);
      while (inv === null) {
        m1 = randomResidue(rng, rsa.n);
        inv = modInv(m1, rsa.n);
      }
      const m2 = (target * inv) % rsa.n;
      const f = multiplySignatures(m1, signNumber(m1, rsa) as bigint, m2, signNumber(m2, rsa) as bigint, rsa.n);
      const opens = openSignature(f.s, rsa) as bigint;
      multiply = { m1, m2, s: f.s, target, opens, ok: opens === target };
    } else {
      const s1 = sign(utf8(EVE_HASHED_PAIR[0]), rsa);
      const s2 = sign(utf8(EVE_HASHED_PAIR[1]), rsa);
      const f = multiplySignatures(hashToNumber(utf8(EVE_HASHED_PAIR[0]), rsa.n), s1, hashToNumber(utf8(EVE_HASHED_PAIR[1]), rsa.n), s2, rsa.n);
      const target = hashToNumber(utf8(EVE_TARGET), rsa.n);
      const opens = openSignature(f.s, rsa) as bigint;
      multiply = { m1: hashToNumber(utf8(EVE_HASHED_PAIR[0]), rsa.n), m2: hashToNumber(utf8(EVE_HASHED_PAIR[1]), rsa.n), s: f.s, target, opens, ok: opens === target };
    }
    return { s, m, multiply };
  }, [eveSeed, rsa, hashed]);

  const forgedBytes = bigToBytes(eve.m, width) as Uint8Array;
  const forgedPreview = Array.from(forgedBytes.slice(0, 32)).map(printable).join('');

  return (
    <>
      <div className="space-y-4 p-4" style={{ background: INK.background }}>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="min-w-0 space-y-2 rounded-lg border-2 p-3" style={{ borderColor: ALICE.colour }}>
            <div className="text-sm font-semibold" style={{ color: ALICE.colour }}>
              {ALICE.name} signs
            </div>
            <label className="block text-[11px] text-slate-400">
              Her message
              <input
                type="text"
                value={draft}
                onChange={(ev) => setDraft(capMessage(ev.target.value, hashed ? MAX_MESSAGE : 60))}
                className="mt-1 w-full rounded-md border border-slate-600 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100"
                aria-label="Alice’s message"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={doSign} disabled={draftTooLong}>
                Sign and send
              </ActionButton>
              {draftTooLong && (
                <span className="text-[11px]" style={{ color: INK.attack }}>
                  {draftBytes} bytes: a textbook signature needs the message below n, at most {limit} bytes.
                </span>
              )}
            </div>
            <Line name="signed:">
              <span className="break-all" style={{ color: INK.plain }}>
                “{displayText(signedText)}”
              </span>
            </Line>
            <Line name={hashed ? 's = (SHA-256(m) mod n)ᵈ mod n =' : 's = mᵈ mod n ='}>
              <Num value={signature} colour={INK.public} max={48} />
            </Line>
            <div className="text-[11px] text-slate-400">
              Only Alice knows d (orange, never shown). Her public key is n ({bitLength(rsa.n)} bits) and e = {rsa.e.toString()}.
            </div>
          </div>

          <div className="min-w-0 space-y-2 rounded-lg border-2 p-3" style={{ borderColor: valid ? BOB.colour : INK.attack }}>
            <div className="text-sm font-semibold" style={{ color: BOB.colour }}>
              {BOB.name} (or anyone) verifies
            </div>
            <label className="block text-[11px] text-slate-400">
              The message as it arrives (edit it)
              <input
                type="text"
                value={received}
                onChange={(ev) => setReceived(capMessage(ev.target.value))}
                className="mt-1 w-full rounded-md border border-slate-600 bg-slate-900 px-2 py-1 font-mono text-sm text-slate-100"
                aria-label="Message as received"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={changeOneCharacter}>Change one character</ActionButton>
              <ActionButton onClick={flipOneBit}>Flip one bit of s</ActionButton>
              {(flipped !== null || received !== signedText) && (
                <ActionButton
                  onClick={() => {
                    setFlipped(null);
                    setReceived(signedText);
                  }}
                >
                  Undo changes
                </ActionButton>
              )}
            </div>
            {flipped !== null && <div className="text-[11px] text-slate-400">Bit {flipped} of the signature was flipped on the way.</div>}
            {hashed && (
              <Line name="SHA-256 of the message:">
                <span className="break-all font-mono text-[11px]" style={{ color: INK.hash }}>
                  {digest}
                </span>
              </Line>
            )}
            <ByteCompare
              a={shouldBe}
              b={opened}
              width={width}
              aColour={hashed ? INK.hash : INK.plain}
              bColour={INK.public}
              aName={hashed ? 'should be: SHA-256(message) mod n' : 'should be: the message as a number'}
              bName="sᵉ mod n, opened with the public key"
            />
            <div className="text-sm font-semibold" style={{ color: valid ? INK.public : INK.attack }}>
              {shouldBe === null ? 'Cannot check: the message is too long to be a number below n.' : valid ? 'Valid signature' : 'Invalid signature'}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-3 rounded-lg border-2 p-3" style={{ borderColor: EVE.colour }}>
          <div className="text-sm font-semibold" style={{ color: EVE.colour }}>
            {EVE.name} tries to forge, knowing only n and e
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              onClick={() => {
                setEveTried('random');
                setEveSeed((s) => s + 1);
              }}
            >
              Pick a random signature
            </ActionButton>
            <ActionButton onClick={() => setEveTried('multiply')}>Multiply two of Alice’s signatures</ActionButton>
          </div>
          {eveTried === 'random' && (
            <div className="space-y-1">
              <Line name="Eve picks s =">
                <Num value={eve.s} colour={INK.attack} max={40} />
              </Line>
              <Line name="sᵉ mod n =">
                <Num value={eve.m} colour={INK.attack} max={40} />
              </Line>
              {hashed ? (
                <div className="text-xs text-slate-300">
                  s is a valid signature only for a message whose SHA-256, as a number, equals sᵉ mod n. That number has {bitLength(eve.m)} bits and a SHA-256
                  value has only 256, so almost surely no message fits; even matching a given 256-bit value would take about 2<sup>256</sup> tries. The forgery
                  is worthless.
                </div>
              ) : (
                <div className="text-xs text-slate-300">
                  By construction s is Alice’s valid textbook signature of the “message” sᵉ mod n, whose first bytes read{' '}
                  <span className="break-all font-mono" style={{ color: INK.attack }}>
                    {forgedPreview}
                  </span>
                  . Eve did not choose it, so it is gibberish, but the signature verifies: an existential forgery.
                </div>
              )}
            </div>
          )}
          {eveTried === 'multiply' && (
            <div className="space-y-1">
              {hashed ? (
                <>
                  <div className="text-xs text-slate-300">
                    Alice has signed “{EVE_HASHED_PAIR[0]}” and “{EVE_HASHED_PAIR[1]}”. Eve multiplies the two signatures and hopes the product signs “{EVE_TARGET}”.
                  </div>
                  <Line name="product opens to H₁ × H₂ mod n =">
                    <Num value={eve.multiply.opens} colour={INK.attack} max={40} />
                  </Line>
                  <Line name="SHA-256(“Pay Eve £1000”) =">
                    <Num value={eve.multiply.target} colour={INK.hash} max={40} />
                  </Line>
                </>
              ) : (
                <>
                  <div className="text-xs text-slate-300">
                    Eve wants “{EVE_TARGET}” signed. She picks a random m₁, sets m₂ = target × m₁⁻¹ mod n, and gets Alice to sign both: they look like random
                    numbers, not like the message. Then she multiplies the signatures.
                  </div>
                  <Line name="m₁ =">
                    <Num value={eve.multiply.m1} colour={INK.attack} max={30} />
                  </Line>
                  <Line name="m₂ =">
                    <Num value={eve.multiply.m2} colour={INK.attack} max={30} />
                  </Line>
                  <Line name="s₁ × s₂ mod n =">
                    <Num value={eve.multiply.s} colour={INK.attack} max={30} />
                  </Line>
                  <Line name="opens to">
                    <span className="break-all" style={{ color: INK.attack }}>
                      “{displayText(fromUtf8(bigToBytes(eve.multiply.opens) as Uint8Array))}”
                    </span>
                  </Line>
                </>
              )}
              <div className="text-sm font-semibold" style={{ color: eve.multiply.ok ? INK.attack : INK.public }}>
                {eve.multiply.ok
                  ? `Forgery verifies: Alice never signed “${EVE_TARGET}”.`
                  : 'Forgery fails: the product of two hashes is not the hash of anything Eve can write down.'}
              </div>
            </div>
          )}
          {eveTried === 'none' && <div className="text-xs text-slate-400">Choose one of Eve’s two tricks.</div>}
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={valid ? 'valid' : 'invalid'} label="verification" tone={valid ? 'emerald' : undefined} alarming={!valid} />
          <DemoStat value={sentSignature === null ? '—' : `${bitLength(sentSignature)} bits`} label="size of the signature s" />
          <DemoStat value={hashed ? '256 bits' : `${utf8(received).length} bytes`} label={hashed ? 'what is signed: a SHA-256 hash' : 'what is signed: the message itself'} />
          <DemoStat
            value={eveTried === 'none' ? '—' : eveTried === 'random' ? (hashed ? 'useless' : 'verifies') : eve.multiply.ok ? 'verifies' : 'fails'}
            label="Eve’s last forgery"
            tone={eveTried !== 'none' && (eveTried === 'random' ? !hashed : eve.multiply.ok) ? 'rose' : undefined}
          />
        </div>
        <DemoCallout tone={hashed ? undefined : 'rose'}>
          {hashed ? (
            <>
              Changing one character changes the SHA-256 hash completely, and flipping one bit of s changes sᵉ mod n completely, so either change is caught. Eve’s
              tricks need a message with a chosen hash, which no one knows how to find.
            </>
          ) : (
            <>
              Signing the message directly keeps RSA’s algebra: (s<sub>1</sub>s<sub>2</sub>)<sup>e</sup> = s<sub>1</sub>
              <sup>e</sup>s<sub>2</sub>
              <sup>e</sup>, and any s signs sᵉ. Hashing first breaks that algebra.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Sky is the message, violet a hash, emerald public values (the signature travels in public), red Eve’s forgeries; yellow outlines bytes that differ. This
          hash-then-sign is a teaching version: real schemes (PKCS#1 v1.5, PSS) wrap the hash in padding that fills the whole width of n. The key is seeded, so
          it is the same every visit; real keys come from a secure generator.
        </DemoNote>
      </DemoControls>
    </>
  );
}
