'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomial, countText, gainFactor, logOmega, sharings } from '@/lib/thermo/counting';
import { INK, MONO, label, pointerPos, useCanvas } from '../shared/canvas';
import { line } from '../Gas/shared';
import { clamp } from '../shared/ui';
import { sig } from '@/components/QFT/Vacuum/plot';

/** Every way for a few oscillators to hold a few quanta, and the row of stars and bars that counts them. */

const MAX_N = 5;
const MAX_Q = 6;

interface Grid {
  columns: number;
  cw: number;
  ch: number;
}

/** Cells as square as the space allows. */
function fitGrid(count: number, w: number, h: number): Grid {
  let best: Grid = { columns: count, cw: w / count, ch: h };
  let size = 0;
  for (let columns = 1; columns <= count; columns++) {
    const cw = w / columns;
    const ch = h / Math.ceil(count / columns);
    if (Math.min(cw, ch) > size) {
      size = Math.min(cw, ch);
      best = { columns, cw, ch };
    }
  }
  return best;
}

export function StarsAndBarsPanel() {
  const [n, setN] = useState(3);
  const [q, setQ] = useState(4);
  const [chosen, setChosen] = useState(7);
  const list = useMemo(() => sharings(n, q), [n, q]);
  const at = Math.min(chosen, list.length - 1);
  const row = list[at];
  const gA = gainFactor(n, q);

  const gridRef = useCanvas(
    (ctx, w, h) => {
      const grid = fitGrid(list.length, w - 12, h - 12);
      list.forEach((sharing, i) => {
        const x = 6 + (i % grid.columns) * grid.cw;
        const y = 6 + Math.floor(i / grid.columns) * grid.ch;
        ctx.fillStyle = i === at ? INK.accentSoft : INK.panel;
        ctx.fillRect(x + 1.5, y + 1.5, grid.cw - 3, grid.ch - 3);
        const side = Math.min(grid.cw, 1.3 * grid.ch, 130) - 8;
        const x0 = x + (grid.cw - side) / 2;
        const unit = side / n;
        const base = y + grid.ch - 5;
        const step = Math.min(14, (grid.ch - 10) / Math.max(1, q));
        ctx.fillStyle = INK.energy;
        sharing.forEach((v, k) => {
          for (let s = 0; s < v; s++) ctx.fillRect(x0 + k * unit + 1, base - (s + 1) * step + 1, Math.max(1, unit - 2), Math.max(1, step - 1));
        });
        line(ctx, x0, base, x0 + side, base, INK.axis, 1);
        if (i === at) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1.5, y + 1.5, grid.cw - 3, grid.ch - 3);
        }
      });
    },
    [list, at, n, q],
  );

  const rowRef = useCanvas(
    (ctx, w, h) => {
      const symbols = row.flatMap((v, k) => [...new Array<string>(v).fill('star'), ...(k < n - 1 ? ['bar'] : [])]);
      const unit = Math.min(44, (w - 24) / Math.max(1, symbols.length));
      let x = (w - unit * symbols.length) / 2;
      const y = h / 2 - 8;
      for (const symbol of symbols) {
        if (symbol === 'star') {
          ctx.fillStyle = INK.energy;
          ctx.fillRect(x + 0.2 * unit, y - 0.3 * unit, 0.6 * unit, 0.6 * unit);
        } else {
          line(ctx, x + unit / 2, y - 0.5 * unit, x + unit / 2, y + 0.5 * unit, INK.text, 3);
        }
        x += unit;
      }
      if (symbols.length === 0) label(ctx, 'one oscillator and no quanta: nothing to write', w / 2, y, INK.dim, 'center');
      label(ctx, `${q} quanta and ${n - 1} dividers: ${q + n - 1} symbols in a row`, w / 2, h - 12, INK.dim, 'center', MONO);
    },
    [row, n, q],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const grid = fitGrid(list.length, e.currentTarget.clientWidth - 12, e.currentTarget.clientHeight - 12);
    const column = clamp(Math.floor((px - 6) / grid.cw), 0, grid.columns - 1);
    const index = Math.max(0, Math.floor((py - 6) / grid.ch)) * grid.columns + column;
    if (index < list.length) setChosen(index);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={gridRef}
          className="h-[320px] w-full cursor-pointer"
          role="img"
          aria-label={`All ${list.length} ways for ${n} oscillators to hold ${q} quanta. Tap one to see it as a row of symbols.`}
          onPointerDown={pick}
        />
        <canvas ref={rowRef} className="h-[100px] w-full" role="img" aria-label={`The chosen sharing, ${row.join(', ')}, written as quanta and dividers.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setChosen((at + list.length - 1) % list.length)}>Previous</ActionButton>
          <ActionButton primary onClick={() => setChosen((at + 1) % list.length)}>
            Next
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Oscillators, N" value={n} min={1} max={MAX_N} onValueChange={setN} />
          <LabeledSlider label="Quanta, q" value={q} min={0} max={MAX_Q} onValueChange={setQ} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={list.length} label="arrangements drawn" tone="violet" />
          <DemoStat value={binomial(q + n - 1, q)} label={`C(${q + n - 1}, ${q}), choosing which symbols are quanta`} tone="teal" />
          <DemoStat value={`×${sig(gA, 3)}`} label="if one more quantum is added, (q + N) ÷ (q + 1)" />
          <DemoStat value={countText(logOmega(100 * n, 100 * q) * Math.LOG10E)} label="for a hundred times as many of both" tone="violet" />
        </div>
        <DemoCallout>
          The chosen arrangement has {row.join(' + ')} = {q} quanta. Write each quantum as a block and put a divider between one oscillator and
          the next: every arrangement is one row of symbols, and every row is one arrangement. So count the rows.
        </DemoCallout>
        <DemoNote>
          One quantum is the same as another: an arrangement says how many each oscillator holds, not which. Taking turns through the list, or hopping at random among them as the
          two blocks do, each comes up as often as any other.
        </DemoNote>
      </DemoControls>
    </>
  );
}
