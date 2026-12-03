'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, yangMagnetisation } from '@/lib/thermo/ising';
import { type PolygonCount, countPolygons, peierlsBound } from '@/lib/thermo/ising-counting';
import { findRoot } from '@/lib/mechanics/numerics';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { DOWN, UNITS, UP } from './shared';

/** Peierls's argument: islands of the wrong sign, their shores counted and priced. */

const LONGEST = 16;
const LENGTHS = [4, 6, 8, 10, 12, 14, 16];
const T_LO = 0.6;
const T_HI = 3;
/** Where the crude bound stops converging, and the growth rate of closed curves, from much longer counts. */
const T_SAFE = 2 / Math.log(3);
const MU = 2.63816;
const GALLERY = 40;
const F_RANGE: [number, number] = [-32, 34];
const MARGIN = { left: 56, right: 12, top: 26, bottom: 38 };

interface Islands {
  counted: Map<number, PolygonCount>;
  shapes: Map<number, [number, number][][]>;
  /** The temperature below which the bound proves that most spins agree. */
  proved: number;
}

function survey(): Islands {
  const shapes = new Map<number, [number, number][][]>(LENGTHS.map((l) => [l, []]));
  const seen = new Map<number, number>();
  const counted = countPolygons(LONGEST, (points) => {
    const list = shapes.get(points.length);
    if (!list) return;
    // A spread of the long ones, rather than the first few, which are all alike.
    const k = seen.get(points.length) ?? 0;
    seen.set(points.length, k + 1);
    const every = points.length < 12 ? 1 : points.length === 12 ? 4 : points.length === 14 ? 15 : 74;
    if (k % every === 0 && list.length < GALLERY) list.push(points);
  });
  const total = (T: number) => {
    const { counted: a, rest } = peierlsBound(counted, T);
    return a + rest - 0.5;
  };
  return { counted, shapes, proved: findRoot(total, 0.5, 1.8, 1e-6) };
}

