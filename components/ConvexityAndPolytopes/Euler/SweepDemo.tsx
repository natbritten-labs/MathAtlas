'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { carry } from '@/lib/polytopes/four';
import { edgesOf, fromWord, ring, sweep, type Mesh } from '@/lib/polytopes/solids';
import { apply, direction, random } from '@/lib/polytopes/vec';
import { Callout, INK, Key, LabeledSlider, Legend, PlayButtons, plural, useSimLoop } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { sized } from '../shared/solid';

const SOLIDS: Record<string, { name: string; mesh: Mesh }> = {
  cube: { name: 'Cube', mesh: sized(fromWord('C')) },
  cubocta: { name: 'Cuboctahedron', mesh: sized(fromWord('aC')) },
  snub: { name: 'Snub cube', mesh: sized(fromWord('sC')) },
  ring: { name: 'Ring', mesh: sized(ring()) },
};
/** Count corners, edges and faces as a level rises over the solid, each when the level has passed all of it. */
export function SweepDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState('cubocta');
  const [seed, setSeed] = useState(4);
  const [at, setAt] = useState(5);
  const [running, setRunning] = useState(false);
  const world = useMemo(() => {
    const m = SOLIDS[id].mesh;
    // Turn the solid at random first, so that no two corners are level.
    const t = carry(direction(3, random(seed)), [0, 1, 0]);
    const mesh = { faces: m.faces, points: m.points.map((p) => apply(t, p)) };
    return { mesh, steps: sweep(mesh, [0, 1, 0]) };
  }, [id, seed]);
  const n = world.steps.length;
  const k = Math.min(at, n);
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.7) return;
    clock.current = 0;
    if (k >= n) setRunning(false);
    else setAt(k + 1);
  }, running, box);
  const now = k ? world.steps[k - 1] : null;
  const level = !now ? -1.12 : k === n ? 1.12 : (now.height + world.steps[k].height) / 2;
  const sums = world.steps.slice(0, k).reduce((s, v) => ({ V: s.V + 1, E: s.E + v.edges, F: s.F + v.faces }), { V: 0, E: 0, F: 0 });
  const shape = useMemo<Shape3>(() => {
    const { mesh } = world;
    const h = (i: number) => mesh.points[i][1];
    const under = (l: readonly number[]) => l.every((i) => h(i) <= level);
    const here = now?.corner ?? -1;
    const fresh = (l: readonly number[]) => under(l) && l.includes(here) && l.every((i) => h(i) <= h(here));
    const g = 1.15;
    return {
      faces: [
        ...mesh.faces.map((f) => ({ loop: f.map((i) => mesh.points[i]), colour: fresh(f) ? INK.answer : under(f) ? INK.shape : '#64748b', alpha: fresh(f) ? 0.85 : under(f) ? 0.6 : 0.1 })),
        { loop: [[-g, level, -g], [g, level, -g], [g, level, g], [-g, level, g]], colour: INK.cut, alpha: 0.16 },
      ],
      rods: edgesOf(mesh.faces).map((e) => ({ from: mesh.points[e[0]], to: mesh.points[e[1]], colour: fresh(e) ? INK.answer : under(e) ? INK.shape : '#64748b', r: fresh(e) ? 0.022 : 0.012 })),
      balls: mesh.points.map((p, i) => ({ at: p, colour: i === here ? INK.answer : h(i) <= level ? INK.shape : '#64748b', r: i === here ? 0.07 : 0.035 })),
    };
  }, [world, level, now]);
  const gain = now ? 1 - now.edges + now.faces : 0;
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 label="A solid with a level rising through it" height={(w) => Math.min(480, Math.max(330, w * 0.64))} reach={1.32} shape={shape} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Solid" value={id} onValueChange={(v) => { setId(v); setAt(5); }} options={Object.entries(SOLIDS).map(([value, s]) => ({ value, label: s.name }))} />
        <LabeledSlider label="Corners passed" value={k} min={0} max={n} displayValue={`${k} of ${n}`} onValueChange={(v) => { setRunning(false); setAt(v); }} />
        <PlayButtons running={running} onToggle={() => { if (!running && k >= n) setAt(0); setRunning(!running); }}>
          <ActionButton onClick={() => { setSeed((s) => (s % 999) + 1); setAt(0); setRunning(true); }}>Tip it another way</ActionButton>
        </PlayButtons>
        <Legend>
          <Key colour={INK.cut}>the level</Key>
          <Key colour={INK.answer}>just counted</Key>
          <Key colour={INK.shape}>counted before</Key>
        </Legend>
        <div className="grid grid-cols-4 gap-2">
          <DemoStat value={sums.V} label="corners" />
          <DemoStat value={sums.E} label="edges" />
          <DemoStat value={sums.F} label="faces" />
          <DemoStat value={sums.V - sums.E + sums.F} label="V − E + F so far" />
        </div>
        <Callout>
          {!now
            ? 'The level is still under the solid. Nothing has been counted.'
            : k === 1
              ? 'The lowest corner. No edge and no face ends here, so the count begins with 1.'
              : k === n
                ? `The highest corner finishes ${plural(now.edges, 'edge')} and just as many faces, all the way round, so the corner itself is left over: ${gain > 0 ? '+1' : gain}. The end result is ${sums.V - sums.E + sums.F}.`
                : gain === 0
                  ? `This corner finishes ${plural(now.edges, 'edge')} from below and the ${plural(now.faces, 'face')} between them. That is 1 − ${now.edges} + ${now.faces} = 0: the count has not moved.`
                  : `Something new: 1 − ${now.edges} + ${now.faces} = ${gain < 0 ? `−${-gain}` : gain}. Only a solid with a tunnel or a dent can do this. Here two parts of the ring ${gain < 0 ? 'meet' : 'end or begin'}.`}
        </Callout>
        <DemoNote>An edge or a face is counted at its highest corner, when the level has passed all of it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
