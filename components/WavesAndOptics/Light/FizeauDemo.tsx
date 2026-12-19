'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fizeauSpeed, fizeauTransmission } from '@/lib/waves/light';
import { SPEED_OF_LIGHT } from '@/lib/waves/data/speed-of-light';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Fizeau's experiment of 1849. Light leaves through a gap in a spinning toothed wheel, goes to a mirror
 * 8.6 km away and comes back. If a tooth has moved into the way, the light is blocked. The reader
 * speeds the wheel up until the light goes out, and so measures the speed of light.
 */

const TEETH = 720;
const DISTANCE = 8633; // m, Suresnes to Montmartre
const DRAWN = 24; // teeth drawn, for a wheel that can be seen

export function FizeauDemo() {
  const [revs, setRevs] = useState(5);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const phase = useRef(0);
  useSimLoop(
    (dt) => {
      phase.current = (phase.current + dt * 0.12) % 1; // one round trip of the light, slowed
      redraw();
    },
    running,
    box,
  );
  const T = fizeauTransmission(TEETH, revs, DISTANCE, SPEED_OF_LIGHT);
  const trip = (2 * DISTANCE) / SPEED_OF_LIGHT;
  const turn = revs * trip * TEETH; // tooth periods the wheel turns during a round trip
  const guess = fizeauSpeed(TEETH, revs, DISTANCE);

  const ref = useCanvas(
    (ctx, width, height) => {
      const cy = 112;
      const wheelX = Math.max(66, width * 0.2);
      const R = 52;
      const mirrorX = width - 26;
      // The beam grazes the top of the wheel, through the gap there.
      const beamY = cy - R + 4;
      const p = phase.current;
      const angle = (turn * p * 2 * Math.PI) / DRAWN;
      ctx.save();
      ctx.translate(wheelX, cy);
      ctx.rotate(angle);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      for (let k = 0; k < DRAWN; k++) {
        // A gap is centred on the top of the wheel when the light leaves.
        const a0 = -Math.PI / 2 + ((k + 0.25) * 2 * Math.PI) / DRAWN;
        const a1 = -Math.PI / 2 + ((k + 0.75) * 2 * Math.PI) / DRAWN;
        ctx.arc(0, 0, R, a0, a1);
        ctx.arc(0, 0, R - 11, a1, a1 + (0.5 * 2 * Math.PI) / DRAWN);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      disc(ctx, wheelX, cy, 5, INK.background);
      line(ctx, mirrorX, beamY - 24, mirrorX, beamY + 24, INK.other, 5);
      label(ctx, 'mirror, 8.6 km away', mirrorX, beamY + 38, INK.other, 'right');
      // The flash: out for the first half of the trip, back for the second.
      const x = p < 0.5 ? wheelX + (mirrorX - wheelX) * 2 * p : mirrorX - (mirrorX - wheelX) * (2 * p - 1);
      line(ctx, wheelX, beamY, mirrorX, beamY, 'rgba(251, 191, 36, 0.2)', 2);
      disc(ctx, x, beamY, 5, INK.measured);
      label(ctx, p < 0.5 ? 'flash →' : '← flash', x, beamY - 14, INK.measured, 'center');
      // What the eye sees.
      ctx.globalAlpha = 1;
      disc(ctx, 24, 24, 12, `rgba(251, 191, 36, ${0.04 + 0.96 * T})`);
      ctx.strokeStyle = INK.matter;
      ctx.lineWidth = 1;
      ctx.stroke();
      label(ctx, 'what you see', 42, 24, INK.measured);
      const plot = makePlot(width, height, [0, 55], [0, 1.05], { left: 44, right: 16, top: 208, bottom: 40 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50], [0, 0.5, 1], { xLabel: 'turns a second', fmtY: (v) => `${Math.round(v * 100)}%` });
      const pts: [number, number][] = [];
      for (let f = 0; f <= 55; f += 0.1) pts.push([f, fizeauTransmission(TEETH, f, DISTANCE, SPEED_OF_LIGHT)]);
      drawCurve(ctx, plot, pts, INK.measured, 2);
      disc(ctx, plot.x(revs), plot.y(T), 6, INK.wave);
      label(ctx, 'light that gets back through', plot.left, 194, INK.measured);
    },
    [tick, revs],
  );

  const dark = T < 0.03;
  const order = Math.round(turn * 2); // odd at eclipses
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[390px] w-full" role="img" aria-label={`A toothed wheel turning ${fmt(revs, 1)} times a second; ${fmt(T * 100, 0)} per cent of the returning light gets through`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => setRevs(12.6)}>Fizeau’s own reading, 12.6</ActionButton>
        </div>
        <LabeledSlider label="Speed of the wheel" value={revs} displayValue={`${fmt(revs, 2)} turns/s`} min={0} max={55} step={0.02} onValueChange={setRevs} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(T * 100, 0)}%`} label="of the light gets back" tone="amber" />
          <DemoStat value={`${fmt(trip * 1e6, 1)} µs`} label="true time for the round trip" />
          <DemoStat value={revs > 0 && revs < 20 ? `${Math.round(guess / 1000).toLocaleString('en-US')} km/s` : '—'} label="c = 4NfL, if this is the first dark speed" tone="teal" />
        </div>
        <DemoCallout>
          {dark && order === 1 ? (
            <>
              Dark. In the {fmt(trip * 1e6, 1)} millionths of a second that the light was away, a tooth moved exactly into the place of the gap. So the light travelled 2 × {DISTANCE.toLocaleString('en-US')} m while the wheel turned by 1/{2 * TEETH} of a turn: {Math.round(guess / 1000).toLocaleString('en-US')} km/s.
            </>
          ) : dark ? (
            <>Dark again. A tooth is in the way again: during the trip the wheel has moved {fmt(order / 2, 1)} times the distance from one tooth to the next. An eclipse at {order} times the speed of the first is a check on the method.</>
          ) : revs > 18 && T > 0.97 ? (
            <>Bright again: the next gap has arrived just in time.</>
          ) : Math.abs(revs - 12.6) < 0.05 ? (
            <>Fizeau judged the light to vanish at 12.6 turns a second, which gives {Math.round(guess / 1000).toLocaleString('en-US')} km/s, about 4.5% too high. The true first eclipse is at {fmt(SPEED_OF_LIGHT / (4 * TEETH * DISTANCE), 2)}. Judging the exact moment of darkness by eye was hard. The average of his 28 observations came out at about 315,000.</>
          ) : (
            <>Speed the wheel up slowly until the light goes out, and read off the speed of light.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>returning light</Key>
          <Key colour={INK.wave} dot>
            your wheel
          </Key>
        </Legend>
        <DemoNote>
          Wheel of {TEETH} teeth with gaps as wide as the teeth, and a path of {DISTANCE.toLocaleString('en-US')} m, as Fizeau reported in 1849 between Suresnes and Montmartre. The wheel drawn has {DRAWN} teeth and turns, during one slowed round trip of the flash,
          through the true number of tooth widths.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
