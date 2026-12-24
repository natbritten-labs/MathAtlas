'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { hilbertIndex, hilbertPoint } from '@/lib/fractals/lsystem';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { CanvasBox, DemoCallout, INK, count, cssPoint, polyline, useCanvas } from '../shared/kit';

const PAD = 14;
const STRIP = 46;

/** Hilbert's curve beside a plain back-and-forth scan: which keeps neighbours together? */
export function FillTheSquare() {
  const [order, setOrder] = useState(4);
  const [way, setWay] = useState<'hilbert' | 'rows'>('hilbert');
  const [start, setStart] = useState(0.3);
  const [share, setShare] = useState(0.06);
  const side = 2 ** order;
  const cells = side * side;
  const path = useMemo(() => Array.from({ length: cells }, (_, d): [number, number] => {
    if (way === 'hilbert') return hilbertPoint(order, d);
    const row = Math.floor(d / side);
    return [row % 2 ? side - 1 - (d % side) : d % side, row];
  }), [order, way, side, cells]);
  const length = Math.max(1, Math.round(share * cells));
  const from = Math.min(cells - length, Math.floor(start * cells));

  const layout = (w: number, h: number) => {
    const size = Math.min(w - 2 * PAD, h - 2 * PAD - STRIP);
    return { size, left: (w - size) / 2, top: PAD, bar: h - 24 };
  };
  const ref = useCanvas((ctx, w, h) => {
    const { size, left, top, bar } = layout(w, h);
    const unit = size / side;
    const at = ([x, y]: [number, number]): [number, number] => [left + (x + 0.5) * unit, top + size - (y + 0.5) * unit];
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, size, size);
    ctx.fillStyle = INK.pointSoft;
    for (let d = from; d < from + length; d++) {
      const [x, y] = path[d];
      ctx.fillRect(left + x * unit, top + size - (y + 1) * unit, unit + 0.3, unit + 0.3);
    }
    const pts = path.map(at);
    polyline(ctx, pts, INK.shape, Math.max(1, Math.min(2.5, unit / 5)));
    if (length > 1) polyline(ctx, pts.slice(from, from + length), INK.point, Math.max(1.6, Math.min(4, unit / 3.5)));
    ctx.fillStyle = INK.shape;
    ctx.fillRect(left, bar, size, 5);
    ctx.fillStyle = INK.point;
    ctx.fillRect(left + (size * from) / cells, bar - 3, Math.max(3, (size * length) / cells), 11);
    ctx.fillStyle = INK.dim;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('the same line, pulled straight', left, bar - 10);
  }, [path, from, length, side, cells]);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const { size, left, top, bar } = layout(box.width, box.height);
    const [px, py] = cssPoint(e);
    const inside = (v: number) => Math.min(side - 1, Math.max(0, Math.floor(v * side)));
    if (py > bar - 24) return setStart(Math.min(1, Math.max(0, (px - left) / size - share / 2)));
    const [x, y] = [inside((px - left) / size), inside(1 - (py - top) / size)];
    const d = way === 'hilbert' ? hilbertIndex(order, x, y) : y * side + (y % 2 ? side - 1 - x : x);
    setStart(Math.max(0, (d + 0.5) / cells - share / 2));
  };
  const drag = useSinglePointerDrag<number, HTMLCanvasElement>({ onStart: (e) => (pick(e), 0), onMove: pick });

  const spread = useMemo(() => {
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y] of path.slice(from, from + length)) [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
    return Math.max(x1 - x0 + 1, y1 - y0 + 1) / side;
  }, [path, from, length, side]);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[24rem] w-full cursor-pointer sm:h-[30rem]" style={{ touchAction: 'pan-y pinch-zoom' }} role="img" aria-label={`${way === 'hilbert' ? 'Hilbert’s curve' : 'A row-by-row line'} through ${cells} squares, with a stretch marked`} {...drag} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Way through the square" value={way} onValueChange={setWay} options={[{ value: 'hilbert', label: 'Hilbert’s curve' }, { value: 'rows', label: 'Row by row' }]} />
        <LabeledSlider label="Rounds" value={order} min={1} max={7} onValueChange={setOrder} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Where the marked stretch starts" displayValue={`${Math.round(100 * (from / cells))}%`} value={start} min={0} max={1} step={0.005} onValueChange={setStart} />
          <LabeledSlider label="Its share of the line" displayValue={`${Math.round(100 * share)}%`} value={share} min={0.01} max={0.25} step={0.01} onValueChange={setShare} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(cells)} label="small squares, each visited once" />
          <DemoStat value={spread.toFixed(2)} label="width or height of the marked patch, whichever is greater, in sides of the square" tone="amber" />
        </div>
        <DemoCallout>
          {way === 'rows'
            ? 'Row by row also visits every square, but a short stretch reaches right across. As the rows get thinner it still does, so this line does not settle to a curve.'
            : length === 1
              ? 'The marked stretch is a single square. Add rounds, or mark a longer stretch.'
              : 'A stretch of the line always lands in a compact patch. Compare it with going row by row. It does not work both ways: two squares side by side can be far apart along the line.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
