'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { augment, augmentingPath, flowValue, maxFlow, reachable, type Network, type PathStep } from '@/lib/graph-theory/flow';
import type { Pt } from '@/lib/graph-theory/graph';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { BOLD, DemoCallout, INK, label, several, useSimLoop, usePositions, useStill } from '../shared/kit';

interface Works {
  name: string;
  net: Network;
  at: Pt[];
  begun: number[];
}
const works = (name: string, n: number, pipes: [number, number, number][], at: Pt[], begun?: number[]): Works => ({ name, at, begun: begun ?? pipes.map(() => 0), net: { n, source: 0, sink: n - 1, pipes: pipes.map(([from, to, capacity]) => ({ from, to, capacity })) } });
const WORKS: Record<string, Works> = {
  undo: works('A wrong turn', 4, [[0, 1, 4], [0, 2, 4], [1, 2, 4], [1, 3, 4], [2, 3, 4]], [[-0.85, 0], [0, -0.75], [0, 0.75], [0.85, 0]], [4, 0, 4, 0, 4]),
  town: works('A town', 9, [[0, 1, 7], [0, 2, 5], [0, 3, 6], [1, 4, 4], [1, 2, 2], [2, 5, 5], [3, 2, 2], [3, 6, 4], [4, 7, 5], [5, 4, 2], [5, 8, 3], [5, 6, 3], [6, 8, 6], [7, 8, 5], [4, 5, 1]], [[-0.95, 0], [-0.55, -0.72], [-0.48, 0], [-0.55, 0.75], [0, -0.72], [0.08, 0], [0.1, 0.78], [0.55, -0.6], [0.95, 0.1]]),
};
/** Three layers of three places, joined at random. */
function chance(seed: number): Works {
  const rand = makeRandom(seed);
  const pipes: [number, number, number][] = [];
  const cap = () => 1 + Math.floor(7 * rand());
  for (let a = 1; a <= 3; a++) pipes.push([0, a, cap()]);
  for (const from of [1, 4]) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (Math.abs(a - b) < 2 && (a === b || rand() < 0.65)) pipes.push([from + a, from + 3 + b, cap()]);
  for (let a = 7; a <= 9; a++) pipes.push([a, 10, cap()]);
  const at: Pt[] = [[-0.95, 0], ...[-0.48, 0.02, 0.5].flatMap((x) => [-0.75, 0, 0.75].map((y): Pt => [x, y])), [0.95, 0]];
  return works('', 11, pipes, at);
}

