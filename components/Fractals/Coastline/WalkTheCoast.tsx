'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { flatten, placeAt, toSpace, walkDividers } from '@/lib/fractals/coast';
import { COAST_NAMES, coast } from '@/lib/fractals/data/coasts';
import { CanvasBox, DemoCallout, INK, Key, Legend, count, disc, fitBox, polyline, useCanvas } from '../shared/kit';

const WALKS = COAST_NAMES.filter((c) => c.id !== 'spain-portugal' && c.id !== 'south-africa');

/** Dividers of a chosen width walked round a real coastline. */
export function WalkTheCoast() {
  const [id, setId] = useState<string>('great-britain');
  const [level, setLevel] = useState(50);
  const step = Number((400 * (2.5 / 400) ** (level / 100)).toPrecision(2));
  const map = useMemo(() => {
    const c = coast(id);
    const flat = flatten(c.points);
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let k = 0; k < flat.length; k += 2) [x0, x1, y0, y1] = [Math.min(x0, flat[k]), Math.max(x1, flat[k]), Math.min(y0, flat[k + 1]), Math.max(y1, flat[k + 1])];
    return { c, flat, space: toSpace(c.points), box: { x0, x1, y0, y1 } };
  }, [id]);
  const walk = useMemo(() => walkDividers(map.space, step, map.c.closed), [map, step]);

  const ref = useCanvas((ctx, w, h) => {
    const box = fitBox(map.box, w, h, 16);
    const { flat } = map;
    polyline(ctx, Array.from({ length: flat.length / 2 }, (_, k) => [box.x(flat[2 * k]), box.y(flat[2 * k + 1])]), INK.shape, 1);
    const stops = walk.stops.map((s): [number, number] => {
      const [x, y] = placeAt(flat, s);
      return [box.x(x), box.y(y)];
    });
    const end = map.c.closed ? stops[0] : ([box.x(flat[flat.length - 2]), box.y(flat[flat.length - 1])] as [number, number]);
    polyline(ctx, [...stops, end], INK.point, step < 12 ? 1.2 : 2);
    if (step >= 20) for (const [x, y] of stops) disc(ctx, x, y, step > 60 ? 3.5 : 2, INK.point);
  }, [map, walk, step]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[26rem] w-full sm:h-[32rem]" role="img" aria-label={`Coastline of ${map.c.name} with dividers of ${step} kilometres`} />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape}>coastline, {count(map.flat.length / 2)} surveyed points</Key>
          <Key colour={INK.point}>dividers, always the same distance apart</Key>
        </Legend>
        <OptionGroup aria-label="Coast" value={id} onValueChange={setId} options={WALKS.map((c) => ({ value: c.id, label: c.name }))} />
        <LabeledSlider label="Opening of the dividers" displayValue={`${step} km`} value={level} min={0} max={100} onValueChange={setLevel} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={walk.steps < 1 ? 'less than 1' : walk.steps.toFixed(1)} label="steps round the coast" tone="amber" />
          <DemoStat value={`${count(Math.round(walk.length))} km`} label="length by this measure" />
        </div>
        <DemoCallout>
          {walk.steps < 3
            ? 'The dividers are too wide for this island: they hardly get round it at all.'
            : step >= 100
              ? 'Long strides cut straight across every bay and headland. Close the dividers and the walk has to follow them in.'
              : step >= 12
                ? 'Halve the opening and you need more than twice as many steps, because the walk now goes round things it used to step over. So the length goes up.'
                : `At this opening the walk goes up every sea loch and fjord the map knows about. Below about ${id === 'sicily' || id === 'ireland' ? 3 : 2} km the map itself runs out of detail, and the length would stop growing for that reason alone.`}
        </DemoCallout>
        <DemoNote>Coastlines: Natural Earth, 1:10 million scale, public domain. Main islands only, and for Norway the mainland coast. Distances are straight lines through space, so the map projection does not affect them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
