'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { countDots, reeve, through, valueAt } from '@/lib/polytopes/dots';
import { meshFromPoints, volume } from '@/lib/polytopes/solids';
import { scale, sub } from '@/lib/polytopes/vec';
import { Callout, fmt, INK, Key, LabeledSlider, Legend } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';
import { polynomial } from './GrowDemo';

type Kind = 'reeve' | 'cube' | 'octahedron' | 'corner' | 'pyramid';
const KINDS: { value: Kind; label: string }[] = [{ value: 'reeve', label: 'Reeve’s tetrahedron' }, { value: 'cube', label: 'Cube' }, { value: 'octahedron', label: 'Octahedron' }, { value: 'corner', label: 'Corner of a cube' }, { value: 'pyramid', label: 'Pyramid' }];
const POINTS: Record<Exclude<Kind, 'reeve'>, number[][]> = {
  cube: [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z]))),
  octahedron: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
  corner: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
  pyramid: [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [0, 0, 1]],
};
const KEEP = 600;
/** Dots in solids: Pick's rule breaks, the polynomial does not. */
export function SolidDotsDemo() {
  const [kind, setKind] = useState<Kind>('reeve');
  const [tall, setTall] = useState(5);
  const [t, setT] = useState(1);
  const pts = useMemo(() => (kind === 'reeve' ? reeve(tall) : POINTS[kind]), [kind, tall]);
  const law = useMemo(() => through([0, 1, 2, 3].map((k) => countDots(pts, k).all)), [pts]);
  const now = useMemo(() => countDots(pts, t, KEEP), [pts, t]);
  const mesh = useMemo(() => meshFromPoints(pts), [pts]);
  const scene = useMemo<{ shape: Shape3; reach: number }>(() => {
    const zs = pts.map((p) => p[2]);
    const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
    const hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
    const c = lo.map((v, k) => ((v + hi[k]) / 2) * t);
    // Up is up: the third coordinate is drawn upwards.
    const place = (p: readonly number[]) => {
      const [x, y, z] = sub(p, c);
      return [x, z, -y];
    };
    const reach = 1.08 * Math.max(...pts.map((p) => Math.hypot(...place(scale(p, t)))));
    const s = solid({ points: mesh.points.map((p) => place(scale(p, t))), faces: mesh.faces }, { colour: INK.shape, alpha: 0.28, edge: '#fecdd3', r: 0.006 * reach });
    const r = Math.min(0.1, 0.045 * reach);
    s.balls = now.list.map((d) => ({ at: place(d.at), colour: d.inner ? INK.answer : INK.partner, r }));
    if (kind === 'reeve' && t === 1) {
      // The grid of dots around it, so that one can see how it slips between them.
      for (let x = 0; x <= 1; x++) for (let y = 0; y <= 1; y++) for (let z = 0; z <= Math.max(...zs); z++) {
        if (!now.list.some((d) => d.at[0] === x && d.at[1] === y && d.at[2] === z)) s.balls.push({ at: place([x, y, z]), colour: '#475569', r: r * 0.6 });
      }
    }
    return { shape: s, reach };
  }, [pts, mesh, now, t, kind]);
  const size = volume(mesh);
  const pick = kind === 'reeve';
  const odd = law[1].top < 0;
  return (
    <DemoFrame>
      <Scene3 label={`A solid with ${now.all} dots`} height={(w) => Math.min(500, Math.max(330, w * 0.62))} reach={scene.reach} shape={scene.shape} />
      <DemoControls>
        <OptionGroup aria-label="Solid" value={kind} onValueChange={(v) => { setKind(v); if (v !== 'reeve' && t === 1) setT(3); if (v === 'reeve') setT(1); }} options={KINDS} />
        {pick && <LabeledSlider label="Height of the fourth corner" value={tall} min={1} max={20} onValueChange={setTall} />}
        <LabeledSlider label="Size t" value={t} min={1} max={5} onValueChange={setT} />
        <Legend>
          <Key colour={INK.partner} dot>dots on the surface</Key>
          <Key colour={INK.answer} dot>dots inside</Key>
          {pick && t === 1 && <Key colour="#475569" dot>dots it misses</Key>}
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${now.all - now.inner} + ${now.inner}`} label="dots on the surface, and inside" />
          <DemoStat value={fmt(size * t ** 3, 2)} label="volume at this size" />
          <DemoStat value={-valueAt(law, -t)} label="dots inside, from the polynomial at −t" />
        </div>
        <p className="overflow-x-auto rounded-lg bg-slate-900/60 px-3 py-2 text-center font-mono text-sm text-rose-300">dots at size t = {polynomial(law)}</p>
        <Callout>
          {pick && t === 1
            ? `Four dots, all of them corners, whatever the height. But the volume is ${tall}/6 and grows with it. So no rule can find the volume from the dots at this size alone. Now try larger sizes.`
            : `Four counts, at sizes 0 to 3, fix the polynomial. Its first coefficient is the volume at size 1, ${fmt(size, 3)}.${odd ? ' Look at the last t: its coefficient is below zero. In the plane that never happens.' : ''}`}
        </Callout>
        <DemoNote>All dots are counted exactly, in whole numbers.{now.all > KEEP ? ` Only the first ${KEEP} are drawn.` : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
