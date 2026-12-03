'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { advanceHalves, arrangementOf, arrangementsByCount, binomial, bitCount, createHalvesGas, oddsText, type HalvesGas } from '@/lib/thermo/counting';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { inSlices, useRedraw } from '../FirstLaw/shared';
import { line, useVisible } from '../Gas/shared';

/**
 * Every arrangement of a few labelled discs in two halves of a box, drawn as a
 * tile. The tiles stacked by the number on the left are the macrostate bars; a
 * simulated gas wanders through the tiles and fills in the same bars.
 */

const MAX_N = 12;
const SPEEDS = [
  { value: 1, label: 'Slowly' },
  { value: 8, label: 'Faster' },
  { value: 600, label: 'As fast as it goes' },
];

const discColour = (i: number) => `hsl(${(i * 137) % 360} 80% 66%)`;

interface TileLayout {
  n: number;
  columnWidth: number;
  per: number;
  tw: number;
  th: number;
  left: number;
  base: number;
}

/** The tallest stack decides how small the tiles must be. */
function layoutTiles(n: number, width: number, height: number): TileLayout {
  const left = 6;
  const columnWidth = (width - 2 * left) / (n + 1);
  const base = height - 36;
  const room = base - 20;
  const tallest = binomial(n, Math.floor(n / 2));
  let per = 1;
  let tw = 0;
  let th = 0;
  for (; per < 64; per++) {
    tw = Math.min(72, (columnWidth * 0.94) / per);
    th = tw >= 10 ? tw / 2 : tw;
    if (Math.ceil(tallest / per) * th <= room) break;
  }
  return { n, columnWidth, per, tw, th, left, base };
}

function tileAt(l: TileLayout, k: number, index: number): [number, number] {
  const x0 = l.left + k * l.columnWidth + (l.columnWidth - Math.min(l.per, binomial(l.n, k)) * l.tw) / 2;
  return [x0 + (index % l.per) * l.tw, l.base - (Math.floor(index / l.per) + 1) * l.th];
}

/** Draw the discs of one arrangement in a box, each disc with its own place in whichever half it is in. */
function drawArrangement(ctx: CanvasRenderingContext2D, n: number, mask: number, x: number, y: number, w: number, h: number): void {
  line(ctx, x + w / 2, y + 1, x + w / 2, y + h - 1, INK.grid, 1);
  const columns = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / columns);
  const cw = w / 2 / columns;
  const ch = h / rows;
  const r = Math.max(1, Math.min(cw, ch) * 0.36);
  for (let i = 0; i < n; i++) {
    const side = mask & (1 << i) ? 0 : w / 2;
    disc(ctx, x + side + ((i % columns) + 0.5) * cw, y + (Math.floor(i / columns) + 0.5) * ch, r, discColour(i));
  }
}

function names(mask: number, n: number, left: boolean): string {
  const list: number[] = [];
  for (let i = 0; i < n; i++) if (Boolean(mask & (1 << i)) === left) list.push(i + 1);
  return list.length > 0 ? list.join(', ') : 'nobody';
}

