'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { zetaZeros } from '@/lib/rh/zeta';
import {
  DENSITY_HYPOTHESIS,
  DENSITY_RESULTS,
  QUASI_RIEMANN_EDGE,
  SHORT_INTERVAL_LANDMARKS,
  STRIP_LANDMARKS,
  VERIFIED_HEIGHT,
  ZERO_FREE_REGIONS,
  bestRegion,
  bestZeroFreeWidth,
  densityEnvelope,
  densityResultsBy,
  firstYear,
  lnZeroCount,
  log10ShareAllowed,
  regionCrossoverLnT,
  regionWidth,
  shortIntervalExponent,
  worstCaseDensity,
} from '@/lib/rh/state-of-play';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../Explicit/shared';
import { MACHINE, MACHINE_SOFT, PanelTitle, Prose, SourceLinks, StatusChip, powerOfTen, yearText } from './shared';

/**
 * The critical strip as a map. Top: σ across, height t up a logarithmic axis
 * the reader pans and zooms, with the verified segment of the line, the proved
 * zero-free regions and the results of 2026 as layers; a second view
 * magnifies the right-hand edge, where the proved regions live. Bottom: the
 * zero-density exponents A(σ) and what they allow.
 */

/** The map covers t from 10^0.5 (just above 3, where the explicit regions start) to 10^20,000. */
const U_MIN = 0.5;
const U_MAX = 20_000;
const MIN_SPAN = 4;
const U_VERIFIED = Math.log10(VERIFIED_HEIGHT.height);
/** Edge view: the horizontal coordinate is −log₁₀(1 − σ), from the critical line to 1 − σ = 10⁻⁶. */
const EDGE_RANGE: [number, number] = [Math.log10(2), 6];
const MAP_MARGIN = { left: 62, right: 14, top: 14, bottom: 40 };
const CHART_MARGIN = { left: 46, right: 14, top: 14, bottom: 40 };
const A_RANGE: [number, number] = [1.4, 3.1];
const SHOWN_ZEROS = 40;

type MapView = 'strip' | 'edge';

const VIEW_OPTIONS = [
  { value: 'strip' as const, label: 'Whole strip' },
  { value: 'edge' as const, label: 'Zoom on the right-hand edge' },
];

const ERA_OPTIONS = [
  { value: 1972, label: 'Known 1972–2024' },
  { value: 2024, label: 'With Guth–Maynard' },
];

const DENSITY_COLOURS = [SERIES[0], SERIES[5], SERIES[1]];
const DENSITY_NAMES = ['Ingham', 'Huxley', 'Guth–Maynard'];

function integerTicks(lo: number, hi: number): number[] {
  const span = hi - lo;
  const rough = span / 6;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude);
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(Math.round(v));
  return ticks;
}

