'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { catMap, catMapPeriod, mismatch } from '@/lib/mechanics/hamiltonian';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { useRedraw } from '../Oscillations/shared';

/**
 * Poincaré recurrence in miniature. The cat map shuffles the cells of an
 * N × N picture: it stretches, shears and folds, preserves area exactly, and
 * after a known number of steps puts every cell back.
 */

const PALETTE: [number, number, number][] = [
  [30, 27, 75], // sky
  [22, 101, 82], // grass
  [251, 191, 36], // sun
  [251, 146, 60], // wall
  [225, 29, 72], // roof
  [56, 189, 248], // window
  [248, 250, 252], // scribble
];
const SCRIBBLE = 6;

/** A house, a hill and a sun. */
function picture(n: number): Uint8Array {
  const out = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n;
      const y = (j + 0.5) / n; // downwards
      let c = y > 0.72 + 0.08 * Math.sin(5 * x) ? 1 : 0;
      if (Math.hypot(x - 0.78, y - 0.22) < 0.12) c = 2;
      if (x > 0.2 && x < 0.56 && y > 0.5 && y < 0.82) c = 3;
      if (y > 0.28 && y <= 0.5 && Math.abs(x - 0.38) < (y - 0.28) * 1.1) c = 4;
      if (x > 0.27 && x < 0.37 && y > 0.56 && y < 0.66) c = 5;
      if (x > 0.42 && x < 0.5 && y > 0.62 && y < 0.82) c = 5;
      out[j * n + i] = c;
    }
  }
  return out;
}

const SIZES = [101, 120, 128, 100];
const SIZE_OPTIONS = SIZES.map((n) => ({ value: n, label: `${n} × ${n}` }));