export function TilesPanel() {
  const [n, setN] = useState(4);
  const [speed, setSpeed] = useState(8);
  const [running, setRunning] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(3);
  const ref = useRef<HalvesGas | null>(null);
  ref.current ??= createHalvesGas(n, seed.current);
  const h = ref.current;

  const { groups, place } = useMemo(() => {
    const all = arrangementsByCount(n);
    const index = new Int32Array(2 ** n);
    all.forEach((group) => group.forEach((mask, i) => (index[mask] = i)));
    return { groups: all, place: index };
  }, [n]);

  const reset = (count: number) => {
    ref.current = createHalvesGas(count, ++seed.current);
    redraw();
  };
  const advance = (dt: number) => {
    inSlices(dt, (slice) => advanceHalves(h, slice), 0.05, 8);
    redraw();
  };
  useAnimationLoop((dt) => advance(dt * speed), running && visible);

  const expectedLooks = h.looks / 2 ** n;

  const gasRef = useCanvas(
    (ctx, w, height) => {
      const scale = Math.min((w - 24) / 2, height - 50);
      const x0 = (w - 2 * scale) / 2;
      const y1 = height / 2 + scale / 2 + 4;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(x0, y1 - scale, 2 * scale, scale);
      ctx.strokeStyle = INK.hot;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0, y1 - scale, 2 * scale, scale);
      line(ctx, x0 + scale, y1 - scale, x0 + scale, y1, INK.muted, 1.5, [5, 5]);
      for (let i = 0; i < n; i++) {
        const x = x0 + h.gas.x[i] * scale;
        const y = y1 - h.gas.y[i] * scale;
        disc(ctx, x, y, 8, discColour(i));
        ctx.fillStyle = INK.background;
        ctx.font = 'bold 10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), x, y + 0.5);
      }
      const k = bitCount(arrangementOf(h.gas));
      label(ctx, `${k} on the left`, x0 + scale / 2, y1 - scale - 13, INK.text, 'center');
      label(ctx, `${n - k} on the right`, x0 + 1.5 * scale, y1 - scale - 13, INK.text, 'center');
    },
    [tick, n],
  );

  const barsRef = useCanvas(
    (ctx, w, height) => {
      const exact = groups.map((group) => group.length / 2 ** n);
      const measured = groups.map((_, k) => (h.looks > 0 ? h.counts[k] / h.looks : 0));
      const top = Math.max(1.35 * Math.max(...exact), Math.min(1, 1.05 * Math.max(...measured)));
      const plot = makePlot(w, height, [-0.6, n + 0.6], [0, top], { left: 52, right: 10, top: 12, bottom: 38 });
      const step = n > 6 && w < 420 ? 2 : 1;
      drawAxes(ctx, plot, groups.map((_, k) => k).filter((k) => k % step === 0), [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].filter((v) => v <= top), {
        xLabel: 'number on the left',
        yLabel: 'share of the time',
        fmtY: (v) => fixed(v, 1),
      });
      const bar = plot.x(0.4) - plot.x(-0.4);
      groups.forEach((_, k) => {
        const yb = plot.y(0);
        const ym = Math.max(plot.top, plot.y(measured[k]));
        ctx.fillStyle = INK.measured;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(plot.x(k) - bar / 2, ym, bar, yb - ym);
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = INK.exact;
        ctx.lineWidth = 2;
        ctx.strokeRect(plot.x(k) - bar / 2, plot.y(exact[k]), bar, yb - plot.y(exact[k]));
        ctx.restore();
      });
    },
    [tick, n],
  );

  const tilesRef = useCanvas(
    (ctx, w, height) => {
      const l = layoutTiles(n, w, height);
      const most = Math.max(1, ...Array.from(h.visits));
      const big = l.tw >= 22;
      const outline = (mask: number, colour: string, width: number) => {
        const [x, y] = tileAt(l, bitCount(mask), place[mask]);
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        const grow = big ? 0 : 2;
        ctx.strokeRect(x - grow + 0.5, y - grow + 0.5, l.tw - 1 + 2 * grow, l.th - 1 + 2 * grow);
      };
      groups.forEach((group, k) => {
        group.forEach((mask, i) => {
          const [x, y] = tileAt(l, k, i);
          const seen = h.visits[mask];
          const gap = l.tw > 5 ? 1 : 0.4;
          ctx.fillStyle = seen > 0 ? `rgba(167, 139, 250, ${((big ? 0.22 : 0.45) + (0.5 * seen) / most).toFixed(3)})` : big ? 'rgba(148, 163, 184, 0.13)' : 'rgba(148, 163, 184, 0.24)';
          ctx.fillRect(x + gap / 2, y + gap / 2, l.tw - gap, l.th - gap);
          if (big) drawArrangement(ctx, n, mask, x + 1, y + 1, l.tw - 2, l.th - 2);
        });
        const centre = l.left + (k + 0.5) * l.columnWidth;
        const rows = Math.ceil(group.length / l.per);
        label(ctx, String(group.length), centre, l.base - rows * l.th - 9, INK.entropy, 'center');
        label(ctx, String(k), centre, l.base + 11, INK.text, 'center');
      });
      label(ctx, 'number on the left (above each stack: how many arrangements)', w / 2, height - 9, INK.dim, 'center');
      // The gas may have moved on since this render, so look afresh.
      outline(arrangementOf(h.gas), INK.accent, 2);
      if (selected !== null && selected < 2 ** n) outline(selected, '#ffffff', 2);
    },
    [tick, n, selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const l = layoutTiles(n, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const k = Math.floor((px - l.left) / l.columnWidth);
    if (k < 0 || k > n) return;
    const [x0] = tileAt(l, k, 0);
    const column = Math.floor((px - x0) / l.tw);
    const row = Math.floor((l.base - py) / l.th);
    const index = row * l.per + column;
    setSelected(column >= 0 && column < l.per && row >= 0 && index < groups[k].length ? groups[k][index] : null);
  };

  const chosen = selected !== null && selected < 2 ** n ? selected : null;
  const chosenCount = chosen === null ? 0 : bitCount(chosen);
  let tilesSeen = 0;
  for (const v of h.visits) if (v > 0) tilesSeen++;
  const p = 2 ** -n;
  const measured = h.allLeft.mean;
  const error = h.allLeft.error;
  const percent = (v: number) => `${fixed(100 * v, v < 0.01 ? 3 : 1)}%`;

  return (
    <>
      <div ref={watch} style={{ background: INK.background }}>
        <div className="grid md:grid-cols-2">
          <canvas ref={gasRef} className="h-[230px] w-full" role="img" aria-label={`${n} numbered discs moving in a box with two halves.`} />
          <canvas
            ref={barsRef}
            className="h-[230px] w-full"
            role="img"
            aria-label="Share of the time with each number of discs on the left: measured bars inside dashed outlines from counting the tiles."
          />
        </div>
        <canvas
          ref={tilesRef}
          className="h-[320px] w-full cursor-pointer"
          role="img"
          aria-label={`All ${2 ** n} arrangements of ${n} discs as tiles, stacked by the number on the left. Tap one to choose it.`}
          onPointerDown={pick}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1)} onReset={() => reset(n)} resetLabel="Start again" />
          <OptionGroup options={SPEEDS} value={speed} onValueChange={setSpeed} aria-label="Speed of the gas" />
          <ActionButton onClick={() => setSelected(2 ** n - 1)}>Choose “all on the left”</ActionButton>
        </div>
        <LabeledSlider
          label="Number of discs, N"
          value={n}
          min={1}
          max={MAX_N}
          onValueChange={(count) => {
            setN(count);
            setSelected(null);
            reset(count);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={(2 ** n).toLocaleString('en-US')} label={`arrangements in all, 2^${n}`} tone="violet" />
          <DemoStat value={`${tilesSeen.toLocaleString('en-US')} in ${h.looks.toLocaleString('en-US')}`} label="different arrangements seen, in so many looks" />
          <DemoStat
            value={h.looks === 0 ? '—' : measured === 0 ? 'none yet' : `${percent(measured)}${error > 0 ? ` ± ${fixed(100 * error, measured < 0.01 ? 3 : 1)}` : ''}`}
            label="of looks found all on the left (± one standard error)"
          />
          <DemoStat value={percent(p)} label={`predicted, 1 tile in ${(2 ** n).toLocaleString('en-US')}`} tone="teal" />
        </div>
        <DemoCallout>
          {chosen === null ? (
            <>
              No tile is special: the gas visits each as often as any other. But more of the tiles have the discs shared out,
              so that is how the gas is usually found. Tap a tile to follow it.
            </>
          ) : (
            <>
              Left: {names(chosen, n, true)}. Right: {names(chosen, n, false)}. Exactly this arrangement has odds{' '}
              <MathText>{oddsText(Math.log10(p))}</MathText>, like every other. It is one of {groups[chosenCount].length.toLocaleString('en-US')}{' '}
              with {chosenCount} on the left, and that has odds <MathText>{oddsText(Math.log10(groups[chosenCount].length * p))}</MathText>.
              Seen {h.visits[chosen].toLocaleString('en-US')} times; expected about {fixed(expectedLooks, expectedLooks < 10 ? 1 : 0)}.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>share of the looks</Key>
          <Key colour={INK.exact} dashed>
            tiles in the stack ÷ all tiles
          </Key>
          <Key colour={INK.entropy}>tiles visited (brighter: more often)</Key>
          <Key colour={INK.accent}>where the gas is now</Key>
        </Legend>
        <DemoNote>
          A flat gas of small discs (drawn larger than they are, so they can seem to overlap) with walls kept at a fixed temperature, looked
          at once every unit of time, roughly the time to cross one half. Nothing in the simulation mentions tiles or odds. The numbers on the discs are for
          us: they make it possible to say which arrangement is which. Discs that took up much of the box would shun crowded halves a little.
        </DemoNote>
      </DemoControls>
    </>
  );
}
