'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { zeroWave } from '@/lib/rh/primes';
import { makeWaveGrid, psiSmoothTerms, stepWaveGrid } from '@/lib/rh/explicit-formula';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, drawStaircase } from './shared';

/**
 * One wave per zero: the first eight waves cos(γ ln x), stacked, against
 * ln x, and the sum of the first N of them against ψ(x) − x. A button plays
 * the same N frequencies as quiet tones.
 */

const X_FROM = 2;
const X_TO = 100;
const ROWS = 8;
const MAX_WAVES = 30;
const POINTS = 900;
const X_TICKS = [2, 3, 5, 10, 20, 50, 100];
/** A wide left margin, for the name of each wave; both charts share it so that their x axes line up. */
const MARGIN = { left: 92, right: 14, top: 20, bottom: 34 };

/** The lowest tone, for the first zero; the others are in proportion to γ. */
const BASE_PITCH = 110;
const VOLUME = 0.12;
const STAGGER = 0.25;

export function WaveStack({ zeros, psi }: { zeros: number[]; psi: Float64Array }) {
  const [count, setCount] = useState(8);
  const [sounding, setSounding] = useState(false);
  const [soundFailed, setSoundFailed] = useState(false);
  const audio = useRef<{ context: AudioContext; timer: number } | null>(null);

  const N = Math.min(count, zeros.length);
  const xs = useMemo(() => {
    const out = new Float64Array(POINTS);
    const a = Math.log(X_FROM);
    const b = Math.log(X_TO);
    for (let i = 0; i < POINTS; i++) out[i] = Math.exp(a + ((b - a) * i) / (POINTS - 1));
    return out;
  }, []);
  const grid = useMemo(() => makeWaveGrid(xs), [xs]);
  // The formula less its main term x: the waves, the constant and the trivial zeros' term.
  const sum = useMemo(() => {
    stepWaveGrid(grid, zeros, N);
    const out: [number, number][] = [];
    for (let i = 0; i < xs.length; i++) {
      const smooth = psiSmoothTerms(xs[i]);
      out.push([grid.logs[i], grid.sum[i] + smooth.constant + smooth.trivial]);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, N, zeros.length]);

  const stop = () => {
    if (audio.current) {
      window.clearTimeout(audio.current.timer);
      void audio.current.context.close();
      audio.current = null;
    }
    setSounding(false);
  };
  useEffect(
    () => () => {
      if (audio.current) {
        window.clearTimeout(audio.current.timer);
        void audio.current.context.close();
        audio.current = null;
      }
    },
    [],
  );

  const duration = STAGGER * N + 2.5;
  const listen = () => {
    stop();
    if (N === 0) return;
    try {
      const context = new window.AudioContext();
      const now = context.currentTime + 0.05;
      const master = context.createGain();
      master.gain.setValueAtTime(VOLUME, now);
      master.gain.setValueAtTime(VOLUME, now + duration - 0.5);
      master.gain.linearRampToValueAtTime(0, now + duration);
      master.connect(context.destination);
      let total = 0;
      for (let k = 0; k < N; k++) total += 1 / Math.hypot(0.5, zeros[k]);
      for (let k = 0; k < N; k++) {
        const oscillator = context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = (BASE_PITCH * zeros[k]) / zeros[0];
        const gain = context.createGain();
        const enter = now + STAGGER * k;
        gain.gain.setValueAtTime(0, now);
        gain.gain.setValueAtTime(0, enter);
        gain.gain.linearRampToValueAtTime(1 / Math.hypot(0.5, zeros[k]) / total, enter + 0.08);
        oscillator.connect(gain);
        gain.connect(master);
        oscillator.start(now);
        oscillator.stop(now + duration);
      }
      const timer = window.setTimeout(stop, (duration + 0.2) * 1000);
      audio.current = { context, timer };
      setSounding(true);
    } catch {
      setSoundFailed(true);
    }
  };

  const logRange: [number, number] = [Math.log(X_FROM), Math.log(X_TO)];

  const stackRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, logRange, [0, ROWS], MARGIN);
      drawAxes(ctx, plot, X_TICKS.map(Math.log), [], { xLabel: 'x, on a logarithmic scale', fmtX: (v) => String(Math.round(Math.exp(v))) });
      for (let row = 0; row < ROWS; row++) {
        const g = zeros[row];
        if (g === undefined) break;
        const centre = ROWS - row - 0.5;
        const on = row < N;
        drawCurve(ctx, plot, [[logRange[0], centre], [logRange[1], centre]], INK.grid, 1);
        const modulus = Math.hypot(0.5, g);
        const pts: [number, number][] = [];
        for (let i = 0; i < xs.length; i++) {
          // The wave with its growing amplitude 2√x/|ρ| divided out: a pure cosine in ln x.
          pts.push([grid.logs[i], centre + (0.4 * zeroWave(xs[i], g) * modulus) / (2 * grid.roots[i])]);
        }
        drawCurve(ctx, plot, pts, on ? INK.zero : INK.muted, on ? 1.5 : 1);
        label(ctx, `γ_${row + 1} = ${fixed(g, 2)}`, plot.left - 8, plot.y(centre), on ? INK.zero : INK.dim, 'right');
      }
      if (N > ROWS) {
        label(ctx, `and ${N - ROWS} more, up to γ = ${fixed(zeros[N - 1], 2)}`, plot.left + plot.width, 9, INK.zero, 'right');
      }
    },
    [zeros.length, N, xs, grid],
  );

  const sumRef = useCanvas(
    (ctx, width, height) => {
      let low = 0;
      let high = 0;
      for (let n = X_FROM; n <= X_TO; n++) {
        low = Math.min(low, psi[n - 1] - n);
        high = Math.max(high, psi[n] - n);
      }
      for (const [, v] of sum) {
        low = Math.min(low, v);
        high = Math.max(high, v);
      }
      const plot = makePlot(width, height, logRange, [low - 0.4, high + 0.4], MARGIN);
      drawAxes(ctx, plot, X_TICKS.map(Math.log), niceTicks(low, high, 4), {
        xLabel: 'x, on a logarithmic scale',
        fmtX: (v) => String(Math.round(Math.exp(v))),
        fmtY: (v) => fixed(v, 0),
      });
      drawCurve(ctx, plot, [[logRange[0], 0], [logRange[1], 0]], INK.axis, 1);
      drawStaircase(ctx, plot, psi, X_FROM, X_TO, INK.prime, { width: 1.6, offset: (x) => x, scaleX: Math.log });
      drawCurve(ctx, plot, sum, INK.zero, 1.6);
      label(ctx, `ψ(x) − x, and the sum of the first ${N} ${N === 1 ? 'wave' : 'waves'}`, plot.left + 2, 9, INK.dim);
    },
    [sum, psi, N],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={stackRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The waves of the first eight zeros drawn one above the other against the logarithm of x; the first ${N} are switched on`}
        />
        <canvas
          ref={sumRef}
          className="h-[220px] w-full"
          role="img"
          aria-label={`Chebyshev’s function minus x, a sawtooth, and the sum of the first ${N} waves, which follows it`}
        />
      </div>
      <div className="space-y-4 border-t p-4">
        <LabeledSlider
          label={`Waves in the sum (cap ${MAX_WAVES})`}
          value={count}
          displayValue={`N = ${N}`}
          min={1}
          max={MAX_WAVES}
          step={1}
          onValueChange={setCount}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={listen} disabled={sounding || N === 0 || soundFailed}>
            Listen to these {N} waves
          </ActionButton>
          <ActionButton onClick={stop} disabled={!sounding}>
            Stop the sound
          </ActionButton>
          {soundFailed && <span className="text-xs text-muted-foreground">This browser would not start the sound.</span>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={N} label="waves in the sum" />
          <DemoStat value={N > 0 ? fixed(zeros[N - 1], 3) : '—'} label="frequency γ of the fastest wave" />
          <DemoStat value={N > 0 ? `${Math.round((BASE_PITCH * zeros[N - 1]) / zeros[0])} Hz` : '—'} label="pitch of its tone" />
          <DemoStat value={`${fixed(duration, 1)} s`} label="length of the sound" />
        </div>
        <Legend>
          <Key colour={INK.zero}>one wave for each zero, and their sum</Key>
          <Key colour={INK.prime}>ψ(x) − x, from a sieve</Key>
        </Legend>
        <DemoNote>
          Against ln x each zero is a plain cosine of frequency γ; in the upper chart its amplitude, 2√x/|ρ|, has been
          divided out so that all eight are the same height. The lower chart puts the amplitudes back, adds the waves
          up, and includes the two small terms of the formula. The sound plays one sine tone for each wave, entering
          one at a time from the lowest: pitch in proportion to γ (the first zero is set at {BASE_PITCH} Hz) and
          loudness in proportion to 1/|ρ|. It is a sonification, a way of hearing a list of frequencies; it is not a
          claim that the primes are music.
        </DemoNote>
      </div>
    </>
  );
}
