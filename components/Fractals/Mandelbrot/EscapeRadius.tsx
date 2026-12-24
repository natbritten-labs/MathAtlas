'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { DemoCallout, INK, Key, Legend, rgb } from '../shared/kit';
import { useRaster, type PixelPainter } from '../shared/useRaster';

const VIEW = { re: -0.4, im: 0, half: 2.3 };
const SHAPE = rgb(INK.shape);
const circle = (r: number): Complex[] => Array.from({ length: 181 }, (_, k) => cx(r * Math.cos((k * Math.PI) / 90), r * Math.sin((k * Math.PI) / 90)));

/** Points whose first n steps all stay within the chosen distance: a shape that shrinks as n grows. */
export function EscapeRadius() {
  const [n, setN] = useState(3);
  const [radius, setRadius] = useState(2);
  const [c, setC] = useState(cx(-0.6, 0.85));

  const paint = useCallback<PixelPainter>((re, im, out, at) => {
    let [x, y, k] = [0, 0, 0];
    while (k < n) {
      [x, y] = [x * x - y * y + re, 2 * x * y + im];
      k++;
      if (x * x + y * y > radius * radius) break;
    }
    const kept = k === n && x * x + y * y <= radius * radius;
    const t = kept ? 1 : 0.1 + (0.5 * (k - 1)) / Math.max(1, n);
    for (let j = 0; j < 3; j++) out[at + j] = kept ? SHAPE[j] : 14 + 90 * t * [0.35, 0.6, 1][j];
    out[at + 3] = 255;
  }, [n, radius]);
  const picture = useRaster(paint, VIEW, { aspect: 1.25, width: 560 });

  const orbit = useMemo(() => {
    const out = [cx(0)];
    for (let k = 0; k < 60; k++) {
      const z = out[k];
      const w = cx(z.re * z.re - z.im * z.im + c.re, 2 * z.re * z.im + c.im);
      out.push(w);
      if (Math.hypot(w.re, w.im) > 40) break;
    }
    return out;
  }, [c]);
  const out = orbit.findIndex((z) => Math.hypot(z.re, z.im) > 2);
  const overlay = useCallback((pen: Pen) => {
    pen.line(circle(radius), INK.exact, { dash: [5, 4], width: 1.5 });
    pen.line(orbit.slice(0, 12), INK.point, { width: 1.5, halo: true });
    orbit.slice(0, 12).forEach((z) => pen.dot(z, INK.point, 3));
  }, [orbit, radius]);

  const wrong = radius < 2;
  return (
    <DemoFrame>
      <Plane view={VIEW} backdrop={picture} overlay={overlay} aspect={1.25} label="Points c whose first steps stay within the circle" handles={[{ id: 'c', label: 'the number c', z: c, onMove: setC, colour: INK.point, tag: 'c' }]} />
      <DemoControls>
        <Legend>
          <Key colour={INK.shape}>c that has stayed inside for {n} {n === 1 ? 'step' : 'steps'}</Key>
          <Key colour={INK.exact} dashed>circle of radius {radius}</Key>
          <Key colour={INK.point} dot>orbit of 0 for the chosen c</Key>
        </Legend>
        <LabeledSlider label="Steps checked" value={n} min={1} max={60} onValueChange={setN} />
        <OptionGroup aria-label="Radius" value={radius} onValueChange={setRadius} options={[{ value: 1.2, label: 'Radius 1.2' }, { value: 2, label: 'Radius 2' }, { value: 4, label: 'Radius 4' }]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={out < 0 ? 'not in 60 steps' : `step ${out}`} label="when the orbit of 0 passes distance 2" tone="amber" />
          <DemoStat value={Math.hypot(orbit[orbit.length - 1].re, orbit[orbit.length - 1].im).toPrecision(3)} label={`distance from 0 after ${orbit.length - 1} steps`} tone="amber" />
        </div>
        <DemoCallout>
          {wrong
            ? 'A circle of radius 1.2 is too small. It throws away numbers whose orbits wander outside it and come back, such as c = −1.5, so the shape has lost its needle.'
            : radius === 4
              ? 'A larger circle is also correct, only slower: every orbit that passes distance 2 passes distance 4 soon after. Compare the two at the same number of steps.'
              : out < 0
                ? 'This orbit has not left in 60 steps. That does not prove that it never will, but the longer it stays the closer c must be to the set.'
                : n < out
                  ? `This c still counts after ${n} ${n === 1 ? 'step' : 'steps'}. Check at least ${out} and it is thrown out.`
                  : 'Each extra step can only shave points off. The Mandelbrot set is what is left when the shaving never stops.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
