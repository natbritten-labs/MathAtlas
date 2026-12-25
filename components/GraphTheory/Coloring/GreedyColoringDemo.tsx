'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { coloursUsed, greedy } from '@/lib/graph-theory/coloring';
import { makeGraph } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, chart, clamp, cssPoint, label, letter, line, piece, several, usePositions, useCanvas } from '../shared/kit';

/** Two rows of k, each vertex joined to all in the other row except the one opposite. Two colours do. */
export const crown = (k: number): P.Drawn => ({
  graph: makeGraph(2 * k, Array.from({ length: k * k }, (_, i) => [Math.floor(i / k), k + (i % k)]).filter(([a, b]) => b - k !== a)),
  at: [...P.row(k, -0.62), ...P.row(k, 0.62)],
});
const shuffled = (n: number, rand: () => number) => {
  const o = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
};

export interface Talk { from: number; to: number }
/** Talks between 9 and 18 o'clock, in quarters of an hour from 9. */
export function programme(seed: number, n = 14): Talk[] {
  const rand = makeRandom(seed);
  return Array.from({ length: n }, () => {
    const long = 3 + Math.floor(rand() * 7);
    const from = Math.floor(rand() * (37 - long));
    return { from, to: from + long };
  });
}
export const overlaps = (talks: readonly Talk[]) => makeGraph(talks.length, talks.flatMap((s, a) => talks.flatMap((t, b) => (a < b && s.from < t.to && t.from < s.to ? [[a, b]] : []))));
/** The most talks going on at one moment. */
export const busiest = (talks: readonly Talk[]) => Math.max(...talks.map((s) => talks.filter((t) => t.from <= s.from && s.from < t.to).length));

const clock = (q: number) => `${9 + Math.floor(q / 4)}:${String((q % 4) * 15).padStart(2, '0')}`;

