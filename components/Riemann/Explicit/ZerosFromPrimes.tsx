'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { chebyshevPsi } from '@/lib/rh/primes';
import {
  highestPeak,
  makePrimeSpectrum,
  poleRipple,
  primePowerTerms,
  spectrumValues,
  stepPrimeSpectrum,
  termsUpTo,
  type PrimePowerTerms,
} from '@/lib/rh/explicit-formula';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline, useZeros } from './shared';
import { WaveStack } from './WaveStack';

/**
 * The explicit formula read backwards. A cosine sum over the prime powers up
 * to X, plotted against the height t, has a peak at every zero of zeta; the
 * zeros this browser found by a separate search are drawn over it. A second
 * view shows the waves themselves, one for each zero.
 */

const SIEVE_LIMIT = 1e6;
const T_MAX = 200;
const DT = 0.05;
/** Enough zeros to cover every height up to T_MAX: the 80th is at 201.26. */
const ZEROS_NEEDED = 80;

const WINDOWS = [
  { value: 0, label: '0 – 60', from: 0, to: 60 },
  { value: 1, label: '50 – 110', from: 50, to: 110 },
  { value: 2, label: '100 – 160', from: 100, to: 160 },
  { value: 3, label: '140 – 200', from: 140, to: 200 },
  { value: 4, label: '0 – 200', from: 0, to: 200 },
];

type Weight = 'sharp' | 'taper';
const WEIGHTS: { value: Weight; label: string }[] = [
  { value: 'sharp', label: 'Sharp cutoff at X' },
  { value: 'taper', label: 'Tapered: weight 1 − ln n/ln X' },
];

type View = 'spectrum' | 'waves';
const VIEWS: { value: View; label: string }[] = [
  { value: 'spectrum', label: 'Zeros from primes' },
  { value: 'waves', label: 'One wave for each zero' },
];

const MARGIN = { left: 46, right: 14, top: 18, bottom: 36 };

