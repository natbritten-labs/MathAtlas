'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { bulbAngles, bulbRoot, externalRay, gcd } from '@/lib/fractals/bulbs';
import { FRACTAL_PALETTES } from '@/lib/fractals/coloring';
import { DemoCallout, INK, Key, Legend } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const VIEW = { re: -0.55, im: 0, half: 2 };
const BULBS: readonly (readonly [number, number])[] = [[1, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 8]];
const TURN = 720;

/** Lowest terms. */
const reduce = (n: number, d: number): [number, number] => {
  const g = gcd(n, d) || 1;
  return [n / g, d / g];
};

/** The angles visited by doubling, until one comes round again; `before` is how many are never revisited. */
function doubling(n: number, d: number): { angles: number[]; before: number; period: number } {
  const seen = new Map<number, number>();
  const angles: number[] = [];
  let k = n;
  while (!seen.has(k)) {
    seen.set(k, angles.length);
    angles.push(k);
    k = (2 * k) % d;
  }
  const before = seen.get(k)!;
  return { angles, before, period: angles.length - before };
}

/** Lines of steepest descent from far away onto the Mandelbrot set, numbered by angle. */
export function ExternalRays() {
  const [mode, setMode] = useState<'pair' | 'own'>('pair');
  const [bulb, setBulb] = useState(1);
  const [own, setOwn] = useState(120);
  const [zoom, setZoom] = useState(false);
  const [p, q] = BULBS[bulb];

  const angles = useMemo<[number, number][]>(() => {
    if (mode === 'own') return [reduce(own, TURN)];
    const { low, high, over } = bulbAngles(p, q);
    return [[low, over], [high, over]];
  }, [mode, own, p, q]);
  const rays = useMemo(() => angles.map(([n, d]) => externalRay(n, d, null, 130)), [angles]);
  const ends = rays.map((r) => r.points[r.points.length - 1]);
  const root = bulbRoot(p, q);
  const view = useMemo(() => {
    if (!zoom) return VIEW;
    const at = mode === 'pair' ? root : ends[0];
    return { re: at.re, im: at.im, half: 0.14 };
    // The end of a ray and the root follow from the angle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, mode, own, p, q]);
  const picture = useEscapePicture(null, view, { aspect: 1.25, width: 700, steps: 500, palette: FRACTAL_PALETTES[5] });

  const overlay = useCallback((pen: Pen) => {
    rays.forEach((ray, k) => {
      const far: Complex[] = ray.points;
      pen.line(far, k ? INK.other : INK.point, { width: 2, halo: true });
      const [n, d] = angles[k];
      const a = (2 * Math.PI * n) / d;
      if (!zoom) {
        const z = far.reduce((best, v) => (Math.abs(Math.hypot(v.re, v.im) - 1.45) < Math.abs(Math.hypot(best.re, best.im) - 1.45) ? v : best), far[0]);
        // The two labels of a narrow pair go to opposite sides of their rays.
        const s = k ? 1 : -1;
        pen.text(z, `${n}/${d}`, k ? INK.other : INK.point, { size: 13, align: 'center', dx: -Math.sin(a) * 22 * s, dy: -Math.cos(a) * 16 * s });
      }
    });
    if (mode === 'pair') pen.dot(root, INK.exact, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rays, angles, mode, zoom]);

  const [n, d] = angles[0];
  const orbit = doubling(n, d);
  const miss = mode === 'pair' ? Math.max(...ends.map((z) => Math.hypot(z.re - root.re, z.im - root.im))) : null;
  return (
    <DemoFrame>
      <Plane view={view} backdrop={picture} overlay={overlay} aspect={1.25} axes={false} label="External rays of the Mandelbrot set" />
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>ray at angle {`${n}/${d}`}</Key>
          {mode === 'pair' && <Key colour={INK.other}>ray at angle {`${angles[1][0]}/${angles[1][1]}`}</Key>}
          {mode === 'pair' && <Key colour={INK.exact} dot>where the bulb {`${p}/${q}`} is attached</Key>}
        </Legend>
        <OptionGroup aria-label="Which rays" value={mode} onValueChange={(v) => (setMode(v), setZoom(false))} options={[{ value: 'pair', label: 'The two rays at a bulb' }, { value: 'own', label: 'One ray, any angle' }]} />
        {mode === 'pair' ? (
          <OptionGroup aria-label="Bulb" value={bulb} onValueChange={setBulb} options={BULBS.map(([a, b], i) => ({ value: i, label: `${a}/${b}` }))} />
        ) : (
          <LabeledSlider label="Angle, as part of a full turn" displayValue={`${n}/${d}`} value={own} min={0} max={TURN - 1} onValueChange={setOwn} />
        )}
        <ActionButton onClick={() => setZoom(!zoom)}>{zoom ? 'Show the whole set' : 'Look closer where it lands'}</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={orbit.period} label={orbit.before ? `length of the loop the angle falls into, after ${orbit.before} ${orbit.before === 1 ? 'doubling' : 'doublings'}` : 'doublings that bring the angle back'} tone="amber" />
          {miss !== null ? <DemoStat value={miss < 0.001 ? '< 0.001' : miss.toFixed(3)} label="how far the drawn rays still are from the bulb’s foot" /> : <DemoStat value={rays[0].points.length} label="points computed along the ray" />}
        </div>
        <DemoCallout>
          {mode === 'pair'
            ? `Two rays meet where bulb ${p}/${q} is attached. Double either angle ${q} times, dropping whole turns, and it comes back. So the outside of the set knows the periods of the inside. The last stretch closes in slowly, which is why a small gap may remain.`
            : orbit.before === 0
              ? `Doubling ${n}/${d} brings it back after ${orbit.period} ${orbit.period === 1 ? 'step' : 'steps'}. Such a ray lands where a component of period ${orbit.period} is attached.`
              : `Doubling ${n}/${d} never brings it back: it falls into a loop of other angles. A ray like this lands at a tip or a branch point, where the orbit of 0 itself lands on a cycle that repels.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
