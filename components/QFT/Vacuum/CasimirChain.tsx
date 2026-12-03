'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { casimirEnergyExact, casimirForceExact, pinnedChainEnergy, pinnedChainForce } from '@/lib/qft/vacuum';
import { INK, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { CasimirHeading } from './CasimirHeading';
import { fixed, niceTicks, sig, verticalMarker } from './plot';

/**
 * The Casimir effect with no cutoff function at all: a chain of N unit
 * springs with fixed ends and one extra site pinned. The zero-point energy
 * ½ Σ ω of its normal modes is a finite sum, computed exactly for every
 * position of the pinned site.
 */

const LENGTHS = [
  { value: 100, label: 'N = 100' },
  { value: 200, label: 'N = 200' },
  { value: 400, label: 'N = 400' },
];
const MARGIN = { left: 56, right: 14, top: 26, bottom: 40 };

export function CasimirChain() {
  const [N, setN] = useState(200);
  const [fraction, setFraction] = useState(0.15);
  const j = Math.min(N - 2, Math.max(2, Math.round(fraction * N)));

  /** energies[j] for j = 1 … N − 1 (index 0 unused). */
  const energies = useMemo(() => Array.from({ length: N }, (_, k) => (k === 0 ? NaN : pinnedChainEnergy(N, k))), [N]);
  const forces = useMemo(
    () => Array.from({ length: N / 2 }, (_, k) => (k < 2 ? NaN : pinnedChainForce(N, k))),
    [N],
  );
  const centre = energies[N / 2];
  const total = energies[j];
  const shift = total - centre;
  const shiftExact = casimirEnergyExact(j, N);
  const force = pinnedChainForce(N, j);
  const forceExact = casimirForceExact(j, N);
  const nearer = Math.min(j, N - j);

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const left = 18;
      const right = width - 18;
      const mid = height / 2 - 4;
      const px = (site: number) => left + ((right - left) * site) / N;
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, mid);
      ctx.lineTo(right, mid);
      ctx.stroke();
      const radius = Math.max(0.8, Math.min(3, (right - left) / N / 2.6));
      for (let site = 1; site < N; site++) disc(ctx, px(site), mid, radius, site < j ? INK.positive : INK.negative);
      ctx.fillStyle = INK.muted;
      ctx.fillRect(left - 3, mid - 20, 4, 40);
      ctx.fillRect(right - 1, mid - 20, 4, 40);
      ctx.fillStyle = INK.accent;
      ctx.fillRect(px(j) - 2.5, mid - 20, 5, 40);
      label(
        ctx,
        `pinned site ${j} of ${N} — drag`,
        Math.min(right - 74, Math.max(left + 74, px(j))),
        mid + 32,
        INK.accent,
        'center',
      );
    },
    [N, j],
  );

  const dragPin = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return;
    const [px] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    setFraction(Math.min(1, Math.max(0, (px - 18) / (width - 36))));
  };

  const energyRef = useCanvas(
    (ctx, width, height) => {
      const deepest = casimirEnergyExact(Math.max(5, N / 40), N);
      const yRange: [number, number] = [1.12 * deepest, -0.12 * deepest];
      const plot = makePlot(width, height, [0, N], yRange, MARGIN);
      drawAxes(ctx, plot, [0, N / 4, N / 2, (3 * N) / 4, N], niceTicks(yRange[0], yRange[1], 4), {
        xLabel: 'position of the pinned site',
        yLabel: 'zero-point energy − value at centre',
        fmtY: (v) => sig(v, 2),
      });
      const curve: [number, number][] = [];
      for (let x = 1; x <= N - 1; x += 0.5) curve.push([x, casimirEnergyExact(x, N)]);
      drawCurve(ctx, plot, curve, INK.exact, 2);
      for (let site = 1; site < N; site++) {
        const value = energies[site] - centre;
        if (value > yRange[0] && value < yRange[1]) disc(ctx, plot.x(site), plot.y(value), N > 200 ? 1.3 : 1.8, INK.sampled);
      }
      verticalMarker(ctx, plot, j, INK.accent, []);
      label(ctx, 'chain: ½ Σ ω, exact', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'continuum formula', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
    },
    [N, energies, centre, j],
  );

  const forceRef = useCanvas(
    (ctx, width, height) => {
      const xRange: [number, number] = [Math.log10(1.7), Math.log10(N / 2)];
      const yRange: [number, number] = [Math.log10(Math.PI / (24 * (N / 2) ** 2)) - 1.2, Math.log10(0.08)];
      const plot = makePlot(width, height, xRange, yRange, MARGIN);
      const xTicks = [2, 5, 10, 20, 50, 100, 200].filter((v) => v <= N / 2);
      drawAxes(ctx, plot, xTicks.map(Math.log10), niceTicks(Math.ceil(yRange[0]), yRange[1], 4).filter(Number.isInteger), {
        xLabel: 'distance L to the nearer wall (sites)',
        yLabel: 'size of the force',
        fmtX: (v) => String(Math.round(10 ** v)),
        fmtY: (v) => `10^${v}`.replace('-', '−'),
      });
      drawCurve(
        ctx,
        plot,
        xRange.map((x) => [x, Math.log10(Math.PI / 24) - 2 * x] as [number, number]),
        INK.exactSoft,
        1.5,
        [5, 4],
      );
      const curve: [number, number][] = [];
      for (let x = xRange[0]; x < xRange[1]; x += 0.01) curve.push([x, Math.log10(-casimirForceExact(10 ** x, N))]);
      drawCurve(ctx, plot, curve, INK.exact, 2);
      for (let site = 2; site < N / 2; site++) {
        const y = Math.log10(-forces[site]);
        if (y > yRange[0]) disc(ctx, plot.x(Math.log10(site)), plot.y(y), 2, INK.sampled);
      }
      if (nearer < N / 2) verticalMarker(ctx, plot, Math.log10(nearer), INK.accent, []);
      label(ctx, 'chain', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'continuum, this chain', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'dashed: π/(24L^2)', plot.left + 8, plot.top + plot.height - 12, INK.exact);
    },
    [N, forces, nearer],
  );

  return (
    <>
      <CasimirHeading step="3" title="A lattice is a regulator too">
        A chain of N springs has only N modes, so its zero-point energy is finite with no cutoff function at all. Pin
        one site as the plate, drag it, and compare the exact energy of the chain with the continuum answer.
      </CasimirHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={stripRef}
          className="h-[92px] w-full cursor-ew-resize touch-none"
          onPointerDown={dragPin}
          onPointerMove={dragPin}
          role="img"
          aria-label={`A chain of ${N} springs with fixed ends and site ${j} pinned`}
        />
        <div className="grid sm:grid-cols-2">
          <canvas
            ref={energyRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="The chain’s zero-point energy against the position of the pinned site, relative to its value with the site at the centre, with the continuum formula"
          />
          <canvas
            ref={forceRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="The force on the pinned site against its distance from the nearer wall on logarithmic axes, following an inverse-square law"
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={LENGTHS} value={N} onValueChange={setN} aria-label="Number of springs in the chain" />
        </div>
        <LabeledSlider
          label="Position of the pinned site"
          value={j}
          displayValue={`site ${j}, L = ${nearer} from the nearer wall`}
          min={2}
          max={N - 2}
          step={1}
          onValueChange={(site) => setFraction(site / N)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(total, 4)} label="zero-point energy of the whole chain, ½ Σ ω" tone="fuchsia" />
          <DemoStat value={fixed(shift, 5)} label="the part that depends on the pinned site (chain)" />
          <DemoStat value={fixed(shiftExact, 5)} label="continuum: −(π/24)(1/L + 1/(N − L) − 4/N)" tone="emerald" />
          <DemoStat
            value={j === N / 2 ? '—' : `${fixed((100 * force) / forceExact, 1)}%`}
            label={`chain force ${sig(force, 3)} as a share of the continuum force ${sig(forceExact, 3)}`}
          />
        </div>
        <DemoCallout tone="violet">
          The chain’s energy is {fixed(total, 2)}, nearly all of it the 2/π per spring of empty chain; only{' '}
          {fixed(shift, 5)} of it cares where the pinned site is. For one segment of M springs the sum can be done in
          closed form: ½ cot(π/4M) − ½ = 2M/π − ½ − π/(24M) − … The first term is empty chain, the second belongs to
          the pinned ends, and the third is the Casimir energy, with the same −π/24 the cutoff functions gave. Close
          to a wall, at L of two or three spacings, the chain and the continuum part company: there the answer
          depends on the regulator, as it should.
        </DemoCallout>
        <DemoNote>
          Lattice units: unit masses, unit springs, spacing 1, ħ = 1, so the speed of sound is 1 and the continuum
          formulas apply with L counted in sites. Lime points are exact zero-point energies of the chain (no sampling,
          so no error bars); emerald is the continuum formula for a box of length N. The force is the change in
          energy when the pin moves one site either way. Chains of up to 400 springs.
        </DemoNote>
      </DemoControls>
    </>
  );
}
