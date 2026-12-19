'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT, superscript } from '@/components/CollatzConjecture/shared/chart';
import { BESIROGLU_2024, HOFFMANN_2022, computeOptimal, scalingLoss, type ScalingFit } from '@/lib/machine-learning/scaling';
import { Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * The Chinchilla scaling law L(N, D) = E + A/N^α + B/D^β with two published sets of constants.
 * For a compute budget C ≈ 6ND, the chart traces predicted loss against model size N (an
 * "isoFLOP" curve: every point costs the same to train), and marks each fit's best split.
 */

const FITS: { fit: ScalingFit; colour: string }[] = [
  { fit: HOFFMANN_2022, colour: INK.model },
  { fit: BESIROGLU_2024, colour: INK.truth },
];
const MODELS = [
  { name: 'Gopher (2021)', N: 280e9, D: 300e9 },
  { name: 'Chinchilla (2022)', N: 70e9, D: 1.4e12 },
];
const CHINCHILLA_C = 6 * 70e9 * 1.4e12;

const sci = (v: number) => {
  const e = Math.floor(Math.log10(v));
  return `${(v / 10 ** e).toFixed(1)} × 10${superscript(e)}`;
};
const big = (v: number) => (v >= 1e12 ? `${(v / 1e12).toFixed(2)}T` : v >= 1e9 ? `${(v / 1e9).toFixed(1)}B` : `${(v / 1e6).toFixed(0)}M`);

export function ScalingDemo() {
  const [logC, setLogC] = useState(Math.log10(CHINCHILLA_C));
  const C = 10 ** logC;
  const optima = FITS.map(({ fit }) => computeOptimal(fit, C));
  const nRange: [number, number] = [Math.log10(optima[0].N) - 1.5, Math.log10(optima[0].N) + 1.5];
  const curve = (fit: ScalingFit) =>
    Array.from({ length: 61 }, (_, i) => {
      const lx = nRange[0] + ((nRange[1] - nRange[0]) * i) / 60;
      const N = 10 ** lx;
      return [lx, scalingLoss(fit, N, C / 6 / N)] as const;
    });
  const curves = FITS.map(({ fit }) => curve(fit));
  const ys = curves.flat().map((p) => p[1]);
  const ticks = Array.from({ length: 4 }, (_, i) => Math.ceil(nRange[0]) + i).filter((t) => t <= nRange[1]);

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <LineChart
          label="Predicted loss against model size at a fixed compute budget, for two fits of the Chinchilla scaling law"
          xLabel="parameters N (log scale)"
          yLabel="predicted loss"
          xDomain={nRange}
          xTicks={ticks}
          formatX={(v) => `10${superscript(Math.round(v))}`}
          yDomain={[Math.min(...ys) - 0.02, Math.min(Math.max(...ys), Math.min(...ys) + 0.6)]}
          height={220}
          series={curves.map((c, i) => ({ points: c, colour: FITS[i].colour }))}
        >
          {(sx, sy) => (
            <g>
              {optima.map((o, i) => (
                <circle key={i} cx={sx(Math.log10(o.N))} cy={sy(o.loss)} r={5} fill={FITS[i].colour} stroke={INK.background} strokeWidth={2} />
              ))}
            </g>
          )}
        </LineChart>
        <Legend items={FITS.map(({ fit, colour }) => ({ colour, label: `${fit.label}; dot: best split`, line: true }))} />
      </div>
      <DemoControls>
        <LabeledSlider label="Training compute C (FLOPs)" value={logC} displayValue={sci(C)} min={19} max={27} step={0.05} onValueChange={setLogC} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" style={{ color: INK.text }}>
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="py-1 pr-3 font-normal">Fit</th>
                <th className="py-1 pr-3 font-normal">best N</th>
                <th className="py-1 pr-3 font-normal">best D (tokens)</th>
                <th className="py-1 pr-3 font-normal">tokens per parameter</th>
                <th className="py-1 font-normal">loss</th>
              </tr>
            </thead>
            <tbody>
              {FITS.map(({ fit, colour }, i) => (
                <tr key={fit.label} className="border-t border-border/50">
                  <td className="py-1 pr-3" style={{ color: colour }}>
                    {fit.label}
                  </td>
                  <td className="py-1 pr-3 font-mono">{big(optima[i].N)}</td>
                  <td className="py-1 pr-3 font-mono">{big(optima[i].D)}</td>
                  <td className="py-1 pr-3 font-mono">{(optima[i].D / optima[i].N).toFixed(0)}</td>
                  <td className="py-1 font-mono">{optima[i].loss.toFixed(3)}</td>
                </tr>
              ))}
              {MODELS.map((m) => (
                <tr key={m.name} className="border-t border-border/50" style={{ color: INK.dim }}>
                  <td className="py-1 pr-3">{m.name}</td>
                  <td className="py-1 pr-3 font-mono">{big(m.N)}</td>
                  <td className="py-1 pr-3 font-mono">{big(m.D)}</td>
                  <td className="py-1 pr-3 font-mono">{(m.D / m.N).toFixed(1)}</td>
                  <td className="py-1 font-mono">{FITS.map(({ fit }) => scalingLoss(fit, m.N, m.D).toFixed(3)).join(' / ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          At {sci(C)} FLOPs, the two fits put the best model at {big(optima[0].N)} and {big(optima[1].N)} parameters, trained on {(optima[0].D / optima[0].N).toFixed(0)} and{' '}
          {(optima[1].D / optima[1].N).toFixed(0)} tokens per parameter. Both curves are flat near their minimum, so a model a few times too large or too small loses little. Gopher
          and Chinchilla cost about the same to train; both fits predict the smaller model trained on more data does better.
        </DemoCallout>
        <DemoNote>
          Losses are each fit&apos;s predictions in nats per token on DeepMind&apos;s training data, not measured scores, and are not comparable with other datasets or
          tokenisers. Compute C ≈ 6ND. Gopher and Chinchilla rows: last column gives the predictions of the two fits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
