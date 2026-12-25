'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { diamond, octagon, octagonColor, SOIFER } from '@/lib/coloring-plane/near';
import { reach } from '@/lib/coloring-plane/tiles';
import { Board, PaintKey, Plane } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** Five colors keep the usual rule, and the sixth has a shorter forbidden distance. One size of square makes it work. */
export function OneOddColor() {
  const [square, setSquare] = useState(0.34);
  // Octagons stay exactly one unit across: spacing² + (spacing − square)² = 1.
  const spacing = (square + Math.sqrt(2 - square * square)) / 2;
  const oct = useMemo(() => octagon(spacing, square), [spacing, square]);
  const apart = useMemo(() => reach(oct, [spacing, 2 * spacing]).min, [oct, spacing]);
  const between = spacing - square;
  const exact = Math.abs(square - SOIFER.square) < 1e-9;
  const octagonsFine = exact || apart >= 1;
  const squaresFine = exact || square <= between;
  return (
    <DemoFrame>
      <Board>
        <Plane height={330} span={[4.6, 3.2]} label={`Octagons in five colors with small squares of a sixth color at their corners; the squares are ${square.toFixed(3)} across`} paint={(ctx, v) => {
          const draw = (poly: readonly (readonly [number, number])[], x: number, y: number, c: number) => {
            ctx.beginPath();
            poly.forEach(([a, b], k) => (k ? ctx.lineTo(v.x(x + a), v.y(y + b)) : ctx.moveTo(v.x(x + a), v.y(y + b))));
            ctx.closePath();
            ctx.fillStyle = PAINTS[c];
            ctx.fill();
            ctx.strokeStyle = INK.background;
            ctx.stroke();
          };
          const n = Math.ceil(v.w / v.unit / spacing / 2) + 1;
          for (let i = -n; i <= n; i++)
            for (let j = -3; j <= 3; j++) {
              draw(oct, i * spacing, j * spacing, octagonColor(i, j));
              ctx.fillStyle = INK.background;
              ctx.font = '700 13px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(octagonColor(i, j) + 1), v.x(i * spacing), v.y(j * spacing));
            }
          for (let i = -n; i <= n; i++) for (let j = -3; j <= 3; j++) draw(diamond(square), (i + 0.5) * spacing, (j + 0.5) * spacing, 5);
        }} />
        <PaintKey count={6} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Size of the small squares, corner to corner" value={Math.round(square * 1000) / 1000} min={0.2} max={0.6} step={0.005} displayValue={square.toFixed(3)} onValueChange={setSquare} />
        <ActionButton primary onClick={() => setSquare(SOIFER.square)}>The size that works</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={exact ? '1' : apart.toFixed(3)} label="gap between octagons of one color (needs 1)" alarming={!octagonsFine} />
          <DemoStat value={exact ? '1/√5' : between.toFixed(3)} label={`gap between squares (needs at least ${exact ? '1/√5' : square.toFixed(3)}, their own size)`} alarming={!squaresFine} />
        </div>
        <DemoCallout tone={exact ? undefined : 'rose'}>
          {exact
            ? <>Both conditions hold at once. Colors 1 to 5 never repeat at distance 1, and color 6 never repeats at distance 1/√5, about 0.447. Points on the borders have to be shared out with care. It is a six-coloring of the plane, with one color playing by a different rule.</>
            : !octagonsFine
              ? <>The octagons are one unit across, but those of one color are only {apart.toFixed(3)} apart. Bigger squares push them away from each other.</>
              : <>The octagons are fine. The squares have grown wider than the gaps between them, so no single distance is missing from color 6. Shrink them a little.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
