'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  goeSpectrum,
  makeSeededRandom,
  semicircleDensity,
} from '@/lib/random-matrix/ensembles';
import {
  coulombResidual,
  coulombStep,
  hermiteEquilibrium,
  scatterCharges,
} from './coulombGas';
import { spectrumHistogram } from './spectrumHistogram';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Why a semicircle: the eigenvalues behave like charges on a wire.
 *
 * Scatter charges anywhere you like, switch on a logarithmic repulsion and a
 * quadratic well, and let go. They settle into the semicircle. Switch either
 * force off and they do not — repulsion alone blows them apart, confinement
 * alone crushes them to a point.
 *
 * The comparison drawn against the settled positions is the exact minimiser,
 * sqrt(2/n) times the roots of the Hermite polynomial H_n, computed by a
 * completely separate route (a tridiagonal eigenvalue problem). If the flow and
 * the closed form ever parted company, this demo would show it.
 */

const CANVAS_HEIGHT = 300;
const STEPS_PER_FRAME = 6;

export function WhyASemicircle() {
  const [charges, setCharges] = useState(60);
  const [confine, setConfine] = useState(true);
  const [repel, setRepel] = useState(true);
  const [running, setRunning] = useState(true);
  const [seed, setSeed] = useState(707);
  const [showMatrix, setShowMatrix] = useState(false);
  const [stats, setStats] = useState({
    residual: 0,
    deviation: 0,
    span: 0,
    steps: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionsRef = useRef<number[]>([]);
  const stepsRef = useRef(0);
  const frameRef = useRef(0);
  const exactRef = useRef<number[]>([]);
  const matrixRef = useRef<number[]>([]);

  /* Reset whenever the experiment itself changes. */
  useEffect(() => {
    const random = makeSeededRandom(seed);
    positionsRef.current = scatterCharges(charges, random);
    exactRef.current = hermiteEquilibrium(charges);
    matrixRef.current = goeSpectrum(
      Math.min(charges, 200),
      makeSeededRandom(seed + 1),
    );
    stepsRef.current = 0;
    setStats({ residual: 0, deviation: 0, span: 0, steps: 0 });
  }, [charges, seed]);

  const drawRef = useRef<() => void>(() => {});

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#061016';
    ctx.fillRect(0, 0, width, height);

    const positions = positionsRef.current;
    const exact = exactRef.current;
    const padX = 26;
    const viewMax = 3.2;
    const toX = (v: number) =>
      padX + ((v + viewMax) / (2 * viewMax)) * (width - 2 * padX);

    const wireY = 78;
    const histTop = 128;
    const histBottom = height - 28;

    // The well, sketched behind the wire.
    if (confine) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let px = 0; px <= 200; px++) {
        const v = -viewMax + (px / 200) * 2 * viewMax;
        const y = wireY - 46 + (v * v) / (viewMax * viewMax) * 44;
        if (px === 0) ctx.moveTo(toX(v), y);
        else ctx.lineTo(toX(v), y);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('confining well  V(x) = x²/2', padX, 20);
    } else {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.85)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('no well — nothing holds them in', padX, 20);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = repel
      ? 'rgba(148, 163, 184, 0.6)'
      : 'rgba(251, 113, 133, 0.85)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(
      repel ? 'repulsion  −log|xᵢ − xⱼ|' : 'no repulsion — nothing keeps them apart',
      width - padX,
      20,
    );

    // The wire.
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, wireY);
    ctx.lineTo(width - padX, wireY);
    ctx.stroke();

    // The exact equilibrium, as faint targets.
    if (confine && repel) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const v of exact) {
        ctx.moveTo(toX(v), wireY + 4);
        ctx.lineTo(toX(v), wireY + 12);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.75)';
      ctx.font = '9px system-ui, sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, 'exact minimiser: √(2/N) × roots of H_N', padX, wireY + 25);
    }

    // The charges.
    for (const v of positions) {
      const x = Math.max(padX - 8, Math.min(width - padX + 8, toX(v)));
      ctx.beginPath();
      ctx.arc(x, wireY, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#22d3ee';
      ctx.fill();
      ctx.strokeStyle = 'rgba(6, 16, 22, 0.9)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Where they pile up.
    const histogram = spectrumHistogram(positions, -viewMax, viewMax, 44);
    const peak = 0.5;
    const barWidth = Math.max(
      2,
      (toX(-viewMax + histogram.binWidth) - toX(-viewMax)) - 1.5,
    );
    for (let i = 0; i < histogram.centres.length; i++) {
      const h = Math.min(1, histogram.density[i] / peak) * (histBottom - histTop);
      if (h <= 0) continue;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.fillRect(
        toX(histogram.centres[i]) - barWidth / 2,
        histBottom - h,
        barWidth,
        h,
      );
    }

    if (showMatrix) {
      const matrixHistogram = spectrumHistogram(
        matrixRef.current,
        -viewMax,
        viewMax,
        44,
      );
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < matrixHistogram.centres.length; i++) {
        const y =
          histBottom -
          Math.min(1, matrixHistogram.density[i] / peak) * (histBottom - histTop);
        const x = toX(matrixHistogram.centres[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#f0abfc';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('a real matrix of the same size', width - padX, histTop + 24);
    }

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let px = 0; px <= 320; px++) {
      const v = -viewMax + (px / 320) * 2 * viewMax;
      const y =
        histBottom - Math.min(1, semicircleDensity(v) / peak) * (histBottom - histTop);
      if (px === 0) ctx.moveTo(toX(v), y);
      else ctx.lineTo(toX(v), y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, histBottom);
    ctx.lineTo(width - padX, histBottom);
    ctx.stroke();

    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (const tick of [-2, -1, 0, 1, 2]) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.fillText(String(tick), toX(tick), histBottom + 16);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('semicircle', padX, histTop + 10);
  }, [confine, repel, showMatrix]);

  drawRef.current = draw;

  /* The flow. */
  useEffect(() => {
    const loop = () => {
      if (running) {
        for (let i = 0; i < STEPS_PER_FRAME; i++) {
          positionsRef.current = coulombStep(positionsRef.current, 0.05, 0.08, {
            confine,
            repel,
          });
        }
        stepsRef.current += STEPS_PER_FRAME;
        if (stepsRef.current % (STEPS_PER_FRAME * 5) === 0) {
          const positions = positionsRef.current;
          const exact = exactRef.current;
          let deviation = 0;
          for (let i = 0; i < positions.length; i++) {
            deviation = Math.max(deviation, Math.abs(positions[i] - exact[i]));
          }
          setStats({
            residual: coulombResidual(positions),
            deviation,
            span: positions[positions.length - 1] - positions[0],
            steps: stepsRef.current,
          });
        }
      }
      drawRef.current();
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [running, confine, repel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => drawRef.current());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const settled = confine && repel && stats.residual < 1e-3;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: CANVAS_HEIGHT }}
      />

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
            Scatter and release
          </ActionButton>
          <ActionButton onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Resume'}
          </ActionButton>
          <Toggle on={confine} onClick={() => setConfine((c) => !c)}>
            confining well
          </Toggle>
          <Toggle on={repel} onClick={() => setRepel((r) => !r)}>
            repulsion
          </Toggle>
          <Toggle on={showMatrix} onClick={() => setShowMatrix((s) => !s)}>
            overlay a real matrix
          </Toggle>
        </div>

        <LabeledSlider
          label="Charges N"
          value={charges}
          min={12}
          max={120}
          onValueChange={setCharges}
          aria-label="Number of charges"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={stats.steps.toLocaleString()} label="descent steps" />
          <Stat
            value={stats.span.toFixed(3)}
            label="span, against 4 for [−2, 2]"
          />
          <Stat
            value={
              confine && repel ? stats.deviation.toExponential(1) : 'n/a'
            }
            label="worst gap from the exact minimiser"
          />
          <Stat
            value={settled ? 'settled' : running ? 'moving' : 'paused'}
            label={
              confine && repel
                ? 'gradient descent on the gas energy'
                : repel
                  ? 'nothing holds them in'
                  : 'nothing keeps them apart'
            }
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Gradient descent on E(x) = (N/4)·Σxₖ² − Σ<sub>j&lt;k</sub> log|xⱼ − xₖ|,
          the exponent of the Gaussian ensembles&rsquo; joint eigenvalue density.
          The gold tick marks are the exact minimiser, √(2/N) times the roots of
          the Hermite polynomial H<sub>N</sub> — obtained from a tridiagonal
          eigenvalue problem that shares no arithmetic with the descent, so the
          two agreeing to fifteen decimal places is a real check rather than a
          restatement. The span settles a little short of 4 because N is finite:
          at N = 60 the outermost charge rests at ±1.855, at N = 400 at ±1.958.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <ToggleButton pressed={on} onPressedChange={() => onClick()}>
      {children}
    </ToggleButton>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-lg font-bold font-mono text-module truncate">
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground leading-tight">
        {label}
      </div>
    </div>
  );
}
