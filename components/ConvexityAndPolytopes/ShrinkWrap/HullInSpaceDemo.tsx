'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Hull } from '@/lib/polytopes/hull';
import { cloud3, type Cloud3 } from '@/lib/polytopes/many';
import { random } from '@/lib/polytopes/vec';
import { Callout, INK, Key, LabeledSlider, Legend, PlayButtons, plural, useSimLoop } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';

const KINDS: { value: Cloud3; label: string }[] = [{ value: 'ball', label: 'Ball' }, { value: 'box', label: 'Box' }, { value: 'normal', label: 'Bell-shaped' }, { value: 'clumps', label: 'Clumps' }, { value: 'shell', label: 'Shell' }];
const SIZES = [20, 60, 200, 600, 2000];
/** A hull in space that takes in one point at a time: the faces a point can see go, and new ones close the hole. */
export function HullInSpaceDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<Cloud3>('ball');
  const [size, setSize] = useState(1);
  const [seed, setSeed] = useState(2);
  const [at, setAt] = useState(9);
  const [half, setHalf] = useState(true);
  const [running, setRunning] = useState(false);
  const world = useMemo(() => {
    const pts = cloud3(kind, SIZES[size], random(seed * 37 + size));
    const hull = new Hull(pts);
    const born = hull.simplices.map(() => 0);
    const died: number[] = [];
    // Only the steps that change something are shown.
    const steps: { point: number; seen: number; made: number }[] = [];
    pts.forEach((_, i) => {
      const s = hull.insert(i);
      if (!s.gone.length) return;
      steps.push({ point: i, seen: s.gone.length, made: s.added.length });
      s.gone.forEach((g) => (died[g] = steps.length));
      s.added.forEach((g) => (born[g] = steps.length));
    });
    return { pts, hull, born, died, steps };
  }, [kind, size, seed]);
  // Each step is shown in two halves: first what the new point sees, then the new faces.
  const last = world.steps.length;
  const k = Math.min(at, last);
  const looking = half && k < last;
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt * Math.max(1.6, last / 9);
    if (clock.current < 1) return;
    const n = Math.floor(clock.current);
    clock.current -= n;
    if (k >= last) return setRunning(false);
    if (n > 1) return setAt(Math.min(last, k + n));
    if (!half) setHalf(true);
    else {
      setHalf(false);
      setAt(k + 1);
    }
  }, running, box);
  const next = world.steps[k];
  const shape = useMemo<Shape3>(() => {
    const { pts, hull, born, died } = world;
    const faces: NonNullable<Shape3['faces']> = [];
    const rods = new Map<string, NonNullable<Shape3['rods']>[number]>();
    const used = new Set<number>();
    hull.simplices.forEach((s, i) => {
      if (born[i] > k || (died[i] ?? Infinity) <= k) return;
      const seen = looking && died[i] === k + 1;
      const fresh = !looking && born[i] === k && k > 0 && k < last;
      s.corners.forEach((c) => used.add(c));
      faces.push({ loop: s.corners.map((c) => pts[c]), colour: seen ? INK.wrong : fresh ? INK.answer : INK.shape, alpha: k === last ? 0.42 : 0.6 });
      s.corners.forEach((a, j) => {
        const b = s.corners[(j + 1) % 3];
        rods.set(`${Math.min(a, b)},${Math.max(a, b)}`, { from: pts[a], to: pts[b], colour: '#fecdd3', r: pts.length > 700 ? 0.004 : 0.007 });
      });
    });
    const r = pts.length > 700 ? 0.012 : pts.length > 150 ? 0.018 : 0.028;
    return { faces, rods: [...rods.values()], balls: pts.map((p, i) => (looking && next?.point === i ? { at: p, colour: INK.answer, r: 0.055 } : { at: p, colour: used.has(i) ? INK.law : INK.partner, r })) };
  }, [world, k, looking, last, next]);
  const count = world.hull.simplices.reduce((s, _, i) => s + (world.born[i] <= k && (world.died[i] ?? Infinity) > k ? 1 : 0), 0);
  const restart = () => {
    setAt(0);
    setHalf(true);
    setRunning(true);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Scene3 label={`${plural(SIZES[size], 'point')} in space and the solid round them`} height={(w) => Math.min(500, Math.max(330, w * 0.64))} reach={kind === 'normal' || kind === 'box' || kind === 'clumps' ? 1.12 : 1.05} shape={shape} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Cloud" value={kind} onValueChange={(v) => { setKind(v); setHalf(true); }} options={KINDS} />
        <LabeledSlider label="Points" value={size} min={0} max={SIZES.length - 1} displayValue={SIZES[size].toLocaleString('en-US')} onValueChange={(v) => { setSize(v); setAt(1e9); }} />
        <LabeledSlider label="Points that have changed the hull" value={k} min={0} max={last} displayValue={`${k} of ${last}`} onValueChange={(v) => { setRunning(false); setHalf(true); setAt(v); }} />
        <PlayButtons running={running} onToggle={() => (running ? setRunning(false) : k >= last ? restart() : setRunning(true))}>
          <ActionButton onClick={() => { setSeed((s) => (s % 999) + 1); restart(); }}>Throw again</ActionButton>
        </PlayButtons>
        <Legend>
          <Key colour={INK.answer} dot>the new point</Key>
          <Key colour={INK.wrong}>faces it can see: they go</Key>
          <Key colour={INK.answer}>faces that close the hole</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count} label="triangles now" />
          <DemoStat value={2 + count / 2} label="corners now: half as many triangles, plus 2" />
        </div>
        <Callout>
          {looking && next
            ? `The next point is outside and sees ${plural(next.seen, 'face')} of the solid. ${next.seen === 1 ? 'It has' : 'Those have'} to go.`
            : k === last
              ? `Finished. ${plural(SIZES[size], 'point')} were tried, and only ${last} of them ever changed anything. The other ${(SIZES[size] - last - 4).toLocaleString('en-US')} lay inside when their turn came, and four made the first tetrahedron.`
              : `The hole is closed again with ${plural(world.steps[k - 1]?.made ?? 0, 'triangle')} that all meet at the new point.`}
        </Callout>
        <DemoNote>The same program works in four dimensions, where the faces are tetrahedra. It builds the shapes of the lesson on the six regular shapes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
