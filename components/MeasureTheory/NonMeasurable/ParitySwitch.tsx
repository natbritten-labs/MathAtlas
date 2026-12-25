'use client';

import React, { useMemo, useState } from 'react';
import { oddDigits, oddLength } from '@/lib/measure-theory/vitali';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, ToggleButton, disc, fmt, label, line } from '../shared/kit';

const LAMPS = 12;
const START = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0];

export function ParitySwitch() {
  const [bits, setBits] = useState(START);
  const [n, setN] = useState(5);
  const [zoom, setZoom] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const x0 = bits.slice(0, zoom).reduce((s, b, i) => s + b * 2 ** -(i + 1), 0);
  const w = 2 ** -zoom;
  const point = bits.reduce((s, b, i) => s + b * 2 ** -(i + 1), 0) + 2 ** -(LAMPS + 1);
  const ones = bits.slice(0, n).reduce((s, b) => s + b, 0);
  const odd = oddDigits(point, n);
  const share = (oddLength(x0 + w, n) - oddLength(x0, n)) / w;
  const stripes = useMemo(() => Array.from({ length: n }, (_, k) => k + 1), [n]);
  const flip = (i: number) => {
    setBits((old) => old.map((b, k) => (k === i ? 1 - b : b)));
    setLast(i);
  };
  const draw = (pen: Pen) => {
    const { ctx, x, y, narrow } = pen;
    // One row for each number of digits read; the last row is the set itself.
    stripes.forEach((k) => {
      const [top, low] = k === n ? [-n + 1, -n - 1.4] : [1 - k, 0.28 - k];
      const cells = 2 ** k;
      const [from, to] = [Math.floor(x0 * cells + 1e-9), Math.ceil((x0 + w) * cells - 1e-9)];
      for (let i = from; i < to; i++) {
        if (!oddDigits((i + 0.5) / cells, k)) continue;
        const [a, b] = [Math.max(0, (i / cells - x0) / w), Math.min(1, ((i + 1) / cells - x0) / w)];
        box(pen, a, top, b, low, k === n ? INK.set : 'rgba(251,113,133,0.35)');
      }
      if (n <= 9 || k % 2 === 0 || k === n) label(ctx, narrow ? String(k) : `${k} digit${k === 1 ? '' : 's'}`, x(0) - 6, y((top + low) / 2), INK.dim, 'right', '11px ui-sans-serif, system-ui, sans-serif');
    });
    const at = x((point - x0) / w);
    line(ctx, at, y(0.2), at, y(-n - 1.5), INK.inner, 1.5);
    disc(ctx, at, y(0.25), 5, INK.inner);
  };
  return (
    <DemoFrame>
      <Board view={[0, 1, -n - 1.6, 0.6]} height={300} margin={{ left: 58, right: 14, top: 8, bottom: 6 }} draw={draw} label="Rows of stripes: points with an odd number of ones among their first binary digits" />
      <DemoControls>
        <div>
          <p className="mb-2 text-xs text-muted-foreground">The binary digits of the amber point. Press one to flip it.</p>
          <div className="flex flex-wrap gap-1">
            {bits.map((b, i) => (
              <ToggleButton key={i} pressed={b === 1} onPressedChange={() => flip(i)} aria-label={`digit ${i + 1}`} className={`min-w-9 font-mono ${i >= n ? 'opacity-50' : ''}`}>
                {b}
              </ToggleButton>
            ))}
          </div>
        </div>
        <LabeledSlider label="Digits read" value={n} min={1} max={LAMPS} onValueChange={(v) => (setN(v), setLast(null))} />
        <LabeledSlider label="Halve the window this many times" value={zoom} min={0} max={LAMPS - 1} onValueChange={setZoom} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setN(LAMPS), setZoom(0), setLast(null))}>Read them all</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${ones}, ${odd ? 'odd' : 'even'}`} label={`ones among the first ${n} digits`} />
          <DemoStat value={odd ? 'inside' : 'outside'} label="where the amber point is" />
          <DemoStat value={`${fmt(100 * share, 0)}%`} label="of this window lies in the set" />
        </div>
        <DemoCallout>
          {last !== null && last >= n ? `Digit ${last + 1} is not read, so flipping it changed nothing. ` : last !== null ? `Flipping digit ${last + 1} moved the point ${odd ? 'into' : 'out of'} the set, as flipping any one digit that is read does. ` : ''}
          {zoom < n
            ? `Exactly half of the window belongs to the set, at every zoom that leaves a digit to vary: flipping that digit swaps the part inside with the part outside. Imagine such a switch on all the digits at once, endless in number. Its set would fill half of every window at every scale.`
            : 'The window is now so small that no digit is left to vary, and it lies wholly inside or wholly outside. A switch on endlessly many digits would never reach this stage. Read more digits to push it back.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
