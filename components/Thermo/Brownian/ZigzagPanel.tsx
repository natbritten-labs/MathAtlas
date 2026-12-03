'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { langevinPath, meanPiece, zigzagLength } from '@/lib/thermo/brownian';
import { makeRng } from '@/lib/mechanics/numerics';
import { line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { useDrag } from '../SecondLaw/shared';
import { GRAIN, scaleBar } from './shared';

/** The same path of a grain, looked at more or less often: the zigzag gets longer and longer, until the grain's inertia shows. */

const STEPS = 1 << 16;
const FINE = 1 / 16; // of the memory time
const HIGHEST = 12;
const ZOOMS = [1, 4, 16, 64, 256].map((v) => ({ value: v, label: `${v}×` }));
const TOTAL = STEPS * FINE;

export function ZigzagPanel() {
  const [k, setK] = useState(9);
  const [zoom, setZoom] = useState(1);
  const [seed, setSeed] = useState(3);
  const [dots, setDots] = useState(true);
  const [shown, setShown] = useState(0.02);
  const [centre, setCentre] = useState<[number, number]>([0, 0]);
  const [visible, watch] = useVisible();

  const path = useMemo(() => langevinPath(STEPS, FINE, 1, 1, makeRng(seed)), [seed]);
  const bounds = useMemo(() => {
    let [x0, x1, y0, y1] = [0, 0, 0, 0];
    for (let i = 0; i <= STEPS; i += 8) {
      x0 = Math.min(x0, path.x[i]);
      x1 = Math.max(x1, path.x[i]);
      y0 = Math.min(y0, path.y[i]);
      y1 = Math.max(y1, path.y[i]);
    }
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) * 1.08, h: (y1 - y0) * 1.08 };
  }, [path]);
  const lengths = useMemo(() => Array.from({ length: HIGHEST + 1 }, (_, i) => zigzagLength(path, 2 ** i)), [path]);

  useAnimationLoop((dt) => setShown((v) => Math.min(1, v + dt / 8)), visible && shown < 1);

  const stride = 2 ** k;
  const dtNow = stride * FINE;
  const view = zoom === 1 ? ([bounds.x, bounds.y] as const) : centre;

  const zoomTo = (next: number) => {
    if (zoom === 1) {
      // Zoom in on a place the path visits.
      const i = Math.floor(STEPS * 0.5);
      setCentre([path.x[i], path.y[i]]);
    }
    if (next > 1) setShown(1);
    setZoom(next);
  };

  const scaleFor = (w: number, h: number) => Math.min(w / bounds.w, h / bounds.h) * zoom;
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const scale = scaleFor(w, h);
      const px = (i: number) => w / 2 + (path.x[i] - view[0]) * scale;
      const py = (i: number) => h / 2 - (path.y[i] - view[1]) * scale;
      const upTo = Math.floor(shown * STEPS);
      ctx.save();
      ctx.strokeStyle = GRAIN;
      ctx.lineWidth = 1.1;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let ax = px(0);
      let ay = py(0);
      let pen = false;
      let onScreen = 0;
      for (let i = stride; i <= upTo; i += stride) {
        const bx = px(i);
        const by = py(i);
        const off = (ax < 0 && bx < 0) || (ax > w && bx > w) || (ay < 0 && by < 0) || (ay > h && by > h);
        if (!off) {
          if (!pen) ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          onScreen++;
        }
        pen = !off;
        ax = bx;
        ay = by;
      }
      ctx.stroke();
      ctx.restore();
      if (dots && onScreen < 700) {
        for (let i = 0; i <= upTo; i += stride) {
          const bx = px(i);
          const by = py(i);
          if (bx > -4 && bx < w + 4 && by > -4 && by < h + 4) disc(ctx, bx, by, 2.4, INK.measured);
        }
      }
      // Scale bar: a round length near a fifth of the width.
      const target = (0.2 * w) / scale;
      const power = 10 ** Math.floor(Math.log10(target));
      const bar = power * (target / power >= 5 ? 5 : target / power >= 2 ? 2 : 1);
      scaleBar(ctx, 14, h - 14, bar * scale, sig(bar, 2));
      if (onScreen === 0 && shown >= 1) label(ctx, 'the path is elsewhere: drag, or zoom out', w / 2, h / 2, INK.dim, 'center');
    },
    [path, k, zoom, dots, shown, centre],
  );
  const held = useRef<[number, number]>([0, 0]);
  const drag = useDrag(
    (x, y) => {
      if (zoom === 1 || !pictureRef.current) return;
      const scale = scaleFor(pictureRef.current.clientWidth, pictureRef.current.clientHeight);
      const [hx, hy] = held.current;
      held.current = [x, y];
      setCentre(([cx, cy]) => [cx - (x - hx) / scale, cy + (y - hy) / scale]);
    },
    (x, y) => {
      held.current = [x, y];
    },
  );

  const exactLength = (dt: number) => (TOTAL / dt) * meanPiece(dt, 1, 1);
  const plotFor = (w: number, h: number) => makePlot(w, h, [-4.6, 8.6], [8.2, 13], { left: 64, right: 14, top: 14, bottom: 38 });
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [-4, -2, 0, 2, 4, 6, 8], [9, 10, 11, 12, 13], {
        xLabel: 'Δt between looks, in memory times',
        yLabel: 'length of the zigzag',
        fmtX: (e) => (e < 0 ? `1/${2 ** -e}` : String(2 ** e)),
        fmtY: (e) => String(2 ** e),
      });
      line(ctx, plot.x(Math.log2(dtNow)), plot.top, plot.x(Math.log2(dtNow)), plot.top + plot.height, INK.accentSoft, 2);
      const along = Array.from({ length: 80 }, (_, i) => -4.6 + (13.2 * i) / 79);
      drawCurve(ctx, plot, along.map((e) => [e, Math.log2(exactLength(2 ** e))]), INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, along.map((e) => [e, Math.log2(TOTAL * Math.sqrt(Math.PI)) - e / 2]), INK.muted, 1, [2, 4]);
      lengths.forEach((z, i) => disc(ctx, plot.x(i - 4), plot.y(Math.log2(z.length)), i === k ? 6 : 3.5, i === k ? INK.accent : INK.measured));
      label(ctx, 'slope −½', plot.x(4.3), plot.y(Math.log2(TOTAL * Math.sqrt(Math.PI)) - 2.15) - 16, INK.dim);
    },
    [path, k],
  );
  const pick = useDrag((x) => {
    if (!chartRef.current) return;
    setK(clamp(Math.round(plotFor(chartRef.current.clientWidth, chartRef.current.clientHeight).xInv(x)) + 4, 0, HIGHEST));
  });

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className={`h-[320px] w-full md:h-[420px] ${zoom > 1 ? 'cursor-move touch-none' : ''}`}
          role="img"
          aria-label={`The path of a grain, seen every ${sig(dtNow, 2)} memory times, at ${zoom} times magnification.`}
          {...drag}
        />
        <canvas
          ref={chartRef}
          className="h-[260px] w-full cursor-ew-resize touch-pan-y md:h-[420px]"
          role="img"
          aria-label="Length of the zigzag against the time between looks."
          {...pick}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Look every"
          value={k}
          displayValue={`${dtNow < 1 ? `1/${1 / dtNow}` : dtNow} memory time${dtNow > 1 ? 's' : ''}`}
          min={0}
          max={HIGHEST}
          onValueChange={setK}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Magnify</span>
          <OptionGroup options={ZOOMS} value={zoom} onValueChange={zoomTo} aria-label="Magnification" />
          <ToggleButton pressed={dots} onPressedChange={setDots}>
            Mark the positions
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setShown(0);
              setZoom(1);
            }}
          >
            Draw it again
          </ActionButton>
          <ActionButton
            primary
            onClick={() => {
              setSeed((v) => v + 1);
              setShown(0);
              setZoom(1);
            }}
          >
            Another grain
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={lengths[k].pieces.toLocaleString('en-US')} label="straight pieces in the zigzag" />
          <DemoStat value={Math.round(lengths[k].length).toLocaleString('en-US')} label="its length, measured" />
          <DemoStat value={Math.round(exactLength(dtNow)).toLocaleString('en-US')} label="its length, predicted" tone="teal" />
          <DemoStat value={sig(lengths[k].length / TOTAL, 3)} label={`apparent speed; the true average is √(π/2) = ${fixed(Math.sqrt(Math.PI / 2), 3)}`} tone="rose" />
        </div>
        <DemoCallout>
          {dtNow >= 8
            ? 'Look twice as often and each straight piece turns out to be a zigzag of its own. The path gets longer by about √2 every time, so the speed you would work out from it means nothing.'
            : dtNow >= 0.5
              ? 'Here the pieces begin to bend into one another. The grain has inertia: for about one memory time it keeps going the way it was going.'
              : 'At last a smooth curve. Looking more often adds nothing to the length, and length divided by time is the grain’s true speed.'}
          {zoom >= 64 && dtNow >= 8 ? ' Magnified this far, the straight pieces show what they are: gaps in what you looked at.' : ''}
        </DemoCallout>
        <Legend>
          <Key colour={GRAIN}>the zigzag</Key>
          <Key colour={INK.measured}>positions; lengths measured on this path</Key>
          <Key colour={INK.exact} dashed>
            exact average length
          </Key>
        </Legend>
        <DemoNote>
          An exact Langevin path, 4096 memory times long, in units with diffusion constant 1 and memory time 1 (so the thermal speed is 1 along each axis). For a one-micrometre grain in water the memory time is
          of the order of a tenth of a microsecond, far beyond Perrin: he looked every 30 seconds, and would have needed a chart like this one stretched by a factor of a few hundred million. In water the liquid swept along by a
          grain alters the details at the shortest times; that is left out here.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
