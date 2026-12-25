'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cellOf, tileAt } from '@/lib/coloring-plane/tiles';
import { Board, PaintKey, Plane } from '../shared/Kit';
import { INK, PAINTS, paintName } from '../shared/palette';
import { drawTiles, sevenPatch, tiling } from '../shared/pictures';

const T = tiling('hexagons', 0.88);
const PLACES = {
  middle: { label: 'Inside a tile', at: [0.06, 0.04] as [number, number] },
  border: { label: 'On a border', at: [(T.polygon[0][0] + T.polygon[5][0]) / 2, 0.05] as [number, number] },
  corner: { label: 'At a corner', at: [T.polygon[0][0], T.polygon[0][1]] as [number, number] },
};
type Place = keyof typeof PLACES;
const colorAt = (x: number, y: number) => sevenPatch()[cellOf(...tileAt(T, x, y))];
const around = (x: number, y: number): number[] => [...new Set(Array.from({ length: 36 }, (_, i) => colorAt(x + 1e-4 * Math.cos((i * Math.PI) / 18), y + 1e-4 * Math.sin((i * Math.PI) / 18))))].sort();
const list = (cs: readonly number[]) => cs.map((c) => c + 1).join(', ').replace(/, (\d)$/, ' and $1');

/** On a map, a corner rules out three colors at once for the whole circle around it. */
export function StandAtACorner() {
  const [place, setPlace] = useState<Place>('corner');
  const [deg, setDeg] = useState(40);
  const at = PLACES[place].at;
  const banned = useMemo(() => around(...at), [at]);
  const spot = (d: number): [number, number] => [at[0] + Math.cos((d * Math.PI) / 180), at[1] + Math.sin((d * Math.PI) / 180)];
  const ring = useMemo(() => [...new Set(Array.from({ length: 720 }, (_, i) => colorAt(at[0] + Math.cos((i * Math.PI) / 360), at[1] + Math.sin((i * Math.PI) / 360))))].sort(), [at]);
  const [one, two] = [spot(deg), spot(deg + 60)];
  return (
    <DemoFrame>
      <Board>
        <Plane height={340} span={[3.1, 2.6]} center={[at[0], at[1]]} label={`A point where colors ${list(banned)} meet, and the unit circle around it, which uses colors ${list(ring)}`} paint={(ctx, v) => drawTiles(ctx, v, T, (i, j) => sevenPatch()[cellOf(i, j)], { alpha: 0.8 })}>
          {(v) => (
            <g>
              <circle cx={v.x(at[0])} cy={v.y(at[1])} r={v.unit} fill="none" stroke={INK.background} strokeWidth={7} />
              <circle cx={v.x(at[0])} cy={v.y(at[1])} r={v.unit} fill="none" stroke={INK.picked} strokeWidth={2.5} />
              <polygon points={[at, one, two].map(([x, y]) => `${v.x(x)},${v.y(y)}`).join(' ')} fill="none" stroke={INK.background} strokeWidth={5} />
              <polygon points={[at, one, two].map(([x, y]) => `${v.x(x)},${v.y(y)}`).join(' ')} fill="none" stroke={INK.picked} strokeWidth={2} />
              <circle cx={v.x(at[0])} cy={v.y(at[1])} r={7} fill={INK.picked} stroke={INK.background} strokeWidth={2} />
              {[one, two].map(([x, y], i) => <circle key={i} cx={v.x(x)} cy={v.y(y)} r={10} fill={PAINTS[colorAt(x, y)]} stroke={INK.picked} strokeWidth={2.5} />)}
            </g>
          )}
        </Plane>
        <PaintKey count={7} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Where to stand" value={place} onValueChange={setPlace} options={(Object.keys(PLACES) as Place[]).map((p) => ({ value: p, label: PLACES[p].label }))} />
        <LabeledSlider label="Walk round the circle" value={deg} min={0} max={359} displayValue={`${deg}°`} onValueChange={setDeg} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={list(banned)} label={`${banned.length === 1 ? 'color' : 'colors'} at the point, so not allowed on the circle`} />
          <DemoStat value={list(ring)} label="colors used on the circle" />
        </div>
        <DemoCallout>
          {place === 'corner'
            ? <>Three tiles meet here, and a tiny step in any direction keeps the circle one unit away. So colors {list(banned)} are all banned from it. The two walkers are one unit apart as well: when one stands on a border between two colors, the other needs a third. That makes three colors at the corner and three more on the circle. A map needs six.</>
            : place === 'border'
              ? <>Two colors meet here, and both are banned from the circle. Now find a corner.</>
              : <>Color {paintName(banned[0])} is banned from the circle around this point. Borders and corners ban more.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