export function IslandsPanel() {
  const [T, setT] = useState(1.5);
  const [length, setLength] = useState(10);
  const { counted, shapes, proved } = useMemo(survey, []);
  const { around, polygons } = counted.get(length) ?? { around: 0, polygons: 0 };
  const list = shapes.get(length) ?? [];
  const sum = peierlsBound(counted, T);
  const total = sum.counted + sum.rest;
  const wrong = (1 - yangMagnetisation(T)) / 2;

  const galleryRef = useCanvas(
    (ctx, w, h) => {
      const n = list.length;
      // The grid of cells that makes the largest cells.
      let best = { columns: 1, cell: 0 };
      for (let columns = 1; columns <= n; columns++) {
        const cell = Math.min((w - 16) / columns, (h - 30) / Math.ceil(n / columns));
        if (cell > best.cell) best = { columns, cell };
      }
      const { columns, cell } = best;
      const unit = (Math.min(cell, 120) * 0.8) / Math.max(2, length / 2 - 1);
      const x0 = (w - columns * cell) / 2;
      const y0 = 24 + (h - 28 - Math.ceil(n / columns) * cell) / 2;
      list.forEach((points, k) => {
        const xs = points.map(([x]) => x);
        const ys = points.map(([, y]) => y);
        const cx = x0 + ((k % columns) + 0.5) * cell - ((Math.min(...xs) + Math.max(...xs)) / 2) * unit;
        const cy = y0 + (Math.floor(k / columns) + 0.5) * cell + ((Math.min(...ys) + Math.max(...ys)) / 2) * unit;
        ctx.beginPath();
        points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(cx + x * unit, cy - y * unit) : ctx.lineTo(cx + x * unit, cy - y * unit)));
        ctx.closePath();
        ctx.fillStyle = DOWN;
        ctx.fill();
        ctx.strokeStyle = UP;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      });
      label(ctx, n < polygons ? `${n} of the ${polygons.toLocaleString('en-US')} shapes with a shore of ${length}` : n === 1 ? `the only shape with a shore of ${length}` : `all ${polygons} shapes with a shore of ${length}`, 8, 13, INK.text, 'left', SMALL);
    },
    [list, length, polygons],
  );

  const free = (l: number) => 2 * l - T * Math.log(counted.get(l)?.around ?? 1);
  const freeRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [3, 17], F_RANGE, MARGIN);
      drawAxes(ctx, plot, LENGTHS, niceTicks(F_RANGE[0], F_RANGE[1], 5), { xLabel: 'length of the shore (tap)', yLabel: 'J', fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      drawCurve(ctx, plot, LENGTHS.map((l): [number, number] => [l, 2 * l]), INK.energy, 1.75);
      drawCurve(ctx, plot, LENGTHS.map((l): [number, number] => [l, free(l) - 2 * l]), INK.entropy, 1.75);
      drawCurve(ctx, plot, LENGTHS.map((l): [number, number] => [l, free(l)]), INK.free, 2.5);
      for (const l of LENGTHS) disc(ctx, plot.x(l), plot.y(free(l)), l === length ? 6 : 3.5, l === length ? INK.accent : INK.free);
      label(ctx, 'energy 2ℓ', plot.left + 4, 13, INK.energy, 'left', SMALL);
      label(ctx, '−T ln(shapes)', plot.left + 66, 13, INK.entropy, 'left', SMALL);
      label(ctx, 'together', plot.left + plot.width - 4, 13, INK.free, 'right', SMALL);
    },
    [T, length, counted],
  );
  const pickLength = useDrag((px) => {
    const el = freeRef.current;
    if (!el) return;
    const at = makePlot(el.clientWidth, el.clientHeight, [3, 17], [0, 1], MARGIN).xInv(px);
    setLength(clamp(2 * Math.round(at / 2), 4, LONGEST));
  });

  const boundRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [T_LO, T_HI], [-6, 1], MARGIN);
      drawAxes(ctx, plot, [1, 1.5, 2, 2.5, 3], [-6, -4, -2, 0], { xLabel: 'temperature (drag)', yLabel: 'chance a spin is wrong', fmtX: (v) => fixed(v, 1), fmtY: power });
      const ts = Array.from({ length: 241 }, (_, i) => T_LO + ((T_HI - T_LO) * i) / 240);
      const inside = (v: number) => Math.log10(Math.max(1e-12, v));
      drawCurve(ctx, plot, ts.map((t): [number, number] => {
        const b = peierlsBound(counted, t);
        return [t, inside(b.counted + b.rest)];
      }), INK.accent, 2.5);
      drawCurve(ctx, plot, ts.map((t): [number, number] => [t, inside(peierlsBound(counted, t).counted)]), INK.measured, 1.5);
      drawCurve(ctx, plot, ts.filter((t) => t < ISING_TC).concat([ISING_TC]).map((t): [number, number] => [t, inside((1 - yangMagnetisation(t)) / 2)]), INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, [[T_LO, Math.log10(0.5)], [T_HI, Math.log10(0.5)]], INK.muted, 1, [2, 3]);
      line(ctx, plot.x(proved), plot.top, plot.x(proved), plot.top + plot.height, INK.other, 1.25, [3, 4]);
      label(ctx, 'proved', plot.x(proved) - 4, plot.y(-5.4), INK.other, 'right', SMALL);
      line(ctx, plot.x(ISING_TC), plot.top, plot.x(ISING_TC), plot.top + plot.height, INK.exact, 1.25, [3, 4]);
      label(ctx, 'T_c', plot.x(ISING_TC) + 4, plot.y(-5.4), INK.exact, 'left', SMALL);
      line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accentSoft, 2);
      if (Number.isFinite(total)) disc(ctx, plot.x(T), plot.y(clamp(Math.log10(total), -6, 1)), 5, INK.accent);
      label(ctx, 'dotted: a half, where nothing is settled', plot.left + 4, 13, INK.dim, 'left', SMALL);
    },
    [T, counted, proved],
  );
  const dragT = useDrag((px) => {
    const el = boundRef.current;
    if (el) setT(clamp(Number(makePlot(el.clientWidth, el.clientHeight, [T_LO, T_HI], [0, 1], MARGIN).xInv(px).toFixed(2)), T_LO, T_HI));
  });

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={galleryRef} className="h-[230px] w-full" role="img" aria-label={`Islands with a shore of length ${length}.`} />
        <div className="grid sm:grid-cols-2">
          <canvas ref={freeRef} className="h-[260px] w-full cursor-pointer touch-pan-y" role="img" aria-label="Energy, entropy and free energy of an island against the length of its shore. Tap to choose a length." {...pickLength} />
          <canvas ref={boundRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Peierls’s bound and the exact chance that a spin is wrong, against temperature. Drag to set the temperature." {...dragT} />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 2)} min={T_LO} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Length of the shore, ℓ" value={length} displayValue={String(length)} min={4} max={LONGEST} step={2} onValueChange={setLength} />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">length of the shore ℓ</th>
                {LENGTHS.map((l) => (
                  <th key={l} className={`py-1 pr-3 font-mono font-normal ${l === length ? 'text-module' : ''}`}>
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono">
              <tr>
                <td className="py-1 pr-3 font-sans">shapes</td>
                {LENGTHS.map((l) => (
                  <td key={l} className="py-1 pr-3">
                    {counted.get(l)?.polygons.toLocaleString('en-US')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-1 pr-3 font-sans">ways to go round one given spin</td>
                {LENGTHS.map((l) => (
                  <td key={l} className="py-1 pr-3">
                    {counted.get(l)?.around.toLocaleString('en-US')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-1 pr-3 font-sans">× weight e<sup>−2ℓ/T</sup></td>
                {LENGTHS.map((l) => (
                  <td key={l} className="py-1 pr-3">
                    {sig((counted.get(l)?.around ?? 0) * Math.exp((-2 * l) / T), 2)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(2 * length, 0)} J`} label={`cost of this shore; ${around.toLocaleString('en-US')} ways to have one round a given spin`} tone="orange" />
          <DemoStat value={Number.isFinite(total) ? (total > 99 ? '> 99' : sig(total, 3)) : 'infinite'} label={`Peierls’s bound on the chance a spin is wrong: ${sig(sum.counted, 3)} counted, up to 16, and at most ${Number.isFinite(sum.rest) ? sig(sum.rest, 2) : 'infinity'} beyond`} tone="rose" />
          <DemoStat value={wrong > 0.4999 ? '0.5' : sig(wrong, 3)} label="exact, (1 − m)/2 with Yang’s m" tone="teal" />
          <DemoStat value={fixed(proved, 3)} label="below this temperature the bound is under a half, so order is proved" />
        </div>
        <DemoCallout>
          {T < proved
            ? 'Long shores cost more than their many shapes are worth, and every term is smaller than the last. Islands stay small and far apart, the sum is under a half, and so most spins agree, however large the lattice. In the chain an island’s shore is two walls, whatever its size, and there is nothing to stop it.'
            : T < T_SAFE
              ? 'The sum still converges, but Peierls’s generous counting of the longer shores has carried it past a half, and it proves nothing. The truth, dashed, is better behaved.'
              : T < ISING_TC
                ? 'The bound has failed: three ways on at each step is too generous. The lattice is in fact still ordered, up to 2.269. Peierls’s argument gives a temperature that is safe, not the one where order ends.'
                : 'Above 2.269 there is no order. Long shores are worth having, islands hold lakes that hold islands, and which is the sea and which the land is no longer a question.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.accent}>Peierls’s bound</Key>
          <Key colour={INK.measured}>the part counted exactly, up to a shore of 16</Key>
          <Key colour={INK.exact} dashed>
            exact chance (Yang)
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} A spin deep in a lattice whose border is held up can be down only if some closed curve of broken bonds goes round it. Every curve up to {LONGEST} is drawn and counted here; beyond, each step has at most three ways to go and a curve of
          length ℓ holds at most ℓ²/16 spins. Closed curves really grow as {fixed(MU, 3)} per step (from far longer counts than these), which would push the limit from 2/ln 3 = {fixed(T_SAFE, 2)} to {fixed(2 / Math.log(MU), 2)}.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
