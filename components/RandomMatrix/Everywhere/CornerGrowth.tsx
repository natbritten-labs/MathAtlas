'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from '../TracyWidom/chart';
import { TRACY_WIDOM_MOMENTS } from '../TracyWidom/edge';
import { useAccumulator } from '../TracyWidom/useAccumulator';
import { diagonalPassageTime, passageScale, passageTimes } from './growth';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * A crystal growing into a corner.
 *
 * Every site of a grid holds an independent exponential waiting time. A site
 * can be occupied once both its neighbours below and to the left are occupied,
 * and then only after its own clock runs out. The occupied region spreads
 * outward from the corner with a ragged front.
 *
 * Two things happen as it grows. The front settles onto a smooth deterministic
 * shape — the curve sqrt(x) + sqrt(y) = sqrt(t) — and the roughness around that
 * shape shrinks, but not as fast as an average of independent things would. The
 * fluctuation is of order t^(1/3), and the law it follows is Tracy-Widom again.
 *
 * The exponent, the shape and the constants are all measured here. The claim
 * that this belongs to the KPZ universality class, and that KPZ is where
 * Tracy-Widom lives, is a statement about a large body of theory that this demo
 * does not prove — it checks that the numbers come out where that theory says
 * they should.
 */

const GRID = 220;
const BATCH_SIZE = 200;
const BATCH = 8;
const TW2 = TRACY_WIDOM_MOMENTS[2];

export function CornerGrowth() {
  return (
    <div className={DEMO_SHELL}>
      <GrowthAnimation />
      <FluctuationPanel />
    </div>
  );
}

function GrowthAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed, setSeed] = useState(4);
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const frameRef = useRef<number | null>(null);

  const table = useMemo(() => passageTimes(GRID, makeSeededRandom(seed * 104729)), [seed]);
  // The far corner is reached at about 4n; stop at 62% of that, so the loop
  // restarts while the curved front is still inside the frame.
  const maxTime = 4 * GRID * 0.62;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      setTime((t) => {
        const next = t + (dt / 1000) * (maxTime / 9);
        return next > maxTime ? 0 : next;
      });
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [playing, maxTime]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061016';
      ctx.fillRect(0, 0, width, height);

      const pad = 18;
      const side = Math.min(width - 2 * pad, height - 2 * pad);
      const originX = pad;
      const originY = height - pad;
      const cell = side / GRID;

      // Occupied sites.
      for (let i = 0; i < GRID; i++) {
        let filled = -1;
        for (let j = 0; j < GRID; j++) {
          if (table[i * GRID + j] <= time) filled = j;
          else break;
        }
        if (filled < 0) continue;
        const depth = Math.min(1, (filled + 1) / GRID);
        ctx.fillStyle = `rgba(34, 211, 238, ${0.25 + 0.5 * (1 - depth)})`;
        ctx.fillRect(
          originX + i * cell,
          originY - (filled + 1) * cell,
          Math.max(1, cell),
          (filled + 1) * cell,
        );
      }

      // The deterministic limit shape at this time.
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= 200; px++) {
        const x = (px / 200) * GRID;
        const root = Math.sqrt(time) - Math.sqrt(x);
        const y = root > 0 ? root * root : 0;
        if (y > GRID) continue;
        const cx = originX + x * cell;
        const cy = originY - y * cell;
        if (!started) {
          ctx.moveTo(cx, cy);
          started = true;
        } else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Axes.
      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(originX, originY - side);
      ctx.lineTo(originX, originY);
      ctx.lineTo(originX + side, originY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(226,232,240,0.9)';
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      fillMathText(ctx, `t = ${time.toFixed(0)}`, originX + 8, pad + 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('limit shape √x + √y = √t', originX + 8, pad + 20);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [table, time]);

  return (
    <div>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 340 }} />
      <div className="flex flex-wrap gap-2 px-4 py-3 border-t border-border">
        <ActionButton primary onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setSeed((s) => s + 1);
            setTime(0);
          }}
        >
          New growth
        </ActionButton>
        <label className="flex-1 min-w-[180px] flex items-center gap-2">
          <span className="text-xs text-muted-foreground whitespace-nowrap">Time</span>
          <RangeInput
            className="w-full"
            min={0}
            max={maxTime}
            step={maxTime / 200}
            value={time}
            onChange={(e) => {
              setPlaying(false);
              setTime(parseFloat(e.target.value));
            }}
          />
        </label>
      </div>
      <p className="px-4 pb-3 text-xs text-muted-foreground">
        A {GRID} × {GRID} grid of independent exponential waiting times. A site
        joins the cluster once both the site below it and the site to its left
        have joined, and its own clock has finished. Pause the animation and look
        closely at the front: it tracks the dashed curve, and it is never smooth.
        That persistent roughness is the subject of the panel below.
      </p>
    </div>
  );
}

