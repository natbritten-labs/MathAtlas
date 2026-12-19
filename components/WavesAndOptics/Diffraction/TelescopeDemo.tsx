'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { airy, rayleighAngle, twoStarDip } from '@/lib/waves/interference';
import { CanvasBox, INK, Key, Legend, drawAxes, drawCurve, fmt, label, line, makePlot, paintField, useCanvas } from '../shared/kit';

/**
 * Two equal stars seen through a round opening. Each makes an Airy pattern, (2J₁(x)/x)², whose width
 * depends only on wavelength and diameter. The picture adds the two patterns; whether they can be told
 * apart is read off the dip between them, and compared with Rayleigh's 1.22 λ/D.
 */

const ARCSEC = Math.PI / (180 * 3600);
const MOON = 384_400_000; // m, mean distance

type Scope = 'eye' | 'small' | 'hubble' | 'webb' | 'elt';
const SCOPES: Record<Scope, { label: string; D: number; nm: number; note: string }> = {
  eye: { label: 'Your eye', D: 0.005, nm: 550, note: 'a 5 mm pupil' },
  small: { label: '10 cm telescope', D: 0.1, nm: 550, note: 'a good beginner’s telescope' },
  hubble: { label: 'Hubble', D: 2.4, nm: 550, note: 'a 2.4 m mirror above the air' },
  webb: { label: 'Webb', D: 6.5, nm: 2000, note: 'a 6.5 m mirror, in infrared at 2 µm' },
  elt: { label: 'ELT (being built)', D: 39, nm: 2000, note: 'a 39 m mirror, in infrared at 2 µm' },
};

// Airy pattern tabulated once: the Bessel integral is too slow to evaluate at every pixel.
const STEP = 0.02;
const TABLE_MAX = 60;
let table: Float64Array | null = null;
function airyFast(x: number): number {
  if (!table) table = Float64Array.from({ length: Math.ceil(TABLE_MAX / STEP) + 2 }, (_, i) => airy(i * STEP));
  const v = Math.abs(x) / STEP;
  const i = Math.floor(v);
  if (i + 1 >= table.length) return 0;
  return table[i] + (v - i) * (table[i + 1] - table[i]);
}

const SIZE = 132;

const arcsec = (rad: number) => {
  const v = rad / ARCSEC;
  return v >= 60 ? `${fmt(v / 60, 1)}′` : v >= 1 ? `${fmt(v, 1)}″` : v >= 0.01 ? `${fmt(v, 3)}″` : `${fmt(v * 1000, 1)} mas`;
};

