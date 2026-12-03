'use client';

import React, { useMemo } from 'react';
import { bitLength, formatBig, modPow } from '@/lib/crypto/bigint';
import { fromUtf8, utf8 } from '@/lib/crypto/bytes';
import {
  blockBytes,
  blocksToMessage,
  decrypt,
  decryptCRT,
  encrypt,
  messageBlocks,
  modPowTrace,
  type RsaKey,
} from '@/lib/crypto/rsa';
import { INK } from '../shared/canvas';
import { Line, StepCard, displayText } from './shared';

/**
 * Cards 6 and 7 of the key builder: the reader's message as numbers below n, encrypted block by
 * block with mᵉ mod n (square-and-multiply shown for the first block), and decrypted back with d,
 * by the plain formula and by the Chinese remainder theorem.
 */

const SHOWN_BLOCKS = 6;

export interface EncryptionRun {
  blocks: { m: bigint; c: bigint; back: bigint; backCrt: bigint; length: number }[];
  text: string | null;
  allMatch: boolean;
  /** m^(ed) ≡ m for every block. */
  identity: boolean;
  byteCount: number;
}

export function runEncryption(key: RsaKey, message: string): EncryptionRun {
  const bytes = utf8(message);
  const blocks = messageBlocks(bytes, key.n).map((b) => {
    const c = encrypt(b.m, key) as bigint;
    return { m: b.m, c, back: decrypt(c, key) as bigint, backCrt: decryptCRT(c, key) as bigint, length: b.length };
  });
  const joined = blocksToMessage(blocks.map((b) => ({ m: b.back, length: b.length })));
  const allMatch = blocks.every((b) => b.back === b.m && b.backCrt === b.m);
  // m^(ed) ≡ m (mod n), checked on up to three blocks (the exponent ed is twice the size of n).
  const identity = blocks.slice(0, 3).every((b) => modPow(b.m, key.e * key.d, key.n) === b.m);
  return { blocks, text: joined ? fromUtf8(joined) : null, allMatch, identity, byteCount: bytes.length };
}

function PowView({ m, key_ }: { m: bigint; key_: RsaKey }) {
  const trace = useMemo(() => modPowTrace(m, key_.e, key_.n), [m, key_]);
  const dBits = bitLength(key_.d);
  const dOnes = key_.d.toString(2).split('').filter((b) => b === '1').length;
  return (
    <div className="mt-2 space-y-1 rounded-md border border-slate-700 p-2">
      <div className="text-[11px] text-slate-400">
        Square-and-multiply for the first block: read e = {key_.e.toString(2)} (binary) from the left; square at every bit, multiply by m at every 1.
      </div>
      <div className="flex flex-wrap gap-1">
        {trace.steps.map((s, i) => (
          <div
            key={i}
            className="min-w-[3.25rem] rounded border px-1.5 py-0.5 text-center"
            style={{ borderColor: s.op === 'multiply' ? INK.key : s.op === 'start' ? INK.plain : 'rgba(148, 163, 184, 0.35)' }}
          >
            <div className="text-[10px] text-slate-500">{s.op === 'start' ? 'm' : s.op === 'square' ? `bit ${s.bit}: square` : '× m'}</div>
            <div className="break-all font-mono text-[10px] text-slate-200">{formatBig(s.value, 14)}</div>
          </div>
        ))}
      </div>
      <div className="text-[11px] text-slate-400">
        {trace.squarings} squarings and {trace.multiplications} multiplication{trace.multiplications === 1 ? '' : 's'} instead of {(key_.e - BigInt(1)).toLocaleString('en-US')}{' '}
        multiplications done one at a time. Decrypting with d ({dBits} bits) takes {Math.max(0, dBits - 1)} squarings and {Math.max(0, dOnes - 1)} multiplications, which is why
        real systems pick a small e and decrypt with the faster CRT method.
      </div>
    </div>
  );
}

export function EncryptCards({ key_, run, lit }: { key_: RsaKey; run: EncryptionRun; lit: number }) {
  const size = blockBytes(key_.n);
  const many = run.blocks.length > 1;
  const shown = run.blocks.slice(0, SHOWN_BLOCKS);
  return (
    <>
      <StepCard index={6} title="Encrypt: c = mᵉ mod n" lit={lit >= 6} colour={INK.cipher}>
        {run.blocks.length === 0 ? (
          <div className="text-xs text-slate-400">— the message is empty: type something below.</div>
        ) : (
          <>
            <div className="text-[11px] text-slate-400">
              The message is {run.byteCount} UTF-8 byte{run.byteCount === 1 ? '' : 's'}. A number below n holds {size} byte{size === 1 ? '' : 's'}, so it makes {run.blocks.length}{' '}
              block{many ? 's' : ''}.
            </div>
            <div className="relative overflow-x-auto">
              <table className="w-full font-mono text-[11px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="pr-3 font-normal">block m</th>
                    <th className="font-normal">c = mᵉ mod n</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((b, i) => (
                    <tr key={i}>
                      <td className="break-all pr-3 align-top" style={{ color: INK.plain }}>
                        {formatBig(b.m, 26)}
                      </td>
                      <td className="break-all align-top" style={{ color: INK.cipher }}>
                        {formatBig(b.c, 26)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {run.blocks.length > SHOWN_BLOCKS && <div className="text-[11px] text-slate-500">…and {run.blocks.length - SHOWN_BLOCKS} more blocks.</div>}
            </div>
            {many && (
              <div className="text-[11px]" style={{ color: INK.changed }}>
                Warning: block by block, textbook RSA is a substitution cipher on blocks; the same block always gives the same c
                {size === 1 ? ', so repeated letters show through' : ''}. Real RSA adds fresh random padding (OAEP) and encrypts only a short AES key (hybrid encryption).
              </div>
            )}
            <PowView m={run.blocks[0].m} key_={key_} />
          </>
        )}
      </StepCard>

      <StepCard index={7} title="Decrypt: m = cᵈ mod n" lit={lit >= 7} colour={INK.plain}>
        {run.blocks.length === 0 ? (
          <div className="text-xs text-slate-400">— nothing to decrypt.</div>
        ) : (
          <>
            <Line name="first block back:">
              <span className="break-all font-mono" style={{ color: INK.plain }}>
                {formatBig(run.blocks[0].back, 40)}
              </span>
              <span className="text-slate-500"> (by CRT: {formatBig(run.blocks[0].backCrt, 20)})</span>
            </Line>
            <Line name="message back:">
              <span className="break-all" style={{ color: INK.plain }}>
                {run.text === null ? '—' : `“${displayText(run.text)}”`}
              </span>
            </Line>
            <div className="text-[11px]" style={{ color: run.allMatch && run.identity ? INK.public : INK.attack }}>
              {run.allMatch && run.identity ? (
                <>
                  Every block came back, by both methods, and m<sup>ed</sup> ≡ m (mod n) holds.
                </>
              ) : (
                'A block did not come back: this should not happen.'
              )}
            </div>
          </>
        )}
      </StepCard>
    </>
  );
}
