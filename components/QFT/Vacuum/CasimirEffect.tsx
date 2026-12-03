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
  casimirEnergyDifference,
  casimirEnergyExact,
  casimirForce,
  casimirForceExact,
  plateEnergy,
  regulatorMoment,
  regulatorWeight,
  vacuumEnergyDensity,
  type Regulator,
} from '@/lib/qft/vacuum';
import { INK, SERIES, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { CasimirChain } from './CasimirChain';
import { CasimirHeading } from './CasimirHeading';
import { CasimirPressure } from './CasimirPressure';
import { fixed, niceTicks, sig, verticalMarker } from './plot';

/**
 * The Casimir energy of a massless field on a line, done the honest way:
 * regulate the divergent sum of zero-point energies, watch it blow up with
 * the cutoff, then ask only how the energy depends on where a plate sits and
 * watch the cutoff drop out. A chain of oscillators repeats the calculation
 * with the lattice as the regulator, and a calculator gives the pressure
 * between real mirrors in pascals.
 */

const REGULATORS: Array<{ value: Regulator; label: string }> = [
  { value: 'exponential', label: 'Exponential' },
  { value: 'gaussian', label: 'Gaussian' },
  { value: 'quartic', label: 'Quartic' },
  { value: 'sharp', label: 'Sharp cut' },
];
const COLOUR: Record<Regulator, string> = {
  exponential: SERIES[0],
  gaussian: SERIES[1],
  quartic: SERIES[2],
  sharp: SERIES[5],
};
const SMOOTH: Regulator[] = ['exponential', 'gaussian', 'quartic'];
const BOXES = [
  { value: 8, label: 'Box B = 8' },
  { value: 16, label: 'Box B = 16' },
  { value: 0, label: 'B → ∞' },
];
const CUTOFF_MIN = 2;
const CUTOFF_MAX = 100;
const LOG_MIN = Math.log10(CUTOFF_MIN);
const LOG_MAX = Math.log10(CUTOFF_MAX);
const MARGIN = { left: 56, right: 14, top: 26, bottom: 40 };
const DECADES = [2, 5, 10, 20, 50, 100];

/** Cutoffs spaced evenly on a log axis. */
function cutoffGrid(points: number): number[] {
  return Array.from({ length: points }, (_, i) => 10 ** (LOG_MIN + ((LOG_MAX - LOG_MIN) * i) / (points - 1)));
}

export function CasimirEffect() {
  const [L, setL] = useState(1);
  const [logCutoff, setLogCutoff] = useState(Math.log10(20));
  const [reg, setReg] = useState<Regulator>('exponential');
  const [box, setBox] = useState(16);
  const cutoff = 10 ** logCutoff;
  const B = box === 0 ? Infinity : box;
  const finite = Number.isFinite(B);

  // Panel 1: the energy between the plates against the cutoff.
  const growth = useMemo(() => {
    const grid = cutoffGrid(140);
    const curves = {} as Record<Regulator, [number, number][]>;
    for (const r of REGULATORS) {
      curves[r.value] = grid.map((c) => [Math.log10(c), Math.log10(plateEnergy(L, c, r.value))] as [number, number]);
    }
    return curves;
  }, [L]);

  // Panel 2: the part that depends on the plate's position.
  const differences = useMemo(() => {
    const grid = cutoffGrid(90);
    const fine = cutoffGrid(900);
    const curves = {} as Record<Regulator, [number, number][]>;
    for (const r of SMOOTH) {
      curves[r] = grid.map((c) => [Math.log10(c), casimirEnergyDifference(L, c, r, B)] as [number, number]);
    }
    curves.sharp = fine.map((c) => [Math.log10(c), casimirEnergyDifference(L, c, 'sharp', B)] as [number, number]);
    return curves;
  }, [L, B]);

  const between = plateEnergy(L, cutoff, reg);
  const here = finite ? between + plateEnergy(B - L, cutoff, reg) : between;
  const reference = finite ? 2 * plateEnergy(B / 2, cutoff, reg) : L * vacuumEnergyDensity(cutoff, reg);
  const difference = casimirEnergyDifference(L, cutoff, reg, B);
  const exact = casimirEnergyExact(L, B);
  const force = casimirForce(L, cutoff, reg, B);
  const forceExact = casimirForceExact(L, B);
  const coefficient = regulatorMoment(reg) / (2 * Math.PI);
  const shorthand = 0.5 * (Math.PI / L) * (-1 / 12);

  const modesRef = useCanvas(
    (ctx, width, height) => {
      const span = 3.2 * cutoff;
      const top = 0.56 * cutoff;
      const plot = makePlot(width, height, [0, span], [0, top], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, span, 4), niceTicks(0, top, 4), {
        xLabel: 'mode frequency ω_n = πn/L',
        yLabel: 'energy counted for the mode',
      });
      // Without a cutoff every mode contributes ½ω: a line that never comes down.
      drawCurve(ctx, plot, [[0, 0], [span, span / 2]], INK.uv, 1.5, [5, 4]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      const spacing = Math.PI / L;
      const barWidth = Math.max(1, Math.min(6, (plot.width * spacing) / span - 1));
      ctx.fillStyle = COLOUR[reg];
      for (let n = 1; n * spacing <= span; n++) {
        const w = n * spacing;
        const value = 0.5 * w * regulatorWeight(reg, w / cutoff);
        if (value <= 0) continue;
        ctx.fillRect(plot.x(w) - barWidth / 2, plot.y(value), barWidth, plot.y(0) - plot.y(value));
      }
      ctx.restore();
      verticalMarker(ctx, plot, cutoff, INK.uv);
      label(ctx, 'Λ', plot.x(cutoff) + 5, plot.top + 10, INK.uv);
      label(ctx, 'each bar: ½ω_n × weight', plot.left + 2, plot.top - 13, COLOUR[reg]);
      label(ctx, 'dashed: ½ω, no cutoff', plot.left + plot.width - 4, plot.top - 13, INK.uv, 'right');
    },
    [L, cutoff, reg],
  );

  const growthRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_MIN, LOG_MAX], [-2, 4.2], MARGIN);
      drawAxes(ctx, plot, DECADES.map(Math.log10), [-2, 0, 2, 4], {
        xLabel: 'cutoff Λ',
        yLabel: 'energy between the plates',
        fmtX: (v) => String(Math.round(10 ** v)),
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`.replace('-', '−')),
      });
      for (const r of REGULATORS) {
        if (r.value !== reg) drawCurve(ctx, plot, growth[r.value], COLOUR[r.value], 1, []);
      }
      // The leading term Λ² L ∫u g du/(2π) for the chosen regulator.
      drawCurve(
        ctx,
        plot,
        [LOG_MIN, LOG_MAX].map((x) => [x, Math.log10(coefficient * L) + 2 * x] as [number, number]),
        INK.dim,
        1.25,
        [5, 4],
      );
      drawCurve(ctx, plot, growth[reg], COLOUR[reg], 2.5);
      verticalMarker(ctx, plot, logCutoff, INK.uv);
      disc(ctx, plot.x(logCutoff), plot.y(Math.log10(between)), 4, COLOUR[reg]);
      label(ctx, 'grows as Λ^2, without limit', plot.left + 2, plot.top - 13, COLOUR[reg]);
      label(ctx, `dashed: ${fixed(coefficient, 4)} Λ^2 L`, plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
    },
    [growth, reg, logCutoff, between, coefficient, L],
  );

  const windowLength = finite ? B : 8;
  const boxRef = useCanvas(
    (ctx, width, height) => {
      const left = 18;
      const right = width - 18;
      const mid = height / 2 + 4;
      const amp = height * 0.26;
      const px = (x: number) => left + ((right - left) * x) / windowLength;
      const wave = (a: number, b: number, colour: string) => {
        const len = b - a;
        for (let n = 1; n <= 3; n++) {
          ctx.strokeStyle = colour;
          ctx.globalAlpha = 0.85 - 0.22 * n;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const steps = 80;
          for (let i = 0; i <= steps; i++) {
            const x = a + (len * i) / steps;
            const y = mid - (amp / Math.sqrt(n)) * Math.sin((n * Math.PI * (x - a)) / len);
            if (i === 0) ctx.moveTo(px(x), y);
            else ctx.lineTo(px(x), y);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      };
      wave(0, L, INK.positive);
      if (finite) wave(L, B, INK.negative);
      const plate = (x: number, colour: string, w: number) => {
        ctx.fillStyle = colour;
        ctx.fillRect(px(x) - w / 2, mid - amp - 14, w, 2 * amp + 28);
      };
      plate(0, INK.muted, 4);
      if (finite) {
        plate(B, INK.muted, 4);
        ctx.strokeStyle = INK.grid;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(px(B / 2), mid - amp - 10);
        ctx.lineTo(px(B / 2), mid + amp + 10);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'centre', px(B / 2), mid + amp + 22, INK.dim, 'center');
      } else {
        label(ctx, 'empty space, no far wall →', right, mid, INK.dim, 'right');
      }
      plate(L, INK.accent, 6);
      label(ctx, `plate at L = ${L.toFixed(2)} — drag`, Math.min(right - 80, Math.max(left + 80, px(L))), mid - amp - 24, INK.accent, 'center');
      label(ctx, '0', px(0), mid + amp + 22, INK.dim, 'center');
      if (finite) label(ctx, `B = ${B}`, px(B), mid + amp + 22, INK.dim, 'right');
    },
    [L, B, finite, windowLength],
  );

  const dragPlate = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return;
    const [px] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const x = ((px - 18) / (width - 36)) * windowLength;
    setL(Math.min(4, Math.max(0.5, Math.round(x * 20) / 20)));
  };

  const differenceRef = useCanvas(
    (ctx, width, height) => {
      const unit = Math.PI / (24 * L);
      const yRange: [number, number] = [-2.6 * unit, 1.1 * unit];
      const plot = makePlot(width, height, [LOG_MIN, LOG_MAX], yRange, MARGIN);
      drawAxes(ctx, plot, DECADES.map(Math.log10), niceTicks(yRange[0], yRange[1], 4), {
        xLabel: 'cutoff Λ',
        yLabel: 'energy difference',
        fmtX: (v) => String(Math.round(10 ** v)),
        fmtY: (v) => sig(v, 2),
      });
      if (finite) {
        drawCurve(ctx, plot, [[LOG_MIN, -unit], [LOG_MAX, -unit]], INK.exactSoft, 1.5, [5, 4]);
      }
      drawCurve(ctx, plot, [[LOG_MIN, exact], [LOG_MAX, exact]], INK.exact, 2);
      ctx.save();
      ctx.globalAlpha = reg === 'sharp' ? 0.95 : 0.45;
      drawCurve(ctx, plot, differences.sharp, COLOUR.sharp, 1);
      ctx.restore();
      for (const r of SMOOTH) drawCurve(ctx, plot, differences[r], COLOUR[r], r === reg ? 3 : 1.5);
      verticalMarker(ctx, plot, logCutoff, INK.uv);
      if (difference > yRange[0] && difference < yRange[1]) disc(ctx, plot.x(logCutoff), plot.y(difference), 4.5, COLOUR[reg]);
      label(ctx, finite ? 'exact for this box' : 'exact: −π/(24L)', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'regulated difference', plot.left + 2, plot.top - 13, COLOUR[reg]);
      if (finite) label(ctx, 'dashed: −π/(24L), B → ∞', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.exact, 'right');
    },
    [differences, reg, logCutoff, difference, exact, L, finite],
  );

  const sharp = reg === 'sharp';

  return (
    <DemoFrame>
      <CasimirHeading step="1" title="Regulate it">
        Between two plates a distance L apart the field’s modes have frequencies ω<sub>n</sub> = πn/L, and each has
        zero-point energy ½ω<sub>n</sub>. Their sum is infinite, so weight the modes by a function that switches off
        above a cutoff Λ and see how the total depends on Λ.
      </CasimirHeading>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={modesRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={`The zero-point energy counted for each mode with the ${reg} regulator at cutoff ${fixed(cutoff, 1)}`}
        />
        <canvas
          ref={growthRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={`The regulated energy between the plates against the cutoff on logarithmic axes. At cutoff ${fixed(cutoff, 1)} it is ${sig(between, 4)}.`}
        />
      </div>

      <CasimirHeading step="2" title="Ask a physical question">
        {finite
          ? 'Put walls at 0 and B and a movable plate at L. The total energy still diverges, but compare the plate at L with the plate at the centre.'
          : 'With no far wall, compare the energy between the plates with the energy of the same length of empty space.'}{' '}
        Drag the plate, slide the cutoff, and change the regulator.
      </CasimirHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[120px] w-full cursor-ew-resize touch-none"
          onPointerDown={dragPlate}
          onPointerMove={dragPlate}
          role="img"
          aria-label={`A box with a movable plate at L = ${L.toFixed(2)}`}
        />
        <canvas
          ref={differenceRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={`The position-dependent part of the regulated energy against the cutoff for each regulator. The smooth regulators converge to ${sig(exact, 4)}.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={REGULATORS} value={reg} onValueChange={setReg} aria-label="Regulator" />
          <OptionGroup options={BOXES} value={box} onValueChange={setBox} aria-label="Length of the box" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Plate separation L"
            value={L}
            displayValue={`L = ${L.toFixed(2)}`}
            min={0.5}
            max={4}
            step={0.05}
            onValueChange={setL}
          />
          <LabeledSlider
            label="Cutoff Λ (logarithmic)"
            value={logCutoff}
            displayValue={`Λ = ${cutoff.toFixed(cutoff < 10 ? 2 : 1)}`}
            min={LOG_MIN}
            max={LOG_MAX}
            step={0.005}
            onValueChange={setLogCutoff}
            tone="fuchsia"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={sig(here, 7)}
            label={finite ? 'regulated energy, plate at L' : 'regulated energy between the plates'}
            tone="fuchsia"
          />
          <DemoStat
            value={sig(reference, 7)}
            label={finite ? 'regulated energy, plate at the centre' : 'same length of empty space'}
            tone="fuchsia"
          />
          <DemoStat value={fixed(difference, 5)} label="their difference" alarming={sharp} />
          <DemoStat value={fixed(exact, 5)} label={finite ? 'exact, Λ → ∞, this box' : 'exact: −π/(24L)'} tone="emerald" />
          <DemoStat value={fixed(force, 5)} label="regulated force on the plate" alarming={sharp} />
          <DemoStat value={fixed(forceExact, 5)} label={finite ? 'exact force, this box' : 'exact force: −π/(24L²)'} tone="emerald" />
          <DemoStat value={`${fixed(coefficient, 4)} Λ²L`} label="leading divergence of this regulator" tone="fuchsia" />
          <DemoStat
            value={sharp ? '—' : sig(Math.abs(here / difference), 3)}
            label="how many times larger each energy is than the difference"
          />
        </div>

        {sharp ? (
          <DemoCallout tone="rose">
            The sharp cut never settles. Each time the cutoff passes a mode the energy jumps by half that mode’s
            frequency, about Λ/2, so the difference swings by an amount that grows with Λ and its value depends on
            exactly where the cut falls between two modes. Dropping modes abruptly is not a harmless way to regulate;
            the weight has to fall smoothly. The three smooth regulators have different divergences (
            {fixed(1 / (2 * Math.PI), 4)}, {fixed(1 / (4 * Math.PI), 4)} and {fixed(Math.sqrt(Math.PI) / (8 * Math.PI), 4)}{' '}
            times Λ<sup>2</sup>L) and the same finite remainder.
          </DemoCallout>
        ) : (
          <DemoCallout tone="violet">
            Two numbers near {sig(here, 3)} differ by {fixed(difference, 5)}, and as Λ grows the difference stops
            moving while the two numbers run off to infinity. The famous shorthand for this is ½ · (π/L) · “1 + 2 + 3
            + …” with the sum replaced by −1/12, which gives {fixed(shorthand, 5)} = −π/(24L). The series does not add
            up to −1/12; that is the value ζ(−1) of the zeta function, and it is exactly the cutoff-independent
            remainder that the regulated calculation leaves once the Λ<sup>2</sup> term has cancelled.
          </DemoCallout>
        )}

        <DemoNote>
          Natural units ħ = c = 1; L, B and 1/Λ are lengths in one arbitrary unit and energies are in its inverse. A
          toy: a massless scalar field in one space dimension that vanishes on the plates. The weights are e
          <sup>−ω/Λ</sup> (exponential), e<sup>−(ω/Λ)²</sup> (Gaussian), e<sup>−(ω/Λ)⁴</sup> (quartic) and a sharp
          step at ω = Λ; each regulator keeps its colour in every plot. Fuchsia is the cutoff, emerald the exact
          limit, amber and sky blue the lowest three modes on either side of the violet plate. A negative force pulls
          the plate towards the wall at 0. The force is a numerical derivative of the regulated energy.
        </DemoNote>
      </DemoControls>

      <CasimirChain />
      <CasimirPressure />
    </DemoFrame>
  );
}
