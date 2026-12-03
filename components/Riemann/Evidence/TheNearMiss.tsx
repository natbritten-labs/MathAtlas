'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fastZ, ZERO_COMPUTATIONS } from '@/lib/rh/riemann-siegel';
import { sExtremes } from '@/lib/rh/zero-counting';
import { hardyZ, meanZeroSpacing } from '@/lib/rh/zeta';
import {
  FAILED_PATTERNS,
  archBetween,
  closePairs,
  firstGramFailure,
  firstRaceLeadChange,
  heightOfZeroNumber,
  liouvilleMaximum,
  zerosBelow,
  type FailedPattern,
} from '@/lib/rh/evidence';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { PanelTitle, SCAN_HEIGHT, powerOfTen, useScannedZeros } from './shared';

/**
 * Lehmer's phenomenon. Top: Z(t) around a pair of zeros, with a zoom that
 * goes from "the curve touches the axis" to the two crossings resolved.
 * Middle: every gap between neighbouring zeros below height 10,000, and the
 * close pairs among them. Then how little of the scale that matters,
 * ln ln T, all computation has covered, and the patterns that failed.
 */

/** Where the view opens: the pair Lehmer found in 1956. The zeros themselves come from the scan. */
const LEHMER_CENTRE = 7005.0817;
const WIDE = 12;
const NARROW = 0.1;
const CURVE_POINTS = 700;
const CHECK_POINTS = 41;
const GAP_TOP = 3.2;
const MARGIN = { left: 50, right: 14, top: 18, bottom: 36 };

/** The verifications marked on the last chart: every zero up to a height, with the count checked. */
const MARKED_YEARS: [number, number][] = [
  [1903, 15],
  [1936, 1041],
  [1956, 25000],
  [1986, 1500000001],
  [2004, 1e13],
  [2021, 1.2363e13],
];

function digitsOf(pattern: FailedPattern): string {
  const digits = Math.floor(pattern.log10Failure) + 1;
  if (digits < 1000) return `${digits}`;
  const exponent = Math.floor(Math.log10(digits));
  return `about ${(digits / 10 ** exponent).toFixed(1)} × 10^${exponent}`;
}

