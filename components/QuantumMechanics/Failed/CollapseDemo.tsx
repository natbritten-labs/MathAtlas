'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { collapseTime, collapsingRadius, orbitWavelength, turnsMade } from '@/lib/quantum-mechanics/classical-atom';
import { BOHR } from '@/lib/quantum-mechanics/units';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, makePlot, sci, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** A classical electron spiralling into a proton as it radiates its energy away. */

const PLAY_SECONDS = 9;
/** Turns drawn on the picture for the whole fall. */
const DRAWN = 14;

export function CollapseDemo() {
  const [start, setStart] = useState(1);
  const [running, setRunning] = useState(false);
  const share = useRef(0.55);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const r0 = start * BOHR;
  const T = collapseTime(r0);
  const allTurns = turnsMade(r0, 0);

  useSimLoop(
    (dt) => {
      share.current = Math.min(1, share.current + dt / PLAY_SECONDS);
      if (share.current >= 1) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  const s = share.current;
  const r = collapsingRadius(r0, s * T);
  const turns = turnsMade(r0, r);
  const perDrawn = allTurns / DRAWN;
  const wavelength = orbitWavelength(Math.max(r, 1e-6));

  const ref = useCanvas(
    (ctx, width, height) => {
      const stacked = width < 560;
      const aw = stacked ? width : width * 0.45;
      const ah = stacked ? height * 0.52 : height;
      const cx = aw / 2;
      const cy = ah / 2;
      const scale = (Math.min(aw, ah) / 2 - 18) / r0;
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, r0 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      // The path so far, one drawn turn standing for thousands.
      ctx.strokeStyle = INK.classical;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const angleAt = (rad: number) => (2 * Math.PI * turnsMade(r0, rad)) / perDrawn;
      const n = 900;
      for (let i = 0; i <= n; i++) {
        const rad = r0 - ((r0 - r) * i) / n;
        const a = angleAt(rad);
        const x = cx + rad * scale * Math.cos(a);
        const y = cy - rad * scale * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const a = angleAt(r);
      disc(ctx, cx, cy, 5, INK.data);
      disc(ctx, cx + r * scale * Math.cos(a), cy - r * scale * Math.sin(a), 5, INK.classical);
      label(ctx, 'proton', cx + 9, cy + 12, INK.dim);
      const plot = makePlot(stacked ? width : width - aw, stacked ? height - ah : height, [0, T / 1000], [0, r0 * 1.08], { left: 66, right: 22, top: 14, bottom: 42 });
      ctx.save();
      ctx.translate(stacked ? 0 : aw, stacked ? ah : 0);
      const nice = [0, 0.25, 0.5, 0.75, 1];
      drawAxes(ctx, plot, nice.map((v) => (v * T) / 1000), nice.map((v) => v * r0), {
        xLabel: 'time (picoseconds)',
        yLabel: 'radius (nm)',
        fmtX: (v) => (T > 1e6 ? sci(v, 0) : fmt(v, T < 1e5 ? 1 : 0)),
        fmtY: (v) => fmt(v, 3),
      });
      drawCurve(ctx, plot, Array.from({ length: 201 }, (_, i) => [(i / 200) * (T / 1000), collapsingRadius(r0, (i / 200) * T)]), INK.classical, 2);
      disc(ctx, plot.x((s * T) / 1000), plot.y(r), 5, INK.classical);
      ctx.restore();
    },
    [tick, start],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[460px] w-full sm:h-[320px]" role="img" aria-label={`An electron on a shrinking orbit, now ${fmt(r, 4)} nanometres from the proton`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons
          running={running}
          onToggle={() => {
            if (s >= 1) share.current = 0;
            setRunning(!running);
          }}
          onReset={() => {
            share.current = 0;
            setRunning(false);
            redraw();
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Moment in the fall" value={s} displayValue={`${fmt((s * T) / 1000, 2)} ps`} min={0} max={1} step={0.001} onValueChange={(v) => { share.current = v; setRunning(false); redraw(); }} />
          <LabeledSlider label="Starting radius" value={start} displayValue={`${fmt(r0, 3)} nm`} min={0.5} max={6} step={0.1} onValueChange={setStart} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sci(T * 1e-15, 1)} s`} label="until it hits the proton" tone="orange" />
          <DemoStat value={`${fmt(r, 4)} nm`} label="radius now" />
          <DemoStat value={sci(turns, 1)} label="turns so far" />
          <DemoStat value={r > 1e-5 ? `${wavelength < 0.1 ? sci(wavelength, 1) : fmt(wavelength, 1)} nm` : '→ 0'} label="wavelength it gives out now" tone="amber" />
        </div>
        <DemoCallout>
          {s >= 1 ? (
            <>It is over. A classical hydrogen atom of this size lasts {sci(T * 1e-15, 1)} seconds. Real ones have lasted since the first few hundred thousand years after the Big Bang.</>
          ) : start > 2 ? (
            <>Starting further out buys time, as the cube of the radius, but the end is the same, and it always comes in a rush: half the time is spent losing the first fifth of the radius.</>
          ) : (
            <>
              Every turn the electron makes, it radiates. At this moment the light has a wavelength of {wavelength < 0.1 ? sci(wavelength, 1) : fmt(wavelength, 1)} nm, and it is sliding shorter all the
              time. A gas of such atoms would give out a smear of every wavelength, then vanish.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.classical}>the electron, by classical physics</Key>
          <Key colour={INK.data} dot>proton</Key>
          <Key colour={INK.muted} dashed>starting orbit</Key>
        </Legend>
        <DemoNote>
          Larmor’s formula for the light of an accelerating charge, on orbits that stay nearly circular: r³ falls at a steady rate. The electron makes {sci(allTurns, 1)} turns in all, so each turn drawn stands
          for about {sci(perDrawn, 0)}. Relativity, which matters only at the very end, is left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
