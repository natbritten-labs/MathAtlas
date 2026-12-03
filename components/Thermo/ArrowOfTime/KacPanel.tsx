'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { createKacRing, kacAverage, kacBalance, kacBalanceAt, kacChaos, tickKac } from '@/lib/thermo/reversal';
import { line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useRedraw } from './shared';

/** Kac's ring: deterministic, reversible, and exactly periodic, yet it seems to settle to grey. */

const SIZES = [
  { value: 12, label: '12 balls' },
  { value: 60, label: '60' },
  { value: 300, label: '300' },
  { value: 1000, label: '1000' },
];
const RINGS = [
  { value: 0, label: 'This ring only' },
  { value: 20, label: 'and 20 others, averaged' },
  { value: 200, label: 'and 200' },
];
type Rate = 'slow' | 'round';
const RATES: { value: Rate; label: string }[] = [
  { value: 'slow', label: 'Tick by tick' },
  { value: 'round', label: 'Fast' },
];
const WHITE = '#e2e8f0';
const BLACK = '#334155';

function makeSim(n: number, share: number, seed: number) {
  return { ring: createKacRing(n, share, seed), seed, course: [1] as number[], clock: 0 };
}

interface Crowd {
  rings: number;
  done: number;
  sum: Float64Array;
}

export function KacPanel() {
  const [n, setN] = useState(60);
  const [share, setShare] = useState(0.05);
  const [others, setOthers] = useState(0);
  const [rate, setRate] = useState<Rate>('round');
  const [running, setRunning] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [busy, setBusy] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(14);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(n, share, seed.current);
  const s = ref.current;
  const { ring } = s;
  const crowd = useRef<Crowd | null>(null);
  /** The other ring being counted just now. */
  const work = useRef<{ marked: Uint8Array; t: number; own: Float64Array } | null>(null);

  const recount = (size: number, rings: number) => {
    work.current = null;
    crowd.current = rings > 0 ? { rings, done: 0, sum: new Float64Array(2 * size + 1) } : null;
    setBusy(rings > 0);
    redraw();
  };
  const rebuild = (over: Partial<{ n: number; share: number; others: number }> = {}) => {
    const next = { n, share, others, ...over };
    seed.current++;
    ref.current = makeSim(next.n, next.share, seed.current);
    setDirection(1);
    setRunning(true);
    recount(next.n, next.others);
  };

  useChunkedLoop(
    (budget) => {
      const c = crowd.current;
      if (!c || c.done >= c.rings) return false;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline && c.done < c.rings) {
        const w = (work.current ??= { marked: createKacRing(n, share, 5000 + 977 * seed.current + c.done).marked, t: 0, own: new Float64Array(c.sum.length) });
        for (let k = 0; k < 20 && w.t <= 2 * n; k++, w.t++) w.own[w.t] = kacBalanceAt(w.marked, w.t);
        if (w.t > 2 * n) {
          for (let t = 0; t <= 2 * n; t++) c.sum[t] += w.own[t];
          c.done++;
          work.current = null;
        }
      }
      redraw();
      return true;
    },
    busy && visible,
    { budgetMs: 7, onDone: () => setBusy(false) },
  );

  /** Move one tick in the chosen direction; returns whether an end was reached. */
  const oneTick = (): boolean => {
    if (direction === -1 && ring.t === 0) return true;
    if (direction === 1 && ring.t >= 2 * n) return true;
    tickKac(ring, direction);
    s.course[ring.t] = kacBalance(ring);
    return direction === -1 ? ring.t === 0 : ring.t === n || ring.t === 2 * n;
  };
  const advance = (dt: number) => {
    s.clock += dt * (rate === 'slow' ? 4 : Math.max(8, n / 5));
    let guard = 0;
    while (s.clock >= 1 && guard++ < 60) {
      s.clock--;
      if (oneTick()) {
        s.clock = 0;
        setRunning(false);
        break;
      }
    }
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const goTo = (t: number) => {
    while (ring.t < t) {
      tickKac(ring);
      s.course[ring.t] = kacBalance(ring);
    }
    while (ring.t > t) tickKac(ring, -1);
    setRunning(false);
    redraw();
  };

  const balance = kacBalance(ring);
  const marks = ring.marked.reduce((a, m) => a + m, 0);

  const geometry = (w: number, h: number) => ({ cx: w / 2, cy: h / 2, r: Math.max(20, Math.min(w, h) / 2 - 26) });
  // Site i sits at angle 2πi/n, clockwise from the top.
  const spot = (g: { cx: number; cy: number; r: number }, turns: number, r: number): [number, number] => [g.cx + r * Math.sin(2 * Math.PI * turns), g.cy - r * Math.cos(2 * Math.PI * turns)];

  const ringRef = useCanvas(
    (ctx, w, h) => {
      const g = geometry(w, h);
      const size = Math.min(13, (Math.PI * g.r) / n - 0.5);
      for (let i = 0; i < n; i++) {
        if (!ring.marked[i]) continue;
        const [x0, y0] = spot(g, (i + 0.5) / n, g.r - 12);
        const [x1, y1] = spot(g, (i + 0.5) / n, g.r + 14);
        line(ctx, x0, y0, x1, y1, INK.accent, n > 200 ? 1 : 2.5);
      }
      if (size > 2) {
        for (let i = 0; i < n; i++) {
          const [x, y] = spot(g, i / n, g.r);
          disc(ctx, x, y, size, ring.black[i] ? BLACK : WHITE);
          ctx.strokeStyle = WHITE;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, size, 0, 2 * Math.PI);
          ctx.stroke();
        }
      } else {
        for (let i = 0; i < n; i++) {
          ctx.strokeStyle = ring.black[i] ? BLACK : WHITE;
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.arc(g.cx, g.cy, g.r, (2 * Math.PI * (i - 0.5)) / n - Math.PI / 2, (2 * Math.PI * (i + 0.5)) / n - Math.PI / 2 + 0.002);
          ctx.stroke();
        }
      }
      const grey = Math.round(60 + 170 * (0.5 + balance / 2));
      disc(ctx, g.cx, g.cy, 0.42 * g.r, `rgb(${grey}, ${grey}, ${grey})`);
      label(ctx, `tick ${ring.t}`, g.cx, g.cy - 0.6 * g.r, INK.text, 'center');
      label(ctx, direction === 1 ? 'clockwise ↻' : 'backwards ↺', g.cx, g.cy + 0.6 * g.r, direction === 1 ? INK.dim : INK.accent, 'center');
    },
    [tick, n, share, direction],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 2 * n], [-1.1, 1.1], { left: 50, right: 22, top: 16, bottom: 38 });
      drawAxes(ctx, plot, n === 12 ? [0, 6, 12, 18, 24] : niceTicks(0, 2 * n, 4), [-1, -0.5, 0, 0.5, 1], { xLabel: 'ticks', yLabel: 'white − black', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.x(n), plot.top, plot.x(n), plot.top + plot.height, INK.muted, 1, [3, 4]);
      const many = (f: (t: number) => number): [number, number][] => Array.from({ length: Math.min(2 * n, 600) + 1 }, (_, i) => (2 * n * i) / Math.min(2 * n, 600)).map((t) => [t, f(t)]);
      drawCurve(ctx, plot, s.course.slice(0, 2 * n + 1).map((v, t) => [t, v]), INK.measured, 1.5);
      const c = crowd.current;
      if (c && c.done > 0) drawCurve(ctx, plot, Array.from(c.sum, (v, t) => [t, v / c.done] as [number, number]), INK.other, 2.5);
      drawCurve(ctx, plot, many((t) => kacChaos(share, t)), INK.work, 2, [2, 4]);
      drawCurve(ctx, plot, many((t) => kacAverage(n, share, t)), INK.exact, 2, [7, 5]);
      disc(ctx, plot.x(ring.t), plot.y(balance), 5, INK.accent);
      label(ctx, 'N', plot.x(n), plot.top + 9, INK.dim, 'center');
    },
    [tick, n, share, others],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={ringRef}
          className="h-[290px] w-full cursor-pointer"
          role="img"
          aria-label={`A ring of ${n} balls with ${marks} marked edges, at tick ${ring.t}. ${n <= 60 ? 'Tap an edge to mark or unmark it.' : ''}`}
          onClick={(e) => {
            if (n > 60) return;
            const [x, y] = pointerPos(e);
            const g = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const turns = Math.atan2(x - g.cx, g.cy - y) / (2 * Math.PI);
            const edge = ((Math.round(turns * n - 0.5) % n) + n) % n;
            const marked = ring.marked.slice();
            marked[edge] ^= 1;
            ref.current = { ring: { n, marked, black: new Uint8Array(n), t: 0 }, seed: s.seed, course: [1], clock: 0 };
            setDirection(1);
            setRunning(true);
            redraw();
          }}
        />
        <canvas ref={chartRef} className="h-[290px] w-full" role="img" aria-label="Excess of white over black against time, with the molecular chaos guess and the exact average over rings." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => {
              oneTick();
              redraw();
            }}
            onReset={() => rebuild()}
            resetLabel="New marks"
          />
          <ActionButton
            onClick={() => {
              setDirection((d) => (d === 1 ? -1 : 1));
              setRunning(true);
            }}
          >
            Turn the ring the other way
          </ActionButton>
          <ActionButton onClick={() => goTo(0)}>Tick 0</ActionButton>
          <ActionButton onClick={() => goTo(n)}>Tick N</ActionButton>
          <ActionButton onClick={() => goTo(2 * n)}>Tick 2N</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed" />
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(value) => {
              setN(value);
              rebuild({ n: value });
            }}
            aria-label="Number of balls"
          />
          <OptionGroup
            options={RINGS}
            value={others}
            onValueChange={(value) => {
              setOthers(value);
              recount(n, value);
            }}
            aria-label="How many other rings to average"
          />
        </div>
        <LabeledSlider
          label="Chance that an edge is marked, μ"
          value={share}
          displayValue={`${fixed(share, 2)} (${marks} of ${n} on this ring)`}
          min={0}
          max={0.5}
          step={0.01}
          onValueChange={(v) => {
            setShare(v);
            rebuild({ share: v });
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${ring.t} of ${2 * n}`} label="ticks, of one full period" />
          <DemoStat value={fixed(balance, 3)} label="(white − black)/N on this ring" />
          <DemoStat value={fixed(kacChaos(share, ring.t), 3)} label="molecular chaos: (1 − 2μ)^t" tone="amber" />
          <DemoStat value={fixed(kacAverage(n, share, ring.t), 3)} label="exact average over all rings" tone="teal" />
        </div>
        <DemoCallout>
          {marks === 0
            ? 'No marked edges, so no ball ever changes colour. Mark a few.'
            : ring.t === 0
              ? 'All white. Set the ring turning, and it fades to grey.'
              : ring.t === 2 * n
                ? 'Tick 2N. Every ball has crossed every mark twice, so every colour is exactly as it began. The ring had not forgotten anything.'
                : ring.t === n
                  ? `Tick N. Every ball has crossed all ${marks} marks once, so they have all changed colour ${marks % 2 ? 'an odd' : 'an even'} number of times, and the ring is all ${balance > 0 ? 'white' : 'black'}. Press Play to go on.`
                  : ring.t < n
                    ? 'Early on the fade follows the dotted guess, which treats the marks ahead of a ball as fresh luck. That is fair until balls begin to meet marks they have met before. Any one ring strays from it; the average of many does not.'
                    : 'Past tick N each ball meets its old marks again, and every second crossing undoes a first. The guess says grey for ever; the ring is on its way home.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>this ring</Key>
          {others > 0 && <Key colour={INK.other}>average of {others} other rings with their own marks{busy ? ' (computing)' : ''}</Key>}
          <Key colour={INK.work} dashed>
            molecular chaos
          </Key>
          <Key colour={INK.exact} dashed>
            exact average over all possible marks
          </Key>
        </Legend>
        <DemoNote>
          Each tick every ball moves one site clockwise and changes colour if it crosses a marked edge (rose). Nothing is random once the marks are set. Balls and edges
          are drawn on the ring; on rings of up to 60, tap an edge to mark it (the two predictions keep to the chance on the slider). The disc in the middle is the average shade.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
