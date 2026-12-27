'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { contourPoint, contours, heights, pull, reeb } from '@/lib/algebraic-topology/morse';
import { KINDS as HANDLES, makeSurface, normalsOf, type Kind } from '@/lib/algebraic-topology/surface';
import { unit } from '@/lib/polytopes/vec';
import { Callout, HUES, INK, Key, LabeledSlider, Legend, Pair, Panel, plural, Scene3, type Eye, type Shape3 } from '../shared/kit';
import { meet, skin, tube } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number }[] = [{ id: 'sphere', name: 'Ball', reach: 1.35 }, { id: 'torus', name: 'Torus', reach: 1.5 }, { id: 'double', name: 'Two handles', reach: 1.75 }, { id: 'triple', name: 'Three handles', reach: 1.9 }];
/** Shrink every level curve of a surface to a point. A skeleton is left, with a loop for each handle. */
export function ReebDemo() {
  const [kind, setKind] = useState<Kind>('triple');
  const { reach } = KINDS.find((k) => k.id === kind)!;
  const base = useMemo(() => makeSurface(kind, 0.15), [kind]);
  const [bent, setBent] = useState<{ of: typeof base; at: number[][] } | null>(null);
  const [turn, setTurn] = useState(62);
  const [level, setLevel] = useState(0.42);
  const [tool, setTool] = useState<'turn' | 'out' | 'in'>('turn');
  const s = useMemo(() => {
    const at = bent?.of === base ? bent.at : base.points;
    return at === base.points ? base : { ...base, points: at, normals: normalsOf(at, base.faces) };
  }, [base, bent]);
  const up = useMemo(() => { const a = (turn * Math.PI) / 180; return unit([Math.sin(a) + 0.0021, Math.cos(a), 0.11]); }, [turn]);
  const slow = useDeferredValue(s);
  const graph = useMemo(() => ({ of: slow, ...reeb(slow, heights(slow.points, up), 44) }), [slow, up]);
  const h = useMemo(() => heights(s.points, up), [s, up]);
  const [lo, hi] = [Math.min(...h), Math.max(...h)];
  const at = lo + (hi - lo) * level + 1.3e-7;
  const curves = useMemo(() => contours(s, h, at).map((c) => c.map((e) => contourPoint(s.points, h, e, at))), [s, h, at]);
  const bones = useMemo(() => graph.arcs.map((a, i) => ({ path: [graph.of.points[a.from], ...a.path, graph.of.points[a.to]], colour: HUES[i % HUES.length] })), [graph]);
  const dots = curves.map((c) => [0, 1, 2].map((k) => c.reduce((t, p) => t + p[k], 0) / c.length));
  const outer: Shape3 = { faces: skin(s, INK.space, { alpha: tool === 'turn' ? 0.62 : 1 }), rods: curves.flatMap((c) => tube(c, INK.loop, 0.022, true)) };
  const inner: Shape3 = {
    faces: skin(s, '#64748b', { alpha: 0.13 }),
    rods: bones.flatMap((b) => tube(b.path, b.colour, 0.026)),
    balls: [...graph.nodes.map((v) => ({ at: graph.of.points[v], colour: INK.law, r: 0.045 })), ...dots.map((p) => ({ at: p, colour: INK.loop, r: 0.065 }))],
  };
  const push = (eye: Eye) => ({
    move: (x: number, y: number) => {
      const hit = meet(eye, s, x, y);
      if (!hit) return;
      const next = pull(s.points, s.normals, hit.at, tool === 'out' ? 0.03 : -0.026, 0.24);
      if (next.every((p) => Math.hypot(...p) < reach * 1.3)) setBent({ of: base, at: next });
    },
  });
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A level curve on the surface">
          <Scene3 shape={outer} reach={reach} label={`A surface with ${plural(curves.length, 'level curve')} marked`} height={(w) => Math.min(400, Math.max(250, w * 0.85))} grab={tool === 'turn' ? undefined : (_, eye) => push(eye)} />
        </Panel>
        <Panel title="Every level curve shrunk to a point">
          <Scene3 shape={inner} reach={reach} label={`A graph with ${plural(graph.loops, 'loop')}`} height={(w) => Math.min(400, Math.max(250, w * 0.85))} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <LabeledSlider label="Level" value={level} min={0.02} max={0.98} step={0.01} onValueChange={setLevel} displayValue={`${Math.round(100 * level)}%`} />
        <LabeledSlider label="Which way is up" value={turn} min={0} max={180} step={2} onValueChange={setTurn} displayValue={`${turn}°`} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Dragging on the surface" value={tool} onValueChange={setTool} options={[{ value: 'turn', label: 'Turn' }, { value: 'out', label: 'Pull out' }, { value: 'in', label: 'Push in' }]} />
          <ActionButton disabled={bent?.of !== base} onClick={() => setBent(null)}>Smooth again</ActionButton>
        </div>
        <Legend><Key colour={INK.loop}>the level curve, and the point it shrinks to</Key><Key colour={INK.law} dot>pits, passes and peaks</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={graph.loops} label={`loops of the skeleton: ${plural(graph.arcs.length, 'arc')} − ${plural(graph.nodes.length, 'point')} + 1`} tone="amber" />
          <DemoStat value={HANDLES[kind]} label="handles of the surface" />
        </div>
        <Callout>Pull out a horn and the skeleton grows a new branch with a free end. Turn the surface and its branches change places. The number of loops never moves from {HANDLES[kind]}.</Callout>
        <DemoNote>Going up through the levels, curves appear at pits, split and join at passes, and vanish at peaks. Between them each curve only slides along, and that is one arc of the skeleton. Georges Reeb introduced it in 1946. It is used today to find the skeleton of scanned shapes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
