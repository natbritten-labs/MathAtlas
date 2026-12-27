'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { combine, loopClasses } from '@/lib/algebraic-topology/algebra';
import { contourPoint, contours, heights } from '@/lib/algebraic-topology/morse';
import { makeSurface, surfaceComplex, walkChain, type Kind } from '@/lib/algebraic-topology/surface';
import { unit } from '@/lib/polytopes/vec';
import { Callout, HUES, INK, Key, LabeledSlider, Legend, plural, Scene3, signed, type Shape3 } from '../shared/kit';
import { skin, tube } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number }[] = [{ id: 'torus', name: 'Torus', reach: 1.4 }, { id: 'double', name: 'Two handles', reach: 1.2 }, { id: 'triple', name: 'Three handles', reach: 1.28 }];
const LEVELS = 21;
/** Cut a surface into slices. Curves with the same class get the same colour. */
export function SlicesDemo() {
  const [kind, setKind] = useState<Kind>('triple');
  const [turn, setTurn] = useState(18);
  const [tip, setTip] = useState(12);
  const [pick, setPick] = useState(9);
  const s = useMemo(() => makeSurface(kind, 0.15), [kind]);
  const classes = useMemo(() => loopClasses(surfaceComplex(s)), [s]);
  const base = useMemo(() => skin(s, '#7f1d3a', { alpha: 0.55 }), [s]);
  const slices = useMemo(() => {
    const [a, b] = [(turn * Math.PI) / 180, (tip * Math.PI) / 180];
    const up = unit([Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b) + 0.0013]);
    const h = heights(s.points, up);
    const [lo, hi] = [Math.min(...h), Math.max(...h)];
    return Array.from({ length: LEVELS }, (_, i) => {
      const level = lo + ((hi - lo) * (i + 0.5)) / LEVELS + 1.7e-7;
      return contours(s, h, level).map((c) => {
        // Push the curve down to the corners just below it. Neighbours in this list are equal or joined by an edge.
        const walk = c.map(([low]) => low).filter((v, k, all) => v !== all[(k + 1) % all.length]);
        const place = walk.length > 1 ? combine(classes, [...walkChain(s, walk)].map(([e, v]) => [classes.places[e], v] as const)) : new Array<number>(classes.rank).fill(0);
        const lead = place.find((v) => v !== 0) ?? 0;
        return { points: c.map((e) => contourPoint(s.points, h, e, level)), place, key: lead ? place.map((v) => v * Math.sign(lead) + 0).join() : '' };
      });
    });
  }, [s, classes, turn, tip]);
  const names = useMemo(() => [...new Set(slices.flat().map((c) => c.key))].filter(Boolean), [slices]);
  const colour = (key: string) => (key ? HUES[(names.indexOf(key) + 1) % HUES.length] : INK.mute);
  const now = slices[Math.min(pick, LEVELS - 1)];
  const shape: Shape3 = { faces: base, rods: slices.flatMap((l, i) => l.flatMap((c) => tube(i === pick ? c.points : c.points.filter((_, k) => k % 2 === 0), colour(c.key), i === pick ? 0.034 : 0.013, true))) };
  const sum = now.reduce((t, c) => t.map((v, i) => v + c.place[i]), new Array<number>(classes.rank).fill(0));
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={KINDS.find((k) => k.id === kind)!.reach} label={`A surface in ${LEVELS} slices`} height={(w) => Math.min(430, Math.max(200, w * 0.56))} start={[[1, 0, 0], [0, 0.86, 0.51], [0, -0.51, 0.86]]} />
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <LabeledSlider label="The slice in bold" value={pick + 1} min={1} max={LEVELS} step={1} onValueChange={(v) => setPick(v - 1)} displayValue={`${pick + 1} of ${LEVELS}`} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Turn the slicing direction" value={turn} min={0} max={180} step={3} onValueChange={setTurn} displayValue={`${turn}°`} />
          <LabeledSlider label="Tip it" value={tip} min={-90} max={90} step={3} onValueChange={setTip} displayValue={`${signed(tip)}°`} />
        </div>
        <Legend><Key colour={INK.mute}>class 0: a rim of something</Key>{names.slice(0, 8).map((n) => <Key key={n} colour={colour(n)}>({n.replace(/-/g, '−').split(',').join(', ')})</Key>)}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={names.length} label="different classes besides 0, not counting direction" tone="amber" />
          <DemoStat value={sum.every((v) => v === 0) ? 'zero' : `(${sum.map((v) => signed(v)).join(', ')})`} label={`sum over the ${plural(now.length, 'curve')} in bold`} />
        </div>
        <Callout>Slide the bold slice. Its curves move, split and join, and while they only move their class stays put. The curves of one slice always add up to zero, since together they are the rim of everything below them.</Callout>
        <DemoNote>Each class is a list of {classes.rank} whole numbers, found by pushing the curve on to the edges of the mesh. The numbers depend on the basic loops the program chose. Which curves share a colour does not.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