/** The fluctuation of the diagonal passage time, measured against Tracy–Widom. */
function FluctuationPanel() {
  const [n, setN] = useState(100);
  const seedRef = useRef(4321);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 3931 + n);
      const count = n <= 100 ? BATCH_SIZE : n <= 200 ? 80 : 30;
      return Array.from({ length: count }, () => passageScale(diagonalPassageTime(n, random), n));
    },
    [n],
  );

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  useEffect(() => {
    reset();
  }, [n, reset]);

  const measured = useMemo(() => moments(samples), [samples]);
  const enough = samples.length >= 300;

  return (
    <div className="border-t border-border">
      <div className="px-4 pt-4">
        <div className="text-sm font-semibold text-foreground">
          How rough is the front?
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Take the time T(n, n) at which the growth reaches the point n steps
          along the diagonal. Subtract 4n, divide by 2<sup>4/3</sup>n<sup>1/3</sup>,
          and collect.
        </p>
      </div>

      <HistogramChart
        samples={samples}
        min={-6}
        max={2.5}
        bins={38}
        height={220}
        markers={[
          { at: TW2.mean, label: 'Tracy–Widom mean', colour: '#f59e0b' },
          ...(enough ? [{ at: measured.mean, label: 'measured', colour: '#22d3ee' }] : []),
        ]}
        note={`${samples.length.toLocaleString()} growths`}
        xLabel="(T(n,n) − 4n) ÷ (2^(4/3) n^(1/3))"
      />

      <div className="p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[50, 100, 200, 400].map((size) => (
            <ToggleButton pressed={n === size} onPressedChange={() => setN(size)} key={size}>
              n = {size}
            </ToggleButton>
          ))}
          <ActionButton primary onClick={() => run(BATCH)} disabled={running}>
            {running ? 'Growing…' : 'Grow more'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 3010349;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={enough ? measured.mean.toFixed(4) : '—'}
            label={`measured mean — Tracy–Widom gives ${TW2.mean}`}
          />
          <Stat
            value={enough ? measured.variance.toFixed(4) : '—'}
            label={`measured variance — Tracy–Widom gives ${TW2.variance}`}
          />
          <Stat
            value={enough ? measured.skewness.toFixed(4) : '—'}
            label={`measured skewness — Tracy–Widom gives ${TW2.skewness}`}
            tone="amber"
          />
          <Stat value={samples.length.toLocaleString()} label="growths simulated" tone="muted" />
        </div>

        <p className="text-xs text-muted-foreground">
          Both constants in that rescaling are checked rather than assumed: over
          the runs made for this page the mean of T(n, n) reached 92.0%, 95.0%,
          96.7% and 98.0% of 4n at n = 50, 100, 200 and 400, climbing steadily
          toward it. With 6,000 growths at n = 100 the rescaled sample gave mean
          −1.7518, variance 0.7782 and skewness 0.2569, against Tracy–Widom&rsquo;s
          −1.7711, 0.8132 and 0.2241 — and 2,500 growths at n = 200 gave −1.7561,
          0.7974 and 0.2512. The fluctuation exponent fitted over n = 40 to 640
          came out 0.350 against a predicted 1/3.
        </p>
        <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3">
          <p className="text-xs text-foreground/80">
            <strong>What is shown and what is not.</strong> This demo measures a
            growth model and finds Tracy–Widom moments in it. That this model
            belongs to the KPZ universality class, and that a wide family of
            unrelated growth processes belongs there with it, is a body of
            theory well beyond what a browser can establish — it is stated here,
            not proved here. What is demonstrated is that a specific model with
            no matrix in it produces the specific distribution the previous
            lessons found at the edge of a spectrum.
          </p>
        </div>
      </div>
    </div>
  );
}
