'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { anatomy, toSpace, turnAll } from '@/lib/polytopes/four';
import { choose, cyclic, galeEven } from '@/lib/polytopes/puzzles';
import { edgesOf, meshFromPoints } from '@/lib/polytopes/solids';
import { norm, scale } from '@/lib/polytopes/vec';
import { Callout, INK, LabeledSlider, PlayButtons, useRunning } from '../shared/kit';
import { project4, START4, TurnControls, turners, useTurn4, type DragMode } from '../shared/four';
import { Scene3, type Shape3 } from '../shared/Scene3';

const subsets = (n: number, k: number, from = 0): number[][] => (k === 0 ? [[]] : Array.from({ length: Math.max(0, n - from) }, (_, i) => from + i).flatMap((a) => subsets(n, k - 1, a + 1).map((s) => [a, ...s])));
/** A shape in four dimensions in which every two corners are joined, with the rule that finds its walls. */
export function CyclicDemo() {
  const [n, setN] = useState(8);
  const [d, setD] = useState(4);
  const [set, setSet] = useState<number[]>([1, 2, 5, 6]);
  const [mode, setMode] = useState<DragMode>('fourth');
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const { m, by } = useTurn4(START4, running && d === 4, box);
  const flat = d === 3;
  const world = useMemo(() => {
    const cells = subsets(n, 4).filter((s) => galeEven(s, n));
    return { cells, shape: anatomy(cyclic(n, 4).map((p) => scale(p, Math.SQRT1_2)), cells) };
  }, [n]);
  const solid3 = useMemo(() => {
    const pts = cyclic(n, 3);
    const size = 1 / Math.max(...pts.map(norm));
    const at = pts.map((p) => scale(p, size));
    const mesh = meshFromPoints(at);
    // The hull lists its corners in its own order; go back to the beads'.
    const bead = mesh.points.map((p) => at.findIndex((q) => q.every((v, i) => Math.abs(v - p[i]) < 1e-9)));
    return { at, faces: mesh.faces.map((f) => f.map((i) => bead[i])), edges: edgesOf(mesh.faces).map(([a, b]) => [bead[a], bead[b]]) };
  }, [n]);
  const need = flat ? 3 : 4;
  const chosen = set.filter((v) => v < n).slice(0, need);
  const full = chosen.length === need;
  const wall = full && galeEven(chosen, n);
  const turned = useMemo(() => turnAll(m, world.shape.points), [m, world]);
  const shape = useMemo<Shape3>(() => {
    const at = flat ? solid3.at : turned.map((p) => toSpace(p, 'perspective'));
    const s: Shape3 = flat
      ? { faces: solid3.faces.map((f) => ({ loop: f.map((i) => at[i]), colour: INK.shape, alpha: 0.25 })), rods: solid3.edges.map(([a, b]) => ({ from: at[a], to: at[b], colour: INK.shape, r: 0.012 })), balls: [] }
      : { ...project4(world.shape, turned, 'perspective', 'wire'), balls: [] };
    const colour = wall ? INK.answer : INK.wrong;
    s.balls = at.map((p, i) => ({ at: p, colour: chosen.includes(i) ? colour : INK.law, r: chosen.includes(i) ? 0.06 : 0.04, id: i }));
    s.labels = at.map((p, i) => ({ at: scale(p, 1.12), text: String(i + 1), colour: INK.text }));
    const triples = need === 3 ? [chosen] : chosen.map((_, i) => chosen.filter((_v, j) => j !== i));
    if (full) for (const t of triples) s.faces!.push({ loop: t.map((i) => at[i]), colour, alpha: 0.4 });
    return s;
  // `chosen` is made anew each time from `set`, `n` and `need`.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat, solid3, turned, world, set, n, need, wall, full]);
  const toggle = (i: number) => setSet(chosen.includes(i) ? chosen.filter((v) => v !== i) : [...chosen.slice(chosen.length >= need ? 1 : 0), i]);
  const edges = flat ? solid3.edges.length : world.shape.edges.length;
  const walls = flat ? solid3.faces.length : world.cells.length;
  const shake = () => {
    const all = subsets(n, need).filter((s) => galeEven(s, n));
    setSet(all[Math.floor(Math.random() * all.length)]);
  };
  const t = turners(mode, by);
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 label={`${n} corners in ${d} dimensions, with every edge`} height={(w) => Math.min(480, Math.max(330, w * 0.62))} reach={1.12} shape={shape} onTap={(h) => h.kind === 'ball' && toggle(h.id)} onTurn={flat ? undefined : t.onTurn} onKey={flat ? undefined : t.onKey} />
      </div>
      <DemoControls>
        <div>
          <p className="mb-2 text-xs text-muted-foreground">The corners as beads on a string, in the order of the curve. Choose {need}.</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Beads">
            {Array.from({ length: n }, (_, i) => {
              const on = chosen.includes(i);
              return (
                <button key={i} type="button" aria-pressed={on} aria-label={`Corner ${i + 1}`} onClick={() => toggle(i)} className="h-10 w-10 rounded-full border-2 font-mono text-sm" style={{ borderColor: on ? (wall ? INK.answer : INK.wrong) : '#475569', background: on ? (wall ? INK.answer : INK.wrong) : 'transparent', color: on ? '#0f172a' : '#cbd5e1' }}>{i + 1}</button>
              );
            })}
          </div>
        </div>
        <LabeledSlider label="Corners" value={n} min={5} max={12} onValueChange={setN} />
        <OptionGroup aria-label="Dimension" value={d} onValueChange={(v) => setD(v)} options={[{ value: 4, label: 'Four dimensions' }, { value: 3, label: 'Three, for comparison' }]} />
        <div className="flex flex-wrap gap-2"><ActionButton primary onClick={shake}>Show me a wall</ActionButton></div>
        {!flat && <PlayButtons running={running} onToggle={() => setRunning(!running)} />}
        {!flat && <TurnControls mode={mode} onMode={setMode} by={by} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={edges} label="edges" />
          <DemoStat value={choose(n, 2)} label="pairs of corners" />
          <DemoStat value={walls} label={flat ? 'faces' : 'walls, all tetrahedra'} />
        </div>
        <Callout>
          {!full
            ? `Choose ${need} beads. They span a wall if every gap between two empty beads holds an even number of chosen ones.`
            : wall
              ? `A wall. Between any two empty beads there is an even number of chosen ones, so the curve stays on one side of it.`
              : 'Not a wall. Somewhere an odd number of chosen beads lies between two empty ones, and there the curve passes from one side to the other.'}
          {flat ? ` In space, ${n} corners have at most 3 × ${n} − 6 = ${3 * n - 6} edges.` : ` And all ${choose(n, 2)} pairs of corners are joined by an edge: no two of them have only the inside between them.`}
        </Callout>
        <DemoNote>{flat ? 'The corners lie on a curve in space.' : 'The picture is a projection from four dimensions, so edges seem to cross. In four dimensions they do not. The corners lie on the curve (cos t, sin t, cos 2t, sin 2t), evenly spaced, and what is far in the fourth direction is blue.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
