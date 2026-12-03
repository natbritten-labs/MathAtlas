'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { type Fire, SITE_PC, burnDown, burnStep, clustersOf, lightFire, randomField } from '@/lib/thermo/percolation';
import { Averages } from '@/lib/thermo/criticality';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { squareIn } from '../Ising/shared';
import { CLOSED_WORD, SPANNING, clusterWord, usePixels, word } from './shared';

/** A forest at any density: its clusters, a fire through it, and how long fires last. */

const L = 128;
const P_LO = 0.3;
const PS = [0.35, 0.42, 0.48, 0.52, 0.55, 0.57, 0.585, 0.6, 0.615, 0.635, 0.66, 0.7, 0.76, 0.83, 0.92, 1];
const SIZES = [32, 64, 128];
const FORESTS = 120;
const MARGIN = { left: 50, right: 14, top: 14, bottom: 38 };
const TREE = word(22, 101, 72);
const FLAME = word(254, 240, 138);

/** Burnt ground, from the last to burn (bright) to the first (dark). */
function ember(age: number): number {
  const t = Math.exp(-age / 14);
  return word(Math.round(70 + 170 * t), Math.round(32 + 70 * t), Math.round(40 - 10 * t));
}

export function ForestPanel() {
  const [p, setP] = useState(0.56);
  const [seed, setSeed] = useState(5);
  const [speed, setSpeed] = useState(30);
  const [chart, setChart] = useState<'time' | 'share'>('time');
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = usePixels();
  const field = useMemo(() => randomField(L, makeRng(seed)), [seed]);
  const clusters = useMemo(() => clustersOf(field, L, p), [field, p]);
  const fire = useRef<{ fire: Fire; clock: number; last: number } | null>(null);
  const [burning, setBurning] = useState(false);

  const put = () => {
    fire.current = null;
    setBurning(false);
  };
  const light = (at: number[]) => {
    fire.current = { fire: lightFire(field, L, p, at), clock: 0, last: 0 };
    setBurning(true);
    redraw();
  };
  useAnimationLoop((dt) => {
    const f = fire.current;
    if (!f) return;
    f.clock = Math.min(f.clock + dt * speed, 40);
    while (f.clock >= 1) {
      f.clock -= 1;
      if (burnStep(f.fire, field, L, p)) f.last = f.fire.step;
      else {
        setBurning(false);
        break;
      }
    }
    redraw();
  }, burning && visible);

  // Fires through many forests, at many densities and three sizes.
  const scan = useRef<{ key: number; runs: { L: number; p: number; averages: Averages }[]; next: number } | null>(null);
  scan.current ??= { key: 0, runs: SIZES.flatMap((size) => PS.map((q) => ({ L: size, p: q, averages: new Averages(2) }))), next: 0 };
  const scanRng = useRef<ReturnType<typeof makeRng> | null>(null);
  scanRng.current ??= makeRng(21);
  const [scanTick, redrawScan] = useRedraw();
  const [scanDone, setScanDone] = useState(false);
  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      const sc = scan.current;
      const rng = scanRng.current;
      if (!sc || !rng) return false;
      while (performance.now() < deadline) {
        const run = sc.runs[sc.next];
        const { steps, burnt, trees } = burnDown(randomField(run.L, rng), run.L, run.p);
        run.averages.add([steps / run.L, trees ? burnt / trees : 0]);
        sc.next = (sc.next + 1) % sc.runs.length;
        if (sc.next === 0 && run.averages.count >= FORESTS) {
          redrawScan();
          return false;
        }
      }
      redrawScan();
      return true;
    },
    running && visible && !scanDone,
    { budgetMs: 6, onDone: () => setScanDone(true) },
  );

  const ref = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 6);
      const now = fire.current?.fire;
      const { label: names, spans } = clusters;
      tile.current.draw(
        ctx,
        L,
        L,
        now
          ? (i) => {
              if (!(field[i] < p)) return CLOSED_WORD;
              const t = now.time[i];
              if (t < 0) return TREE;
              return t === now.step && now.front.length ? FLAME : ember(now.step - t);
            }
          : (i) => clusterWord(names[i], names[i] >= 0 && spans[names[i]]),
        f.x,
        f.y,
        f.side,
        f.side,
      );
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
    },
    [tick, clusters, field, p, burning],
  );
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const f = squareIn(el.clientWidth, el.clientHeight, 6);
    const x = Math.floor(((e.clientX - rect.left - f.x) / f.side) * L);
    const y = Math.floor(((e.clientY - rect.top - f.y) / f.side) * L);
    if (x < 0 || y < 0 || x >= L || y >= L) return;
    // The nearest tree to the finger.
    let best = -1;
    let distance = 40;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const X = x + dx;
        const Y = y + dy;
        if (X < 0 || Y < 0 || X >= L || Y >= L || !(field[X + L * Y] < p)) continue;
        const d = dx * dx + dy * dy;
        if (d < distance) {
          distance = d;
          best = X + L * Y;
        }
      }
    }
    if (best >= 0) light([best]);
  };

  const results = scan.current.runs.map((r) => r.averages.results());
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const top = chart === 'time' ? 3.2 : 1.05;
      const plot = makePlot(w, h, [P_LO, 1], [0, top], MARGIN);
      drawAxes(ctx, plot, [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], chart === 'time' ? [0, 1, 2, 3] : [0, 0.5, 1], {
        xLabel: 'share of sites with a tree, p (drag)',
        yLabel: chart === 'time' ? 'fire lasts, ÷ side' : 'share of trees burnt',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, chart === 'time' ? 0 : 1),
      });
      line(ctx, plot.x(SITE_PC), plot.top, plot.x(SITE_PC), plot.top + plot.height, INK.exact, 1.25, [3, 4]);
      label(ctx, 'p_c = 0.5927', plot.x(SITE_PC) - 5, plot.top + 10, INK.exact, 'right', SMALL);
      SIZES.forEach((size, k) => {
        const mine = PS.map((q, j): [number, number, number] => {
          const v = results[k * PS.length + j][chart === 'time' ? 0 : 1];
          return [q, scan.current?.runs[k * PS.length + j].averages.count ? v.value : NaN, v.error];
        });
        drawCurve(ctx, plot, mine.map(([q, v]): [number, number] => [q, v]), SERIES[2 * k], 1.5);
        for (const [q, v, e] of mine) errorDot(ctx, plot, q, v, e, SERIES[2 * k], 2.5);
      });
      line(ctx, plot.x(p), plot.top, plot.x(p), plot.top + plot.height, INK.accent, 2);
    },
    [scanTick, p, chart],
  );
  const change = (v: number) => {
    setP(v);
    put();
  };
  const drag = useDrag((px) => {
    const el = chartRef.current;
    if (el) change(clamp(Number(makePlot(el.clientWidth, el.clientHeight, [P_LO, 1], [0, 1], MARGIN).xInv(px).toFixed(3)), P_LO, 1));
  });

  const spanning = clusters.spans.some(Boolean);
  const now = fire.current;
  const largest = clusters.open ? clusters.sizes[0] / clusters.open : 0;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[360px] w-full cursor-pointer touch-pan-y sm:h-[440px]" role="img" aria-label={`A square of ${L} by ${L} sites, ${fixed(100 * p, 1)}% of them with trees, coloured by cluster. Tap to light a tree.`} onPointerUp={tap} />
        <canvas ref={chartRef} className="h-[280px] w-full cursor-ew-resize touch-pan-y sm:h-[440px]" role="img" aria-label="How long a fire lasts, or how much it burns, against the density of trees. Drag to change the density." {...drag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => light(Array.from({ length: L }, (_, x) => x))}>
            Light the top edge
          </ActionButton>
          <ActionButton onClick={put}>Put it out: show the clusters</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              put();
            }}
          >
            Another forest
          </ActionButton>
          <OptionGroup
            options={[
              { value: 12, label: 'Slow' },
              { value: 30, label: 'Medium' },
              { value: 120, label: 'Fast' },
            ]}
            value={speed}
            onValueChange={setSpeed}
            aria-label="Speed of the fire"
          />
          <OptionGroup
            options={[
              { value: 'time', label: 'How long it lasts' },
              { value: 'share', label: 'How much burns' },
            ]}
            value={chart}
            onValueChange={setChart}
            aria-label="What the chart shows"
          />
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={scanDone}>
            {scanDone ? 'Measured' : running ? 'Pause measuring' : 'Go on measuring'}
          </ActionButton>
        </div>
        <LabeledSlider label="Share of sites with a tree, p" value={p} displayValue={fixed(p, 3)} min={P_LO} max={1} step={0.001} onValueChange={change} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={clusters.sizes.length.toLocaleString('en-US')} label="clusters: trees joined edge to edge" />
          <DemoStat value={`${fixed(100 * largest, 1)}%`} label="of the trees are in the largest one" />
          <DemoStat value={spanning ? 'yes' : 'no'} label="does one cluster join top to bottom?" tone="amber" />
          <DemoStat value={now ? `${now.fire.burnt.toLocaleString('en-US')} in ${now.last} steps` : '—'} label={burning ? 'trees burnt so far' : 'trees burnt by the last fire'} tone="orange" />
        </div>
        <DemoCallout>
          {now
            ? burning
              ? 'Each step, the trees beside a burning one catch light. Far below 0.593 the fire runs out of road; far above it sweeps straight through; just at the edge it has to find its way through a maze, and burns longest.'
              : `Out after ${now.last} steps${now.last > 1.6 * L ? ', far more than the side of the square: it went by a winding road' : ''}. ${fixed((100 * now.fire.burnt) / Math.max(1, clusters.open), 1)}% of the trees burned.`
            : spanning
              ? 'The pale gold cluster reaches from top to bottom. Take away one tree in a hundred, at random, and see how much of it is left.'
              : Math.abs(p - SITE_PC) < 0.04
                ? 'Nearly. The largest clusters already run most of the way. Add one tree in a hundred and some of them join up.'
                : 'Islands only. Slide the density up: the largest cluster hardly matters until just before 0.593, and then, all at once, it is nearly everything.'}
        </DemoCallout>
        <Legend>
          <Key colour={SPANNING}>a cluster that joins top to bottom</Key>
          {SIZES.map((size, k) => (
            <Key key={size} colour={SERIES[2 * k]}>
              fires in {size} × {size}
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            critical density
          </Key>
        </Legend>
        <DemoNote>
          Each site has a tree with chance p, independently. There is no temperature and no force; this is pure counting. Trees are neighbours if their squares share an edge. Dots: the whole top row lit, averaged over {scan.current.runs[scan.current.runs.length - 1].averages.count} forests of {FORESTS}; a step is the time for fire to pass
          from a tree to its neighbour. The peak is a little above p<sub>c</sub> in squares this small. Real fires have wind, slopes and sparks. Raising p only ever adds trees to the forest in the picture.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
