'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { IFS_PRESETS, applyMap, piecesAt } from '@/lib/fractals/ifs';
import { CanvasBox, DemoCallout, INK, count, fitBox, useCanvas } from '../shared/kit';

const T = Math.sqrt(3) / 2;
const SHAPES = {
  gasket: { name: 'Triangle', corners: [[0, 0], [1, 0], [0.5, T]], keep: 3, of: 4, small: 1 / 2, max: 9 },
  carpet: { name: 'Carpet', corners: [[0, 0], [1, 0], [1, 1], [0, 1]], keep: 8, of: 9, small: 1 / 3, max: 5 },
} as const;

/** Sierpiński's triangle and carpet: remove the middle of every piece. */
export function SierpinskiTriangle() {
  const [kind, setKind] = useState<keyof typeof SHAPES>('gasket');
  const [rounds, setRounds] = useState(4);
  const s = SHAPES[kind];
  const n = Math.min(rounds, s.max);
  const pieces = useMemo(() => piecesAt(IFS_PRESETS.find((p) => p.id === kind)!.maps, n, 40000).pieces, [kind, n]);

  const ref = useCanvas((ctx, w, h) => {
    const box = fitBox({ x0: 0, x1: 1, y0: 0, y1: kind === 'gasket' ? T : 1 }, w, h, 12);
    ctx.fillStyle = INK.shape;
    ctx.beginPath();
    for (const m of pieces) {
      s.corners.forEach((c, i) => {
        const [x, y] = applyMap(m, c);
        if (i) ctx.lineTo(box.x(x), box.y(y));
        else ctx.moveTo(box.x(x), box.y(y));
      });
      ctx.closePath();
    }
    ctx.fill();
  }, [pieces, kind]);

  const area = (s.keep / s.of) ** n;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label={`Sierpiński ${s.name.toLowerCase()} after ${n} rounds`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Shape" value={kind} onValueChange={setKind} options={[{ value: 'gasket', label: 'Triangle' }, { value: 'carpet', label: 'Carpet' }]} />
        <LabeledSlider label="Rounds" value={n} min={0} max={s.max} onValueChange={setRounds} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(pieces.length)} label="pieces" />
          <DemoStat value={`${(100 * area).toFixed(1)}%`} label="of the area left" />
          <DemoStat value={kind === 'gasket' ? '1.585' : '1.893'} label="dimension of the limit" />
        </div>
        <DemoCallout>
          {n === 0
            ? 'One solid piece. The first round takes out its middle.'
            : kind === 'gasket'
              ? `Each triangle keeps three quarters of its area, so ${n} rounds leave (3/4)${sup(n)}. In the limit the area is 0, yet the edges of every triangle ever drawn are still there.`
              : `Each square keeps eight ninths, so the carpet thins out more slowly: (8/9)${sup(n)} is left. Its limit also has no area, and in 1916 Sierpiński proved that it holds a bent copy of every plane curve that fills no region.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

const sup = (n: number) => `^{${n}}`;
