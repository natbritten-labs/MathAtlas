'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { hullSteps, type HullMethod, type P2 } from '@/lib/polytopes/flat';
import { cloudPoint, CLOUDS, type Cloud } from '@/lib/polytopes/many';
import { random } from '@/lib/polytopes/vec';
import { pasteSpecks } from '@/components/Chaos/shared/kit';
import { Callout, disc, frame2, INK, Key, LabeledSlider, Legend, PlayButtons, polyline, Stage, useSimLoop } from '../shared/kit';

const METHODS: { value: HullMethod; label: string; says: string }[] = [
  { value: 'wrap', label: 'Wrap a string', says: 'From each corner, look at every point and turn as little as possible. Few corners make it quick, many make it slow.' },
  { value: 'scan', label: 'Sweep across', says: 'Sort the points from one side to the other, then take them in turn. Whenever the chain bends the wrong way, throw the last corner out.' },
  { value: 'quick', label: 'Throw most away', says: 'Find the farthest point beyond a side. Everything in the triangle it makes can be forgotten at once.' },
];
const SIZES = [30, 100, 300, 1000, 3000, 10000];
/** Thousands of points and three ways to find the string round them. */
export function ThrowPointsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [cloud, setCloud] = useState<Cloud>('normal');
  const [size, setSize] = useState(2);
  const [seed, setSeed] = useState(1);
  const [method, setMethod] = useState<HullMethod>('quick');
  const [own, setOwn] = useState<P2[]>([]);
  const [at, setAt] = useState(4);
  const [running, setRunning] = useState(false);
  const pts = useMemo(() => {
    const rnd = random(seed * 101 + size);
    return [...Array.from({ length: SIZES[size] }, () => cloudPoint(cloud, rnd)), ...own];
  }, [cloud, size, seed, own]);
  const runs = useMemo(() => METHODS.map((m) => {
    const f = hullSteps(pts, m.value);
    return { value: m.value, frames: f, tests: f[f.length - 1].tests };
  }), [pts]);
  const { frames } = runs.find((r) => r.value === method)!;
  const k = Math.min(at, frames.length - 1);
  const now = frames[k];
  const done = k === frames.length - 1;
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt * Math.max(5, frames.length / 7);
    const n = Math.floor(clock.current);
    clock.current -= n;
    if (n) setAt((a) => Math.min(frames.length - 1, a + n));
    if (at >= frames.length - 1) setRunning(false);
  }, running, box);
  const again = () => {
    setAt(0);
    setRunning(true);
  };
  const corners = frames[frames.length - 1].chain.length;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<true>
          label={`${pts.length} points and the chain round them`}
          height={(w) => Math.min(480, Math.max(320, w * 0.64))}
          draw={(ctx, w, h) => {
            const f = frame2(w, h, 1.12);
            const gone = new Set(now.out);
            const big = pts.length > 2000 ? 1.4 : pts.length > 400 ? 2 : 3.2;
            pasteSpecks(ctx, w, h, (put) => pts.forEach(([x, y], i) => put(f.X(x), f.Y(y), gone.has(i) ? [100, 116, 139] : [251, 113, 133], gone.has(i) ? 150 : 255, big)));
            const c = now.chain.map((i): [number, number] => [f.X(pts[i][0]), f.Y(pts[i][1])]);
            const closed = done || method === 'quick';
            polyline(ctx, closed && c.length > 2 ? [...c, c[0]] : c, INK.answer, 2.4);
            c.forEach((p) => disc(ctx, ...p, 3.6, INK.answer));
            if (now.asking !== null) {
              const p = pts[now.asking];
              disc(ctx, f.X(p[0]), f.Y(p[1]), 6, INK.law);
              disc(ctx, f.X(p[0]), f.Y(p[1]), 3, INK.background);
            }
          }}
          pointer={{
            start: (x, y, w, h) => {
              const [a, b] = frame2(w, h, 1.12).at(x, y);
              setOwn([...own.slice(-40), [a, b]]);
              setAt(1e9);
              return null;
            },
            move: () => {},
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Method" value={method} onValueChange={(m) => { setMethod(m); setAt(0); setRunning(true); }} options={METHODS} />
        <OptionGroup aria-label="Cloud" value={cloud} onValueChange={(c) => { setCloud(c); setOwn([]); setAt(1e9); }} options={CLOUDS.map((c) => ({ value: c.id, label: c.name }))} />
        <LabeledSlider label="Points thrown" value={size} min={0} max={SIZES.length - 1} displayValue={SIZES[size].toLocaleString('en-US')} onValueChange={(v) => { setSize(v); setAt(1e9); }} />
        <LabeledSlider label="Step" value={k} min={0} max={frames.length - 1} displayValue={`${k} of ${frames.length - 1}`} onValueChange={(v) => { setRunning(false); setAt(v); }} />
        <PlayButtons running={running} onToggle={() => (running ? setRunning(false) : done ? again() : setRunning(true))}>
          <ActionButton onClick={() => { setSeed((s) => (s % 999) + 1); setOwn([]); setAt(0); setRunning(true); }}>Throw again</ActionButton>
        </PlayButtons>
        <Legend>
          <Key colour={INK.answer}>the string so far</Key>
          <Key colour={INK.shape} dot>still in question</Key>
          <Key colour="#64748b" dot>known to be inside</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          {runs.map((r) => <DemoStat key={r.value} value={r.tests.toLocaleString('en-US')} label={`tests: ${METHODS.find((m) => m.value === r.value)!.label.toLowerCase()}`} />)}
        </div>
        <Callout>
          {done
            ? `${METHODS.find((m) => m.value === method)!.says} All three find the same ${corners} corners among ${pts.length.toLocaleString('en-US')} points.`
            : now.text}
        </Callout>
        <DemoNote>A test asks one thing: do three points turn to the left or to the right? Sorting and measuring distances are not counted. Tap the picture to add points of your own.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
