'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { discShares, fromRoots, newtonFate } from '@/lib/fractals/newton';
import { DemoCallout, INK, PIECES, percent, sci } from '../shared/kit';
import { useRaster } from '../shared/useRaster';
import { basinPainter } from './shade';

const ROOTS: readonly Complex[] = [0, 1, 2].map((k) => cx(Math.cos((2 * Math.PI * k) / 3), Math.sin((2 * Math.PI * k) / 3)));
const P = fromRoots(ROOTS);
const VIEW = { re: 0, im: 0, half: 1.6 };
const paint = basinPainter(P, ROOTS, 1, 90);
const NAMES = ['teal', 'amber', 'sky'];
const circle = Array.from({ length: 73 }, (_, k) => [Math.cos((k * Math.PI) / 36), Math.sin((k * Math.PI) / 36)] as const);

/** A point on the border, by bisection between the given point and the nearest sample with another fate. */
function toBorder(z: Complex): Complex {
  const fate = (w: Complex) => newtonFate(P, ROOTS, w.re, w.im, 1, 300).root;
  const own = fate(z);
  for (let r = 0.01; r < 4; r *= 1.25) {
    for (let k = 0; k < 24; k++) {
      let far = cx(z.re + r * Math.cos((k * Math.PI) / 12), z.im + r * Math.sin((k * Math.PI) / 12));
      if (fate(far) === own) continue;
      let near = z;
      for (let i = 0; i < 50; i++) {
        const mid = cx((near.re + far.re) / 2, (near.im + far.im) / 2);
        if (fate(mid) === own) near = mid;
        else far = mid;
      }
      return near;
    }
  }
  return z;
}

/** Put a disc on the border and shrink it: all three colours stay inside. */
export function EveryColourMeets() {
  const [centre, setCentre] = useState(() => toBorder(cx(-0.6, 0.9)));
  const [level, setLevel] = useState(5);
  const radius = 0.5 * 10 ** (-level / 10);
  const main = useRaster(paint, VIEW, { aspect: 1, width: 520 });
  const close = useMemo(() => ({ re: centre.re, im: centre.im, half: radius * 1.15 }), [centre, radius]);
  // Deep in, every start needs many steps. Shade by the steps beyond the fewest, or the picture goes dark.
  const bright = useMemo(() => {
    const least = Math.min(...circle.map(([x, y]) => newtonFate(P, ROOTS, centre.re + radius * x, centre.im + radius * y, 1, 300).steps));
    return basinPainter(P, ROOTS, 1, 300, least);
  }, [centre, radius]);
  const zoomed = useRaster(bright, close, { aspect: 1, width: 440 });
  const shares = useMemo(() => discShares(P, ROOTS, centre, radius), [centre, radius]);
  const present = shares.slice(0, 3).filter((s) => s > 0).length;
  const ring = useCallback((pen: Pen) => pen.line(circle.map(([x, y]) => cx(centre.re + radius * x, centre.im + radius * y)), INK.exact, { width: 2, halo: true }), [centre, radius]);
  return (
    <DemoFrame>
      <div className="grid grid-cols-2">
        <Plane view={VIEW} backdrop={main} overlay={ring} axes={false} label="Basins of the three cube roots of 1, with the chosen disc" onTap={setCentre} handles={[{ id: 'centre', label: 'middle of the disc', z: centre, onMove: setCentre, colour: INK.exact }]} />
        <Plane view={close} backdrop={zoomed} overlay={ring} axes={false} label="The disc, enlarged" />
      </div>
      <DemoControls>
        <LabeledSlider label="Radius of the disc" displayValue={sci(radius).replace(/\^\{(.*?)\}/, (_, e: string) => [...e].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)] ?? '⁻').join(''))} value={level} min={0} max={110} onValueChange={setLevel} />
        <ActionButton primary onClick={() => setCentre(toBorder(centre))}>Move to the nearest border</ActionButton>
        <div className="space-y-1.5" role="img" aria-label={`Shares inside the disc: ${NAMES.map((n, k) => `${n} ${percent(shares[k])}`).join(', ')}`}>
          {NAMES.map((name, k) => (
            <div key={name} className="flex items-center gap-2 text-xs">
              <span className="w-12 text-muted-foreground">{name}</span>
              <span className="h-3 flex-1 overflow-hidden rounded bg-white/5"><span className="block h-full rounded" style={{ width: `${100 * shares[k]}%`, background: PIECES[k] }} /></span>
              <span className="w-12 text-right font-mono">{percent(shares[k])}</span>
            </div>
          ))}
        </div>
        <DemoCallout>
          {present === 3
            ? level > 60
              ? `${level >= 100 ? 'If the first picture were a metre wide, the disc would now be smaller than an atom' : 'The disc is now less than a millionth as wide as the first picture'}, and it still holds all three colours. However far you shrink it, a disc on the border always will.`
              : 'All three colours are inside. Shrink the disc as far as you like: as long as its middle is on the border, none of them can leave.'
            : present === 1
              ? 'Only one colour here, so the middle of the disc is not on the border. Move it there and try again.'
              : 'The sample found two colours. Either the third is hiding between the points sampled, or the middle has come off the border. Move to the nearest border and look again.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
