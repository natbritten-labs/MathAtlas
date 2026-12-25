'use client';

import React, { useMemo, useState } from 'react';
import { cheapestCover, quad } from '@/lib/measure-theory/dimension';
import { Board, box, type Pen } from '../shared/Board';
import { cantorPieces } from '../shared/shapes';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, ToggleButton, clamp, count, fmt } from '../shared/kit';

const LEVELS = 6;
const N = 2 ** LEVELS;
const make = (on: (x: number, y: number) => boolean) => Uint8Array.from({ length: N * N }, (_, i) => (on((i % N) + 0.5, Math.floor(i / N) + 0.5) ? 1 : 0));
const dust = cantorPieces(3);
const PRESETS = [
  { name: 'Signature', on: (x: number, y: number) => Math.abs(y - 32 - 17 * Math.sin(x / 7) * Math.cos(x / 17)) < 1.2 + 14 * Math.abs(Math.cos(x / 7)) / 9 && x > 5 && x < 59 },
  { name: 'Line', on: (x: number, y: number) => Math.abs(y - 0.6 * x - 12) < 0.9 && x > 4 && x < 60 },
  { name: 'Blob', on: (x: number, y: number) => Math.hypot(x - 33, y - 30) < 20 },
  { name: 'Dust', on: (x: number, y: number) => [x / N, y / N].every((v) => dust.some(([a, b]) => v >= a - 0.005 && v <= b + 0.005)) },
];

export function CheapestCover() {
  const [mask, setMask] = useState(() => make(PRESETS[0].on));
  const [s, setS] = useState(1);
  const [from, setFrom] = useState(1);
  const [ink, setInk] = useState(true);
  const tree = useMemo(() => quad(mask, LEVELS), [mask]);
  const best = useMemo(() => cheapestCover(tree, s, from), [tree, s, from]);
  const cells = tree.ink[0][0];
  const small = cells * N ** -s;
  const sizes = useMemo(() => {
    const out = new Map<number, number>();
    for (const [, , h] of best.boxes) out.set(h, (out.get(h) ?? 0) + 1);
    return [...out].sort((a, b) => b[0] - a[0]);
  }, [best]);
  const paint = (x: number, y: number) => {
    const [cx, cy] = [x * N, y * N];
    if (cx < -1 || cy < -1 || cx > N + 1 || cy > N + 1) return;
    setMask((old) => old.map((v, i) => (Math.hypot((i % N) + 0.5 - cx, Math.floor(i / N) + 0.5 - cy) < (ink ? 1.1 : 2.6) ? (ink ? 1 : 0) : v)));
  };
  const draw = (pen: Pen) => {
    box(pen, 0, 0, 1, 1, null, INK.axis);
    for (let i = 0; i < N * N; i++) if (mask[i]) box(pen, (i % N) / N, Math.floor(i / N) / N, ((i % N) + 1.04) / N, (Math.floor(i / N) + 1.04) / N, INK.set);
    for (const [x, y, h] of best.boxes) box(pen, x, y, x + h, y + h, h > 1 / N ? 'rgba(56,189,248,0.16)' : null, INK.outer, h > 1 / N ? 1.6 : 0.8);
  };
  return (
    <DemoFrame>
      <Board view={[-0.02, 1.02, -0.02, 1.02]} height={430} even draw={draw} onPaint={paint} cursorStep={1 / N} label="A drawing, covered as cheaply as possible by squares" />
      <DemoControls>
        <LabeledSlider label="Power s: a square of side h costs h^s" displayValue={fmt(s, 2)} value={s} min={0} max={2.5} step={0.01} onValueChange={setS} />
        <LabeledSlider label="Largest square allowed" displayValue={from ? `1/${2 ** from}` : '1'} value={from} min={0} max={LEVELS} onValueChange={setFrom} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={ink} onPressedChange={setInk} aria-label="Draw with ink">{ink ? 'Drawing' : 'Rubbing out'}</ToggleButton>
          {PRESETS.map((o) => <ActionButton key={o.name} onClick={() => setMask(make(o.on))}>{o.name}</ActionButton>)}
          <ActionButton onClick={() => setMask(new Uint8Array(N * N))}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(best.cost, 3)} label="lowest price" />
          <DemoStat value={count(best.boxes.length)} label="squares used" />
          <DemoStat value={fmt(small, 3)} label="price with smallest squares only" />
        </div>
        <DemoCallout>
          {cells === 0
            ? 'Nothing is drawn, so nothing has to be covered and the price is 0.'
            : `Of all the ways to cover the drawing with squares from repeated halving, this is the cheapest: ${sizes.slice(0, 3).map(([h, n]) => `${count(n)} of side ${h === 1 ? 1 : `1/${1 / h}`}`).join(', ')}${sizes.length > 3 ? ' and smaller ones' : ''}. ${s < 0.9 ? 'A low power makes small squares dear, so large ones win.' : s > 1.6 ? 'A high power makes small squares cheap, so the cover hugs the ink.' : 'Near s = 1 the price is much like a length.'} ${clamp(from, 0, LEVELS) === LEVELS ? 'With only the smallest squares allowed there is no choice left.' : 'Allow only smaller squares and the price can only rise.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
