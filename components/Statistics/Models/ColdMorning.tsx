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
} from '@/components/shared/DemoControls';
import { CHALLENGER } from '@/lib/statistics/datasets';
import { fitLine } from '@/lib/statistics/describe';
import { bootstrapLogisticCurve, fitLogistic, logisticCurve, pointwiseBand } from '@/lib/statistics/models';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  INK,
  curvePoints,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
  type Plot,
} from '../shared/canvas';
import { clamp, fixed, line, pEquals, percent, ring, withAlpha } from './shared';

/**
 * The 23 shuttle flights before Challenger: launch temperature and whether
 * any O-ring showed thermal distress. Four views tell the story in order:
 * the damaged flights alone, all the flights, a straight line through a
 * yes/no outcome, and logistic regression with its fit converging, a
 * bootstrap band and a temperature marker. Points can be moved and flipped.
 */

const HEIGHT = 430;
const T_LO = 26;
const T_HI = 86;
const CHALLENGER_TEMPERATURE = 31;
const GRID = Array.from({ length: T_HI - T_LO + 1 }, (_, i) => T_LO + i);
const BOOTSTRAPS = 1000;
const PER_FRAME = 20;
const STEP_SECONDS = 0.9;
const STACK = 10;
const MARGIN = { left: 52, right: 16, top: 30, bottom: 40 };

type View = 'damage' | 'all' | 'line' | 'logistic';
interface Flight {
  temperature: number;
  distress: 0 | 1;
}

const REAL: Flight[] = CHALLENGER.map((f) => ({ ...f }));

function yRange(view: View): [number, number] {
  return view === 'line' ? [-0.3, 2.05] : [-0.16, 1.16];
}

function plotFor(width: number, view: View): Plot {
  return makePlot(width, HEIGHT, [T_LO, T_HI], yRange(view), MARGIN);
}

/** Pixel position of each flight: stacked away from the middle where flights share a temperature and outcome. */
function layout(flights: readonly Flight[], plot: Plot): [number, number][] {
  const seen = new Map<string, number>();
  return flights.map((f) => {
    const key = `${f.temperature}:${f.distress}`;
    const level = seen.get(key) ?? 0;
    seen.set(key, level + 1);
    return [plot.x(f.temperature), plot.y(f.distress) + (f.distress ? -1 : 1) * level * STACK];
  });
}

