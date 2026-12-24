'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { LOCALISATION, decoherenceTime } from '@/lib/quantum-mechanics/decoherence';
import { CanvasBox, DemoCallout, INK, Key, Legend, fmt, label, line, makePlot, sci, useCanvas } from '../shared/kit';

/** How long a superposition of two places lasts for a dust grain, a speck and a large molecule. */

type Thing = 'dust' | 'speck' | 'molecule';
const THINGS: Record<Thing, { label: string; size: string; name: string }> = {
  dust: { label: 'Dust, 0.01 mm', size: '0.01 mm', name: 'a dust grain' },
  speck: { label: 'Speck, 100 nm', size: '100 nm', name: 'a speck' },
  molecule: { label: 'Large molecule, 10 nm', size: '10 nm', name: 'a large molecule' },
};
const YEAR = 31_557_600;
const inWords = (s: number) => (s < 1 ? `${sci(s, 0)} s` : s < 120 ? `${fmt(s, 0)} s` : s < 7200 ? `${fmt(s / 60, 0)} min` : s < 2 * 86400 ? `${fmt(s / 3600, 0)} h` : s < 2 * YEAR ? `${fmt(s / 86400, 0)} days` : `${sci(s / YEAR, 0)} years`);
const WHERE = ['the microwaves left from the Big Bang', 'warm walls, no air', 'sunlight', 'air', 'a laboratory vacuum'];

export function DustDemo() {
  const [thing, setThing] = useState<Thing>('dust');
  const [power, setPower] = useState(1);
  const [place, setPlace] = useState(3);
  const gap = 10 ** power;
  const times = LOCALISATION.map((p) => decoherenceTime(p[thing], gap));

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [-34, 30], [LOCALISATION.length, 0], { left: 12, right: 12, top: 10, bottom: 42 });
      const ticks: [number, string][] = [[-24, '10⁻²⁴ s'], [-12, '10⁻¹² s'], [0, '1 s'], [12, '10¹² s']];
      for (const [v, text] of ticks) {
        line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, INK.grid, 1);
        label(ctx, text, p.x(v), p.top + p.height + 14, INK.dim, 'center');
      }
      label(ctx, 'time for the interference to fade', w / 2, h - 8, INK.dim, 'center');
      line(ctx, p.x(Math.log10(4.35e17)), p.top, p.x(Math.log10(4.35e17)), p.top + p.height, INK.data, 1.4, [4, 4]);
      label(ctx, 'age of the universe', p.x(Math.log10(4.35e17)) - 5, p.top + p.height - 8, INK.data, 'right');
      LOCALISATION.forEach((l, i) => {
        const y = p.y(i + 0.68);
        const x = p.x(Math.log10(times[i]));
        line(ctx, p.left, y, x, y, i === place ? INK.prob : INK.probSoft, 9);
        label(ctx, l.place, p.left, p.y(i + 0.3), i === place ? INK.text : INK.dim);
      });
    },
    [times, place],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[320px] w-full" role="img" aria-label={`Time for ${THINGS[thing].name} spread over ${gap} nanometres to lose its interference, in five surroundings`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup aria-label="Object" options={(Object.keys(THINGS) as Thing[]).map((k) => ({ value: k, label: THINGS[k].label }))} value={thing} onValueChange={setThing} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance between the two places" value={power} displayValue={gap < 1 ? `${gap} nm` : gap < 1000 ? `${fmt(gap, 0)} nm` : `${fmt(gap / 1000, 0)} µm`} min={-1} max={4} onValueChange={setPower} />
          <LabeledSlider label="Surroundings" value={place} displayValue={LOCALISATION[place].place} min={0} max={LOCALISATION.length - 1} onValueChange={setPlace} />
        </div>
        <DemoStat value={<MathText>{inWords(times[place])}</MathText>} label={`for ${THINGS[thing].name} in ${WHERE[place]}`} />
        <DemoCallout>
          {times[place] < 1e-9 ? (
            <>Gone in {inWords(times[place])}. {place === 3 ? 'Air molecules strike it and scatter differently from each place.' : 'What scatters from it differs from one place to the other.'} No one has to look: the record is there in what flew away.</>
          ) : times[place] > 1e6 ? (
            <>Hardly touched: {inWords(times[place])}. {thing === 'molecule' ? 'Large molecules have been sent through gratings in the laboratory, and still show interference.' : 'Something this small, and kept this cold and dark, could stay in superposition.'}</>
          ) : (
            <>About {inWords(times[place])}. Ten times the distance would make it a hundred times shorter.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>time until the interference has fallen by a factor e</Key>
          <Key colour={INK.data} dashed>age of the universe</Key>
        </Legend>
        <DemoNote>Rough estimates by E. Joos and H. D. Zeh, Zeitschrift für Physik B 59, 223 (1985), good to a power of ten or so. The formula holds while the two places are closer together than the wavelength of what scatters; beyond that the time stops falling, so the shortest times shown are too short.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
