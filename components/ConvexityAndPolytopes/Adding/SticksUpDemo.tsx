'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { boxesOf, boxFaces, BUNDLES, sumOfSticks } from '@/lib/polytopes/sticks';
import { add, direction, mean, norm, random, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';
import { Callout, fmt, HUES, INK, LabeledSlider, Pair, Panel, plural } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { EDGE } from '../shared/solid';

const LOOSE = 'loose';
const up = (v: Vec) => (v[1] < 0 ? scale(v, -1) : v.slice());
const make = (id: string, seed: number, n: number): number[][] => {
  const b = BUNDLES.find((v) => v.id === id);
  if (b) return b.sticks.map((v) => up(unit(v)));
  const rnd = random(seed * 71);
  const out: number[][] = [];
  while (out.length < n) {
    const v = up(direction(3, rnd));
    // Keep the sticks apart, so that no face is a sliver.
    if (out.every((w) => Math.abs(v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) < 0.93)) out.push(v);
  }
  return out;
};
/** Sticks added one after another: a zonotope, and the boxes it is made of. */
export function SticksUpDemo() {
  const [bundle, setBundle] = useState('thirty');
  const [seed, setSeed] = useState(1);
  const [many, setMany] = useState(7);
  const [bent, setBent] = useState<{ key: string; sticks: number[][] } | null>(null);
  const key = bundle === LOOSE ? `${LOOSE}${seed}/${many}` : bundle;
  const base = useMemo(() => make(bundle, seed, many), [bundle, seed, many]);
  const sticks = bent?.key === key ? bent.sticks : base;
  const n = sticks.length;
  const [held, setHeld] = useState(0);
  const [added, setAdded] = useState(6);
  const [apart, setApart] = useState(0.35);
  const [twin] = useState<{ turn: number[][] | null }>({ turn: null });
  const k = Math.min(added, n);
  const part = useMemo(() => {
    const whole = Math.floor(k + 1e-9);
    const rest = k - whole;
    return [...sticks.slice(0, whole), ...(rest > 1e-6 ? [scale(sticks[whole], rest)] : [])];
  }, [sticks, k]);
  const boxes = useMemo(() => boxesOf(part), [part]);
  const faces = useMemo(() => (part.length > 1 ? sumOfSticks(part) : []), [part]);
  const scene = useMemo<{ shape: Shape3; reach: number }>(() => {
    const middle = part.reduce<number[]>((s, v) => add(s, scale(v, 0.5)), [0, 0, 0]);
    const full = sticks.reduce((s, v) => s + norm(v), 0) / 2;
    const reach = Math.max(0.9, 0.62 * full * (1 + 0.62 * apart));
    const r = 0.007 * reach;
    if (!boxes.length) {
      const loops = faces.map((l) => l.map((p) => sub(p, middle)));
      return { reach, shape: { faces: loops.map((loop) => ({ loop, colour: HUES[1] })), rods: part.map((v, i) => ({ from: sub([0, 0, 0], middle), to: sub(v, middle), colour: HUES[i % HUES.length], r: 2 * r })) } };
    }
    const shape: Required<Pick<Shape3, 'faces' | 'rods'>> = { faces: [], rods: [] };
    for (const b of boxes) {
      const loops = boxFaces(b, part);
      const c = sub(mean(loops.flat()), middle);
      const move = sub(scale(c, apart), middle);
      const colour = HUES[b.sticks[2] % HUES.length];
      for (const l of loops) shape.faces.push({ loop: l.map((p) => add(p, move)), colour });
      // Twelve edges: the four corners of the floor, each with its three sides.
      const e = b.sticks.map((i) => part[i]);
      const o = add(b.base, move);
      for (let a = 0; a < 3; a++) for (const s of [0, 1]) for (const t of [0, 1]) {
        const from = add(add(o, scale(e[(a + 1) % 3], s)), scale(e[(a + 2) % 3], t));
        shape.rods.push({ from, to: add(from, e[a]), colour: EDGE, r });
      }
    }
    return { reach, shape };
  }, [part, boxes, faces, sticks, apart]);
  const bunch = useMemo<Shape3>(() => ({
    rods: sticks.map((v, i) => ({ from: [0, 0, 0], to: v, colour: i < k ? HUES[i % HUES.length] : '#475569', r: 0.022 })),
    balls: [{ at: [0, 0, 0], colour: INK.law, r: 0.04 }, ...sticks.map((v, i) => ({ at: v, colour: i < k ? HUES[i % HUES.length] : '#64748b', r: 0.075, id: i }))],
  }), [sticks, k]);
  const bend = (i: number, to: Vec) => {
    const l = norm(to);
    if (l < 0.3) return;
    const v = scale(to, Math.min(1.25, l) / l);
    if (sticks.some((w, j) => j !== i && Math.abs(v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) > 0.995 * norm(v) * norm(w))) return;
    setBent({ key, sticks: sticks.map((w, j) => (j === i ? v : w)) });
  };
  const mine = sticks[Math.min(held, n - 1)];
  const [far, swing, lift] = [norm(mine), (Math.atan2(mine[2], mine[0]) * 180) / Math.PI, (Math.asin(mine[1] / norm(mine)) * 180) / Math.PI];
  const aim = (a: number, b: number) => {
    const [p, q] = [(a * Math.PI) / 180, (b * Math.PI) / 180];
    bend(Math.min(held, n - 1), [far * Math.cos(q) * Math.cos(p), far * Math.sin(q), far * Math.cos(q) * Math.sin(p)]);
  };
  const size = boxes.reduce((s, b) => s + b.volume, 0);
  const made = BUNDLES.find((b) => b.id === bundle)?.made;
  const all = k >= n;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The sticks: drag their tips" tone={INK.law}>
          <Scene3 label={`${n} sticks from one point`} height={(w) => Math.min(400, Math.max(230, w * 0.7))} reach={1.25} shape={bunch} twin={twin} grab={(hit, eye) => {
            if (hit.kind !== 'ball') return null;
            setHeld(hit.id);
            return { move: (x, y) => bend(hit.id, eye.beside(x, y, hit.at)) };
          }} />
        </Panel>
        <Panel title="Their sum, filled with boxes" tone={INK.partner}>
          <Scene3 label={`The sum of ${plural(part.length, 'stick')}`} height={(w) => Math.min(400, Math.max(300, w * 0.9))} reach={scene.reach} shape={scene.shape} twin={twin} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Sticks" value={bundle} onValueChange={(v) => { setBundle(v); setAdded(10); }} options={[...BUNDLES.map((b) => ({ value: b.id, label: b.name })), { value: LOOSE, label: 'At random' }]} />
        {bundle === LOOSE && (
          <div className="space-y-3">
            <LabeledSlider label="How many sticks" value={many} min={3} max={10} onValueChange={(v) => { setMany(v); setAdded(10); }} />
            <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Other sticks</ActionButton>
          </div>
        )}
        <LabeledSlider label="Sticks added so far" value={k} min={0} max={n} step={0.05} displayValue={`${fmt(k)} of ${n}`} onValueChange={setAdded} />
        <LabeledSlider label="Pull the boxes apart" value={apart} min={0} max={1.5} step={0.05} displayValue={`${Math.round(100 * apart)}%`} onValueChange={setApart} />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Stick to move" value={Math.min(held, n - 1) + 1} min={1} max={n} onValueChange={(v) => setHeld(v - 1)} />
          <LabeledSlider label="Swing it round" value={Math.round(swing)} min={-180} max={180} displayValue={`${Math.round(swing)}°`} onValueChange={(v) => aim(v, lift)} />
          <LabeledSlider label="Lift it" value={Math.round(lift)} min={-85} max={85} displayValue={`${Math.round(lift)}°`} onValueChange={(v) => aim(swing, v)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={boxes.length ? faces.length : '—'} label="flat faces of the sum" />
          <DemoStat value={boxes.length} label="boxes, one for each three sticks not in a plane" />
          <DemoStat value={fmt(size)} label="volume, theirs and its" />
        </div>
        <Callout>
          {part.length < 3 || !boxes.length
            ? part.length === 0 ? 'No sticks yet: the sum is a single point. Add the first.' : part.length === 1 ? 'One stick: a point has been pushed along it.' : 'Two sticks: the first has been pushed along the second, and swept out a flat four-sided piece.'
            : !all
              ? 'The new stick pushes out every face that looks its way. Each of them sweeps out a box, in the new stick’s colour.'
              : made && bent?.key !== key
                ? `All added: ${made}, cut into ${plural(boxes.length, 'box', 'boxes')}. Every face has a twin on the far side, and every face is itself the same after half a turn.`
                : `${plural(n, 'stick')} at loose directions: ${n} × ${n - 1} = ${n * (n - 1)} faces, all four-sided, if no three sticks lie in a plane. Here there are ${faces.length}.`}
        </Callout>
        <DemoNote>A colour belongs to a stick, and a box has the colour of the stick that made it. Dragging a tip moves it in the plane that faces you, so turn the picture first.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
