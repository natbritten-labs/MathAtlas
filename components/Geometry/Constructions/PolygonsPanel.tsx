'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { regularPolygon, vec } from '@/lib/geometry/core';
import { gauss17Cosine, gaussWantzel } from '@/lib/geometry/constructible';
import { type View, makeBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Regular n-gons for n = 3 … 100, with the constructible ones (Gauss–Wantzel)
 * highlighted. Picking one draws it: in emerald if straightedge and compass
 * can build it, dashed if it can only be drawn by measuring angles.
 */

const NS = Array.from({ length: 98 }, (_, i) => i + 3);
const VERDICTS = NS.map((n) => gaussWantzel(n));
const COUNT = VERDICTS.filter((v) => v.constructible).length;
const VIEW: View = { xMin: -2.6, xMax: 2.6, yMin: -2.5, yMax: 2.5 };
const RADIUS = 2.1;

export function PolygonsPanel() {
  const [n, setN] = useState(17);
  const verdict = VERDICTS[n - 3];
  const ref = useCanvas(
    (ctx, w, h) => {
      const b = makeBoard(ctx, w, h, VIEW);
      const centre = vec(0, 0);
      const pts = regularPolygon(n, centre, RADIUS);
      b.circle(centre, RADIUS, { colour: INK.construct, width: 1 });
      if (verdict.constructible) {
        b.polygon(pts, { colour: INK.result, width: 2.25, fill: INK.resultSoft });
      } else {
        b.polygon(pts, { colour: INK.measured, width: 1.75, dash: [6, 5] });
      }
      if (n <= 40) for (const p of pts) b.point(p, verdict.constructible ? INK.result : INK.measured, 3);
      b.segment(centre, pts[0], { colour: INK.construct, width: 1 });
      b.segment(centre, pts[1], { colour: INK.construct, width: 1 });
      b.angle(centre, pts[0], pts[1], { radiusPx: 26 });
      b.point(centre, INK.text, 3);
      b.text(vec(0, -RADIUS), verdict.constructible ? `${n}-gon: constructible` : `${n}-gon: drawn by measurement, not constructible`, {
        colour: verdict.constructible ? INK.result : INK.muted,
        align: 'center',
        dy: 22,
      });
    },
    [n],
  );

  return (
    <>
      <canvas ref={ref} className="h-[340px] w-full" aria-label={`A regular polygon with ${n} sides, ${verdict.constructible ? 'constructible' : 'not constructible'} with straightedge and compass.`} />
      <DemoControls>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Number of sides">
          {VERDICTS.map((v) => (
            <ToggleButton
              key={v.n}
              pressed={v.n === n}
              onPressedChange={() => setN(v.n)}
              aria-label={`${v.n} sides, ${v.constructible ? 'constructible' : 'not constructible'}`}
              className={`h-7 w-9 min-w-0 px-0 font-mono text-xs ${v.constructible ? 'border-emerald-500/70 text-emerald-300' : 'text-muted-foreground'}`}
            >
              {v.n}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${n}`} label="sides" />
          <DemoStat value={`${fixed(360 / n, 2)}°`} label="angle at the centre, 360° ÷ n" tone="violet" />
          <DemoStat value={`${COUNT} of 98`} label="constructible for n = 3 to 100" tone="emerald" />
        </div>
        <DemoCallout tone={verdict.constructible ? 'emerald' : 'amber'}>
          {verdict.constructible ? 'Constructible. ' : 'Not constructible: drawn here by measuring angles. '}
          {verdict.why}
        </DemoCallout>
        {n === 17 && (
          <DemoCallout>
            <p>
              Gauss found the 17-gon in 1796, aged 18, the first new constructible polygon since Euclid. He showed that its
              angle needs only square roots:
            </p>
            <p className="my-2 overflow-x-auto whitespace-nowrap text-center font-mono text-xs">
              16 cos(360°/17) = −1 + √17 + √(34 − 2√17) + 2√(17 + 3√17 − √(34 − 2√17) − 2√(34 + 2√17))
            </p>
            <p>
              Worked out, the square roots give {fixed(gauss17Cosine(), 9)}; the cosine of 360°/17 (about 21.18°), computed
              directly, is {fixed(Math.cos((2 * Math.PI) / 17), 9)}.
            </p>
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.result}>constructible with straightedge and compass</Key>
          <Key colour={INK.measured} dashed>
            drawn by measurement only
          </Key>
        </Legend>
        <DemoNote>
          Gauss–Wantzel: a regular n-gon can be constructed exactly when n is a power of 2 times distinct Fermat primes,
          primes of the form 2<sup>2<sup>k</sup></sup> + 1. Only five are known: 3, 5, 17, 257 and 65537.
        </DemoNote>
      </DemoControls>
    </>
  );
}
