'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  breitWigner,
  fullWidthHalfMaximum,
  lifetimeSeconds,
  poleOffset,
  propagatorDenominator,
  propagatorInTime,
  propagatorInTimeNumeric,
  propagatorPoles,
  propagatorResidues,
  survivalAmplitude,
  unstablePole,
  type Prescription,
} from '@/lib/qft/propagators';
import { cabs, cabs2 } from '@/lib/qft/complex';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, niceTicks, sig, verticalMarker } from '../Vacuum/plot';
import { MARGIN, arrow } from './shared';

/**
 * The propagator in energy. Its real and imaginary parts at fixed momentum,
 * the poles in the complex energy plane with three ways of passing them and
 * the propagator in time that each gives (by numerical Fourier transform,
 * checked against the residues), and what happens to the pole of a particle
 * that decays.
 */

const MASS = 1;
const E_RANGE = 3.5;
const T_MAX = 14;
const STRIP = 70;
const LINE_HALF_WINDOW = 0.1;
const DECAY_T_MAX = 120;

type Resonance = 'z' | 'jpsi' | 'custom';

const RESONANCES: Record<Exclude<Resonance, 'custom'>, { name: string; massMeV: number; widthMeV: number }> = {
  z: { name: 'Z boson', massMeV: 91187.6, widthMeV: 2495.2 },
  jpsi: { name: 'J/ψ', massMeV: 3096.9, widthMeV: 0.0926 },
};

const PRESCRIPTION_TEXT: Record<Prescription, string> = {
  feynman:
    'Feynman: the positive-energy pole is pushed below the axis and the negative-energy pole above it. For t > 0 only e^(−iωt) survives, for t < 0 only e^(+iωt): positive frequencies travel forward in time, negative frequencies backward. Read the backward-moving negative-energy part as an antiparticle moving forward.',
  retarded:
    'Retarded: both poles sit below the axis, so closing the contour above for t < 0 encloses nothing and the answer is exactly zero. This is cause before effect: the response of the oscillator to a kick at t = 0, a sine wave that starts at the kick.',
  advanced:
    'Advanced: both poles sit above the axis and the propagator vanishes for t > 0. It is the time-reverse of the retarded one, the wave that converges on a kick instead of leaving it.',
};

function energyText(mev: number): string {
  if (mev >= 1000) return `${sig(mev / 1000, 6)} GeV`;
  if (mev >= 1) return `${sig(mev, 5)} MeV`;
  return `${sig(mev * 1000, 3)} keV`;
}

