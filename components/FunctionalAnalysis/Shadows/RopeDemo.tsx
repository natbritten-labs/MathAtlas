'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { N, sample, type Curve } from '@/lib/functional-analysis/curves';
import { heavyRope, ropeEnergy } from '@/lib/functional-analysis/shadows';
import { between, Callout, clamp, fmt, INK, Key, LabeledSlider, Legend, pointsOf, SketchPad } from '../shared/kit';

const LANDS = {
  hills: { name: 'Two hills', at: (x: number) => -0.6 + 1.3 * Math.exp(-((x - 0.28) ** 2) / 0.006) + 0.9 * Math.exp(-((x - 0.7) ** 2) / 0.012) },
  roof: { name: 'A roof', at: (x: number) => 0.7 - 4 * Math.abs(x - 0.4) },
  spikes: { name: 'Three posts', at: (x: number) => ([0.2, 0.55, 0.8].some((c) => Math.abs(x - c) < 0.008) ? [0.5, 0.9, 0.3][[0.2, 0.55, 0.8].findIndex((c) => Math.abs(x - c) < 0.008)] : -0.9) },
  none: { name: 'Clear the ground', at: () => -1.1 },
} as const;
export function RopeDemo() {
  const [land, setLand] = useState<Curve>(() => sample(LANDS.hills.at));
  const [weight, setWeight] = useState(0);
  const last = useRef<Float64Array | null>(null);
  const rope = useMemo(() => {
    const u = heavyRope(land, weight, weight ? 420 : 0, weight ? last.current ?? undefined : undefined);
    last.current = u;
    return u;
  }, [land, weight]);
  const touch = rope.map((v, i) => (v - land[i] < 0.004 ? 1 : 0));
  const pieces = touch.reduce((s, v, i) => s + (v && !touch[i - 1] ? 1 : 0), 0);
  return (
    <DemoFrame>
      <SketchPad
        f={land}
        onDraw={setLand}
        colour={INK.crowd}
        name="The ground, with a rope stretched over it"
        axes={{ y: [-1.2, 1.2] }}
        height={(w) => clamp(w * 0.5, 230, 360)}
        under={(ctx, c) => between(ctx, c, land, -1.2, INK.crowdSoft)}
        over={(_, c) => {
          c.curve([[0, 0], ...pointsOf(rope), [1, 0]], INK.one, 3);
          touch.forEach((v, i) => v && c.dot((i + 0.5) / N, rope[i], INK.out, 2.6));
          c.dot(0, 0, INK.exact, 6);
          c.dot(1, 0, INK.exact, 6);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>the ground: draw it</Key>
          <Key colour={INK.one}>the rope</Key>
          <Key colour={INK.out} dot>where it touches</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(LANDS) as (keyof typeof LANDS)[]).map((k) => <ActionButton key={k} onClick={() => setLand(sample(LANDS[k].at))}>{LANDS[k].name}</ActionButton>)}
        </div>
        <LabeledSlider label="Weight of the rope" value={weight} min={0} max={30} onValueChange={setWeight} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(ropeEnergy(rope, weight), 2)} label="energy of the rope" />
          <DemoStat value={`${fmt((100 * touch.reduce((s, v) => s + v, 0)) / N, 0)}%`} label="of its length on the ground" />
          <DemoStat value={pieces} label="separate places where it touches" />
        </div>
        <Callout>
          {pieces === 0
            ? weight ? <>Nothing is in the way, so the rope hangs in a parabola.</> : <>Nothing is in the way, and the rope runs straight.</>
            : <>Out of infinitely many curves above the ground, the rope finds the one with least energy, and there is only one. {weight ? 'Between its supports it sags in parabolas.' : 'Where it touches nothing it runs straight.'} Nobody told it where to touch: that comes out of the solution.</>}
        </Callout>
        <DemoNote>Energy here is ∫ ½<em>u</em>′² + weight · <em>u</em>, right for a rope that is nearly level. With this energy as the square of a length, the rope is the point nearest to a parabola (with no weight, to 0) in a closed convex set of functions, so the theorem on nearest points says that it exists and is the only one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
