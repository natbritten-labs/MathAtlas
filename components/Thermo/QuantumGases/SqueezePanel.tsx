'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ATM } from '@/lib/thermo/constants';
import { type Kind, METALS, boxLevels, canonical, degeneracyPressure } from '@/lib/thermo/quantum-gases';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped, power } from '../Boltzmann/shared';
import { KINDS, KIND_INK, KIND_NAME, metric } from './shared';

/** Identical particles in a box with a movable wall: what it costs to squeeze them, at absolute zero and above. */

const COUNT = 90;
const L_LO = 0.6;
const L_HI = 3;
const MARGIN = { left: 56, right: 14, top: 18, bottom: 38 };
const BOX = { left: 20, right: 44, top: 24, bottom: 18 };

/** Average push on the wall, from the levels: each is n²/L², so the force is 2U/L. */
const push = (kind: Kind, N: number, L: number, T: number): number => (2 * canonical(kind, boxLevels(L, COUNT), N, T).energy) / L;

export function SqueezePanel() {
  const [kind, setKind] = useState<Kind>('fermions');
  const [N, setN] = useState(6);
  const [T, setT] = useState(0.1);
  const [L, setL] = useState(2);

  const now = useMemo(() => canonical(kind, boxLevels(L, COUNT), N, T), [kind, N, L, T]);
  const force = (2 * now.energy) / L;
  const curves = useMemo(
    () =>
      KINDS.map((k) => ({
        k,
        points: Array.from({ length: 33 }, (_, i): [number, number] => {
          const len = L_LO + ((L_HI - L_LO) * i) / 32;
          return [len, Math.log10(push(k, N, len, T))];
        }),
      })),
    [N, T],
  );
  const highest = Math.max(90, 1.5 * (N / 1.2) ** 2);
  const wallAt = (w: number, len: number) => BOX.left + ((w - BOX.left - BOX.right) * len) / L_HI;

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const x1 = wallAt(w, L);
      const bottom = h - BOX.bottom;
      const tall = bottom - BOX.top;
      const yOf = (e: number) => bottom - 4 - Math.sqrt(e / highest) * (tall - 10);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.fillRect(BOX.left, BOX.top, x1 - BOX.left, tall);
      const levels = boxLevels(L, COUNT);
      levels.forEach((e, i) => {
        const y = yOf(e);
        if (y < BOX.top + 4) return;
        const n = now.occupation[i];
        line(ctx, BOX.left + 2, y, x1 - 2, y, n > 0.01 ? INK.axis : INK.grid);
        // The wave itself, faint, for the lowest few.
        if (n > 0.02 && i < 12) {
          ctx.beginPath();
          ctx.strokeStyle = KIND_INK[kind];
          ctx.globalAlpha = Math.min(0.7, 0.15 + 0.5 * n);
          ctx.lineWidth = 1;
          for (let k = 0; k <= 80; k++) {
            const x = BOX.left + ((x1 - BOX.left) * k) / 80;
            const yy = y - 4.5 * Math.sin(((i + 1) * Math.PI * k) / 80);
            if (k === 0) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const whole = Math.floor(n + 0.02);
        const part = n - whole;
        const drawn = whole + (part > 0.02 ? 1 : 0);
        const step = Math.min(15, (x1 - BOX.left - 12) / Math.max(1, drawn));
        for (let k = 0; k < drawn; k++) {
          ctx.globalAlpha = k < whole ? 1 : Math.max(0.15, part);
          disc(ctx, (BOX.left + x1) / 2 + (k - (drawn - 1) / 2) * step, y, 4.5, KIND_INK[kind]);
        }
        ctx.globalAlpha = 1;
      });
      line(ctx, BOX.left, BOX.top, BOX.left, bottom, INK.text, 3);
      line(ctx, BOX.left, bottom, x1, bottom, INK.axis, 1.5);
      ctx.fillStyle = INK.text;
      ctx.fillRect(x1 - 2, BOX.top, 8, tall);
      arrow(ctx, x1 + 8, (BOX.top + bottom) / 2, clamp(6 + 9 * Math.log10(1 + force), 4, 34), 0, INK.pressure, 3);
      label(ctx, 'drag the wall', x1, 12, INK.dim, 'center', SMALL);
      label(ctx, 'energy ↑', BOX.left + 4, 12, INK.dim, 'left', SMALL);
    },
    [kind, N, T, L],
  );
  const drag = useDrag((x) => {
    const el = boxRef.current;
    if (el) setL(clamp(((x - BOX.left) / (el.clientWidth - BOX.left - BOX.right)) * L_HI, L_LO, L_HI));
  });

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const all = curves.flatMap((c) => c.points.map((p) => p[1]));
      const lo = Math.floor(Math.min(...all) - 0.1);
      const hi = Math.ceil(Math.max(...all) + 0.1);
      const plot = makePlot(w, h, [L_LO, L_HI], [lo, hi], MARGIN);
      drawAxes(ctx, plot, [1, 1.5, 2, 2.5, 3], Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), { xLabel: 'length of the box', yLabel: 'push on the wall', fmtY: power });
      curves.forEach(({ k, points }) => drawCurve(ctx, plot, points, KIND_INK[k], k === kind ? 3 : 1.75));
      drawCurve(
        ctx,
        plot,
        curves[0].points.map(([len]): [number, number] => [len, Math.log10((N * T) / len)]),
        INK.exact,
        1.75,
        [5, 4],
      );
      clipped(ctx, plot, () => disc(ctx, plot.x(L), plot.y(Math.log10(force)), 6, INK.accent));
    },
    [curves, kind, L],
  );

  const copper = METALS[2];
  const cold = push(kind, N, L, 0.01);
  return (
    <div>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[290px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label={`${N} ${KIND_NAME[kind].toLowerCase()} on the levels of a box of length ${fixed(L, 2)}. Drag the wall to squeeze them.`}
          {...drag}
        />
        <canvas ref={chartRef} className="h-[290px] w-full" role="img" aria-label="Push on the wall against the length of the box, for three ways of counting." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={KINDS.map((k) => ({ value: k, label: KIND_NAME[k], tone: k === 'labelled' ? ('emerald' as const) : k === 'bosons' ? ('amber' as const) : ('cyan' as const) }))}
            value={kind}
            onValueChange={setKind}
            aria-label="What is counted as one state"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Length of the box (or drag the wall)" value={L} displayValue={fixed(L, 2)} min={L_LO} max={L_HI} step={0.01} onValueChange={setL} tone="fuchsia" />
          <LabeledSlider label="Particles" value={N} min={1} max={12} onValueChange={setN} />
          <LabeledSlider label="Temperature" value={T} displayValue={fixed(T, 2)} min={0.02} max={30} step={0.02} onValueChange={setT} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(force, 3)} label="average push on the wall" tone="fuchsia" />
          <DemoStat value={sig(cold, 3)} label="what would be left of it as T goes to zero" tone="cyan" />
          <DemoStat value={sig((N * T) / L, 3)} label="ideal-gas law in one dimension, NkT/L" tone="teal" />
          <DemoStat value={metric(degeneracyPressure(copper.n), 'Pa')} label="same push in real copper at absolute zero: ⅖ n E_F" />
        </div>
        <DemoCallout>
          {kind === 'fermions'
            ? T < 2
              ? `The top particle is on level ${N}, and every level rises as 1/L². Halve the box and the cost goes up fourfold, cold or not. This push needs no heat and no repulsion, only the rule of one to a level. In copper it is ${sig(degeneracyPressure(copper.n) / ATM, 2)} atmospheres, balanced by the pull of the ions.`
              : 'Warm the box, or make it long, and the three curves come together on the ideal gas: when levels greatly outnumber particles, the way of counting hardly matters.'
            : kind === 'bosons'
              ? 'However many there are, cold bosons all sit on the first level. The wall feels only the cost of confining a wave, N times over, and warm bosons push a little less than an ordinary gas would.'
              : 'Labelled particles at absolute zero are all on the first level too. Warm, they are the ideal gas, once kT is large beside the spacing of the levels.'}
        </DemoCallout>
        <Legend>
          {KINDS.map((k) => (
            <Key key={k} colour={KIND_INK[k]}>
              {KIND_NAME[k].toLowerCase()}
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            NkT/L
          </Key>
        </Legend>
        <DemoNote>
          One dimension, one spin state, no forces between particles, energies in units of h²/8m with k = 1 (the lowest level of a box of length 1 is 1). Averages are exact for this many particles; a pale disc
          is a level filled for part of the time. Heights of levels are drawn on a square-root scale. Real copper is three-dimensional, with two spins to a level.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
