'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bestRecipe, workingSizes, type Shape } from '@/lib/coloring-plane/tiles';
import { Board, Caption, PixelSvg, Plane } from '../shared/Kit';
import { INK } from '../shared/palette';
import { drawTiles, tiling } from '../shared/pictures';

const MAX = 13;
const NAMES: Record<Shape, string> = { hexagons: 'hexagons', squares: 'squares', bricks: 'bricks' };

/** Spread one color as evenly as possible with a given number of colors, and see whether any tile size works. */
export function CountTheColors() {
  const [shape, setShape] = useState<Shape>('hexagons');
  const [n, setN] = useState(4);
  const recipes = useMemo(() => Array.from({ length: MAX }, (_, i) => bestRecipe(shape, i + 1)), [shape]);
  const recipe = recipes[n - 1];
  const sizes = workingSizes(recipe);
  const t = useMemo(() => tiling(shape, 1), [shape]);
  const first = recipes.findIndex((r) => workingSizes(r)) + 1;
  return (
    <DemoFrame>
      <Board>
        <Plane height={280} span={[7, 4.6]} label={`One color out of ${n} on ${NAMES[shape]}, placed as far apart as a repeating pattern allows`} paint={(ctx, v) => drawTiles(ctx, v, t, (i, j) => (recipe.colorOf(i, j) === 0 ? 0 : -1), { numbers: false })} />
        <Caption>Tile sizes that work for each number of colors</Caption>
        <PixelSvg height={MAX * 17 + 26} label={`Working tile sizes for 1 to ${MAX} colors. The first number that works is ${first}`}>
          {(w) => {
            const x = (d: number) => 34 + ((d - 0.3) / 0.8) * (w - 48);
            return (
              <g fontSize={11} fill={INK.dim}>
                {[0.4, 0.6, 0.8, 1].map((d) => (
                  <g key={d}>
                    <line x1={x(d)} x2={x(d)} y1={0} y2={MAX * 17} stroke={INK.faint} />
                    <text x={x(d)} y={MAX * 17 + 16} textAnchor="middle">{d}</text>
                  </g>
                ))}
                {recipes.map((r, i) => {
                  const s = workingSizes(r);
                  return (
                    <g key={i} onClick={() => setN(i + 1)} style={{ cursor: 'pointer' }}>
                      <rect x={0} width={w} y={i * 17} height={17} fill={i + 1 === n ? INK.panel : 'transparent'} />
                      <text x={24} y={i * 17 + 12.5} textAnchor="end" fill={i + 1 === n ? INK.picked : INK.dim}>{i + 1}</text>
                      {s ? s[1] - s[0] < 0.004 ? <circle cx={x(1)} cy={i * 17 + 8.5} r={4.5} fill={INK.good} /> : <rect x={x(s[0])} width={x(s[1]) - x(s[0])} y={i * 17 + 3} height={11} rx={3} fill={INK.good} /> : <text x={x(0.7)} y={i * 17 + 12.5} textAnchor="middle" fill={INK.bad}>none</text>}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Tile shape" value={shape} onValueChange={setShape} options={[{ value: 'hexagons', label: 'Hexagons' }, { value: 'squares', label: 'Squares' }, { value: 'bricks', label: 'Bricks' }]} />
        <LabeledSlider label="Number of colors" value={n} min={1} max={MAX} onValueChange={setN} />
        <DemoStat value={recipe.gap.toFixed(4)} label="gap between two tiles of one color, if a tile is 1 across" alarming={!sizes} />
        <DemoCallout tone={sizes ? undefined : 'rose'}>
          {sizes
            ? sizes[1] - sizes[0] < 1e-6
              ? <>With {n} colors only one size works, a tile exactly one unit across, and its border points need care.</>
              : <>With {n} colors the gap is wider than the tile. Every size from {sizes[0].toFixed(3)} to 1 works.</>
            : <>With {n} {n === 1 ? 'color' : 'colors'} the gap is {n === 1 ? 'nothing' : 'smaller than the tile is wide'}, so one unit cannot be longer than the tile and shorter than the gap. This pattern fails at every size.</>}
          {' '}For {NAMES[shape]} the first number that works is {first}.
        </DemoCallout>
        <DemoNote>This compares every way to give the tiles colors so that each color is the same regular pattern, moved. Irregular patterns are not covered, so it shows that this recipe stops at {first}, not that the plane does. A brick here is one and a half times as long as it is high.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
