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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { li, riemannR } from '@/lib/rh/primes';
import { countPrimes, digitsCorrect, type PrimeTable } from '@/lib/rh/prime-counting';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { EXTRA, Key, PanelHeading, Progress, SIEVE_LIMIT, grouped, powerOfTen, signed, usePrimeTable } from './shared';

/**
 * π(x) as a staircase the reader zooms, from a window of forty numbers to the
 * whole range up to ten million, with the smooth guesses of Legendre, Gauss
 * and Riemann laid over it and the local density of primes read off the
 * window.
 */

const LOW = 2;
const HIGH = SIEVE_LIMIT;
const MIN_LOG_WIDTH = Math.log10(40);
const MAX_LOG_WIDTH = 7;
const START = { centre: 3, width: Math.log10(240) };
const ZOOM_RATE = 0.9; // decades of width per second while playing

type Overlay = 'legendre' | 'gauss' | 'riemann';

const OVERLAYS: { id: Overlay; name: string; colour: string; dash: number[]; f: (x: number) => number }[] = [
  { id: 'legendre', name: 'x/ln x', colour: EXTRA.legendre, dash: [6, 4], f: (x) => x / Math.log(x) },
  { id: 'gauss', name: 'li(x)', colour: INK.smooth, dash: [], f: li },
  { id: 'riemann', name: 'R(x)', colour: EXTRA.riemann, dash: [], f: riemannR },
];

function windowOf(logCentre: number, logWidth: number): [number, number] {
  const width = Math.min(Math.round(10 ** logWidth), HIGH - LOW);
  const centre = 10 ** logCentre;
  const a = Math.round(Math.max(LOW, Math.min(HIGH - width, centre - width / 2)));
  return [a, a + width];
}

interface Reading {
  piB: number;
  inWindow: number;
  numbers: number;
  expected: number;
  smallestGap: number;
  largestGap: number;
  values: Record<Overlay, number>;
}

function read(table: PrimeTable, a: number, b: number): Reading {
  const piB = countPrimes(table, b);
  const inWindow = piB - countPrimes(table, a - 1);
  const lower = Math.max(a - 1, 2);
  let smallestGap = Infinity;
  let largestGap = 0;
  if (b - a <= 200_000) {
    let previous = -1;
    for (let n = a; n <= b; n++) {
      if (!table.flags[n]) continue;
      if (previous > 0) {
        smallestGap = Math.min(smallestGap, n - previous);
        largestGap = Math.max(largestGap, n - previous);
      }
      previous = n;
    }
  }
  return {
    piB,
    inWindow,
    numbers: b - a + 1,
    expected: li(b) - li(lower),
    smallestGap,
    largestGap,
    values: { legendre: b / Math.log(b), gauss: li(b), riemann: riemannR(b) },
  };
}

