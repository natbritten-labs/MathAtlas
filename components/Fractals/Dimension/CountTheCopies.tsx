'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { IFS_PRESETS, applyMap, piecesAt, similarity, type Affine } from '@/lib/fractals/ifs';
import { CanvasBox, DemoCallout, INK, PIECES, count, fitBox, useCanvas } from '../shared/kit';

const T = Math.sqrt(3) / 2;
const preset = (id: string) => IFS_PRESETS.find((p) => p.id === id)!.maps;
const SHAPES = [
  { value: 'line', label: 'Line', copies: 2, scale: 2, maps: [similarity(0.5, 0, 0, 0), similarity(0.5, 0, 0.5, 0)], frame: [[0, -0.012], [1, -0.012], [1, 0.012], [0, 0.012]], top: 0.2, max: 7 },
  { value: 'square', label: 'Square', copies: 4, scale: 2, maps: [0, 1, 2, 3].map((k) => similarity(0.5, 0, (k % 2) / 2, Math.floor(k / 2) / 2)), frame: [[0, 0], [1, 0], [1, 1], [0, 1]], top: 1, max: 5 },
  { value: 'cantor', label: 'Cantor set', copies: 2, scale: 3, maps: [similarity(1 / 3, 0, 0, 0), similarity(1 / 3, 0, 2 / 3, 0)], frame: [[0, -0.05], [1, -0.05], [1, 0.05], [0, 0.05]], top: 0.2, max: 6 },
  { value: 'koch', label: 'Koch curve', copies: 4, scale: 3, maps: preset('koch'), frame: null, top: 0.68, max: 5 },
  { value: 'gasket', label: 'Triangle', copies: 3, scale: 2, maps: preset('gasket'), frame: [[0, 0], [1, 0], [0.5, T]], top: T, max: 7 },
  { value: 'carpet', label: 'Carpet', copies: 8, scale: 3, maps: preset('carpet'), frame: [[0, 0], [1, 0], [1, 1], [0, 1]], top: 1, max: 4 },
] as const;
type Name = (typeof SHAPES)[number]['value'];

/** Shapes made of smaller copies of themselves, and the power that ties number to size. */
export function CountTheCopies() {
  const [name, setName] = useState<Name>('koch');
  const [level, setLevel] = useState(1);
  const s = SHAPES.find((q) => q.value === name)!;
  const maps = s.maps as readonly Affine[];
  const n = Math.min(level, s.max);
  const D = Math.log(s.copies) / Math.log(s.scale);

  /** The shape itself, drawn finely, coloured by which piece of this level it belongs to. */
  const drawing = useMemo(() => {
    const groups = piecesAt(maps, n, 20000).pieces;
    const fine = piecesAt(maps, Math.max(0, s.max - n), 20000).pieces;
    return { groups, fine };
  }, [maps, n, s.max]);

  const ref = useCanvas((ctx, w, h) => {
    const flat = s.top < 0.5;
    const box = fitBox({ x0: 0, x1: 1, y0: flat ? -0.1 : name === 'koch' ? 0.3 : 0, y1: s.top }, w, h, 14);
    drawing.groups.forEach((g, i) => {
      ctx.fillStyle = ctx.strokeStyle = PIECES[i % 5];
      ctx.beginPath();
      for (const f of drawing.fine) {
        const at = (p: readonly [number, number]) => applyMap(g, applyMap(f, p));
        if (!s.frame) {
          const [a, b] = [at([0, 0.35]), at([1, 0.35])];
          ctx.moveTo(box.x(a[0]), box.y(a[1]));
          ctx.lineTo(box.x(b[0]), box.y(b[1]));
        } else {
          // Flat shapes keep their thickness at every size, or they would vanish.
          s.frame.forEach((p, j) => {
            const q = at(p);
            const y = flat ? p[1] : q[1];
            if (j) ctx.lineTo(box.x(q[0]), box.y(y));
            else ctx.moveTo(box.x(q[0]), box.y(y));
          });
          ctx.closePath();
        }
      }
      if (s.frame) ctx.fill();
      ctx.lineWidth = s.frame ? 1 : 2;
      if (!s.frame) ctx.stroke();
      else if (name === 'square' || name === 'line') {
        ctx.strokeStyle = INK.background;
        ctx.stroke();
      }
    });
  }, [drawing, s, name]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-72 w-full sm:h-80" role="img" aria-label={`${s.label} split into ${s.copies ** n} copies of itself`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Shape" value={name} onValueChange={setName} options={SHAPES.map(({ value, label }) => ({ value, label }))} />
        <LabeledSlider label="Times split" value={n} min={0} max={s.max} onValueChange={setLevel} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(s.copies ** n)} label="copies" />
          <DemoStat value={n === 0 ? '1' : `1/${count(s.scale ** n)}`} label="size of each" />
          <DemoStat value={Number(D.toFixed(4))} label={`dimension: log ${s.copies} / log ${s.scale}`} tone="amber" />
        </div>
        <DemoCallout>
          {Number.isInteger(D)
            ? `Make the copies ${s.scale} times smaller and you need ${s.scale}^{${D}} = ${s.copies} of them. The power is ${D}, the dimension you learned at school.`
            : `Make the copies ${s.scale} times smaller and you need ${s.copies} of them. That is ${s.scale} to the power ${D.toFixed(3)}: ${D < 1 ? 'more than a point needs, and fewer than a line' : 'more than a line needs, and fewer than a square'}. ${n > 1 ? `Split ${n} times, the same power still fits: ${s.scale ** n}^{${D.toFixed(3)}} = ${count(s.copies ** n)}.` : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
