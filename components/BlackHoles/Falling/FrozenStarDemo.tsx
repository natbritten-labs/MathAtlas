'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { blackbodyColour } from '@/lib/black-holes/disk';
import { frozenStarTrack, redshiftEfoldTime } from '@/lib/black-holes/schwarzschild';
import { sci } from '@/lib/black-holes/units';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * What a distant observer sees of a lamp dropped from rest at R = 10M. The light that arrives later
 * and later left from closer and closer to the horizon, so it is redshifted by a factor g that
 * falls exponentially, g ∝ e^(−u/4M). The lamp reddens, dims and fades but is never seen to cross.
 */

const R = 10;
const LAMP_T = 6500; // kelvin, roughly sunlight
const U_MAX = 120;
const PLAY_SECONDS = 10;

function seenColour(g: number): string {
  // Colour of a blackbody at g·T, with brightness scaled by g² (photon energy × arrival rate).
  const T = Math.max(800, LAMP_T * g);
  const c = blackbodyColour(T).map((v) => Math.max(0, v));
  const top = Math.max(...c, 1e-9);
  const b = Math.min(1, g * g);
  const enc = (v: number) => {
    const x = (v / top) * b;
    const s = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.round(255 * Math.max(0, Math.min(1, s)));
  };
  return `rgb(${enc(c[0])}, ${enc(c[1])}, ${enc(c[2])})`;
}

export function FrozenStarDemo() {
  const track = useMemo(() => frozenStarTrack(R, 600), []);
  const efold = useMemo(() => redshiftEfoldTime(track), [track]);
  const [running, setRunning] = useState(false);
  const u = useRef(0);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);

  useSimLoop(
    (dt) => {
      u.current = Math.min(U_MAX, u.current + (dt * U_MAX) / PLAY_SECONDS);
      if (u.current >= U_MAX) setRunning(false);
      redraw();
    },
    running,
    box,
  );

  // Interpolate the track at the current arrival time.
  let k = track.findIndex((s) => s.u >= u.current);
  if (k < 1) k = 1;
  const a = track[k - 1];
  const b = track[k];
  const w = b.u > a.u ? (u.current - a.u) / (b.u - a.u) : 0;
  const g = Math.exp(Math.log(a.g) + w * (Math.log(b.g) - Math.log(a.g)));
  const r = 2 + Math.exp(Math.log(a.r - 2) + w * (Math.log(b.r - 2) - Math.log(a.r - 2)));

  const ref = useCanvas(
    (ctx, width, height) => {
      const lampW = Math.min(150, width * 0.3);
      const plot = makePlot(width - lampW, height, [0, U_MAX], [-12, 0], { left: 56, right: 12, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 20, 40, 60, 80, 100, 120], [-12, -9, -6, -3, 0], {
        xLabel: 'time far away since the first signal (M)',
        yLabel: 'g, received ÷ emitted',
        fmtY: (v) => (v === 0 ? '1' : `10^{${v}}`),
      });
      drawCurve(ctx, plot, track.map((s) => [s.u, Math.log10(s.g)] as [number, number]), INK.light, 2.2);
      // The exact late-time slope e^(−u/4M), fitted through the last point.
      const last = track[track.length - 1];
      const tail: [number, number][] = [];
      for (let x = 30; x <= U_MAX; x += 2) tail.push([x, Math.log10(last.g) - ((x - last.u) / 4) * Math.LOG10E]);
      drawCurve(ctx, plot, tail, INK.exact, 1.5, [6, 4]);
      disc(ctx, plot.x(u.current), plot.y(Math.max(-12, Math.log10(g))), 5, INK.light);
      // The lamp as it would look.
      const cx = width - lampW / 2;
      const cy = height / 2 - 10;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 46);
      const colour = seenColour(g);
      glow.addColorStop(0, colour);
      glow.addColorStop(0.35, colour);
      glow.addColorStop(1, 'rgba(10,10,26,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, 'the lamp as seen', cx, cy + 62, INK.dim, 'center');
    },
    [tick, track],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[300px] w-full" role="img" aria-label={`Light from the falling lamp arriving ${fmt(u.current, 0)} M after the first signal, shifted by a factor ${sci(g)}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => (u.current >= U_MAX ? ((u.current = 0), setRunning(true)) : setRunning(!running))} onReset={() => { u.current = 0; setRunning(false); redraw(); }} />
        <LabeledSlider label="Time far away" value={u.current} displayValue={`${fmt(u.current, 1)} M`} min={0} max={U_MAX} step={0.2} onValueChange={(v) => { u.current = v; setRunning(false); redraw(); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={g > 1e-3 ? fmt(g, 3) : sci(g)} label="frequency received ÷ emitted, g" tone="amber" />
          <DemoStat value={`${fmt(LAMP_T * g, 0)} K`} label="colour temperature seen" />
          <DemoStat value={r - 2 > 1e-3 ? `${fmt(r, 3)} M` : `2 + ${sci(r - 2)} M`} label="where that light left from" tone="teal" />
          <DemoStat value={`${fmt(efold, 3)} M`} label="e-folding time of g, fitted (exact 4M)" tone="fuchsia" />
        </div>
        <DemoCallout>
          {g > 0.5 ? (
            <>The lamp is still well outside the horizon; it looks only slightly redder. Its light climbs out losing a little energy.</>
          ) : g > 1e-2 ? (
            <>
              Light arriving now left from r = {fmt(r, 3)} M and has lost most of its energy on the way out. The lamp looks deep red, and its photons arrive further and further apart.
            </>
          ) : (
            <>
              The light arriving now left from {sci(r - 2)} M above the horizon. Every 4M of waiting cuts g by another factor of e = 2.718. A real lamp sends a finite number of photons, so soon
              the last one arrives and the lamp is simply gone. It has not stopped at the horizon; only its old light is still climbing out.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.light}>g along the lamp’s fall</Key>
          <Key colour={INK.exact} dashed>
            e<sup>−u/4M</sup>
          </Key>
        </Legend>
        <DemoNote>
          A lamp at {LAMP_T} K dropped from rest at r = {R}M. g = E − √(E² − (1 − 2M/r)) with E = √(1 − 2M/R), for light sent straight out. Its brightness is shown falling as g² (each photon
          carries g times the energy and they arrive g times as often), ignoring lensing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