export function RecurrencePanel() {
  const [n, setN] = useState(101);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState(6);
  const [tick, redraw] = useRedraw();
  const start = useRef(picture(101));
  const image = useRef(start.current);
  const count = useRef(0);
  const errors = useRef<number[]>([0]);
  const carry = useRef(0);
  const painting = useRef(false);
  const brush = useRef<[number, number] | null>(null);
  const tile = useRef<HTMLCanvasElement | null>(null);

  const period = catMapPeriod(n);

  const reset = (size: number) => {
    start.current = picture(size);
    image.current = start.current;
    count.current = 0;
    errors.current = [0];
    carry.current = 0;
    setRunning(false);
    redraw();
  };

  const step = () => {
    image.current = catMap(image.current, n);
    count.current++;
    errors.current.push(mismatch(image.current, start.current));
    if (count.current % period === 0) setRunning(false);
    if (errors.current.length > 4 * period) errors.current = errors.current.slice(-(period + 1));
  };

  useAnimationLoop((dt) => {
    carry.current += dt * rate;
    let moved = false;
    while (carry.current >= 1) {
      carry.current -= 1;
      step();
      moved = true;
      if (count.current % period === 0) {
        carry.current = 0;
        break;
      }
    }
    if (moved) redraw();
  }, running);

  const side = (width: number, height: number) => Math.min(width - 16, height - 16);

  const imageRef = useCanvas(
    (ctx, width, height) => {
      const canvas = (tile.current ??= document.createElement('canvas'));
      canvas.width = n;
      canvas.height = n;
      const tctx = canvas.getContext('2d');
      if (!tctx) return;
      const data = tctx.createImageData(n, n);
      for (let k = 0; k < n * n; k++) {
        const c = PALETTE[image.current[k]];
        data.data[4 * k] = c[0];
        data.data[4 * k + 1] = c[1];
        data.data[4 * k + 2] = c[2];
        data.data[4 * k + 3] = 255;
      }
      tctx.putImageData(data, 0, 0);
      const s = side(width, height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, (width - s) / 2, (height - s) / 2, s, s);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect((width - s) / 2, (height - s) / 2, s, s);
      label(ctx, `step ${count.current}`, (width - s) / 2 + 10, (height - s) / 2 + 14, INK.text);
    },
    [tick, n],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const laps = Math.max(1, Math.ceil(count.current / period));
      const from = (laps - 1) * period;
      const plot = makePlot(width, height, [from, from + period], [0, 1], { left: 64, right: 18, top: 12, bottom: 38 });
      const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => from + Math.round(f * period));
      drawAxes(ctx, plot, xTicks, [0, 0.5, 1], {
        xLabel: 'steps',
        yLabel: 'cells that differ',
        fmtX: (v) => `${v}`,
        fmtY: (v) => `${fixed(v * 100, 0)}%`,
      });
      const list = errors.current;
      const first = count.current - (list.length - 1);
      drawCurve(ctx, plot, list.map((e, i): [number, number] => [first + i, e]), INK.body, 2);
      label(ctx, `predicted return: step ${from + period}`, plot.left + plot.width - 8, plot.top + plot.height - 14, INK.exact, 'right');
    },
    [tick, n],
  );

  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (count.current !== 0) return;
    const [px, py] = pointerPos(e);
    const { clientWidth: w, clientHeight: h } = e.currentTarget;
    const s = side(w, h);
    const i = Math.floor(((px - (w - s) / 2) / s) * n);
    const j = Math.floor(((py - (h - s) / 2) / s) * n);
    const r = Math.max(1, Math.round(n / 60));
    const from = brush.current ?? [i, j];
    brush.current = [i, j];
    // Fill in between pointer events, so that a quick stroke has no gaps.
    const pieces = Math.max(1, Math.abs(i - from[0]), Math.abs(j - from[1]));
    for (let k = 0; k <= pieces; k++) {
      const x = Math.round(from[0] + ((i - from[0]) * k) / pieces);
      const y = Math.round(from[1] + ((j - from[1]) * k) / pieces);
      for (let b = -r; b <= r; b++) {
        for (let a = -r; a <= r; a++) {
          if (x + a >= 0 && x + a < n && y + b >= 0 && y + b < n && a * a + b * b <= r * r) start.current[(y + b) * n + x + a] = SCRIBBLE;
        }
      }
    }
    redraw();
  };

  const now = errors.current[errors.current.length - 1];
  const home = count.current > 0 && count.current % period === 0;

  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={imageRef}
          className="h-[340px] w-full cursor-crosshair touch-none"
          role="img"
          aria-label={`A picture of ${n} by ${n} cells after ${count.current} steps of the cat map. Before the first step you can scribble on it.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            painting.current = true;
            brush.current = null;
            paint(e);
          }}
          onPointerMove={(e) => {
            if (painting.current) paint(e);
          }}
          onPointerUp={() => {
            painting.current = false;
          }}
          onPointerCancel={() => {
            painting.current = false;
          }}
        />
        <canvas
          ref={chartRef}
          className="h-[240px] w-full sm:h-[340px]"
          role="img"
          aria-label="Percentage of cells that differ from the first picture, against the number of steps"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              step();
              redraw();
            }}
            disabled={running}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => reset(n)}>Reset</ActionButton>
          <OptionGroup
            options={[
              { value: 2, label: '2 steps/s' },
              { value: 6, label: '6' },
              { value: 24, label: '24' },
            ]}
            value={rate}
            onValueChange={setRate}
            aria-label="Steps per second"
          />
        </div>
        <OptionGroup
          options={SIZE_OPTIONS}
          value={n}
          onValueChange={(size) => {
            setN(size);
            reset(size);
          }}
          aria-label="Cells in the picture"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(count.current)} label="steps taken" tone="orange" />
          <DemoStat value={`step ${period}`} label={`return predicted for ${n} × ${n}`} tone="teal" />
          <DemoStat value={`${fixed(now * 100, 1)}%`} label="cells that differ from the start" tone="orange" />
          <DemoStat value={(n * n).toLocaleString('en-US')} label="cells, none ever lost or copied" tone="emerald" />
        </div>
        <DemoCallout>
          {home
            ? `After ${count.current} steps every one of the ${(n * n).toLocaleString('en-US')} cells is exactly where it began. The scrambling was never a loss.`
            : count.current === 0
              ? 'Scribble on the picture if you like, then press Play. Each step shears it twice and wraps the overhanging parts back into the square, moving every cell and losing none.'
              : count.current < 6
                ? 'Stretch, shear, wrap: a few steps are enough to make the picture unrecognisable.'
                : 'It looks scrambled beyond repair, and nothing in it has been lost. Watch the chart: part of the way through there may be a moment when ghosts of the picture appear.'}
        </DemoCallout>
        <DemoNote>
          The rule sends the cell at (x, y) to (2x + y, x + y), wrapped round the edges. It is Vladimir Arnold’s “cat map”, not the motion of a
          real object, but it shares the property that matters: it never changes an area. Because the number of cells is finite the return here is
          exact, and changing the size by one cell can change the wait enormously. A real gas must also come back arbitrarily close to its starting
          state, but the wait is longer than the age of the universe by a margin nothing here can illustrate.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
