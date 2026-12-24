'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { attractorPoints, moranDimension, type Affine } from '@/lib/fractals/ifs';
import { blankImage } from '../shared/image';
import { CanvasBox, DemoCallout, INK, PIECES, disc, drawAxes, drawCurve, fitBox, line, makePlot, rgb, useCanvas } from '../shared/kit';

const T = Math.sqrt(3) / 2;
const CORNERS = [[0, 0], [1, 0], [0.5, T]] as const;
const PRESETS: readonly { name: string; r: [number, number, number] }[] = [
  { name: 'Equal halves', r: [0.5, 0.5, 0.5] },
  { name: 'One large, two small', r: [0.62, 0.38, 0.38] },
  { name: 'Scattered', r: [0.3, 0.45, 0.2] },
  { name: 'Overlapping', r: [0.6, 0.6, 0.6] },
];

/** A shape made of three copies of itself in sizes the reader chooses, and the equation for its dimension. */
export function UnequalPieces() {
  const [r, setR] = useState<[number, number, number]>([0.62, 0.38, 0.38]);
  const maps = useMemo<Affine[]>(() => r.map((q, i) => ({ a: q, b: 0, c: 0, d: q, e: CORNERS[i][0] * (1 - q), f: CORNERS[i][1] * (1 - q) })), [r]);
  const cloud = useMemo(() => attractorPoints(maps, 0.0028, 45000), [maps]);
  const D = moranDimension(r)!;
  const overlap = Math.max(r[0] + r[1], r[1] + r[2], r[0] + r[2]) > 1.0001;
  const g = (s: number) => r.reduce((sum, q) => sum + q ** s, 0);

  const picture = useCanvas((ctx, w, h) => {
    const box = fitBox({ x0: 0, x1: 1, y0: 0, y1: T }, w, h, 14);
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const k = W / w;
    const img = blankImage(W, H);
    if (!img) return;
    const colours = PIECES.slice(0, 3).map(rgb);
    const { points, first } = cloud;
    for (let i = 0; i < first.length; i++) {
      const [x, y] = [Math.floor(box.x(points[2 * i]) * k), Math.floor(box.y(points[2 * i + 1]) * k)];
      for (let v = y; v <= y + 1; v++) for (let u = x; u <= x + 1; u++) {
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const at = 4 * (v * W + u);
        for (let j = 0; j < 3; j++) img.data[at + j] = colours[first[i]][j];
        img.data[at + 3] = 255;
      }
    }
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    layer.getContext('2d')?.putImageData(img, 0, 0);
    ctx.drawImage(layer, 0, 0, w, h);
  }, [cloud]);

  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [0, 2.5], [0, 3], { left: 30, right: 12, top: 28, bottom: 38 });
    drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2, 2.5], [0, 1, 2, 3], { xLabel: 's' });
    ctx.fillStyle = INK.text;
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('sum of the sizes, each to the power s', 8, 16);
    line(ctx, plot.left, plot.y(1), plot.left + plot.width, plot.y(1), INK.exact, 1.25, [5, 4]);
    drawCurve(ctx, plot, Array.from({ length: 101 }, (_, k) => [k / 40, g(k / 40)]), INK.shape, 2.5);
    if (D <= 2.5) {
      line(ctx, plot.x(D), plot.y(1), plot.x(D), plot.y(0), INK.point, 1.5);
      disc(ctx, plot.x(D), plot.y(1), 5, INK.point);
    }
  }, [r]);

  return (
    <DemoFrame>
      <CanvasBox className="grid gap-px md:grid-cols-2">
        <canvas ref={picture} className="block h-72 w-full" role="img" aria-label="A shape made of three smaller copies of itself" />
        <canvas ref={chart} className="block h-64 w-full md:h-72" role="img" aria-label="The sum of the sizes to the power s, and where it equals one" />
      </CanvasBox>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          {['Size of the teal piece', 'Size of the amber piece', 'Size of the blue piece'].map((name, i) => (
            <LabeledSlider key={name} label={name} displayValue={r[i].toFixed(2)} value={r[i]} min={0.05} max={0.75} step={0.01} onValueChange={(v) => setR((old) => old.map((q, k) => (k === i ? v : q)) as [number, number, number])} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => setR(p.r)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <DemoStat value={D.toFixed(4)} label={overlap ? 'solution s: only an upper limit here' : 'solution s: the dimension'} tone="amber" alarming={overlap} />
          <DemoStat value={r.map((q) => (q ** D).toFixed(2)).join(' + ')} label="the three terms, which add to 1" />
        </div>
        <DemoCallout>
          {overlap
            ? `Two of the pieces overlap, so counting them separately counts some of the shape twice. The equation still gives ${D.toFixed(2)}, but now it only says that the dimension is no more than that${D > 2 ? ', and no flat shape can go above 2 in any case' : ''}.`
            : r[0] === r[1] && r[1] === r[2]
              ? 'With three equal pieces the equation is 3 · r^{s} = 1, and its solution is log 3 / log(1/r).'
              : `The pieces are not all the same size, so counting them is not enough, but one power does. At s = ${D.toFixed(3)} the terms add up to exactly 1. Think of each term as that piece’s share of the whole.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
