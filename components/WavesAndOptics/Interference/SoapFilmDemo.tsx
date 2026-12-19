'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { filmReflectance } from '@/lib/waves/interference';
import { reflectedColour, rgbString, fitGamut, wavelengthColour } from '@/lib/waves/colour';
import { waterIndex } from '@/lib/waves/dispersion';
import { CanvasBox, INK, Key, Legend, PlayButtons, drawAxes, fmt, label, line, makePlot, useCanvas, useSimLoop } from '../shared/kit';

/**
 * Thin-film colours from the exact reflectance of a film, wavelength by wavelength, lit by a 5772 K
 * Sun and turned into screen colours. The soap film hangs in a frame and drains, so it is thin at
 * the top; its colour bands are whatever the calculation gives at each thickness.
 */

type Film = 'soap' | 'oil' | 'coating';

/** Indices before, inside and after the film. The soap film is taken to be water. */
const FILMS: Record<Film, { label: string; n0: number; n1: (nm: number) => number; n2: number; max: number }> = {
  soap: { label: 'Soap film in air', n0: 1, n1: waterIndex, n2: 1, max: 1200 },
  oil: { label: 'Oil on water', n0: 1, n1: () => 1.47, n2: 1.333, max: 1200 },
  coating: { label: 'Coating on a lens', n0: 1, n1: () => 1.38, n2: 1.52, max: 400 },
};

const SAMPLES = 900;

