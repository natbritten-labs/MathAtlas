'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx } from '@/lib/complex/arithmetic';
import { FRACTAL_PALETTES } from '@/lib/fractals/coloring';
import { escapeDouble } from '@/lib/fractals/escape';
import { DemoCallout, INK, count } from '../shared/kit';
import { useEscapePicture, useRaster, type PixelPainter } from '../shared/useRaster';

const VIEW = { re: -0.65, im: 0, half: 1.6 };
const ASPECT = 1.25;
const STEPS = 90;

/** The plane of c cut into squares, each filled with the Julia set of its middle. Together they draw the Mandelbrot set. */
export function JuliaAtlas() {
  const [across, setAcross] = useState(13);
  const [edge, setEdge] = useState(false);
  const [c, setC] = useState(cx(-0.123, 0.745));
  // An odd number of rows, so that one of them lies on the real axis.
  const down = 2 * Math.round((across / ASPECT - 1) / 2) + 1;
  const side = (2 * VIEW.half) / across;
  const top = (down * side) / 2;

  const paint = useCallback<PixelPainter>((re, im, out, at) => {
    const i = Math.floor((re - VIEW.re + VIEW.half) / side);
    const j = Math.floor((top - im) / side);
    const [cr, ci] = [VIEW.re - VIEW.half + (i + 0.5) * side, top - (j + 0.5) * side];
    const [x, y] = [(re - cr) * (3.4 / side), (im - ci) * (3.4 / side)];
    const mu = escapeDouble(x, y, cr, ci, STEPS);
    if (mu < 0) [out[at], out[at + 1], out[at + 2]] = [45, 212, 191];
    else {
      const t = Math.min(1, mu / 26);
      [out[at], out[at + 1], out[at + 2]] = [10 + 40 * t, 10 + 105 * t, 26 + 130 * t];
    }
    out[at + 3] = 255;
  }, [side, top]);
  const picture = useRaster(paint, VIEW, { aspect: ASPECT, width: 760 });

  const overlay = useCallback((pen: Pen) => {
    if (!edge) return;
    const boundary = (t: number) => cx(Math.cos(t) / 2 - Math.cos(2 * t) / 4, Math.sin(t) / 2 - Math.sin(2 * t) / 4);
    pen.line(Array.from({ length: 121 }, (_, k) => boundary((k * Math.PI) / 60)), INK.point, { width: 2, halo: true });
    pen.line(Array.from({ length: 61 }, (_, k) => cx(-1 + Math.cos((k * Math.PI) / 30) / 4, Math.sin((k * Math.PI) / 30) / 4)), INK.point, { width: 2, halo: true });
  }, [edge]);

  const one = useEscapePicture(c, useMemo(() => ({ re: 0, im: 0, half: 1.6 }), []), { width: 440, steps: 400, palette: FRACTAL_PALETTES[5] });
  const big = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (one && big.current) big.current.getContext('2d')?.drawImage(one, 0, 0, 440, 440);
  }, [one]);
  const inside = escapeDouble(0, 0, c.re, c.im, 4000) < 0;

  return (
    <DemoFrame>
      <Plane view={VIEW} backdrop={picture} overlay={overlay} aspect={ASPECT} label="A grid of Julia sets, each drawn at its own value of c" handles={[{ id: 'c', label: 'the number c', z: c, onMove: setC, colour: INK.point, tag: 'c' }]} onTap={setC} />
      <DemoControls>
        <div className="flex flex-wrap items-start gap-4">
          <canvas ref={big} width={440} height={440} className="h-40 w-40 rounded-md border" role="img" aria-label="Julia set of the chosen c" />
          <div className="min-w-48 flex-1 space-y-3">
            <LabeledSlider label="Julia sets across" value={across} min={5} max={61} step={2} onValueChange={setAcross} />
            <ToggleButton pressed={edge} onPressedChange={setEdge}>Outline the two largest parts</ToggleButton>
            <p className="text-xs text-muted-foreground">
              {count(across * down)} Julia sets on the map. Teal points had not escaped after {STEPS} steps. Drag c or tap the map to see one set at full size.
            </p>
          </div>
        </div>
        <DemoCallout>
          {inside
            ? 'For this c the orbit of 0 has not escaped in 4,000 steps, so as far as that can tell the Julia set is in one piece. Drag c off the teal region and watch it fall apart.'
            : 'For this c the orbit of 0 escapes, and the Julia set is dust: no two of its points are connected. Its square on the map is dark.'}{' '}
          {across > 40 ? 'With this many squares the separate sets blur into one shape: the Mandelbrot set.' : 'Raise the number of sets and the solid ones close up into a familiar shape.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
