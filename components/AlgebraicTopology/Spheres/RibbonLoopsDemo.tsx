'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { framing, linking, ribbonEdge, type Ribbon } from '@/lib/algebraic-topology/hopf';
import { Callout, HUES, INK, Key, LabeledSlider, Legend, Scene3, signed, type Shape3 } from '../shared/kit';
import { tube } from '../shared/draw';

const RIBBONS: Ribbon[] = [
  { at: [-0.62, 0, 0], axis: [0, 0, 1], r: 0.62, twists: -1 },
  { at: [0.62, 0, 0], axis: [0, 1, 0], r: 0.62, twists: 0 },
];
/** The distance between the middles at which the two rings pass through each other is the sum of their radii. */
const TOUCH = 1.24;
const word = (n: number) => (Math.abs(n) === 1 ? 'turn' : 'turns');
/** Pontryagin's dictionary: maps to a sphere are framed loops, and their class is read from twists and links. */
export function RibbonLoopsDemo() {
  const [twists, setTwists] = useState<[number, number]>([-1, 0]);
  const [gap, setGap] = useState(0.78);
  const [count, setCount] = useState<1 | 2>(2);
  const [space, setSpace] = useState<'three' | 'more'>('three');
  // Just at the touch the rings would meet, so jump past it.
  const near = Math.abs(gap - TOUCH) < 0.06;
  const far = near ? TOUCH + 0.06 * (gap >= TOUCH ? 1 : -1) : gap;
  const list = useMemo((): Ribbon[] => (count === 1 ? [{ ...RIBBONS[0], at: [0, 0, 0], r: 0.85, twists: twists[0] }] : [{ ...RIBBONS[0], at: [-far / 2, 0, 0], twists: twists[0] }, { ...RIBBONS[1], at: [far / 2, 0, 0], twists: twists[1] }]), [count, far, twists]);
  const total = useMemo(() => framing(list), [list]);
  const link = useMemo(() => (list.length < 2 ? 0 : linking(ribbonEdge(list[0], 0), ribbonEdge(list[1], 0))), [list]);
  const shape = useMemo((): Shape3 => ({
    faces: list.flatMap((b, k) => {
      const [m, e] = [ribbonEdge(b, -0.075, 120), ribbonEdge(b, 0.075, 120)];
      return m.map((p, i) => ({ loop: [p, m[(i + 1) % 120], e[(i + 1) % 120], e[i]], colour: HUES[k] }));
    }),
    rods: list.flatMap((b, k) => [...tube(ribbonEdge(b, 0.075, 120), INK.law, 0.012, true), ...tube(ribbonEdge(b, -0.075, 120), k ? '#0c4a6e' : '#881337', 0.012, true)]),
  }), [list]);
  const value = space === 'three' ? total : ((total % 2) + 2) % 2;
  const own = count === 1 ? signed(twists[0]) : `${signed(twists[0])} + ${twists[1] < 0 ? `(${signed(twists[1])})` : twists[1]} + 2 × ${link < 0 ? `(${signed(link)})` : link}`;
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={1.5} label={`${count === 1 ? 'One ribbon' : 'Two ribbons'} with total framing ${total}`} height={(w) => Math.min(460, Math.max(290, w * 0.56))} />
      <DemoControls>
        <OptionGroup aria-label="Ribbons" value={count} onValueChange={setCount} options={[{ value: 1, label: 'One ribbon' }, { value: 2, label: 'Two ribbons' }]} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Twist of the red ribbon" value={twists[0]} min={-3} max={3} step={1} onValueChange={(v) => setTwists([v, twists[1]])} displayValue={`${signed(twists[0])} ${word(twists[0])}`} />
          {count === 2 && <LabeledSlider label="Twist of the blue ribbon" value={twists[1]} min={-3} max={3} step={1} onValueChange={(v) => setTwists([twists[0], v])} displayValue={`${signed(twists[1])} ${word(twists[1])}`} />}
          {count === 2 && <LabeledSlider label="Distance between the ribbons" value={gap} min={0.6} max={1.7} step={0.02} onValueChange={setGap} displayValue={link ? 'linked' : 'apart'} />}
        </div>
        <OptionGroup aria-label="Room to move in" value={space} onValueChange={setSpace} options={[{ value: 'three', label: 'In three dimensions: π₃(S²)' }, { value: 'more', label: 'In four or more: πₙ₊₁(Sⁿ)' }]} />
        <Legend><Key colour={HUES[0]}>first ribbon</Key>{count === 2 && <Key colour={HUES[1]}>second ribbon</Key>}<Key colour={INK.law}>the marked edge</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(value)} label={space === 'three' ? 'class of the map, a whole number' : 'class of the map, 0 or 1'} tone="amber" />
          <DemoStat value={own} label={count === 1 ? 'its own twist' : 'own twists plus twice the linking'} />
        </div>
        <Callout>
          {space === 'three' ? (total === 0 ? 'The number is 0. A film with this rim can carry the marked edges along, so the map can be pulled in to a point.' : `No film joins these ribbons to nothing while carrying the marked edge along. The map they stand for has Hopf invariant ${signed(total)}.${total === 1 || total === -1 ? ' It is the Hopf map, up to a mirror.' : ''}`)
            : value ? 'With one more dimension the ribbons slip through each other and two full twists can be undone, as with a belt. An odd one is left, and nothing removes it.' : 'With one more dimension linked ribbons come apart and twists cancel in pairs. Nothing is left here: the map can be pulled in to a point.'}
        </Callout>
        <DemoNote>For a map to a sphere, take all points that land on one ordinary point, and beside them all that land next to it. In this case that gives closed loops with a second edge: ribbons. A twist to the right counts +1, and two linked rings count twice, once for each. Lev Pontryagin showed in 1938 that the map can be bent into another exactly when a film leads from its ribbons to those of the other. Passing the rings through each other changes the number by 2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
