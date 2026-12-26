'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { stepBounds, stepsBetween, wayBetween } from '@/lib/polytopes/puzzles';
import { meshFromWalls, type Mesh } from '@/lib/polytopes/solids';
import { add, direction, norm, random, scale, unit } from '@/lib/polytopes/vec';
import { Callout, chart, INK, Key, LabeledSlider, Legend, Pair, Panel, plural, Stage, useSlices } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

type Dirs = number[][];
/** Flat walls that all touch the unit ball. Null when they do not close up, or run far away. */
const build = (dirs: Dirs): Mesh | null => {
  const m = meshFromWalls(dirs.map((normal) => ({ normal, offset: 1 })));
  return m && m.faces.length === dirs.length && Math.max(...m.points.map(norm)) < 4.5 ? m : null;
};
/** Directions spread evenly and then shaken, as walls thrown quite at random hardly ever close up tightly. */
const throwDirs = (n: number, rnd: () => number): Dirs => {
  for (let loose = 0.9; ; loose *= 0.9) {
    const turn = 2 * Math.PI * rnd();
    const dirs = Array.from({ length: n }, (_, i) => {
      const z = 1 - (2 * i + 1) / n;
      const [r, a] = [Math.sqrt(1 - z * z), turn + i * 2.399963];
      return unit(add([r * Math.cos(a), r * Math.sin(a), z], scale(direction(3, rnd), loose * rnd())));
    });
    if (build(dirs)) return dirs;
  }
};
const TRIES = 150;
/** The two corners of a solid that are farthest apart along its edges, and what is known in more dimensions. */
export function FarCornersDemo() {
  const [n, setN] = useState(12);
  const [found, setFound] = useState<{ n: number; dirs: Dirs; tried: number } | null>(null);
  const [d, setD] = useState(20);
  const first = useMemo(() => throwDirs(n, random(n * 17 + 2)), [n]);
  const dirs = found?.n === n ? found.dirs : first;
  const tried = found?.n === n ? found.tried : 1;
  const m = useMemo(() => build(dirs)!, [dirs]);
  const g = useMemo(() => stepsBetween(m), [m]);
  const path = useMemo(() => wayBetween(g.near, g.steps, g.pair[0], g.pair[1]), [g]);
  const slices = useSlices();
  const [busy, setBusy] = useState(false);
  const search = () => {
    let best = dirs;
    // Count how many pairs are that far apart, so that the search can see it is getting warmer.
    const score = (s: ReturnType<typeof stepsBetween>) => s.across * 1000 + s.steps.flat().filter((v) => v === s.across).length;
    let mark = score(g);
    let i = 0;
    setBusy(true);
    slices(() => {
      const next = Math.random() < 0.1 ? throwDirs(n, Math.random) : best.map((v) => (Math.random() < 0.25 ? unit(add(v, scale(direction(3, Math.random), 0.5 * Math.random()))) : v));
      const mesh = build(next);
      if (mesh) {
        const s = score(stepsBetween(mesh));
        if (s >= mark) [mark, best] = [s, next];
      }
      return ++i >= TRIES;
    }, (ready) => {
      setFound({ n, dirs: best, tried: tried + i });
      if (ready) setBusy(false);
    });
  };
  const stop = () => {
    slices(() => true, () => undefined);
    setBusy(false);
  };
  const size = 1 / Math.max(...m.points.map(norm));
  const shape = useMemo<Shape3>(() => {
    const at = m.points.map((p) => scale(p, size));
    const s = solid({ points: at, faces: m.faces }, { colour: INK.shape, alpha: 0.5, edge: '#fecdd3', r: 0.008, corners: INK.law, ball: 0.02 });
    for (let i = 1; i < path.length; i++) s.rods!.push({ from: at[path[i - 1]], to: at[path[i]], colour: INK.answer, r: 0.022 });
    for (const v of [path[0], path[path.length - 1]]) s.balls!.push({ at: at[v], colour: INK.partner, r: 0.06 });
    return s;
  }, [m, path, size]);
  const most = Math.floor((2 * n) / 3) - 1;
  const b = stepBounds(2 * d, d);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The two blue corners are the farthest apart" tone={INK.partner}>
          <Scene3 label={`A solid with ${n} faces and a shortest way of ${g.across} steps`} height={(w) => Math.min(420, Math.max(300, w * 0.95))} reach={1.05} shape={shape} />
        </Panel>
        <Panel title="Steps across, with twice as many walls as dimensions" tone={INK.law}>
          <Stage
            label="The number of steps Hirsch hoped for and a proved limit, against the dimension"
            height={(w) => Math.min(420, Math.max(270, w * 0.85))}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [2, 60], y: [0, 11], xTicks: [10, 20, 30, 40, 50, 60], yTicks: [0, 2, 4, 6, 8, 10], yText: (v) => ['1', '100', '10,000', '10^6', '10^8', '10^10'][v / 2], yName: 'steps (each line is a hundred times the last)', xName: 'dimension' });
              const xs = Array.from({ length: 59 }, (_, i) => i + 2);
              c.curve(xs.map((x): [number, number] => [x, Math.log10(stepBounds(2 * x, x).todd)]), INK.wrong, 2.4);
              c.curve(xs.map((x): [number, number] => [x, Math.log10(x)]), INK.answer, 2.4);
              c.upright(d, INK.mute);
              c.dot(d, Math.log10(b.todd), INK.wrong, 5);
              c.dot(d, Math.log10(b.hirsch), INK.answer, 5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <LabeledSlider label="Faces of the solid" value={n} min={5} max={24} onValueChange={(v) => { stop(); setN(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={busy} onClick={search}>Look for one that is longer to cross</ActionButton>
          <ActionButton onClick={() => { stop(); setFound({ n, dirs: throwDirs(n, Math.random), tried: 1 }); }}>Start from another solid</ActionButton>
        </div>
        <LabeledSlider label="Dimension, for the second picture" value={d} min={2} max={60} onValueChange={setD} />
        <Legend>
          <Key colour={INK.answer}>a shortest way; and what Hirsch hoped for</Key>
          <Key colour={INK.wrong}>a limit proved for every polytope (Todd, 2014)</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={g.across} label="steps between the blue corners" />
          <DemoStat value={most} label={`steps, the most for any solid with ${n} faces`} />
          <DemoStat value={n - 3} label="faces minus dimension" />
        </div>
        <Callout>
          {g.across >= most
            ? `This solid is as long to cross as a solid with ${n} faces can be: ${plural(g.across, 'step')}.`
            : `The farthest corners are ${plural(g.across, 'step')} apart. A solid with ${n} faces can have them ${most} apart. ${tried > 1 ? `${tried} solids tried so far.` : 'Look for one.'}`}
          {` In ${d} dimensions with ${2 * d} walls, Hirsch hoped for ${b.hirsch} steps at most. Todd proved a limit of ${b.todd < 1e6 ? Math.round(b.todd).toLocaleString('en-US') : `about ${b.todd.toExponential(0).replace(/e\+(\d+)/, ' × 10^{$1}')}`}.`}
        </Callout>
        <DemoNote>The search changes a few walls at random and keeps the solid if it is not easier to cross. It can get stuck; then start from another.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
