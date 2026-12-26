'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { carry, CUBE_FACES, regular4, slice4, turnAll } from '@/lib/polytopes/four';
import { orderLoop } from '@/lib/polytopes/hull';
import { edgesOf } from '@/lib/polytopes/solids';
import { mix, unit } from '@/lib/polytopes/vec';
import { Callout, fmt, INK, LabeledSlider, Pair, Panel, PlayButtons, plural, sideName, useRunning, useSimLoop } from '../shared/kit';
import { solidOfSlice } from '../shared/four';
import { Scene3, type Shape3 } from '../shared/Scene3';

type Way = 'side' | 'edge' | 'corner';
const CORNERS = [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => [x / Math.sqrt(3), y / Math.sqrt(3), z / Math.sqrt(3)])));
const TOWARDS: Record<Way, [number[], number[]]> = { side: [[0, 0, 1], [0, 0, 0, 1]], edge: [[1, 0, 1], [0, 0, 1, 1]], corner: [[1, 1, 1], [1, 1, 1, 1]] };
/** A cube visits a flat world while a tesseract visits ours, at the same moment and the same way round. */
export function VisitorDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const [way, setWay] = useState<Way>('corner');
  const [level, setLevel] = useState(-0.35);
  const [running, setRunning] = useRunning(false);
  useSimLoop((dt) => setLevel((l) => (l + 0.28 * dt > 1.05 ? -1.05 : l + 0.28 * dt)), running, frame);
  // The visitor moves down through the world as the level goes up.
  const flat = useMemo(() => {
    const faces = CUBE_FACES.map((f) => f.slice());
    const at = turnAll(carry(unit(TOWARDS[way][0]), [0, 0, 1]), CORNERS);
    const h = at.some((p) => Math.abs(p[2] - level) < 1e-7) ? level + 1e-6 : level;
    const cut = edgesOf(faces).flatMap(([a, b]) => ((at[a][2] - h) * (at[b][2] - h) < 0 ? [mix(at[a], at[b], (h - at[a][2]) / (at[b][2] - at[a][2]))] : []));
    const loop = cut.length > 2 ? orderLoop(cut, cut.map((_, i) => i), [0, 0, 1]).map((i) => [cut[i][0], cut[i][1], 0]) : [];
    const put = (p: number[]) => [p[0], p[2] - h, -p[1]];
    const g = 1.45;
    const shape: Shape3 = {
      faces: [
        { loop: [[-g, 0, -g], [g, 0, -g], [g, 0, g], [-g, 0, g]], colour: INK.cut, alpha: 0.16 },
        ...faces.map((f) => ({ loop: f.map((i) => put(at[i])), colour: INK.partner, alpha: 0.16 })),
        ...(loop.length ? [{ loop: loop.map(([x, y]) => [x, 0, -y]), colour: INK.answer }] : []),
      ],
      rods: [
        ...edgesOf(faces).map(([a, b]) => ({ from: put(at[a]), to: put(at[b]), colour: INK.partner, r: 0.014 })),
        ...loop.map((p, i) => ({ from: [p[0], 0, -p[1]], to: [loop[(i + 1) % loop.length][0], 0, -loop[(i + 1) % loop.length][1]], colour: INK.answer, r: 0.022 })),
      ],
    };
    return { shape, sides: loop.length };
  }, [way, level]);
  const space = useMemo(() => {
    const s = regular4('8');
    const cut = slice4(s, turnAll(carry(unit(TOWARDS[way][1]), [0, 0, 0, 1]), s.points), level);
    return { shape: solidOfSlice(cut), n: cut.polygons.length, corners: cut.corners, kinds: [...new Set(cut.polygons.map((p) => p.points.length))].sort((a, b) => a - b) };
  }, [way, level]);
  return (
    <DemoFrame>
      <div ref={frame}>
        <Pair>
          <Panel title="A cube falls through a flat world" tone={INK.partner}>
            <Scene3 label="A cube crossing a flat world, with the slice in yellow" height={(w) => Math.min(380, Math.max(250, w * 0.8))} reach={1.6} shape={flat.shape} />
          </Panel>
          <Panel title="A tesseract falls through our space" tone={INK.shape}>
            <Scene3 label="The part of a tesseract that is in our space" height={(w) => Math.min(380, Math.max(250, w * 0.8))} reach={1.15} shape={space.shape} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Way round" value={way} onValueChange={setWay} options={[{ value: 'side', label: 'Flat side first' }, { value: 'edge', label: 'Slanted: two sides first' }, { value: 'corner', label: 'Corner first' }]} />
        <LabeledSlider label="How far it has fallen" value={level} min={-1.05} max={1.05} step={0.01} displayValue={fmt(level)} onValueChange={(v) => { setRunning(false); setLevel(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout>
          {flat.sides || space.n
            ? `The people of the flat world see ${flat.sides ? `a ${flat.sides === 4 ? 'four-sided shape' : sideName(flat.sides)} and nothing more` : 'nothing'}. We see ${space.n ? `a solid with ${plural(space.n, 'side')} and ${plural(space.corners, 'corner')}, whose sides are ${space.kinds.map((k) => ({ 3: 'triangles', 4: 'four-sided', 5: 'pentagons', 6: 'hexagons' })[k] ?? `${k}-sided`).join(' and ')}` : level < 0 ? 'nothing yet: this way round the tesseract is thinner than the cube, and it arrives later' : 'nothing any more: this way round the tesseract is thinner than the cube, and it has gone already'}.${way === 'corner' && Math.abs(level) < 0.04 && space.n === 8 ? ' Halfway through, corner first, the cube shows a regular hexagon and the tesseract a regular octahedron.' : ''}`
            : `Nothing to see in either world: the visitors are ${level < 0 ? 'still above' : 'already below'}.`}
        </Callout>
        <DemoNote>Both pictures show slices here, not shadows. The two visitors have all their corners at distance 1 from their middles, so they are not the same size along an edge.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
