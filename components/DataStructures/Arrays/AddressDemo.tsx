'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { addressFormula, addressOf } from '@/lib/data-structures/memory';
import { Cells } from '../shared/Cells';
import { INK } from '../shared/palette';

const BASE = 1000;

/**
 * A two-dimensional array and the one-dimensional memory it really lives in. Tap a cell of the
 * grid (or move with the arrow keys) and its address is computed from its row and column alone.
 */
export function AddressDemo() {
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(6);
  const [elem, setElem] = useState(4);
  const [order, setOrder] = useState<'row' | 'column'>('row');
  const [sel, setSel] = useState<[number, number]>([2, 3]);
  const i = Math.min(sel[0], rows - 1);
  const j = Math.min(sel[1], cols - 1);
  const index = order === 'row' ? i * cols + j : j * rows + i;
  const address = addressOf(i, j, rows, cols, elem, BASE, order);
  const n = rows * cols;
  // Memory cells in address order; each shows which (row, column) it holds.
  const cells = Array.from({ length: n }, (_, k) => {
    const r = order === 'row' ? Math.floor(k / cols) : k % rows;
    const c = order === 'row' ? k % cols : Math.floor(k / rows);
    const here = r === i && c === j;
    const sameLine = r === i;
    return { text: `${r},${c}`, fill: here ? INK.current : sameLine ? INK.item : INK.itemDim, ink: here || sameLine ? INK.background : INK.text };
  });
  const move = (e: React.KeyboardEvent) => {
    const d: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    setSel([Math.max(0, Math.min(rows - 1, i + v[0])), Math.max(0, Math.min(cols - 1, j + v[1]))]);
  };
  const neighbour = order === 'row' ? (j + 1 < cols ? `(${i}, ${j + 1})` : null) : i + 1 < rows ? `(${i + 1}, ${j})` : null;
  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div
          className="mx-auto grid w-fit gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          tabIndex={0}
          role="grid"
          aria-label="The array as a grid: tap a cell, or use the arrow keys"
          data-keyboard-scope
          onKeyDown={move}
        >
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => {
              const here = r === i && c === j;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  tabIndex={-1}
                  onClick={() => setSel([r, c])}
                  className="h-9 w-9 rounded font-mono text-xs sm:h-10 sm:w-11"
                  style={{ background: here ? INK.current : r === i ? INK.itemDim : INK.panelLight, color: here ? INK.background : INK.text }}
                >
                  {r},{c}
                </button>
              );
            }),
          )}
        </div>
        <Cells cells={cells} label="Memory, in address order" indexLabel={(k) => String(BASE + k * elem)} marks={[{ index, text: 'here', colour: INK.current }]} minCell={34} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Rows" value={rows} min={2} max={8} onValueChange={setRows} />
          <LabeledSlider label="Columns" value={cols} min={2} max={10} onValueChange={setCols} />
        </div>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Element size"
            value={elem}
            onValueChange={setElem}
            options={[
              { value: 1, label: '1-byte chars' },
              { value: 4, label: '4-byte ints' },
              { value: 8, label: '8-byte doubles' },
            ]}
          />
          <OptionGroup
            aria-label="Storage order"
            value={order}
            onValueChange={setOrder}
            options={[
              { value: 'row', label: 'Row by row' },
              { value: 'column', label: 'Column by column' },
            ]}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`(${i}, ${j})`} label="element" />
          <DemoStat value={index} label="position in memory" />
          <DemoStat value={address} label="address" />
        </div>
        <DemoCallout>
          Element ({i}, {j}) is at {addressFormula(i, j, rows, cols, elem, BASE, order)} = {address}: a few steps of arithmetic, the same work for a {n}-element array as for a billion.{' '}
          {neighbour
            ? `Stored ${order === 'row' ? 'row by row' : 'column by column'}, its neighbour in memory is ${neighbour}, ${elem} byte${elem === 1 ? '' : 's'} on, so reading along ${order === 'row' ? 'a row' : 'a column'} walks straight through memory.`
            : `It is the last of its ${order === 'row' ? 'row' : 'column'}; the next address starts the next one.`}
        </DemoCallout>
        <DemoNote>The array starts at address {BASE}. Yellow: the chosen element. Bright cyan: the rest of its row, {order === 'row' ? 'which sits together in memory' : `now spread out, ${rows * elem} bytes from each to the next`}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
