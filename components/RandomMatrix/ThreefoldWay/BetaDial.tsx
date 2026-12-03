'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  densityHistogram,
  distanceToDensity,
  moments,
  poissonSpacing,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import {
  PLOT,
  SYMMETRY_CLASSES,
  generalWignerSurmise,
  prepareCanvas,
  surmiseVariance,
  useSpacingSamples,
} from './surmise';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  RangeInput,
} from '@/components/shared/DemoControls';

/**
 * beta, taken off its leash.
 *
 * The Dumitriu-Edelman tridiagonal form needs beta only as a number of degrees
 * of freedom in a chi distribution, and a chi distribution does not care whether
 * that number is an integer. So the sampler in `lib/random-matrix/ensembles.ts`
 * already accepts any beta > 0, and the spacing distribution moves continuously
 * as beta does. Only 1, 2 and 4 come from a symmetry; the rest is a mathematical
 * continuation, which the caption says plainly.
 */

const S_MAX = 3;
const BINS = 30;
const TARGET_SPACINGS = 6000;
const MIN_BETA = 0.5;
const MAX_BETA = 6;

export function BetaDial() {
  const [beta, setBeta] = useState(2);
  const [seed, setSeed] = useState(770011);
  const [showClassical, setShowClassical] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sample = useSpacingSamples({
    beta,
    size: 220,
    seed,
    targetSpacings: TARGET_SPACINGS,
    chunk: 4,
  });

  const histogram = useMemo(
    () => densityHistogram(sample.spacings, S_MAX, BINS),
    [sample.spacings],
  );

  const stats = useMemo(() => {
    if (sample.spacings.length < 1000) return null;
    const m = moments(sample.spacings);
    const classical = SYMMETRY_CLASSES.map((c) => ({
      beta: c.beta,
      short: c.short,
      distance: distanceToDensity(histogram, (s) => wignerSurmise(s, c.beta)),
    })).sort((a, b) => a.distance - b.distance);
    return {
      measuredVariance: m.variance,
      predictedVariance: surmiseVariance(beta),
      toOwnSurmise: distanceToDensity(histogram, (s) => generalWignerSurmise(s, beta)),
      toPoisson: distanceToDensity(histogram, poissonSpacing),
      nearest: classical[0],
      runnerUp: classical[1],
    };
  }, [histogram, sample.spacings, beta]);

  const nearClassical = SYMMETRY_CLASSES.find((c) => Math.abs(c.beta - beta) < 0.05);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;
      const padLeft = 44;
      const padRight = 12;
      const padTop = 14;
      const padBottom = 30;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;
      // The general-β surmise peaks near 1.46 at the dial's top (β ≈ 6), so the
      // ceiling must sit above that or the drawn curve is clipped flat.
      const yMax = 1.5;
      const px = (s: number) => padLeft + (s / S_MAX) * plotW;
      const py = (p: number) => padTop + (1 - Math.min(p, yMax) / yMax) * plotH;

      ctx.font = '10px ui-monospace, monospace';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 1.25; g += 0.25) {
        ctx.strokeStyle = PLOT.grid;
        ctx.beginPath();
        ctx.moveTo(padLeft, py(g));
        ctx.lineTo(width - padRight, py(g));
        ctx.stroke();
        ctx.fillStyle = PLOT.label;
        ctx.textAlign = 'right';
        ctx.fillText(g.toFixed(2), padLeft - 6, py(g) + 3);
      }
      for (let s = 0; s <= S_MAX + 1e-9; s += 0.5) {
        ctx.fillStyle = PLOT.label;
        ctx.textAlign = 'center';
        ctx.fillText(s.toFixed(1), px(s), height - 16);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = PLOT.label;
      ctx.fillText('gap s, in units of the mean spacing', padLeft + plotW / 2, height - 4);

      // Faint classical curves for reference.
      if (showClassical) {
        for (const c of SYMMETRY_CLASSES) {
          ctx.beginPath();
          ctx.globalAlpha = 0.34;
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = c.colour;
          for (let i = 0; i <= 300; i++) {
            const s = (i / 300) * S_MAX;
            const q = py(wignerSurmise(s, c.beta));
            if (i === 0) ctx.moveTo(px(s), q);
            else ctx.lineTo(px(s), q);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // Data.
      if (sample.spacings.length > 0) {
        const barW = plotW / BINS;
        for (let i = 0; i < BINS; i++) {
          const top = py(histogram.density[i]);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.20)';
          ctx.fillRect(px(histogram.centres[i]) - barW / 2, top, barW, padTop + plotH - top);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
          ctx.strokeRect(px(histogram.centres[i]) - barW / 2, top, barW, padTop + plotH - top);
        }
      }

      // The live surmise at this beta.
      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = nearClassical ? nearClassical.colour : '#e2e8f0';
      for (let i = 0; i <= 400; i++) {
        const s = (i / 400) * S_MAX;
        const q = py(generalWignerSurmise(s, beta));
        if (i === 0) ctx.moveTo(px(s), q);
        else ctx.lineTo(px(s), q);
      }
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`β = ${beta.toFixed(1)}`, width - padRight - 6, padTop + 14);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [beta, histogram, sample.spacings.length, showClassical, nearClassical]);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 320 }} />

      <DemoControls>
        <label className="block">
          <span className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Dyson index β</span>
            <span className="font-mono">
              {beta.toFixed(1)}
              {nearClassical ? ` — ${nearClassical.short}` : ' — not a symmetry class'}
            </span>
          </span>
          <RangeInput
            className="w-full"
            min={MIN_BETA * 10}
            max={MAX_BETA * 10}
            step={1}
            value={Math.round(beta * 10)}
            onChange={(e) => setBeta(parseInt(e.target.value, 10) / 10)}
          />
          <span className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
            <span>{MIN_BETA}</span>
            <span>{MAX_BETA}</span>
          </span>
        </label>

        <div className="flex flex-wrap gap-2">
          {SYMMETRY_CLASSES.map((c) => (
            <ActionButton onClick={() => setBeta(c.beta)} key={c.beta}>
              Snap to β = {c.beta}
            </ActionButton>
          ))}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            Resample
          </ActionButton>
          <ActionButton onClick={() => setShowClassical((v) => !v)}>
            {showClassical ? 'Hide 1, 2, 4' : 'Show 1, 2, 4'}
          </ActionButton>
        </div>

        {stats ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Cell
              accent
              value={stats.measuredVariance.toFixed(3)}
              label={`measured variance of the gaps — surmise predicts ${stats.predictedVariance.toFixed(3)}`}
            />
            <Cell value={stats.toOwnSurmise.toFixed(3)} label={`L1 to the β = ${beta.toFixed(1)} surmise`} />
            <Cell value={stats.toPoisson.toFixed(3)} label="L1 to Poisson, for scale" />
            <Cell
              value={`β = ${stats.nearest.beta}`}
              label={`nearest classical curve (${stats.nearest.distance.toFixed(3)}), then β = ${stats.runnerUp.beta} (${stats.runnerUp.distance.toFixed(3)})`}
            />
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Sampling… {sample.spacings.length.toLocaleString()} gaps.
          </p>
        )}

        <div className="bg-primary/10 rounded-lg p-4">
          <p className="text-sm text-foreground/80">
            <strong>Try it:</strong> Drag β slowly from one end to the other. The
            hump slides right and narrows without ever jumping — the measured
            variance of the gaps falls from about 0.41 at β = 0.5 to about 0.07 at
            β = 6, matching the predicted value to within a percent or two from
            β = 1 upwards. Below β = 1 the two separate a little: the surmise is a
            2×2 formula, and weak repulsion is where it is worst. Park the dial at
            β = 3 and watch the classification give up — the data sits between the
            GUE and GSE curves, about 0.13 from one and 0.15 from the other.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Nothing here needed β to be 1, 2 or 4. The tridiagonal construction puts
          β into a chi distribution as a number of degrees of freedom, and that
          number can be anything positive — the matrix model for general β was
          written down in the early 2000s, decades after the classification. So β
          is best read as a repulsion strength that happens to be pinned to three
          values by physics. The values 1, 2 and 4 are the ones a symmetry can
          produce; every other β on this slider is a legitimate probability
          distribution with no symmetry behind it.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Cell({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className={`rounded p-2 ${accent ? 'bg-primary/10' : 'bg-muted/50'}`}>
      <div
        className={`text-lg font-mono font-bold ${
          accent ? 'text-module' : 'text-foreground'
        }`}
      >
        {value}
      </div>
      <div className="text-[10px] leading-tight text-muted-foreground">{label}</div>
    </div>
  );
}
