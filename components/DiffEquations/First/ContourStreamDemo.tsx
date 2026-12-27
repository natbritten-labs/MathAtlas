'use client';

import { useMemo, useRef, useState } from 'react';
import { pathFrom, readPlanar, zeroLines, type Box, type Law2 } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, arrow, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, KeepPair, Key, layout, Legend, line, picture, paste, PlayButtons, Row, Stage, Stats, TextField, ToggleButton, useRunning, useSimLoop, type Axes } from '../shared/kit';

const HALF = 3;
const VIEW: Box = { x0: -HALF, x1: HALF, y0: -HALF, y1: HALF };
const AXES: Axes = { x: [-HALF, HALF], y: [-HALF, HALF], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], xName: 'x', yName: 'y', left: 28, right: 10, top: 22, bottom: 34 };
const PRESETS = [
  { name: 'Two hills', F: '2*exp(-(x-1)^2-y^2) + 3*exp(-(x+1)^2/2-(y-1/2)^2)', at: [0.2, -0.9] },
  { name: 'Mountain pass', F: 'x^2/2 - y^2/2', at: [1.2, 0.7] },
  { name: 'A swing’s energy', F: 'y^2/2 - cos(x)', at: [1.8, 0] },
  { name: 'Egg box', F: 'sin(2*x)*sin(2*y)', at: [0.4, 0.4] },
] as const;
/** An exact equation is a landscape: solutions are its contour lines, and the paths of water cross them at right angles. */
export function ContourStreamDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState<string>(PRESETS[0].F);
  const [at, setAt] = useState<[number, number]>([PRESETS[0].at[0], PRESETS[0].at[1]]);
  const [water, setWater] = useState(true);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1700);
  useSimLoop(() => tick((v) => (v + 1) % 1e6), running, box);
  const read = useMemo(() => readPlanar(text, '0'), [text]);
  const last = useRef(read.value!);
  if (read.value) last.current = read.value;
  const land = last.current;
  const F = useMemo(() => (x: number, y: number) => land.law(x, y)[0], [land]);
  const along: Law2 = useMemo(() => (x, y) => { const [a, b] = land.slopes(x, y); return [b, -a]; }, [land]);
  const down: Law2 = useMemo(() => (x, y) => { const [a, b] = land.slopes(x, y); return [-a, -b]; }, [land]);
  const up: Law2 = useMemo(() => (x, y) => { const [a, b] = land.slopes(x, y); return [a, b]; }, [land]);
  const heights = useMemo(() => {
    const v: number[] = [];
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) v.push(F(-HALF + (i + 0.5) * 0.15, -HALF + (j + 0.5) * 0.15));
    const s = v.filter(Number.isFinite).sort((a, b) => a - b);
    return { lo: s[Math.floor(s.length * 0.02)] ?? 0, hi: s[Math.floor(s.length * 0.98)] ?? 1 };
  }, [F]);
  const span = Math.max(1e-9, heights.hi - heights.lo);
  const map = useMemo(() => picture(150, 150, (d) => {
    for (let j = 0; j < 150; j++) for (let i = 0; i < 150; i++) {
      const q = clamp((F(-HALF + ((i + 0.5) / 150) * 2 * HALF, HALF - ((j + 0.5) / 150) * 2 * HALF) - heights.lo) / span, 0, 1);
      const k = 4 * (150 * j + i);
      d[k] = 12 + 70 * q;
      d[k + 1] = 18 + 62 * q;
      d[k + 2] = 44 + 50 * q;
      d[k + 3] = Number.isFinite(q) ? 255 : 0;
    }
  }), [F, heights.lo, span]);
  const lines = useMemo(() => Array.from({ length: 11 }, (_, i) => zeroLines((x, y) => F(x, y) - (heights.lo + ((i + 0.5) / 11) * span), VIEW, 70, 70)).flat(), [F, heights.lo, span]);
  const [x, y] = at;
  const here = F(x, y);
  const [M, N] = land.slopes(x, y);
  const mine = useMemo(() => zeroLines((a, b) => F(a, b) - here, VIEW, 160, 160), [F, here]);
  const wide = { x0: -HALF, x1: HALF, y0: -HALF, y1: HALF };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stream = useMemo(() => [pathFrom(down, x, y, 60, wide, 4000), pathFrom(up, x, y, 60, wide, 4000)], [down, up, x, y]);
  const flat = Math.hypot(M, N) < 0.01 * span;
  const set = (a: number, b: number) => setAt([clamp(a, -HALF, HALF), clamp(b, -HALF, HALF)]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Map of a landscape with contour lines, the one through your point, and the path of water"
          height={(w) => Math.min(w - 38 + 56, 540)}
          pointer={{ start: (px, py, w, h) => { const p = layout(w, h, AXES); set(p.atX(px), p.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const p = layout(w, h, AXES); set(p.atX(px), p.atY(py)); } }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, AXES);
            paste(ctx, map, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
            c.inside(() => lines.forEach(([a, b, p, q]) => line(ctx, c.X(a), c.Y(b), c.X(p), c.Y(q), 'rgba(203, 213, 225, 0.28)', 1)));
            flow.current!.show(`${text}|${w}`, along, VIEW);
            flow.current!.draw(ctx, c, along, VIEW, running);
            c.inside(() => mine.forEach(([a, b, p, q]) => line(ctx, c.X(a), c.Y(b), c.X(p), c.Y(q), INK.path, 3)));
            if (water) stream.forEach((s) => c.curve(s, INK.other, 2.4, [6, 4]));
            c.inside(() => {
              const k = 34 / Math.max(1e-9, Math.hypot(M, N));
              if (!flat) arrow(ctx, c.X(x), c.Y(y), c.X(x) + k * M, c.Y(y) - k * N, INK.exact, 2, 8);
            });
          }}
          overlay={(w, h) => {
            const p = layout(w, h, AXES);
            return <Grip x={p.X(x)} y={p.Y(y)} colour={INK.start} name="Your point" value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(a, b) => set(p.atX(a), p.atY(b))} onNudge={(a, b) => set(x + 0.06 * a, y + 0.06 * b)} />;
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>solution through your point</Key>
          {water && <Key colour={INK.other} dashed>path of water</Key>}
          <Key colour={INK.exact}>steepest way up</Key>
        </Legend>
        <Row>{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setText(p.F); setAt([p.at[0], p.at[1]]); }}>{p.name}</ActionButton>)}</Row>
        <TextField label="Height F(x, y)" value={text} onChange={setText} problem={read.error} max={80} mono />
        <KeepPair name="point" x={[-HALF, HALF]} y={[-HALF, HALF]} value={at} onRestore={setAt} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={water} onPressedChange={setWater}>Show the water</ToggleButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={fmt(here, 3)} label="height here, the same all along the cyan line" />
          <DemoStat value={fmt(M, 2)} label="M, slope of the ground along x" />
          <DemoStat value={fmt(N, 2)} label="N, slope of the ground along y" />
          <DemoStat value={flat ? '—' : Math.abs(N) < 1e-6 ? 'upright' : fmt(-M / N, 2)} label="slope of the solution, −M/N" />
        </Stats>
        <Callout>
          {read.error !== null
            ? 'This height cannot be read yet. The map shows the last one that could.'
            : flat
              ? 'The ground is nearly flat here: a top, a pit or a pass. At such a point the equation gives no direction, and several contour lines may meet.'
              : `Walk from here without going up or down. The rule for that is M dx + N dy = 0, with M = ${fmt(M, 2)} and N = ${fmt(N, 2)}. So the solution is the contour line of height ${fmt(here, 2)}. Water crosses all contour lines at right angles, and it solves another equation: N dx − M dy = 0.`}
        </Callout>
        <DemoNote>The specks run along the contour lines. The cyan line shows every piece of ground at this height, so it may have parts that your point cannot reach. Partial derivatives are worked out from your formula, not estimated.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