export function TelescopeDemo() {
  const [scope, setScope] = useState<Scope>('hubble');
  const [logSep, setLogSep] = useState(-1.15); // log₁₀ of the separation in arcseconds
  const [logD, setLogD] = useState(Math.log10(2.4));
  const [nm, setNm] = useState(550);

  const sep = 10 ** logSep * ARCSEC;
  const D = 10 ** logD;
  const lambda = nm * 1e-9;
  const limit = rayleighAngle(lambda, D);
  const dip = useMemo(() => twoStarDip(sep, lambda, D), [sep, lambda, D]);
  const k = (Math.PI * D) / lambda;
  const view = 5 * sep; // the picture always spans five separations
  // Stars far apart have discs much smaller than a pixel: draw those a pixel and a half in radius, so they can be seen.
  const drawn = Math.min(k, (3.83 * SIZE) / (1.5 * view));

  const image = useMemo(() => {
    const f = new Float32Array(SIZE * SIZE);
    let top = 0;
    for (let j = 0; j < SIZE; j++)
      for (let i = 0; i < SIZE; i++) {
        const x = ((i + 0.5) / SIZE - 0.5) * view;
        const y = ((j + 0.5) / SIZE - 0.5) * view;
        const v = airyFast(drawn * Math.hypot(x - sep / 2, y)) + airyFast(drawn * Math.hypot(x + sep / 2, y));
        f[j * SIZE + i] = v;
        top = Math.max(top, v);
      }
    for (let q = 0; q < f.length; q++) f[q] = Math.sqrt(f[q] / (top || 1)); // square root, so faint rings show
    return f;
  }, [drawn, sep, view]);
  const profile = useMemo(() => {
    const one: [number, number][] = [];
    const two: [number, number][] = [];
    const sum: [number, number][] = [];
    for (let j = 0; j <= 500; j++) {
      const x = (j / 500 - 0.5) * view;
      const a = airyFast(drawn * (x + sep / 2));
      const b = airyFast(drawn * (x - sep / 2));
      one.push([x / sep, a]);
      two.push([x / sep, b]);
      sum.push([x / sep, a + b]);
    }
    return { one, two, sum };
  }, [drawn, sep, view]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const s = Math.min(width - 24, height * 0.56);
      const x0 = (width - s) / 2;
      paintField(ctx, image, SIZE, SIZE, { x: x0, y: 8, w: s, h: s }, 1, undefined, 'magnitude');
      label(ctx, 'what the telescope shows', x0 + 8, 20, INK.text);
      const plot = makePlot(width, height, [-2.5, 2.5], [0, 2.05], { left: 16, right: 16, top: s + 36, bottom: 24 });
      drawAxes(ctx, plot, [], [], {});
      line(ctx, plot.x(-0.5), plot.top, plot.x(-0.5), plot.top + plot.height, INK.exact, 1, [3, 4]);
      line(ctx, plot.x(0.5), plot.top, plot.x(0.5), plot.top + plot.height, INK.exact, 1, [3, 4]);
      drawCurve(ctx, plot, profile.one, INK.other, 1.2);
      drawCurve(ctx, plot, profile.two, INK.other, 1.2);
      drawCurve(ctx, plot, profile.sum, INK.measured, 2.5);
      label(ctx, 'brightness along the line through both stars', 16, s + 24, INK.measured);
      label(ctx, 'true positions', width / 2, height - 10, INK.exact, 'center');
    },
    [image, profile],
  );

  const ratio = sep / limit;
  const asBuilt = Math.abs(D / SCOPES[scope].D - 1) < 0.02 && nm === SCOPES[scope].nm;
  const moon = limit * MOON;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[430px] w-full" role="img" aria-label={`Two stars ${arcsec(sep)} apart seen through a ${fmt(D, 3)} metre opening`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          options={(Object.keys(SCOPES) as Scope[]).map((s) => ({ value: s, label: SCOPES[s].label }))}
          value={scope}
          onValueChange={(s) => {
            setScope(s);
            setLogD(Math.log10(SCOPES[s].D));
            setNm(SCOPES[s].nm);
          }}
          aria-label="Telescope"
        />
        <LabeledSlider label="Separation of the stars" value={logSep} displayValue={arcsec(sep)} min={-2.5} max={2.3} step={0.01} onValueChange={setLogSep} />
        <LabeledSlider label="Diameter of the opening" value={logD} displayValue={D < 0.1 ? `${fmt(D * 1000, 1)} mm` : `${fmt(D, 2)} m`} min={-3} max={1.6} step={0.01} onValueChange={setLogD} />
        <LabeledSlider label="Wavelength" value={nm} displayValue={nm >= 1000 ? `${fmt(nm / 1000, 2)} µm` : `${nm} nm`} min={400} max={5000} step={10} onValueChange={setNm} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={arcsec(limit)} label="Rayleigh limit 1.22 λ/D" tone="teal" />
          <DemoStat value={`${fmt(100 * dip, 0)}%`} label="brightness midway ÷ peak" tone="amber" />
          <DemoStat value={moon >= 1000 ? `${fmt(moon / 1000, 0)} km` : `${fmt(moon, 0)} m`} label="smallest detail on the Moon" />
        </div>
        <DemoCallout>
          {ratio < 0.8 ? (
            <>
              The two stars are {fmt(ratio, 2)} of the Rayleigh limit apart, and they merge into one blob. Magnifying the picture would make a bigger blob. Only a larger opening or a shorter wavelength can separate them.
            </>
          ) : ratio < 1.25 ? (
            <>
              Right at the limit: the centre of one disc falls near the first dark ring of the other. Midway the brightness drops to {fmt(100 * dip, 0)}% of the peak, {ratio < 1.1 ? 'just enough' : 'enough'} to say there are two.
            </>
          ) : (
            <>Clearly two. The rings round each star are not flaws in the glass: they are the diffraction pattern of the round opening itself.</>
          )}
          {asBuilt && ` ${SCOPES[scope].label}: ${SCOPES[scope].note}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.other}>each star alone</Key>
          <Key colour={INK.measured}>both together</Key>
        </Legend>
        <DemoNote>
          Two equal, independent point sources through a perfect circular opening; the picture always spans five separations and shows the square root of brightness so faint rings are visible. Discs too small to draw are shown a pixel or two across. Telescopes on the ground are
          usually limited by the air at about half an arcsecond to one arcsecond, unless adaptive optics corrects for it. The eye’s own flaws limit it to about one arcminute. 1″ = 1/3600 of a degree; 1 mas = 0.001″.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
