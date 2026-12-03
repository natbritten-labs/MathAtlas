'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  WORLDS,
  anchoredHistogram,
  binsSpanning,
  countPeaks,
  drawWorldSample,
  freedmanDiaconisWidth,
  getWorld,
  histogramHeightAt,
  integratedSquaredError,
  kdeOnGrid,
  scottWidth,
  silvermanBandwidth,
  sturgesBins,
  type WorldId,
} from '@/lib/statistics/exploring';
import { INK, curvePoints, drawAxes, drawBars, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { count, fixed, fromLogSlider, niceTicks, toLogSlider } from './shared';

/**
 * One sample, drawn as a histogram whose bin width and bin origin the reader
 * controls. Every data value is also drawn as a mark under the axis, so it is
 * plain that the bars are a choice and the marks are the data. The dashed
 * curve is the density the sample was drawn from, which a real analyst never
 * sees.
 */

const HEIGHT = 400;
const MARGIN = { left: 54, right: 14, top: 16, bottom: 68 };
const MAX_N = 5000;
const MIN_N = 30;
const GRID = 280;

type Rule = 'sturges' | 'scott' | 'fd';

/** A fixed pseudo-random height for mark i, so the strip does not shimmer between redraws. */
function jitter(i: number): number {
  const t = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return t - Math.floor(t);
}

function widthLimits(worldId: WorldId): [number, number] {
  const world = getWorld(worldId);
  const span = world.hi - world.lo;
  return [span / 160, span / 2.5];
}

function bandwidthLimits(worldId: WorldId): [number, number] {
  const world = getWorld(worldId);
  const span = world.hi - world.lo;
  return [span / 600, span / 4];
}

export function HistogramStory() {
  const [worldId, setWorldId] = useState<WorldId>('two-humps');
  const [seed, setSeed] = useState(11);
  const [n, setN] = useState(300);
  // null: follow Scott's rule for the current sample until the reader chooses a width
  const [chosenWidth, setChosenWidth] = useState<number | null>(null);
  const [shift, setShift] = useState(0);
  const [showKde, setShowKde] = useState(false);
  const [chosenBandwidth, setChosenBandwidth] = useState<number | null>(null);
  const [showTruth, setShowTruth] = useState(true);

  const world = getWorld(worldId);
  const all = useMemo(() => drawWorldSample(worldId, MAX_N, seed), [worldId, seed]);
  const data = useMemo(() => all.slice(0, n), [all, n]);

  const facts = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const v of data) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const range = max - min;
    const sturges = sturgesBins(data.length);
    const widths: Record<Rule, number> = {
      sturges: range / sturges,
      scott: scottWidth(data),
      fd: freedmanDiaconisWidth(data),
    };
    const bins: Record<Rule, number> = {
      sturges,
      scott: binsSpanning(min, max, widths.scott),
      fd: binsSpanning(min, max, widths.fd),
    };
    return { min, max, widths, bins, silverman: silvermanBandwidth(data) };
  }, [data]);

  const truth = useMemo(() => {
    const pts = curvePoints(world.density, world.lo, world.hi, 400);
    const peak = Math.max(...pts.map((p) => p[1]));
    return { pts, peak, peaks: countPeaks(pts.map((p) => p[1])) };
  }, [world]);

  const [wMin, wMax] = widthLimits(worldId);
  const [hMin, hMax] = bandwidthLimits(worldId);
  const width = Math.min(wMax, Math.max(wMin, chosenWidth ?? facts.widths.scott));
  const bandwidth = Math.min(hMax, Math.max(hMin, chosenBandwidth ?? facts.silverman));

  const hist = useMemo(
    () => anchoredHistogram(data, width, world.lo + shift * width, world.lo, world.hi),
    [data, width, shift, world],
  );
  const kde = useMemo(
    () => (showKde ? kdeOnGrid(data, bandwidth, world.lo, world.hi, GRID) : null),
    [showKde, data, bandwidth, world],
  );

  const histError = useMemo(
    () => integratedSquaredError((x) => histogramHeightAt(hist, x), world.density, world.lo, world.hi),
    [hist, world],
  );
  const kdeError = useMemo(() => {
    if (!kde) return null;
    const step = (world.hi - world.lo) / (GRID - 1);
    const at = (x: number) => {
      const t = Math.min(GRID - 1.001, Math.max(0, (x - world.lo) / step));
      const j = Math.floor(t);
      return kde[j][1] + (t - j) * (kde[j + 1][1] - kde[j][1]);
    };
    return integratedSquaredError(at, world.density, world.lo, world.hi);
  }, [kde, world]);

  const peaks = countPeaks(hist.density);
  const usedBins = binsSpanning(facts.min, facts.max, width);
  const yMax = truth.peak * 1.9;

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [world.lo, world.hi], [0, yMax], MARGIN);
      const yTicks = niceTicks(0, yMax, 5);
      drawAxes(ctx, plot, [], yTicks, {
        yLabel: 'density: share of the data per unit',
        fmtY: (v) => (v === 0 ? '0' : fixed(v, 3)),
      });
      const base = plot.top + plot.height;

      // bars
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      const clipped = hist.density.map((d) => Math.min(d, yMax * 1.05));
      drawBars(ctx, plot, hist.edges, clipped, INK.dataSoft, plot.x(hist.edges[1]) - plot.x(hist.edges[0]) > 3 ? INK.data : undefined);
      // bin edges as faint ticks on the baseline, so the origin slider can be seen moving them
      ctx.strokeStyle = INK.data;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (plot.x(hist.edges[1]) - plot.x(hist.edges[0]) > 3) {
        for (const e of hist.edges) {
          ctx.moveTo(plot.x(e), base);
          ctx.lineTo(plot.x(e), base - 6);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();

      if (showTruth) drawCurve(ctx, plot, truth.pts, INK.truth, 1.6, [6, 5]);
      if (kde) drawCurve(ctx, plot, kde, INK.estimate, 2.2);

      // every data value, as a mark under the axis
      const stripTop = base + 5;
      const stripHeight = 22;
      ctx.fillStyle = 'rgba(45, 212, 191, 0.06)';
      ctx.fillRect(plot.left, stripTop, plot.width, stripHeight);
      if (data.length <= 500) {
        ctx.fillStyle = INK.data;
        ctx.globalAlpha = data.length <= 120 ? 0.85 : 0.6;
        for (let i = 0; i < data.length; i++) {
          ctx.beginPath();
          ctx.arc(plot.x(data[i]), stripTop + 3 + jitter(i) * (stripHeight - 6), data.length <= 120 ? 2.4 : 1.8, 0, 2 * Math.PI);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = INK.data;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < data.length; i++) {
          const px = Math.round(plot.x(data[i])) + 0.5;
          ctx.moveTo(px, stripTop);
          ctx.lineTo(px, stripTop + stripHeight);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (const t of niceTicks(world.lo, world.hi, w < 480 ? 5 : 8)) {
        label(ctx, String(t), plot.x(t), stripTop + stripHeight + 10, INK.dim, 'center');
      }
      label(ctx, world.axis, plot.left + plot.width / 2, stripTop + stripHeight + 30, INK.text, 'center');
    },
    [world, hist, kde, showTruth, truth, data, yMax],
  );

  const pickWorld = (id: WorldId) => {
    setWorldId(id);
    setChosenWidth(null);
    setChosenBandwidth(null);
    setShift(0);
  };

  const applyRule = (rule: Rule) => {
    const wide = Math.min(wMax, Math.max(wMin, facts.widths[rule]));
    setChosenWidth(wide);
    // start the bins at the smallest data value, as the rules assume
    const offset = (facts.min - world.lo) / wide;
    setShift(offset - Math.floor(offset));
  };

  const ruleLabel: Record<Rule, string> = { sturges: 'Sturges', scott: 'Scott', fd: 'Freedman–Diaconis' };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        aria-label="A histogram of one simulated sample, with every data value drawn as a mark under the axis, the true density as a dashed curve and optionally a kernel density estimate"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Population</span>
          <OptionGroup<WorldId>
            aria-label="Simulated population"
            value={worldId}
            onValueChange={pickWorld}
            options={WORLDS.map((w) => ({ value: w.id, label: w.label }))}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New sample</ActionButton>
        </div>

        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider
            label="Bin width"
            min={0}
            max={100}
            step={0.25}
            value={toLogSlider(width, wMin, wMax)}
            displayValue={`${fixed(width, width < 1 ? 2 : 1)} (${count(usedBins)} bins)`}
            onValueChange={(t) => setChosenWidth(fromLogSlider(t, wMin, wMax))}
          />
          <LabeledSlider
            label="Bin origin: slide every edge sideways"
            min={0}
            max={1}
            step={0.01}
            value={shift}
            displayValue={`${Math.round(shift * 100)}% of a bin`}
            onValueChange={setShift}
          />
          <LabeledSlider
            label="Sample size n"
            min={0}
            max={100}
            step={1}
            value={toLogSlider(n, MIN_N, MAX_N)}
            displayValue={count(n)}
            onValueChange={(t) => setN(Math.round(fromLogSlider(t, MIN_N, MAX_N)))}
          />
          {showKde && (
            <LabeledSlider
              label="Smoothing bandwidth h"
              tone="amber"
              min={0}
              max={100}
              step={0.25}
              value={toLogSlider(bandwidth, hMin, hMax)}
              displayValue={fixed(bandwidth, bandwidth < 1 ? 2 : 1)}
              onValueChange={(t) => setChosenBandwidth(fromLogSlider(t, hMin, hMax))}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Let a rule choose the bins</span>
          {(['sturges', 'scott', 'fd'] as const).map((rule) => (
            <ActionButton key={rule} onClick={() => applyRule(rule)}>
              {ruleLabel[rule]}: {facts.bins[rule]} bins
            </ActionButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showKde} onPressedChange={setShowKde} tone="amber">
            Smooth curve (kernel density estimate)
          </ToggleButton>
          {showKde && (
            <ActionButton onClick={() => setChosenBandwidth(null)} disabled={chosenBandwidth === null}>
              Rule-of-thumb bandwidth
            </ActionButton>
          )}
          <ToggleButton pressed={showTruth} onPressedChange={setShowTruth}>
            The true density
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={peaks} label="peaks in this histogram" alarming={peaks !== truth.peaks} />
          <DemoStat value={truth.peaks} label="peaks in the population" tone="emerald" />
          <DemoStat value={fixed(histError * 1000, 2)} label="histogram’s error against the truth (× 1000)" />
          <DemoStat
            value={kdeError === null ? '–' : fixed(kdeError * 1000, 2)}
            label="smooth curve’s error against the truth (× 1000)"
            tone="amber"
          />
        </div>

        <DemoCallout tone={peaks === truth.peaks ? 'emerald' : 'rose'}>
          {peaks < truth.peaks ? (
            <>
              With bins {fixed(width, 1)} wide this picture shows {peaks === 1 ? 'a single peak' : `${peaks} peaks`}, but
              the population has {truth.peaks}. Wide bins average real features away. Now move the bin origin: the same
              data, with the same bin width, can show a different number of peaks.
            </>
          ) : peaks > truth.peaks ? (
            <>
              This picture shows {peaks} peaks; the population has {truth.peaks === 1 ? 'one' : truth.peaks}. With{' '}
              {count(usedBins)} bins for {count(n)} values, each bar holds only a few points, and the extra bumps are
              chance. Widen the bins, or raise the sample size until the bumps settle.
            </>
          ) : (
            <>
              This picture shows {peaks === 1 ? 'one peak' : `${peaks} peaks`}, the same number as the population. The
              count alone does not make the picture right: watch the error against the truth as you change the width.
              It is large at both ends of the slider and smallest somewhere in between.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          All four populations are simulated; none is real data. Teal marks under the axis: the {count(n)} values
          themselves, which never move. Teal bars: one way of binning them, scaled so that the total area is 1. Dashed
          white: the density the values were drawn from, known here only because the sample is simulated. Amber: a
          kernel density estimate, which puts a small bell curve of width h on every value and adds them up. The error
          is the integrated squared difference between a picture and the dashed curve.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
