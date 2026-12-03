'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Dye, MAX_TICKS, TICKS_PER_STROKE, createDye, dyeEntropy, dyePoint, scatteredEntropy, stir, stretches } from '@/lib/thermo/entropy';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { useDrag, useRedraw } from './shared';

/** Dye stirred into a square and stirred out again, with and without diffusion. */

const POINTS = 5000;
const RADIUS = 0.12;
const TICKS_PER_SECOND = 30;
const DIFFUSIONS = [
  { value: 0, label: 'none' },
  { value: 1e-4, label: 'a little' },
  { value: 1e-3, label: 'more' },
];
const GRIDS = [4, 8, 16, 32, 64];
const STROKES = MAX_TICKS / TICKS_PER_STROKE;

interface Sim {
  dye: Dye;
  patch: [number, number][];
  /** Coarse entropy on each grid at each tick, on the way out and on the way back. */
  out: number[][];
  back: (number[] | null)[];
  furthest: number;
  jiggled: boolean;
  turned: boolean;
}

const look = (dye: Dye) => GRIDS.map((g) => dyeEntropy(dye, g));

function makeSim(centre: [number, number], strength: number): Sim {
  const dye = createDye(POINTS, centre, RADIUS, strength, 4);
  const patch = Array.from({ length: 31 }, (_, i) => dyePoint(dye, i));
  return { dye, patch, out: [look(dye)], back: new Array<number[] | null>(MAX_TICKS + 1).fill(null), furthest: 0, jiggled: false, turned: false };
}

