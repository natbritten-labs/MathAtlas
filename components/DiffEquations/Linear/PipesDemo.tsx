'use client';

import { useMemo, useRef, useState } from 'react';
import { symmetricEigen } from '@/lib/diff-equations/shake';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, Legend, line, OptionGroup, Pair, Panel, PlayButtons, Row, Stage, Stats, useRunning, useSimLoop, type Points } from '../shared/kit';

/** Places of the six tanks, as shares of the picture. */
const AT: [number, number][] = [[0.17, 0.25], [0.17, 0.75], [0.42, 0.5], [0.62, 0.5], [0.85, 0.25], [0.85, 0.75]];
const N = AT.length;
type Pipe = readonly [number, number];
const SHAPES: { name: string; pipes: Pipe[] }[] = [
  { name: 'Two rooms and a corridor', pipes: [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5]] },
  { name: 'A ring', pipes: [[0, 1], [1, 2], [2, 3], [3, 5], [4, 5], [0, 4]] },
  { name: 'A star', pipes: [[0, 2], [1, 2], [2, 3], [2, 4], [2, 5]] },
  { name: 'All with all', pipes: AT.flatMap((_, i) => AT.map((__, j) => [i, j] as Pipe)).filter(([i, j]) => i < j) },
];
const TINT = ['#22d3ee', '#4ade80', '#fbbf24', '#fb7185', '#c084fc', '#818cf8'];
const FIRST = [100, 60, 10, 0, 0, 0];
/** Salt spreading through tanks joined by pipes: a linear system whose matrix the reader builds. */
export function PipesDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [pipes, setPipes] = useState<Pipe[]>(SHAPES[0].pipes);
  const [start, setStart] = useState(FIRST);
  const [t, setT] = useState(1.5);
  const [tool, setTool] = useState<'pipe' | 'salt'>('pipe');
  const [picked, setPicked] = useState<number | null>(null);
  const [running, setRunning] = useRunning();
  const T = 14;
  useSimLoop((dt) => setT((s) => Math.min(T, s + dt * 0.8)), running && t < T, box);
  const { values, vectors } = useMemo(() => {
    const m = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    for (const [i, j] of pipes) {
      m[i][i]--;
      m[j][j]--;
      m[i][j]++;
      m[j][i]++;
    }
    return symmetricEigen(m.map((r) => r.map((v) => v * 0.5)));
  }, [pipes]);
  // Slowest first: 0 for every separate group of tanks, then the rates of evening out.
  const rates = values.map((v) => -v).sort((a, b) => a - b).map((v) => (Math.abs(v) < 1e-9 ? 0 : v));
  const groups = rates.filter((v) => v === 0).length;
  const parts = useMemo(() => vectors.map((v) => v.reduce((s, x, i) => s + x * start[i], 0)), [vectors, start]);
  const level = (i: number, s: number) => parts.reduce((sum, p, k) => sum + p * vectors[k][i] * Math.exp(values[k] * s), 0);
  const now = AT.map((_, i) => level(i, t));
  const slow = rates[groups] ?? 0;
  const has = (i: number, j: number) => pipes.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
  // A new pipe or more salt begins a new story from the present state.
  const from = () => {
    setStart(now);
    setT(0);
  };
  const flip = (i: number, j: number) => {
    from();
    setPipes(has(i, j) ? pipes.filter(([a, b]) => !((a === i && b === j) || (a === j && b === i))) : [...pipes, [i, j]]);
  };
  const tap = (i: number) => {
    if (tool === 'salt') {
      setStart(now.map((v, k) => (k === i ? Math.min(200, v + 60) : v)));
      setT(0);
    } else if (picked === null) setPicked(i);
    else {
      if (picked !== i) flip(picked, i);
      setPicked(null);
    }
  };
  const shade = (v: number) => `rgba(34, 211, 238, ${0.06 + 0.84 * clamp(v / 100, 0, 1)})`;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={tool === 'pipe' ? 'Tap two tanks to lay a pipe between them, or to take it away' : 'Tap a tank to pour in salt'}>
            <Stage
              label="Six tanks of water joined by pipes"
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                for (const [i, j] of pipes) {
                  const [a, b] = [AT[i], AT[j]];
                  line(ctx, a[0] * w, a[1] * h, b[0] * w, b[1] * h, '#334155', 9);
                  // Specks run from the saltier to the fresher tank, faster where the difference is greater.
                  const d = now[i] - now[j];
                  const go = Math.min(1, Math.abs(d) / 40);
                  if (go > 0.02) for (let k = 0; k < 4; k++) {
                    const s = (k / 4 + t * 0.5 * Math.sign(d) * (0.3 + go) + 40) % 1;
                    disc(ctx, (a[0] + s * (b[0] - a[0])) * w, (a[1] + s * (b[1] - a[1])) * h, 1 + 2 * go, INK.path);
                  }
                }
              }}
              overlay={(w, h) => AT.map(([x, y], i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => tap(i)}
                  aria-label={`Tank ${i + 1}, ${fmt(now[i], 0)} grams per litre`}
                  className="absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 font-mono text-sm text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{ left: x * w, top: y * h, borderColor: TINT[i], boxShadow: picked === i ? '0 0 0 4px #f8fafc' : undefined, background: `linear-gradient(${shade(now[i])}, ${shade(now[i])}), #0a0a1a`, textShadow: '0 0 4px #000, 0 0 4px #000' }}
                >
                  {fmt(now[i], 0)}
                </button>
              ))}
            />
          </Panel>
          <Panel title="Salt in each tank through time">
            <Stage
              label="Six curves of concentration drawing together"
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, T], y: [0, 105], xTicks: [0, 4, 8, 12], yTicks: [0, 25, 50, 75, 100], xName: 'minutes', yName: 'grams per litre' });
                AT.forEach((_, i) => c.curve(Array.from({ length: 90 }, (__, k) => [(k * T) / 89, level(i, (k * T) / 89)]) as Points, TINT[i], 2));
                c.upright(t, INK.exact, [4, 4]);
                if (t >= T) label(ctx, 'time is up', c.right - 6, c.top + 10, INK.dim, 'right', BOLD);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path} dot>filling: how salty</Key>
          <span>The rim of a tank has the colour of its curve.</span>
        </Legend>
        <Row>
          <OptionGroup aria-label="What a tap does" options={[{ value: 'pipe', label: 'Lay pipes' }, { value: 'salt', label: 'Pour salt' }]} value={tool} onValueChange={(v) => { setTool(v); setPicked(null); }} />
          {SHAPES.map((s) => <ActionButton key={s.name} onClick={() => { setPipes(s.pipes); setStart(FIRST); setT(0); setPicked(null); }}>{s.name}</ActionButton>)}
        </Row>
        <PlayButtons running={running && t < T} onToggle={() => { if (t >= T) setT(0); setRunning(t >= T || !running); }} onReset={() => { setStart(FIRST); setT(0); }} resetLabel="Salt as at first" />
        <Stats>
          <DemoStat value={slow ? `${fmt(Math.LN2 / slow, 1)} min` : '—'} label="half-life of the slowest pattern" />
          <DemoStat value={rates.map((r) => fmt(r, 2)).join(' ')} label="decay rate of each of the six patterns, per minute" className="col-span-2 sm:col-span-3" />
        </Stats>
        <Callout>
          {groups > 1
            ? `The tanks fall into ${groups} separate groups. One rate is zero for each of them, because the salt in a group has nowhere else to go. Between the groups nothing will ever even out.`
            : `Everything ends at the same strength, ${fmt(start.reduce((a, b) => a + b, 0) / N, 0)} grams per litre. How soon is decided by the slowest pattern, with a half-life of ${fmt(Math.LN2 / slow, 1)} minutes. ${slow < 0.3 ? 'There is a bottleneck: one well-placed pipe helps more than several others.' : slow > 1.2 ? 'With so many pipes there is no bottleneck left.' : 'Try to halve it by moving a single pipe.'}`}
        </Callout>
        <DemoNote>Every tank holds the same amount of water. Through each pipe salt passes at half the difference of the two strengths per minute. So c′ = A c with a symmetric matrix A, and the curves are sums of six exponentials.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
