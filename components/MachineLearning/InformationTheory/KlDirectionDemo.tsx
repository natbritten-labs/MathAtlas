'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { GRID, bestGaussians, gaussian, klDensities, mixtureDensity } from '@/lib/machine-learning/information';
import { LineChart } from '../shared/charts';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * The two directions of KL. The truth p is a mixture of two bumps; the model is a single Gaussian.
 * Minimising KL(p‖q) (maximum likelihood) gives the green curve, which covers both bumps; minimising
 * KL(q‖p) (as variational inference does) gives the blue one, which settles on one bump.
 */

const EVERY = 4;
const thin = (ys: readonly number[]) => GRID.flatMap((x, i) => (i % EVERY === 0 ? [[x, ys[i]] as const] : []));

export function KlDirectionDemo() {
  const [sep, setSep] = useState(4);
  const [weight, setWeight] = useState(0.5);
  const p = useMemo(() => mixtureDensity(sep, weight), [sep, weight]);
  const fits = useMemo(() => bestGaussians(p), [p]);
  const qf = GRID.map((x) => gaussian(x, fits.forward.mu, fits.forward.sd));
  const qr = GRID.map((x) => gaussian(x, fits.reverse.mu, fits.reverse.sd));
  const fwd = klDensities(p, qf);
  const rev = klDensities(qr, p);
  const top = Math.max(...p, ...qf, ...qr);
  const near = Math.abs(fits.forward.mu - fits.reverse.mu) < 0.15 && Math.abs(fits.forward.sd - fits.reverse.sd) < 0.1;
  const side = fits.reverse.mu < 0 ? 'left' : 'right';

  let callout: React.ReactNode;
  if (near)
    callout = (
      <>
        With the bumps this close, p is nearly a single bump itself, and both directions agree: mean {fits.forward.mu.toFixed(2)}, spread {fits.forward.sd.toFixed(2)}. Pull them
        apart.
      </>
    );
  else
    callout = (
      <>
        Minimising KL(p‖q) punishes q for being small where p has mass, so the green fit stretches over both bumps (spread {fits.forward.sd.toFixed(2)}) and puts its peak in the
        empty gap between them. Minimising KL(q‖p) punishes q for putting mass where p has little, so the blue fit commits to the {side} bump (spread {fits.reverse.sd.toFixed(2)})
        and ignores the other. Neither is wrong; they answer different questions.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <LineChart
          label="A two-bump density and the best single Gaussian under each direction of KL divergence"
          xLabel="x"
          yLabel="density"
          xDomain={[-6, 6]}
          yDomain={[0, top * 1.08]}
          height={220}
          series={[
            { points: thin(p), colour: INK.truth, width: 2.5 },
            { points: thin(qf), colour: INK.model },
            { points: thin(qr), colour: INK.train, dashed: true },
          ]}
        />
        <Legend
          items={[
            { colour: INK.truth, label: 'truth p', line: true },
            { colour: INK.model, label: 'minimises KL(p‖q)', line: true },
            { colour: INK.train, label: 'minimises KL(q‖p)', line: true, dashed: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Distance between the bumps" value={sep} displayValue={sep.toFixed(1)} min={0} max={6} step={0.1} onValueChange={setSep} />
        <LabeledSlider label="Share of the left bump" value={weight} displayValue={`${Math.round(100 * weight)}%`} min={0.1} max={0.9} step={0.05} onValueChange={setWeight} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fwd.toFixed(3)} label="green: KL(p‖q) in bits" />
          <DemoStat value={rev.toFixed(3)} label="blue: KL(q‖p) in bits" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each bump is a Gaussian with spread 0.6. The green fit matches p&apos;s mean and variance, which minimises KL(p‖q) exactly; the blue fit is found by searching over means
          and spreads. KL values are integrals computed on a grid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
