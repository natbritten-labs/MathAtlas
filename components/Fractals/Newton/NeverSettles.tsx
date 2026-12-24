'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { newtonOrbit, polynomialRoots } from '@/lib/fractals/newton';
import { CanvasBox, DemoCallout, INK, PIECES, drawAxes, drawCurve, line, makePlot, percent, polyline, tick, ticks, useCanvas } from '../shared/kit';
import { useRaster } from '../shared/useRaster';
import { basinPainter } from './shade';

const VIEW = { re: 0, im: 0, half: 2.1 };
const STEPS = 200;

/** z³ − 2z + b: for some b a whole region of starts goes round for ever. */
export function NeverSettles() {
  const [b, setB] = useState(2);
  const [x0, setX0] = useState(0.1);
  const p = useMemo<Complex[]>(() => [cx(b), cx(-2), cx(0), cx(1)], [b]);
  const roots = useMemo(() => polynomialRoots(p), [p]);
  const paint = useMemo(() => basinPainter(p, roots, 1, STEPS), [p, roots]);
  const picture = useRaster(paint, VIEW, { aspect: 1.25, width: 560 });
  const orbit = useMemo(() => newtonOrbit(p, cx(x0), 1, STEPS).map((z) => z.re), [p, x0]);
  const f = useCallback((x: number) => x ** 3 - 2 * x + b, [b]);
  const last = orbit[orbit.length - 1];
  const settled = Math.abs(f(last)) < 1e-6;

  const lost = useMemo(() => {
    // The share of a coarse grid that reaches no root: enough for a figure to the nearest percent or so.
    const out = new Uint8ClampedArray(4);
    let n = 0;
    for (let j = 0; j < 40; j++) for (let i = 0; i < 50; i++) {
      paint(-2.1 + ((i + 0.5) * 4.2) / 50, -1.68 + ((j + 0.5) * 3.36) / 40, out, 0);
      if (out[0] === 6 && out[1] === 6 && out[2] === 12) n++;
    }
    return n / 2000;
  }, [paint]);

  const ref = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [-2.6, 2.1], [-3.5, 5], { left: 34, right: 12, top: 26, bottom: 24 });
    drawAxes(ctx, plot, ticks(-2.6, 2.1, 5), ticks(-3.5, 5, 4), { fmtX: tick, fmtY: tick });
    ctx.fillStyle = INK.dim;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('x³ − 2x + b, and the tangents Newton follows', 8, 15);
    line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1.5);
    drawCurve(ctx, plot, Array.from({ length: 200 }, (_, k) => { const x = -2.6 + (4.7 * k) / 199; return [x, f(x)]; }), INK.shape, 2.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, plot.top, plot.width, plot.height);
    ctx.clip();
    const shown = orbit.slice(0, 14);
    const path: [number, number][] = [];
    shown.forEach((x) => path.push([plot.x(x), plot.y(0)], [plot.x(x), plot.y(f(x))]));
    polyline(ctx, path, INK.point, 1.5);
    ctx.restore();
  }, [orbit, f]);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <Plane view={VIEW} backdrop={picture} aspect={1.25} axes={false} label="Starting points coloured by the root reached; black where none is" overlay={(pen: Pen) => roots.forEach((z, k) => pen.ring(z, PIECES[k], 6))} handles={[{ id: 'x', label: 'starting value', z: cx(x0), onMove: (z) => setX0(Math.min(2, Math.max(-2, z.re))), colour: INK.point, tag: 'x' }]} />
        <CanvasBox className="border-t md:border-l md:border-t-0">
          <canvas ref={ref} className="block h-60 w-full md:h-full" role="img" aria-label="Graph of the cubic with Newton’s tangents" />
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider label="b, the constant term" displayValue={b.toFixed(2)} value={b} min={0.6} max={3} step={0.01} onValueChange={setB} />
        <LabeledSlider label="Starting value x" displayValue={x0.toFixed(2).replace('-', '−')} value={x0} min={-2} max={2} step={0.01} onValueChange={setX0} />
        <ActionButton onClick={() => (setB(2), setX0(0))}>b = 2, start at 0</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={settled ? `${last.toFixed(4).replace('-', '−')}` : `none in ${STEPS}`} label="root reached from x" tone="amber" />
          <DemoStat value={lost > 0 ? `about ${percent(lost, lost < 0.02 ? 1 : 0)}` : 'none found'} label="of the first picture reaches no root" />
        </div>
        <DemoCallout>
          {settled
            ? lost > 0.005
              ? 'This start finds the root. Starts in the black regions do not: they are caught by a cycle that has nothing to do with any root.'
              : 'For this b no black region turned up at this resolution. Move b towards 2 and one opens.'
            : `From here the method goes on jumping between the same few places${b === 2 ? ', closer and closer to 0, 1, 0, 1, …' : ''}. It never fails visibly and never arrives. A small push does not help, because its neighbours are caught too.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
