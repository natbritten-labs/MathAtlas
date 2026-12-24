'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx } from '@/lib/complex/arithmetic';
import { FRACTAL_PALETTES } from '@/lib/fractals/coloring';
import { QUADRATIC, cycleLength, visitColumn } from '@/lib/fractals/maps1d';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { CanvasBox, DemoCallout, INK, cssPoint, line, pixels, rgb, ticks, useCanvas } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const PARTS = {
  whole: { name: 'The whole axis', view: { re: -0.85, im: 0, half: 1.25 }, x: [-2.05, 2.05] },
  doubling: { name: 'The doublings', view: { re: -1.3, im: 0, half: 0.16 }, x: [-1.5, 1.5] },
  three: { name: 'The largest small copy', view: { re: -1.765, im: 0, half: 0.035 }, x: [-1.9, 1.9] },
} as const;
type Part = keyof typeof PARTS;
const TEAL = rgb(INK.shape);

/** The Mandelbrot set standing exactly above the bifurcation diagram of x² + c. */
export function RealAxis() {
  const [part, setPart] = useState<Part>('whole');
  const [c, setC] = useState(-1.31);
  const { view, x: span } = PARTS[part];
  const [lo, hi] = [view.re - view.half, view.re + view.half];
  const picture = useEscapePicture(null, view, { aspect: 2, width: 800, steps: 1500, palette: FRACTAL_PALETTES[5] });
  const period = useMemo(() => cycleLength(QUADRATIC, c), [c]);
  const inside = c >= -2 && c <= 0.25;

  const diagram = useMemo(() => {
    const [w, h] = [800, 360];
    const columns = new Uint16Array(w * h);
    for (let i = 0; i < w; i++) {
      const at = lo + ((i + 0.5) / w) * (hi - lo);
      if (at < -2 || at > 0.25) continue;
      visitColumn(QUADRATIC, at, span[0], span[1], h, 500, 600, columns, i * h);
    }
    return pixels(w, h, (i, j, data, at) => {
      const n = columns[i * h + (h - 1 - j)];
      if (!n) return;
      for (let q = 0; q < 3; q++) data[at + q] = TEAL[q];
      data[at + 3] = Math.min(255, 70 + 45 * n);
    });
  }, [lo, hi, span]);

  const ref = useCanvas((ctx, w, h) => {
    const bottom = h - 24;
    const X = (v: number) => ((v - lo) / (hi - lo)) * w;
    const Y = (v: number) => bottom - ((v - span[0]) / (span[1] - span[0])) * bottom;
    line(ctx, 0, Y(0), w, Y(0), INK.grid);
    if (diagram) ctx.drawImage(diagram, 0, 0, w, bottom);
    line(ctx, X(c), 0, X(c), bottom, INK.point, 1.5);
    ctx.fillStyle = INK.dim;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('where the orbit of x² + c settles', w - 8, 15);
    ctx.textAlign = 'center';
    for (const t of ticks(lo, hi, w < 500 ? 4 : 7)) {
      if (X(t) < 14 || X(t) > w - 20) continue;
      line(ctx, X(t), bottom, X(t), bottom + 4, INK.axis);
      ctx.fillText(String(t).replace('-', '−'), X(t), bottom + 17);
    }
  }, [diagram, c, lo, hi, span]);
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => setC(lo + (cssPoint(e)[0] / e.currentTarget.getBoundingClientRect().width) * (hi - lo));
  const drag = useSinglePointerDrag<number, HTMLCanvasElement>({ onStart: (e) => (pick(e), 0), onMove: pick });

  return (
    <DemoFrame>
      <Plane
        view={view}
        backdrop={picture}
        aspect={2}
        axes={false}
        label="The Mandelbrot set along the real axis"
        overlay={(pen) => pen.line([cx(c, view.half), cx(c, -view.half)], INK.point, { width: 1.5 })}
        handles={[{ id: 'c', label: 'the number c', z: cx(c), onMove: (z) => setC(Math.min(hi, Math.max(lo, z.re))), colour: INK.point, tag: 'c' }]}
      />
      <CanvasBox className="border-t">
        <canvas ref={ref} className="block h-56 w-full cursor-ew-resize sm:h-72" style={{ touchAction: 'pan-y pinch-zoom' }} role="img" aria-label="Bifurcation diagram of x squared plus c, on the same scale of c" {...drag} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Part of the axis"
          value={part}
          onValueChange={(v) => {
            setPart(v);
            setC({ whole: -1.31, doubling: -1.31, three: -1.7549 }[v]);
          }}
          options={(Object.keys(PARTS) as Part[]).map((k) => ({ value: k, label: PARTS[k].name }))}
        />
        <LabeledSlider label="c" displayValue={c.toFixed(part === 'whole' ? 3 : 5).replace('-', '−')} value={c} min={lo} max={hi} step={view.half / 1000} onValueChange={setC} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={!inside ? 'escapes' : period ?? 'none found'} label="length of the cycle that 0 settles to" tone="amber" />
          <DemoStat value={{ whole: '1, 2, 4, 8, …', doubling: '2, 4, 8, …', three: '3, 6, 12, …' }[part]} label="lengths from right to left" />
        </div>
        <DemoCallout>
          {!inside
            ? 'Outside the set the orbit of 0 runs off to infinity, and there is nothing to plot below.'
            : part === 'three'
              ? 'A small copy of the whole set sits on the needle, and below it stands a small copy of the whole diagram, three times over. The copy’s body is a window of calm where everything settles to a cycle of three.'
              : period
                ? `The amber line crosses a part of the set where the orbit settles to a cycle of ${period}, and it meets ${period === 1 ? 'one branch' : `${period} branches`} of the diagram. Each fork below stands exactly where one bulb above is joined to the next.`
                : 'No short cycle turned up here. On the needle most values give a chaotic band below, cut by narrow windows, one for every small copy of the set.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