export function StaircaseAtEveryScale() {
  const { table, sieved } = usePrimeTable();
  const [logCentre, setLogCentre] = useState(START.centre);
  const [logWidth, setLogWidth] = useState(START.width);
  const [shown, setShown] = useState<Record<Overlay, boolean>>({ legendre: false, gauss: true, riemann: false });
  const [playing, setPlaying] = useState(false);
  const plotWidth = useRef(300);
  const drag = useRef<{ x: number; centre: number } | null>(null);

  const [a, b] = windowOf(logCentre, logWidth);
  const width = b - a;
  const ready = !!table && sieved >= b;

  const widthRef = useRef(logWidth);
  widthRef.current = logWidth;
  useAnimationLoop((dt) => {
    const next = Math.min(MAX_LOG_WIDTH, widthRef.current + ZOOM_RATE * dt);
    widthRef.current = next;
    setLogWidth(next);
    if (next >= MAX_LOG_WIDTH) setPlaying(false);
  }, playing);

  const reading = useMemo(() => (table && ready ? read(table, a, b) : null), [table, ready, a, b]);

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      const narrow = w < 480;
      const margin = { left: 62, right: 14, top: 18, bottom: 38 };
      plotWidth.current = Math.max(1, w - margin.left - margin.right);
      if (!table || sieved < a) {
        label(ctx, 'sieving the primes up to ten million…', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const end = Math.min(b, sieved);
      const piA = countPrimes(table, a);
      const piEnd = countPrimes(table, end);
      const span = Math.max(1, piEnd - piA);
      let yLow = piA - 0.08 * span;
      let yHigh = piEnd + 0.14 * span;
      const from = Math.max(a, 2);
      const offChart: { text: string; colour: string }[] = [];
      for (const overlay of OVERLAYS) {
        if (!shown[overlay.id]) continue;
        const atStart = overlay.f(from);
        const atEnd = overlay.f(end);
        if (Math.min(atStart, atEnd) > piA - 0.75 * span && Math.max(atStart, atEnd) < piEnd + 0.75 * span) {
          yLow = Math.min(yLow, Math.min(atStart, atEnd) - 0.05 * span);
          yHigh = Math.max(yHigh, Math.max(atStart, atEnd) + 0.05 * span);
        } else {
          const gap = atEnd - piEnd;
          offChart.push({
            text: `${overlay.name} is ${grouped(Math.abs(gap))} ${gap > 0 ? 'above' : 'below'} the staircase: off this window`,
            colour: overlay.colour,
          });
        }
      }
      const plot = makePlot(w, h, [a, b], [yLow, yHigh], margin);
      drawAxes(
        ctx,
        plot,
        niceTicks(a, b, narrow ? 2 : 5).filter((t) => Number.isInteger(t)),
        niceTicks(yLow, yHigh, 5).filter((t) => Number.isInteger(t)),
        { xLabel: 'x', yLabel: 'π(x), the number of primes up to x', fmtX: grouped, fmtY: grouped },
      );

      // The smooth guesses, underneath.
      const SAMPLES = 120;
      for (const overlay of OVERLAYS) {
        if (!shown[overlay.id]) continue;
        const pts: [number, number][] = [];
        for (let i = 0; i <= SAMPLES; i++) {
          const x = from + ((b - from) * i) / SAMPLES;
          pts.push([x, overlay.f(x)]);
        }
        drawCurve(ctx, plot, pts, overlay.colour, 1.75, overlay.dash);
      }

      // The staircase: exact steps when there is room for them, a count per pixel when there is not.
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.strokeStyle = INK.prime;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const exact = width <= 4 * plot.width;
      const marks: [number, number][] = [];
      if (exact) {
        let count = piA;
        ctx.moveTo(plot.x(a), plot.y(count));
        for (let n = a + 1; n <= end; n++) {
          if (!table.flags[n]) continue;
          ctx.lineTo(plot.x(n), plot.y(count));
          count++;
          ctx.lineTo(plot.x(n), plot.y(count));
          marks.push([n, count]);
        }
        ctx.lineTo(plot.x(end), plot.y(count));
      } else {
        const columns = Math.ceil(plot.width);
        for (let i = 0; i <= columns; i++) {
          const x = Math.min(end, a + (width * i) / columns);
          const y = plot.y(countPrimes(table, x));
          if (i === 0) ctx.moveTo(plot.x(x), y);
          else ctx.lineTo(plot.x(x), y);
          if (x >= end) break;
        }
      }
      ctx.stroke();
      if (exact && marks.length <= 400) {
        ctx.strokeStyle = INK.primeSoft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [p] of marks) {
          ctx.moveTo(plot.x(p), plot.top + plot.height);
          ctx.lineTo(plot.x(p), plot.top + plot.height - 10);
        }
        ctx.stroke();
        ctx.strokeStyle = INK.prime;
        ctx.beginPath();
        for (const [p] of marks) {
          ctx.moveTo(plot.x(p), plot.top + plot.height);
          ctx.lineTo(plot.x(p), plot.top + plot.height - 5);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (exact && marks.length <= (narrow ? 9 : 16)) {
        for (const [p, count] of marks) label(ctx, grouped(p), plot.x(p) + 4, plot.y(count - 0.5), INK.prime);
      }
      if (end < b) label(ctx, 'still sieving…', plot.x(end) + 6, plot.top + 14, INK.dim);
      offChart.forEach((note, i) => label(ctx, note.text, plot.left + 8, plot.top + 12 + 16 * i, note.colour));
    },
    [table, sieved, a, b, shown],
  );

  const panTo = (centre: number) => setLogCentre(Math.log10(Math.max(10, Math.min(HIGH, centre))));

  const rows = useMemo(() => {
    const out = [];
    for (let k = 1; k <= 7; k++) {
      const x = 10 ** k;
      const pi = table && sieved >= x ? countPrimes(table, x) : null;
      out.push({ k, x, pi, legendre: x / Math.log(x), gauss: li(x), riemann: riemannR(x) });
    }
    return out;
  }, [table, sieved]);

  const density = reading && reading.inWindow > 0 ? reading.numbers / reading.inWindow : NaN;
  const predicted = reading && reading.expected > 0 ? (b - Math.max(a - 1, 2)) / reading.expected : NaN;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[340px] w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[420px]"
          role="img"
          aria-label={`The prime-counting staircase from ${grouped(a)} to ${grouped(b)}${reading ? `, rising to ${grouped(reading.piB)} primes at the right edge` : ''}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setPlaying(false);
            drag.current = { x: pointerPos(e)[0], centre: Math.max(10, a + width / 2) };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dx = pointerPos(e)[0] - drag.current.x;
            panTo(drag.current.centre - (dx / plotWidth.current) * width);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && logWidth >= MAX_LOG_WIDTH) setLogWidth(MIN_LOG_WIDTH);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play: zoom out'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setLogCentre(START.centre);
              setLogWidth(START.width);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton
            pressed={shown.legendre}
            onPressedChange={(on) => setShown((s) => ({ ...s, legendre: on }))}
            tone="orange"
          >
            x/ln x
          </ToggleButton>
          <ToggleButton pressed={shown.gauss} onPressedChange={(on) => setShown((s) => ({ ...s, gauss: on }))} tone="cyan">
            li(x)
          </ToggleButton>
          <ToggleButton
            pressed={shown.riemann}
            onPressedChange={(on) => setShown((s) => ({ ...s, riemann: on }))}
            tone="violet"
          >
            Riemann’s R(x)
          </ToggleButton>
          {table && !table.done && <Progress fraction={Math.max(0, sieved) / SIEVE_LIMIT} name="Sieve progress" />}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Centre of the window (logarithmic; or drag the picture)"
            value={logCentre}
            displayValue={`x ≈ ${grouped(Math.round(a + width / 2))}`}
            min={1}
            max={7}
            step={0.005}
            onValueChange={(value) => {
              setPlaying(false);
              setLogCentre(value);
            }}
          />
          <LabeledSlider
            label="Width of the window (logarithmic)"
            value={logWidth}
            displayValue={`${grouped(width)} numbers`}
            min={MIN_LOG_WIDTH}
            max={MAX_LOG_WIDTH}
            step={0.005}
            onValueChange={(value) => {
              setPlaying(false);
              setLogWidth(value);
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={reading ? grouped(reading.piB) : '—'} label={`π(b): primes up to the right edge b = ${grouped(b)}`} tone="amber" />
          <DemoStat
            value={reading ? signed(reading.values.legendre - reading.piB) : '—'}
            label={`error of x/ln x at b (it says ${reading ? grouped(reading.values.legendre) : '—'})`}
            tone="orange"
          />
          <DemoStat
            value={reading ? signed(reading.values.gauss - reading.piB, 1) : '—'}
            label={`error of li(x) at b (it says ${reading ? grouped(reading.values.gauss) : '—'})`}
            tone="cyan"
          />
          <DemoStat
            value={reading ? signed(reading.values.riemann - reading.piB, 1) : '—'}
            label={`error of R(x) at b (it says ${reading ? grouped(reading.values.riemann) : '—'})`}
            tone="violet"
          />
          <DemoStat
            value={Number.isFinite(density) ? `1 in ${fixed(density, 2)}` : '—'}
            label={`of this window is prime: ${reading ? grouped(reading.inWindow) : '—'} of ${grouped(width + 1)} numbers, counted`}
            tone="amber"
          />
          <DemoStat
            value={Number.isFinite(predicted) ? `1 in ${fixed(predicted, 2)}` : '—'}
            label="Gauss’s density 1/ln x, averaged over the window"
            tone="cyan"
          />
        </div>

        <DemoCallout>
          {!reading && 'The sieve is still running.'}
          {reading && width <= 3000 && (
            <>
              At this zoom every step is one prime, and nothing about one step tells you where the next will be
              {Number.isFinite(reading.smallestGap) && reading.largestGap > 0 && (
                <>
                  : the gaps in this window run from {reading.smallestGap} to {reading.largestGap}
                </>
              )}
              . Gauss’s rule is about the average only. It predicts {fixed(reading.expected, 1)} primes in the window,
              and there are {reading.inWindow}.
            </>
          )}
          {reading && width > 3000 && width <= 300_000 && (
            <>
              The steps are blurring into a slope. Gauss’s rule predicts {grouped(reading.expected)} primes among these{' '}
              {grouped(width + 1)} numbers, and there are {grouped(reading.inWindow)}: off by{' '}
              {signed(reading.inWindow - reading.expected, 0)}.
            </>
          )}
          {reading && width > 300_000 && (
            <>
              From here the staircase is a smooth curve. li(x) is wrong by {signed(reading.values.gauss - reading.piB, 0)}{' '}
              in {grouped(reading.piB)}, which is {fixed((100 * Math.abs(reading.values.gauss - reading.piB)) / reading.piB, 3)}%;
              x/ln x is wrong by {fixed((100 * Math.abs(reading.values.legendre - reading.piB)) / reading.piB, 1)}%. The
              small difference that is left is the subject of this whole module.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="Table" title="The guesses at each power of ten">
        Every π(x) here was counted by the sieve running in this page. “Digits right” is how many leading digits of the
        rounded guess agree with the true count.
      </PanelHeading>
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full min-w-[620px] text-right font-mono text-xs tabular-nums">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th className="py-1 pr-3 text-left font-normal">x</th>
              <th className="px-3 py-1 font-normal">π(x)</th>
              <th className="px-3 py-1 font-normal">x/ln x − π(x)</th>
              <th className="px-3 py-1 font-normal">li(x) − π(x)</th>
              <th className="px-3 py-1 font-normal">R(x) − π(x)</th>
              <th className="px-3 py-1 font-normal">digits right: li</th>
              <th className="py-1 pl-3 font-normal">R</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.k} className="border-b border-border/50">
                <td className="py-1 pr-3 text-left">{powerOfTen(row.k)}</td>
                <td className="px-3 py-1" style={{ color: INK.prime }}>
                  {row.pi === null ? '…' : grouped(row.pi)}
                </td>
                <td className="px-3 py-1">{row.pi === null ? '…' : signed(row.legendre - row.pi, 1)}</td>
                <td className="px-3 py-1" style={{ color: INK.smooth }}>
                  {row.pi === null ? '…' : signed(row.gauss - row.pi, 1)}
                </td>
                <td className="px-3 py-1" style={{ color: EXTRA.riemann }}>
                  {row.pi === null ? '…' : signed(row.riemann - row.pi, 1)}
                </td>
                <td className="px-3 py-1">
                  {row.pi === null ? '…' : `${digitsCorrect(row.gauss, row.pi)} of ${String(row.pi).length}`}
                </td>
                <td className="py-1 pl-3">
                  {row.pi === null ? '…' : `${digitsCorrect(row.riemann, row.pi)} of ${String(row.pi).length}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Key colour={INK.prime}>π(x), counted exactly</Key>
          <Key colour={EXTRA.legendre} dashed>
            x/ln x
          </Key>
          <Key colour={INK.smooth}>li(x), Gauss</Key>
          <Key colour={EXTRA.riemann}>R(x), Riemann</Key>
        </div>
        <DemoNote>
          The amber staircase is π(x), the number of primes up to x, from a sieve of every number up to ten million run
          in this page (the cap for this demo). It rises by one at each prime; amber ticks on the axis mark the primes
          when there is room. The smooth curves are guesses: x/ln x; li(x), the integral of 1/ln t from 0 to x; and
          Riemann’s R(x), which corrects li(x) for the squares, cubes and higher powers of primes. When a guess is too
          far from the staircase to fit in a narrow window, the picture says how far instead of squashing the steps.
          The readouts are taken at the right edge b of the window.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
