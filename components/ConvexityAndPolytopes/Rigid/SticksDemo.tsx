'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { freedom, pull, rigidityMatrix, type Rod } from '@/lib/polytopes/rigid';
import { dist, reduce } from '@/lib/polytopes/vec';
import { arrow, Callout, disc, fmt, frame2, Grip, INK, Key, Legend, line, plural, Stage } from '../shared/kit';

type P2 = [number, number];
interface Frame { points: P2[]; rods: Rod[] }
const ring = (n: number, r: number, a = Math.PI / 2): P2[] => Array.from({ length: n }, (_, i) => [r * Math.cos(a + (2 * Math.PI * i) / n), r * Math.sin(a + (2 * Math.PI * i) / n)]);
const grid = (n: number, braces: [number, number][]): Frame => {
  const points = Array.from({ length: (n + 1) ** 2 }, (_, i): P2 => [((i % (n + 1)) - n / 2) * (1.7 / n), (Math.floor(i / (n + 1)) - n / 2) * (1.7 / n)]);
  const rods: Rod[] = [];
  points.forEach((_, i) => {
    if (i % (n + 1) < n) rods.push([i, i + 1]);
    if (i + n + 1 < points.length) rods.push([i, i + n + 1]);
  });
  for (const [r, c] of braces) rods.push([r * (n + 1) + c, (r + 1) * (n + 1) + c + 1]);
  return { points, rods };
};
const FRAMES: Record<string, () => Frame> = {
  square: () => ({ points: ring(4, 0.9, Math.PI / 4), rods: [[0, 1], [1, 2], [2, 3], [3, 0]] }),
  wall: () => grid(3, [[0, 0], [1, 1], [2, 2], [0, 1]]),
  prism: () => ({ points: [...ring(3, 0.95), ...ring(3, 0.38, Math.PI / 2 + 0.5)], rods: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]] }),
  trick: () => ({ points: [...ring(3, 0.95), ...ring(3, 0.38)], rods: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]] }),
};
/** Rods and joints: pull at them, add rods, and count how many ways are left to bend. */
export function SticksDemo() {
  const [name, setName] = useState('wall');
  const [frame, setFrame] = useState<Frame>(() => FRAMES.wall());
  const [mode, setMode] = useState<'pull' | 'rods'>('pull');
  const [first, setFirst] = useState<number | null>(null);
  const { points, rods } = frame;
  const { ways, spare } = useMemo(() => freedom(points, rods), [points, rods]);
  const drift = useMemo(() => {
    if (ways < 1) return null;
    // One way to start bending, with the turn and the shift of the whole frame taken out.
    const kernel = reduce(rigidityMatrix(points, rods), 1e-7).kernel;
    const n = points.length;
    const still: number[][] = [points.flatMap(() => [1, 0]), points.flatMap(() => [0, 1]), points.flatMap(([x, y]) => [-y, x])];
    const free: number[][] = [];
    const tidy = (v: number[]) => {
      let out = v.slice();
      for (const u of free) {
        const d = out.reduce((s, x, i) => s + x * u[i], 0);
        out = out.map((x, i) => x - d * u[i]);
      }
      const l = Math.hypot(...out);
      return l > 1e-6 ? out.map((x) => x / l) : null;
    };
    for (const v of still) {
      const t = tidy(v);
      if (t) free.push(t);
    }
    for (const v of kernel) {
      const t = tidy(v);
      if (!t) continue;
      const most = Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(t[2 * i], t[2 * i + 1])));
      return t.map((x) => (x * 0.3) / most);
    }
    return null;
  }, [points, rods, ways]);
  const lengths = useMemo(() => rods.map(([a, b]) => dist(points[a], points[b])), [points, rods]);
  const drag = (i: number, to: P2) => {
    const next = points.map((p) => [...p] as P2);
    const off = pull(next, rods, lengths, i, to, 240);
    if (off < 2e-3 && next.flat().every((v) => Math.abs(v) < 1.6)) setFrame({ points: next, rods });
  };
  const toggle = (a: number, b: number) => {
    const has = rods.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    setFrame({ points, rods: has ? rods.filter(([p, q]) => !((p === a && q === b) || (p === b && q === a))) : [...rods, [Math.min(a, b), Math.max(a, b)]] });
  };
  const brace = () => {
    let best: Rod | null = null;
    let size = Infinity;
    points.forEach((p, a) => points.forEach((q, b) => {
      if (b <= a || rods.some(([x, y]) => x === a && y === b) || dist(p, q) >= size) return;
      if (freedom(points, [...rods, [a, b]]).ways < ways) [best, size] = [[a, b], dist(p, q)];
    }));
    if (best) setFrame({ points, rods: [...rods, best] });
  };
  const load = (v: string) => {
    setName(v);
    setFirst(null);
    setFrame(FRAMES[v]());
  };
  const need = 2 * points.length - 3;
  const colour = ways ? INK.wrong : INK.shape;
  return (
    <DemoFrame>
      <Stage<number>
        label={`A frame of ${points.length} joints and ${rods.length} rods`}
        height={(w) => Math.min(480, Math.max(320, w * 0.62))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, 1.25);
          for (const [a, b] of rods) line(ctx, f.X(points[a][0]), f.Y(points[a][1]), f.X(points[b][0]), f.Y(points[b][1]), colour, 5);
          if (drift) points.forEach(([x, y], i) => arrow(ctx, f.X(x), f.Y(y), f.X(x + drift[2 * i]), f.Y(y + drift[2 * i + 1]), INK.answer, 2));
          points.forEach(([x, y], i) => {
            disc(ctx, f.X(x), f.Y(y), 9, i === first ? INK.answer : INK.law);
            disc(ctx, f.X(x), f.Y(y), 5, INK.background);
          });
        }}
        pointer={mode === 'rods' ? {
          start: (x, y, w, h) => {
            const f = frame2(w, h, 1.25);
            const d = points.map(([a, b]) => Math.hypot(f.X(a) - x, f.Y(b) - y));
            const i = d.indexOf(Math.min(...d));
            if (d[i] > 34) setFirst(null);
            else if (first === null) setFirst(i);
            else {
              if (i !== first) toggle(first, i);
              setFirst(null);
            }
            return null;
          },
          move: () => {},
        } : undefined}
        overlay={(w, h) => {
          if (mode === 'rods') return null;
          const f = frame2(w, h, 1.25);
          return points.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} clear colour={INK.law} name={`Joint ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(px, py) => drag(i, f.at(px, py))} onNudge={(dx, dy) => drag(i, [x + 0.03 * dx, y + 0.03 * dy])} />);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Frame" value={name} onValueChange={load} options={[{ value: 'square', label: 'Square' }, { value: 'wall', label: 'Wall with braces' }, { value: 'prism', label: 'Two triangles' }, { value: 'trick', label: 'Two triangles, lined up' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Tapping joints" value={mode} onValueChange={(m) => { setMode(m); setFirst(null); }} options={[{ value: 'pull', label: 'Pull a joint' }, { value: 'rods', label: 'Tap two joints for a rod' }]} />
          <ActionButton onClick={brace} disabled={ways < 1}>Add a rod that helps</ActionButton>
          <ActionButton onClick={() => setFrame({ points, rods: rods.slice(0, -1) })} disabled={rods.length < 2}>Take the last rod out</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.shape}>rigid</Key>
          <Key colour={INK.wrong}>not rigid</Key>
          {drift && <Key colour={INK.answer}>one way it could start to bend</Key>}
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${rods.length} of ${need}`} label="rods, and how many a rigid frame needs" />
          <DemoStat value={ways} label="ways left to start bending" alarming={ways > 0} />
          <DemoStat value={spare} label="rods that change nothing" />
        </div>
        <Callout>
          {ways > 0 && rods.length >= need
            ? `There are enough rods for a rigid frame, and still it gives. ${name === 'trick' ? 'The three rods between the triangles all point at one spot, and that lets the inner one turn a hair. It moves only at the very first instant, so pulling gets you almost nowhere: the frame is shaky, not loose.' : 'Some of them sit where nothing was moving anyway. Counting is not enough: the place matters.'}`
            : ways > 0
              ? `${plural(ways, 'way')} to bend ${ways === 1 ? 'is' : 'are'} left. Each new joint can move in two directions, and each rod in a good place takes one of them away.`
              : `Rigid. Pull as you like: it will turn and shift but not bend.${spare ? ` ${plural(spare, 'rod')} could go without harm.` : ' Take out any one rod and it bends.'}`}
        </Callout>
        <DemoNote>For {points.length} joints in the plane: 2 × {points.length} directions to move, less 3 for shifting and turning the whole frame, makes {need}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
