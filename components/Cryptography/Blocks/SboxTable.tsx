'use client';

import React, { useMemo, useState } from 'react';
import { AFFINE_SBOX, sboxProperties } from '@/lib/crypto/block-ciphers';
import { SBOX } from '@/lib/crypto/aes';
import { DemoStat } from '@/components/shared/DemoControls';
import { INK } from '../shared/canvas';
import { hex2 } from './shared';

/**
 * AES's S-box as a 16 × 16 table: the byte xy is looked up in row x (its high hex digit) and column y
 * (its low one). The byte the current SubBytes step is looking at is marked; hover or tap any cell to
 * read its entry. Underneath, the two measures that make it a good S-box, against the affine map alone.
 */

export function SboxTable({ lookup }: { lookup: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? lookup;
  const good = useMemo(() => sboxProperties(SBOX), []);
  const bad = useMemo(() => sboxProperties(AFFINE_SBOX), []);
  const hi = lookup >> 4;
  const lo = lookup & 15;

  return (
    <div className="space-y-3">
      <p className="text-sm">
        S(<span className="font-mono">{hex2(shown)}</span>) ={' '}
        <span className="font-mono" style={{ color: INK.accent }}>
          {hex2(SBOX[shown])}
        </span>
        : row <span className="font-mono">{(shown >> 4).toString(16)}</span>, column{' '}
        <span className="font-mono">{(shown & 15).toString(16)}</span>
        {hover !== null && hover !== lookup ? ' (the cell under the pointer)' : ' (the selected byte)'}
      </p>
      <div className="relative overflow-x-auto">
        <div
          className="grid min-w-[440px] font-mono text-[10px] leading-none"
          style={{ gridTemplateColumns: 'repeat(17, minmax(0, 1fr))' }}
          onMouseLeave={() => setHover(null)}
          role="grid"
          aria-label="The AES S-box"
        >
          <div />
          {Array.from({ length: 16 }, (_, c) => (
            <div key={`h${c}`} className="py-1 text-center text-muted-foreground" style={c === lo ? { color: INK.accent } : undefined}>
              {c.toString(16)}
            </div>
          ))}
          {Array.from({ length: 16 }, (_, r) => (
            <React.Fragment key={r}>
              <div className="py-1 text-center text-muted-foreground" style={r === hi ? { color: INK.accent } : undefined}>
                {r.toString(16)}
              </div>
              {Array.from({ length: 16 }, (_, c) => {
                const x = 16 * r + c;
                const isLookup = x === lookup;
                const inLine = r === hi || c === lo;
                return (
                  <button
                    type="button"
                    key={c}
                    onMouseEnter={() => setHover(x)}
                    onFocus={() => setHover(x)}
                    onClick={() => setHover(x)}
                    aria-label={`S(${hex2(x)}) = ${hex2(SBOX[x])}`}
                    className="m-px rounded-sm py-1 text-center"
                    style={{
                      background: isLookup ? INK.accent : inLine ? 'rgba(52, 211, 153, 0.18)' : x === hover ? 'rgba(148, 163, 184, 0.3)' : undefined,
                      color: isLookup ? '#052e16' : undefined,
                    }}
                  >
                    {hex2(SBOX[x])}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      {good && bad && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={good.differentialUniformity} label="AES S-box: largest entry of its difference table (lower is better)" />
          <DemoStat value={good.nonlinearity} label="AES S-box: nonlinearity (distance from the nearest affine map)" />
          <DemoStat value={bad.differentialUniformity} label="the affine map alone: largest difference-table entry" alarming />
          <DemoStat value={bad.nonlinearity} label="the affine map alone: nonlinearity" alarming />
        </div>
      )}
    </div>
  );
}
