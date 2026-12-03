'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat } from '@/components/shared/DemoControls';
import { SAMPLE_TEXTS, lettersOnly } from '@/lib/crypto/english';
import { freshSeed, randomInt, seededRng, type Rng } from '@/lib/crypto/random';
import { vigenereTrial } from '@/lib/crypto/vigenere';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MAX_KEY_LENGTH } from './shared';

/**
 * How much text is enough? For a grid of ciphertext lengths and key lengths, run `vigenereTrial` many
 * times (random stretches of the sample passages, random keys) and plot the share of trials where the
 * whole message came back. The grid is computed a slice at a time so the page stays responsive.
 */

const LENGTHS = [40, 60, 80, 100, 130, 160, 200, 250, 300, 400, 500, 600, 700];
const KEY_LENGTHS = [3, 5, 8, 12];
const TRIALS = 24;
const PASSAGES = SAMPLE_TEXTS.map((s) => lettersOnly(s.text));
const CELLS = LENGTHS.length * KEY_LENGTHS.length;
const X_MAX = LENGTHS[LENGTHS.length - 1];

interface Run {
  seed: number;
  rng: Rng;
  /** Successes per cell (index key × LENGTHS.length + length). */
  wins: Int32Array;
  /** Trials done per cell. */
  done: Int32Array;
  /** Next trial to run, counted over cells × TRIALS. */
  next: number;
}

function newRun(seed: number): Run {
  return { seed, rng: seededRng(seed), wins: new Int32Array(CELLS), done: new Int32Array(CELLS), next: 0 };
}

export function SuccessPanel({ textLength }: { textLength: number }) {
  const run = useRef<Run>(newRun(1917));
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  // Start on first view (an effect, so nothing random or timed happens during render).
  useEffect(() => {
    if (run.current.next === 0) setRunning(true);
  }, []);

  useChunkedLoop(
    (budgetMs) => {
      const r = run.current;
      const t0 = performance.now();
      while (r.next < CELLS * TRIALS && performance.now() - t0 < budgetMs) {
        // Trials interleave across cells so the whole picture sharpens together.
        const cell = r.next % CELLS;
        const ki = Math.floor(cell / LENGTHS.length);
        const n = LENGTHS[cell % LENGTHS.length];
        const passage = PASSAGES[randomInt(r.rng, PASSAGES.length)];
        const start = randomInt(r.rng, Math.max(1, passage.length - n + 1));
        const result = vigenereTrial(passage.slice(start, start + n), n, KEY_LENGTHS[ki], r.rng, MAX_KEY_LENGTH);
        r.done[cell]++;
        if (result.success) r.wins[cell]++;
        r.next++;
      }
      setProgress(r.next);
      return r.next < CELLS * TRIALS;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const rate = (ki: number, li: number): number | null => {
    const cell = ki * LENGTHS.length + li;
    const d = run.current.done[cell];
    return d ? run.current.wins[cell] / d : null;
  };

  const x = Math.min(X_MAX, Math.max(LENGTHS[0], textLength));
  // The grid column nearest the slider.
  let near = 0;
  for (let i = 1; i < LENGTHS.length; i++) if (Math.abs(LENGTHS[i] - x) < Math.abs(LENGTHS[near] - x)) near = i;

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, X_MAX], [0, 1], { left: 46, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, w < 460 ? [0, 200, 400, 600] : [0, 100, 200, 300, 400, 500, 600, 700], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'ciphertext letters',
        yLabel: 'messages fully recovered',
        fmtY: (t) => `${Math.round(t * 100)}%`,
      });
      KEY_LENGTHS.forEach((k, ki) => {
        const pts: [number, number][] = [];
        LENGTHS.forEach((n, li) => {
          const v = rate(ki, li);
          if (v !== null) pts.push([n, v]);
        });
        drawCurve(ctx, plot, pts, SERIES[ki], 2);
        for (const [n, v] of pts) disc(ctx, plot.x(n), plot.y(v), 3, SERIES[ki]);
      });
      // The slider's length.
      ctx.save();
      ctx.strokeStyle = INK.key;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(x), plot.top);
      ctx.lineTo(plot.x(x), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      label(ctx, `${Math.round(x)} letters`, plot.x(x) + 5, plot.top + 10, INK.key, 'left');
      if (progress < CELLS * TRIALS) {
        label(ctx, `working… ${Math.round((100 * progress) / (CELLS * TRIALS))}%`, plot.x(X_MAX) - 4, plot.y(0.08), INK.dim, 'right');
      }
    },
    [progress, x],
  );

  const complete = progress >= CELLS * TRIALS;

  return (
    <div className="space-y-3">
      <canvas
        ref={ref}
        className="h-[280px] w-full"
        role="img"
        aria-label="The share of trials in which the whole message was recovered, against ciphertext length, for keys of 3, 5, 8 and 12 letters."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {KEY_LENGTHS.map((k, ki) => {
          const v = rate(ki, near);
          return (
            <DemoStat
              key={k}
              value={v === null ? '—' : `${Math.round(v * 100)}%`}
              label={`${k}-letter key, ${LENGTHS[near]} letters (${Math.round(LENGTHS[near] / k)} per column)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton
          onClick={() => {
            run.current = newRun(freshSeed());
            setProgress(0);
            setRunning(true);
          }}
          disabled={running}
        >
          Run again with new keys
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          {complete
            ? `${(CELLS * TRIALS).toLocaleString('en-GB')} trials: ${TRIALS} per point, each a random stretch of a sample passage under a random key.`
            : `Working… ${progress.toLocaleString('en-GB')} of ${(CELLS * TRIALS).toLocaleString('en-GB')} trials.`}
        </span>
      </div>
      <DemoCallout tone="rose">
        Each trial hands Eve only the ciphertext; she finds the length, solves every column, and counts as a success only if the whole
        message comes back. Short texts fail honestly: with a long key each column holds only a handful of letters, too few for the
        counts to look like English. At about 25 letters per column most attempts succeed; by about 40 per column nearly all do. A longer key needs proportionally more text.
      </DemoCallout>
      <Legend>
        {KEY_LENGTHS.map((k, ki) => (
          <Key key={k} colour={SERIES[ki]}>
            {k}-letter key
          </Key>
        ))}
        <Key colour={INK.key} dashed>
          the length chosen with the slider
        </Key>
      </Legend>
    </div>
  );
}
