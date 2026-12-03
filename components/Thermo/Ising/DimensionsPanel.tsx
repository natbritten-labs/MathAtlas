'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, Tally, createLattice, energy, magnetisation, meanFieldMagnetisation, sweep, wolffSettle, wolffSteps, yangMagnetisation } from '@/lib/thermo/ising';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { DOWN, UNITS, UP, plusMinus, squareIn, temperatureMark, useTile } from './shared';

/** The same rule in one, two and three dimensions, at two sizes. */

/** The simple cubic lattice, from large simulations: no exact answer is known. */
const TC_3D = 4.5115;
const COLOURS: Record<number, string> = { 1: SERIES[0], 2: SERIES[3], 3: SERIES[5] };
/** Sides for 64 and 4096 spins in each dimension. */
const SIDES: Record<number, [number, number]> = { 1: [64, 4096], 2: [8, 64], 3: [4, 16] };
const DIMENSIONS = [1, 2, 3] as const;
const T_HI = 7;
const TS = Array.from({ length: 27 }, (_, i) => 0.5 + 0.25 * i);
const TARGET = 1500;
const MARGIN = { left: 46, right: 12, top: 14, bottom: 38 };

interface Point {
  d: number;
  large: boolean;
  T: number;
  lat: ReturnType<typeof createLattice>;
  tally: Tally;
  /** Clusters between samples; 0 until the lattice has been settled. */
  clusters: number;
  m: { value: number; error: number } | null;
}

function makePoints(seed: number): Point[] {
  return TS.flatMap((T, i) =>
    DIMENSIONS.flatMap((d) =>
      [false, true].map((large) => {
        const L = SIDES[d][large ? 1 : 0];
        return { d, large, T, lat: createLattice(L, seed + 17 * i + 3 * d, 'up', d), tally: new Tally(L ** d, T), clusters: 0, m: null };
      }),
    ),
  );
}

