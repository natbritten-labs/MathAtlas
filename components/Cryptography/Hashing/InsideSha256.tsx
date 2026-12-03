'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { flipBit, getBit, hammingDistance, utf8 } from '@/lib/crypto/bytes';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { sha256, sha256Trace } from '@/lib/crypto/sha256';
import { INK, MONO, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { digestHex, hex2 } from './shared';
import { PaddingView, RoundsView, ScheduleView } from './Sha256Steps';
import { escapeBytes } from '@/lib/crypto/hashing';

/**
 * SHA-256 on the reader’s own text: the digest in hex and as a 16 × 16 grid of bits, a comparison
 * copy with one bit or one character changed (the changed digest bits in yellow), and a step view
 * of the padding, the message schedule and the 64 rounds of each block.
 */

const LIMIT = 300;
const DEFAULT_TEXT = 'Meet me at the old bridge at nine.';

type Change = { kind: 'bit'; bit: number } | { kind: 'char' } | null;
type View = 'padding' | 'schedule' | 'rounds';

/** The comparison copy of the message, and a description of what was changed. */
function changed(text: string, bytes: Uint8Array, change: Change): { bytes: Uint8Array; what: string } | null {
  if (!change || bytes.length === 0) return null;
  if (change.kind === 'bit') {
    const bit = change.bit % (bytes.length * 8);
    const byte = Math.floor(bit / 8);
    return {
      bytes: flipBit(bytes, bit),
      what: `bit ${(bit % 8) + 1} of byte ${byte + 1} flipped (${hex2(bytes[byte])} → ${hex2(bytes[byte] ^ (0x80 >> bit % 8))})`,
    };
  }
  // The last character, moved one place along in Unicode (a → b, z → {).
  const chars = Array.from(text);
  const last = chars[chars.length - 1];
  const code = last.codePointAt(0)!;
  // Skip the surrogate range, which is not a character on its own.
  const bumped = code === 0x10ffff ? code - 1 : code + 1;
  const next = String.fromCodePoint(bumped >= 0xd800 && bumped <= 0xdfff ? 0xe000 : bumped);
  const other = chars.slice(0, -1).join('') + next;
  return { bytes: utf8(other), what: `last character “${last}” changed to “${next}”` };
}

function DigestGrid({ digest, other }: { digest: Uint8Array; other: Uint8Array | null }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const cell = Math.max(8, Math.min(16, Math.floor((height - 30) / 16), Math.floor((width - 120) / 16)));
      const gridW = cell * 16;
      const hexW = 46;
      const x0 = Math.max(8, Math.floor((width - gridW - hexW) / 2));
      const y0 = 22;
      label(ctx, other ? 'digest bits: yellow = different in the changed copy' : 'the 256 digest bits, two bytes per row', width / 2, 10, INK.text, 'center');
      for (let i = 0; i < 256; i++) {
        const r = Math.floor(i / 16);
        const c = i % 16;
        const on = getBit(digest, i) === 1;
        const diff = other ? getBit(other, i) !== getBit(digest, i) : false;
        ctx.fillStyle = diff ? INK.changed : on ? INK.hash : INK.bitOff;
        ctx.fillRect(x0 + c * cell + 1, y0 + r * cell + 1, cell - 2, cell - 2);
      }
      ctx.font = MONO;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      for (let r = 0; r < 16; r++) {
        ctx.fillStyle = INK.hash;
        ctx.fillText(hex2(digest[2 * r]) + hex2(digest[2 * r + 1]), x0 + gridW + 8, y0 + r * cell + cell / 2);
      }
    },
    [digest, other],
  );
  return <canvas ref={ref} className="h-[290px] w-full" aria-label="The digest drawn as a 16 by 16 grid of bits" />;
}

