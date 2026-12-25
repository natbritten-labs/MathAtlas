'use client';

import React, { useState } from 'react';
import { area, areaLimit, ceiling, ceilingArea, pointLimit, type Escape } from '@/lib/measure-theory/limits';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, Legend, LabeledSlider, clamp, fmt, label, pixels, rgb } from '../shared/kit';

type Fate = 'safe' | 'loose' | 'escape' | 'blowup';
const FATES: Record<Fate, { name: string; colour: string }> = {
  safe: { name: 'under a ceiling', colour: '#14857a' },
  loose: { name: 'agrees, with no ceiling', colour: '#7c5cc4' },
  escape: { name: 'area escapes', colour: '#c2374e' },
  blowup: { name: 'the functions blow up', colour: '#33415c' },
};
/** What happens to blocks of height n^a on [0, n^−b): whether the limit of the areas is the area of the limit. */
function fate(e: Escape): Fate {
  if (Number.isFinite(ceilingArea(e))) return 'safe';
  if (pointLimit(e) === 'infinite') return 'blowup';
  const limitArea = pointLimit(e) === 'one' ? 1 : 0;
  return (areaLimit(e) === 'zero' ? 0 : areaLimit(e) === 'one' ? 1 : Infinity) === limitArea ? 'loose' : 'escape';
}
const SIZE = 2;
const HUE = Object.fromEntries(Object.entries(FATES).map(([k, v]) => [k, rgb(v.colour)])) as Record<Fate, [number, number, number]>;

export function WhereAreaEscapes() {
  const [e, setE] = useState<Escape>({ a: 1, b: 1 });
  const [n, setN] = useState(3);
  const now = fate(e);
  const map = (pen: Pen) => {
    const { ctx, x, y } = pen;
    const side = 160;
    const img = pixels(side, side, (i, j, data, k) => {
      const c = HUE[fate({ b: ((i + 0.5) / side) * 2 * SIZE - SIZE, a: SIZE - ((j + 0.5) / side) * 2 * SIZE })];
      for (let q = 0; q < 3; q++) data[k + q] = c[q];
      data[k + 3] = 255;
    });
    if (img) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x(-SIZE), y(SIZE), x(SIZE) - x(-SIZE), y(-SIZE) - y(SIZE));
    }
    axes(pen, [-2, -1, 0, 1, 2], [-2, -1, 0, 1, 2], { yName: 'a: height n^a', fx: (v) => tidy(v), fy: (v) => tidy(v) });
    // The two lines on which the area neither dies nor grows, and the blocks neither sink nor rise.
    curve(pen, [[-SIZE, -SIZE], [SIZE, SIZE]], '#ffffff', { width: 2 });
    label(ctx, 'area stays 1', x(-1.1), y(-1.45), '#ffffff', 'left');
    label(ctx, 'b: width n^{−b}', x(SIZE), pen.bottom + 24, INK.text, 'right');
  };
  const wide = e.b < 0 ? 12 : 1.6;
  const tall = e.a > 0 ? 8 : 1.4;
  const plot = (pen: Pen) => {
    axes(pen, wide > 2 ? [0, 4, 8, 12] : [0, 0.5, 1, 1.5], tall > 2 ? [0, 2, 4, 6, 8] : [0, 0.5, 1], { yName: 'blocks for n and later' });
    inside(pen, () => {
      const xs = Array.from({ length: 401 }, (_, i) => (wide * (i + 0.3)) / 401);
      curve(pen, xs.map((x) => [x, Math.min(1e3, ceiling(e, x))] as [number, number]), INK.outer, { width: 2, dash: [6, 4] });
      for (const k of [4, 3, 2, 1, 0]) {
        const m = n + k * Math.max(1, n / 2);
        box(pen, 0, 0, Math.min(1e4, m ** -e.b), Math.min(1e4, m ** e.a), k ? undefined : INK.setSoft, k ? 'rgba(251,113,133,0.5)' : INK.set, k ? 1 : 2.5);
      }
    });
  };
  const snap = (v: number) => clamp(Math.round(v * 20) / 20, -SIZE, SIZE);
  const top = ceilingArea(e);
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={[-SIZE, SIZE, -SIZE, SIZE]} height={350} even margin={{ left: 34, right: 14, top: 28, bottom: 36 }} draw={map} label="Map of all the families of blocks, by how height and width change" onTap={(b, a) => setE({ a: snap(a), b: snap(b) })} cursorStep={1 / 40} handles={[{ id: 'family', label: 'the family', x: e.b, y: e.a, colour: INK.inner, step: 0.05, says: `height exponent ${fmt(e.a, 2)}, width exponent ${fmt(-e.b, 2)}`, onMove: (b, a) => setE({ a: snap(a), b: snap(b) }) }]} />
        <Board view={[0, wide, 0, tall]} height={350} margin={{ left: 34, right: 14, top: 28, bottom: 36 }} draw={plot} label="Some blocks of the family and the least ceiling over all of them" />
      </div>
      <Legend>
        {Object.values(FATES).map((f) => <Key key={f.name} colour={f.colour}>{f.name}</Key>)}
        <Key colour={INK.outer}>least ceiling</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setE({ a: 1, b: 1 })}>Spike</ActionButton>
          <ActionButton onClick={() => setE({ a: -1, b: -1 })}>Pancake</ActionButton>
          <ActionButton onClick={() => setE({ a: 0.5, b: 1 })}>Tame spike</ActionButton>
          <ActionButton onClick={() => setE({ a: 0, b: 1 })}>Closing door</ActionButton>
        </div>
        <LabeledSlider label="n" value={n} min={1} max={40} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(area(e, n), 3)} label={`area of block number ${n}`} />
          <DemoStat value={{ zero: '0', one: '1', infinite: '∞' }[areaLimit(e)]} label="what the areas tend to" />
          <DemoStat value={fmt(top, 2)} label="area under the least ceiling" />
        </div>
        <DemoCallout>
          {now === 'safe'
            ? `One ceiling of area ${fmt(top, 2)} holds the whole family. ${pointLimit(e) === 'one' ? 'The blocks do not change, and neither do their areas.' : 'The blocks vanish at every point but one at most, and their areas have no choice but to go to 0.'}`
            : now === 'escape'
              ? `The blocks go to 0 at ${e.b > 0 ? 'every point except 0' : 'every point'}, but their areas ${areaLimit(e) === 'one' ? 'stay at 1' : 'grow without limit'}. The area escapes ${e.b > 0 ? 'upwards, over a point' : 'sideways, along the axis'}. No ceiling of finite area could hold it.`
              : now === 'loose'
                ? 'Limit and integral agree here, even though the least ceiling has infinite area. The dominated convergence theorem gives a safe condition, not a necessary one.'
                : 'The heights grow and the blocks do not shrink away, so there is no finite limit to speak of.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const tidy = (v: number) => String(v).replace('-', '−');
