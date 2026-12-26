'use client';

import { useEffect, useRef, useState } from 'react';
import { fateOfHeap, fujita, newHeap, REACH, stepHeap, type Heap } from '@/lib/pdes/limits';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, PlayButtons, Row, sci, Sliders, Stage, Stats, tens, useRunning, useSimLoop } from '../shared/kit';

/** A little above the edge between the two fates, so that the heap hesitates before it shoots up. */
const FIRST = 2.9;
type Fate = ReturnType<typeof fateOfHeap>;
/** A heap that feeds on itself while it spreads: a hair decides whether it dies out or becomes infinite. */
export function BlowUpDemo() {
  const [height, setHeight] = useState(FIRST);
  const [width, setWidth] = useState(1);
  const [p, setP] = useState(3);
  const [dim, setDim] = useState(3);
  const [running, setRunning] = useRunning();
  const [tries, setTries] = useState<{ height: number; p: number; fate: Fate }[]>([]);
  const [queue, setQueue] = useState<number[]>([]);
  const [, tick] = useState(0);
  const heap = useRef<Heap | null>(null);
  heap.current ??= newHeap(FIRST, 1);
  const peaks = useRef<[number, number][]>([[0, FIRST]]);
  const told = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const begin = (h = height, w = width) => {
    heap.current = newHeap(h, w);
    peaks.current = [[0, h]];
    told.current = false;
    tick((n) => n + 1);
  };
  const s = heap.current;
  const top = Math.max(...s.u);
  const over = s.blown || (s.time > 0.05 && top < 0.02) || s.time > 40;
  const note = (fate: Fate, h: number) => setTries((t) => [...t.filter((q) => Math.abs(q.height - h) > 1e-9 || q.p !== p), { height: h, p, fate }].slice(-160));
  useSimLoop((dt) => {
    const now = heap.current!;
    const goal = now.time + Math.min(0.02, dt) * (Math.max(...now.u) < 0.4 ? 5 : 0.2);
    const until = performance.now() + 9;
    for (let k = 0; k < 4000 && now.time < goal && !now.blown && performance.now() < until; k++) stepHeap(now, dim, p, goal - now.time);
    const peak = Math.max(...now.u);
    peaks.current.push([now.time, peak]);
    if (peaks.current.length > 1200) peaks.current = peaks.current.filter((_, i) => i % 2 === 0);
    if (!told.current && (now.blown || peak < 0.02)) {
      told.current = true;
      note(now.blown ? 'blows up' : 'dies out', height);
    }
    tick((n) => n + 1);
  }, running && !over, box);
  // One probe at a time, so that the page goes on answering.
  useEffect(() => {
    if (!queue.length) return;
    const t = setTimeout(() => {
      note(fateOfHeap(queue[0], width, dim, p), queue[0]);
      setQueue((q) => q.slice(1));
    }, 15);
    return () => clearTimeout(t);
  }, [queue]); // eslint-disable-line react-hooks/exhaustive-deps
  const reset = (f: () => void) => {
    f();
    setTries([]);
    setQueue([]);
  };
  const critical = fujita(dim);
  const here = tries.filter((t) => t.p === p);
  const dead = Math.max(0, ...here.filter((t) => t.fate === 'dies out').map((t) => t.height));
  const alive = Math.min(Infinity, ...here.filter((t) => t.fate === 'blows up').map((t) => t.height));
  const probe = () => {
    if (dead > 0 && alive < Infinity && alive > dead) setQueue(Array.from({ length: 5 }, (_, i) => dead * (alive / dead) ** ((i + 1) / 6)));
    else setQueue(Array.from({ length: 11 }, (_, i) => 0.05 * 200 ** (i / 10)));
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The heap, cut through the middle">
            <Stage label={`A heap, ${fmt(Math.min(top, 999), 2)} high`} height={() => 250} draw={(ctx, w, h) => {
              const reach = clamp(1.15 * top, Math.max(0.4, 1.15 * height), 60);
              const c = chart(ctx, w, h, { x: [-REACH / 2, REACH / 2], y: [0, reach], left: 34, right: 8, top: 10, bottom: 22, xTicks: [-4, -2, 0, 2, 4], yTicks: [0, reach > 2 ? Math.floor(reach) : 1] });
              const side = (sign: number, u: Float64Array) => Array.from(u, (v, i) => [sign * i * s.h, Math.min(v, 1e5)] as [number, number]);
              const start = newHeap(height, width).u;
              c.curve([...side(-1, start).reverse(), ...side(1, start)], INK.start, 1.4, [5, 5]);
              c.curve([...side(-1, s.u).reverse(), ...side(1, s.u)], s.blown || top > 20 ? INK.warn : INK.now, 2.8);
            }} />
          </Panel>
          <Panel title="All tries so far, at this width and dimension">
            <Stage label="Fate against starting height and power" height={() => 250} draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.04, 12], y: [1.2, 5.2], logX: true, xTicks: [0.1, 1, 10], yTicks: [2, 3, 4, 5], xName: 'height at the start', yName: 'power p' });
              ctx.fillStyle = INK.warnSoft;
              ctx.fillRect(c.left, c.Y(critical), c.right - c.left, c.bottom - c.Y(critical));
              c.level(critical, INK.warn);
              c.level(p, INK.grid, []);
              for (const t of tries) c.dot(t.height, t.p, t.fate === 'blows up' ? INK.warn : t.fate === 'dies out' ? INK.other : INK.wall, 4.5);
              c.dot(height, p, INK.start, 5.5);
            }} />
          </Panel>
        </Pair>
        <Panel title="Highest point over time">
          <Stage label="Highest point over time" height={() => 130} draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, Math.max(0.5, 1.05 * s.time)], y: [0.01, 1e6], logY: true, left: 46, right: 10, top: 8, bottom: 10, yTicks: [0.01, 1, 1e3, 1e6], yText: tens });
            c.curve(peaks.current, s.blown ? INK.warn : INK.now, 2.6);
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>start</Key>
          <Key colour={INK.warn} dot>blows up</Key>
          <Key colour={INK.other} dot>dies out</Key>
          <Key colour={INK.warnSoft} dot>in endless space, everything here blows up</Key>
        </Legend>
        <Row>
          <PlayButtons running={running && !over} onToggle={() => (over ? begin() : setRunning(!running))} onReset={() => { begin(); setRunning(true); }} resetLabel="Pile it up again" />
          <ActionButton onClick={probe} disabled={queue.length > 0}>{queue.length ? 'Trying …' : dead > 0 && alive < Infinity ? 'Narrow it down' : 'Try eleven heights'}</ActionButton>
          <OptionGroup aria-label="Dimension" options={[1, 2, 3].map((d) => ({ value: d, label: d === 1 ? 'on a line' : d === 2 ? 'on a plane' : 'in space' }))} value={dim} onValueChange={(d) => reset(() => { setDim(d); begin(); })} />
        </Row>
        <Sliders>
          <LabeledSlider label="Height at the start" value={height} min={0.05} max={10} step={0.01} displayValue={fmt(height, 2)} onValueChange={(v) => { setHeight(v); begin(v); }} />
          <LabeledSlider label="Width" value={width} min={0.4} max={2.5} step={0.1} displayValue={fmt(width, 1)} onValueChange={(v) => reset(() => { setWidth(v); begin(height, v); })} />
          <LabeledSlider label="Power p" value={p} min={1.4} max={5} step={0.1} displayValue={fmt(p, 1)} onValueChange={(v) => { setP(v); setQueue([]); begin(); }} />
        </Sliders>
        <Stats>
          <DemoStat value={top > 1e4 ? sci(top, 0) : fmt(top, 2)} label="highest point now" alarming={s.blown} />
          <DemoStat value={s.time > 0 && s.time < 1e-3 ? sci(s.time, 1) : fmt(s.time, 4)} label={s.blown ? 'time at which it ran away' : 'time'} />
          <DemoStat value={alive > dead && alive < Infinity && dead > 0 ? `${fmt(dead, 3)} to ${fmt(alive, 3)}` : 'not known yet'} label="the edge between the two fates" />
        </Stats>
        <Callout tone={s.blown ? 'rose' : undefined}>
          {s.blown
            ? `The equation has no solution beyond time ${s.time < 1e-3 ? sci(s.time, 1) : fmt(s.time, s.time < 0.1 ? 4 : 3)} or so. It is not the computer’s fault: the height itself tends to infinity at that moment, and the last stretch takes hardly any time at all.`
            : over
              ? 'Spreading has won: the heap became too flat to feed itself. A little higher at the start, and it might have gone the other way.'
              : p <= critical + 1e-9
                ? `With p no more than ${fmt(critical, 2)}, Fujita’s theorem says that no heap in endless space can escape, however small. In this room, whose walls are at 0, small ones still die.`
                : 'Growth pulls the tip up and spreading pulls it down. Find a height at which you cannot tell for a long time who will win.'}
        </Callout>
        <DemoNote>u<sub>t</sub> = Δu + u<sup>p</sup> for a round heap in a ball of radius {REACH} with u = 0 at its wall. “Blows up” means passing a million, with steps that shorten as the heap grows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