export function TheNearMiss() {
  const { scan, zeros, found, ready } = useScannedZeros();
  const [centre, setCentre] = useState(LEHMER_CENTRE);
  const [logWidth, setLogWidth] = useState(Math.log10(6));
  const [playing, setPlaying] = useState(false);
  const [check, setCheck] = useState(true);
  const [threshold, setThreshold] = useState(0.12);
  const [checked, setChecked] = useState<{ gram: number; race: number; liouville: number } | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    setChecked({ gram: firstGramFailure(), race: firstRaceLeadChange(30_000), liouville: liouvilleMaximum(1e6).value });
  }, []);

  const width = 10 ** logWidth;
  const from = centre - width / 2;
  const to = centre + width / 2;

  useAnimationLoop((dt) => {
    const next = Math.max(Math.log10(NARROW), logWidth - 0.55 * dt);
    setLogWidth(next);
    if (next <= Math.log10(NARROW)) setPlaying(false);
  }, playing);

  // --- The pair in view ---------------------------------------------------------------

  const count = found;
  const lowerIndex = Math.max(0, Math.min(count - 2, scan ? zerosBelow(scan, centre) - 1 : 0));
  const havePair = count >= 2 && zeros[lowerIndex] <= centre && zeros[lowerIndex + 1] >= centre;
  const lower = havePair ? zeros[lowerIndex] : NaN;
  const upper = havePair ? zeros[lowerIndex + 1] : NaN;
  const arch = useMemo(() => (havePair ? archBetween(lower, upper) : { at: NaN, height: NaN }), [havePair, lower, upper]);
  const spacing = meanZeroSpacing(centre);

  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    let top = 0;
    for (let i = 0; i < CURVE_POINTS; i++) {
      const t = from + ((to - from) * i) / (CURVE_POINTS - 1);
      const z = fastZ(t);
      if (Math.abs(z) > top) top = Math.abs(z);
      pts.push([t, z]);
    }
    return { pts, top };
  }, [from, to]);

  // The same curve by the slow formula, a few points a frame.
  const slow = useMemo(() => ({ pts: [] as [number, number][] }), [from, to, check]); // eslint-disable-line react-hooks/exhaustive-deps
  const slowBusy = check && !playing && slow.pts.length < CHECK_POINTS;
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (slow.pts.length < CHECK_POINTS && performance.now() - start < budgetMs) {
        const t = from + ((to - from) * (slow.pts.length + 0.5)) / CHECK_POINTS;
        slow.pts.push([t, hardyZ(t)]);
      }
      setTick((n) => n + 1);
    },
    slowBusy,
    { budgetMs: 8 },
  );
  let worstDisagreement = 0;
  for (const [t, z] of slow.pts) worstDisagreement = Math.max(worstDisagreement, Math.abs(z - fastZ(t)));

  const curveRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(curve.top * 1.12, 1e-4);
      const plot = makePlot(w, h, [from, to], [-top, top], MARGIN);
      const decimals = Math.max(0, Math.min(4, Math.ceil(-Math.log10(width)) + 1));
      const yDecimals = top >= 4 ? 0 : top >= 0.4 ? 1 : top >= 0.04 ? 2 : 3;
      drawAxes(ctx, plot, niceTicks(from, to, w < 500 ? 3 : 5), niceTicks(-top, top, 4), {
        xLabel: 'height t on the critical line',
        fmtX: (v) => fixed(v, decimals),
        fmtY: (v) => fixed(v, yDecimals),
      });
      drawCurve(ctx, plot, [[from, 0], [to, 0]], INK.line, 1.5);
      drawCurve(ctx, plot, curve.pts, INK.smooth, 1.8);
      if (check) for (const [t, z] of slow.pts) disc(ctx, plot.x(t), plot.y(z), 2.4, INK.computed);
      if (scan) {
        for (let i = zerosBelow(scan, from); i < count && zeros[i] <= to; i++) disc(ctx, plot.x(zeros[i]), plot.y(0), 3.5, INK.zero);
      }
      if (havePair && arch.at > from && arch.at < to) {
        const px = plot.x(arch.at);
        const py = plot.y(arch.height);
        const visible = Math.abs(py - plot.y(0)) > 6;
        if (visible) {
          ctx.strokeStyle = INK.error;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(px, plot.y(0));
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        label(
          ctx,
          visible ? `arch: ${fixed(arch.height, 5)}` : 'two zeros here, too close to tell apart',
          px,
          py + (arch.height > 0 || !visible ? -14 : 14),
          INK.error,
          'center',
        );
      }
      label(ctx, 'Z(t)', plot.left + 4, plot.top + 9, INK.smooth);
    },
    [curve, slow.pts.length, check, count, havePair, arch, from, to],
  );

  // --- Every gap below the scan height --------------------------------------------------

  const pairs = useMemo(() => closePairs(zeros, threshold, count), [zeros, count, threshold]);
  const extremes = useMemo(() => (ready ? sExtremes(zeros.slice(0, count)) : null), [ready, zeros, count]);

  const gapsRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, SCAN_HEIGHT], [0, GAP_TOP], MARGIN);
      drawAxes(ctx, plot, [0, 2000, 4000, 6000, 8000, 10000], [0, 1, 2, 3], {
        xLabel: 'height t',
        fmtX: (v) => grouped(v),
      });
      ctx.fillStyle = INK.zeroSoft;
      for (let i = 0; i + 1 < count; i++) {
        const mid = (zeros[i] + zeros[i + 1]) / 2;
        const gap = (zeros[i + 1] - zeros[i]) / meanZeroSpacing(mid);
        ctx.fillRect(plot.x(mid) - 0.6, plot.y(Math.min(GAP_TOP, gap)) - 0.6, 1.2, 1.2);
      }
      const py = plot.y(threshold);
      ctx.strokeStyle = INK.error;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, py);
      ctx.lineTo(plot.left + plot.width, py);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const pair of pairs) {
        const px = plot.x((pair.lower + pair.upper) / 2);
        disc(ctx, px, plot.y(pair.normalisedGap), 3.2, INK.computed);
        if (pair.lower === lower) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, plot.y(pair.normalisedGap), 7, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      if (scan && !ready) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.fillRect(plot.x(scan.reached), plot.top, plot.left + plot.width - plot.x(scan.reached), plot.height);
      }
      label(ctx, 'gap to the next zero ÷ mean spacing', plot.left + 4, plot.top + 9, INK.dim);
    },
    [count, pairs, threshold, lower, ready],
  );

  const pickPair = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pairs.length) return;
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [0, SCAN_HEIGHT], [0, GAP_TOP], MARGIN);
    const t = plot.xInv(px);
    let best = pairs[0];
    for (const pair of pairs) if (Math.abs(pair.lower - t) < Math.abs(best.lower - t)) best = pair;
    view(best.archAt);
  };
  const view = (t: number) => {
    setPlaying(false);
    setCentre(t);
    setLogWidth(Math.log10(1.5));
  };

  // --- How far computation reaches ------------------------------------------------------

  const history = useMemo(
    () =>
      MARKED_YEARS.map(([year, zerosChecked]) => {
        const entry = ZERO_COMPUTATIONS.find((c) => c.year === year && c.count === zerosChecked);
        const height = heightOfZeroNumber(zerosChecked);
        return { year, who: entry?.who ?? '', height, lnln: Math.log(Math.log(height)) };
      }),
    [],
  );
  const odlyzkoHeight = useMemo(() => heightOfZeroNumber(1e22), []);
  const first = history[0];
  const last = history[history.length - 1];

  const historyRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [1, 30], [0.6, 4.6], MARGIN);
      drawAxes(ctx, plot, [1, 5, 10, 15, 20, 25, 30], [1, 2, 3, 4], {
        xLabel: 'height T, on a logarithmic scale',
        fmtX: (v) => `10^${v}`,
      });
      const reached = Math.log10(last.height);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(plot.x(reached), plot.top, plot.left + plot.width - plot.x(reached), plot.height);
      const pts: [number, number][] = [];
      for (let i = 0; i <= 290; i++) {
        const log10T = 1 + i / 10;
        pts.push([log10T, Math.log(log10T * Math.LN10)]);
      }
      drawCurve(ctx, plot, pts.filter(([x]) => x <= reached), INK.smooth, 2);
      drawCurve(ctx, plot, pts.filter(([x]) => x >= reached), INK.open, 2, [6, 5]);
      history.forEach((point, i) => {
        const px = plot.x(Math.log10(point.height));
        const py = plot.y(point.lnln);
        disc(ctx, px, py, 4, INK.proved);
        const lastTwo = i >= history.length - 2;
        label(
          ctx,
          String(point.year),
          px + (i === history.length - 1 ? 7 : 0),
          py + (lastTwo && i === history.length - 2 ? 15 : -13),
          INK.proved,
          i === history.length - 1 ? 'left' : 'center',
        );
      });
      const here = Math.log10(SCAN_HEIGHT);
      disc(ctx, plot.x(here), plot.y(Math.log(Math.log(SCAN_HEIGHT))), 4, INK.computed);
      label(ctx, 'this page', plot.x(here), plot.y(Math.log(Math.log(SCAN_HEIGHT))) + 15, INK.computed, 'center');
      const ox = plot.x(Math.log10(odlyzkoHeight));
      const oy = plot.y(Math.log(Math.log(odlyzkoHeight)));
      ctx.strokeStyle = INK.zero;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'samples near zero 10^22', ox, oy + 15, INK.zero, 'center');
      label(ctx, 'ln ln T', plot.left + 4, plot.top + 9, INK.smooth);
      label(ctx, 'never computed', plot.left + plot.width - 4, plot.top + 9, INK.dim, 'right');
    },
    [history, odlyzkoHeight],
  );

  const checkedHere = (pattern: FailedPattern): string => {
    if (!checked) return '…';
    switch (pattern.id) {
      case 'gram':
        return `fails at n = ${checked.gram}: found again here`;
      case 'race-mod-4':
        return `lead changes at ${grouped(checked.race)}: found again here`;
      case 'polya':
        return checked.liouville <= 0 ? 'holds for every x up to 10^6 here' : 'fails here';
      case 'mertens':
        return 'holds up to 10^7 here (the demo above)';
      case 'race-li':
        return 'holds up to 10^7 here (the first demo)';
      default:
        return 'out of reach of a browser';
    }
  };

  const lehmer = havePair && lowerIndex + 1 === 6709;

  return (
    <DemoFrame>
      <PanelTitle>Z(t) between two zeros</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={curveRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={`Hardy’s function Z of t from ${fixed(from, 2)} to ${fixed(to, 2)}. ${havePair ? `Zeros number ${lowerIndex + 1} and ${lowerIndex + 2} are ${fixed(upper - lower, 4)} apart and the curve between them reaches only ${fixed(arch.height, 5)}.` : ''}`}
        />
      </div>
      <DemoControls>
        {!ready && (
          <Progress fraction={(scan?.reached ?? 0) / SCAN_HEIGHT} name="Scanning the critical line">
            scanning: height {grouped(scan?.reached ?? 0)}, {grouped(found)} zeros
          </Progress>
        )}
        <LabeledSlider
          label="Width of the view in t"
          value={-logWidth}
          displayValue={fixed(width, width < 1 ? 2 : 1)}
          min={-Math.log10(WIDE)}
          max={-Math.log10(NARROW)}
          step={0.01}
          onValueChange={(v) => {
            setPlaying(false);
            setLogWidth(-v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying(!playing)} disabled={!playing && width <= NARROW * 1.01}>
            {playing ? 'Pause' : 'Play: zoom in'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setCentre(LEHMER_CENTRE);
              setLogWidth(Math.log10(6));
            }}
          >
            Reset to Lehmer’s pair
          </ActionButton>
          <ToggleButton pressed={check} onPressedChange={setCheck}>
            Check with the slow formula
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={havePair ? fixed(lower, 8) : '…'}
            label={havePair ? `zero number ${grouped(lowerIndex + 1)}` : 'lower zero'}
          />
          <DemoStat
            value={havePair ? fixed(upper, 8) : '…'}
            label={havePair ? `zero number ${grouped(lowerIndex + 2)}` : 'upper zero'}
          />
          <DemoStat
            value={havePair ? fixed(upper - lower, 5) : '…'}
            label={havePair ? `gap; the mean spacing here is ${fixed(spacing, 3)}, so ${fixed((upper - lower) / spacing, 3)} of it` : 'gap'}
          />
          <DemoStat value={havePair ? fixed(arch.height, 6) : '…'} label="height of the arch between them" tone="rose" />
        </div>
        <DemoCallout>
          {!havePair
            ? 'The scan has not reached this height yet.'
            : lehmer
              ? `These are the two zeros Lehmer met in 1956. Between them Z rises to ${fixed(arch.height, 5)} and comes back, in a view where it swings as far as ${fixed(curve.top, curve.top < 1 ? 3 : 1)} from the axis. If that arch had stopped short of the axis, Z would have had a negative local maximum there, and two zeros would have been missing from the line, which means two zeros off it: a counterexample to what is now a theorem. ${check && slow.pts.length ? `The lime dots are the same function from a different formula, ${grouped(Math.round(centre))} terms a point against ${Math.floor(Math.sqrt(centre / (2 * Math.PI)))}; they differ from the curve by at most ${worstDisagreement.toExponential(1)}.` : ''}`
              : `Zeros ${grouped(lowerIndex + 1)} and ${grouped(lowerIndex + 2)} are ${fixed((upper - lower) / spacing, 3)} of a mean spacing apart, and Z between them reaches ${fixed(arch.height, 5)}. Each of these is a place where the zeros keep to the line by a small margin.`}
        </DemoCallout>

        <div className="-mx-4 border-t" />
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Find close pairs: every gap below height {grouped(SCAN_HEIGHT)}
        </div>
        <div className="-mx-4" style={{ background: INK.background }}>
          <canvas
            ref={gapsRef}
            className="h-[170px] w-full cursor-pointer"
            role="img"
            aria-label={`Each gap between neighbouring zeros below height ${SCAN_HEIGHT}, divided by the mean spacing. ${pairs.length} gaps are below ${fixed(threshold, 2)}.`}
            onPointerDown={pickPair}
          />
        </div>
        <LabeledSlider
          label="List pairs closer than this fraction of the mean spacing"
          value={threshold}
          displayValue={fixed(threshold, 2)}
          min={0.03}
          max={0.3}
          step={0.01}
          onValueChange={setThreshold}
        />
        <div className="relative overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Zeros</th>
                <th className="px-3 py-2 font-medium">Heights</th>
                <th className="px-3 py-2 font-medium">Gap ÷ mean spacing</th>
                <th className="px-3 py-2 font-medium">Arch</th>
                <th className="px-3 py-2 font-medium">
                  <span className="sr-only">Show</span>
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {pairs.slice(0, 40).map((pair) => (
                <tr key={pair.index} className={`border-t ${pair.lower === lower ? 'bg-primary/10' : ''}`}>
                  <td className="px-3 py-1.5">
                    {grouped(pair.index)}, {grouped(pair.index + 1)}
                  </td>
                  <td className="px-3 py-1.5">
                    {fixed(pair.lower, 4)}, {fixed(pair.upper, 4)}
                  </td>
                  <td className="px-3 py-1.5">{fixed(pair.normalisedGap, 3)}</td>
                  <td className="px-3 py-1.5">{fixed(pair.archHeight, 5)}</td>
                  <td className="px-3 py-1.5">
                    <ActionButton onClick={() => view(pair.archAt)} aria-label={`Show zeros ${pair.index} and ${pair.index + 1}`}>
                      Show
                    </ActionButton>
                  </td>
                </tr>
              ))}
              {pairs.length === 0 && (
                <tr className="border-t">
                  <td className="px-3 py-2 font-sans text-muted-foreground" colSpan={5}>
                    {ready ? 'No pair this close below height 10,000.' : 'Scanning…'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pairs.length > 40 && <p className="text-xs text-muted-foreground">Showing the first 40 of {pairs.length} pairs.</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(found)} label={`zeros found below height ${grouped(Math.min(SCAN_HEIGHT, scan?.reached ?? 0))}`} />
          <DemoStat value={grouped(pairs.length)} label={`pairs closer than ${fixed(threshold, 2)} of the mean spacing`} />
          <DemoStat
            value={scan ? fixed(scan.largest.value, 2) : '…'}
            label={scan ? `largest |Z(t)| met, at t = ${fixed(scan.largest.at, 2)}` : 'largest |Z(t)| met'}
          />
          <DemoStat
            value={extremes ? `${fixed(extremes.min, 2)} to ${fixed(extremes.max, 2)}` : '…'}
            label="range of S(T), the error in the zero count"
          />
        </div>

        <div className="-mx-4 border-t" />
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          How far the computations really reach
        </div>
        <div className="-mx-4" style={{ background: INK.background }}>
          <canvas
            ref={historyRef}
            className="h-[220px] w-full"
            role="img"
            aria-label={`The function ln ln T against T from ten to ten to the thirtieth power, with the heights verified in 1903, 1936, 1956, 1986, 2004 and 2021 marked. It has risen only from ${fixed(first.lnln, 2)} to ${fixed(last.lnln, 2)}.`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(first.lnln, 2)} label={`ln ln T where Gram stopped in ${first.year}, T ≈ ${fixed(first.height, 0)}`} tone="teal" />
          <DemoStat
            value={fixed(last.lnln, 2)}
            label={`ln ln T at the ${last.year} record, T ≈ ${powerOfTen(Math.log(last.height), 0)}`}
            tone="teal"
          />
          <DemoStat value={fixed(Math.sqrt(last.lnln / first.lnln), 2)} label="factor by which √(ln ln T) has grown in between" />
          <DemoStat value={powerOfTen(Math.exp(5), 1)} label="height T at which ln ln T reaches 5" />
        </div>

        <div className="-mx-4 border-t" />
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Patterns that held, and then did not</div>
        <div className="relative overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Pattern</th>
                <th className="px-3 py-2 font-medium">First failure</th>
                <th className="px-3 py-2 font-medium">Digits</th>
                <th className="px-3 py-2 font-medium">Shown false by</th>
                <th className="px-3 py-2 font-medium">In this browser</th>
              </tr>
            </thead>
            <tbody>
              {FAILED_PATTERNS.map((pattern) => (
                <tr key={pattern.id} className="border-t align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium text-foreground">{pattern.name}</div>
                    <div className="text-muted-foreground">
                      <MathText>{pattern.claim}</MathText> <MathText>{pattern.proposed}</MathText>.
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <MathText>{pattern.firstFailure}</MathText>
                    <div className="text-muted-foreground">
                      <MathText>{pattern.note}</MathText>{' '}
                      <a href={pattern.source} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                        source
                      </a>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">
                    <MathText>{`${pattern.exact ? '' : 'at most '}${digitsOf(pattern)}`}</MathText>
                  </td>
                  <td className="px-3 py-2">
                    {pattern.failedBy}, {pattern.year}
                  </td>
                  <td className="px-3 py-2">
                    <MathText>{checkedHere(pattern)}</MathText>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.smooth}>Z(t), by the Riemann–Siegel formula; ln ln T</Key>
          <Key colour={INK.computed}>computed here a second way; close pairs; this page’s reach</Key>
          <Key colour={INK.zero}>zeros, and the gaps between them</Key>
          <Key colour={INK.line}>the axis Z = 0</Key>
          <Key colour={INK.proved}>heights verified, by year</Key>
          <Key colour={INK.open} dashed>
            beyond every verification
          </Key>
        </Legend>
        <DemoNote>
          The scan evaluates Z twelve times in every mean spacing and records a zero at each sign change. Where |Z|
          dips without changing sign on that grid, it follows the dip to its bottom to see whether the curve crosses
          after all, which is how a pair closer than the grid is found; the total is then checked against the
          Riemann–von Mangoldt count. Heights on the last chart are computed from the number of zeros each project
          checked, by inverting the smooth counting formula. All of it is double-precision arithmetic: a rigorous
          verification, such as Platt and Trudgian’s of 2021, uses interval arithmetic and Turing’s method to prove
          that no zero has been missed. The typical size of S(T) and of ln |ζ(½ + iT)| grows like √(ln ln T) (Selberg),
          which is why ln ln T is the scale to watch.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
