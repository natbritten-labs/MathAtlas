'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const N = 6;

/** Cut 6 × 6 matrices into square blocks and multiply the blocks as if they were numbers. */
export function BlockCut() {
  const [size, setSize] = useState(3);
  const [picked, setPicked] = useState(0);
  const [seed, setSeed] = useState(2);
  const { a, b, c } = useMemo(() => {
    const r = makeRandom(seed);
    const v = () => Math.floor(r() * 5) - 2;
    const a = Array.from({ length: N * N }, v);
    const b = Array.from({ length: N * N }, v);
    const c = Array.from({ length: N * N }, (_, t) => {
      const [i, j] = [Math.floor(t / N), t % N];
      let s = 0;
      for (let k = 0; k < N; k++) s += a[i * N + k] * b[k * N + j];
      return s;
    });
    return { a, b, c };
  }, [seed]);
  const m = N / size;
  const blockOf = (t: number) => Math.floor(Math.floor(t / N) / size) * m + Math.floor((t % N) / size);
  const p = Math.min(picked, m * m - 1);
  const [bi, bj] = [Math.floor(p / m), p % m];
  // Block (bi, k) of A meets block (k, bj) of B; colour each pair the same.
  const tintA = (t: number) => {
    const [r, col] = [Math.floor(Math.floor(t / N) / size), Math.floor((t % N) / size)];
    return r === bi ? SERIES[col % SERIES.length] : undefined;
  };
  const tintB = (t: number) => {
    const [r, col] = [Math.floor(Math.floor(t / N) / size), Math.floor((t % N) / size)];
    return col === bj ? SERIES[r % SERIES.length] : undefined;
  };
  const sub = (i: number, j: number) => `${i + 1}${j + 1}`;
  return (
    <DemoFrame>
      <Board>
        <Caption>Press any entry of C to choose its block. Blocks of A and B in the same colour are multiplied together, and the products are added.</Caption>
        <div className="flex flex-wrap items-center gap-2 font-mono">
          <MatrixView values={a} columns={N} colour={INK.a} label="A" size={24} tint={tintA} />
          <span>×</span>
          <MatrixView values={b} columns={N} colour={INK.b} label="B" size={24} tint={tintB} />
          <span>=</span>
          <MatrixView values={c} columns={N} colour={INK.c} label="C" size={28} tint={(t) => (blockOf(t) === p ? INK.c : undefined)} onPick={(t) => setPicked(blockOf(t))} />
        </div>
        <p className="font-mono text-sm">
          C<sub>{sub(bi, bj)}</sub> ={' '}
          {Array.from({ length: m }, (_, k) => (
            <span key={k} style={{ color: SERIES[k % SERIES.length] }}>
              {k ? ' + ' : ''}A<sub>{sub(bi, k)}</sub>B<sub>{sub(k, bj)}</sub>
            </span>
          ))}
        </p>
        <Key items={Array.from({ length: m }, (_, k) => [SERIES[k % SERIES.length], `pair ${k + 1}`] as const)} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Block size" value={size} onValueChange={(s) => { setSize(s); setPicked(0); }} options={[1, 2, 3, 6].map((s) => ({ value: s, label: `${s} × ${s} blocks` }))} />
        <ActionButton onClick={() => setSeed((x) => x + 1)}>New numbers</ActionButton>
        <DemoCallout>
          {size === N
            ? 'One block is the whole matrix: nothing has been cut.'
            : size === 1
              ? 'Blocks of size 1 are just the entries, and the formula is the ordinary one.'
              : `Cut into a ${m} × ${m} grid of blocks, the product looks like a ${m} × ${m} product of numbers: each block of C needs ${m} block products, ${m ** 3} in all, each costing ${size ** 3} small products. ${m ** 3} × ${size ** 3} = ${N ** 3}, the same as before.`}
        </DemoCallout>
        <DemoNote>The formula never uses ab = ba for blocks, which is lucky, because matrices do not commute. That is the condition a 2 × 2 method must meet to be used on blocks.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
