'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { attractingCycle, bulbRoot, rotationNumber } from '@/lib/fractals/bulbs';
import { FRACTAL_PALETTES } from '@/lib/fractals/coloring';
import { fixedPoint, fromFixed } from '@/lib/fractals/fixed';
import { findCentre } from '@/lib/fractals/places';
import { DemoCallout, INK, PlayButtons, useSimLoop } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const MAP = { re: -0.65, im: 0, half: 1.6 };
const DYN = { re: 0, im: 0, half: 1.6 };
const FRACTIONS: readonly (readonly [number, number])[] = [[1, 2], [1, 3], [2, 5], [1, 4], [3, 8], [2, 7], [1, 5], [3, 7], [5, 13], [2, 3]];

/** The c in the middle of the bulb p/q, where 0 itself lies on the cycle. */
function bulbCentre(p: number, q: number): Complex {
  const root = bulbRoot(p, q);
  const t = (2 * Math.PI * p) / q;
  // Straight out from the cardioid, by about the radius of the bulb.
  const [nx, ny] = [Math.cos(t) - Math.cos(2 * t), Math.sin(t) - Math.sin(2 * t)];
  const size = Math.hypot(nx, ny) || 1;
  const away = (Math.sin((Math.PI * p) / q) / (q * q)) * 1.0;
  const c = findCentre(fixedPoint(root.re + (away * nx) / size, root.im + (away * ny) / size), q);
  return c ? cx(fromFixed(c.re), fromFixed(c.im)) : root;
}

/** Each bulb on the cardioid carries a fraction, and the Julia set there shows it. */
export function BulbFractions() {
  const [c, setC] = useState(() => bulbCentre(2, 5));
  const [chosen, setChosen] = useState('2/5');
  const [t, setT] = useState(3);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setT((v) => v + 1.1 * dt), running, box);

  const map = useEscapePicture(null, MAP, { aspect: 1.25, width: 640, palette: FRACTAL_PALETTES[5] });
  const julia = useEscapePicture(c, DYN, { width: 520, steps: 500, palette: FRACTAL_PALETTES[5] });
  const cycle = useMemo(() => attractingCycle(c, 120, 12000), [c]);
  const turn = useMemo(() => (cycle ? rotationNumber(c, cycle) : null), [c, cycle]);
  const move = (z: Complex) => (setC(z), setChosen(''));

  const onMap = useCallback((pen: Pen) => {
    for (const [p, q] of FRACTIONS) {
      if (q > 5) continue;
      const root = bulbRoot(p, q);
      const mid = bulbCentre(p, q);
      const far = Math.hypot(mid.re - root.re, mid.im - root.im);
      const out = q === 2 ? 0 : 26 - (q === 3 ? 6 : 0);
      pen.text(mid, `${p}/${q}`, INK.text, { size: 12, align: 'center', dx: (out * (mid.re - root.re)) / far + (q === 3 ? 20 : 0), dy: (-out * (mid.im - root.im)) / far });
    }
  }, []);
  const onJulia = useCallback((pen: Pen) => {
    if (!cycle) return;
    const { points } = cycle;
    if (points.length <= 24) pen.line(points, 'rgba(251, 191, 36, 0.45)', { width: 1, closed: true });
    points.forEach((z) => pen.dot(z, INK.point, 4));
    const k = Math.floor(t) % points.length;
    pen.arrow(points[k], points[(k + 1) % points.length], INK.exact, 2);
    pen.dot(points[k], INK.exact, 6);
  }, [cycle, t]);

  return (
    <DemoFrame>
      <div ref={box} className="grid md:grid-cols-[1.25fr_1fr]">
        <Plane view={MAP} backdrop={map} overlay={onMap} aspect={1.25} axes={false} label="The Mandelbrot set with a fraction on each of its larger bulbs" onTap={move} handles={[{ id: 'c', label: 'the number c', z: c, onMove: move, colour: INK.point }]} />
        <Plane view={DYN} backdrop={julia} overlay={onJulia} axes={false} label="The Julia set of the chosen c, with the cycle that attracts the orbit of 0" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Bulbs">
          {FRACTIONS.map(([p, q]) => (
            <ActionButton key={`${p}/${q}`} primary={chosen === `${p}/${q}`} onClick={() => (setC(bulbCentre(p, q)), setChosen(`${p}/${q}`))}>{`${p}/${q}`}</ActionButton>
          ))}
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => (setRunning(false), setT((v) => Math.floor(v) + 1))}>One step</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={cycle ? cycle.period : 'none found'} label="length of the attracting cycle" tone="amber" />
          <DemoStat value={turn ? `${turn.p}/${turn.q}` : '—'} label="part of a full turn at each step" />
        </div>
        <DemoCallout>
          {!cycle
            ? 'The orbit of 0 escapes, or settles too slowly to tell. Move c into one of the dark bulbs.'
            : cycle.period === 1
              ? 'Inside the heart-shaped body the orbit settles on a single point. Move c into a bulb and it starts to go round.'
              : turn
                ? `The orbit visits ${cycle.period} regions in turn. They all meet at one point, and each step carries every region ${turn.p === 1 ? 'one place' : `${turn.p} places`} on out of ${turn.q}, anticlockwise. That is the fraction on this bulb.`
                : `The cycle has length ${cycle.period}, but its points do not simply go round one centre. This c lies in a bulb growing on another bulb, or in one of the small copies of the whole set.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