export function DimensionsPanel() {
  const [T, setT] = useState(3);
  const [large, setLarge] = useState(1);
  const [running, setRunning] = useState(true);
  const [done, setDone] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tiles = [useTile(), useTile(), useTile()];
  const state = useRef<{ points: Point[]; next: number; seed: number } | null>(null);
  state.current ??= { points: makePoints(60), next: 0, seed: 60 };
  const s = state.current;
  const live = useRef<ReturnType<typeof createLattice>[] | null>(null);
  live.current ??= DIMENSIONS.map((d) => createLattice(SIDES[d][1], 70 + d, 'up', d));
  const lattices = live.current;

  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const p = s.points[s.next];
        s.next = (s.next + 1) % s.points.length;
        if (p.clusters === 0) p.clusters = wolffSettle(p.lat, p.T, 40);
        for (let k = 0; k < 4; k++) {
          wolffSteps(p.lat, p.T, p.clusters);
          p.tally.add(energy(p.lat), magnetisation(p.lat));
        }
        p.m = p.tally.results().m;
        if (s.next === 0 && p.tally.count >= TARGET) return false;
      }
      redraw();
      return true;
    },
    running && visible && !done,
    { budgetMs: 7, onDone: () => setDone(true) },
  );
  useAnimationLoop(() => {
    lattices.forEach((lat) => sweep(lat, { T }, 'heat-bath'));
    redraw();
  }, running && visible);

  const pictures = [
    useCanvas((ctx, w, h) => drawOne(ctx, w, h, 0), [tick]),
    useCanvas((ctx, w, h) => drawOne(ctx, w, h, 1), [tick]),
    useCanvas((ctx, w, h) => drawOne(ctx, w, h, 2), [tick]),
  ];
  function drawOne(ctx: CanvasRenderingContext2D, w: number, h: number, i: number) {
    const lat = lattices[i];
    const f = squareIn(w, h - 22, 6);
    const y = f.y + 20;
    // All 4096 spins of each: the chain cut into 64 rows, the plane as it is, the cube as 4 × 4 slices of 16 × 16.
    if (i < 2) tiles[i].current.draw(ctx, lat.s, 64, 64, f.x, y, f.side, f.side);
    else {
      const sheet = new Int8Array(4096);
      for (let k = 0; k < 4096; k++) {
        const slice = Math.floor(k / 256);
        const x = (k % 16) + 16 * (slice % 4);
        const row = (Math.floor(k / 16) % 16) + 16 * Math.floor(slice / 4);
        sheet[x + 64 * row] = lat.s[k];
      }
      tiles[2].current.draw(ctx, sheet, 64, 64, f.x, y, f.side, f.side);
      for (let k = 1; k < 4; k++) {
        line(ctx, f.x + (k * f.side) / 4, y, f.x + (k * f.side) / 4, y + f.side, INK.background, 2);
        line(ctx, f.x, y + (k * f.side) / 4, f.x + f.side, y + (k * f.side) / 4, INK.background, 2);
      }
    }
    label(ctx, `${i + 1}D: m = ${fixed(magnetisation(lat), 2)}`, f.x, 12, COLOURS[i + 1], 'left', SMALL);
  }

  const curveRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, T_HI], [0, 1.06], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6, 7], [0, 0.5, 1], { xLabel: 'temperature (drag)', yLabel: 'magnetisation ⟨|m|⟩', fmtY: (v) => fixed(v, 1) });
      for (const d of DIMENSIONS) {
        const z = 2 * d;
        drawCurve(ctx, plot, Array.from({ length: 241 }, (_, i): [number, number] => [(T_HI * i) / 240, meanFieldMagnetisation((T_HI * i) / 240, z)]), COLOURS[d], 1, [2, 4]);
        for (const big of [false, true]) {
          if (big !== (large === 1)) continue;
          const pts = s.points.filter((p) => p.d === d && p.large === big && p.m);
          drawCurve(ctx, plot, pts.map((p): [number, number] => [p.T, p.m?.value ?? NaN]), COLOURS[d], 1.5);
          for (const p of pts) if (p.m) errorDot(ctx, plot, p.T, p.m.value, p.m.error, COLOURS[d], 3);
        }
      }
      drawCurve(ctx, plot, Array.from({ length: 401 }, (_, i): [number, number] => [(ISING_TC * i) / 400, yangMagnetisation((ISING_TC * i) / 400)]), INK.exact, 2, [6, 4]);
      temperatureMark(ctx, plot, ISING_TC, '2.269', COLOURS[2]);
      temperatureMark(ctx, plot, TC_3D, '4.5115', COLOURS[3]);
      line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accentSoft, 2);
    },
    [tick, T, large],
  );
  const dragT = useDrag((px) => {
    const el = curveRef.current;
    if (el) setT(clamp(makePlot(el.clientWidth, el.clientHeight, [0, T_HI], [0, 1], MARGIN).xInv(px), 0.3, T_HI));
  });

  const nearest = TS.reduce((a, b) => (Math.abs(b - T) < Math.abs(a - T) ? b : a));
  const at = (d: number, big: boolean) => s.points.find((p) => p.d === d && p.large === big && p.T === nearest)?.m ?? null;
  const pair = (d: number) => {
    const [a, b] = [at(d, false), at(d, true)];
    return a && b ? `${fixed(a.value, 2)} → ${plusMinus(b.value, b.error)}` : '—';
  };
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid grid-cols-3">
          {DIMENSIONS.map((d, i) => (
            <canvas key={d} ref={pictures[i]} className="h-[150px] w-full sm:h-[230px]" role="img" aria-label={`4096 spins in ${d} dimension${d > 1 ? 's' : ''}.`} />
          ))}
        </div>
        <canvas ref={curveRef} className="h-[290px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Magnetisation against temperature in one, two and three dimensions. Drag to set the temperature." {...dragT} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 0, label: '64 spins' },
              { value: 1, label: '4096 spins' },
            ]}
            value={large}
            onValueChange={setLarge}
            aria-label="Number of spins in the measured curves"
          />
          <ActionButton onClick={() => setRunning((v) => !v)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              s.seed += 1000;
              s.points = makePoints(s.seed);
              s.next = 0;
              setDone(false);
              redraw();
            }}
          >
            Measure afresh
          </ActionButton>
        </div>
        <LabeledSlider label="Temperature, J/k" value={T} displayValue={fixed(T, 2)} min={0.3} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pair(1)} label={`1D: ⟨|m|⟩ from 64 to 4096 spins, at T = ${fixed(nearest, 2)}`} tone="cyan" />
          <DemoStat value={pair(2)} label="2D: the same" tone="amber" />
          <DemoStat value={pair(3)} label="3D: the same" tone="rose" />
          <DemoStat value={s.points[s.points.length - 1].tally.count.toLocaleString('en-US')} label={`samples at each point (up to ${TARGET.toLocaleString('en-US')})`} />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-4 font-normal">dimensions</th>
                <th className="py-1 pr-4 font-normal">neighbours</th>
                <th className="py-1 pr-4 font-normal">orders below, J/k</th>
                <th className="py-1 pr-4 font-normal">mean field says</th>
                <th className="py-1 font-normal">how it is known</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['1', '2', 'never', '2', 'exact: Ising'],
                ['2', '4', '2.2692…', '4', 'exact: Kramers and Wannier, Onsager'],
                ['3', '6', '4.5115…', '6', 'numerical; no exact solution is known'],
                ['many', '2d', 'close to 2d', '2d', 'mean field becomes right as d grows'],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i} className={`py-1 pr-4 ${i < 4 ? 'font-mono' : ''}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {large
            ? T < 1.2
              ? 'Cold. The plane and the cube have made up their minds. The chain of 4096 has not: some stretches go one way and some the other, though each is long.'
              : T < ISING_TC
                ? 'Between these the plane orders and the chain does not, with the same rule and the same cost for a broken bond. In the plane a wall must be as long as the patch is wide.'
                : T < TC_3D
                  ? 'Now the plane has given up too, and only the cube holds. Each spin there has six neighbours to keep it in order, and an island’s shore is a surface.'
                  : 'Above 4.5115 nothing orders. Dotted lines show where mean field would have put the transitions: too high, but less so the more neighbours there are.'
            : 'With 64 spins all three curves slope gently, and even the chain looks ordered when cold: it is too short to need a wall. Switch to 4096 and see which of them meant it.'}
        </DemoCallout>
        <Legend>
          {DIMENSIONS.map((d) => (
            <Key key={d} colour={COLOURS[d]}>
              {d}D, measured
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            2D, exact (Yang)
          </Key>
          <Key colour={INK.muted} dashed>
            mean field, for each
          </Key>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
        </Legend>
        <DemoNote>
          {UNITS} The curves are Wolff’s clusters, the pictures a heat bath: 4096 spins each, with the chain cut into 64 rows to fit and the cube into its 16 slices. Opposite ends are joined in every direction. ⟨|m|⟩ of a finite lattice is never quite zero.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
