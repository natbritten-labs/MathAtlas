'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { flipBit, fromUtf8, getBit, hammingDistance, printable, utf8 } from '@/lib/crypto/bytes';
import { ctrEncrypt, forgeCtr } from '@/lib/crypto/modes';
import { randomBytes, seededRng } from '@/lib/crypto/random';
import { BOB, INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { hex2 } from './shared';

/**
 * CTR is malleable. A payment order is encrypted with AES-CTR; Eve cannot read or decrypt anything,
 * but flipping ciphertext bit i flips exactly plaintext bit i, so if she knows (or guesses) what the
 * plaintext says she can XOR in the difference and Bob decrypts her version without any error.
 */

const MESSAGE = 'PAY ALICE 100';
const PLAIN = utf8(MESSAGE);
const rng = seededRng(0x5ca1ab1e);
const KEY = randomBytes(rng, 16);
const NONCE = randomBytes(rng, 8);
const ORIGINAL = ctrEncrypt(PLAIN, KEY, NONCE)!;

export function MalleablePanel() {
  const [cipher, setCipher] = useState<Uint8Array>(ORIGINAL);
  const [wish, setWish] = useState('PAY EVE   900');

  const decrypted = useMemo(() => ctrEncrypt(cipher, KEY, NONCE)!, [cipher]);
  const flipped = hammingDistance(cipher, ORIGINAL);
  const changedChars = Array.from(decrypted).filter((b, i) => b !== PLAIN[i]).length;
  const wishBytes = utf8(wish);
  const wishOk = wishBytes.length === PLAIN.length;

  /**
   * Make the text at `offset` read `to`. Eve knows the original order and every difference she has
   * XORed in, so she knows what the plaintext says now without decrypting:
   * original plaintext ⊕ (current ciphertext ⊕ original ciphertext).
   */
  const apply = (offset: number, to: string) => {
    const wanted = utf8(to);
    const known = new Uint8Array(wanted.length);
    for (let i = 0; i < wanted.length; i++) known[i] = PLAIN[offset + i] ^ cipher[offset + i] ^ ORIGINAL[offset + i];
    const f = forgeCtr(cipher, offset, known, wanted);
    if (f) setCipher(f);
  };

  return (
    <>
      <div className="space-y-4 p-4">
        <div>
          <div className="mb-1 text-xs font-semibold" style={{ color: INK.cipher }}>
            Ciphertext on the wire: tap any bit to flip it
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-2">
            {Array.from(cipher, (byte, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="flex">
                  {Array.from({ length: 8 }, (_, j) => {
                    const bit = 8 * i + j;
                    const on = getBit(cipher, bit) === 1;
                    const changed = on !== (getBit(ORIGINAL, bit) === 1);
                    return (
                      <button
                        key={j}
                        type="button"
                        aria-label={`Flip bit ${j + 1} of byte ${i + 1}`}
                        onClick={() => setCipher((c) => flipBit(c, bit))}
                        className="m-px h-4 w-3 rounded-[2px] border border-slate-700"
                        style={{ background: changed ? INK.changed : on ? INK.cipher : INK.bitOff }}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[10px]" style={{ color: INK.cipher }}>
                  {hex2(byte)}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold" style={{ color: BOB.colour }}>
            What {BOB.name}&rsquo;s bank decrypts
          </div>
          <div className="flex flex-wrap gap-0.5">
            {Array.from(decrypted, (b, i) => {
              const changed = b !== PLAIN[i];
              return (
                <span
                  key={i}
                  className="inline-flex h-9 w-7 items-center justify-center rounded border font-mono text-lg"
                  style={{
                    color: changed ? INK.changed : INK.plain,
                    borderColor: changed ? INK.changed : 'rgba(56, 189, 248, 0.35)',
                    background: changed ? 'rgba(250, 204, 21, 0.1)' : undefined,
                  }}
                >
                  {b === 0x20 ? ' ' : printable(b)}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => apply(10, '9')}>Change 1 → 9</ActionButton>
          <ActionButton onClick={() => apply(4, 'EVE  ')}>Change ALICE → EVE</ActionButton>
          <ActionButton onClick={() => setCipher(ORIGINAL)}>Reset</ActionButton>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="block min-w-[12rem] flex-1 text-xs text-muted-foreground">
            <span className="mb-1 block">Eve&rsquo;s version: any {PLAIN.length} ASCII characters</span>
            <input
              type="text"
              value={wish}
              maxLength={PLAIN.length}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setWish(e.target.value.slice(0, PLAIN.length))}
              className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            />
          </label>
          <ActionButton primary disabled={!wishOk} onClick={() => apply(0, wish)}>
            Rewrite the message
          </ActionButton>
        </div>
        {!wishOk && (
          <div className="text-xs text-muted-foreground">
            Needs exactly {PLAIN.length} bytes; this is {wishBytes.length}
            {/[^\x00-\x7f]/.test(wish) ? ' (characters outside ASCII take more than one byte)' : ''}. CTR keeps lengths, so Eve can only
            change bytes, not add them.
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={flipped} label="ciphertext bits Eve flipped" tone="amber" />
          <DemoStat value={hammingDistance(decrypted, PLAIN)} label="plaintext bits changed" tone="amber" />
          <DemoStat value={0} label="key bits Eve used" tone="rose" />
        </div>
        <DemoCallout tone={changedChars > 0 ? 'rose' : undefined}>
          {changedChars === 0
            ? `The bank receives the order “${MESSAGE}”. Eve cannot read the ciphertext, but she can guess what a payment order says.`
            : `The bank decrypts “${fromUtf8(decrypted).replace(/[^\x20-\x7e]/g, '·')}” with no error: decryption always succeeds, because CTR has no way to notice a change. Every flipped ciphertext bit flipped the same plaintext bit, ${flipped} for ${hammingDistance(decrypted, PLAIN)}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cipher}>ciphertext bit 1</Key>
          <Key colour={INK.bitOff}>ciphertext bit 0</Key>
          <Key colour={INK.changed}>changed by Eve</Key>
          <Key colour={INK.plain}>decrypted plaintext</Key>
        </Legend>
        <DemoNote>
          AES-128 in CTR mode: ciphertext = plaintext ⊕ keystream, so flipping a ciphertext bit flips the same plaintext bit. Each byte is
          shown as its eight bits, most significant first, above its hex value. The helpers XOR in (what the text says) ⊕ (what Eve wants)
          at the right place. Encryption hides the message; only a MAC or authenticated encryption would reveal the change.
        </DemoNote>
      </DemoControls>
    </>
  );
}
