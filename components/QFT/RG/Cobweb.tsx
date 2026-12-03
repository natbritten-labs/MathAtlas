'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/qft/numerics';
import {
  ISING_KC,
  chainCorrelationLength,
  decimateChain,
  iterateMap,
  migdalKadanoff,
  migdalKadanoffFixedPoint,
  sampleChain,
} from '@/lib/qft/rg';
import { INK, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';

/**
 * A cobweb diagram for a renormalisation map in one coupling K = J/T: the
 * exact decimation of the Ising chain, or the Migdal–Kadanoff approximation
 * for the square lattice. The reader picks a starting coupling and watches it
 * iterate. For the chain, a sampled chain is decimated alongside.
 */

const MAX_STEPS = 12;
const STEP_SECONDS = 0.45;
const STRIP_CELLS = 96;
const STRIP_ROWS = 8;
const MK = migdalKadanoffFixedPoint();

const KINDS = {
  chain: { map: decimateChain, kMax: 2.6, start: 2.2, formula: 'K′ = ½ ln cosh 2K' },
  plane: { map: migdalKadanoff, kMax: 0.8, start: MK.K + 0.02, formula: 'K′ = ½ ln cosh 4K' },
};

export function Cobweb({ kind }: { kind: 'chain' | 'plane' }) {
  const { map, kMax, start, formula } = KINDS[kind];
  const [K0, setK0] = useState(start);
  const [steps, setSteps] = useState(MAX_STEPS);
  const [playing, setPlaying] = useState(false);
  const [seed, setSeed] = useState(1);
  const clock = useRef(0);

  const path = useMemo(() => iterateMap(map, K0, MAX_STEPS), [map, K0]);
  const now = path[steps];

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (steps + 1 >= MAX_STEPS) setPlaying(false);
    setSteps(Math.min(MAX_STEPS, steps + 1));
  }, playing);

  const begin = (K: number) => {
    setK0(Math.min(kMax, Math.max(0.01, K)));
    setSteps(0);
    clock.current = 0;
    setPlaying(true);
  };

  const margin = { left: 52, right: 16, top: 26, bottom: 40 };
  const cobwebRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, kMax], [0, kMax], margin);
      const ticks = kind === 'chain' ? [0, 0.5, 1, 1.5, 2, 2.5] : [0, 0.2, 0.4, 0.6, 0.8];
      drawAxes(ctx, plot, ticks, ticks, { xLabel: 'coupling K = J/T', yLabel: 'coupling after one step, K′' });
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [kMax, kMax],
        ],
        INK.dim,
        1.25,
        [5, 4],
      );
      const curve: [number, number][] = [];
      for (let i = 0; i <= 200; i++) curve.push([(i / 200) * kMax, map((i / 200) * kMax)]);
      const curveColour = kind === 'chain' ? INK.exact : INK.particle;
      drawCurve(ctx, plot, curve, curveColour, 2.5);

      if (kind === 'plane') {
        verticalMarker(ctx, plot, ISING_KC, INK.exact);
        label(ctx, 'exact K_c', plot.x(ISING_KC) + 5, plot.top + plot.height - 12, INK.exact);
        disc(ctx, plot.x(MK.K), plot.y(MK.K), 5, INK.vertex);
        label(ctx, 'K*', plot.x(MK.K) - 8, plot.y(MK.K) - 10, INK.vertex, 'right');
      }
      disc(ctx, plot.x(0), plot.y(0), 5, INK.ir);

      // The staircase: up to the curve, across to the diagonal, and again.
      const stair: [number, number][] = [[path[0], 0]];
      for (let i = 0; i < steps; i++) {
        stair.push([path[i], path[i + 1]]);
        stair.push([path[i + 1], path[i + 1]]);
      }
      drawCurve(ctx, plot, stair, INK.accent, 1.75);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left - 6, plot.top - 6, plot.width + 12, plot.height + 12);
      ctx.clip();
      disc(ctx, plot.x(path[0]), plot.y(0), 5, INK.accent);
      if (now <= kMax) disc(ctx, plot.x(now), plot.y(steps === 0 ? 0 : now), 4, INK.text);
      ctx.restore();

      label(ctx, kind === 'chain' ? `${formula} (exact)` : `${formula} (approximate)`, plot.left + 4, plot.top - 13, curveColour);
      label(ctx, 'dashed: K′ = K', plot.left + plot.width - 4, plot.top - 13, INK.dim, 'right');
    },
    [kind, path, steps, now],
  );

  const sample = useMemo(
    () => (kind === 'chain' ? sampleChain(STRIP_CELLS << (STRIP_ROWS - 1), K0, makeRng(seed)) : null),
    [kind, K0, seed],
  );
  const stripRef = useCanvas(
    (ctx, width) => {
      if (!sample) return;
      const left = 92;
      const cell = Math.max(1, Math.floor((width - left - 12) / STRIP_CELLS));
      for (let k = 0; k < STRIP_ROWS && k <= steps; k++) {
        const y = 10 + k * 19;
        label(ctx, `K_${k} = ${fixed(path[k], 3)}`, left - 8, y + 7, k === steps ? INK.text : INK.dim, 'right');
        for (let i = 0; i < STRIP_CELLS; i++) {
          ctx.fillStyle = sample[i << k] > 0 ? INK.positive : INK.negative;
          ctx.fillRect(left + i * cell, y, cell, 14);
        }
      }
    },
    [sample, steps, path],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const [px] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(box.width, box.height, [0, kMax], [0, kMax], margin);
    begin(plot.xInv(px));
  };

  const xi0 = chainCorrelationLength(K0);
  const fate = K0 > MK.K ? 'order' : 'disorder';

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={cobwebRef}
          className="h-[340px] w-full cursor-crosshair touch-none sm:h-[400px]"
          onPointerDown={pick}
          onPointerMove={pick}
          role="img"
          aria-label={`Cobweb diagram of the map ${formula} starting from K = ${fixed(K0, 3)}; after ${steps} steps the coupling is ${sig(now, 3)}`}
        />
        {kind === 'chain' && (
          <canvas
            ref={stripRef}
            className="h-[168px] w-full"
            role="img"
            aria-label="The first 96 spins of one sampled chain, then of every second spin of it, every fourth, and so on: each row is more disordered than the one above"
          />
        )}
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && steps >= MAX_STEPS) setSteps(0);
              clock.current = 0;
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setSteps((s) => Math.min(MAX_STEPS, s + 1));
            }}
            disabled={steps >= MAX_STEPS}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setSteps(0);
            }}
          >
            Reset
          </ActionButton>
          {kind === 'chain' ? (
            <ActionButton onClick={() => setSeed((s) => s + 1)}>New chain sample</ActionButton>
          ) : (
            <>
              <ActionButton onClick={() => begin(MK.K - 0.02)}>Start just below K*</ActionButton>
              <ActionButton onClick={() => begin(MK.K + 0.02)}>Start just above K*</ActionButton>
            </>
          )}
        </div>

        <LabeledSlider
          label="Starting coupling K = J/T (or tap the diagram)"
          value={K0}
          displayValue={`K = ${K0.toFixed(3)}`}
          min={0.01}
          max={kMax}
          step={0.005}
          onValueChange={(K) => {
            setK0(K);
            setSteps(MAX_STEPS);
            setPlaying(false);
          }}
        />

        {kind === 'chain' ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={fixed(K0, 3)} label="starting coupling K_0" />
              <DemoStat value={sig(now, 3)} label={`coupling after ${steps} steps`} tone="emerald" />
              <DemoStat value={`${sig(xi0, 3)} sites`} label="correlation length at the start, −1/ln tanh K" tone="emerald" />
              <DemoStat
                value={`${sig(chainCorrelationLength(now), 3)} sites`}
                label={`correlation length now: halved ${steps} times, in units of the new spacing`}
                tone="emerald"
              />
            </div>
            <DemoCallout tone="violet">
              The curve lies below the dashed line everywhere except at K = 0, so every start walks down to K = 0, the
              chain with no coupling at all. At strong coupling each step only subtracts ½ ln 2 ≈ 0.347, so a very cold
              chain takes many steps, but it always arrives. A chain has no phase transition at any temperature above
              zero. The strips are one sampled chain with every second spin thrown away at each row: the long runs of
              equal spins shrink by half each time until neighbours are unrelated.
            </DemoCallout>
            <DemoNote>
              Lattice units; K = J/T is the coupling over the temperature, so large K is cold. Emerald is exact: summing
              over every other spin of the chain gives this map with no approximation, and it squares tanh K. Violet is
              your iteration; the teal dot is the fixed point at K = 0. In the strips amber is spin up and sky blue spin
              down; row k shows the first {STRIP_CELLS} of the spins left after k decimations of one exact sample of{' '}
              {(STRIP_CELLS << (STRIP_ROWS - 1)).toLocaleString('en-US')} spins, up to {STRIP_ROWS} rows.
            </DemoNote>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={fixed(MK.K, 4)} label="fixed point K* of the approximate map" tone="rose" />
              <DemoStat value={fixed(ISING_KC, 4)} label="exact critical coupling, ½ ln(1 + √2)" tone="emerald" />
              <DemoStat
                value={fixed(MK.nu, 3)}
                label={`exponent ν = ln 2/ln(slope), with slope ${fixed(MK.slope, 3)} at K*`}
                tone="rose"
              />
              <DemoStat value="1" label="exact exponent ν in two dimensions" tone="emerald" />
            </div>
            <DemoCallout tone="violet">
              Starting at K = {fixed(K0, 3)}, {K0 > MK.K ? 'above' : 'below'} K*, the coupling after {steps} steps is{' '}
              {now > 50 ? 'beyond 50 and still growing' : sig(now, 3)}: the flow runs to {fate}
              {fate === 'order' ? ' (K → ∞, zero temperature)' : ' (K = 0, infinite temperature)'}. The new feature is
              the crossing at K*, a fixed point that repels on both sides. Only a system tuned exactly to it stays put,
              and that tuning is the critical temperature. How fast neighbours of K* move away, the slope{' '}
              {fixed(MK.slope, 3)}, sets the exponent ν. The approximation gets the structure right and the numbers only
              roughly: K* is {Math.round(100 * (1 - MK.K / ISING_KC))}% below the exact critical coupling and ν is{' '}
              {Math.round(100 * (MK.nu - 1))}% too large.
            </DemoCallout>
            <DemoNote>
              Lattice units; K = J/T. Amber is the Migdal–Kadanoff map, an uncontrolled approximation for the square
              lattice that moves half the bonds on top of the others and then sums over every other spin as in the
              chain. Emerald marks exact results (Kramers and Wannier’s critical coupling of 1941, confirmed by
              Onsager’s solution); rose marks what the approximate map gives; violet is your iteration; the teal dot is
              the fixed point at K = 0.
            </DemoNote>
          </>
        )}
      </DemoControls>
    </>
  );
}