export function StirPanel() {
  const [centre, setCentre] = useState<[number, number]>([0.35, 0.55]);
  const [strength, setStrength] = useState(0.4);
  const [diffusion, setDiffusion] = useState(0);
  const [grid, setGrid] = useState(2);
  const [blurred, setBlurred] = useState(false);
  const [direction, setDirection] = useState<1 | 0 | -1>(1);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const owed = useRef(0);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(centre, strength);
  const s = ref.current;
  const { dye } = s;

  useAnimationLoop((dt) => {
    owed.current += dt * TICKS_PER_SECOND;
    while (owed.current >= 1) {
      owed.current -= 1;
      if (direction === 0) continue;
      if (!stir(dye, direction, diffusion)) {
        setDirection(0);
        owed.current = 0;
        break;
      }
      if (diffusion > 0) s.jiggled = true;
      if (direction > 0) {
        s.out[dye.tick] = look(dye);
        s.out.length = dye.tick + 1;
        s.back.fill(null);
        s.furthest = dye.tick;
        s.turned = false;
      } else {
        s.back[dye.tick] = look(dye);
        s.turned = true;
      }
    }
    redraw();
  }, visible && direction !== 0);

  const rebuild = (at: [number, number], amount: number, go = true) => {
    ref.current = makeSim(at, amount);
    setDirection(go ? 1 : 0);
    redraw();
  };
  const ceilings = useMemo(() => GRIDS.map((g) => scatteredEntropy(POINTS, g)), []);
  const strokes = dye.tick / TICKS_PER_STROKE;
  const median = [...stretches(dye, s.patch)].sort((p, q) => p.stretch - q.stretch)[15].stretch;
  const now = look(dye)[grid];
  const start = s.out[0][grid];
  const cells = GRIDS[grid];

  const squareOf = (w: number, h: number) => {
    const side = Math.min(w - 16, h - 16);
    return { x: (w - side) / 2, y: (h - side) / 2, side };
  };
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { x, y, side } = squareOf(w, h);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(x, y, side, side);
      if (blurred) {
        const counts = new Int32Array(cells * cells);
        for (let i = 0; i < dye.n; i++) {
          const [u, v] = dyePoint(dye, i);
          counts[Math.floor(v * cells) * cells + Math.floor(u * cells)]++;
        }
        const fullest = Math.min(dye.n, dye.n / (Math.PI * RADIUS * RADIUS * cells * cells));
        ctx.fillStyle = INK.entropy;
        for (let c = 0; c < counts.length; c++) {
          if (counts[c] === 0) continue;
          ctx.globalAlpha = Math.min(1, Math.sqrt(counts[c] / fullest));
          ctx.fillRect(x + ((c % cells) / cells) * side, y + side - ((Math.floor(c / cells) + 1) / cells) * side, side / cells + 0.5, side / cells + 0.5);
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = INK.entropy;
        for (let i = 0; i < dye.n; i++) {
          const [u, v] = dyePoint(dye, i);
          ctx.fillRect(x + u * side - 0.8, y + (1 - v) * side - 0.8, 1.6, 1.6);
        }
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        if (cells <= 32) {
          for (let k = 1; k < cells; k++) {
            line(ctx, x + (k / cells) * side, y, x + (k / cells) * side, y + side, 'rgba(148, 163, 184, 0.1)', 1);
            line(ctx, x, y + (k / cells) * side, x + side, y + (k / cells) * side, 'rgba(148, 163, 184, 0.1)', 1);
          }
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, side, side);
      label(ctx, `${fixed(strokes, 1)} strokes`, x + 8, y + 14, INK.text, 'left');
    },
    [tick, grid, blurred, strength, centre],
  );
  const drag = useDrag((px, py) => {
    const el = pictureRef.current;
    if (!el) return;
    const { x, y, side } = squareOf(el.clientWidth, el.clientHeight);
    const at: [number, number] = [clamp((px - x) / side, RADIUS, 1 - RADIUS), clamp(1 - (py - y) / side, RADIUS, 1 - RADIUS)];
    setCentre(at);
    rebuild(at, strength, false);
  });

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const top = 1.12 * ceilings[grid];
      const bottom = Math.max(0, start - 0.15 * ceilings[grid]);
      const plot = makePlot(w, h, [0, STROKES], [bottom, top], { left: 50, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 6, 12, 18, 24], [bottom, (bottom + top) / 2, top], { xLabel: 'strokes of the stirrer', yLabel: 'entropy per point, k', fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.left, plot.y(ceilings[grid]), plot.left + plot.width, plot.y(ceilings[grid]), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.out.map((r, i) => [i / TICKS_PER_STROKE, r[grid]]), INK.entropy, 3);
      drawCurve(ctx, plot, s.back.map((r, i) => [i / TICKS_PER_STROKE, r ? r[grid] : NaN]), INK.other, 2, [4, 3]);
      disc(ctx, plot.x(strokes), plot.y(now), 5, INK.measured);
      label(ctx, 'scattered at random', plot.left + plot.width - 6, plot.y(ceilings[grid]) - 9, INK.exact, 'right');
    },
    [tick, grid, strength, centre],
  );

  const home = dye.tick === 0 && s.turned;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className="h-[340px] w-full cursor-crosshair touch-none md:h-[380px]"
          role="img"
          aria-label={`Dye after ${fixed(strokes, 1)} strokes of stirring${blurred ? `, seen through a grid of ${cells} by ${cells} cells` : ''}`}
          {...drag}
        />
        <canvas ref={chartRef} className="h-[260px] w-full md:h-[380px]" role="img" aria-label={`Coarse-grained entropy of the dye against strokes of stirring, now ${fixed(now, 2)} k per point`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={direction !== 1} disabled={dye.tick >= MAX_TICKS} onClick={() => setDirection(direction === 1 ? 0 : 1)}>
            {direction === 1 ? 'Pause' : 'Stir'}
          </ActionButton>
          <ActionButton primary={direction !== -1} disabled={dye.tick === 0} onClick={() => setDirection(direction === -1 ? 0 : -1)}>
            {direction === -1 ? 'Pause' : 'Stir backwards'}
          </ActionButton>
          <ActionButton onClick={() => rebuild(centre, strength)}>Fresh dye</ActionButton>
          <ToggleButton pressed={blurred} onPressedChange={setBlurred}>
            See it through the grid
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Diffusion</span>
          <OptionGroup options={DIFFUSIONS} value={diffusion} onValueChange={setDiffusion} aria-label="Diffusion" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Grid for the entropy" value={grid} displayValue={`${cells} × ${cells} cells`} min={0} max={GRIDS.length - 1} onValueChange={setGrid} tone="violet" />
          <LabeledSlider
            label="Strength of a stroke"
            value={strength}
            displayValue={`${fixed(100 * strength, 0)}% of the side`}
            min={0.2}
            max={0.8}
            step={0.05}
            onValueChange={(v) => {
              setStrength(v);
              rebuild(centre, v);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(now, 2)} k`} label={`entropy per point on this grid (began at ${fixed(start, 2)})`} tone="violet" />
          <DemoStat value={`${fixed(ceilings[grid], 2)} k`} label="for points scattered at random" tone="teal" />
          <DemoStat value={`× ${sig(median, 3)}`} label="length of a tiny patch of dye (middle value of 31)" />
          <DemoStat value={`× ${sig(1 / median, 3)}`} label="its width: length times width is still the area it began with" />
        </div>
        <DemoCallout>
          {home
            ? s.jiggled
              ? now - start < 0.1
                ? 'Nearly back, though the edge is blurred: over so few strokes the threads were still too thick for this much diffusion to matter. Stir for longer before turning back.'
                : 'Stirred back by exactly the same strokes, and the blob has not come back. Each point wandered off its thread a little, and stirring turned that into a long way.'
              : 'Every point is back where it started, to the last digit, and the entropy curve has been retraced. Nothing had been lost: the threads were only too fine for the grid to see.'
            : s.turned
              ? s.jiggled
                ? 'The same strokes backwards, but the points no longer lie on the threads they were drawn out on.'
                : 'Backwards, stroke for stroke. The entropy falls along the very curve it climbed. The second law did not prevent it; you would just need to know every stroke exactly.'
              : 'Each stroke slides rows or columns past one another, which stretches and folds the dye without changing its area. Through a grid, threads finer than a cell look like an even tint, and that is the entropy that grows. Now stir backwards; then do it all again with a little diffusion.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>dye, and its entropy while stirred</Key>
          <Key colour={INK.other} dashed>
            stirred backwards
          </Key>
          <Key colour={INK.exact} dashed>
            scattered at random
          </Key>
        </Legend>
        <DemoNote>
          Press in the square to put the dye somewhere else. {POINTS.toLocaleString('en-US')} points; opposite edges of the square are joined. Positions are whole numbers of
          2⁻³² of the side, so a stroke backwards undoes a stroke forwards exactly. Diffusion adds a random step of 0.01% or 0.1% of the side, thirty times a second. The entropy
          is −Σ p ln p over the cells, where p is the share of the dye in a cell; with a finite number of points, random scatter falls just short of its largest value, 2 ln({cells}).
        </DemoNote>
      </DemoControls>
    </div>
  );
}
