'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { DemoShare } from '@/components/shared/DemoShare';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, formatComplex, type Complex } from '@/lib/complex/arithmetic';
import { attractingCycle } from '@/lib/fractals/bulbs';
import { FRACTAL_PALETTES, type Shading } from '@/lib/fractals/coloring';
import { escapeDouble, type Family } from '@/lib/fractals/escape';
import { fixedPoint } from '@/lib/fractals/fixed';
import { makeView, suggestedSteps, type DeepView } from '@/lib/fractals/scene';
import { choice, numeric } from '@/lib/share/demo';
import { DeepPicture } from '../shared/DeepPicture';
import { DemoCallout, INK, count, sci } from '../shared/kit';
import { useEscapePicture } from '../shared/useRaster';

const GOLDEN = (Math.sqrt(5) - 1) / 2;
/** The parameter whose fixed point turns by the golden section of a full turn: a disc of starts circles round it for ever. */
const siegel = (() => {
  const t = 2 * Math.PI * GOLDEN;
  return cx(Math.cos(t) / 2 - Math.cos(2 * t) / 4, Math.sin(t) / 2 - Math.sin(2 * t) / 4);
})();

const PRESETS: readonly { name: string; c: Complex; note: string }[] = [
  { name: 'Rabbit', c: cx(-0.122561, 0.744862), note: 'Adrien Douady’s rabbit. The orbit of 0 repeats every three steps, and three lobes meet at every pinch point.' },
  { name: 'Basilica', c: cx(-1, 0), note: 'The orbit of 0 is 0, −1, 0, −1 and so on. Two lobes meet at every pinch point, one for each step of the cycle.' },
  { name: 'Circle', c: cx(0, 0), note: 'With c = 0 the rule only squares, and the Julia set is the unit circle. It is one of only two smooth cases.' },
  { name: 'Segment', c: cx(-2, 0), note: 'The other smooth case: at c = −2 the Julia set is the straight segment from −2 to 2.' },
  { name: 'Dendrite', c: cx(0, 1), note: 'At c = i no disc is held inside. The set is all branches, with no interior at all.' },
  { name: 'Siegel disc', c: siegel, note: 'Starts near the middle neither escape nor settle. They circle for ever on smooth curves, in a disc that Carl Ludwig Siegel proved in 1942 can exist.' },
  { name: 'Dust', c: cx(-0.8, 0.27), note: 'The orbit of 0 escapes, so the set is dust: uncountably many points with no two connected.' },
];

const MAP = { re: -0.6, im: 0, half: 1.7 };
const HOME = makeView(0, 0, 1.75);

/** Any Julia set of z² + c, chosen on a small Mandelbrot set and open to deep zoom. */
export function JuliaExplorer() {
  const [c, setCState] = useState<Complex>(PRESETS[0].c);
  const [view, setView] = useState<DeepView>(HOME);
  const [steps, setSteps] = useState(300);
  const [palette, setPalette] = useState(FRACTAL_PALETTES[0]);
  const [shading, setShading] = useState<Shading>('smooth');
  const map = useEscapePicture(null, MAP, { aspect: 1.2, width: 420, steps: 300, palette: FRACTAL_PALETTES[4] });
  const family = useMemo<Family>(() => ({ kind: 'julia', c: fixedPoint(c.re, c.im) }), [c]);
  const look = useMemo(() => ({ palette, shading }), [palette, shading]);
  const setC = useCallback((z: Complex) => setCState(cx(Math.max(-4, Math.min(4, z.re)), Math.max(-4, Math.min(4, z.im)))), []);

  const escape = useMemo(() => escapeDouble(0, 0, c.re, c.im, 20000), [c]);
  const cycle = useMemo(() => (escape < 0 ? attractingCycle(c, 60, 6000) : null), [c, escape]);
  const known = PRESETS.find((p) => p.c.re === c.re && p.c.im === c.im);
  const magnified = 1.75 / view.half;

  return (
    <div className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm">
      <DeepPicture
        family={family}
        view={view}
        onView={(v) => {
          setView(v);
          setSteps(Math.max(300, suggestedSteps(v.half)));
        }}
        steps={steps}
        look={look}
        aspect={1.4}
        label="Julia set explorer"
      />
      <DemoControls>
        <div className="flex flex-wrap items-start gap-4">
          <Plane className="w-full sm:w-72" view={MAP} backdrop={map} aspect={1.2} axes={false} label="Mandelbrot set, for choosing c" handles={[{ id: 'c', label: 'the number c', z: c, onMove: setC, colour: INK.point, tag: 'c' }]} onTap={setC} />
          <div className="min-w-0 flex-1 basis-56 space-y-3">
            <p className="font-mono text-sm">c = {formatComplex(c, 4)}</p>
            <p className="text-xs text-muted-foreground">Magnified {magnified < 1e4 ? `${Number(magnified.toPrecision(3))} times` : <Times v={magnified} />}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Famous Julia sets">
              {PRESETS.map((p) => (
                <ActionButton
                  key={p.name}
                  primary={known === p}
                  onClick={() => {
                    setC(p.c);
                    setView(HOME);
                    setSteps(300);
                  }}
                >
                  {p.name}
                </ActionButton>
              ))}
              <ActionButton onClick={() => setView(HOME)}>Whole set</ActionButton>
            </div>
          </div>
        </div>
        <DemoCallout>
          {known
            ? known.note
            : escape >= 0
              ? `The orbit of 0 escapes at about step ${count(Math.ceil(escape))}, so this Julia set is dust, however solid it may look at this size.`
              : cycle
                ? cycle.period === 1
                  ? 'The orbit of 0 settles on a single point, so the Julia set is one closed curve, and everything inside it ends at that point.'
                  : `The orbit of 0 settles into a cycle of ${cycle.period} points. The dark region is every start that ends in that cycle, and its edge is the Julia set, all in one piece.`
                : 'The orbit of 0 has not escaped in 20,000 steps, and it has not settled into a short cycle either. This c is on the edge of the Mandelbrot set, or very close to it.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Colours
            <select className="h-9 rounded-md border bg-background px-2 text-base text-foreground sm:text-sm" value={palette.name} onChange={(e) => setPalette(FRACTAL_PALETTES.find((p) => p.name === e.target.value) ?? FRACTAL_PALETTES[0])}>
              {FRACTAL_PALETTES.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <OptionGroup aria-label="Shading" value={shading} onValueChange={setShading} options={[{ value: 'smooth', label: 'Smooth' }, { value: 'bands', label: 'Bands' }, { value: 'distance', label: 'Distance' }]} />
        </div>
        <LabeledSlider label="Steps before giving up on a start" displayValue={count(steps)} value={steps} min={50} max={8000} step={50} onValueChange={setSteps} />
      </DemoControls>
      <DemoShare
        name="julia"
        fields={() => [
          numeric('real', c.re, -4, 4, (x) => setCState((z) => cx(x, z.im))),
          numeric('imaginary', c.im, -4, 4, (y) => setCState((z) => cx(z.re, y))),
          choice('palette', palette, FRACTAL_PALETTES, setPalette),
        ]}
      />
    </div>
  );
}

function Times({ v }: { v: number }) {
  const [m, e] = sci(v).split(' × 10^');
  return (
    <>
      {m} × 10<sup>{e?.replace(/[{}]/g, '')}</sup> times
    </>
  );
}
