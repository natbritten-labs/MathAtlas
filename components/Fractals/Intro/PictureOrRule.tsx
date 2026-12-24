'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FRACTAL_PALETTES } from '@/lib/fractals/coloring';
import { CanvasBox, DemoCallout, count, useCanvas } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const START = { re: -0.6, im: 0, half: 1.6 };
const SIDE = 360;
const PLACES = [
  { value: 'spiral', label: 'A spiral', at: [-0.77514624, 0.13660407] },
  { value: 'branch', label: 'A branching point', at: [-0.10109636, 0.95628651] },
  { value: 'needle', label: 'The needle', at: [-1.54368901, 0] },
] as const;

/** One stored picture enlarged, beside the same region worked out afresh from its rule. */
export function PictureOrRule() {
  const [level, setLevel] = useState(1.2);
  const [place, setPlace] = useState<(typeof PLACES)[number]['value']>('spiral');
  const [re, im] = PLACES.find((p) => p.value === place)!.at;
  const zoom = 10 ** level;
  const stored = useEscapePicture(null, START, { width: SIDE, steps: 600 });
  const view = useMemo(() => {
    const k = 1 / zoom ** 1.3;
    return { re: re + (START.re - re) * k, im: im + (START.im - im) * k, half: START.half / zoom };
  }, [re, im, zoom]);
  const fresh = useEscapePicture(null, view, { width: 520, steps: 300 + Math.round(400 * level), palette: FRACTAL_PALETTES[0] });

  const old = useCanvas((ctx, w, h) => {
    if (!stored) return;
    const unit = w / (2 * view.half);
    const size = 2 * START.half * unit;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(stored, w / 2 + (START.re - START.half - view.re) * unit, h / 2 - (START.im + START.half - view.im) * unit, size, size);
  }, [stored, view]);
  const recomputed = useCanvas((ctx, w, h) => {
    if (fresh) ctx.drawImage(fresh, 0, 0, w, h);
  }, [fresh]);
  const across = SIDE / zoom;

  return (
    <DemoFrame>
      <CanvasBox className="grid grid-cols-2 gap-px">
        <figure>
          <figcaption className="px-2 py-1.5 text-center text-xs text-slate-300">One stored picture, enlarged</figcaption>
          <canvas ref={old} className="block aspect-square w-full" role="img" aria-label="A stored picture of the Mandelbrot set, enlarged" />
        </figure>
        <figure>
          <figcaption className="px-2 py-1.5 text-center text-xs text-slate-300">Worked out again from the rule</figcaption>
          <canvas ref={recomputed} className="block aspect-square w-full" role="img" aria-label="The same part of the Mandelbrot set, recomputed" />
        </figure>
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Magnification" displayValue={`${count(Number(zoom.toPrecision(2)))}×`} value={level} min={0} max={5} step={0.02} onValueChange={setLevel} />
        <OptionGroup aria-label="Place" value={place} onValueChange={setPlace} options={PLACES.map(({ value, label }) => ({ value, label }))} />
        <DemoCallout>
          {level < 0.1
            ? 'The same picture twice. Zoom in and they part company.'
            : across >= 1
              ? `The first picture is ${SIDE} pixels wide, and the part you see is now made of ${across < 10 ? across.toFixed(1) : Math.round(across)} of them. The second is worked out afresh at every step, so it has as many as your screen will show.`
              : 'You are inside a single pixel of the first picture. It has one colour to offer. The rule still has something to say about every point of it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
