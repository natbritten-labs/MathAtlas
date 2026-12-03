'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PLOT, prepareCanvas } from '../ThreefoldWay/surmise';
import { diagonalisationCost, formatFromLn, lnChoose } from './nuclearCounting';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

export function TooHardToSolve() {
  const [states, setStates] = useState(60);
  const [particles, setParticles] = useState(24);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const cappedParticles = Math.min(particles, states);

  const numbers = useMemo(
    () => diagonalisationCost(states, cappedParticles),
    [states, cappedParticles],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;
      const padLeft = 44;
      const padRight = 14;
      const padTop = 16;
      const padBottom = 32;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;

      const maxA = states;
      const peak = lnChoose(states, Math.floor(states / 2)) / Math.LN10;
      const yTop = Math.max(6, Math.ceil(peak / 5) * 5);
      const px = (a: number) => padLeft + (a / maxA) * plotW;
      const py = (log10: number) => padTop + (1 - log10 / yTop) * plotH;

      ctx.font = '10px ui-monospace, monospace';
      ctx.lineWidth = 1;
      for (let d = 0; d <= yTop; d += yTop / 5) {
        ctx.strokeStyle = PLOT.grid;
        ctx.beginPath();
        ctx.moveTo(padLeft, py(d));
        ctx.lineTo(width - padRight, py(d));
        ctx.stroke();
        ctx.fillStyle = PLOT.label;
        ctx.textAlign = 'right';
        fillMathText(ctx, `10^${Math.round(d)}`, padLeft - 5, py(d) + 3);
      }

      // Bars: dimension as a function of the particle number.
      const barW = Math.max(2, plotW / (maxA + 1) - 1.5);
      for (let a = 1; a <= maxA; a++) {
        const log10 = lnChoose(states, a) / Math.LN10;
        const top = py(log10);
        const isCurrent = a === cappedParticles;
        ctx.fillStyle = isCurrent ? '#22d3ee' : 'rgba(14, 116, 144, 0.75)';
        ctx.fillRect(px(a) - barW / 2, top, barW, padTop + plotH - top);
      }

      // Reference line: the number of atoms in the observable universe, roughly.
      const universe = 80;
      if (universe <= yTop) {
        ctx.strokeStyle = PLOT.poisson;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(padLeft, py(universe));
        ctx.lineTo(width - padRight, py(universe));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PLOT.poisson;
        ctx.textAlign = 'left';
        ctx.fillText('≈ atoms in the observable universe', padLeft + 6, py(universe) - 5);
      }

      ctx.fillStyle = PLOT.label;
      ctx.textAlign = 'center';
      for (let a = 0; a <= maxA; a += Math.max(1, Math.round(maxA / 8))) {
        ctx.fillText(String(a), px(a), height - 16);
      }
      ctx.fillText('nucleons A placed among the available states', padLeft + plotW / 2, height - 4);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [states, cappedParticles]);

  const beyondUniverse = numbers.lnUniverses > 0;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 300 }} />

      <DemoControls>
        <div className="grid sm:grid-cols-2 gap-4">
          <LabeledSlider
            label="Single-particle states N"
            value={states}
            min={12}
            max={120}
            step={2}
            onValueChange={setStates}
          />
          <LabeledSlider
            label="Nucleons A"
            value={cappedParticles}
            min={2}
            max={120}
            step={1}
            onValueChange={setParticles}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Cell
            accent
            value={formatFromLn(numbers.lnDimension)}
            label={`quantum states — C(${states}, ${cappedParticles})`}
          />
          <Cell value={formatFromLn(numbers.lnOperations)} label="arithmetic operations to diagonalise, at d³" />
          <Cell
            value={numbers.lnYears < Math.log(1) ? `${Math.exp(numbers.lnSeconds).toPrecision(2)} s` : `${formatFromLn(numbers.lnYears)} yr`}
            label="on a machine doing 10¹⁸ operations a second"
          />
          <Cell value={`${formatFromLn(numbers.lnBytes)} B`} label="just to store the matrix, at 8 bytes an entry" />
        </div>

        <div
          className={`rounded-lg p-3 ${
            beyondUniverse ? 'bg-primary/10' : 'bg-muted/50'
          }`}
        >
          <p className="text-sm text-foreground/80">
            {beyondUniverse ? (
              <>
                Diagonalising this matrix would take about{' '}
                <strong>
                  <MathText>{formatFromLn(numbers.lnUniverses)}</MathText>
                </strong>{' '}
                times the present age of the universe.
              </>
            ) : (
              <>
                This one is actually within reach — the whole calculation is{' '}
                <strong>
                  <MathText>{formatFromLn(numbers.lnOperations)}</MathText>
                </strong>{' '}
                operations. Push either slider up and watch how quickly that stops
                being true.
              </>
            )}
          </p>
        </div>

        <p className="text-xs text-muted-foreground">
          Every number here is computed from C(N, A), the count of ways to place A
          indistinguishable fermions in N single-particle states. That binomial
          coefficient, rather than N<sup>A</sup>, is Pauli exclusion doing its
          work. This is a <strong>counting model of the size of the problem</strong>,
          not a reproduction of any particular published nuclear structure
          calculation — the real ones impose angular momentum and separate protons
          from neutrons, which changes the constants and not the shape of the
          curve. Note too that the bar chart peaks in the middle: a half-filled
          shell is the worst case, which is exactly where the heavy nuclei
          Wigner cared about tend to sit.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Cell({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className={`rounded p-2 ${accent ? 'bg-primary/10' : 'bg-muted/50'}`}>
      <div
        className={`text-base font-mono font-bold truncate ${
          accent ? 'text-module' : 'text-foreground'
        }`}
        title={value}
      >
        <MathText>{value}</MathText>
      </div>
      <div className="text-[10px] leading-tight text-muted-foreground"><MathText>{label}</MathText></div>
    </div>
  );
}
