'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { M_SUN, circularOrbitPeriod, collapsedSpinPeriod, shapeInertia } from '@/lib/mechanics/rotation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp, ring } from './shared';

/**
 * The skater's law at the scale of a star: a ball the size of the Sun turning
 * once in 25 days, shrunk with its mass and angular momentum unchanged.
 * Everything comes from `collapsedSpinPeriod`; there is no simulation of the
 * collapse. The radius slider and both chart axes are logarithmic.
 */

const R0 = 7e8; // m
const DAYS = 25;
const P0 = DAYS * 86400; // s
const R_STAR = 1e4; // m
const LOG0 = Math.log10(R0);
const LOG1 = Math.log10(R_STAR);
const COLLAPSE_SECONDS = 5;

function period(seconds: number): string {
  if (seconds >= 86400) return `${sig(seconds / 86400, 3)} days`;
  if (seconds >= 3600) return `${sig(seconds / 3600, 3)} h`;
  if (seconds >= 60) return `${sig(seconds / 60, 3)} min`;
  if (seconds >= 1) return `${sig(seconds, 3)} s`;
  return `${sig(seconds * 1000, 3)} ms`;
}

const km = (metres: number) => `${sig(metres / 1000, 3)} km`;

/** 10^e as label text: canvas labels turn the caret into a superscript. */
const power = (e: number) => `10^{${e < 0 ? `−${-e}` : e}}`;

const spinAt = (radius: number) => 1 / collapsedSpinPeriod(P0, R0, radius);
const angularMomentumAt = (radius: number) => shapeInertia('solidSphere', M_SUN, radius) * 2 * Math.PI * spinAt(radius);

