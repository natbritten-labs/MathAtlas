'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { gibbsCount, listArrangements } from '@/lib/thermo/entropy';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { GAS_A, GAS_B, SMALL, useRedraw } from './shared';

/** Gibbs's paradox: pull a partition between two different gases, or between two halves of the same gas, and count. */

type Kind = 'identical' | 'different';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'different', label: 'Two different gases' },
  { value: 'identical', label: 'The same gas' },
];
const EACH = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
];
const SITES = 4;
const SWAP = 0.45; // seconds between arrangements

export function GibbsPanel() {
  const [kind, setKind] = useState<Kind>('different');
  const [each, setEach] = useState(2);
  const [open, setOpen] = useState(false);
  const [power, setPower] = useState(3);
  const [roomy, setRoomy] = useState(100);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const list = useMemo(() => listArrangements(kind, each, SITES), [kind, each]);
  const allowed = useMemo(() => list.map((_, i) => i).filter((i) => open || list[i].before), [list, open]);
  const rng = useRef(makeRng(12));
  const at = useRef(0);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < SWAP) return;
    clock.current = 0;
    at.current = rng.current.int(1_000_000);
    redraw();
  }, visible);
  const current = allowed[at.current % allowed.length];
  const small = gibbsCount(kind, each, SITES);

  const n = Math.round(10 ** power);
  const sites = n * roomy;
  const different = gibbsCount('different', n, sites);
  const identical = gibbsCount('identical', n, sites);
  const labelled = gibbsCount('labelled', n, sites);
  const shown = kind === 'different' ? different : identical;

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const cell = Math.min((w - 40) / 4, (h - 56) / 2);
      const x0 = (w - 4 * cell) / 2;
      const y0 = (h - 2 * cell) / 2 + 4;
      const { cells } = list[current];
      for (let half = 0; half < 2; half++) {
        for (let k = 0; k < SITES; k++) {
          const x = x0 + (half * 2 + (k % 2)) * cell;
          const y = y0 + Math.floor(k / 2) * cell;
          ctx.strokeStyle = INK.grid;
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cell, cell);
          const v = cells[half * SITES + k];
          if (v) disc(ctx, x + cell / 2, y + cell / 2, cell * 0.28, v === 1 ? GAS_A : GAS_B);
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, y0, 4 * cell, 2 * cell);
      if (!open) line(ctx, x0 + 2 * cell, y0, x0 + 2 * cell, y0 + 2 * cell, INK.text, 4);
      label(ctx, open ? 'partition out' : 'partition in', w / 2, 14, INK.text, 'center');
      label(ctx, `one of ${allowed.length} arrangements`, w / 2, h - 12, INK.entropy, 'center');
    },
    [tick, list, allowed, open],
  );

  const tilesRef = useCanvas(
    (ctx, w, h) => {
      // As many columns as make the tiles largest.
      let columns = 1;
      let size = 0;
      for (let c = 1; c <= 60; c++) {
        const s = Math.min((w - 12) / c / 4.8, (h - 34) / Math.ceil(list.length / c) / 2.8);
        if (s > size) {
          size = s;
          columns = c;
        }
      }
      const rows = Math.ceil(list.length / columns);
      const x0 = (w - columns * 4.8 * size) / 2 + 0.4 * size;
      const y0 = 26 + (h - 34 - rows * 2.8 * size) / 2 + 0.4 * size;
      list.forEach((a, i) => {
        const x = x0 + (i % columns) * 4.8 * size;
        const y = y0 + Math.floor(i / columns) * 2.8 * size;
        const lit = open || a.before;
        ctx.globalAlpha = lit ? 1 : 0.16;
        ctx.fillStyle = a.before ? 'rgba(167, 139, 250, 0.35)' : 'rgba(148, 163, 184, 0.16)';
        ctx.fillRect(x, y, 4 * size, 2 * size);
        for (let k = 0; k < 2 * SITES; k++) {
          const v = a.cells[k];
          if (!v) continue;
          const half = Math.floor(k / SITES);
          const inside = k % SITES;
          ctx.fillStyle = v === 1 ? GAS_A : GAS_B;
          ctx.fillRect(x + (half * 2 + (inside % 2)) * size + size * 0.1, y + Math.floor(inside / 2) * size + size * 0.1, size * 0.8, size * 0.8);
        }
        ctx.globalAlpha = 1;
        if (i === current) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x - 1, y - 1, 4 * size + 2, 2 * size + 2);
        }
      });
      label(ctx, `every arrangement: ${list.filter((a) => a.before).length} with the partition in, ${list.length} with it out`, w / 2, 13, INK.text, 'center', SMALL);
    },
    [tick, list, open, current],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 6], [-1, 6.5], { left: 56, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], [0, 2, 4, 6], {
        xLabel: 'particles in each half',
        yLabel: 'entropy gained, k',
        fmtX: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`),
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
      });
      const curve = (which: 'identical' | 'different') =>
        Array.from({ length: 61 }, (_, i): [number, number] => {
          const m = Math.round(10 ** (i / 10));
          return [Math.log10(m), Math.log10(gibbsCount(which, m, m * roomy).change)];
        });
      drawCurve(ctx, plot, Array.from({ length: 61 }, (_, i) => [i / 10, Math.log10(2 * Math.LN2) + i / 10]), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, Array.from({ length: 61 }, (_, i) => [i / 10, Math.log10(0.5 * Math.log(Math.PI * 10 ** (i / 10)))]), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, curve('different'), GAS_B, 2);
      drawCurve(ctx, plot, curve('identical'), GAS_A, 2);
      disc(ctx, plot.x(Math.log10(n)), plot.y(Math.log10(different.change)), 5, GAS_B);
      disc(ctx, plot.x(Math.log10(n)), plot.y(Math.log10(identical.change)), 5, GAS_A);
      label(ctx, 'different gases', plot.x(3.2), plot.y(4.4), GAS_B, 'right');
      label(ctx, 'the same gas', plot.x(4.4), plot.y(1.3), GAS_A, 'center');
    },
    [n, roomy, different.change, identical.change],
  );

  const row = (name: string, c: { before: number; after: number; change: number }, note: string) => (
    <tr className="border-t">
      <td className="py-1 pr-3">{name}</td>
      <td className="whitespace-nowrap py-1 pr-3 font-mono tabular-nums">{sig(c.before, 5)} k</td>
      <td className="whitespace-nowrap py-1 pr-3 font-mono tabular-nums">{sig(c.after, 5)} k</td>
      <td className="whitespace-nowrap py-1 pr-3 font-mono tabular-nums">+{sig(c.change, 4)} k</td>
      <td className="py-1 text-muted-foreground">{note}</td>
    </tr>
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-[2fr_3fr]">
          <canvas
            ref={boxRef}
            className="h-[200px] w-full md:h-[280px]"
            role="img"
            aria-label={`A box of eight cells with ${each} ${each === 1 ? 'particle' : 'particles'} from each half, partition ${open ? 'out' : 'in'}, in one of ${allowed.length} arrangements.`}
          />
          <canvas ref={tilesRef} className="h-[280px] w-full" role="img" aria-label={`All ${list.length} arrangements drawn as tiles; those possible with the partition in are lit first.`} />
        </div>
        <canvas ref={chartRef} className="h-[240px] w-full" role="img" aria-label="Entropy gained on pulling the partition against the number of particles, on logarithmic axes: proportional to the number for different gases, almost nothing for the same gas." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ActionButton primary onClick={() => setOpen((v) => !v)}>
            {open ? 'Push the partition in' : 'Pull the partition out'}
          </ActionButton>
          <OptionGroup options={KINDS} value={kind} onValueChange={setKind} aria-label="What is in the two halves" />
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <OptionGroup options={EACH} value={each} onValueChange={setEach} aria-label="Particles in each half" />
            in each half, drawn
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Particles in each half, counted" value={power} displayValue={n.toLocaleString('en-US')} min={0} max={6} step={0.1} onValueChange={setPower} />
          <LabeledSlider label="Cells for each particle" value={roomy} min={2} max={1000} step={1} onValueChange={setRoomy} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`ln(${list.length}/${list.filter((a) => a.before).length}) = ${fixed(small.change, 2)}`} label="gained in the small box drawn, in units of k" tone="violet" />
          <DemoStat value={`${sig(shown.change, 4)} k`} label={`gained with ${n.toLocaleString('en-US')} in each half, ${kind === 'different' ? 'different gases' : 'the same gas'}`} tone="violet" />
          <DemoStat value={`${sig(2 * n * Math.LN2, 4)} k`} label="2N ln 2" tone="teal" />
          <DemoStat value={`${sig(shown.change / (2 * n), 3)} k`} label="gained per particle" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <caption className="sr-only">Entropy before and after the partition is pulled, counted three ways</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">counted as</th>
                <th className="py-1 pr-3 font-normal">before</th>
                <th className="py-1 pr-3 font-normal">after</th>
                <th className="py-1 pr-3 font-normal">gained</th>
                <th className="py-1 font-normal">verdict</th>
              </tr>
            </thead>
            <tbody>
              {row('two different gases', different, 'right: they really do mix')}
              {row('same gas, every particle labelled', labelled, 'wrong: a gain from mixing a gas with itself')}
              {row('same gas, particles without labels', identical, 'right: too small to measure')}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {kind === 'different' ? (
            <>
              Pull the partition and arrangements appear that were impossible before. Push it back and the gases stay mixed. Now choose the same gas and count again.
            </>
          ) : (
            <>
              Exchange two particles of the same gas and you have the same arrangement, not a new one, so there are far fewer tiles. New ones do appear, but only those
              with uneven numbers on the two sides, and for a large gas those hardly count: {sig(identical.change, 3)} k out of an entropy of {sig(identical.before, 3)} k.
              Push the partition back and you are where you began.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={GAS_A}>one gas, or the same gas</Key>
          <Key colour={GAS_B}>a different gas</Key>
          <Key colour={INK.entropy}>tiles possible before the partition is pulled</Key>
          <Key colour={INK.exact} dashed>
            2N ln 2 and ½ ln(πN)
          </Key>
        </Legend>
        <DemoNote>
          Particles sit on cells, at most one to a cell, with nothing else to tell them apart but their kind. All counts are exact: choosing occupied cells, then (for two
          gases) which of them hold the first gas, then (if labelled) which particle is in which. Motion adds nothing to the difference, so it is left out.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