export function ThePole() {
  const [p, setP] = useState(0.75);
  const [eps, setEps] = useState(0.25);
  const [prescription, setPrescription] = useState<Prescription>('feynman');
  const [resonance, setResonance] = useState<Resonance>('z');
  const [customRatio, setCustomRatio] = useState(0.02);

  const omega = Math.sqrt(p * p + MASS * MASS);
  const offset = poleOffset(omega, eps);

  /* -------- panel 1: real and imaginary parts against energy -------- */
  const spectrum = useMemo(() => {
    const xs: number[] = [];
    for (let i = 0; i <= 500; i++) xs.push(-E_RANGE + (2 * E_RANGE * i) / 500);
    // Extra points across each spike, whose width is ε/ω.
    for (const centre of [-omega, omega]) {
      for (let k = -60; k <= 60; k++) xs.push(centre + (k * eps) / (12 * omega));
    }
    xs.sort((a, b) => a - b);
    return xs.map((E) => ({ E, value: propagatorDenominator(E, omega, eps) }));
  }, [omega, eps]);

  const spectrumRef = useCanvas(
    (ctx, width, height) => {
      const top = 1.15 / eps;
      const plot = makePlot(width, height, [-E_RANGE, E_RANGE], [-top, top], MARGIN);
      drawAxes(ctx, plot, [-3, -2, -1, 0, 1, 2, 3], niceTicks(-top, top, 4), {
        xLabel: 'energy E',
        yLabel: '1/(E² − ω² + iε)',
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: (v) => sig(v, 2),
      });
      verticalMarker(ctx, plot, omega, INK.particle);
      verticalMarker(ctx, plot, -omega, INK.antiparticle);
      drawCurve(ctx, plot, spectrum.map((s) => [s.E, s.value.re] as [number, number]), INK.text, 1.75);
      drawCurve(ctx, plot, spectrum.map((s) => [s.E, s.value.im] as [number, number]), INK.accent, 2);
      label(ctx, 'real part', plot.left + 2, plot.top - 13, INK.text);
      label(ctx, 'imaginary part', plot.left + plot.width - 4, plot.top - 13, INK.accent, 'right');
      label(ctx, 'E = +ω', plot.x(omega) + 5, plot.top + 12, INK.particle);
      label(ctx, 'E = −ω', plot.x(-omega) - 5, plot.top + 12, INK.antiparticle, 'right');
    },
    [spectrum, omega, eps],
  );

  /* -------- panel 2: the complex energy plane -------- */
  const poles = useMemo(() => propagatorPoles(prescription, omega, eps), [prescription, omega, eps]);
  const planeRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-E_RANGE, E_RANGE], [-1, 1], { left: 16, right: 16, top: 26, bottom: 16 });
      const axisY = plot.y(0);
      // Not to scale vertically: a pole's displayed depth grows with its true offset but never vanishes.
      const depth = (im: number) => Math.sign(im) * (0.2 + 0.45 * Math.min(1, Math.abs(im) / 0.5));
      const radiusX = plot.width / 2 - 6;
      const radiusY = plot.height / 2 - 8;
      const arc = (below: boolean, colour: string) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(plot.x(0), axisY, radiusX, radiusY, 0, 0, Math.PI, !below);
        ctx.stroke();
        ctx.restore();
      };
      arc(true, INK.dim);
      arc(false, INK.dim);
      const inside = (below: boolean) =>
        poles
          .map((pole, i) => (pole.im < 0 === below ? (i === 0 ? '+ω' : '−ω') : null))
          .filter(Boolean)
          .join(' and ') || 'no pole';
      label(ctx, `t < 0: close above, enclosing ${inside(false)}`, plot.x(0), plot.top + 14, INK.dim, 'center');
      label(ctx, `t > 0: close below, enclosing ${inside(true)}`, plot.x(0), plot.top + plot.height - 12, INK.dim, 'center');
      // The contour: the real axis, left to right.
      arrow(ctx, plot.left, axisY, plot.left + plot.width, axisY, INK.text, 2);
      arrow(ctx, plot.left, axisY, plot.x(0), axisY, INK.text, 2);
      label(ctx, 'Re E', plot.left + plot.width - 4, axisY - 12, INK.text, 'right');
      poles.forEach((pole, i) => {
        const colour = i === 0 ? INK.particle : INK.antiparticle;
        const px = plot.x(pole.re);
        const py = plot.y(depth(pole.im));
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(px, axisY);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 6, py - 6);
        ctx.lineTo(px + 6, py + 6);
        ctx.moveTo(px + 6, py - 6);
        ctx.lineTo(px - 6, py + 6);
        ctx.stroke();
        label(
          ctx,
          `${i === 0 ? '+' : '−'}${fixed(Math.abs(pole.re), 2)} ${pole.im < 0 ? '−' : '+'} ${sig(Math.abs(pole.im), 2)}i`,
          px,
          py + (pole.im < 0 ? 16 : -16),
          colour,
          'center',
        );
      });
      label(ctx, 'complex energy plane', plot.left + 2, plot.top - 13, INK.text);
      label(ctx, 'integrate along the real axis', plot.left + plot.width - 2, plot.top - 13, INK.dim, 'right');
    },
    [poles],
  );

  /* -------- panel 3: the propagator in time -------- */
  const numeric = useMemo(() => propagatorInTimeNumeric(prescription, omega, eps, T_MAX), [prescription, omega, eps]);
  const exactCurve = useMemo(() => {
    const pts: { t: number; re: number; im: number }[] = [];
    for (let i = -420; i <= 420; i++) {
      if (i === 0) {
        // Either side of the kick, so a jump is drawn as a jump.
        for (const t of [-1e-6, 1e-6]) pts.push({ t, ...propagatorInTime(prescription, t, omega, eps) });
        continue;
      }
      const t = (T_MAX * i) / 420;
      pts.push({ t, ...propagatorInTime(prescription, t, omega, eps) });
    }
    return pts;
  }, [prescription, omega, eps]);
  const worstGap = useMemo(() => {
    let worst = 0;
    for (let i = 0; i < numeric.t.length; i++) {
      if (Math.abs(numeric.t[i]) < 1e-9) continue;
      const exact = propagatorInTime(prescription, numeric.t[i], omega, eps);
      worst = Math.max(worst, Math.hypot(numeric.re[i] - exact.re, numeric.im[i] - exact.im));
    }
    return worst;
  }, [numeric, prescription, omega, eps]);
  const support = useMemo(() => {
    const later = propagatorResidues(prescription, 1, omega, eps);
    const earlier = propagatorResidues(prescription, -1, omega, eps);
    return {
      positive: [cabs(earlier.positive) > 0, cabs(later.positive) > 0],
      negative: [cabs(earlier.negative) > 0, cabs(later.negative) > 0],
    };
  }, [prescription, omega, eps]);

  const timeRef = useCanvas(
    (ctx, width, height) => {
      const top = (prescription === 'feynman' ? 0.62 : 1.2) / omega;
      const plot = makePlot(width, height, [-T_MAX, T_MAX], [-top, top], MARGIN);
      drawAxes(ctx, plot, [-12, -8, -4, 0, 4, 8, 12], niceTicks(-top, top, 4), {
        xLabel: 'time t',
        yLabel: 'propagator D(t)',
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: (v) => fixed(v, 2),
      });
      // Which pole contributes on which side of t = 0.
      const band = (row: number, colour: string, sides: boolean[]) => {
        ctx.fillStyle = colour;
        const y = plot.top + 5 + 9 * row;
        if (sides[0]) ctx.fillRect(plot.left, y, plot.x(0) - plot.left, 6);
        if (sides[1]) ctx.fillRect(plot.x(0), y, plot.left + plot.width - plot.x(0), 6);
      };
      band(0, INK.particle, support.positive);
      band(1, INK.antiparticle, support.negative);
      verticalMarker(ctx, plot, 0, INK.axis, [2, 3]);
      drawCurve(ctx, plot, exactCurve.map((q) => [q.t, q.re] as [number, number]), INK.exact, 2);
      drawCurve(ctx, plot, exactCurve.map((q) => [q.t, q.im] as [number, number]), INK.exact, 1.5, [5, 4]);
      const stride = Math.max(1, Math.round(numeric.t.length / 90));
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (let i = Math.floor(stride / 2); i < numeric.t.length; i += stride) {
        const px = plot.x(numeric.t[i]);
        disc(ctx, px, plot.y(numeric.re[i]), 2.5, INK.sampled);
        ctx.strokeStyle = INK.sampled;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(px, plot.y(numeric.im[i]), 2.75, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      label(ctx, 'amber bar: e^(−iωt) part', plot.left + 2, plot.top - 13, INK.particle);
      label(ctx, 'sky bar: e^(+iωt) part', plot.left + plot.width - 4, plot.top - 13, INK.antiparticle, 'right');
    },
    [numeric, exactCurve, support, prescription, omega],
  );

  /* -------- panel 4: an unstable particle -------- */
  const preset = resonance === 'custom' ? null : RESONANCES[resonance];
  const ratio = preset ? preset.widthMeV / preset.massMeV : customRatio;
  const lineShape = useMemo(() => {
    const xs: number[] = [];
    for (let i = 0; i <= 400; i++) xs.push(1 - LINE_HALF_WINDOW + (2 * LINE_HALF_WINDOW * i) / 400);
    for (let k = -80; k <= 80; k++) xs.push(1 + (k * ratio) / 10);
    xs.sort((a, b) => a - b);
    return xs.map((E) => [E, breitWigner(E, 1, ratio)] as [number, number]);
  }, [ratio]);
  const measuredWidth = useMemo(
    () => fullWidthHalfMaximum((E) => breitWigner(E, 1, ratio), 1 - 6 * ratio, 1 + 6 * ratio),
    [ratio],
  );
  const pole = unstablePole(1, ratio);
  const lifetime = 1 / ratio;

  const lineRef = useCanvas(
    (ctx, width, height) => {
      const lo = 1 - LINE_HALF_WINDOW;
      const hi = 1 + LINE_HALF_WINDOW;
      const plot = makePlot(width, height, [lo, hi], [0, 1.18], { ...MARGIN, bottom: MARGIN.bottom + STRIP });
      drawAxes(ctx, plot, [], [0, 0.5, 1], { yLabel: '|propagator|², peak = 1' });
      const base = plot.top + plot.height;
      const ticks = [0.92, 0.96, 1, 1.04, 1.08];
      for (const tick of ticks) label(ctx, tick.toFixed(2), plot.x(tick), base + STRIP + 12, INK.dim, 'center');
      label(ctx, 'energy E, in units of the mass M', plot.left + plot.width / 2, base + STRIP + 29, INK.text, 'center');
      drawCurve(ctx, plot, lineShape, INK.exact, 2);
      // Half-maximum bar, from the numerically measured width.
      const a = plot.x(pole.re - measuredWidth / 2);
      const b = plot.x(pole.re + measuredWidth / 2);
      ctx.strokeStyle = INK.sampled;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a, plot.y(0.5));
      ctx.lineTo(b, plot.y(0.5));
      ctx.stroke();
      label(ctx, 'line shape', plot.left + 2, plot.top - 13, INK.exact);
      label(ctx, 'bar: width at half height', plot.left + plot.width - 4, plot.top - 13, INK.sampled, 'right');
      // The strip of complex plane under the axis, drawn to the same scale as the axis.
      const scale = plot.width / (hi - lo);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(plot.left, base, plot.width, STRIP);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, base, plot.width, STRIP);
      ctx.clip();
      const px = plot.x(pole.re);
      const py = base - pole.im * scale;
      ctx.strokeStyle = INK.vertex;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(a, base);
      ctx.lineTo(px, py);
      ctx.lineTo(b, base);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 5, py - 5);
      ctx.lineTo(px + 5, py + 5);
      ctx.moveTo(px + 5, py - 5);
      ctx.lineTo(px - 5, py + 5);
      ctx.stroke();
      ctx.restore();
      label(ctx, 'below the real axis: the pole, Γ/2 down', plot.left + 5, base + STRIP - 10, INK.vertex);
    },
    [lineShape, measuredWidth, pole.re, pole.im],
  );

  const decayRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, DECAY_T_MAX], [-1.1, 1.1], MARGIN);
      drawAxes(ctx, plot, [0, 30, 60, 90, 120], [-1, -0.5, 0, 0.5, 1], {
        xLabel: 'time t, in units of 1/M',
        yLabel: 'amplitude and probability',
        fmtY: (v) => String(v).replace('-', '−'),
      });
      const wave: [number, number][] = [];
      const probability: [number, number][] = [];
      for (let i = 0; i <= 1200; i++) {
        const t = (DECAY_T_MAX * i) / 1200;
        const amplitude = survivalAmplitude(t, 1, ratio);
        wave.push([t, amplitude.re]);
        probability.push([t, cabs2(amplitude)]);
      }
      drawCurve(ctx, plot, wave, 'rgba(251, 191, 36, 0.7)', 1.25);
      drawCurve(ctx, plot, probability, INK.exact, 2.25);
      if (lifetime <= DECAY_T_MAX) {
        verticalMarker(ctx, plot, lifetime, INK.ir);
        label(ctx, 'lifetime 1/Γ', plot.x(lifetime) + 5, plot.top + plot.height - 12, INK.ir);
      } else {
        label(ctx, `lifetime 1/Γ = ${sig(lifetime, 3)}/M, far off this chart`, plot.left + plot.width - 6, plot.top + plot.height - 12, INK.ir, 'right');
      }
      label(ctx, 'probability e^(−Γt)', plot.left + 2, plot.top - 13, INK.exact);
      label(ctx, 'Re of the amplitude', plot.left + plot.width - 4, plot.top - 13, INK.particle, 'right');
    },
    [ratio, lifetime],
  );

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={spectrumRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`Real and imaginary parts of the propagator against energy at momentum ${p.toFixed(2)}. The imaginary part has spikes at energy plus and minus ${fixed(omega, 3)}, of height ${sig(1 / eps, 3)}.`}
        />
        <canvas
          ref={planeRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`The complex energy plane with the ${prescription} prescription: poles at ${fixed(poles[0].re, 2)} and ${fixed(poles[1].re, 2)}, displaced from the real axis by ${sig(offset, 2)}.`}
        />
        <canvas
          ref={timeRef}
          className="h-[260px] w-full lg:col-span-2"
          role="img"
          aria-label={`The ${prescription} propagator in time, computed by numerical Fourier transform and by residues; they differ by at most ${sig(worstGap, 2)}.`}
        />
        <canvas
          ref={lineRef}
          className="h-[310px] w-full"
          role="img"
          aria-label={`Breit–Wigner line shape of a particle whose width is ${sig(ratio, 3)} of its mass, with the pole drawn below the real axis under the peak.`}
        />
        <canvas
          ref={decayRef}
          className="h-[310px] w-full"
          role="img"
          aria-label={`Survival probability of the unstable particle against time, falling as e to the minus gamma t with lifetime ${sig(lifetime, 3)} in units of one over the mass.`}
        />
      </div>

      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Momentum p (mass m = 1)"
            value={p}
            displayValue={`p = ${p.toFixed(2)}, ω = √(p² + m²) = ${fixed(omega, 3)}`}
            min={0}
            max={2}
            step={0.05}
            onValueChange={setP}
          />
          <LabeledSlider
            label="The small imaginary part ε"
            value={eps}
            displayValue={`ε = ${eps.toFixed(2)}`}
            min={0.02}
            max={1}
            step={0.01}
            onValueChange={setEps}
          />
        </div>
        <OptionGroup
          aria-label="How the contour passes the poles"
          value={prescription}
          onValueChange={setPrescription}
          options={[
            { value: 'feynman', label: 'Feynman' },
            { value: 'retarded', label: 'Retarded' },
            { value: 'advanced', label: 'Advanced' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`±${fixed(omega, 3)}`} label="on the mass shell: E = ±√(p² + m²)" />
          <DemoStat value={sig(eps / omega, 2)} label="width of each spike in energy, ε/ω" tone="violet" />
          <DemoStat value={sig(offset, 2)} label="distance of each pole from the real axis, ε/(2ω)" />
          <DemoStat
            value={sig(worstGap, 2)}
            label={`largest gap between the numerical transform (${numeric.points.toLocaleString('en-US')} energies) and the residue formula`}
            tone="emerald"
          />
        </div>

        <DemoCallout tone="violet">{PRESCRIPTION_TEXT[prescription]}</DemoCallout>

        <div className="space-y-3 rounded-lg border p-3">
          <div className="text-xs font-medium text-muted-foreground">A particle that decays: the pole leaves the real axis</div>
          <OptionGroup
            aria-label="Unstable particle"
            value={resonance}
            onValueChange={setResonance}
            options={[
              { value: 'z', label: 'Z boson' },
              { value: 'jpsi', label: 'J/ψ' },
              { value: 'custom', label: 'Choose the width' },
            ]}
          />
          <LabeledSlider
            label="Width Γ as a fraction of the mass M"
            value={Math.min(0.05, Math.max(0.002, ratio))}
            displayValue={`Γ/M = ${sig(ratio, 3)}`}
            min={0.002}
            max={0.05}
            step={0.001}
            onValueChange={(value) => {
              setCustomRatio(value);
              setResonance('custom');
            }}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={preset ? energyText(preset.massMeV) : 'M'} label={preset ? `mass of the ${preset.name}` : 'mass (any unit)'} />
            <DemoStat value={preset ? energyText(preset.widthMeV) : `${sig(ratio, 3)} M`} label="width Γ" tone="rose" />
            <DemoStat
              value={preset ? `${sig(lifetimeSeconds(preset.widthMeV), 3)} s` : `${sig(lifetime, 3)}/M`}
              label={preset ? 'mean lifetime ħ/Γ, with ħ = 6.582 × 10^−22 MeV s' : 'mean lifetime 1/Γ'}
              tone="teal"
            />
            <DemoStat
              value={fixed(measuredWidth / ratio, 4)}
              label="width measured off the curve at half height, divided by Γ"
              tone="emerald"
            />
          </div>
          <DemoCallout tone="rose">
            The pole now sits at E = {fixed(pole.re, 5)} M − {sig(-pole.im, 3)} M i. Seen from the real axis, which is
            where experiments live, a pole at depth Γ/2 casts a peak of full width Γ; and in time the amplitude
            e<sup>−iEt</sup> picks up a factor e<sup>−Γt/2</sup>, so the probability that the particle is still there
            falls as e<sup>−Γt</sup>.{' '}
            {resonance === 'jpsi'
              ? 'The J/ψ is so narrow that at this scale its peak is thinner than a pixel and its decay curve is flat: it lives about 27,000 times longer than the Z.'
              : resonance === 'z'
                ? 'In the lifetime of a Z, light travels about 0.08 femtometres, far less than the width of a proton; the Z is only ever seen as this peak.'
                : 'Widen Γ and the pole sinks, the peak broadens and the particle dies sooner.'}
          </DemoCallout>
        </div>

        <DemoNote>
          Natural units ħ = c = 1. All three prescriptions are Fourier transforms D(t) = ∫ dE/(2π) e<sup>−iEt</sup>{' '}
          i/(E<sup>2</sup> − ω<sup>2</sup>) of the same function; they differ only in which side of the poles the path
          of integration passes. Emerald lines are the exact result from the residues (solid: real part, dashed:
          imaginary part); lime marks are a numerical Fourier transform along the real axis (filled: real, hollow:
          imaginary). With ε not yet zero the waves fade over a time 2ω/ε; slide ε down and they last longer. The amber
          and sky bars show on which side of t = 0 each pole contributes. In the plane picture the poles’ depths are
          not to scale, so that small ε stays visible. The line shape is the relativistic Breit–Wigner form
          |1/(E<sup>2</sup> − M<sup>2</sup> + iMΓ)|<sup>2</sup>; the strip under its axis is the complex plane on the
          same scale. Z and J/ψ values are the measured ones quoted in the drawer below.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