export function SoapFilmDemo() {
  const [film, setFilm] = useState<Film>('soap');
  const [drain, setDrain] = useState(0.35); // 0 thick, 1 thin
  const [probe, setProbe] = useState(0.55); // height down the frame
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const F = FILMS[film];

  useSimLoop((dt) => setDrain((v) => (v + dt * 0.05 >= 1 ? 0 : v + dt * 0.05)), running, box);

  const reflect = (t: number) => (nm: number) => filmReflectance(t, nm, F.n0, F.n1(nm), F.n2);
  // Colour for each thickness, computed once per film. One gain for the whole film, so relative
  // brightness is honest: thin black films stay black.
  const table = useMemo(() => {
    const linear = Array.from({ length: SAMPLES + 1 }, (_, i) => reflectedColour((nm) => filmReflectance((i / SAMPLES) * F.max, nm, F.n0, F.n1(nm), F.n2)));
    const top = Math.max(...linear.map((c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]));
    return linear.map((c) => rgbString(fitGamut([c[0] / top, c[1] / top, c[2] / top])));
  }, [F]);

  const bottom = F.max * (1 - 0.93 * drain);
  /** Thickness at a fraction y down the film: thin at the top, thicker below. */
  const thicknessAt = (y: number) => (film === 'coating' ? F.max * (1 - drain) : bottom * (0.02 + 0.98 * y ** 1.2));
  const t = thicknessAt(probe);
  const colourAt = (thick: number) => table[Math.max(0, Math.min(SAMPLES, Math.round((thick / F.max) * SAMPLES)))];

  const spectrum = useMemo(() => {
    const pts: { nm: number; r: number }[] = [];
    const r = reflect(t);
    for (let nm = 390; nm <= 710; nm += 4) pts.push({ nm, r: r(nm) });
    return pts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, film]);
  const best = spectrum.reduce((a, b) => (b.r > a.r ? b : a));
  const least = spectrum.reduce((a, b) => (b.r < a.r ? b : a));
  const average = spectrum.reduce((s, p) => s + p.r, 0) / spectrum.length;

  const yMax = film === 'soap' ? 0.1 : 0.06;
  const ref = useCanvas(
    (ctx, width, height) => {
      const fw = Math.min(130, width * 0.32);
      const top = 14;
      const fh = height - 28;
      for (let y = 0; y < fh; y++) {
        ctx.fillStyle = colourAt(thicknessAt((y + 0.5) / fh));
        ctx.fillRect(14, top + y, fw, 1.5);
      }
      ctx.strokeStyle = INK.matter;
      ctx.lineWidth = 2;
      ctx.strokeRect(14, top, fw, fh);
      const py = top + probe * fh;
      line(ctx, 8, py, 20 + fw, py, INK.measured, 2);
      const plot = makePlot(width, height, [390, 710], [0, yMax], { left: fw + 62, right: 14, top: 34, bottom: 42 });
      drawAxes(ctx, plot, width < 500 ? [400, 550, 700] : [400, 450, 500, 550, 600, 650, 700], [0, yMax / 2, yMax], { xLabel: 'wavelength (nm)', fmtY: (v) => `${Math.round(v * 100)}%` });
      const step = plot.width / spectrum.length;
      for (const p of spectrum) {
        ctx.fillStyle = wavelengthColour(p.nm);
        const h = Math.min(1, p.r / yMax) * plot.height;
        ctx.fillRect(plot.x(p.nm) - step / 2, plot.top + plot.height - h, step + 0.6, h);
      }
      label(ctx, 'reflected, by colour', plot.left, 20, INK.measured);
    },
    [drain, probe, film, table, spectrum],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Colours of a thin film and the share of each wavelength it reflects where it is ${fmt(t, 0)} nanometres thick`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup options={(Object.keys(FILMS) as Film[]).map((k) => ({ value: k, label: FILMS[k].label }))} value={film} onValueChange={setFilm} aria-label="Kind of film" />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} />
        <LabeledSlider label={film === 'soap' ? 'How far the film has drained' : 'How thin the film is'} value={drain} displayValue={`${fmt(drain * 100, 0)}%`} min={0} max={1} step={0.005} onValueChange={setDrain} />
        {film !== 'coating' && <LabeledSlider label="Where to look (top to bottom)" value={probe} displayValue={`${fmt(probe * 100, 0)}% down`} min={0} max={1} step={0.01} onValueChange={setProbe} />}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span aria-hidden className="inline-block h-8 w-14 rounded border" style={{ background: colourAt(t) }} />
          <span>colour at the yellow line</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(t, 0)} nm`} label="thickness here" tone="amber" />
          <DemoStat value={average < 0.004 && film === 'soap' ? '—' : `${best.nm} nm`} label="strongest reflection" />
          <DemoStat value={`${fmt(average * 100, 1)}%`} label="of light reflected" />
        </div>
        <DemoCallout>
          {film === 'soap' ? (
            t < 40 ? (
              <>
                Here the film is much thinner than any wavelength, so both reflections travel almost the same distance. The front one is turned upside down and the back one is not, so they cancel for every colour and the
                film looks black. It is about to burst.
              </>
            ) : (
              <>
                Light reflects from the front and the back of the film, and the back reflection travels about 2 × {fmt(t, 0)} nm further, inside water. Wavelengths that come out in step are strong, those half a cycle out
                cancel near {least.nm} nm, and the mixture that is left is the colour you see.
              </>
            )
          ) : film === 'oil' ? (
            <>An oil slick works the same way. Its sheen changes with thickness, so the bands on a wet road are a contour map of the oil. Where it thins out to almost nothing the colours go, and only water’s own faint reflection is left.</>
          ) : (
            <>
              Bare glass reflects {fmt(filmReflectance(0, 550, 1, 1.38, 1.52) * 100, 1)}%. Now both reflections flip, so a layer a quarter of a wavelength thick, about {fmt(550 / 4 / 1.38, 0)} nm, makes them cancel. Green light is reduced most, and the
              faint reflection left is purple: the tint you see on camera lenses.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>where the spectrum is taken</Key>
        </Legend>
        <DemoNote>
          Exact reflectance at normal incidence, counting every internal bounce, for 81 wavelengths; light like the Sun’s (a 5772 K black body); CIE 1931 colour matching turned into sRGB, so a screen can show only an
          approximation of the purest colours. Brightness is scaled up so the brightest band is easy to see. Water’s index is Daimon and Masumura’s; the oil (1.47) and magnesium fluoride (1.38) indices are typical
          constant values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