export function ZerosFromPrimes() {
  const { zeros, found, ready } = useZeros(ZEROS_NEEDED);
  const [view, setView] = useState<View>('spectrum');
  const [logX, setLogX] = useState(4);
  const [weight, setWeight] = useState<Weight>('sharp');
  const [removePole, setRemovePole] = useState(true);
  const [showZeros, setShowZeros] = useState(true);
  const [windowId, setWindowId] = useState(0);
  const [picked, setPicked] = useState(14.1);
  const [terms, setTerms] = useState<PrimePowerTerms | null>(null);
  const [, setTick] = useState(0);
  const dragging = useRef(false);

  // The sieve: every prime power up to a million, once, after the page has drawn.
  useEffect(() => {
    setTerms(primePowerTerms(SIEVE_LIMIT));
  }, []);
  const spectrum = useMemo(() => makePrimeSpectrum(T_MAX, DT), []);
  const psi = useMemo(() => chebyshevPsi(100), []);

  const X = Math.round(10 ** logX);
  const target = terms ? termsUpTo(terms, X) : 0;
  const used = spectrum.used;

  useChunkedLoop(
    (budgetMs) => {
      if (!terms) return;
      const start = performance.now();
      while (spectrum.used !== target && performance.now() - start < budgetMs) stepPrimeSpectrum(spectrum, terms, target, 20);
      setTick((t) => t + 1);
    },
    terms !== null && used !== target,
    { budgetMs: 8 },
  );

  // While the sum is catching up, the cutoff is the last prime power it has reached.
  const cutoff = used === target || !terms ? X : used > 0 ? terms.n[used - 1] : 2;
  const taper = weight === 'taper';
  const values = useMemo(
    () => spectrumValues(spectrum, cutoff, { taper, removePole }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spectrum, used, cutoff, taper, removePole],
  );
  const predicted = (taper ? 0.5 : 1) * Math.log(cutoff);
  const resolution = (2 * Math.PI) / Math.log(cutoff);

  const { from, to } = WINDOWS[windowId];
  const knownZeros = zeros.slice(0, found).filter((g) => g <= T_MAX);
  const reach = to - from > 100 ? 1.2 : 0.6;
  const peak = highestPeak(values, DT, Math.max(0.5, picked - reach), Math.min(T_MAX, picked + reach));
  let nearest = NaN;
  if (peak) for (const g of knownZeros) if (Number.isNaN(nearest) || Math.abs(g - peak.t) < Math.abs(nearest - peak.t)) nearest = g;

  let low = 0;
  let high = predicted;
  // The scale ignores heights below 8, where the raw sum dives towards −2√X and no zero lives.
  for (let j = Math.round(Math.max(from, 8) / DT); j <= Math.round(to / DT); j++) {
    if (values[j] < low) low = values[j];
    if (values[j] > high) high = values[j];
  }
  const yRange: [number, number] = [low - 0.08 * (high - low), high + 0.16 * (high - low)];

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [from, to], yRange, MARGIN);
      drawAxes(ctx, plot, niceTicks(from, to, width < 480 ? 4 : 8), niceTicks(yRange[0], yRange[1], 5), {
        xLabel: 'height t',
        fmtY: (v) => sig(v, 3),
      });
      drawCurve(ctx, plot, [[from, 0], [to, 0]], INK.axis, 1);
      if (showZeros) for (const g of knownZeros) hairline(ctx, plot, g, INK.zero, []);
      // The height the explicit formula predicts for a peak.
      drawCurve(ctx, plot, [[from, predicted], [to, predicted]], INK.smooth, 1.2, [5, 4]);
      label(ctx, taper ? '½ ln X' : 'ln X', plot.left + plot.width - 4, plot.y(predicted) - 9, INK.smooth, 'right');
      const pts: [number, number][] = [];
      for (let j = Math.round(from / DT); j <= Math.round(to / DT); j++) pts.push([j * DT, values[j]]);
      drawCurve(ctx, plot, pts, INK.prime, 1.6);
      if (peak && peak.t >= from && peak.t <= to) {
        const px = plot.x(peak.t);
        const py = plot.y(peak.height);
        disc(ctx, px, py, 4.5, INK.computed);
        const right = px > plot.left + plot.width - 90;
        label(ctx, `t = ${fixed(peak.t, 3)}`, px + (right ? -8 : 8), py - 9, INK.computed, right ? 'right' : 'left');
      }
      label(ctx, `F(t) from the ${grouped(used)} prime powers up to ${grouped(cutoff)}`, plot.left + 6, plot.top + 10, INK.dim);
    },
    [values, from, to, showZeros, knownZeros.length, picked, predicted, taper, view],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [from, to], yRange, MARGIN);
    setPicked(Math.max(from, Math.min(to, plot.xInv(px))));
  };

  const offset = peak ? peak.t - nearest : NaN;
  const rippleAtPeak = Math.abs((2 * Math.sqrt(cutoff)) / Math.max(1, picked));
  const story =
    !removePole && !taper
      ? `This is the raw sum, and at X = ${grouped(cutoff)} it is hard to read. The pole of ζ at s = 1 adds a ripple of size 2√X/t, about ${sig(rippleAtPeak, 2)} near t = ${fixed(picked, 0)}, on top of peaks only ln X ≈ ${fixed(Math.log(cutoff), 1)} high. The pole is the same thing as the main term x in the staircase. Take its ripple out, or taper the sum, and the zeros stand clear.`
      : peak && Number.isFinite(nearest)
        ? `Using nothing but the ${grouped(used)} prime powers up to ${grouped(cutoff)}, the sum has a peak at t = ${fixed(peak.t, 3)}. The zero search, which never looks at a prime, found a zero at γ = ${fixed(nearest, 3)}: they differ by ${sig(Math.abs(offset), 2)}. The peak is ${fixed(peak.height, 2)} high against a predicted ${fixed(predicted, 2)}. ${taper ? 'Tapering halves the peaks and removes the ringing between them.' : 'Raise X and the peaks grow like ln X and narrow like 1/ln X.'}`
        : 'Tap the chart near a peak to measure it against the nearest zero.';

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What the demo shows" />
      </div>
      {view === 'spectrum' ? (
        <div style={{ background: INK.background }}>
          <canvas
            ref={chartRef}
            className="h-[340px] w-full cursor-crosshair touch-pan-y sm:h-[400px]"
            role="img"
            aria-label={`A cosine sum over the prime powers up to ${grouped(cutoff)} plotted against height from ${from} to ${to}; its peaks stand at the zeros of zeta. The peak nearest ${fixed(picked, 1)} is at ${peak ? fixed(peak.t, 3) : 'no'} and the nearest zero is at ${fixed(nearest, 3)}`}
            onPointerDown={(e) => {
              dragging.current = true;
              pick(e);
            }}
            onPointerMove={(e) => {
              if (dragging.current) pick(e);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerLeave={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          />
        </div>
      ) : (
        <WaveStack zeros={zeros.slice(0, Math.min(found, 30))} psi={psi} />
      )}

      {view === 'spectrum' && (
        <DemoControls>
            {(!ready || used !== target) && (
              <Progress
                fraction={!ready ? found / ZEROS_NEEDED : target > 0 ? used / target : 1}
                name={!ready ? 'Zeros found so far' : 'Prime powers added to the sum'}
              >
                {!ready ? `finding zeros: ${found} of ${ZEROS_NEEDED}` : `adding prime powers: ${grouped(used)} of ${grouped(target)}`}
              </Progress>
            )}

            <LabeledSlider
              label="Use the primes up to X (cap 1,000,000)"
              value={logX}
              displayValue={`X = ${grouped(X)}`}
              min={2}
              max={6}
              step={0.05}
              onValueChange={setLogX}
            />

            <div className="flex flex-wrap items-center gap-2">
              <OptionGroup options={WEIGHTS} value={weight} onValueChange={setWeight} aria-label="How the sum is cut off" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ToggleButton pressed={removePole} onPressedChange={setRemovePole}>
                Take out the pole’s ripple
              </ToggleButton>
              <ToggleButton pressed={showZeros} onPressedChange={setShowZeros}>
                Show the zeros the browser found
              </ToggleButton>
            </div>

            <div>
              <div className="mb-1 text-xs text-muted-foreground">Window of heights t</div>
              <OptionGroup options={WINDOWS} value={windowId} onValueChange={setWindowId} aria-label="Window of heights" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DemoStat value={grouped(cutoff)} label="X: the largest prime power used" tone="amber" />
              <DemoStat value={grouped(used)} label="prime powers in the sum" tone="amber" />
              <DemoStat value={fixed(resolution, 2)} label="width of a peak, about 2π/ln X" />
              <DemoStat value={peak ? fixed(peak.t, 3) : '—'} label="highest peak near where you tapped" tone="emerald" />
              <DemoStat value={Number.isFinite(nearest) ? fixed(nearest, 3) : '—'} label="nearest zero from the search" />
              <DemoStat
                value={Number.isFinite(offset) ? sig(offset, 2) : '—'}
                label="peak − zero"
                alarming={Number.isFinite(offset) && Math.abs(offset) > 0.5 * resolution}
              />
            </div>

            <DemoCallout>{story}</DemoCallout>

            <Legend>
              <Key colour={INK.prime}>F(t), computed from primes alone</Key>
              <Key colour={INK.zero}>zeros of ζ, found separately on the critical line</Key>
              <Key colour={INK.smooth} dashed>
                the predicted height of a peak
              </Key>
              <Key colour={INK.computed}>the peak you picked</Key>
            </Legend>
            <DemoNote>
              F(t) = −∑ Λ(n) n<sup>−½</sup> cos(t ln n) over the prime powers n = p<sup>k</sup> ≤ X, with Λ(n) = ln p.
              Tap or drag on the chart to pick a peak. The sharp cutoff gives the tallest, narrowest peaks, with
              ringing on either side of each; the taper halves their height and widens them a little, and in exchange
              every zero shows as a clean bump with no negative lobes. Either way two zeros closer together than about
              2π/ln X merge into one peak: try the pair near t = 111 with X = 1,000, then raise X. “Take out the
              pole’s ripple” adds back {sig(poleRipple(picked, cutoff, taper), 2)} at t = {fixed(picked, 1)}: the
              known contribution of the pole at s = 1, which is not a zero. The sum is carried at {grouped(T_MAX / DT + 1)}{' '}
              heights from 0 to {T_MAX}, so the largest setting adds up about 300 million terms. Below t = 8 the raw sum
              plunges to −2√X at t = 0, and the chart lets that run off the bottom.
            </DemoNote>
        </DemoControls>
      )}
    </DemoFrame>
  );
}