export function CollapsingStar() {
  const [logR, setLogR] = useState(LOG0);
  const [collapsing, setCollapsing] = useState(false);
  const phase = useRef(0);
  const [tick, setTick] = useState(0);

  const radius = 10 ** logR;
  const spin = spinAt(radius);
  // Share of the way through the collapse on the log scale, 0 to 1.
  const share = (LOG0 - logR) / (LOG0 - LOG1);

  useAnimationLoop((dt) => {
    // The turning on screen is only a cue: 0.1 to 3 turns a second, rising with the logarithm of the real rate.
    phase.current += 2 * Math.PI * dt * (0.1 * 30 ** share);
    if (collapsing) {
      const next = logR - ((LOG0 - LOG1) * dt) / COLLAPSE_SECONDS;
      setLogR(Math.max(LOG1, next));
      if (next <= LOG1) setCollapsing(false);
    }
    setTick((t) => (t + 1) % 1_000_000);
  }, true);

  const starRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const biggest = Math.min(width, height) * 0.4;
      const size = biggest * (1 - 0.88 * share);
      const glow = ctx.createRadialGradient(cx, cy, size * 0.2, cx, cy, size);
      glow.addColorStop(0, `rgb(${Math.round(255 - 90 * share)}, ${Math.round(220 - 10 * share)}, ${Math.round(140 + 115 * share)})`);
      glow.addColorStop(1, `rgb(${Math.round(251 - 160 * share)}, ${Math.round(146 - 10 * share)}, ${Math.round(60 + 190 * share)})`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, size, 0, 2 * Math.PI);
      ctx.fill();
      // Two dark spots that show the turning, seen from above the pole.
      for (const offset of [0, Math.PI]) {
        const a = phase.current + offset;
        disc(ctx, cx + 0.62 * size * Math.cos(a), cy - 0.62 * size * Math.sin(a), Math.max(2, size * 0.1), 'rgba(15, 23, 42, 0.65)');
      }
      ring(ctx, cx, cy, biggest, INK.grid, 1, [3, 6]);
      label(ctx, `radius ${km(radius)}`, cx, cy + size + 16 > height - 30 ? height - 30 : cy + size + 16, INK.text, 'center');
      label(ctx, 'size and spin on screen are not to scale', 10, height - 12, INK.dim);
    },
    [tick, radius],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const x0 = 4;
      const x1 = 9;
      const plot = makePlot(width, height, [x0 - 0.3, x1], [-7, 4], { left: 54, right: 14, top: 18, bottom: 40 });
      drawAxes(ctx, plot, [4, 5, 6, 7, 8, 9], [-6, -4, -2, 0, 2, 4], {
        xLabel: 'radius (m)',
        yLabel: 'turns per second',
        fmtX: power,
        fmtY: power,
      });
      drawCurve(ctx, plot, [[LOG1, Math.log10(spinAt(R_STAR))], [LOG0, Math.log10(spinAt(R0))]], INK.exact, 1.6, [6, 4]);
      // As fast as gravity could hold a body of this mass together.
      const limit: [number, number][] = [LOG1, LOG0].map((l) => [l, -Math.log10(circularOrbitPeriod(M_SUN, 10 ** l))]);
      drawCurve(ctx, plot, limit, INK.heat, 1.4, [2, 4]);
      label(ctx, 'flies apart', plot.x(5.6), plot.y(limit[0][1] - 1.5 * 1.6) - 14, INK.heat);
      label(ctx, 'L constant', plot.x(6.6), plot.y(Math.log10(spinAt(10 ** 6.6))) + 18, INK.exact, 'right');
      disc(ctx, plot.x(logR), plot.y(Math.log10(spin)), 6, INK.body);
    },
    [logR],
  );

  const finalSpin = spinAt(R_STAR);
  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={starRef} className="h-[300px] w-full" role="img" aria-label={`A star of radius ${km(radius)} turning ${sig(spin, 3)} times per second`} />
        <canvas
          ref={chartRef}
          className="h-[300px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Turns per second against radius on logarithmic scales: a straight line that rises a hundredfold for each tenfold shrinking"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (share > 0.999) setLogR(LOG0);
              setCollapsing(true);
            }}
            disabled={collapsing}
          >
            Collapse
          </ActionButton>
          <ActionButton onClick={() => setCollapsing(false)} disabled={!collapsing}>
            Pause
          </ActionButton>
          <ActionButton
            onClick={() => {
              setCollapsing(false);
              setLogR(LOG0);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <LabeledSlider
          label="Radius (slide right to shrink)"
          value={share}
          displayValue={km(radius)}
          min={0}
          max={1}
          step={0.005}
          onValueChange={(v) => {
            setCollapsing(false);
            setLogR(LOG0 - clamp(v, 0, 1) * (LOG0 - LOG1));
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={period(1 / spin)} label="time for one turn" />
          <DemoStat value={sig(spin, 4)} label="turns per second" />
          <DemoStat value={`${sig(shapeInertia('solidSphere', M_SUN, radius), 3)} kg·m²`} label="moment of inertia ⅖MR²" />
          <DemoStat value={`${sig(angularMomentumAt(radius), 4)} kg·m²/s`} label="angular momentum L = Iω" tone="emerald" />
        </div>
        <DemoCallout>
          A core {sig(R0 / 1000, 1)} km in radius, turning once in {DAYS} days, shrinks to a ball {km(R_STAR)} in radius. I falls by
          the square of the ratio of radii, ({fixed(R0 / R_STAR, 0)})² = {sig((R0 / R_STAR) ** 2, 2)}, so the spin rises by the
          same factor: from one turn in {DAYS} days to about {sig(finalSpin, 2)} turns every second. That is an idealised
          estimate, and it cannot be the whole story. A star of the Sun’s mass that size would begin to fly apart above roughly{' '}
          {sig(1 / circularOrbitPeriod(M_SUN, R_STAR), 2)} turns a second. Real young pulsars spin tens of times a second,
          because a real collapse sheds mass and angular momentum on the way.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>the star now</Key>
          <Key colour={INK.exact} dashed>
            constant angular momentum: turns per second ∝ 1 ÷ R²
          </Key>
          <Key colour={INK.heat} dashed>
            spin at which the equator would be in orbit, √(GM ÷ R³) ÷ 2π
          </Key>
        </Legend>
        <DemoNote>
          Computed, not simulated. The mass is the Sun’s, {sig(M_SUN, 3)} kg, all of it kept; the star is a uniform, rigid ball
          before and after; and Newton’s gravity is used for the limit, which at neutron-star densities is only roughly right.
        </DemoNote>
      </DemoControls>
    </>
  );
}
