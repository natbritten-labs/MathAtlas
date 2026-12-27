'use client';

import { useMemo, useRef, useState } from 'react';
import { toggle } from '@/lib/diff-equations/flows';
import { restPoints, step2, type Box, type M2 } from '@/lib/diff-equations/plane';
import { lottery } from '@/lib/diff-equations/solve';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, pieces, PlayButtons, restMark, RestKeys, Row, Stage, Stats, trace, useRunning, useSimLoop, type Points } from '../shared/kit';

const H = 0.01;
const SPAN = 40;
const PULSE = 6;
interface Cell {
  x: number;
  y: number;
  t: number;
  /** Until when a chemical is present that disarms the red protein (a) or the green one (b). */
  a: number;
  b: number;
  log: [number, number, number][];
}
const go = (c: Cell, a: number, n: number) => {
  [c.x, c.y] = step2(toggle(a, n, c.t < c.b ? 20 : 0, c.t < c.a ? 20 : 0), c.x, c.y, H);
  c.t += H;
  if (Math.round(c.t / H) % 10 === 0) c.log.push([c.t, c.x, c.y]);
  if (c.log.length > SPAN / H / 10) c.log.shift();
};
const fresh = (): Cell => {
  const c: Cell = { x: 0.2, y: 3.9, t: 0, a: -1, b: -1, log: [] };
  for (let i = 0; i < 42 / H; i++) {
    if (i === 24 / H) c.a = c.t + PULSE;
    go(c, 4, 2.5);
  }
  return c;
};
/** Two genes that hold each other down: a switch that remembers its last push. */
export function GeneSwitchDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [a, setA] = useState(4);
  const [n, setN] = useState(2.5);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1000);
  const cell = useRef<Cell | null>(null);
  cell.current ??= fresh();
  const c0 = cell.current;
  useSimLoop((dt) => {
    pieces(rest, dt * 2.4, H, () => go(c0, a, n), 40);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const top = Math.max(2, a * 1.12);
  const VIEW: Box = useMemo(() => ({ x0: 0, x1: top, y0: 0, y1: top }), [top]);
  const [da, db] = [c0.t < c0.b ? 20 : 0, c0.t < c0.a ? 20 : 0];
  const law = useMemo(() => toggle(a, n, da, db), [a, n, da, db]);
  const rests = useMemo(() => {
    const slopes = (x: number, y: number): M2 => {
      const g = (v: number, off: number) => { const k = 1 + off; const s = (Math.max(1e-9, v) / k) ** n; return (-a * n * s) / Math.max(1e-9, v) / (1 + s) ** 2; };
      return [-1, g(y, db), g(x, da), -1];
    };
    return restPoints({ law, slopes }, { x0: 0, x1: a * 1.05, y0: 0, y1: a * 1.05 }, 26).points;
  }, [law, a, n, da, db]);
  const two = rests.filter((r) => r.kind === 'sink' || r.kind === 'spiral sink').length > 1;
  const ticks = [0, 1, 2, 3, 4, 5, 6].map((k) => k * (top > 7 ? 2 : 1)).filter((v) => v < top);
  const busy = da > 0 || db > 0;
  const on = c0.x > c0.y ? 'green' : 'red';
  const share = c0.x / Math.max(1e-9, c0.x + c0.y);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Amounts of the two proteins">
            <Stage
              label="Phase plane of the two proteins with the curves on which each stands still"
              height={(w) => clamp(w * 0.9, 300, 390)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, top], y: [0, top], xTicks: ticks, yTicks: ticks, xName: 'green protein', yName: 'red protein', left: 28, bottom: 36 });
                flow.current!.show(`${a}|${n}|${da}|${db}|${w}`, law, VIEW);
                flow.current!.draw(ctx, c, law, VIEW, running);
                c.curve(trace((y) => a / (1 + (y / (1 + db)) ** n), 0, top, 240).map(([y, x]) => [x, y] as [number, number]), INK.good, 2, [7, 5]);
                c.curve(trace((x) => a / (1 + (x / (1 + da)) ** n), 0, top, 240), INK.warn, 2, [7, 5]);
                c.curve(c0.log.slice(-160).map(([, x, y]) => [x, y] as const), INK.path, 2.4);
                c.inside(() => rests.forEach((r) => restMark(ctx, c.X(r.x), c.Y(r.y), r.kind, 6.5)));
                c.dot(c0.x, c0.y, INK.start, 6.5);
              }}
            />
          </Panel>
          <Panel title="The colony, and its last hours">
            <Stage
              label={`A colony of bacteria, glowing ${on}`}
              height={() => 110}
              draw={(ctx, w, h) => {
                const r = lottery(5);
                for (let i = 0; i < 60; i++) {
                  const [x, y, t] = [12 + r() * (w - 24), 12 + r() * (h - 24), r() * Math.PI];
                  const s = clamp(share + 0.12 * (r() - 0.5), 0, 1);
                  ctx.strokeStyle = `rgb(${Math.round(251 - 177 * s)}, ${Math.round(80 + 142 * s)}, ${Math.round(110 + 18 * s)})`;
                  ctx.lineWidth = 7;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(x - 7 * Math.cos(t), y - 7 * Math.sin(t));
                  ctx.lineTo(x + 7 * Math.cos(t), y + 7 * Math.sin(t));
                  ctx.stroke();
                }
                if (busy) for (let i = 0; i < 90; i++) disc(ctx, r() * w, r() * h, 1.4, INK.start);
                ctx.lineCap = 'butt';
              }}
            />
            <Stage
              label="Both proteins through time"
              height={(w) => clamp(w * 0.9, 300, 390) - 110}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-SPAN, 0], y: [0, top], xTicks: [-40, -30, -20, -10, 0], yTicks: ticks, xText: (v) => (v ? String(v) : 'now'), xName: 'time', yName: 'amount', left: 28, bottom: 34 });
                for (const until of [c0.a, c0.b]) if (until > 0) c.inside(() => {
                  ctx.fillStyle = INK.startSoft;
                  ctx.fillRect(c.X(until - PULSE - c0.t), c.top, c.X(Math.min(0, until - c0.t)) - c.X(until - PULSE - c0.t), c.bottom - c.top);
                });
                c.curve(c0.log.map(([t, x]) => [t - c0.t, x]) as Points, INK.good, 2.5);
                c.curve(c0.log.map(([t, , y]) => [t - c0.t, y]) as Points, INK.warn, 2.5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.good} dashed>green stands still</Key>
          <Key colour={INK.warn} dashed>red stands still</Key>
          <Key colour={INK.path}>path of the cell</Key>
          <Key colour={INK.start}>chemical present</Key>
          <RestKeys centre={false} />
        </Legend>
        <Row>
          <ActionButton primary onClick={() => { c0.a = c0.t + PULSE; c0.b = -1; setRunning(true); }}>Pulse for green</ActionButton>
          <ActionButton primary onClick={() => { c0.b = c0.t + PULSE; c0.a = -1; setRunning(true); }}>Pulse for red</ActionButton>
        </Row>
        <LabeledSlider label="Strength of both genes" value={a} min={1} max={8} step={0.1} displayValue={fmt(a, 1)} onValueChange={setA} />
        <LabeledSlider label="Teamwork: how sharply a protein blocks" value={n} min={1} max={4} step={0.1} displayValue={fmt(n, 1)} onValueChange={setN} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { cell.current = fresh(); setA(4); setN(2.5); tick((v) => v + 1); }} />
        <Stats>
          <DemoStat value={fmt(c0.x, 2)} label="green protein now" />
          <DemoStat value={fmt(c0.y, 2)} label="red protein now" />
          <DemoStat value={busy ? 'forced' : two ? 'two' : 'one'} label="states in which the cell can stay" />
        </Stats>
        <Callout>
          {busy
            ? 'The chemical disarms one protein, and the curves have moved. Only one point of rest that draws paths in is left, and the cell runs towards it. Wait until the chemical is gone.'
            : two
              ? `Two curves, three crossings: two states that last and a saddle between them. The cell now glows ${on} and will stay so. It remembers the last pulse although nothing of the chemical is left.`
              : 'Now the two curves cross only once. Whatever you do to the cell, it comes back to the same mixture. To remember, it needs stronger genes or sharper blocking.'}
        </Callout>
        <DemoNote>x′ = a/(1 + y<sup>n</sup>) − x, y′ = a/(1 + x<sup>n</sup>) − y. Timothy Gardner, Charles Cantor and James Collins built such a switch into E. coli bacteria in 2000. A chemical flipped it one way and a chemical or warmth the other way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
