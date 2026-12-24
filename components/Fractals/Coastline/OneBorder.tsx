'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { flatten, placeAt, toSpace, walkDividers } from '@/lib/fractals/coast';
import { coast } from '@/lib/fractals/data/coasts';
import { CanvasBox, DemoCallout, INK, Key, Legend, count, disc, fitBox, polyline, useCanvas } from '../shared/kit';

/** The two lengths in the reference books that Lewis Fry Richardson consulted, in km. */
const REPORTED = [987, 1214] as const;

/** The border of Spain and Portugal measured twice, with a different opening for each country. */
export function OneBorder() {
  const [wide, setWide] = useState(90);
  const [narrow, setNarrow] = useState(12);
  const map = useMemo(() => {
    const c = coast('spain-portugal');
    const flat = flatten(c.points);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let k = 0; k < flat.length; k += 2) [x0, x1, y0, y1] = [Math.min(x0, flat[k]), Math.max(x1, flat[k]), Math.min(y0, flat[k + 1]), Math.max(y1, flat[k + 1])];
    return { flat, space: toSpace(c.points), box: { x0, x1, y0, y1 } };
  }, []);
  const [a, b] = useMemo(() => [walkDividers(map.space, wide), walkDividers(map.space, narrow)], [map, wide, narrow]);

  const ref = useCanvas((ctx, w, h) => {
    // Lying on its side: the border runs mostly north to south.
    const { flat, box: q } = map;
    const box = fitBox({ x0: -q.y1, x1: -q.y0, y0: q.x0, y1: q.x1 }, w, h, 18);
    const at = ([x, y]: readonly [number, number]): [number, number] => [box.x(-y), box.y(x)];
    polyline(ctx, Array.from({ length: flat.length / 2 }, (_, k) => at([flat[2 * k], flat[2 * k + 1]])), 'rgba(226, 232, 240, 0.7)', 1.2);
    const end = at([flat[flat.length - 2], flat[flat.length - 1]]);
    for (const [walk, colour, width] of [[a, INK.shape, 2.5], [b, INK.other, 1.75]] as const) {
      const stops = walk.stops.map((s) => at(placeAt(flat, s)));
      polyline(ctx, [...stops, end], colour, width);
      for (const [x, y] of stops) disc(ctx, x, y, width + 0.5, colour);
    }
    ctx.fillStyle = INK.dim;
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('north', 8, h - 10);
    ctx.textAlign = 'right';
    ctx.fillText('south', w - 8, h - 10);
  }, [map, a, b]);

  const gap = Math.max(a.length, b.length) / Math.min(a.length, b.length) - 1;
  const alike = Math.abs(wide - narrow) <= 0.15 * Math.max(wide, narrow);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-72 w-full sm:h-80" role="img" aria-label="The border of Spain and Portugal with two sets of dividers" />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour="rgba(226, 232, 240, 0.7)">the border, north to the left</Key>
          <Key colour={INK.shape}>first surveyor</Key>
          <Key colour={INK.other}>second surveyor</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="First surveyor’s opening" displayValue={`${wide} km`} value={wide} min={3} max={200} onValueChange={setWide} />
          <LabeledSlider label="Second surveyor’s opening" displayValue={`${narrow} km`} value={narrow} min={3} max={200} onValueChange={setNarrow} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${count(Math.round(a.length))} km`} label="first surveyor’s border" />
          <DemoStat value={`${count(Math.round(b.length))} km`} label="second surveyor’s border" tone="blue" />
          <DemoStat value={`${(100 * gap).toFixed(0)}%`} label="disagreement" tone="amber" />
        </div>
        <DemoCallout>
          {gap < 0.03
            ? alike
              ? 'With nearly the same opening they nearly agree. Give one of them a finer pair of dividers.'
              : 'By luck these two openings give nearly the same length. Change either of them a little.'
            : `Neither has made a mistake. ${(b.length > a.length) === (narrow < wide) ? 'The finer dividers give' : 'This time the wider dividers happen to give'} ${(100 * gap).toFixed(0)}% more border. Reference books that Richardson consulted differed by ${Math.round(100 * (REPORTED[1] / REPORTED[0] - 1))}% about this border: ${count(REPORTED[0])} km in one country’s account and ${count(REPORTED[1])} km in the other’s.`}
        </DemoCallout>
        <DemoNote>Border: Natural Earth, 1:10 million scale, public domain, along the line in practical use. This map is too coarse to reach the longer of the two published figures at any opening.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
