'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { radiusForTide, tidalAtHorizon } from '@/lib/black-holes/tides';
import { M_SUN, formatLength, schwarzschildRadius, sci, trim } from '@/lib/black-holes/units';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, label, makePlot, pow10, useCanvas } from '../shared/kit';

/**
 * The difference in acceleration between head and feet of a 2-metre body as it crosses the
 * horizon, against the hole's mass. It falls as 1/M²: deadly for a stellar black hole, unnoticeable
 * for a supermassive one.
 */

const G0 = 9.80665;
const BODY = 2;
const LO = 0;
const HI = 10;

export function HorizonTideDemo() {
  const [logM, setLogM] = useState(1);
  const M = 10 ** logM * M_SUN;
  const tide = tidalAtHorizon(M, BODY) / G0;
  const rs = schwarzschildRadius(M);
  const r10 = radiusForTide(M, BODY, 10 * G0);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LO, HI], [-12, 10], { left: 56, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [-12, -9, -6, -3, 0, 3, 6, 9], { xLabel: 'mass of the hole (M☉)', yLabel: 'stretch at the horizon (g)', fmtX: pow10, fmtY: pow10 });
      drawCurve(ctx, plot, [[LO, 1], [HI, 1]], INK.data, 1.2, [6, 4]);
      label(ctx, '10 g', plot.left + plot.width - 4, plot.y(1) - 9, INK.data, 'right');
      drawCurve(ctx, plot, [[LO, 0], [HI, 0]], INK.muted, 1, [3, 4]);
      label(ctx, '1 g, Earth’s gravity', plot.left + plot.width - 4, plot.y(0) + 10, INK.dim, 'right');
      const pts: [number, number][] = [];
      for (let x = LO; x <= HI; x += 0.05) pts.push([x, Math.log10(tidalAtHorizon(10 ** x * M_SUN, BODY) / G0)]);
      drawCurve(ctx, plot, pts, INK.gr, 2.4);
      for (const b of KNOWN_BLACK_HOLES.filter((k) => ['gaia-bh3', 'sgr-a', 'm87'].includes(k.id))) {
        const x = Math.log10(b.mass);
        const y = Math.log10(tidalAtHorizon(b.mass * M_SUN, BODY) / G0);
        disc(ctx, plot.x(x), plot.y(y), 4, INK.data);
        // Labels near the right edge go on the left of their point so they are not clipped.
        const nearEdge = x > HI - 1.5;
        label(ctx, b.name, plot.x(x) + (nearEdge ? -6 : 6), plot.y(y) - 10, INK.data, nearEdge ? 'right' : 'left');
      }
      disc(ctx, plot.x(logM), plot.y(Math.log10(tide)), 6, INK.gr);
    },
    [logM],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Across a 2-metre body at the horizon of a ${sci(10 ** logM)} solar mass hole the stretch is ${sci(tide)} g`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Mass of the hole" value={logM} displayValue={`${sci(10 ** logM)} M☉`} min={LO} max={HI} step={0.01} onValueChange={setLogM} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(tide)} g`} label="stretch across 2 m at the horizon" tone="teal" />
          <DemoStat value={formatLength(rs)} label="horizon radius" />
          <DemoStat value={formatLength(r10)} label="where the stretch reaches 10 g" tone="rose" />
          <DemoStat value={trim(r10 / rs)} label="that radius ÷ the horizon’s" />
        </div>
        <DemoCallout>
          {r10 > rs ? (
            <>
              The stretch reaches 10 g at {formatLength(r10)} from the centre, {trim(r10 / rs)} times the horizon radius. A person falling in would be pulled apart long before reaching the horizon,
              where the stretch is {sci(tide)} g.
            </>
          ) : (
            <>
              At the horizon the stretch is only {sci(tide)} g. A person could cross it without feeling anything; the tide reaches 10 g only {formatLength(r10)} from the centre, well inside. Nothing
              marks the moment they can no longer come back.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>c⁶L/(4G²M²) across L = 2 m</Key>
          <Key colour={INK.data} dot>
            measured black holes
          </Key>
        </Legend>
        <DemoNote>
          The difference in acceleration across a length L at radius r is 2GML/r³, exactly as in Newton’s theory, for a body falling straight in. Ten g is roughly what trained pilots can
          tolerate for a few seconds; it is a reference line, not a survival limit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