export function ColdMorning() {
  const [flights, setFlights] = useState<Flight[]>(REAL);
  const [view, setView] = useState<View>('logistic');
  const [marker, setMarker] = useState(CHALLENGER_TEMPERATURE);
  /** Which IRLS iterate is on screen while the fit is being replayed; null shows the final fit. */
  const [iterate, setIterate] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const clock = useRef(0);
  const boot = useRef<{ curves: number[][]; rng: Rng }>({ curves: [], rng: mulberry32(1986) });
  const drag = useRef<{ index: number; startX: number; moved: boolean } | null>(null);

  const edited = flights.some((f, i) => f.temperature !== REAL[i].temperature || f.distress !== REAL[i].distress);
  const xs = useMemo(() => flights.map((f) => f.temperature), [flights]);
  const ys = useMemo(() => flights.map((f) => f.distress), [flights]);
  const fit = useMemo(() => fitLogistic([xs], ys), [xs, ys]);
  const straight = useMemo(() => fitLine(xs, ys), [xs, ys]);
  const coldest = Math.min(...xs);
  const damaged = flights.filter((f) => f.distress === 1);
  const undamaged = flights.filter((f) => f.distress === 0);

  const clearBootstrap = () => {
    boot.current = { curves: [], rng: mulberry32(1986) };
    setRunning(false);
  };
  const changeFlights = (next: Flight[]) => {
    setFlights(next);
    setIterate(null);
    clearBootstrap();
  };

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const b = boot.current;
      let done = 0;
      while (b.curves.length < BOOTSTRAPS && done < PER_FRAME && performance.now() - start < budgetMs) {
        b.curves.push(bootstrapLogisticCurve(b.rng, xs, ys, GRID));
        done++;
      }
      setTick((t) => t + 1);
      return b.curves.length < BOOTSTRAPS;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    setIterate((k) => (k === null || k + 1 >= fit.path.length ? null : k + 1));
  }, iterate !== null);

  const replicates = boot.current.curves.length;
  const band = replicates >= 40 ? pointwiseBand(boot.current.curves, 0.95) : null;
  const coefficients = iterate === null ? fit.coefficients : fit.path[iterate].coefficients;
  const atMarker = logisticCurve(fit.coefficients, marker);
  const markerIndex = clamp(Math.round(marker) - T_LO, 0, GRID.length - 1);
  const lineAtMarker = straight.intercept + straight.slope * marker;

  const canvasRef = useCanvas(
    (ctx, w) => {
      const plot = plotFor(w, view);
      const [yLo, yHi] = yRange(view);
      const right = plot.left + plot.width;
      const bottom = plot.top + plot.height;
      const narrow = w < 480;
      const modelled = view === 'line' || view === 'logistic';

      if (view === 'line') {
        ctx.fillStyle = INK.badSoft;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(plot.left, plot.top, plot.width, plot.y(1) - plot.top);
        ctx.fillRect(plot.left, plot.y(0), plot.width, bottom - plot.y(0));
        ctx.globalAlpha = 1;
      }
      if (modelled && coldest > T_LO) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.fillRect(plot.left, plot.top, plot.x(coldest) - plot.left, plot.height);
      }
      drawAxes(ctx, plot, [30, 40, 50, 60, 70, 80], view === 'line' ? [0, 0.5, 1, 1.5, 2] : [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'temperature at launch (°F)',
        yLabel: modelled ? 'probability of O-ring distress' : 'O-ring distress: no (0) or yes (1)',
        fmtY: (v) => fixed(v, v === 0 || v === 1 ? 0 : 2),
      });
      if (view === 'line') {
        label(ctx, 'above 1: not a probability', right - 6, plot.top + 12, INK.bad, 'right');
        label(ctx, 'below 0: not a probability', right - 6, bottom - 10, INK.bad, 'right');
      }
      if (modelled && coldest > T_LO + 6) {
        label(ctx, narrow ? 'no flights' : 'extrapolation:', plot.left + 6, plot.y(0.5) - 8, INK.dim);
        label(ctx, narrow ? 'this cold' : 'no flight was this cold', plot.left + 6, plot.y(0.5) + 8, INK.dim);
      }

      // Challenger's own launch temperature
      if (view !== 'damage') {
        const cx = plot.x(CHALLENGER_TEMPERATURE);
        line(ctx, cx, plot.top, cx, bottom, INK.bad, 1.5, [5, 4]);
        label(ctx, narrow ? 'Challenger, 31 °F' : 'Challenger, 28 January 1986: 31 °F', cx + 5, plot.top - 14, INK.bad);
      }

      if (view === 'line') {
        drawCurve(
          ctx,
          plot,
          [
            [T_LO, straight.intercept + straight.slope * T_LO],
            [T_HI, straight.intercept + straight.slope * T_HI],
          ],
          INK.estimate,
          2.6,
        );
      }

      if (view === 'logistic') {
        if (band) {
          ctx.save();
          ctx.beginPath();
          GRID.forEach((t, g) => (g === 0 ? ctx.moveTo(plot.x(t), plot.y(band.upper[g])) : ctx.lineTo(plot.x(t), plot.y(band.upper[g]))));
          for (let g = GRID.length - 1; g >= 0; g--) ctx.lineTo(plot.x(GRID[g]), plot.y(band.lower[g]));
          ctx.closePath();
          ctx.fillStyle = INK.estimateSoft;
          ctx.fill();
          ctx.restore();
        }
        if (running || (replicates > 0 && !band)) {
          for (const curve of boot.current.curves.slice(-25)) {
            drawCurve(ctx, plot, GRID.map((t, g) => [t, curve[g]] as [number, number]), withAlpha(INK.estimate, 0.25), 1);
          }
        }
        drawCurve(ctx, plot, curvePoints((t) => logisticCurve(coefficients, t), T_LO, T_HI, 240), INK.estimate, 2.8);
        if (iterate !== null) {
          const lines = [
            `step ${iterate} of ${fit.path.length - 1}`,
            `a = ${fixed(coefficients[0], 2)}, b = ${fixed(coefficients[1], 3)}`,
            `log-likelihood ${fixed(fit.path[iterate].logLik, 2)}`,
          ];
          lines.forEach((text, i) => label(ctx, text, right - 6, plot.y(0.7) + i * 16, INK.estimate, 'right'));
        }
      }

      // the temperature marker
      if (modelled) {
        const mx = plot.x(marker);
        const value = view === 'line' ? lineAtMarker : logisticCurve(coefficients, marker);
        line(ctx, mx, plot.top, mx, bottom, INK.truth, 1.5);
        ctx.fillStyle = INK.truth;
        ctx.beginPath();
        ctx.moveTo(mx, bottom);
        ctx.lineTo(mx - 7, bottom + 11);
        ctx.lineTo(mx + 7, bottom + 11);
        ctx.closePath();
        ctx.fill();
        const py = plot.y(clamp(value, yLo, yHi));
        disc(ctx, mx, py, 5, INK.estimate);
        ring(ctx, mx, py, 5, INK.truth, 1.5);
        const text = view === 'line' ? `line says ${fixed(value, 2)}` : `P = ${fixed(value, value > 0.995 ? 4 : 2)}`;
        const leftSide = mx > plot.left + plot.width * 0.6;
        label(ctx, `${Math.round(marker)} °F: ${text}`, mx + (leftSide ? -10 : 10), py + (value > 0.6 ? 18 : -16), INK.truth, leftSide ? 'right' : 'left');
      }

      // the flights
      const where = layout(flights, plot);
      flights.forEach((f, i) => {
        if (view === 'damage' && !f.distress) return;
        const [px, py] = where[i];
        disc(ctx, px, py, 5, f.distress ? INK.bad : INK.data);
        ring(ctx, px, py, 5, INK.background, 1);
      });
      if (view === 'damage') {
        label(ctx, `the ${damaged.length} flights with O-ring distress`, plot.left + 8, plot.y(1) + 22, INK.bad);
        label(ctx, 'flights with no damage: left off the chart', plot.left + 8, plot.y(0) - 14, INK.dim);
      } else if (!narrow || view === 'all') {
        label(ctx, 'distress', right - 6, plot.y(1) + 16, INK.bad, 'right');
        label(ctx, 'no distress', right - 6, plot.y(0) - 14, INK.data, 'right');
      }
      if (edited) label(ctx, 'edited — not the real data', right - 6, plot.top + (view === 'line' ? 30 : 12), INK.bad, 'right');
    },
    [flights, view, marker, coefficients, iterate, fit, straight, band, replicates, running, edited, coldest],
  );

  // --- pointer handling -----------------------------------------------------

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (view === 'damage') return;
    const [px, py] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, view);
    const where = layout(flights, plot);
    let best = -1;
    let bestD = 13;
    where.forEach(([x, y], i) => {
      const d = Math.hypot(x - px, y - py);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    if (best >= 0) drag.current = { index: best, startX: px, moved: false };
    else if (view !== 'all') {
      drag.current = { index: -1, startX: px, moved: true };
      setMarker(clamp(Math.round(plot.xInv(px)), T_LO, T_HI));
    } else return;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const [px] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, view);
    const t = clamp(Math.round(plot.xInv(px)), T_LO, T_HI);
    if (d.index < 0) {
      setMarker(t);
      return;
    }
    if (!d.moved && Math.abs(px - d.startX) < 5) return;
    d.moved = true;
    if (flights[d.index].temperature !== t) {
      changeFlights(flights.map((f, i) => (i === d.index ? { ...f, temperature: t } : f)));
    }
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || d.index < 0) return;
    // a tap on a flight, without dragging, flips its outcome
    changeFlights(flights.map((f, i) => (i === d.index ? { ...f, distress: f.distress ? 0 : 1 } : f)));
  };

  const oddsFactor = Math.exp(-fit.coefficients[1]);
  const bandAtMarker = band ? ([band.lower[markerIndex], band.upper[markerIndex]] as const) : null;
  const usable = !fit.separated;

  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        <span className="text-xs text-muted-foreground">Show</span>
        <OptionGroup<View>
          aria-label="What the chart shows"
          value={view}
          onValueChange={(v) => {
            setView(v);
            setIterate(null);
          }}
          options={[
            { value: 'damage', label: 'Only the flights with damage' },
            { value: 'all', label: `All ${flights.length} flights` },
            { value: 'line', label: 'A straight line' },
            { value: 'logistic', label: 'Logistic regression' },
          ]}
        />
      </div>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: HEIGHT }}
        aria-label="Launch temperature of 23 space shuttle flights against whether any O-ring showed thermal distress, with a fitted curve and a draggable temperature marker"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      />
      <DemoControls>
        {(view === 'line' || view === 'logistic') && (
          <LabeledSlider
            label="Temperature marker"
            value={marker}
            displayValue={`${marker} °F`}
            min={T_LO}
            max={T_HI}
            onValueChange={setMarker}
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          {(view === 'line' || view === 'logistic') &&
            [70, 53, CHALLENGER_TEMPERATURE].map((t) => (
              <ActionButton key={t} onClick={() => setMarker(t)} primary={marker === t}>
                {t} °F
              </ActionButton>
            ))}
          {view === 'logistic' && (
            <>
              <ActionButton
                onClick={() => {
                  clock.current = 0;
                  setIterate(0);
                }}
                disabled={iterate !== null}
              >
                Watch the fit converge
              </ActionButton>
              <ActionButton
                onClick={() => {
                  if (replicates >= BOOTSTRAPS) boot.current = { curves: [], rng: boot.current.rng };
                  setRunning(true);
                }}
                disabled={running}
              >
                {running
                  ? `Refitting… ${replicates} of ${BOOTSTRAPS.toLocaleString('en-GB')}`
                  : replicates >= BOOTSTRAPS
                    ? 'Bootstrap again'
                    : `Bootstrap: refit ${BOOTSTRAPS.toLocaleString('en-GB')} resamples`}
              </ActionButton>
            </>
          )}
          <ActionButton onClick={() => changeFlights(REAL)} disabled={!edited}>
            Reset to the real data
          </ActionButton>
        </div>

        {view === 'logistic' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <DemoStat value={usable ? fixed(fit.coefficients[0], 2) : '—'} label={`intercept a (s.e. ${usable ? fixed(fit.standardErrors[0], 2) : '—'})`} tone="amber" />
            <DemoStat value={usable ? fixed(fit.coefficients[1], 3) : '—'} label={`slope b per °F (s.e. ${usable ? fixed(fit.standardErrors[1], 3) : '—'})`} tone="amber" />
            <DemoStat value={usable ? `× ${fixed(oddsFactor, 2)}` : '—'} label="odds of distress for each degree colder" tone="amber" />
            <DemoStat value={usable ? pEquals(fit.p[1]) : '—'} label="Wald test of b = 0" tone="cyan" />
            <DemoStat value={usable ? pEquals(fit.lrP) : '—'} label="likelihood-ratio test of b = 0" tone="cyan" />
            <DemoStat value={percent(atMarker, 0)} label={`fitted chance of distress at ${marker} °F`} alarming={atMarker > 0.5} />
          </div>
        )}

        <DemoCallout tone={edited ? 'rose' : view === 'damage' ? undefined : view === 'all' ? 'emerald' : 'amber'}>
          {edited && <strong>You have edited the data: this is no longer the real record. </strong>}
          {view === 'damage' && damaged.length === 0 && <>No flight has damage now, so there is nothing to show.</>}
          {view === 'damage' && damaged.length > 0 && (
            <>
              This is the form in which the data were discussed the night before the launch: only the flights on which
              O-rings had been damaged. They run from {Math.min(...damaged.map((f) => f.temperature))} °F to{' '}
              {Math.max(...damaged.map((f) => f.temperature))} °F, cold launches and warm ones alike, and nothing here
              says that temperature matters. Now show all the flights.
            </>
          )}
          {view === 'all' && (
            <>
              The {undamaged.length} flights with no damage are the other half of the evidence.
              {undamaged.length > 0 && <> The coldest of them flew at {Math.min(...undamaged.map((f) => f.temperature))} °F.</>}{' '}
              {flights.filter((f) => f.temperature < 65).length} flights were launched below 65 °F, and{' '}
              {flights.filter((f) => f.temperature < 65 && f.distress).length} of those had O-ring distress. Leaving out
              the flights where nothing went wrong hid the pattern. Tap a flight to flip its outcome, or drag it to
              another temperature.
            </>
          )}
          {view === 'line' && (
            <>
              Least squares will fit a line to anything, including a column of noes and yeses. At {marker} °F the line
              says {fixed(lineAtMarker, 2)}
              {lineAtMarker > 1 || lineAtMarker < 0 ? ', which cannot be a probability' : ''}. A line has to leave the
              range from 0 to 1 somewhere; a probability never does. The model has the wrong shape.
            </>
          )}
          {view === 'logistic' &&
            (fit.separated ? (
              <>
                With these edits the two outcomes do not overlap enough for the method to work: a vertical step fits
                them as well as anything can, so the likelihood has no maximum, the slope runs off towards infinity
                and its standard error means nothing. Reset, or flip a point back.
              </>
            ) : (
              <>
                At {marker} °F the fitted probability of O-ring distress is {fixed(atMarker, atMarker > 0.995 ? 4 : 2)}.{' '}
                {bandAtMarker
                  ? `Across ${replicates.toLocaleString('en-GB')} bootstrap refits, 95% of the curves pass between ${fixed(bandAtMarker[0], 2)} and ${fixed(bandAtMarker[1], 2)} here. `
                  : 'Run the bootstrap to see how far the curve could move with a different 23 flights. '}
                {marker < coldest
                  ? `This is an extrapolation, ${coldest - marker} degrees colder than any flight in the data, and the model’s shape is an assumption there.`
                  : 'Drag the marker to the left, past the coldest flight.'}
                {marker < coldest && bandAtMarker && bandAtMarker[0] > 0.5
                  ? ' Even so, the low edge of the band is still above one half: the band is wide, and nowhere in it is reassuring.'
                  : ''}
              </>
            ))}
        </DemoCallout>

        <DemoNote>
          Real data: the 23 shuttle flights before Challenger whose boosters were recovered (Dalal, Fowlkes and Hoadley,
          1989). Rose discs: flights on which at least one O-ring showed thermal distress. Teal discs: flights with
          none. Flights that share a temperature are stacked. Amber: the fitted model, with a shaded band between the
          2.5th and 97.5th percentiles of the bootstrap curves. White: the temperature marker, which you can drag. The
          grey region is colder than any flight in the data. The curve is P(distress) = 1/(1 + e<sup>−(a + b·t)</sup>)
          with t the temperature in °F. Tap a flight to flip its outcome or drag it sideways to change its temperature.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
