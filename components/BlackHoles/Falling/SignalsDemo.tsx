'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { HORIZON, arrivalTime, etaAtProperTime, etaAtRadius, infallAt, properFallTime } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, INK, Key, Legend, disc, fmt, label, line, useCanvas } from '../shared/kit';

/**
 * A probe falling from rest sends a pulse straight out every Δτ of its own time. The pulses are
 * mapped to their arrival times far away: evenly spaced when sent, they arrive further and further
 * apart, and those sent from inside the horizon never arrive.
 */

const T_VIEW = 160;

export function SignalsDemo() {
  const [R, setR] = useState(12);
  const [dTau, setDTau] = useState(4);
  const total = properFallTime(R);
  const tauH = infallAt(R, etaAtRadius(R, HORIZON)).tau;
  const u0 = arrivalTime(R, R * (1 - 1e-9));

  const pulses: { tau: number; r: number; u: number | null }[] = [];
  for (let tau = 0; tau <= total + 1e-9 && pulses.length < 200; tau += dTau) {
    const r = infallAt(R, etaAtProperTime(R, tau)).r;
    pulses.push({ tau, r, u: r > HORIZON * (1 + 1e-12) ? arrivalTime(R, Math.min(r, R * (1 - 1e-9))) - u0 : null });
  }
  const arrived = pulses.filter((p) => p.u !== null);
  const lastOut = arrived[arrived.length - 1];
  const gaps = arrived.slice(1).map((p, i) => (p.u as number) - (arrived[i].u as number));
  const lastGap = gaps.length ? gaps[gaps.length - 1] : NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 20;
      const right = width - 20;
      const yTop = 56;
      const yBot = height - 56;
      const xTau = (t: number) => left + (t / total) * (right - left);
      const xU = (u: number) => left + (Math.min(u, T_VIEW) / T_VIEW) * (right - left);
      line(ctx, left, yTop, right, yTop, INK.axis, 1);
      line(ctx, left, yBot, right, yBot, INK.axis, 1);
      label(ctx, `the probe’s clock τ, 0 to ${fmt(total, 1)} M`, left, yTop - 30, INK.gr);
      label(ctx, `the clock far away, 0 to ${T_VIEW} M`, left, yBot + 30, INK.newton);
      // Horizon crossing on the probe's line.
      const xh = xTau(tauH);
      line(ctx, xh, yTop - 14, xh, yTop + 14, INK.horizonEdge, 2);
      label(ctx, 'horizon', xh, yTop - 18, INK.dim, xh > right - 40 ? 'right' : 'center');
      for (const p of pulses) {
        const x0 = xTau(p.tau);
        if (p.u === null) {
          disc(ctx, x0, yTop, 4, INK.data);
          continue;
        }
        const x1 = xU(p.u);
        const off = p.u > T_VIEW;
        line(ctx, x0, yTop, x1, yBot, off ? INK.lightSoft : INK.light, 1.2, off ? [3, 4] : []);
        disc(ctx, x0, yTop, 4, INK.gr);
        if (!off) disc(ctx, x1, yBot, 4, INK.light);
      }
      if (arrived.some((p) => (p.u as number) > T_VIEW)) label(ctx, 'later →', right, yBot - 12, INK.light, 'right');
    },
    [R, dTau],
  );

  const insideCount = pulses.length - arrived.length;

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[260px] w-full" role="img" aria-label={`${pulses.length} pulses sent ${fmt(dTau, 1)} M apart; ${arrived.length} ever arrive far away`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Time between pulses, by the probe’s clock" value={dTau} displayValue={`${fmt(dTau, 1)} M`} min={0.5} max={8} step={0.5} onValueChange={setDTau} />
        <LabeledSlider label="Dropped from rest at R" value={R} displayValue={`${fmt(R, 0)} M`} min={4} max={30} step={1} onValueChange={setR} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pulses.length} label="pulses sent" tone="teal" />
          <DemoStat value={arrived.length} label="ever arrive far away" tone="amber" />
          <DemoStat value={insideCount} label="sent inside: never arrive" alarming={insideCount > 0} />
          <DemoStat value={Number.isFinite(lastGap) ? `${fmt(lastGap, 1)} M` : '—'} label="gap before the last arrival" />
        </div>
        <DemoCallout>
          {lastOut ? (
            <>
              The last pulse to get out left at τ = {fmt(lastOut.tau, 1)} M, at r = {fmt(lastOut.r, 3)} M, and arrives {fmt(lastOut.u as number, 1)} M after the first. Sent {fmt(dTau, 1)} M apart, the
              pulses arrive {gaps.length ? `${fmt(gaps[0], 1)} M apart at first and ${fmt(lastGap, 1)} M apart at the end` : 'once'}.
              {insideCount > 0 && ` The ${insideCount === 1 ? 'pulse' : `${insideCount} pulses`} sent after τ = ${fmt(tauH, 1)} M, from inside the horizon, never reach anyone outside.`}
            </>
          ) : (
            <>Choose a shorter interval to send more pulses.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr} dot>
            pulse sent
          </Key>
          <Key colour={INK.light}>its arrival far away</Key>
          <Key colour={INK.data} dot>
            sent inside the horizon
          </Key>
        </Legend>
        <DemoNote>Arrival time far away of light sent straight out from r is t − r*, with the tortoise coordinate r* = r + 2M ln(r/2M − 1), measured from the arrival of the first pulse.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
