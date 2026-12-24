'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { KOCH, growCurve } from '@/lib/fractals/curves';
import { CanvasBox, DemoCallout, INK, count, fitBox, useCanvas } from '../shared/kit';

const T = Math.sqrt(3) / 2;
const TRIANGLE = [0, 0, 0.5, T, 1, 0, 0, 0];
const SHOWN = 7;

/** Koch's snowflake: a length that grows for ever round an area that does not. */
export function KochSnowflake() {
  const [rounds, setRounds] = useState(2);
  const [added, setAdded] = useState(true);
  const outline = useMemo(() => growCurve(KOCH, TRIANGLE, Math.min(rounds, SHOWN), 60000).points, [rounds]);
  const before = useMemo(() => growCurve(KOCH, TRIANGLE, Math.max(0, Math.min(rounds, SHOWN) - 1), 60000).points, [rounds]);
  const length = 3 * (4 / 3) ** rounds;
  /** In units of the first triangle: 1 + (1/3)(1 + 4/9 + … ), which tends to 8/5. */
  const area = 1.6 - 0.6 * (4 / 9) ** rounds;

  const ref = useCanvas((ctx, w, h) => {
    const box = fitBox({ x0: 0, x1: 1, y0: -T / 3, y1: T }, w, h, 14);
    const trace = (p: Float64Array) => {
      ctx.beginPath();
      for (let k = 0; k < p.length; k += 2) ctx.lineTo(box.x(p[k]), box.y(p[k + 1]));
      ctx.closePath();
    };
    trace(outline);
    ctx.fillStyle = added && rounds > 0 ? 'rgba(251, 191, 36, 0.75)' : INK.shapeSoft;
    ctx.fill();
    if (added && rounds > 0) {
      trace(before);
      ctx.fillStyle = INK.background;
      ctx.fill();
      ctx.fillStyle = INK.shapeSoft;
      ctx.fill();
    }
    trace(outline);
    ctx.strokeStyle = INK.shape;
    ctx.lineWidth = rounds > 4 ? 1 : 1.75;
    ctx.stroke();
  }, [outline, before, added, rounds]);

  const metres = length * 0.1;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label={`Koch snowflake after ${rounds} rounds`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Rounds" value={rounds} min={0} max={100} onValueChange={setRounds} />
        <ToggleButton pressed={added} onPressedChange={setAdded} tone="amber">
          Mark what the last round added
        </ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(Number(length.toPrecision(6)))} label="length round the edge, in sides of the first triangle" />
          <DemoStat value={area.toFixed(6)} label="area, in first triangles" />
          <DemoStat value={Math.min(rounds, SHOWN)} label="rounds drawn; the numbers beside it are for all of them" />
        </div>
        <DemoCallout>
          {rounds === 0
            ? 'A plain triangle. Give it a round.'
            : rounds < 8
              ? `Round ${rounds} put ${count(3 * 4 ** (rounds - 1))} new triangles on the edge. The length went up by a third, and the area by ${((0.6 * (5 / 9) * (4 / 9) ** (rounds - 1) * 100) / (1.6 - 0.6 * (4 / 9) ** (rounds - 1))).toFixed(rounds > 4 ? 2 : 1)}%.`
              : `If the first triangle had sides of ten centimetres, the edge would now be ${metres > 3.84e8 ? 'longer than the way to the Moon' : metres > 1000 ? `${count(Number((metres / 1000).toPrecision(3)))} kilometres long` : `${metres.toFixed(1)} metres long`}. The snowflake would still fit in your hand, and its area is within ${tiny(0.6 * (4 / 9) ** rounds)} of 8/5.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

const tiny = (v: number) => (v > 1e-4 ? v.toFixed(4) : `one part in 10^{${Math.floor(-Math.log10(v))}}`);