export function TheMapOfTheStrip() {
  const [view, setView] = useState<MapView>('strip');
  const [range, setRange] = useState<[number, number]>([1, 30]);
  const [showVerified, setShowVerified] = useState(true);
  const [showRegions, setShowRegions] = useState(true);
  const [showAnnounced, setShowAnnounced] = useState(true);
  const [sigma, setSigma] = useState(0.75);
  const [log10T, setLog10T] = useState(12);
  const [era, setEra] = useState(2024);
  const drag = useRef<{ y: number; range: [number, number]; height: number } | null>(null);

  const zeros = useMemo(() => zetaZeros(SHOWN_ZEROS), []);
  const crossoverU = useMemo(() => regionCrossoverLnT() / Math.LN10, []);
  const classical = useMemo(() => bestRegion('classical'), []);
  const vk = useMemo(() => bestRegion('vinogradov-korobov'), []);

  const [u0, u1] = range;
  const probeU = (u0 + u1) / 2;
  const probeLnT = probeU * Math.LN10;
  const probe = bestZeroFreeWidth(probeLnT);
  const classicalAtProbe = regionWidth(classical, probeLnT);
  const vkAtProbe = regionWidth(vk, probeLnT);

  const clampRange = (lo: number, hi: number): [number, number] => {
    let span = Math.min(U_MAX - U_MIN, Math.max(MIN_SPAN, hi - lo));
    span = Math.round(span * 1000) / 1000;
    const start = Math.min(U_MAX - span, Math.max(U_MIN, lo));
    return [start, start + span];
  };
  const zoom = (factor: number) => {
    const span = (u1 - u0) * factor;
    setRange(clampRange(probeU - span / 2, probeU + span / 2));
  };

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const xRange: [number, number] = view === 'strip' ? [0, 1] : EDGE_RANGE;
      const plot = makePlot(width, height, xRange, [u0, u1], MAP_MARGIN);
      const right = plot.left + plot.width;
      const bottom = plot.top + plot.height;
      const clampX = (px: number) => Math.min(right, Math.max(plot.left, px));
      /** Pixel of the boundary σ = 1 − w. */
      const edgeX = (w: number) => clampX(view === 'strip' ? plot.x(1 - w) : plot.x(-Math.log10(Math.max(w, 1e-12))));
      const lineX = view === 'strip' ? plot.x(0.5) : plot.left;
      const uAt = (py: number) => u1 - ((py - plot.top) / plot.height) * (u1 - u0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();

      // The strip itself.
      ctx.fillStyle = INK.strip;
      ctx.fillRect(plot.left, plot.top, plot.width, plot.height);

      const verifiedY = Math.min(bottom, Math.max(plot.top, plot.y(U_VERIFIED)));
      if (showVerified && verifiedY < bottom) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.10)';
        ctx.fillRect(plot.left, verifiedY, plot.width, bottom - verifiedY);
      }

      if (showAnnounced) {
        const x78 = edgeX(1 - QUASI_RIEMANN_EDGE);
        ctx.fillStyle = MACHINE_SOFT;
        ctx.fillRect(x78, plot.top, right - x78, plot.height);
        if (view === 'strip') ctx.fillRect(plot.left, plot.top, plot.x(1 - QUASI_RIEMANN_EDGE) - plot.left, plot.height);
        ctx.strokeStyle = MACHINE;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.5;
        for (const x of view === 'strip' ? [x78, plot.x(1 - QUASI_RIEMANN_EDGE)] : [x78]) {
          ctx.beginPath();
          ctx.moveTo(x, plot.top);
          ctx.lineTo(x, bottom);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      if (showRegions) {
        // The widest proved region, filled; in the edge view also each family's boundary.
        const boundary: [number, number][] = [];
        for (let py = plot.top; py <= bottom; py += 2) boundary.push([bestZeroFreeWidth(uAt(py) * Math.LN10).width, py]);
        ctx.fillStyle = INK.provedSoft;
        ctx.beginPath();
        ctx.moveTo(right, plot.top);
        for (const [w, py] of boundary) ctx.lineTo(edgeX(w), py);
        ctx.lineTo(right, bottom);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK.proved;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        boundary.forEach(([w, py], i) => (i === 0 ? ctx.moveTo(edgeX(w), py) : ctx.lineTo(edgeX(w), py)));
        ctx.stroke();
        if (view === 'strip') {
          ctx.beginPath();
          ctx.moveTo(plot.left, plot.top);
          for (const [w, py] of boundary) ctx.lineTo(clampX(plot.x(w)), py);
          ctx.lineTo(plot.left, bottom);
          ctx.closePath();
          ctx.fill();
        } else {
          for (const [region, dash] of [
            [classical, [2, 3]],
            [vk, [7, 4]],
          ] as const) {
            ctx.setLineDash([...dash]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            let pen = false;
            for (let py = plot.top; py <= bottom; py += 2) {
              const w = regionWidth(region, uAt(py) * Math.LN10);
              if (w <= 0) continue;
              const px = plot.x(-Math.log10(w));
              if (pen) ctx.lineTo(px, py);
              else ctx.moveTo(px, py);
              pen = true;
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
      }

      // The critical line: solid where every zero has been checked, dashed above.
      ctx.lineWidth = 2.5;
      if (showVerified) {
        ctx.strokeStyle = INK.line;
        ctx.beginPath();
        ctx.moveTo(lineX + 1, bottom);
        ctx.lineTo(lineX + 1, verifiedY);
        ctx.stroke();
      }
      ctx.strokeStyle = showAnnounced ? MACHINE : INK.open;
      ctx.lineWidth = showAnnounced ? 2 : 1.5;
      ctx.setLineDash(showAnnounced ? [] : [5, 5]);
      ctx.beginPath();
      ctx.moveTo(lineX + 1, showVerified ? verifiedY : bottom);
      ctx.lineTo(lineX + 1, plot.top);
      ctx.stroke();
      ctx.setLineDash([]);

      // The first zeros, found here.
      for (const gamma of zeros) {
        const u = Math.log10(gamma);
        if (u > u0 && u < u1) disc(ctx, lineX + 1, plot.y(u), 2.5, INK.zero);
      }

      // The probe: the height the readouts describe.
      const probeY = plot.y(probeU);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, probeY);
      ctx.lineTo(right, probeY);
      ctx.stroke();
      ctx.restore();

      const textX = view === 'strip' ? lineX + 10 : plot.left + 10;
      label(ctx, `t = ${powerOfTen(probeU)}`, right - 6, probeY - 10, INK.text, 'right');
      if (showVerified && verifiedY > plot.top + 16 && verifiedY < bottom - 4) {
        label(ctx, 'every zero below here is on the line', textX, verifiedY + 11, INK.line);
      }
      if (showAnnounced) {
        const x78 = edgeX(1 - QUASI_RIEMANN_EDGE);
        label(ctx, 'σ > 7/8: claimed October 2026', x78 + 6, plot.top + 12, MACHINE);
        label(ctx, 'proved, November 2026: nothing off the line', textX, plot.top + 30, MACHINE);
      } else if (!showVerified || verifiedY > plot.top + 40) {
        label(ctx, 'not known by older methods', textX, plot.top + 30, INK.open);
      }
      if (showRegions && view === 'edge') {
        label(ctx, 'zero-free (proved)', right - 6, bottom - 12, INK.proved, 'right');
      }

      drawAxes(
        ctx,
        plot,
        view === 'strip' ? [0, 0.25, 0.5, 0.75, 1] : [1, 2, 3, 4, 5, 6],
        integerTicks(u0, u1),
        {
          xLabel: view === 'strip' ? 'σ = Re s' : 'σ, each step ten times closer to 1',
          yLabel: 'height t',
          fmtX: view === 'strip' ? (v) => (v === 0.5 ? '½' : String(v)) : (v) => `0.${'9'.repeat(v)}`,
          fmtY: (v) => `10^${v.toLocaleString('en-US')}`,
        },
      );
    },
    [view, u0, u1, showVerified, showRegions, showAnnounced, zeros, classical, vk],
  );

  // The density chart.
  const results = useMemo(() => densityResultsBy(era), [era]);
  const worst = useMemo(() => worstCaseDensity(results), [results]);
  const worstBefore = useMemo(() => worstCaseDensity(densityResultsBy(2023)), []);
  const envelope = densityEnvelope(sigma, results);
  const lnT = log10T * Math.LN10;
  const share = log10ShareAllowed(envelope, sigma, lnT);
  const allowed = Math.min(envelope * (1 - sigma) * log10T, lnZeroCount(lnT) / Math.LN10);
  const theta = shortIntervalExponent(worst.exponent);

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, 1], A_RANGE, CHART_MARGIN);
      drawAxes(ctx, plot, [0.5, 0.6, 0.7, 0.8, 0.9, 1], [1.5, 2, 2.5, 3], {
        xLabel: 'σ',
        yLabel: 'A(σ)',
        fmtX: (v) => (v === 0.5 ? '½' : String(v)),
      });
      const sample = (f: (s: number) => number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 200; i++) {
          const s = 0.5 + i / 400;
          pts.push([s, f(s)]);
        }
        return pts;
      };
      drawCurve(ctx, plot, [[0.5, DENSITY_HYPOTHESIS.exponent], [1, DENSITY_HYPOTHESIS.exponent]], INK.open, 1.5, [5, 5]);
      label(ctx, 'density hypothesis: A = 2', plot.left + 8, plot.y(2) + 11, INK.open);
      DENSITY_RESULTS.forEach((result, i) => {
        const active = results.includes(result);
        drawCurve(ctx, plot, sample(result.exponent), DENSITY_COLOURS[i], 1.25, active ? [] : [2, 4]);
      });
      drawCurve(ctx, plot, sample((s) => densityEnvelope(s, results)), INK.proved, 3);
      // The worst case: where the envelope peaks.
      disc(ctx, plot.x(worst.sigma), plot.y(worst.exponent), 4.5, INK.proved);
      label(ctx, worst.exponent > 2.35 ? '12/5' : '30/13', plot.x(worst.sigma), plot.y(worst.exponent) - 13, INK.proved, 'center');
      // The chosen σ.
      const px = plot.x(sigma);
      ctx.save();
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(px, plot.top);
      ctx.lineTo(px, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      if (envelope < A_RANGE[1]) disc(ctx, px, plot.y(envelope), 4, INK.accent);
      label(ctx, 'proved in 2026: no zeros with σ > ½ at all', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.open, 'right');
    },
    [sigma, results, worst, envelope],
  );

  const probeNote =
    probeU <= U_VERIFIED
      ? `At this height every zero has been computed and checked to lie on the line (${VERIFIED_HEIGHT.people}, ${VERIFIED_HEIGHT.year}). The zero-free region is what could be proved without computing them.`
      : probeU < crossoverU
        ? `Above the verified height, by older methods, a zero could be anywhere in the strip outside the teal sliver. The classical region is the wider of the two here; the Vinogradov–Korobov region only overtakes it at t ≈ ${powerOfTen(crossoverU, 0)}.`
        : `Beyond t ≈ ${powerOfTen(crossoverU, 0)} the Vinogradov–Korobov region is the wider one. No zero has ever been computed anywhere near this height.`;

  return (
    <DemoFrame>
      <PanelTitle>The critical strip before the proof, with height on a logarithmic axis</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[420px] w-full cursor-grab touch-none active:cursor-grabbing"
          role="img"
          aria-label={`Map of the critical strip for heights from ${powerOfTen(u0)} to ${powerOfTen(u1)}. At height ${powerOfTen(probeU)} the widest proved zero-free region reaches ${fixed(probe.width, 5)} in from the edge, against the full 0.5 proved in November 2026.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { y: pointerPos(e)[1], range, height: e.currentTarget.clientHeight - MAP_MARGIN.top - MAP_MARGIN.bottom };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const shift = ((pointerPos(e)[1] - d.y) / Math.max(1, d.height)) * (d.range[1] - d.range[0]);
            setRange(clampRange(d.range[0] + shift, d.range[1] + shift));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={VIEW_OPTIONS} value={view} onValueChange={setView} aria-label="Horizontal scale of the map" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showVerified} onPressedChange={setShowVerified} tone="emerald" size="sm">
            Verified by computation
          </ToggleButton>
          <ToggleButton pressed={showRegions} onPressedChange={setShowRegions} tone="teal" size="sm">
            Zero-free regions
          </ToggleButton>
          <ToggleButton pressed={showAnnounced} onPressedChange={setShowAnnounced} tone="violet" size="sm">
            New in 2026
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => zoom(0.5)} size="sm" disabled={u1 - u0 <= MIN_SPAN}>
            Zoom in
          </ActionButton>
          <ActionButton onClick={() => zoom(2)} size="sm" disabled={u1 - u0 >= U_MAX - U_MIN}>
            Zoom out
          </ActionButton>
          <ActionButton onClick={() => setRange([1, 13])} size="sm">
            Computed heights
          </ActionButton>
          <ActionButton onClick={() => setRange([1, 30])} size="sm">
            Up to 10<sup>30</sup>
          </ActionButton>
          <ActionButton onClick={() => setRange(clampRange(crossoverU - 4000, crossoverU + 4000))} size="sm">
            Where the regions cross
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={powerOfTen(probeU)} label="height t at the dashed probe line" />
          <DemoStat value={fixed(classicalAtProbe, 5)} label={`classical width, 1/(${classical.constant} ln t)`} tone="teal" />
          <DemoStat value={fixed(vkAtProbe, 5)} label={`Vinogradov–Korobov width, constant ${vk.constant}`} tone="teal" />
          <DemoStat
            value={`${fixed((100 * probe.width) / 0.5, 2)}%`}
            label="of the distance from σ = 1 to the line that is proved zero-free"
            alarming
          />
        </div>
        <DemoCallout>
          {probeNote} In the whole-strip view the teal region is a hair along each edge: that it needs its own zoom
          is the point.{' '}
          {showAnnounced
            ? 'Violet marks the two results of 2026: the half-plane σ > 7/8 claimed in October, and the proof of November, which leaves nothing off the line.'
            : 'Switch on “New in 2026” to see what changed.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.line}>critical line, every zero verified up to 3 × 10¹²</Key>
          <Key colour={INK.proved}>proved zero-free</Key>
          <Key colour={MACHINE}>new in 2026: the σ &gt; 7/8 claim and the proof</Key>
          <Key colour={INK.zero}>the first {SHOWN_ZEROS} zeros, found by your browser</Key>
          <Key colour={INK.open} dashed>
            not known by older methods
          </Key>
        </Legend>
        <DemoNote>
          Drag the map up and down to change the height; the readouts describe the dashed probe line at mid-height.
          The horizontal axis is σ, the vertical axis is the height t on a logarithmic scale reaching 10<sup>20,000</sup>. In
          the edge view each step to the right is ten times closer to σ = 1, the dotted teal curve is the best
          classical region and the dashed one the best Vinogradov–Korobov region.
        </DemoNote>
        <details className="rounded-lg border bg-muted/30 text-sm">
          <summary className="cursor-pointer px-3 py-2 font-medium">The results on this map, with sources</summary>
          <ul className="space-y-3 border-t px-3 py-3 text-xs">
            {[...STRIP_LANDMARKS.slice(0, 4), VERIFIED_HEIGHT, ...ZERO_FREE_REGIONS, ...STRIP_LANDMARKS.slice(4)]
              .slice()
              .sort((a, b) => firstYear(a) - firstYear(b))
              .map((entry) => (
                <li key={entry.id}>
                  <span className="font-mono tabular-nums">{yearText(entry.year)}</span> · <span className="font-medium">{entry.people}</span>{' '}
                  <StatusChip status={entry.status} />
                  <br />
                  <Prose>{entry.text}</Prose> <SourceLinks sources={entry.sources} />
                </li>
              ))}
          </ul>
        </details>
      </DemoControls>

      <PanelTitle>Where zeros had been proved rare</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`Zero-density exponents against sigma. At sigma ${fixed(sigma, 3)} the best bound shown is A = ${fixed(envelope, 3)}. The worst case over all sigma is ${fixed(worst.exponent, 4)} at sigma ${fixed(worst.sigma, 2)}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={ERA_OPTIONS} value={era} onValueChange={setEra} aria-label="Which density estimates to include" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="σ" value={sigma} displayValue={fixed(sigma, 3)} min={0.5} max={0.995} step={0.005} onValueChange={setSigma} />
          <LabeledSlider label="height T" value={log10T} displayValue={`10^${log10T}`} min={4} max={30} step={1} onValueChange={setLog10T} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(envelope, 4)} label={`best A(σ) at σ = ${fixed(sigma, 3)}`} tone="teal" />
          <DemoStat
            value={`≤ ${powerOfTen(allowed)}`}
            label={`zeros allowed with real part ≥ σ, out of about ${powerOfTen(lnZeroCount(lnT) / Math.LN10)} up to T`}
            tone="teal"
          />
          <DemoStat value={share > -0.005 ? 'no limit' : `1 in ${powerOfTen(-share)}`} label="largest share of the zeros that could lie that far right" alarming />
          <DemoStat value={`θ > ${fixed(theta, 4)}`} label={`primes counted correctly in [x, x + x^θ]; worst-case A = ${fixed(worst.exponent, 4)}`} tone="teal" />
        </div>
        <DemoCallout>
          {era >= 2024
            ? `Guth and Maynard lowered the worst case from ${fixed(worstBefore.exponent, 1)} (at σ = ¾) to 30/13 ≈ ${fixed(worst.exponent, 4)} (at σ = ${fixed(worst.sigma, 1)}), and with it the interval exponent from 7/12 to 17/30.`
            : 'For 52 years the worst case was 12/5, where Ingham’s and Huxley’s curves cross at σ = ¾, giving the interval exponent 7/12.'}{' '}
          The density hypothesis gives θ &gt; ½, as the Riemann hypothesis does, and both are theorems since
          November 2026. None of these older bounds puts a single zero on the line: they only limit how many could
          stray, and at σ = ½ they say nothing.
        </DemoCallout>
        <Legend>
          {DENSITY_RESULTS.map((result, i) => (
            <Key key={result.id} colour={DENSITY_COLOURS[i]}>
              {DENSITY_NAMES[i]} {firstYear(result)}: <Prose>{result.formula}</Prose>
            </Key>
          ))}
          <Key colour={INK.proved}>the best of them (bold)</Key>
          <Key colour={INK.accent}>your σ</Key>
        </Legend>
        <DemoNote>
          N(σ, T) is the number of zeros with real part at least σ and height at most T; a density estimate says it
          is at most T<sup>A(σ)(1 − σ)</sup>, up to a factor smaller than any power of T. Only three named estimates are drawn. For σ above about 0.76 others (Jutila, Heath-Brown, Bourgain, Pintz)
          are stronger; the worst case and the interval exponent are unaffected. The counts read the bound at face
          value, ignoring the o(1) in the exponent.
        </DemoNote>
        <details className="rounded-lg border bg-muted/30 text-sm">
          <summary className="cursor-pointer px-3 py-2 font-medium">The density results and their consequences, with sources</summary>
          <ul className="space-y-3 border-t px-3 py-3 text-xs">
            {[...DENSITY_RESULTS, DENSITY_HYPOTHESIS, ...SHORT_INTERVAL_LANDMARKS].map((entry) => (
              <li key={entry.id}>
                <span className="font-mono tabular-nums">{yearText(entry.year)}</span> · <span className="font-medium">{entry.people}</span>{' '}
                <StatusChip status={entry.status} />
                <br />
                <Prose>{entry.text}</Prose> <SourceLinks sources={entry.sources} />
              </li>
            ))}
          </ul>
        </details>
      </DemoControls>
    </DemoFrame>
  );
}
