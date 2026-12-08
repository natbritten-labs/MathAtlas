'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { bestOneDimensionalM, gpyLeftSide, smallestBesselK, smallestGpyK } from '@/lib/twin-primes/gpy';
import { INK, drawAxes, drawCurve, label, makePlot, superscript, useCanvas } from '../shared/canvas';

/**
 * GPY’s condition (3.4): an admissible k-tuple contains two primes infinitely often if
 * (k/(k + 2ℓ + 1))·((2ℓ + 1)/(ℓ + 1))·θ > 1, where θ is the level of distribution of the primes.
 * The left side is plotted against k for the chosen ℓ, with the best one-dimensional weight
 * (θ/2)·4k(k − 1)/j²_{k−2} for comparison. The line at 1 is the finish.
 */

const K_MAX_LOG = 4; // k up to 10⁴
const GRID = Array.from({ length: 81 }, (_, i) => Math.max(2, Math.round(10 ** (0.3 + (i * (K_MAX_LOG - 0.3)) / 80))));
const UNIQUE_GRID = [...new Set(GRID)];

const PRESETS = [
  { label: 'Bombieri–Vinogradov, θ = ½', theta: 0.5 },
  { label: 'Zhang, θ = ½ + 1/584', theta: 0.5 + 1 / 584 },
  { label: 'Polymath8a, θ = ½ + 7/300', theta: 0.5 + 7 / 300 },
  { label: 'θ = 0.75', theta: 0.75 },
  { label: 'Elliott–Halberstam, θ → 1', theta: 0.99999 },
];

export function GpyCondition() {
  const [theta, setTheta] = useState(0.75);
  const [ell, setEll] = useState(2);
  const bessel = useMemo(() => UNIQUE_GRID.map((k) => [k, bestOneDimensionalM(k)] as const), []);
  const best = useMemo(() => smallestGpyK(theta), [theta]);
  const besselK = useMemo(() => (theta > 0.5 ? smallestBesselK((theta - 0.5) / 2) : null), [theta]);
  // The smallest k for this ℓ.
  const kHere = useMemo(() => {
    if (!(theta > 0.5)) return null;
    for (let k = 2; k <= 10 ** K_MAX_LOG; k++) if (gpyLeftSide(theta, k, ell) > 1) return k;
    return null;
  }, [theta, ell]);
  const limit = (2 * theta * (2 * ell + 1)) / (2 * ell + 2);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.3, K_MAX_LOG], [0.4, 2], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4], [0.4, 0.8, 1, 1.2, 1.6, 2], {
        xLabel: 'k, the size of the tuple',
        yLabel: 'left side of (3.4)',
        fmtX: (v) => `10${superscript(v)}`,
        fmtY: (v) => v.toFixed(1),
      });
      ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.fillRect(plot.left, plot.top, plot.width, plot.y(1) - plot.top);
      drawCurve(ctx, plot, [[0.3, 1], [K_MAX_LOG, 1]], INK.proved, 1.5, [6, 4]);
      label(ctx, 'two primes, infinitely often', plot.left + 8, plot.y(1) - 10, INK.proved);
      drawCurve(ctx, plot, bessel.map(([k, M]) => [Math.log10(k), (theta / 2) * M]), INK.prediction, 2, [3, 3]);
      drawCurve(ctx, plot, UNIQUE_GRID.map((k) => [Math.log10(k), gpyLeftSide(theta, k, ell)]), INK.twin, 2.5);
      if (kHere) {
        const px = plot.x(Math.log10(kHere));
        ctx.fillStyle = INK.twin;
        ctx.beginPath();
        ctx.arc(px, plot.y(gpyLeftSide(theta, kHere, ell)), 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    },
    [theta, ell, bessel, kHere]
  );

  const H = best ? narrowestWidth(best.k) : undefined;
  const HB = besselK ? narrowestWidth(besselK) : undefined;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="The left side of GPY’s condition against k, with the line at 1" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={theta.toFixed(4)} label="θ, the level of distribution" />
          <DemoStat value={kHere ? grouped(kHere) : '—'} label={`smallest k with ℓ = ${ell}`} />
          <DemoStat value={best ? `${grouped(best.k)} (ℓ = ${best.ell})` : 'none'} label="smallest k, best ℓ" />
          <DemoStat value={besselK ? grouped(besselK) : 'none'} label="smallest k, best one-dimensional weight" tone="amber" />
        </div>
        <LabeledSlider label="θ" min={0.5} max={1} step={0.0025} value={theta} displayValue={theta.toFixed(4)} onValueChange={setTheta} />
        <LabeledSlider label="ℓ, the extra power in GPY’s weight" min={1} max={30} step={1} value={ell} displayValue={String(ell)} onValueChange={(v) => setEll(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setTheta(p.theta)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <Legend>
          <Key colour={INK.twin}>GPY’s weight with this ℓ</Key>
          <Key colour={INK.prediction} dashed>
            best one-dimensional weight
          </Key>
          <Key colour={INK.proved} dashed>
            the finish line, 1
          </Key>
        </Legend>
        <DemoCallout tone={theta > 0.5 ? 'purple' : 'rose'}>
          {!(theta > 0.5)
            ? `At θ = ½, which is what the Bombieri–Vinogradov theorem gives, the purple curve rises towards (2ℓ + 1)/(ℓ + 1) × ½ = ${limit.toFixed(4)} and never crosses 1, for any ℓ. Even the best one-dimensional weight (amber) tops out below 1. GPY proved that gaps between primes are arbitrarily small compared with the average gap, but not bounded. Anything beyond ½ would be enough; that was the barrier Zhang broke.`
            : `With θ = ${theta.toFixed(4)} and ℓ = ${ell}, the purple curve levels off at θ(2ℓ + 1)/(ℓ + 1) = ${limit.toFixed(4)}${
                kHere ? ` and crosses 1 at k = ${grouped(kHere)}` : limit > 1 ? `, crossing 1 beyond k = 10⁴` : ', below 1: raise ℓ'
              }. The best choice of ℓ gives k = ${best ? grouped(best.k) : '—'}${H !== undefined ? `, so prime gaps of at most H(${best!.k}) = ${H} recur forever` : ''}; the optimal one-dimensional weight gives k = ${besselK ? grouped(besselK) : '—'}${
                HB !== undefined ? ` and gaps of at most ${HB}` : ''
              }. ${theta > 0.97 ? 'GPY sharpened (3.4) to show that for θ ≥ 0.971, as the Elliott–Halberstam conjecture would give, every admissible 6-tuple wins, as the amber curve does, so gaps of at most 16 would recur.' : theta < 0.53 ? 'Just above ½ the tuple has to be enormous, because the margin over ½ is tiny.' : ''}`}
        </DemoCallout>
        <DemoNote>
          Condition (3.4) of Goldston, Pintz and Yıldırım, “Primes in tuples I” (2005). The amber curve is (θ/2)·4k(k − 1)/j²<sub>k−2</sub>, with j<sub>ν</sub> the
          first zero of the Bessel function J<sub>ν</sub> (Polymath8a, Theorem 2.12).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
