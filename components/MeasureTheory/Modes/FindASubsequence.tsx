'use client';

import React, { useMemo, useState } from 'react';
import { typewriter } from '@/lib/measure-theory/modes';
import { Board, axes, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, fmt, line, several } from '../shared/kit';

const ROWS = 7;
const LAST = 2 ** ROWS - 1;

/** The typewriter's strokes, one lane for each row of keys; pick some and see which points they keep hitting. */
export function FindASubsequence() {
  const [x, setX] = useState(0.36);
  const [picked, setPicked] = useState<ReadonlySet<number>>(() => new Set([1, 3, 6, 11]));
  const hits = useMemo(() => Array.from({ length: LAST }, (_, i) => i + 1).filter((n) => { const t = typewriter(n); return x >= t.from && x < t.from + t.width; }), [x]);
  const chosen = [...picked].sort((a, b) => a - b);
  const mine = hits.filter((n) => picked.has(n));
  const total = chosen.reduce((s, n) => s + typewriter(n).width, 0);
  /** Length left uncovered by the strokes picked from each row on. */
  const tail = (row: number) => chosen.filter((n) => typewriter(n).row >= row).reduce((s, n) => s + typewriter(n).width, 0);
  const onePerRow = Array.from({ length: ROWS }, (_, r) => chosen.filter((n) => typewriter(n).row === r).length).every((c) => c <= 1);
  const draw = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], Array.from({ length: ROWS }, (_, r) => -r - 0.5), { yName: 'row', fy: (v) => String(0.5 - v) });
    for (let n = 1; n <= LAST; n++) {
      const { row, from, width } = typewriter(n);
      const hit = x >= from && x < from + width;
      const on = picked.has(n);
      box(pen, from + 0.0015, -row - 0.12, from + width - 0.0015, -row - 0.88, on ? INK.set : hit ? 'rgba(251,191,36,0.30)' : 'rgba(148,163,184,0.13)', on && hit ? INK.inner : undefined, 2);
    }
    line(pen.ctx, pen.x(x), pen.top - 6, pen.x(x), pen.bottom, INK.inner, 1.8);
  };
  const tap = (px: number, py: number) => {
    const row = Math.floor(-py);
    if (row < 0 || row >= ROWS || px < 0 || px >= 1) return;
    const n = 2 ** row + Math.floor(px * 2 ** row);
    setPicked((s) => {
      const next = new Set(s);
      if (!next.delete(n)) next.add(n);
      return next;
    });
  };
  return (
    <DemoFrame>
      <Board view={[0, 1, -ROWS, 0]} height={350} margin={{ left: 24, right: 14, top: 26, bottom: 24 }} draw={draw} onTap={tap} cursorStep={1 / 64} label="The strokes of the typewriter in seven rows. Tap to pick a stroke." handles={[{ id: 'point', label: 'the point', x, y: 0.12, axis: 'x', colour: INK.inner, step: 0.005, says: fmt(x, 3), onMove: (v) => setX(clamp(v, 0, 0.999)) }]} />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPicked(new Set(Array.from({ length: LAST }, (_, i) => i + 1)))}>Pick them all</ActionButton>
          <ActionButton onClick={() => setPicked(new Set(Array.from({ length: ROWS }, (_, r) => 2 ** r)))}>First of each row</ActionButton>
          <ActionButton onClick={() => setPicked(new Set(hits))}>Every one that hits the point</ActionButton>
          <ActionButton onClick={() => setPicked(new Set())}>None</ActionButton>
        </div>
        <LabeledSlider label="The point" displayValue={fmt(x, 3)} value={x} min={0} max={0.999} step={0.001} onValueChange={setX} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={hits.length} label="strokes of all that hit the point" />
          <DemoStat value={mine.length} label={`of your ${chosen.length} that hit it`} />
          <DemoStat value={fmt(total, 3)} label="total width of your strokes" />
        </div>
        <DemoCallout>
          {chosen.length === 0
            ? 'Pick some strokes. You want infinitely many in the end, but so that hardly any point is hit again and again.'
            : chosen.length === LAST
              ? `The full typewriter hits every point once in each row, ${ROWS} times here and endlessly often in all. At no point does it settle.`
              : onePerRow
                ? `At most one stroke in each row. Go on like this down all the rows. From row 5 on, all your strokes together would be no wider than 1/16 + 1/32 + … = 1/8, so outside a set of length 1/8 nothing is hit any more. From row 9 on it is 1/128. ${mine.length === chosen.length ? 'Your point is hit by every one of them. It is one of the few exceptions, and all of those have length 0 together.' : 'So almost every point settles.'}`
                : `Your strokes in rows 5 to ${ROWS} have total width ${fmt(tail(4), 3)}, and ${several(mine.length, 'stroke')} of yours ${mine.length === 1 ? 'hits' : 'hit'} the amber point. For a safe choice, take at most one stroke in each row.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
