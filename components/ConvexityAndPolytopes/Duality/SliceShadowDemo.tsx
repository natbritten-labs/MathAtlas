'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { hull2, polar, type P2 } from '@/lib/polytopes/flat';
import { dual, edgesOf, fromWord, meshFromPoints, type Mesh } from '@/lib/polytopes/solids';
import { add, cross, direction, dot, mix, norm, random, scale, unit } from '@/lib/polytopes/vec';
import { Callout, disc, fmt, frame2, INK, Key, LabeledSlider, Legend, Pair, Panel, plural, polygon, Stage } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const rough = (seed: number): Mesh => {
  const rnd = random(seed);
  return meshFromPoints(Array.from({ length: 11 }, () => scale(direction(3, rnd), 0.9 + 0.35 * rnd())));
};
const FORMS = [{ value: 'C', label: 'Cube' }, { value: 'O', label: 'Octahedron' }, { value: 'I', label: 'Icosahedron' }, { value: 'own', label: 'Rough stone' }];
/** Cut a solid through its middle: the slice is the partner of the partner's shadow. */
export function SliceShadowDemo() {
  const [form, setForm] = useState('C');
  const [seed, setSeed] = useState(5);
  const [lean, setLean] = useState(38);
  const [round, setRound] = useState(25);
  const twin = useRef<{ turn: number[][] | null }>({ turn: null });
  const K = useMemo(() => (form === 'own' ? rough(seed) : fromWord(form)), [form, seed]);
  const D = useMemo(() => dual(K), [K]);
  const got = useMemo(() => {
    const [a, b] = [(lean * Math.PI) / 180, (round * Math.PI) / 180];
    // A hair off the exact angle keeps the plane from running along an edge.
    const n = unit([Math.sin(a) * Math.cos(b) + 1.3e-7, Math.cos(a) + 0.7e-7, Math.sin(a) * Math.sin(b) + 1.9e-7]);
    const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const v = cross(n, u);
    const flat = (p: readonly number[]): P2 => [dot(p, u), dot(p, v)];
    const back = ([x, y]: P2) => add(scale(u, x), scale(v, y));
    const cut = hull2(edgesOf(K.faces).flatMap(([i, j]) => {
      const [p, q] = [dot(K.points[i], n), dot(K.points[j], n)];
      return p * q < 0 ? [flat(mix(K.points[i], K.points[j], p / (p - q)))] : [];
    }));
    const shadow = hull2(D.points.map(flat));
    const partner = polar(cut);
    return { n, u, v, back, cut, shadow, partner };
  }, [K, D, lean, round]);
  const off = got.partner ? Math.max(...got.partner.map((p) => Math.min(...got.shadow.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))))) : 0;
  const plane = (size: number): NonNullable<Shape3['faces']>[number] => ({ loop: ([[size, size], [-size, size], [-size, -size], [size, -size]] as P2[]).map(got.back), colour: INK.cut, alpha: 0.14 });
  const loop = (pts: P2[], colour: string) => pts.map((p, i) => ({ from: got.back(p), to: got.back(pts[(i + 1) % pts.length]), colour, r: 0.022 }));
  const first = useMemo<Shape3>(() => {
    const s = solid(K, { colour: INK.shape, alpha: 0.28, edge: INK.shape });
    return { faces: [...s.faces!, plane(1.5), { loop: got.cut.map(got.back), colour: INK.answer, alpha: 0.85 }], rods: [...s.rods!, ...loop(got.cut, INK.answer)] };
    // The helpers only read `got`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [K, got]);
  const second = useMemo<Shape3>(() => {
    const s = solid(D, { colour: INK.partner, alpha: 0.28, edge: INK.partner });
    const rays = D.points.map((p) => ({ from: p, to: got.back([dot(p, got.u), dot(p, got.v)]), colour: '#64748b', r: 0.005 }));
    return { faces: [...s.faces!, plane(1.5), { loop: got.shadow.map(got.back), colour: '#c4b5fd', alpha: 0.6 }], rods: [...s.rods!, ...rays, ...loop(got.shadow, '#c4b5fd')] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [D, got]);
  const reach = Math.max(...got.cut.concat(got.shadow).map((p) => Math.hypot(...p))) * 1.12;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The solid, sliced through its middle" tone={INK.answer}>
          <Scene3 label="A solid with a slice through its middle" height={(w) => Math.min(360, Math.max(260, w * 0.85))} reach={1.06 * Math.max(1.5, ...K.points.map(norm))} shape={first} twin={twin.current} />
        </Panel>
        <Panel title="Its partner, and the shadow it throws on the same plane" tone="#c4b5fd">
          <Scene3 label="The partner solid and its shadow" height={(w) => Math.min(360, Math.max(260, w * 0.85))} reach={1.06 * Math.max(1.5, ...D.points.map(norm))} shape={second} twin={twin.current} />
        </Panel>
      </Pair>
      <Stage
        label="The slice, the shadow, and the partner of the slice, in one plane"
        height={(w) => Math.min(330, Math.max(270, w * 0.5))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, reach);
          polygon(ctx, f, got.shadow, 'rgba(196, 181, 253, 0.16)', '#c4b5fd', 5);
          polygon(ctx, f, got.cut, INK.answerSoft, INK.answer, 2.4);
          if (got.partner) polygon(ctx, f, got.partner, null, INK.law, 2, [6, 5]);
          disc(ctx, f.X(0), f.Y(0), 3, INK.law);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Solid" value={form} onValueChange={setForm} options={FORMS} />
        {form === 'own' && <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Another stone</ActionButton>}
        <LabeledSlider label="Tilt the plane" value={lean} min={0} max={90} displayValue={`${lean}°`} onValueChange={setLean} />
        <LabeledSlider label="Turn the plane" value={round} min={0} max={360} displayValue={`${round}°`} onValueChange={setRound} />
        <Legend>
          <Key colour={INK.answer}>the slice</Key>
          <Key colour="#c4b5fd">shadow of the partner</Key>
          <Key colour={INK.law} dashed>partner of the slice, worked out in the plane</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={got.cut.length} label="corners of the slice" />
          <DemoStat value={got.shadow.length} label="corners of the shadow" />
          <DemoStat value={off < 1e-4 ? 'none' : fmt(off, 4)} label="distance between the dashed line and the shadow" />
        </div>
        <Callout>
          {`The slice has ${plural(got.cut.length, 'side')}, and the shadow has ${plural(got.shadow.length, 'corner')}. Work out the partner of the slice in its own plane, without looking at the second solid at all, and you get the outline of the shadow. Tilt the plane: they never part.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
