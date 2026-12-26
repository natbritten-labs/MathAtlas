'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { meshFromPoints, type Mesh } from '@/lib/polytopes/solids';
import { net, overlaps, randomHanging, steepestHanging, type Hanging } from '@/lib/polytopes/unfold';
import { direction, random } from '@/lib/polytopes/vec';
import { Callout, INK, LabeledSlider, Pair, Panel, plural, polygon, Stage, type Frame2 } from '../shared/kit';
import { Scene3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

type Kind = 'round' | 'flat' | 'needle';
const STRETCH: Record<Kind, number[]> = { round: [1, 1, 1], flat: [1.25, 0.28, 1.25], needle: [0.42, 1.45, 0.42] };
const make = (kind: Kind, corners: number, seed: number): Mesh => {
  const rnd = random(seed * 977 + corners * 31);
  return meshFromPoints(Array.from({ length: corners }, () => direction(3, rnd).map((v, i) => v * STRETCH[kind][i])));
};
interface Tally { tried: number; bad: number; parent: Hanging }
/** Cut solids open at random and see how often the paper runs into itself. */
export function HuntOverlapDemo() {
  const [kind, setKind] = useState<Kind>('needle');
  const [corners, setCorners] = useState(16);
  const [seed, setSeed] = useState(16);
  const mesh = useMemo(() => make(kind, corners, seed), [kind, corners, seed]);
  const key = `${kind}${corners}/${seed}`;
  const first = useMemo<Tally>(() => ({ tried: 1, bad: overlaps(net(mesh, randomHanging(mesh, 0, random(5)))).length ? 1 : 0, parent: randomHanging(mesh, 0, random(5)) }), [mesh]);
  const [state, setState] = useState<{ key: string; tally: Tally } | null>(null);
  const t = state?.key === key ? state.tally : first;
  const flat = useMemo(() => net(mesh, t.parent), [mesh, t.parent]);
  const pairs = useMemo(() => overlaps(flat), [flat]);
  const shape = useMemo(() => solid(mesh, { colour: INK.shape }), [mesh]);
  const bad = new Set(pairs.flat());
  const go = (times: number, want?: boolean) => {
    const root = Math.floor(Math.random() * mesh.faces.length);
    let { tried, bad: b } = t;
    let parent = t.parent;
    for (let i = 0; i < times; i++) {
      parent = randomHanging(mesh, root, Math.random);
      const over = overlaps(net(mesh, parent)).length > 0;
      tried++;
      if (over) b++;
      if (want === over) break;
    }
    setState({ key, tally: { tried, bad: b, parent } });
  };
  const steep = () => {
    // Up is the direction in which the cuts climb. Forty directions are tried.
    let best: Hanging | null = null;
    for (let i = 0; i < 40; i++) {
      const p = steepestHanging(mesh, 0, direction(3, Math.random));
      best = p;
      if (!overlaps(net(mesh, p)).length) break;
    }
    if (best) setState({ key, tally: { ...t, parent: best } });
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The solid" tone={INK.shape}>
          <Scene3 label={`A solid with ${corners} corners`} height={(w) => Math.min(400, Math.max(260, w * 0.9))} reach={1.5} shape={shape} />
        </Panel>
        <Panel title="Cut open and laid flat; overlapping faces in orange" tone={INK.wrong}>
          <Stage
            label={pairs.length ? 'A net that overlaps itself' : 'A net without overlaps'}
            height={(w) => Math.min(400, Math.max(260, w * 0.9))}
            draw={(ctx, w, h) => {
              const all = flat.flat();
              const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
              const k = Math.min((w - 24) / (x1 - x0), (h - 24) / (y1 - y0));
              const f: Frame2 = { k, X: (x) => w / 2 + k * (x - (x0 + x1) / 2), Y: (y) => h / 2 - k * (y - (y0 + y1) / 2), at: () => [0, 0] };
              flat.forEach((p, i) => !bad.has(i) && polygon(ctx, f, p, INK.shapeSoft, INK.shape, 1.2));
              flat.forEach((p, i) => bad.has(i) && polygon(ctx, f, p, 'rgba(251, 146, 60, 0.45)', INK.wrong, 1.8));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Kind of solid" value={kind} onValueChange={setKind} options={[{ value: 'round', label: 'Round' }, { value: 'flat', label: 'Flat' }, { value: 'needle', label: 'Long and thin' }]} />
        <LabeledSlider label="Corners" value={corners} min={6} max={40} onValueChange={setCorners} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => go(1)}>Cut at random</ActionButton>
          <ActionButton onClick={() => go(100)}>100 random cuts</ActionButton>
          <ActionButton onClick={() => go(400, false)}>Look for a cut that works</ActionButton>
          <ActionButton onClick={steep}>Cut where it is steepest</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Another solid</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${t.bad} of ${t.tried}`} label="random cuts of this solid that overlap" />
          <DemoStat value={pairs.length} label="overlapping pairs in this net" alarming={pairs.length > 0} />
        </div>
        <Callout>
          {pairs.length
            ? `This one cannot be cut from one sheet: ${plural(pairs.length, 'pair')} of faces ${pairs.length === 1 ? 'wants' : 'want'} the same bit of paper. ${t.tried > 20 && t.bad / t.tried > 0.5 ? 'With this many corners, most random cuts fail like this.' : 'Look for a cut that works.'}`
            : `This cut works. ${t.tried > 20 ? `Of the ${plural(t.tried, 'random cut')} so far, ${t.bad} did not.` : 'Try a hundred random ones to see how lucky it was.'}`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
