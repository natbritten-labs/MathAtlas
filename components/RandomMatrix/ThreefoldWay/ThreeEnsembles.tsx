'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  densityHistogram,
  distanceToDensity,
  poissonSpacing,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import {
  PLOT,
  SYMMETRY_CLASSES,
  prepareCanvas,
  useSpacingSamples,
} from './surmise';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';

/**
 * The three classical spacing laws on one axis, with live data on top.
 *
 * The reader picks a symmetry class, the demo samples beta-ensemble spectra at
 * that beta, and the L1 distance to each of the four reference curves decides
 * which law the data follows. The point to see is that the four curves are
 * ordered: as beta rises the hump moves right and the weight near zero drains
 * away. Poisson, with no repulsion at all, peaks at zero.
 */

const S_MAX = 3;
const BINS = 30;
const TARGET_SPACINGS = 8000;

type Choice = 1 | 2 | 4;

export function ThreeEnsembles() {
  const [beta, setBeta] = useState<Choice>(1);
  const [size, setSize] = useState(250);
  const [seed, setSeed] = useState(20260101);
  const [showData, setShowData] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sample = useSpacingSamples({
    beta,
    size,
    seed,
    targetSpacings: TARGET_SPACINGS,
    chunk: 3,
    enabled: showData,
  });

  const histogram = useMemo(
    () => densityHistogram(sample.spacings, S_MAX, BINS),
    [sample.spacings],
  );

  const verdict = useMemo(() => {
    if (sample.spacings.length < 400) return null;
    const candidates = [
      ...SYMMETRY_CLASSES.map((c) => ({
        label: `β = ${c.beta} (${c.short})`,
        beta: c.beta as number,
        distance: distanceToDensity(histogram, (s) => wignerSurmise(s, c.beta)),
      })),
      {
        label: 'Poisson (no repulsion)',
        beta: 0,
        distance: distanceToDensity(histogram, poissonSpacing),
      },
    ];
    candidates.sort((a, b) => a.distance - b.distance);
    return candidates;
  }, [histogram, sample.spacings.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;

      const padLeft = 46;
      const padRight = 14;
      const padTop = 14;
      const padBottom = 32;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;
      // The β = 4 surmise peaks at ≈ 1.225, so the ceiling must sit above that
      // or the drawn curve flattens into a false plateau.
      const yMax = 1.3;
      const px = (s: number) => padLeft + (s / S_MAX) * plotW;
      const py = (p: number) => padTop + (1 - Math.min(p, yMax) / yMax) * plotH;

      // Grid and axes
      ctx.strokeStyle = PLOT.grid;
      ctx.lineWidth = 1;
      ctx.fillStyle = PLOT.label;
      ctx.font = '10px ui-monospace, monospace';
      for (let g = 0; g <= 1; g += 0.25) {
        ctx.beginPath();
        ctx.moveTo(padLeft, py(g));
        ctx.lineTo(width - padRight, py(g));
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(g.toFixed(2), padLeft - 6, py(g) + 3);
      }
      for (let s = 0; s <= S_MAX + 1e-9; s += 0.5) {
        ctx.beginPath();
        ctx.moveTo(px(s), padTop);
        ctx.lineTo(px(s), padTop + plotH);
        ctx.strokeStyle = s === 0 ? PLOT.axis : PLOT.grid;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(s.toFixed(1), px(s), height - 14);
      }
      ctx.textAlign = 'center';
      ctx.fillText('gap s, in units of the mean spacing', padLeft + plotW / 2, height - 3);

      // Histogram of the live sample
      if (showData && sample.spacings.length > 0) {
        const barW = plotW / BINS;
        for (let i = 0; i < BINS; i++) {
          const h = padTop + plotH - py(histogram.density[i]);
          ctx.fillStyle = 'rgba(34, 211, 238, 0.20)';
          ctx.fillRect(px(histogram.centres[i]) - barW / 2, py(histogram.density[i]), barW, h);
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px(histogram.centres[i]) - barW / 2, py(histogram.density[i]), barW, h);
        }
      }

      // Reference curves
      const curve = (f: (s: number) => number, colour: string, dashed: boolean, active: boolean) => {
        ctx.beginPath();
        ctx.setLineDash(dashed ? [5, 4] : []);
        ctx.lineWidth = active ? 3 : 1.5;
        ctx.globalAlpha = active ? 1 : 0.55;
        ctx.strokeStyle = colour;
        for (let i = 0; i <= 400; i++) {
          const s = (i / 400) * S_MAX;
          const p = px(s);
          const q = py(f(s));
          if (i === 0) ctx.moveTo(p, q);
          else ctx.lineTo(p, q);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      };

      curve(poissonSpacing, PLOT.poisson, true, false);
      for (const c of SYMMETRY_CLASSES) {
        curve((s) => wignerSurmise(s, c.beta), c.colour, false, showData && c.beta === beta);
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [beta, histogram, sample.spacings.length, showData]);

  const active = SYMMETRY_CLASSES.find((c) => c.beta === beta)!;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 340 }} />

      <div className="px-4 py-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-border text-[11px]">
        {SYMMETRY_CLASSES.map((c) => (
          <span key={c.beta} className="inline-flex items-center gap-1.5 text-foreground/80">
            <span className="w-4 h-0.5 rounded" style={{ background: c.colour }} />
            β = {c.beta} · {c.short}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-foreground/80">
          <span
            className="w-4 h-0.5 rounded"
            style={{ background: `repeating-linear-gradient(90deg, ${PLOT.poisson} 0 4px, transparent 4px 7px)` }}
          />
          Poisson
        </span>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SYMMETRY_CLASSES.map((c) => (
            <ToggleButton
              pressed={beta === c.beta}
              onPressedChange={() => setBeta(c.beta)}
              key={c.beta}
            >
              Sample β = {c.beta}
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            Resample
          </ActionButton>
          <ActionButton onClick={() => setShowData((v) => !v)}>
            {showData ? 'Curves only' : 'Show data'}
          </ActionButton>
        </div>

        <LabeledSlider
          label="Matrix size n"
          value={size}
          min={60}
          max={500}
          step={10}
          onValueChange={setSize}
          className="max-w-sm"
        />

        {showData && (
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground mb-2">
              {sample.running
                ? `Sampling… ${sample.matrices} matrices, ${sample.spacings.length.toLocaleString()} gaps so far.`
                : `${sample.matrices} matrices of size ${size}, ${sample.spacings.length.toLocaleString()} gaps. L1 distance from the histogram to each law:`}
            </p>
            {verdict && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {verdict.map((v, i) => (
                  <div
                    key={v.label}
                    className={`rounded p-2 ${
                      i === 0 ? 'bg-primary/10' : 'bg-card'
                    }`}
                  >
                    <div
                      className={`text-sm font-mono font-bold ${
                        i === 0
                          ? 'text-module'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {v.distance.toFixed(3)}
                    </div>
                    <div className="text-[10px] leading-tight text-muted-foreground">
                      {v.label}
                      {i === 0 && ' — best fit'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          The data comes from the tridiagonal β-ensemble at β = {beta}, which is
          exactly the {active.name.toLowerCase()} — {active.entries} matrices. Whichever
          β you sample, the smallest distance falls on the curve with the matching
          index and on no other. That is what makes this a classification rather
          than a family: the data tells you its own symmetry class.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
