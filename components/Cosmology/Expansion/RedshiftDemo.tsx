'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { LINES, makeSpectrum, matched, TARGETS } from '@/lib/cosmology/spectra';
import { distances, OURS, timeline } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, line, SMALL, Stage, type Axes } from '../shared/kit';

const T = timeline(OURS)!;
const [A, B] = [370, 960];
const AXES: Axes = { x: [A, B], y: [0, 1.75], xTicks: [400, 500, 600, 700, 800, 900], xName: 'wavelength, nanometres', yName: 'brightness', left: 14, right: 14, top: 58, bottom: 58 };
/** What the eye would see at a wavelength, nm. */
function hue(w: number): string {
  if (w < 380 || w > 750) return '#1e1b2e';
  const stops: [number, number[]][] = [[380, [70, 30, 110]], [440, [60, 70, 255]], [490, [0, 200, 230]], [520, [40, 220, 80]], [575, [250, 230, 60]], [610, [255, 150, 40]], [660, [240, 40, 40]], [750, [70, 10, 20]]];
  const i = Math.max(1, stops.findIndex((s) => s[0] >= w));
  const u = (w - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
  return `rgb(${stops[i][1].map((c, k) => Math.round(stops[i - 1][1][k] + u * (c - stops[i - 1][1][k]))).join(',')})`;
}

/** Slide the laboratory's lines until they fit the galaxy's, and read off the redshift. */
export function RedshiftDemo() {
  const [which, setWhich] = useState('2');
  const [z, setZ] = useState(0.06);
  const t = TARGETS[Number(which)];
  const spectrum = useMemo(() => makeSpectrum(t, A, B, 700), [t]);
  const fit = matched(t, z);
  const good = fit > 0.8;
  const d = distances(T, Math.max(0, z));
  return (
    <DemoFrame>
      <Stage<{ x: number; z: number }>
        label="Spectrum of the chosen object, with the lines of known elements to slide over it"
        height={(w) => clamp(w * 0.5, 300, 420)}
        pointer={{
          start: (x) => ({ x, z }),
          move: (x, _y, s, w) => {
            const p = layout(w, 400, AXES);
            // The line under the finger near 500 nm moves with it.
            setZ(clamp(s.z + ((x - s.x) / (p.right - p.left)) * ((B - A) / 500), -0.02, 0.5));
          },
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, AXES);
          c.fill(spectrum, 'rgba(251, 113, 133, 0.12)');
          c.curve(spectrum, INK.data, 1.6);
          for (let px = c.left; px < c.right; px += 2) {
            ctx.fillStyle = hue(c.atX(px));
            ctx.fillRect(px, h - 28, 2.5, 7);
          }
          let last = -99;
          LINES.forEach((l) => {
            const at = l.at * (1 + z);
            if (at > B || at < A) return;
            const x = c.X(at);
            line(ctx, x, c.top - 8, x, c.bottom, good ? INK.standard : INK.model, 1.4, [5, 3]);
            const low = x - last < 26;
            label(ctx, l.name, x, low ? 32 : 46, good ? INK.standard : INK.model, 'center', SMALL);
            last = low ? -99 : x;
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>light of the object</Key>
          <Key colour={INK.model} dashed>lines known from the laboratory, stretched 1 + z times</Key>
        </Legend>
        <OptionGroup aria-label="Object" value={which} onValueChange={(v) => { setWhich(v); setZ(0.06); }} options={TARGETS.map((q, i) => ({ value: String(i), label: q.name }))} />
        <LabeledSlider label="Redshift z" value={z} min={-0.02} max={0.5} step={0.001} displayValue={fmt(z, 3)} onValueChange={setZ} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`× ${fmt(1 + z, 3)}`} label="waves are this much longer on arrival" />
          <DemoStat value={z > 0.003 ? `${fmt(d.travel, d.travel < 1 ? 2 : 1)} bn years` : '—'} label="the light’s journey, if the shift is due to expansion" />
          <DemoStat value={`${fmt(100 * fit, 0)}%`} label="match" />
        </div>
        <Callout>
          {good ? <><strong>They fit.</strong> {t.note}{t.z > 0.01 ? ` While this light travelled, all distances in the universe grew by ${fmt(100 * z, 0)}%, and its waves with them.` : ''}</> : <>Drag sideways until the dashed lines sit on the peaks or dips of the spectrum. The pattern of the lines is the fingerprint: all wavelengths stretch by the same factor, so the gaps between the lines grow too.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Real redshifts for the first three; the spectra are drawn by a formula with some noise. Under the axis: the colours that the eye would see.</p>
      </DemoControls>
    </DemoFrame>
  );
}
