'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { BoxCounter, SETS, finestScale, setPieces } from '@/lib/kakeya/dimension';
import { INK, makeView, tracePolygon, useCanvas } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * Lay a grid of δ-boxes over a set and count the boxes it touches. Halve δ and see what the count
 * does: a curve doubles it, a filled region quadruples it, and the fractals sit in between.
 */

export function BoxGrid() {
  const [id, setId] = useState('sierpinski');
  const [j, setJ] = useState(4);
  const [randomCount, setRandomCount] = useState(400);
  const [depth, setDepth] = useState(5);

  const pieces = useMemo(() => setPieces(id, { randomCount, perronDepth: depth }), [id, randomCount, depth]);
  const counter = useMemo(() => new BoxCounter(pieces), [pieces]);
  const delta = 2 ** -j;
  const { boxes, count } = useMemo(() => {
    const list: [number, number][] = [];
    // Listing the boxes is only for drawing; past 2⁻⁸ just count them.
    const n = counter.count(delta, j <= 8 ? list : undefined);
    return { boxes: list, count: n };
  }, [counter, delta, j]);
  const half = useMemo(() => counter.count(delta / 2), [counter, delta]);
  const info = SETS.find((s) => s.id === id)!;
  const ratio = count > 0 ? half / count : NaN;
  const local = Number.isFinite(ratio) && ratio > 0 ? Math.log2(ratio) : NaN;

  const ref = useCanvas(
    (ctx, w, h) => {
      const view = makeView(w, h, [0, 1], [0, 1], 10);
      // Counted boxes first, then the set over them.
      ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
      for (const [c, r] of boxes) {
        const x0 = view.x(c * delta);
        const y0 = view.y((r + 1) * delta);
        ctx.fillRect(x0, y0, delta * view.scale, delta * view.scale);
      }
      if (j <= 7) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i * delta <= 1 + 1e-9; i++) {
          ctx.moveTo(view.x(i * delta), view.y(0));
          ctx.lineTo(view.x(i * delta), view.y(1));
          ctx.moveTo(view.x(0), view.y(i * delta));
          ctx.lineTo(view.x(1), view.y(i * delta));
        }
        ctx.stroke();
      }
      ctx.fillStyle = INK.area;
      ctx.strokeStyle = INK.area;
      ctx.lineWidth = 1.2;
      for (const p of pieces) {
        if (p.length === 1) {
          ctx.fillRect(view.x(p[0][0]) - 1, view.y(p[0][1]) - 1, 2, 2);
        } else if (p.length === 2) {
          ctx.beginPath();
          ctx.moveTo(view.x(p[0][0]), view.y(p[0][1]));
          ctx.lineTo(view.x(p[1][0]), view.y(p[1][1]));
          ctx.stroke();
        } else {
          tracePolygon(ctx, view, p);
          ctx.fill();
        }
      }
    },
    [pieces, boxes, delta, j]
  );

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <canvas ref={ref} className="h-[320px] w-full rounded" role="img" aria-label={`${info.name} in blue, with the grid boxes it touches shaded green`} />
        <div className="grid grid-cols-2 content-start gap-3 sm:grid-cols-1">
          <DemoStat value={`2${superscriptMinus(j)}`} label={`box size δ = ${fixed(delta, 5)}`} />
          <DemoStat value={grouped(count)} label="boxes touched, N(δ)" tone="emerald" />
          <DemoStat value={grouped(half)} label="boxes at δ/2" />
          <DemoStat value={Number.isFinite(local) ? fixed(local, 3) : '–'} label="log₂ of the ratio: the local dimension" tone="fuchsia" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Set" value={id} onValueChange={setId} options={SETS.map((s) => ({ value: s.id, label: s.name }))} />
        <LabeledSlider label="Box size δ = 2^−j: j" min={1} max={10} step={0.25} value={j} displayValue={fixed(j, 2)} onValueChange={setJ} />
        {id === 'random' && <LabeledSlider label="Number of points" min={10} max={5000} step={10} value={randomCount} onValueChange={setRandomCount} />}
        {id === 'perron' && <LabeledSlider label="Depth of the tree" min={1} max={9} value={depth} onValueChange={setDepth} />}
        <Legend>
          <Key colour={INK.area}>the set</Key>
          <Key colour={INK.proved}>boxes it touches</Key>
        </Legend>
        <GridCallout id={id} name={info.phrase} theory={info.dimensionText} local={local} delta={delta} finest={finestScale(id)} count={count} randomCount={randomCount} />
        <DemoNote>
          Counts are exact. Every set is stored as a finite union of convex pieces (squares, triangles, segments or points), and a box counts when it shares interior
          with a piece, or contains a segment or point in its half-open cell. The fractals are drawn at a fixed depth (Cantor dust at level 7, the Sierpinski
          triangle at level 9, the Koch curve at level 7), so below about {fixed(finestScale(id), 5)} they stop being fractal and the count reflects their pieces.
          The grid lines are hidden for small boxes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const superscriptMinus = (j: number): string => {
  const s = Number.isInteger(j) ? String(j) : j.toFixed(2);
  return `^−${s}`;
};

function GridCallout({
  id,
  name,
  theory,
  local,
  delta,
  finest,
  count,
  randomCount,
}: {
  id: string;
  name: string;
  theory: string;
  local: number;
  delta: number;
  finest: number;
  count: number;
  randomCount: number;
}) {
  if (!Number.isFinite(local)) return <DemoCallout>No boxes touched.</DemoCallout>;
  if (id === 'random') {
    if (count >= randomCount * 0.95) {
      return (
        <DemoCallout tone="amber">
          At this scale almost every point has a box of its own, so halving δ hardly changes the count (local dimension {fixed(local, 2)}). A finite set has
          dimension 0; at coarse scales it looked two-dimensional because the points filled the grid.
        </DemoCallout>
      );
    }
    return (
      <DemoCallout>
        The {grouped(randomCount)} points still look like a filled square at this scale: halving δ multiplies the count by about 2<sup>{fixed(local, 2)}</sup>. Shrink the boxes
        until each point is alone.
      </DemoCallout>
    );
  }
  if (delta < finest) {
    return (
      <DemoCallout tone="amber">
        The boxes are now smaller than the pieces {name} is built from, so the count sees squares and segments rather than the fractal. Its
        dimension, {theory}, shows at scales above about {fixed(finest, 4)}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Halving the boxes multiplies the count by 2<sup>{fixed(local, 2)}</sup>, so locally N(δ) grows like δ<sup>−{fixed(local, 2)}</sup>. For {name} the dimension is{' '}
      {theory}. Try several scales: a single ratio wobbles, which is why the next demo fits a line through many.
    </DemoCallout>
  );
}
