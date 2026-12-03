'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  densityHistogram,
  distanceToDensity,
  moments,
  poissonSpacing,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import { PLOT, prepareCanvas, useSpacingSamples } from '../ThreefoldWay/surmise';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  LabeledSlider,
} from '@/components/shared/DemoControls';

/**
 * A large beta = 1 sample against the surmise, with the fit quantified.
 *
 * The honest reading of this demo, said plainly in the caption: it shows that
 * the theory is self-consistent. Spacings drawn from a real symmetric random
 * matrix follow the beta = 1 surmise, and the agreement improves as the sample
 * grows, which is the signature of the right law rather than a lucky one. The
 * historical claim — that measured neutron resonance data follows the same
 * curve — is cited in the lesson, not reproduced here.
 */

const S_MAX = 3;
const BINS = 30;
const TARGET_SPACINGS = 34000;

export function SpacingsMatchTheory() {
  const [seed, setSeed] = useState(760001);
  const [size, setSize] = useState(400);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [history, setHistory] = useState<{ count: number; goe: number; poisson: number }[]>([]);

  const sample = useSpacingSamples({
    beta: 1,
    size,
    seed,
    targetSpacings: TARGET_SPACINGS,
    chunk: 4,
  });

  const histogram = useMemo(
    () => densityHistogram(sample.spacings, S_MAX, BINS),
    [sample.spacings],
  );

  const fit = useMemo(() => {
    if (sample.spacings.length < 500) return null;
    return {
      goe: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
      gue: distanceToDensity(histogram, (s) => wignerSurmise(s, 2)),
      poisson: distanceToDensity(histogram, poissonSpacing),
      mean: moments(sample.spacings).mean,
      variance: moments(sample.spacings).variance,
    };
  }, [histogram, sample.spacings]);

  /* Record the fit at a ladder of sample sizes, so the reader can see it improve. */
  useEffect(() => {
    setHistory([]);
  }, [seed, size]);

  useEffect(() => {
    if (!fit) return;
    const milestones = [1000, 4000, 12000, 34000];
    const reached = milestones.filter((m) => sample.spacings.length >= m);
    setHistory((previous) => {
      const have = new Set(previous.map((h) => h.count));
      const additions = reached
        .filter((m) => !have.has(m))
        .map((m) => ({ count: m, goe: fit.goe, poisson: fit.poisson }));
      return additions.length === 0 ? previous : [...previous, ...additions];
    });
  }, [fit, sample.spacings.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;
      const padLeft = 46;
      const padRight = 14;
      const padTop = 16;
      const padBottom = 32;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;
      const yMax = 1.15;
      const px = (s: number) => padLeft + (s / S_MAX) * plotW;
      const py = (p: number) => padTop + (1 - Math.min(p, yMax) / yMax) * plotH;

      ctx.font = '10px ui-monospace, monospace';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 1; g += 0.25) {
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
      ctx.fillText('level spacing, in units of the mean', padLeft + plotW / 2, height - 4);

      if (sample.spacings.length > 0) {
        const barW = plotW / BINS;
        for (let i = 0; i < BINS; i++) {
          const top = py(histogram.density[i]);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
          ctx.fillRect(px(histogram.centres[i]) - barW / 2, top, barW, padTop + plotH - top);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
          ctx.strokeRect(px(histogram.centres[i]) - barW / 2, top, barW, padTop + plotH - top);
        }
      }

      const curve = (f: (s: number) => number, colour: string, dashed: boolean) => {
        ctx.beginPath();
        ctx.setLineDash(dashed ? [5, 4] : []);
        ctx.lineWidth = dashed ? 1.6 : 3;
        ctx.strokeStyle = colour;
        for (let i = 0; i <= 400; i++) {
          const s = (i / 400) * S_MAX;
          const q = py(f(s));
          if (i === 0) ctx.moveTo(px(s), q);
          else ctx.lineTo(px(s), q);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };

      curve(poissonSpacing, PLOT.poisson, true);
      curve((s) => wignerSurmise(s, 1), '#22d3ee', false);

      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('Wigner surmise, β = 1', px(1.35), py(0.95));
      ctx.fillStyle = PLOT.poisson;
      ctx.fillText('Poisson', px(2.1), py(0.28));
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [histogram, sample.spacings.length]);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 340 }} />

      <DemoControls>
        <div className="flex flex-wrap gap-2 items-end">
          <LabeledSlider
            label="Matrix size n"
            value={size}
            min={100}
            max={600}
            step={50}
            onValueChange={setSize}
            className="flex-1 min-w-[12rem]"
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            Resample
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          {sample.running
            ? `Sampling… ${sample.matrices} matrices, ${sample.spacings.length.toLocaleString()} spacings.`
            : `${sample.matrices} matrices of size ${size} — ${sample.spacings.length.toLocaleString()} level spacings.`}
        </p>

        {fit && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Cell accent value={fit.goe.toFixed(3)} label="L1 distance to the β = 1 surmise" />
            <Cell value={fit.gue.toFixed(3)} label="to the β = 2 surmise" />
            <Cell value={fit.poisson.toFixed(3)} label="to Poisson" />
            <Cell value={fit.variance.toFixed(3)} label="variance of the spacings — surmise says 0.273" />
          </div>
        )}

        {history.length > 1 && (
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground mb-2">
              How the fit improved as the sample grew:
            </p>
            <div className="space-y-1">
              {history.map((h) => (
                <div key={h.count} className="flex items-center gap-2 text-[11px]">
                  <span className="w-20 shrink-0 font-mono text-muted-foreground text-right">
                    {h.count.toLocaleString()}
                  </span>
                  <span className="flex-1 h-2 rounded bg-muted overflow-hidden">
                    <span
                      className="block h-full bg-cyan-500"
                      style={{ width: `${Math.min(100, (h.goe / 0.12) * 100)}%` }}
                    />
                  </span>
                  <span className="w-24 shrink-0 font-mono text-foreground/80">
                    {h.goe.toFixed(3)} vs {h.poisson.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              The distance to the surmise shrinks with sample size; the distance to
              Poisson does not budge. That asymmetry is the point — a wrong law
              does not get better with more data.
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          <strong>What this does and does not show.</strong> Every spacing here
          came from a random matrix, so this establishes that the theory is
          internally consistent: real symmetric random matrices really do produce
          the β = 1 curve, and the agreement improves rather than plateaus. The
          claim that <em>measured</em> neutron resonances follow the same curve is
          a claim about experimental data, made in the lesson text and resting on
          published compilations — it is cited there, not reproduced here.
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