export function InsideSha256() {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [change, setChange] = useState<Change>(null);
  const [view, setView] = useState<View>('rounds');
  const [blockChoice, setBlockChoice] = useState(0);

  const deferred = useDeferredValue(text);
  const bytes = useMemo(() => utf8(deferred), [deferred]);
  const trace = useMemo(() => sha256Trace(bytes), [bytes]);
  const copy = useMemo(() => changed(deferred, bytes, change), [deferred, bytes, change]);
  const copyDigest = useMemo(() => (copy ? sha256(copy.bytes) : null), [copy]);
  const blocks = trace.blocks.length;
  const block = Math.min(blockChoice, blocks - 1);
  const diffBits = copyDigest ? hammingDistance(trace.digest, copyDigest) : null;
  const truncatedNote = text.length >= LIMIT;

  const flipRandomBit = () => {
    if (bytes.length === 0) return;
    const rng = seededRng(freshSeed());
    setChange({ kind: 'bit', bit: randomInt(rng, bytes.length * 8) });
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <label className="block text-xs text-muted-foreground">
          <span className="mb-1 flex justify-between gap-2">
            <span>Your message (up to {LIMIT} characters; any text, encoded as UTF-8)</span>
            <span className="font-mono tabular-nums">{text.length}/{LIMIT}</span>
          </span>
          <textarea
            value={text}
            rows={2}
            maxLength={LIMIT}
            spellCheck={false}
            onChange={(e) => setText(Array.from(e.target.value).slice(0, LIMIT).join(''))}
            className="w-full resize-y rounded-md border bg-background px-2 py-1.5 font-mono text-sm"
            style={{ color: INK.plain }}
          />
        </label>
        <div className="space-y-1 text-xs">
          <div>
            <span className="text-muted-foreground">SHA-256 </span>
            <span className="break-all font-mono" style={{ color: INK.hash }}>
              {digestHex(trace.digest)}
            </span>
          </div>
          {copy && copyDigest && (
            <>
              <div className="text-muted-foreground">
                Changed copy: {copy.what}:{' '}
                <span className="break-all font-mono" style={{ color: INK.plain }}>
                  {escapeBytes(copy.bytes).slice(0, 120)}
                  {copy.bytes.length > 120 ? '…' : ''}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">its SHA-256 </span>
                <span className="break-all font-mono">
                  {Array.from(copyDigest, (b, i) => (
                    <span key={i} style={{ color: b === trace.digest[i] ? INK.hash : INK.changed }}>
                      {hex2(b)}
                      {i % 4 === 3 && i < 31 ? ' ' : ''}
                    </span>
                  ))}
                </span>
              </div>
            </>
          )}
        </div>
        <DigestGrid digest={trace.digest} other={copyDigest} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={flipRandomBit} disabled={bytes.length === 0}>
            Flip one bit of the message
          </ActionButton>
          <ActionButton onClick={() => setChange({ kind: 'char' })} disabled={bytes.length === 0}>
            Change the last character
          </ActionButton>
          <ActionButton onClick={() => setChange(null)} disabled={!change}>
            Clear the comparison
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={bytes.length} label="message bytes" />
          <DemoStat value={blocks} label="64-byte blocks after padding" />
          <DemoStat value={diffBits === null ? '—' : `${diffBits} / 256`} label="digest bits changed" tone="amber" />
          <DemoStat value="256 bits" label="digest length, whatever the input" tone="purple" />
        </div>
        <DemoCallout>
          {bytes.length === 0
            ? 'The empty message still has a digest: e3b0c442 98fc1c14 …, the hash of zero bytes. Type something to change one bit of.'
            : diffBits === null
              ? 'Flip one bit, or change the last character, and compare the two digests.'
              : `One bit of input changed ${diffBits} of the 256 output bits (${((diffBits / 256) * 100).toFixed(0)}%). A random pair of digests differs in 128 bits on average, give or take 8, and there is no pattern to which ones: that is the avalanche a good hash needs.`}
          {truncatedNote ? ' The message is at the length limit.' : ''}
        </DemoCallout>
        <Legend>
          <Key colour={INK.hash}>digest bit 1</Key>
          <Key colour={INK.bitOff}>digest bit 0</Key>
          <Key colour={INK.changed}>differs in the changed copy</Key>
        </Legend>
        <DemoNote>
          The real SHA-256 (FIPS 180-4), checked against the standard’s test vectors and Node. Bits are read row by row, the most significant
          bit of each byte first; the hex beside each row is the same two bytes.
        </DemoNote>
      </DemoControls>
      <DemoControls>
        <div className="text-sm font-semibold">Step through the computation</div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<View>
            aria-label="Step view"
            options={[
              { value: 'padding', label: '1. Padding' },
              { value: 'schedule', label: '2. Message schedule' },
              { value: 'rounds', label: '3. The 64 rounds' },
            ]}
            value={view}
            onValueChange={setView}
          />
        </div>
        {blocks > 1 && view !== 'padding' && (
          <LabeledSlider
            label="Block"
            value={block + 1}
            displayValue={`${block + 1} of ${blocks}`}
            min={1}
            max={blocks}
            onValueChange={(v) => setBlockChoice(v - 1)}
          />
        )}
      </DemoControls>
      {view === 'padding' && <PaddingView messageLength={bytes.length} padded={trace.padded} />}
      {view === 'schedule' && <ScheduleView key={`s${block}`} trace={trace.blocks[block]} block={block} />}
      {view === 'rounds' && (
        <RoundsView
          key={`r${block}`}
          trace={trace.blocks[block]}
          before={block === 0 ? null : trace.blocks[block - 1].stateOut}
          block={block}
          isLast={block === blocks - 1}
        />
      )}
    </DemoFrame>
  );
}
