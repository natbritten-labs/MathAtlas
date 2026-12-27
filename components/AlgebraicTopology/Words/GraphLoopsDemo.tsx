'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { reduceWord } from '@/lib/algebraic-topology/covers';
import { arrow, Callout, disc, INK, Key, label, Legend, line, Stage, wordText } from '../shared/kit';

type E2 = [number, number];
const P: [number, number][] = [[0.12, 0.5], [0.3, 0.16], [0.3, 0.84], [0.5, 0.38], [0.5, 0.72], [0.7, 0.16], [0.7, 0.84], [0.88, 0.5]];
const PRESETS: Record<string, E2[]> = {
  bridge: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [1, 5], [3, 5], [5, 7], [6, 7], [4, 6]],
  tree: [[0, 1], [0, 2], [1, 3], [3, 4], [1, 5], [5, 7], [6, 7]],
  wheel: [[0, 1], [1, 5], [5, 7], [7, 6], [6, 2], [2, 0], [3, 0], [3, 1], [3, 5], [3, 7], [3, 4]],
};
const NAMES = 'abcdefghijklmnopqrstuvwxyz';
const HUE = (i: number) => `hsl(${(200 + i * 137.5) % 360} 85% 66%)`;
/** A network of paths: a tree carries no loops, and each path left over adds one letter. */
export function GraphLoopsDemo() {
  const [preset, setPreset] = useState('bridge');
  const [edges, setEdges] = useState<E2[]>(PRESETS.bridge);
  const [mode, setMode] = useState<'walk' | 'build'>('walk');
  const [walk, setWalk] = useState([0, 1, 3, 4, 2, 0]);
  const [first, setFirst] = useState<number | null>(null);
  const [cursor, setCursor] = useState(0);
  const { tree, seen } = useMemo(() => {
    const s = new Set([0]);
    const t = new Set<number>();
    const queue = [0];
    for (const v of queue) edges.forEach(([a, b], e) => {
      const w = a === v ? b : b === v ? a : -1;
      if (w >= 0 && !s.has(w)) {
        s.add(w);
        t.add(e);
        queue.push(w);
      }
    });
    return { tree: t, seen: s };
  }, [edges]);
  const letters = edges.map((_, e) => e).filter((e) => !tree.has(e) && seen.has(edges[e][0]));
  const find = (a: number, b: number) => edges.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
  const read = (w: readonly number[]) => w.slice(1).flatMap((v, i) => {
    const e = find(w[i], v);
    const l = letters.indexOf(e);
    return l < 0 ? [] : [edges[e][0] === w[i] ? l + 1 : -(l + 1)];
  });
  const word = reduceWord(read(walk));
  const here = walk[walk.length - 1];
  const tap = (v: number) => {
    setCursor(v);
    if (mode === 'walk') {
      if (find(here, v) >= 0 && walk.length < 60) setWalk([...walk, v]);
      return;
    }
    if (first === null) return setFirst(v);
    setFirst(null);
    if (first === v) return;
    const e = find(first, v);
    setEdges(e >= 0 ? edges.filter((_, i) => i !== e) : [...edges, [first, v]]);
    setPreset('');
    setWalk([0]);
  };
  const closed = here === 0;
  return (
    <DemoFrame>
      <Stage
        label={`A network of ${P.length} dots and ${edges.length} paths. Arrow keys choose a dot, space taps it.`}
        height={(w) => Math.min(430, Math.max(270, w * 0.55))}
        draw={(ctx, w, h) => {
          const at = (v: number): [number, number] => [P[v][0] * w, P[v][1] * h];
          edges.forEach(([a, b], e) => {
            const l = letters.indexOf(e);
            line(ctx, ...at(a), ...at(b), l < 0 ? '#64748b' : HUE(l), l < 0 ? 4 : 5);
            if (l < 0) return;
            const [p, q] = [at(a), at(b)];
            const m = (t: number): [number, number] => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
            arrow(ctx, ...m(0.45), ...m(0.6), HUE(l), 5, 15);
            const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
            label(ctx, NAMES[l], m(0.5)[0] - (15 * (q[1] - p[1])) / d, m(0.5)[1] + (15 * (q[0] - p[0])) / d, HUE(l), 'center', '600 15px ui-sans-serif, system-ui');
          });
          walk.slice(1).forEach((v, i) => {
            const [p, q] = [at(walk[i]), at(v)];
            const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
            const [nx, ny] = [(5 * (q[1] - p[1])) / d, (-5 * (q[0] - p[0])) / d];
            line(ctx, p[0] + nx, p[1] + ny, q[0] + nx, q[1] + ny, INK.loop, 2, [6, 4]);
          });
          P.forEach((_, v) => {
            const [x, y] = at(v);
            if (v === cursor) disc(ctx, x, y, 14, 'rgba(248, 250, 252, 0.2)');
            disc(ctx, x, y, 9, v === first ? INK.fill : v === here ? INK.loop : v === 0 ? INK.law : seen.has(v) ? '#94a3b8' : '#475569');
          });
          label(ctx, 'home', at(0)[0], at(0)[1] + 28, INK.text, 'center');
        }}
        pointer={{
          start: (x, y, w, h) => {
            const d = P.map(([a, b]) => Math.hypot(a * w - x, b * h - y));
            const v = d.indexOf(Math.min(...d));
            if (d[v] < 32) tap(v);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setCursor((cursor + 1) % P.length);
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setCursor((cursor + P.length - 1) % P.length);
          else if (e.key === ' ' || e.key === 'Enter') tap(cursor);
          else return;
          e.preventDefault();
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Tapping dots" value={mode} onValueChange={(m) => { setMode(m); setFirst(null); }} options={[{ value: 'walk', label: 'Tap to walk' }, { value: 'build', label: 'Tap two dots to add or remove a path' }]} />
          <OptionGroup aria-label="Network" value={preset} onValueChange={(v) => { setPreset(v); setEdges(PRESETS[v]); setWalk([0]); }} options={[{ value: 'bridge', label: 'Bridges' }, { value: 'wheel', label: 'Wheel' }, { value: 'tree', label: 'No loops' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setWalk([0])}>Go back home and forget the walk</ActionButton>
          <ActionButton disabled={walk.length < 2} onClick={() => setWalk(walk.slice(0, -1))}>One step back</ActionButton>
        </div>
        <Legend><Key colour="#64748b">the tree: one way from home to every dot</Key><Key colour={HUE(0)}>paths left over, one letter each</Key><Key colour={INK.loop} dashed>your walk</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={wordText(word, NAMES)} label="your walk, after steps back and forth cancel" tone="amber" />
          <DemoStat value={letters.length} label={`letters = ${edges.filter(([a]) => seen.has(a)).length} paths − ${seen.size} dots + 1, counting what can be reached from home`} />
        </div>
        <Callout>{letters.length === 0 ? 'This network is a tree. Any walk that comes home can be pulled in along the way it went, so all of them count as nothing.' : closed && walk.length > 1 ? (word.length ? 'A walk that comes home is known by its word. Two such walks can be bent into each other exactly when their words are the same.' : 'This walk has the empty word. It can be pulled in along its own way, like a leash.') : 'Keep walking until you are home again. Grey paths add nothing, coloured ones add a letter, or its inverse against the arrow.'}</Callout>
        <DemoNote>Squeezing the whole tree to one dot changes no loops and turns the network into a bunch of circles, one for each letter.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
