'use client';

import React, { useState } from 'react';
import { blockSum, ledger } from '@/lib/measure-theory/products';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, label } from '../shared/kit';

const N = 10;

export function TheLedger() {
  const [rows, setRows] = useState(5);
  const [cols, setCols] = useState(5);
  const [first, setFirst] = useState<'rows' | 'cols'>('rows');
  const sum = blockSum(rows, cols);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    box(pen, 0, 0, cols, -rows, 'rgba(45,212,191,0.10)', INK.mass, 2);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const v = ledger(i, j);
      const inside = i < rows && j < cols;
      if (v) box(pen, j + 0.06, -i - 0.06, j + 0.94, -i - 0.94, v > 0 ? (inside ? INK.set : 'rgba(251,113,133,0.25)') : inside ? INK.outer : 'rgba(56,189,248,0.25)');
      label(ctx, v ? (v > 0 ? '1' : '−1') : '·', x(j + 0.5), y(-i - 0.5), v ? '#ffffff' : INK.muted, 'center', '600 13px ui-monospace, Menlo, monospace');
    }
    for (let i = 0; i < N; i++) {
      if (first === 'rows') label(ctx, '0', x(N + 0.55), y(-i - 0.5), INK.inner, 'center');
      else label(ctx, i ? '0' : '1', x(i + 0.5), y(-N - 0.5), INK.inner, 'center');
    }
    label(ctx, '…', x(N + 0.1), y(-N - 0.1), INK.dim, 'center');
    label(ctx, first === 'rows' ? 'row totals' : 'column totals', x(N + 0.9), y(0.35), INK.inner, 'right');
  };
  return (
    <DemoFrame>
      <Board view={[-0.2, N + 1, -N - 0.9, 0.7]} height={400} even draw={draw} label="A ledger with 1 on the diagonal and minus 1 beside it" onTap={(x, y) => { setCols(Math.max(1, Math.min(N, Math.ceil(x)))); setRows(Math.max(1, Math.min(N, Math.ceil(-y)))); }} cursorStep={1 / 11} />
      <DemoControls>
        <OptionGroup aria-label="Add up first" value={first} onValueChange={setFirst} options={[{ value: 'rows', label: 'Each row first' }, { value: 'cols', label: 'Each column first' }]} />
        <LabeledSlider label="Rows in the block" value={rows} min={1} max={N} onValueChange={setRows} />
        <LabeledSlider label="Columns in the block" value={cols} min={1} max={N} onValueChange={setCols} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setRows(6), setCols(6))}>A square block</ActionButton>
          <ActionButton onClick={() => (setRows(6), setCols(7))}>One column wider</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sum} label={`total of the ${rows} by ${cols} block`} />
          <DemoStat value={first === 'rows' ? '0' : '1'} label={`grand total, ${first === 'rows' ? 'rows' : 'columns'} first`} />
          <DemoStat value="∞" label="total without the minus signs" />
        </div>
        <DemoCallout>
          {first === 'rows' ? 'Each endless row holds one 1 and one −1, so every row comes to 0, and so does the total.' : 'The first column holds only a 1. Every other column holds a −1 and a 1. So the total is 1.'}{' '}
          {sum === 1 ? 'Your block comes to 1, because it has at least as many rows as columns: each column in it is complete.' : 'Your block comes to 0, because it is wider than it is tall: each row in it is complete.'} Fubini’s theorem asks for the total without the signs to be finite, and here it is not.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
