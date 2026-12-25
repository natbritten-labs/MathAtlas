'use client';

import React, { useState } from 'react';
import { fatou } from '@/lib/measure-theory/limits';
import { seeded } from '@/lib/measure-theory/random';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, fmt, label } from '../shared/kit';

const CELLS = 6;
const MOST = 4;
const START = [[4, 1, 0, 2, 0, 3], [0, 3, 2, 0, 4, 1], [2, 0, 4, 1, 1, 0]];

export function FatouCells() {
  const [rows, setRows] = useState(START);
  const [seed, setSeed] = useState(1);
  const r = fatou(rows);
  const n = rows.length;
  // Each function has a lane four high; a lane for the lower limit follows.
  const lane = (i: number) => -i * 5;
  const draw = (pen: Pen) => {
    const { ctx, x, y, narrow } = pen;
    [...rows, r.lowest].forEach((row, i) => {
      const own = i < n;
      const base = lane(i) - 4;
      for (let v = 0; v <= MOST; v++) box(pen, 0, base + v, CELLS, base + v, null, INK.grid);
      row.forEach((h, c) => {
        box(pen, c + 0.05, base, c + 0.95, base + Math.max(h, 0.06), own ? INK.setSoft : INK.mass, own ? INK.set : INK.mass);
        if (own) box(pen, c + 0.05, base, c + 0.95, base + Math.max(r.lowest[c], 0.06), INK.massSoft);
      });
      label(ctx, own ? `f_${i + 1}` : narrow ? 'low' : 'lowest', x(0) - 8, y(base + 2), own ? INK.set : INK.mass, 'right');
      label(ctx, fmt(own ? r.areas[i] : r.inside, 2), x(CELLS) + 6, y(base + 2), own ? INK.text : INK.mass, 'left');
    });
    label(ctx, 'integral', x(CELLS) + 2, y(0.55), INK.dim, 'left');
  };
  const tap = (x: number, y: number) => {
    const i = Math.floor(-y / 5);
    const c = Math.floor(x);
    if (i < 0 || i >= n || c < 0 || c >= CELLS) return;
    // Tap at the height you want; tapping the top of a bar takes one off.
    const h = Math.max(1, Math.min(MOST, Math.ceil(y - (lane(i) - 4))));
    setRows((old) => old.map((row, k) => (k === i ? row.map((v, q) => (q === c ? (v === h ? h - 1 : h) : v)) : row)));
  };
  const equal = Math.abs(r.inside - r.outside) < 1e-9;
  const best = r.areas.indexOf(r.outside);
  return (
    <DemoFrame>
      <Board view={[0, CELLS, lane(n) - 4.2, 0.9]} height={90 + 84 * n} margin={{ left: 54, right: 56, top: 6, bottom: 4 }} draw={draw} label="Functions on six cells that repeat for ever, and their lowest values" onTap={tap} cursorStep={1 / (5 * n + 5)} />
      <DemoControls>
        <OptionGroup aria-label="Functions before the pattern repeats" value={n} onValueChange={(k) => setRows((old) => Array.from({ length: k }, (_, i) => old[i] ?? START[i % 3].map((v) => MOST - v)))} options={[2, 3, 4].map((value) => ({ value, label: `${value} functions` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { const rand = seeded(seed); setSeed(seed + 1); setRows(rows.map((row) => row.map(() => Math.floor(rand() * (MOST + 1))))); }}>Deal new heights</ActionButton>
          <ActionButton onClick={() => setRows(rows.map(() => [...rows[0]]))}>Make them all alike</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(r.inside, 3)} label="integral of the lowest values" />
          <DemoStat value={fmt(r.outside, 3)} label="lowest of the integrals" />
        </div>
        <DemoCallout>
          {equal
            ? `Equal, for now. f_${best + 1} has the smallest integral, and it is the lowest at every cell at once.`
            : `The functions f_1 to f_${n} take turns for ever. In each cell the lowest value keeps coming back, and the teal bars collect those values. They come from different functions, so together they lie below every one of them: ${fmt(r.inside, 2)} is less than ${fmt(r.outside, 2)}. Try to turn the inequality round.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
