'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { poissonSpacing, wignerSurmise } from '@/lib/random-matrix/statistics';
import { PLOT, SYMMETRY_CLASSES, logLogSlope, prepareCanvas } from './surmise';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';

/**
 * The s^beta law, on log axes, where a power becomes a straight line.
 *
 * A power law y = C x^k plots as a line of gradient k against log x, so the
 * three ensembles should appear as three straight lines of visibly different
 * steepness, and Poisson — which does not vanish at zero at all — as a flat one.
 *
 * The gradients are fitted, not drawn in. Shrinking the window towards zero
 * drives them to exactly 1, 2 and 4; on a wide window they read low, because the
 * Gaussian factor exp(-c s^2) has started to bend the curve down. The demo shows
 * the number it measures either way.
 */

const DECADE_MIN = -3.2; // log10 of the smallest s plotted
const DECADE_MAX = 0.3;

interface FitRow {
  beta: number;
  label: string;
  colour: string;
  fitted: number;
}

export function RepulsionExponent() {
  const [windowTop, setWindowTop] = useState(-1); // log10 of the fit window's right edge
  const [windowDecades, setWindowDecades] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const lo = Math.pow(10, windowTop - windowDecades);
  const hi = Math.pow(10, windowTop);

  const fits = useMemo<FitRow[]>(() => {
    const samplePoints = (f: (s: number) => number) =>
      Array.from({ length: 41 }, (_, i) => {
        const s = lo * Math.pow(hi / lo, i / 40);
        return { x: s, y: f(s) };
      });
    return [
      ...SYMMETRY_CLASSES.map((c) => ({
        beta: c.beta as number,
        label: `β = ${c.beta} · ${c.short}`,
        colour: c.colour,
        fitted: logLogSlope(samplePoints((s) => wignerSurmise(s, c.beta))),
      })),
      {
        beta: 0,
        label: 'Poisson',
        colour: PLOT.poisson,
        fitted: logLogSlope(samplePoints(poissonSpacing)),
      },
    ];
  }, [lo, hi]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;

      const padLeft = 50;
      const padRight = 14;
      const padTop = 14;
      const padBottom = 34;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;
      const yMin = -13;
      const yMax = 1.2;
      const px = (logS: number) =>
        padLeft + ((logS - DECADE_MIN) / (DECADE_MAX - DECADE_MIN)) * plotW;
      const py = (logP: number) =>
        padTop + (1 - (Math.max(logP, yMin) - yMin) / (yMax - yMin)) * plotH;

      // Highlight the fitting window.
      ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
      const left = px(Math.max(DECADE_MIN, windowTop - windowDecades));
      ctx.fillRect(left, padTop, px(windowTop) - left, plotH);

      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = PLOT.label;
      for (let d = -13; d <= 1; d += 2) {
        ctx.strokeStyle = PLOT.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, py(d));
        ctx.lineTo(width - padRight, py(d));
        ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(`10${superscript(d)}`, padLeft - 6, py(d) + 3);
      }
      for (let d = -3; d <= 0; d += 1) {
        ctx.strokeStyle = PLOT.grid;
        ctx.beginPath();
        ctx.moveTo(px(d), padTop);
        ctx.lineTo(px(d), padTop + plotH);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(`10${superscript(d)}`, px(d), height - 16);
      }
      ctx.textAlign = 'center';
      ctx.fillText('gap s (log scale)', padLeft + plotW / 2, height - 4);
      ctx.save();
      ctx.translate(11, padTop + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('p(s)', 0, 0);
      ctx.restore();

      const curve = (f: (s: number) => number, colour: string) => {
        ctx.beginPath();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = colour;
        let started = false;
        for (let i = 0; i <= 500; i++) {
          const logS = DECADE_MIN + (i / 500) * (DECADE_MAX - DECADE_MIN);
          const p = f(Math.pow(10, logS));
          if (p <= 0) continue;
          const logP = Math.log10(p);
          if (logP < yMin) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(px(logS), py(logP));
            started = true;
          } else ctx.lineTo(px(logS), py(logP));
        }
        ctx.stroke();
      };

      curve(poissonSpacing, PLOT.poisson);
      for (const c of SYMMETRY_CLASSES) curve((s) => wignerSurmise(s, c.beta), c.colour);

      // Slope labels at the left edge of each curve.
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      for (const c of SYMMETRY_CLASSES) {
        const s = Math.pow(10, DECADE_MIN + 0.12);
        const logP = Math.log10(wignerSurmise(s, c.beta));
        if (logP < yMin) continue;
        ctx.fillStyle = c.colour;
        ctx.fillText(`slope ${c.beta}`, px(DECADE_MIN + 0.12) + 6, py(logP) - 6);
      }
      ctx.fillStyle = PLOT.poisson;
      ctx.fillText('slope 0', px(DECADE_MIN + 0.12) + 6, py(Math.log10(poissonSpacing(0.001))) - 6);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [windowTop, windowDecades]);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 380 }} />

      <DemoControls>
        <div className="grid sm:grid-cols-2 gap-4">
          <LabeledSlider
            label="Fit window, right edge"
            value={windowTop * 10}
            displayValue={<>s = {hi.toExponential(1)}</>}
            min={-30}
            max={0}
            step={1}
            onValueChange={(v) => setWindowTop(v / 10)}
          />
          <LabeledSlider
            label="Window width"
            value={windowDecades}
            displayValue={<>{windowDecades} decade{windowDecades > 1 ? 's' : ''}</>}
            min={1}
            max={2}
            step={1}
            onValueChange={setWindowDecades}
          />
        </div>

        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground mb-2">
            Least-squares gradient of log p(s) against log s, fitted over{' '}
            <span className="font-mono">
              {lo.toExponential(1)} ≤ s ≤ {hi.toExponential(1)}
            </span>
            :
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {fits.map((f) => (
              <div key={f.label} className="rounded p-2 bg-card">
                <div className="text-lg font-mono font-bold" style={{ color: f.colour }}>
                  {f.fitted.toFixed(3)}
                </div>
                <div className="text-[10px] leading-tight text-muted-foreground">
                  {f.label} — predicted {f.beta}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-primary/10 rounded-lg p-4">
          <p className="text-sm text-foreground/80">
            <strong>Try it:</strong> Slide the window down towards zero. The three
            fitted gradients converge on 1.000, 2.000 and 4.000 — measured, not
            drawn in. Slide it up towards s = 1 and they all read low, because
            that far out the exponential factor has taken over and the curve is no
            longer a pure power. Poisson stays near zero throughout: it has no
            repulsion to measure.
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Three curves, three gradients, and nothing in between them. A power law
          s<sup>β</sup> is a straight line on these axes with gradient β, so the
          picture is the classification: the exponent is an integer you can read
          off a graph, and it takes exactly the values 1, 2 and 4.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

function superscript(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPTS[c] ?? c)
    .join('');
}