export function FordFulkersonDemo() {
  const [kind, setKind] = useState('undo');
  const [seed, setSeed] = useState(1);
  const [net, setNet] = useState(WORKS.undo.net);
  const [flow, setFlow] = useState<readonly number[]>(WORKS.undo.begun);
  const { at, set, move } = usePositions(WORKS.undo.at);
  const [way, setWay] = useState<readonly PathStep[]>([]);
  const [tool, setTool] = useState<'send' | 'widen' | 'move'>('send');
  const [said, setSaid] = useState('');
  const still = useStill();
  const clock = useRef(0);
  const [, draw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const value = flowValue(net, flow);
  const most = useMemo(() => maxFlow(net).value, [net]);
  const full = value === most;
  const wet = useMemo(() => reachable(net, flow), [net, flow]);
  useSimLoop((dt) => {
    clock.current += dt;
    draw((t) => (t + 1) % 1e6);
  }, !still && value > 0, box);

  const load = (w: Works, k: string) => (setKind(k), setNet(w.net), setFlow(w.begun), set(w.at), setWay([]), setSaid(''));
  const last = way[way.length - 1];
  const end = !last ? net.source : last.forward ? net.pipes[last.pipe].to : net.pipes[last.pipe].from;
  const room = (s: PathStep) => (s.forward ? net.pipes[s.pipe].capacity - flow[s.pipe] : flow[s.pipe]);
  const stops = [net.source, ...way.map((s) => (s.forward ? net.pipes[s.pipe].to : net.pipes[s.pipe].from))];
  const options = new Map<number, PathStep>();
  if (!full && tool === 'send') {
    net.pipes.forEach(({ from, to }, pipe) => {
      for (const s of [{ pipe, forward: true }, { pipe, forward: false }]) {
        const [a, b] = s.forward ? [from, to] : [to, from];
        if (a === end && room(s) > 0 && !stops.includes(b) && !options.has(b)) options.set(b, s);
      }
    });
  }
  const push = (steps: readonly PathStep[]) => {
    const amount = Math.min(...steps.map(room));
    const back = steps.filter((s) => !s.forward).length;
    setFlow(augment(flow, { steps, amount }));
    setWay([]);
    setSaid(`${several(amount, 'more unit gets', 'more units get')} through.${back ? ` In ${several(back, 'pipe', 'pipes')} the new water pushed back against the old, and ${amount} of what flowed there took another way.` : ''}`);
  };
  const tap = (v: number) => {
    if (tool !== 'send') return;
    setSaid('');
    if (v === net.source) return setWay([]);
    if (stops.includes(v)) return setWay(way.slice(0, stops.indexOf(v)));
    const s = options.get(v);
    if (!s) return;
    if (v === net.sink) push([...way, s]);
    else setWay([...way, s]);
  };
  const width = (c: number) => 3 + 2.3 * c;
  const cut = net.pipes.map(({ from, to }) => full && wet[from] && !wet[to]);
  const chosen = new Map(way.map((s) => [s.pipe, s.forward]));
  const under = ({ ctx, x, y }: Pen) => {
    ctx.lineCap = 'butt';
    net.pipes.forEach(({ from, to, capacity }, k) => {
      const [ax, ay, bx, by] = [x(at[from][0]), y(at[from][1]), x(at[to][0]), y(at[to][1])];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
      const line = (colour: string, wide: number, dash: number[] = [], offset = 0) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = wide;
        ctx.setLineDash(dash);
        ctx.lineDashOffset = offset;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      };
      const on = chosen.get(k);
      line(cut[k] ? INK.warn : on !== undefined ? INK.pick : 'rgba(148, 163, 184, 0.75)', width(capacity) + 4, capacity ? [] : [4, 6]);
      line('#111827', width(capacity));
      if (flow[k]) {
        line(cut[k] ? '#e11d48' : '#0284c7', (width(capacity) * flow[k]) / capacity);
        line('rgba(186, 230, 253, 0.55)', Math.max(1.5, (width(capacity) * flow[k]) / capacity / 2.4), [3, 17], -34 * clock.current);
      }
      // An arrowhead beside the middle says which way the pipe runs.
      const [mx, my] = [ax + 0.62 * (bx - ax), ay + 0.62 * (by - ay)];
      ctx.setLineDash([]);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx + 9 * ux, my + 9 * uy);
      ctx.lineTo(mx - 5 * ux - 6.5 * uy, my - 5 * uy + 6.5 * ux);
      ctx.lineTo(mx - 5 * ux + 6.5 * uy, my - 5 * uy - 6.5 * ux);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  };
  const over = ({ ctx, x, y }: Pen) => {
    net.pipes.forEach(({ from, to, capacity }, k) => {
      const [ax, ay, bx, by] = [x(at[from][0]), y(at[from][1]), x(at[to][0]), y(at[to][1])];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      const off = width(capacity) / 2 + 13;
      label(ctx, `${flow[k]}/${capacity}`, ax + 0.42 * (bx - ax) + (off * (by - ay)) / len, ay + 0.42 * (by - ay) - (off * (bx - ax)) / len, cut[k] ? INK.warn : flow[k] === capacity ? '#7dd3fc' : INK.text, 'center', BOLD);
    });
  };
  const cutSize = net.pipes.reduce((s, p, k) => s + (cut[k] ? p.capacity : 0), 0);
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={{ n: net.n, edges: net.pipes.map((p) => [p.from, p.to] as const) }}
          at={at}
          under={under}
          over={over}
          onVertex={tap}
          onMove={tool === 'move' ? move : undefined}
          onEdge={tool === 'widen' ? (k) => { setNet({ ...net, pipes: net.pipes.map((p, i) => (i === k ? { ...p, capacity: (p.capacity + 1) % 9 } : p)) }); setFlow(flow.map(() => 0)); setWay([]); setSaid('The pipe is changed, and the water starts again from nothing.'); } : undefined}
          node={(v) => ({
            r: v === net.source || v === net.sink ? 17 : 13,
            label: v === net.source ? 'S' : v === net.sink ? 'T' : String(v),
            fill: stops.includes(v) && way.length ? INK.pick : full ? (wet[v] ? INK.other : '#94a3b8') : v === net.source || v === net.sink ? INK.other : INK.node,
            ring: options.has(v) ? INK.pick : undefined,
          })}
          edge={() => ({ colour: 'rgba(0, 0, 0, 0)' })}
          className="h-[360px] sm:h-[500px]"
          label="A network of pipes from the spring S to the town T."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Network" value={kind} onValueChange={(k) => load(WORKS[k], k)} options={Object.entries(WORKS).map(([value, w]) => ({ value, label: w.name }))} />
          <ActionButton onClick={() => (setSeed(seed + 1), load(chance(seed), ''))}>By chance</ActionButton>
          <OptionGroup aria-label="Tool" value={tool} onValueChange={(t) => (setTool(t), setWay([]))} options={[{ value: 'send', label: 'Send water' }, { value: 'widen', label: 'Change pipes' }, { value: 'move', label: 'Move' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { const p = augmentingPath(net, flow); if (p) push(p.steps); }} disabled={full}>Find a way for more</ActionButton>
          <ActionButton onClick={() => (setFlow(flow.map(() => 0)), setWay([]), setSaid(''))} disabled={!value && !way.length}>Turn the water off</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={value} label="units flowing from S to T" />
          <DemoStat value={full ? cutSize : '?'} label="capacity of the rose pipes" tone={full ? 'rose' : undefined} />
          <DemoStat value={way.length || '—'} label="pipes in the route you are laying" />
        </div>
        <DemoCallout>
          {said && `${said} `}
          {full
            ? most ? `This is as much as can ever flow. The rose pipes are full, and together they carry ${cutSize}. Every drop from S to T must cross from the blue places to the grey ones, and these pipes are the only way over.` : 'Nothing can flow from S to T through these pipes.'
            : tool === 'widen'
              ? 'Tap a pipe to widen it. After eight units it closes.'
              : way.length
                ? options.size ? 'Go on to a place with an amber ring, until you reach T.' : 'No way on from here. Tap an earlier place to go back.'
                : `Tap the places along a route from S to T, starting with an amber ring. ${kind === 'undo' && flow[2] === 4 ? 'Here somebody has sent 4 units the wrong way, across the middle. Water can also be pushed back against a flow, which reroutes it.' : 'More can still get through.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
