'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Bar, Board, Caption, Key, PixelSvg, count } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Squares for the products at one level of halving: r^level squares of side n / 2^level. */
function Level({ r, level }: { r: number; level: number }) {
  const shown = Math.min(r ** level, 4096);
  return (
    <PixelSvg height={(w) => Math.min(110, w / 4)} label={`${r ** level} products of size n over ${2 ** level}`}>
      {(w, h) => {
        const columns = Math.ceil(Math.sqrt((shown * w) / h));
        const cell = Math.min(w / columns, h / Math.ceil(shown / columns));
        return Array.from({ length: shown }, (_, i) => (
          <rect key={i} x={(i % columns) * cell + 1} y={Math.floor(i / columns) * cell + 1} width={Math.max(1, cell - 2)} height={Math.max(1, cell - 2)} fill={INK.product} opacity={0.85} />
        ));
      }}
    </PixelSvg>
  );
}

/** Halve, halve again: with eight half-size products nothing is saved; with seven, every level saves an eighth. */
export function EightHalves() {
  const [r, setR] = useState(8);
  const [k, setK] = useState(10);
  const n = 2 ** k;
  const rows = Array.from({ length: Math.min(k, 3) + 1 }, (_, level) => level);
  const total = r ** k;
  return (
    <DemoFrame>
      <Board>
        <Caption>Each row is one level of halving. Every square is a product still to be done, of matrices n/2<sup>level</sup> wide; its work is the cube of its width.</Caption>
        {rows.map((level) => (
          <div key={level}>
            <p className="text-xs" style={{ color: INK.dim }}>
              Level {level}: {count(r ** level)} product{level ? 's' : ''} of side n/{2 ** level}, work {r === 8 || level === 0 ? '' : `${((r / 8) ** level).toFixed(3)} × `}n<sup>3</sup>{r === 8 ? ', unchanged' : ''}
            </p>
            <Level r={r} level={level} />
          </div>
        ))}
        <div className="space-y-2">
          <Bar share={1} colour={INK.wrong} label={`Ordinary method, n = ${count(n)}`} value={count(n ** 3)} />
          <Bar share={total / n ** 3} colour={INK.c} label={`${r} products a level, down to single numbers`} value={count(total)} />
        </div>
        <Key items={[[INK.product, 'one product still to do'], [INK.wrong, <>n<sup>3</sup> products</>], [INK.c, `${r} per level, ${k} levels`]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Half-size products at each level" value={r} onValueChange={setR} options={[{ value: 8, label: 'Eight halves' }, { value: 7, label: 'Seven (Strassen)' }]} />
        <LabeledSlider label="Size n" value={k} min={1} max={20} displayValue={count(n)} aria-label="Size n, as a power of two" onValueChange={setK} />
        <DemoCallout>
          {r === 8
            ? <>Cutting each matrix into four blocks needs 8 block products, each an eighth of the work, so every level costs the same: {count(n ** 3)} products for n = {count(n)}, exactly n<sup>3</sup>. Halving alone saves nothing.</>
            : <>With 7 products a level the work shrinks by 7/8 each time. After {k} level{k === 1 ? '' : 's'} that is {count(total)} products instead of {count(n ** 3)}: n to the power log<sub>2</sub> 7 ≈ 2.807 rather than 3, a saving of {(100 * (1 - total / n ** 3)).toFixed(1)}%.</>}
        </DemoCallout>
        <DemoNote>Counts are of multiplications of single numbers. Additions of blocks cost n<sup>2</sup> at the top level and less below, which matters at small sizes and is counted in <Link href="/fast-multiplication/strassens-seven" className="underline">Strassen’s Seven</Link>.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
