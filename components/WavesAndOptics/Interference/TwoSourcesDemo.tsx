'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fringeSpacing, twoSourceField, twoSourceIntensity } from '@/lib/waves/interference';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, fmt, label, line, paintField, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Two sources in step, seen from above, with a screen on the right. The field is the sum of two
 * circular waves; the curve on the screen is the brightness there. The spacing of the fringes is
 * measured from that curve by finding its peaks and compared with λL/d.
 */

const DEPTH = 44; // length shown, in picture units
const HALF = 16.5; // half the width of the screen
const NX = 176;
const NY = 132;

/** Peaks of the brightness on the screen, refined with a parabola through three samples. */
function screenPeaks(d: number, lambda: number, L: number, phase: number): number[] {
  const n = 3300;
  const h = (2 * HALF) / n;
  const I = Array.from({ length: n + 1 }, (_, i) => twoSourceIntensity(-HALF + i * h, L, d, lambda, phase));
  const top = Math.max(...I);
  const out: number[] = [];
  for (let i = 1; i < n; i++)
    if (I[i] > I[i - 1] && I[i] >= I[i + 1] && I[i] > 0.5 * top) {
      const den = I[i - 1] - 2 * I[i] + I[i + 1];
      const shift = den !== 0 ? (0.5 * (I[i - 1] - I[i + 1])) / den : 0;
      out.push(-HALF + (i + shift) * h);
    }
  return out;
}

export function TwoSourcesDemo() {
  const [d, setD] = useState(7);
  const [lambda, setLambda] = useState(1.6);
  const [L, setL] = useState(36);
  const [phase, setPhase] = useState(0);
  const [view, setView] = useState<'waves' | 'brightness'>('waves');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const time = useRef(0);

  useSimLoop(
    (dt) => {
      time.current = (time.current + dt * 0.8) % 1;
      if (view === 'waves') redraw();
    },
    running,
    box,
  );

  const peaks = useMemo(() => screenPeaks(d, lambda, L, phase), [d, lambda, L, phase]);
  // The two gaps on either side of the brightest place near the middle.
  const measured = useMemo(() => {
    if (peaks.length < 2) return NaN;
    const mid = peaks.reduce((best, p, i) => (Math.abs(p) < Math.abs(peaks[best]) ? i : best), 0);
    const gaps: number[] = [];
    if (mid > 0) gaps.push(peaks[mid] - peaks[mid - 1]);
    if (mid < peaks.length - 1) gaps.push(peaks[mid + 1] - peaks[mid]);
    return gaps.reduce((s, g) => s + g, 0) / gaps.length;
  }, [peaks]);
  const predicted = fringeSpacing(lambda, L, d);

  const ref = useCanvas(
    (ctx, width, height) => {
      const gutter = 74; // room for the brightness curve
      const w = width - gutter;
      const X = (y: number) => (y / DEPTH) * w;
      const Y = (x: number) => height / 2 - (x / HALF) * (height / 2);
      const field = new Float32Array(NX * NY);
      for (let j = 0; j < NY; j++) {
        const x = HALF - ((j + 0.5) / NY) * 2 * HALF;
        for (let i = 0; i < NX; i++) {
          const y = ((i + 0.5) / NX) * DEPTH;
          field[j * NX + i] = view === 'waves' ? twoSourceField(x, y, d, lambda, time.current, phase) * Math.sqrt(y + 3) : twoSourceIntensity(x, y, d, lambda, phase) * (y + 3);
        }
      }
      paintField(ctx, field, NX, NY, { x: 0, y: 0, w, h: height }, view === 'waves' ? 2.2 : 4.2, undefined, view === 'waves' ? 'signed' : 'magnitude');
      ctx.fillStyle = INK.background;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(X(L), 0, w - X(L), height);
      ctx.globalAlpha = 1;
      ctx.fillRect(w, 0, gutter, height);
      for (const s of [1, -1]) disc(ctx, 4, Y((s * d) / 2), 5, INK.drive);
      line(ctx, X(L), 0, X(L), height, INK.matter, 3);
      // Brightness on the screen, drawn sideways.
      const top = (4 / L) * 1.02;
      const pts: [number, number][] = [];
      for (let j = 0; j <= 400; j++) {
        const x = -HALF + (2 * HALF * j) / 400;
        pts.push([X(L) + 4 + (twoSourceIntensity(x, L, d, lambda, phase) / top) * 58, Y(x)]);
      }
      polyline(ctx, pts, INK.measured, 2);
      for (const p of peaks) line(ctx, X(L) - 8, Y(p), X(L) + 2, Y(p), INK.measured, 2);
      label(ctx, 'screen', X(L) - 6, height - 10, INK.matter, 'right');
      label(ctx, 'brightness', X(L) + 8, 12, INK.measured);
    },
    [tick, d, lambda, L, phase, view, peaks],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[290px] w-full sm:h-[380px]" role="img" aria-label="Circular waves from two sources overlapping, with the brightness on a screen to the right" />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'waves', label: 'Moving waves' },
            { value: 'brightness', label: 'Average brightness' },
          ]}
          value={view}
          onValueChange={setView}
          aria-label="What to show"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance between the sources, d" value={d} displayValue={fmt(d, 1)} min={2} max={14} step={0.1} onValueChange={setD} />
          <LabeledSlider label="Wavelength, λ" value={lambda} displayValue={fmt(lambda, 2)} min={0.8} max={3} step={0.02} onValueChange={setLambda} />
          <LabeledSlider label="Distance to the screen, L" value={L} displayValue={fmt(L, 0)} min={12} max={40} step={1} onValueChange={setL} />
          <LabeledSlider label="Second source lags by" value={phase} displayValue={`${fmt(phase / (2 * Math.PI), 2)} cycles`} min={0} max={2 * Math.PI} step={Math.PI / 50} onValueChange={setPhase} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(measured, 2)} label="fringe spacing, measured on the screen" tone="amber" />
          <DemoStat value={fmt(predicted, 2)} label="predicted: λL/d" tone="teal" />
        </div>
        <DemoCallout>
          {phase > 0.3 && phase < 6 ? (
            <>Delaying one source by {fmt(phase / (2 * Math.PI), 2)} of a cycle slides every fringe sideways and leaves the spacing alone. At half a cycle the middle goes dark.</>
          ) : Number.isFinite(measured) && Math.abs(measured / predicted - 1) < 0.06 ? (
            <>
              Along the dark lines crest always meets trough. The measured spacing, {fmt(measured, 2)}, is close to λL/d = {fmt(predicted, 2)}. Bring the sources together and the fringes spread apart.
            </>
          ) : (
            <>
              {Number.isFinite(measured) ? 'The measured spacing and λL/d disagree here' : 'Fewer than two fringes fit on this screen'}: the formula assumes small angles, with fringes narrow next to L. Shorten the wavelength or widen d, and it
              settles down.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.drive} dot>
            sources (or slits)
          </Key>
          <Key colour={INK.measured}>brightness on the screen, and its peaks</Key>
        </Legend>
        <DemoNote>
          Two circular waves with height falling as 1/√r, added exactly at every point; the picture evens out the fading so distant waves stay visible. Lengths share one arbitrary unit. With real light the same
          formula gives, for green light of 550 nm, slits 0.2 mm apart and a screen 1 m away, fringes {fmt(fringeSpacing(550e-9, 1, 0.2e-3) * 1000, 2)} mm apart.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
