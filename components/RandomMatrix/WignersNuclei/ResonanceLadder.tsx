'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PLOT, prepareCanvas } from '../ThreefoldWay/surmise';
import { independentLadder, ladderStats, repellingLadder } from './ladders';
import { ActionButton, DemoControls, DemoFrame } from '@/components/shared/DemoControls';

/**
 * The eye test that started the subject: two level diagrams, one repelling and
 * one not, with the labels hidden.
 *
 * BOTH LADDERS ARE SIMULATED — see `ladders.ts`, where they are built and the
 * reasoning documented. No measured nuclear resonance energies appear anywhere
 * in this component, and none are implied; the historical claim about real
 * neutron resonance data is made in the lesson prose and cited there rather than
 * reproduced here.
 */

const LEVELS = 45;

export function ResonanceLadder() {
  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState<0 | 1 | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { ladders, repellingIndex } = useMemo(() => {
    const swap = round % 2 === 1;
    const a = repellingLadder(LEVELS, 9001 + round * 137);
    const b = independentLadder(LEVELS, 4477 + round * 991);
    return {
      ladders: swap ? [b, a] : [a, b],
      repellingIndex: (swap ? 1 : 0) as 0 | 1,
    };
  }, [round]);

  const stats = useMemo(() => ladders.map(ladderStats), [ladders]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const prepared = prepareCanvas(canvas);
      if (!prepared) return;
      const { ctx, width, height } = prepared;

      const padLeft = 58;
      const padRight = 18;
      const padTop = 26;
      const plotW = width - padLeft - padRight;
      const span = Math.max(
        ladders[0].positions[ladders[0].positions.length - 1],
        ladders[1].positions[ladders[1].positions.length - 1],
      );
      const px = (t: number) => padLeft + (t / span) * plotW;

      ctx.font = '11px ui-monospace, monospace';
      ladders.forEach((ladder, i) => {
        const rowY = padTop + i * ((height - padTop - 24) / 2) + 34;
        ctx.strokeStyle = PLOT.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, rowY + 26);
        ctx.lineTo(width - padRight, rowY + 26);
        ctx.stroke();

        const revealed = guess !== null;
        const isRepelling = i === repellingIndex;
        const colour = !revealed ? '#7dd3fc' : isRepelling ? '#22d3ee' : PLOT.poisson;

        for (const t of ladder.positions) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px(t), rowY - 22);
          ctx.lineTo(px(t), rowY + 26);
          ctx.stroke();
        }

        // Mark the near-collisions once revealed.
        if (revealed) {
          for (let k = 0; k < ladder.gaps.length; k++) {
            if (ladder.gaps[k] >= 0.25) continue;
            const mid = (ladder.positions[k] + ladder.positions[k + 1]) / 2;
            ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
            ctx.beginPath();
            ctx.arc(px(mid), rowY - 30, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.fillStyle = revealed ? colour : PLOT.label;
        ctx.textAlign = 'right';
        ctx.fillText(
          revealed ? (isRepelling ? 'β = 1' : 'Poisson') : i === 0 ? 'A' : 'B',
          padLeft - 10,
          rowY + 6,
        );
      });

      ctx.fillStyle = PLOT.label;
      ctx.textAlign = 'center';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(
        'energy, in units of the mean level spacing — both sequences simulated',
        padLeft + plotW / 2,
        height - 6,
      );
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [ladders, guess, repellingIndex]);

  const correct = guess !== null && guess === repellingIndex;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 240 }} />

      <DemoControls>
        {guess === null ? (
          <>
            <p className="text-sm text-foreground/80">
              One of these two ladders has levels that repel one another; the other
              has levels dropped independently at random. Both have exactly the
              same average density. Which one would you bet is the nucleus?
            </p>
            <div className="flex gap-2">
              <ActionButton primary onClick={() => setGuess(0)}>
                Ladder A
              </ActionButton>
              <ActionButton primary onClick={() => setGuess(1)}>
                Ladder B
              </ActionButton>
            </div>
          </>
        ) : (
          <>
            <div
              className={`rounded-lg p-3 ${
                correct ? 'bg-primary/10' : 'bg-muted/50'
              }`}
            >
              <p className="text-sm text-foreground/80">
                {correct ? 'Right' : 'Not quite'} — ladder{' '}
                <strong>{repellingIndex === 0 ? 'A' : 'B'}</strong> is the β = 1
                sequence, the one whose statistics match measured nuclear
                resonances. The giveaway is not the tight pairs on their own but
                their absence: the independent ladder has clumps <em>and</em>{' '}
                conspicuous voids, while the repelling one looks almost, but never
                quite, evenly ruled.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {stats.map((s, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-muted/50 p-3 space-y-1"
                >
                  <div className="text-xs font-semibold text-foreground">
                    Ladder {i === 0 ? 'A' : 'B'} —{' '}
                    {i === repellingIndex ? 'β = 1, simulated' : 'Poisson, simulated'}
                  </div>
                  <Row label="gaps below 0.25" value={String(s.tight)} />
                  <Row label="gaps above 2" value={String(s.wide)} />
                  <Row label="largest gap" value={s.largest.toFixed(2)} />
                  <Row label="variance of the gaps" value={s.variance.toFixed(3)} />
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex gap-2">
          <ActionButton
            onClick={() => {
              setRound((r) => r + 1);
              setGuess(null);
            }}
          >
            New pair
          </ActionButton>
          {guess === null && (
            <ActionButton onClick={() => setGuess(repellingIndex)}>
              Just tell me
            </ActionButton>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          <strong>Both ladders are simulated.</strong> The repelling one is the
          spectrum of a β = 1 random matrix; the other is a sequence of
          independent exponential gaps. Neither contains measured resonance
          energies — this demo is about what the two hypotheses <em>look</em>{' '}
          like, not about any particular nucleus. Real resonance ladders are
          obtained by firing slow neutrons at a target and reading off the sharp
          peaks in the absorption cross-section, and they are compared with
          theory in exactly these units, rescaled so the mean spacing is 1.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[11px] text-muted-foreground">
      <span>{label}</span>
      <span className="font-mono text-foreground">{value}</span>
    </div>
  );
}
