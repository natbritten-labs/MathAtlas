'use client';

import React, { useMemo, useState } from 'react';
import { mixColumnProducts, keyScheduleWords, type TraceEntry } from '@/lib/crypto/block-ciphers';
import { ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '../shared/canvas';
import { hex2 } from './shared';
import { SboxTable } from './SboxTable';

/**
 * What one step did to the selected byte, written out: the S-box lookup, where ShiftRows brought it
 * from, the four GF(2⁸) products of MixColumns, or the XOR with the round key and how that round key
 * came out of the key schedule.
 */

const B = ({ v, colour }: { v: number; colour?: string }) => (
  <span className="font-mono" style={colour ? { color: colour } : undefined}>
    {hex2(v)}
  </span>
);

const word = (w: number[]) => w.map(hex2).join('');

export function StepDetail({
  entry,
  before,
  selected,
  roundKey,
  keyBytes,
}: {
  entry: TraceEntry;
  before: TraceEntry | null;
  selected: number;
  roundKey: Uint8Array;
  keyBytes: Uint8Array;
}) {
  const [showSchedule, setShowSchedule] = useState(false);
  const words = useMemo(() => keyScheduleWords(keyBytes), [keyBytes]);
  const row = selected % 4;
  const col = Math.floor(selected / 4);
  const out = entry.state[selected];

  if (!before) {
    return (
      <p className="text-sm text-muted-foreground">
        The 16 plaintext bytes fill the state column by column: byte 0 goes top left, byte 1 below it, and byte 4 starts the second
        column. Press Step to add the first round key.
      </p>
    );
  }
  const src = before.state;

  if (entry.step === 'SubBytes') {
    return (
      <div className="space-y-2 text-sm">
        <p>
          Every byte is replaced by its entry in one fixed table, the S-box. The selected byte <B v={src[selected]} /> becomes{' '}
          <B v={out} colour={INK.accent} />.
        </p>
        <SboxTable lookup={src[selected]} />
      </div>
    );
  }

  if (entry.step === 'ShiftRows') {
    const from = (col + row) % 4;
    return (
      <p className="text-sm">
        Row {row} turns left by {row} {row === 1 ? 'place' : 'places'} (row 0 stays put). The selected byte <B v={out} colour={INK.accent} />{' '}
        in column {col} came from column {from} of row {row}. After this step, the four bytes of every column come from four different
        columns, which is what lets MixColumns spread a change across the whole block in two rounds.
      </p>
    );
  }

  if (entry.step === 'MixColumns') {
    const column = [0, 1, 2, 3].map((r) => src[4 * col + r]);
    const m = mixColumnProducts(column, row);
    if (!m) return null;
    return (
      <div className="space-y-2 text-sm">
        <p>
          Column {col} is multiplied by the matrix with rows [2 3 1 1], [1 2 3 1], [1 1 2 3], [3 1 1 2], in the field GF(2<sup>8</sup>):
          multiplying by 2 shifts the bits left and, if a bit falls off the top, XORs in 1b; multiplying by 3 is that, ⊕ the byte itself;
          adding is XOR. Output row {row} uses the row [{m.coefficients.join(' ')}]:
        </p>
        <div className="relative overflow-x-auto rounded-md border bg-muted/30 p-2 font-mono text-xs">
          <div className="whitespace-nowrap">
            {m.coefficients.map((c, k) => (
              <span key={k}>
                {k > 0 && ' ⊕ '}
                {c}·{hex2(column[k])}
              </span>
            ))}
          </div>
          <div className="whitespace-nowrap">
            ={' '}
            {m.products.map((p, k) => (
              <span key={k}>
                {k > 0 && ' ⊕ '}
                {hex2(p)}
              </span>
            ))}{' '}
            = <span style={{ color: INK.accent }}>{hex2(m.result)}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Each output byte depends on all four bytes of its column, so one changed byte in becomes four changed bytes out.
        </p>
      </div>
    );
  }

  if (entry.step === 'AddRoundKey') {
    const r = entry.round;
    const mine = words ? words.slice(4 * r, 4 * r + 4) : [];
    return (
      <div className="space-y-2 text-sm">
        <p>
          Each byte is XORed with the matching byte of round key {r}: <B v={src[selected]} /> ⊕{' '}
          <B v={roundKey[selected]} colour={INK.key} /> = <B v={out} colour={INK.accent} />. This is the only step that uses the key;
          the others are fixed and public.
        </p>
        <p className="font-mono text-xs break-all" style={{ color: INK.key }}>
          round key {r}: {word(Array.from(roundKey.slice(0, 4)))} {word(Array.from(roundKey.slice(4, 8)))}{' '}
          {word(Array.from(roundKey.slice(8, 12)))} {word(Array.from(roundKey.slice(12, 16)))}
        </p>
        <ToggleButton pressed={showSchedule} onPressedChange={setShowSchedule}>
          {showSchedule ? 'Hide' : 'Show'} how round key {r} was made
        </ToggleButton>
        {showSchedule && (
          <div className="relative space-y-1 overflow-x-auto rounded-md border bg-muted/30 p-2 font-mono text-xs">
            {r === 0 ? (
              <p className="whitespace-normal font-sans">Round key 0 is the key itself, as four 4-byte words w0 … w3.</p>
            ) : (
              mine.map((w) =>
                w.rotated && w.substituted && w.temp && w.back ? (
                  <div key={w.index} className="whitespace-nowrap">
                    w{w.index} = w{w.index - 4} ⊕ (S-box of w{w.index - 1} turned left) ⊕ Rcon: {word(w.back)} ⊕ {word(w.substituted)} ⊕{' '}
                    {hex2(w.rcon ?? 0)}000000 = <span style={{ color: INK.key }}>{word(w.word)}</span>
                  </div>
                ) : (
                  <div key={w.index} className="whitespace-nowrap">
                    w{w.index} = w{w.index - 4} ⊕ w{w.index - 1}: {word(w.back ?? [])} ⊕ {word(w.temp ?? [])} ={' '}
                    <span style={{ color: INK.key }}>{word(w.word)}</span>
                  </div>
                ),
              )
            )}
            {r > 0 && (
              <p className="whitespace-normal pt-1 font-sans text-muted-foreground">
                The first word of each round key passes through the S-box after turning its bytes left by one, and gets a round constant
                (01, 02, 04, …, doubling in GF(2<sup>8</sup>)) so that no two rounds look alike; the other three are plain XORs.
              </p>
            )}
          </div>
        )}
      </div>
    );
  }
  return null;
}
