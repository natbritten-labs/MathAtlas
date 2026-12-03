'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { boseEinstein, entropy, horizonState, thermalEntropy, traceOutHidden, unruhTemperature } from '@/lib/qft/bogoliubov';
import { INK, label, useCanvas } from '../shared/canvas';
import { fixed, sig } from '../Vacuum/plot';
import { Legend, PanelHeading } from './shared';

/**
 * Why the accelerated detector sees a thermal state. One pair of modes, one on
 * each side of the horizon, in the two-mode squeezed state that the vacuum is;
 * tracing out the hidden side leaves geometric (Boltzmann) probabilities.
 */

const ROWS = 9;

export function HorizonPairs({ gap, acceleration }: { gap: number; acceleration: number | null }) {
  const [traced, setTraced] = useState(false);

  const ratio = acceleration === null ? null : gap / acceleration;
  const q = ratio === null ? 0 : Math.exp(-2 * Math.PI * ratio);

  const { joint, reduced } = useMemo(() => {
    if (ratio === null) return { joint: [1], reduced: [1] };
    // Enough levels that the neglected probability is below 10⁻¹².
    const levels = Math.min(400, Math.max(ROWS, Math.ceil(Math.log(1e-12) / Math.log(Math.exp(-2 * Math.PI * ratio))) + 1));
    const state = horizonState(ratio, levels);
    const rho = traceOutHidden(state);
    return { joint: state.map((row, n) => row[n] * row[n]), reduced: rho.map((row, n) => row[n]) };
  }, [ratio]);

  const meanQuanta = reduced.reduce((s, p, n) => s + n * p, 0);
  const entanglement = entropy(reduced);
  const thermal = ratio === null ? 0 : thermalEntropy(q);
  const planck = acceleration === null ? 0 : boseEinstein(gap, unruhTemperature(acceleration));

  const ref = useCanvas(
    (ctx, width, height) => {
      const centre = width / 2;
      const half = Math.min(260, width / 2 - 34);
      const rowHeight = (height - 44) / ROWS;
      const top = 30;
      label(ctx, 'hidden side', centre - 26, 14, traced ? INK.muted : INK.antiparticle, 'right');
      label(ctx, 'visible side', centre + 26, 14, INK.particle);
      // The horizon between them.
      ctx.save();
      ctx.strokeStyle = INK.open;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(centre, 4);
      ctx.lineTo(centre, height - 4);
      ctx.stroke();
      ctx.restore();
      for (let n = 0; n < ROWS; n++) {
        const y = top + n * rowHeight;
        const p = n < reduced.length ? reduced[n] : 0;
        const pj = n < joint.length ? joint[n] : 0;
        const bar = rowHeight * 0.62;
        // Visible side: the reduced state's probability.
        ctx.fillStyle = INK.particle;
        ctx.fillRect(centre + 22, y, Math.max(0, half * p), bar);
        // Hidden side: the same n, with the same probability, in the same branch.
        ctx.fillStyle = traced ? 'rgba(148, 163, 184, 0.18)' : INK.antiparticle;
        ctx.fillRect(centre - 22 - half * pj, y, Math.max(0, half * pj), bar);
        // The Boltzmann value (1 − q) qⁿ as a tick.
        const thermalP = (1 - q) * q ** n;
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centre + 22 + half * thermalP, y - 2);
        ctx.lineTo(centre + 22 + half * thermalP, y + bar + 2);
        ctx.stroke();
        ctx.fillStyle = INK.background;
        ctx.fillRect(centre - 14, y - 1, 28, bar + 2);
        label(ctx, String(n), centre, y + bar / 2, INK.text, 'center');
        if (p > 0.0005) label(ctx, `${(100 * p).toFixed(1)}%`, centre + 28 + half * p, y + bar / 2, INK.dim);
      }
    },
    [reduced, joint, traced, q],
  );

  return (
    <>
      <PanelHeading step="3" title="Why the spectrum is thermal">
        One mode of frequency Ω on each side of the horizon. In the vacuum the two are entangled: the visible side
        holds n quanta exactly when the hidden side does. Press the button to discard the side that cannot be seen.
      </PanelHeading>
      <canvas
        ref={ref}
        className="block h-[280px] w-full"
        role="img"
        aria-label="Probabilities of finding n quanta on each side of the horizon, mirrored about it"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={traced} onPressedChange={setTraced}>
            Trace out the hidden side
          </ToggleButton>
          <span className="text-xs text-muted-foreground">
            The acceleration and the gap Ω are the ones set in the panels above.
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={ratio === null ? '0' : sig(q, 3)} label="ratio of successive probabilities, e^(−2πΩ/a)" />
          <DemoStat value={sig(meanQuanta, 3)} label="mean quanta on the visible side" tone="amber" />
          <DemoStat value={ratio === null ? '0' : sig(planck, 3)} label="Planck’s 1/(e^(Ω/T) − 1) at T = a/2π" tone="emerald" />
          <DemoStat
            value={`${fixed(entanglement, 3)} nats`}
            label={`entanglement entropy (thermal: ${fixed(thermal, 3)}), ${fixed(entanglement / Math.LN2, 3)} bits`}
          />
        </div>
        <DemoCallout tone={acceleration === null ? 'cyan' : traced ? 'amber' : 'violet'}>
          {acceleration === null ? (
            <>
              <strong>No acceleration, no horizon, no hidden side.</strong> An inertial observer has access to the
              whole state, which is simply empty: zero quanta with certainty. Choose uniform acceleration in the first
              panel to split the vacuum in two.
            </>
          ) : traced ? (
            <>
              <strong>What is left is a thermal state.</strong> With the hidden side discarded, the visible side has n
              quanta with probability (1 − q)q<sup>n</sup>, q = e<sup>−2πΩ/a</sup>: each extra quantum costs the same
              factor, which is the Boltzmann distribution at temperature a/2π. The randomness is not noise added from
              outside. It is the entanglement with a partner that can no longer be consulted.
            </>
          ) : (
            <>
              <strong>The whole state is pure and perfectly correlated.</strong> The amplitude for n quanta on both
              sides at once is proportional to e<sup>−πΩn/a</sup>, and there is no amplitude at all for unequal
              numbers. Nothing here is random yet: the bars on the two sides are the same branch of one state.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.particle, label: 'visible side: probability of n quanta' },
            { colour: INK.antiparticle, label: 'hidden side: the same n' },
            { colour: INK.exact, label: 'Boltzmann distribution at T = a/2π' },
          ]}
        />
        <DemoNote>
          The state is the two-mode squeezed state √(1 − q) Σ q<sup>n/2</sup> |n⟩|n⟩, built as a matrix of amplitudes
          and reduced by a partial trace over the hidden factor; levels are kept until the neglected probability is
          below 10⁻¹². It describes a single pair of modes. The full vacuum is a product of such pairs, one for every
          frequency, and “quanta” here means quanta as defined by the accelerated observer’s own clock.
        </DemoNote>
      </DemoControls>
    </>
  );
}
