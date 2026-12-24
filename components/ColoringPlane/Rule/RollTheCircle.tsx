'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Board, PaintKey, Plane } from '../shared/Kit';
import { INK, PAINTS, paintName } from '../shared/palette';
import { colorIn, drawTiles, sevenPatch, tiling } from '../shared/pictures';
import { cellOf } from '@/lib/coloring-plane/tiles';

const STEPS = 720;

/** One point rules out its own color on a whole circle around it. */
export function RollTheCircle() {
  const [size, setSize] = useState(125);
  const [at, setAt] = useState<[number, number]>([0.35, 0.2]);
  const t = useMemo(() => tiling('hexagons', size / 100), [size]);
  const color = useMemo(() => colorIn(t, sevenPatch()), [t]);
  const own = color(...at);
  const ring = useMemo(() => Array.from({ length: STEPS }, (_, i) => color(at[0] + Math.cos((2 * Math.PI * (i + 0.5)) / STEPS), at[1] + Math.sin((2 * Math.PI * (i + 0.5)) / STEPS))), [color, at]);
  const same = ring.filter((c) => c === own).length;
  const met = new Set(ring).size;
  return (
    <DemoFrame>
      <Board>
        <Plane span={[4.4, 3.4]} label={`A point of color ${paintName(own)} and the circle of radius one around it, which meets ${met} colors`} onPoint={(x, y) => setAt([Math.max(-1.4, Math.min(1.4, x)), Math.max(-0.7, Math.min(0.7, y))])} paint={(ctx, v) => drawTiles(ctx, v, t, (i, j) => sevenPatch()[cellOf(i, j)], { alpha: 0.75 })}>
          {(v) => {
            const p = (i: number) => `${v.x(at[0] + Math.cos((2 * Math.PI * i) / STEPS)).toFixed(1)},${v.y(at[1] + Math.sin((2 * Math.PI * i) / STEPS)).toFixed(1)}`;
            return (
              <g>
                <circle cx={v.x(at[0])} cy={v.y(at[1])} r={v.unit} fill="none" stroke={INK.background} strokeWidth={9} />
                <circle cx={v.x(at[0])} cy={v.y(at[1])} r={v.unit} fill="none" stroke={INK.picked} strokeWidth={3} />
                <path d={ring.map((c, i) => (c === own ? `M${p(i)}L${p(i + 1)}` : '')).join('')} stroke={INK.bad} strokeWidth={8} fill="none" />
                <circle cx={v.x(at[0])} cy={v.y(at[1])} r={8} fill={PAINTS[own]} stroke={INK.picked} strokeWidth={3} />
              </g>
            );
          }}
        </Plane>
        <PaintKey count={7} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Size of the hexagons, corner to corner" value={size} min={50} max={140} displayValue={(size / 100).toFixed(2)} onValueChange={setSize} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Move the center across" value={Math.round(at[0] * 100) / 100} min={-1.4} max={1.4} step={0.01} onValueChange={(x) => setAt([x, at[1]])} />
          <LabeledSlider label="Move the center up and down" value={Math.round(at[1] * 100) / 100} min={-0.7} max={0.7} step={0.01} onValueChange={(y) => setAt([at[0], y])} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${((100 * same) / STEPS).toFixed(1)}%`} label="of the circle has the center’s own color" alarming={same > 0} />
          <DemoStat value={met} label="colors on the circle" />
        </div>
        <DemoCallout tone={same ? 'rose' : undefined}>
          {same
            ? size > 100
              ? <>These hexagons are more than one unit across, and the circle meets color {paintName(own)} again, in the center’s own hexagon or in another. The rose arcs break the rule.</>
              : <>The circle runs into another hexagon of color {paintName(own)}. Make the hexagons bigger, so that hexagons of one color move apart.</>
            : size >= 76 && size <= 100
              ? <>Color {paintName(own)} is nowhere on this circle. At this size the same is true wherever you put the center.</>
              : <>No match from this center. Move it around: at this size some other center has one.</>}
        </DemoCallout>
        <DemoNote>The circle is sampled at {STEPS} points, so an arc shorter than half a degree can be missed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
