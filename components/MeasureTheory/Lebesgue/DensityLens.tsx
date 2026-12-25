'use client';

import React, { useMemo, useState } from 'react';
import { fatCumulative, fatPoint } from '@/lib/measure-theory/cantor';
import { tile, type Region } from '@/lib/measure-theory/regions';
import { Board, axes, curve, inside, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, disc, fmt } from '../shared/kit';
import { FAT, REGIONS, paintSet, type ShapeId } from '../shared/shapes';

const DEEP = 12;
const deep = fatPoint(FAT, Array.from({ length: 24 }, (_, i) => (i * 7 + 3) % 5 < 2 ? 1 : 0));
const SPOTS: Partial<Record<ShapeId, [string, number, number][]>> = {
  snowflake: [['Inside', 0.42, 0.55], ['On the rim', 0.5, 0.96], ['Outside', 0.9, 0.9]],
  leaf: [['On a side', 0.27, 0.13], ['At a corner', 0.94, 0.52], ['Inside', 0.5, 0.5]],
  fat: [['In the dust', deep, deep], ['In a gap', 0.5, 0.3]],
};
const radius = (k: number) => 0.4 * 2 ** (-k * 0.75);

/** Share of the square of half-width r about a point that the region fills, between two bounds. */
function share(region: Region, id: ShapeId, x: number, y: number, r: number): [number, number] {
  if (id === 'fat') {
    const f = (v: number) => (fatCumulative(FAT, v + r) - fatCumulative(FAT, v - r)) / (2 * r);
    const v = f(x) * f(y);
    return [v, v];
  }
  const t = tile({ classify: (u, v, s) => region.classify(x - r + 2 * r * u, y - r + 2 * r * v, 2 * r * s) }, 6);
  return [t.lower, t.upper];
}

export function DensityLens() {
  const [id, setId] = useState<ShapeId>('snowflake');
  const [at, setAt] = useState<[number, number]>([0.5, 0.96]);
  const [k, setK] = useState(3);
  const region = REGIONS[id].region;
  const shares = useMemo(() => Array.from({ length: DEEP + 1 }, (_, i) => share(region, id, at[0], at[1], radius(i))), [region, id, at]);
  const r = radius(k);
  const mid = shares.map(([a, b]) => (a + b) / 2);
  const lens = useMemo(() => {
    const n = 7;
    const out = new Int8Array(4 ** n);
    const s = (2 * r) / 2 ** n;
    for (let j = 0; j < 2 ** n; j++) for (let i = 0; i < 2 ** n; i++) out[j * 2 ** n + i] = region.classify(at[0] - r + i * s, at[1] - r + j * s, s);
    return out;
  }, [region, at, r]);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    paintSet(pen, id, REGIONS[id].outline, INK.set);
    ctx.strokeStyle = INK.inner;
    ctx.lineWidth = 2;
    ctx.strokeRect(x(at[0] - r), y(at[1] + r), Math.max(2, x(2 * r) - x(0)), Math.max(2, x(2 * r) - x(0)));
  };
  const drawLens = ({ ctx, x, y }: Pen) => {
    const w = x(1 / 128) - x(0);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      const v = lens[j * 128 + i];
      if (v < 0) continue;
      ctx.fillStyle = v ? INK.set : id === 'fat' ? 'rgba(251,113,133,0.7)' : INK.outer;
      ctx.fillRect(x(i / 128), y((j + 1) / 128), w + 0.4, w + 0.4);
    }
    disc(ctx, x(0.5), y(0.5), 4, INK.inner);
    ctx.strokeStyle = INK.inner;
    ctx.lineWidth = 3;
    ctx.strokeRect(x(0), y(1), x(1) - x(0), y(0) - y(1));
  };
  const chart = (pen: Pen) => {
    axes(pen, [0, 3, 6, 9, 12], [0, 0.5, 1], { yName: 'share of the lens that the set fills', xName: 'smaller lens →', fx: () => '' });
    inside(pen, () => {
      curve(pen, shares.map((s, i) => [i, s[1]]), INK.outer, { width: 1.5 });
      curve(pen, shares.map((s, i) => [i, s[0]]), INK.inner, { width: 1.5 });
      curve(pen, mid.map((v, i) => [i, v]), INK.set, { width: 2.5 });
    });
    disc(pen.ctx, pen.x(k), pen.y(mid[k]), 5, INK.inner);
  };
  const end = mid.slice(-3);
  const settled = Math.max(...end) - Math.min(...end) < 0.03;
  const limit = end[2];
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Board view={[-0.02, 1.02, -0.02, 1.02]} height={330} even draw={draw} label="The set, with the place of the lens" handles={[{ id: 'spot', label: 'middle of the lens', x: at[0], y: at[1], colour: INK.inner, step: 0.01, onMove: (x, y) => setAt([Math.max(0.01, Math.min(0.99, x)), Math.max(0.01, Math.min(0.99, y))]) }]} />
        <Board view={[-0.03, 1.03, -0.03, 1.03]} height={330} even draw={drawLens} label="What the lens shows" />
      </div>
      <Board view={[0, DEEP, 0, 1.02]} height={210} margin={{ left: 34, right: 16, top: 28, bottom: 36 }} draw={chart} label="Share of the lens filled, for smaller and smaller lenses" />
      <DemoControls>
        <LabeledSlider label="Magnification" displayValue={`${(0.4 / r).toFixed(0)}×`} value={k} min={0} max={DEEP} onValueChange={setK} />
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Set" value={id} onValueChange={(v) => (setId(v), setAt([SPOTS[v]![0][1], SPOTS[v]![0][2]]))} options={(['snowflake', 'leaf', 'fat'] as const).map((v) => ({ value: v, label: REGIONS[v].name }))} />
          <OptionGroup aria-label="Where to look" value={SPOTS[id]!.find((s) => Math.hypot(s[1] - at[0], s[2] - at[1]) < 1e-6)?.[0] ?? ''} onValueChange={(v) => { const s = SPOTS[id]!.find((q) => q[0] === v); if (s) setAt([s[1], s[2]]); }} options={SPOTS[id]!.map((s) => ({ value: s[0], label: s[0] }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(mid[k], 3)} label="share of this lens" />
          <DemoStat value={settled ? fmt(limit, 2) : 'still moving'} label="share at the smallest lens" />
        </div>
        <DemoCallout>
          {!settled
            ? 'The share has not settled over the last few lenses. On a rough rim it can wander for ever.'
            : limit > 0.97
              ? `Close up, the set fills the lens completely.${id === 'fat' ? ' That is remarkable for dust with a hole in every interval: around a typical point of it the holes shrink faster than the lens.' : ''}`
              : limit < 0.03
                ? 'Close up, the set is not there at all.'
                : `The share settles near ${fmt(limit, 2)}, neither 0 nor 1. Lebesgue proved that such points are exceptions: taken together, they have area 0.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