function Crown() {
  const [k, setK] = useState(6);
  const { graph, at: home } = useMemo(() => crown(k), [k]);
  const { at, set } = usePositions(home);
  const [order, setOrder] = useState<readonly number[]>([]);
  const [tally, setTally] = useState<readonly number[] | null>(null);
  const colour = useMemo(() => greedy(graph, order), [graph, order]);
  const size = (v: number) => (setK(v), set(crown(v).at), setOrder([]), setTally(null));
  const good = [...Array(2 * k).keys()];
  const poor = Array.from({ length: 2 * k }, (_, i) => (i % 2 ? k : 0) + Math.floor(i / 2));
  const survey = () => {
    const rand = makeRandom(7);
    const out = new Array<number>(k + 1).fill(0);
    for (let i = 0; i < 2000; i++) out[coloursUsed(greedy(graph, shuffled(2 * k, rand)))]++;
    setTally(out);
  };
  const canvas = useCanvas((ctx, w, h) => {
    if (!tally) return;
    const top = Math.max(...tally) / 2000;
    const plot = chart(ctx, w, h, { x: [1.5, k + 0.5], y: [0, top * 1.12], xName: 'colours used', yName: 'share of 2,000 random orders', xTicks: Array.from({ length: k - 1 }, (_, i) => i + 2), fmtY: (v) => `${Math.round(100 * v)}%` });
    tally.forEach((c, i) => {
      if (i < 2) return;
      ctx.fillStyle = i === 2 ? INK.node : INK.pick;
      const [x0, x1] = [plot.x(i - 0.32), plot.x(i + 0.32)];
      ctx.fillRect(x0, plot.y(c / 2000), x1 - x0, plot.y(0) - plot.y(c / 2000));
    });
  }, [tally, k]);
  const used = coloursUsed(colour);
  const all = order.length === 2 * k;
  return (
    <>
      <GraphBoard
        graph={graph}
        at={at.length === 2 * k ? at : home}
        onVertex={(v) => !order.includes(v) && setOrder([...order, v])}
        node={(v) => ({ r: 14, fill: colour[v] < 0 ? '#1e293b' : piece(colour[v]), label: colour[v] < 0 ? letter(v) : String(colour[v] + 1), ink: colour[v] < 0 ? INK.text : undefined, ring: colour[v] < 0 ? '#64748b' : order[order.length - 1] === v ? '#ffffff' : undefined, note: order.includes(v) ? `${order.indexOf(v) + 1}.` : undefined })}
        edge={(e) => (order.length && graph.edges[e].includes(order[order.length - 1]) ? { colour: '#e2e8f0', width: 2 } : { colour: INK.faint, width: 1.5 })}
        className="h-[300px] sm:h-[360px]"
        label="Two rows of vertices, each joined to the other row except the vertex opposite."
      />
      <DemoControls>
        <LabeledSlider label="Vertices in each row" value={k} displayValue={String(k)} min={3} max={8} step={1} onValueChange={size} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOrder(good)}>Row by row</ActionButton>
          <ActionButton onClick={() => setOrder(poor)}>In opposite pairs</ActionButton>
          <ActionButton onClick={() => setOrder(shuffled(2 * k, Math.random))}>Any order</ActionButton>
          <ActionButton onClick={() => setOrder([])} disabled={!order.length}>Clear</ActionButton>
          <ActionButton primary onClick={survey} disabled={!!tally}>Try two thousand orders</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${order.length} of ${2 * k}`} label="vertices taken" />
          <DemoStat value={used} label={used === 1 ? 'colour used' : 'colours used'} alarming={used > 2} />
          <DemoStat value={2} label="would be enough" />
        </div>
        {tally && <canvas ref={canvas} role="img" aria-label={`Of 2,000 random orders, ${tally[2]} needed only two colours.`} className="block h-[210px] w-full" style={{ background: INK.background }} />}
        <DemoCallout>
          {!order.length
            ? 'Tap the vertices in any order. Each gets the first colour that none of its neighbours has. Try to make the method waste as many colours as you can.'
            : !all
              ? `${letter(order[order.length - 1])} got colour ${colour[order[order.length - 1]] + 1}, the first that no neighbour had.`
              : used === 2
                ? 'Two colours. With this order the simple method does as well as possible.'
                : used === k
                  ? `${used} colours where two would do. That is the worst this method can do here, since no vertex has more than ${k - 1} neighbours.`
                  : `${used} colours in this order. Two would have been enough.`}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

function Talks() {
  const [seed, setSeed] = useState(4);
  const [talks, setTalks] = useState<readonly Talk[]>(() => programme(4));
  const [by, setBy] = useState<'start' | 'given'>('given');
  const [pick, setPick] = useState(0);
  const graph = useMemo(() => overlaps(talks), [talks]);
  const order = useMemo(() => talks.map((_, i) => i).sort((a, b) => (by === 'start' ? talks[a].from - talks[b].from || a - b : a - b)), [talks, by]);
  const room = useMemo(() => greedy(graph, order), [graph, order]);
  const rooms = coloursUsed(room);
  const least = busiest(talks);
  const seat = (w: number, h: number) => {
    const rows = Math.max(rooms, 5);
    const [left, top] = [14, 30];
    const high = (h - top - 14) / rows;
    return { x: (q: number) => left + ((w - 2 * left) * q) / 36, y: (r: number) => top + r * high, high };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { x, y, high } = seat(w, h);
    for (let q = 0; q <= 36; q += w < 420 ? 8 : 4) {
      line(ctx, x(q), 24, x(q), h - 8, INK.grid);
      label(ctx, String(9 + q / 4), clamp(x(q), 12, w - 12), 13, INK.dim, 'center');
    }
    talks.forEach((t, i) => {
      const [x0, y0] = [x(t.from) + 1, y(room[i]) + 3];
      ctx.fillStyle = piece(room[i]);
      ctx.beginPath();
      ctx.roundRect(x0, y0, x(t.to) - x0 - 1, high - 6, 6);
      ctx.fill();
      if (i === pick) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.fillStyle = '#0a0a1a';
      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter(i), (x0 + x(t.to)) / 2, y0 + (high - 6) / 2);
    });
  }, [talks, room, rooms, pick]);
  const put = (i: number, from: number) => setTalks((now) => now.map((t, j) => (j === i ? { from: clamp(from, 0, 36 - (t.to - t.from)), to: clamp(from, 0, 36 - (t.to - t.from)) + t.to - t.from } : t)));
  const drag = useSinglePointerDrag<{ i: number; grab: number; home: readonly Talk[] }>({
    onStart: (e) => {
      const el = e.currentTarget;
      const [px, py] = cssPoint(e);
      const { x, y, high } = seat(el.clientWidth, el.clientHeight);
      const i = talks.findIndex((t, k) => px >= x(t.from) - 4 && px <= x(t.to) + 4 && py >= y(room[k]) && py <= y(room[k]) + high);
      if (i < 0) return null;
      setPick(i);
      return { i, grab: px - x(talks[i].from), home: talks };
    },
    onMove: (e, s) => {
      const el = e.currentTarget;
      const { x } = seat(el.clientWidth, el.clientHeight);
      put(s.i, Math.round(((cssPoint(e)[0] - s.grab - x(0)) / (x(36) - x(0))) * 36));
    },
    onCancel: (s) => setTalks(s.home),
  });
  return (
    <>
      <canvas
        ref={canvas}
        {...drag}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label={`${talks.length} talks in ${rooms} rooms, from nine to eighteen o'clock. Up and down arrows choose a talk, left and right move it by a quarter of an hour.`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setPick((pick + (e.key === 'ArrowDown' ? 1 : talks.length - 1)) % talks.length);
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') put(pick, talks[pick].from + (e.key === 'ArrowLeft' ? -1 : 1));
          else return;
          e.preventDefault();
        }}
        className="block h-[300px] w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing sm:h-[360px]"
        style={{ background: INK.background, touchAction: 'pinch-zoom' }}
      />
      <DemoControls>
        <OptionGroup aria-label="Order" value={by} onValueChange={setBy} options={[{ value: 'given', label: 'In order of the letters' }, { value: 'start', label: 'In order of starting time' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setSeed(seed + 1), setTalks(programme(seed + 1)))}>Another day</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={rooms} label="rooms used, one row for each" alarming={rooms > least} />
          <DemoStat value={least} label="talks at the busiest moment" />
          <DemoStat value={graph.edges.length} label="pairs that overlap" />
        </div>
        <DemoCallout>
          {`Talk ${letter(pick)} runs from ${clock(talks[pick].from)} to ${clock(talks[pick].to)}. `}
          {rooms > least
            ? `This order needs ${rooms} rooms, but there are never more than ${several(least, 'talk', 'talks')} at once. Take the talks in order of starting time instead.`
            : by === 'start'
              ? 'Taken in order of starting time, the talks never need more rooms than there are talks at the busiest moment. Drag them about and check.'
              : 'By luck this order needs no more rooms than the busiest moment does. Drag a few talks and that may change.'}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

export function GreedyColoringDemo() {
  const [what, setWhat] = useState<'crown' | 'talks'>('crown');
  return (
    <DemoFrame>
      <div className="px-4 pt-4">
        <OptionGroup aria-label="Example" value={what} onValueChange={setWhat} options={[{ value: 'crown', label: 'A graph made to fool it' }, { value: 'talks', label: 'Talks and rooms' }]} />
      </div>
      <div className="mt-3">{what === 'crown' ? <Crown /> : <Talks />}</div>
    </DemoFrame>
  );
}
