'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { aroundCorners, counts, fromWord, meshFromPoints, missingAngles, ring, type Mesh } from '@/lib/polytopes/solids';
import { direction, dot, norm, random, scale, sub } from '@/lib/polytopes/vec';
import { blend } from '../shared/four';
import { Callout, disc, fmt, INK, LabeledSlider, Pair, Panel, Stage, tag } from '../shared/kit';
import { Scene3, type Eye, type Hit } from '../shared/Scene3';
import { sized, solid } from '../shared/solid';

const loose = (seed: number): Mesh => {
  const rnd = random(seed);
  return meshFromPoints(Array.from({ length: 9 }, () => scale(direction(3, rnd), 0.75 + 0.25 * rnd())));
};
const SOLIDS: Record<string, { name: string; mesh: Mesh }> = {
  loose: { name: 'Pull it about', mesh: loose(12) },
  cube: { name: 'Cube', mesh: sized(fromWord('C')) },
  icosahedron: { name: 'Icosahedron', mesh: sized(fromWord('I')) },
  football: { name: 'Football', mesh: sized(fromWord('tI')) },
  ring: { name: 'Ring', mesh: sized(ring()) },
};
const deg = (v: number) => (v * 180) / Math.PI;
/** The angle missing at each corner, and what all of them add up to. */
export function MissingAngleDemo() {
  const [id, setId] = useState('loose');
  const [own, setOwn] = useState<Mesh>(SOLIDS.loose.mesh);
  const [pick, setPick] = useState(0);
  const mesh = id === 'loose' ? own : SOLIDS[id].mesh;
  const miss = useMemo(() => missingAngles(mesh), [mesh]);
  const v = Math.min(pick, mesh.points.length - 1);
  const total = deg(miss.reduce((a, b) => a + b, 0));
  const most = Math.max(...miss.map(Math.abs));
  const colour = (i: number) => (miss[i] < 0 ? INK.wrong : blend('#475569', INK.answer, 0.15 + (0.85 * miss[i]) / most));
  const shape = useMemo(() => {
    const s = solid(mesh, { colour: INK.shape, alpha: 0.85, corners: (i) => (miss[i] < 0 ? INK.wrong : blend('#475569', INK.answer, 0.15 + (0.85 * miss[i]) / most)), cornerIds: true });
    s.balls!.forEach((b, i) => (b.r = i === v ? 0.075 : mesh.points.length > 30 ? 0.035 : 0.05));
    return s;
  }, [mesh, miss, most, v]);
  const angles = useMemo(() => aroundCorners(mesh)[v].map((k) => {
    const f = mesh.faces[k];
    const i = f.indexOf(v);
    const [a, b] = [sub(mesh.points[f[(i + 1) % f.length]], mesh.points[v]), sub(mesh.points[f[(i + f.length - 1) % f.length]], mesh.points[v])];
    return Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (norm(a) * norm(b)))));
  }), [mesh, v]);
  const wedges = useMemo(() => {
    // A face that is itself dented at this corner takes the long way round.
    const sum = angles.reduce((a, b) => a + b, 0);
    const want = 2 * Math.PI - miss[v];
    if (Math.abs(sum - want) < 1e-6) return angles;
    return angles.map((a) => (Math.abs(sum - 2 * a + 2 * Math.PI - want) < 1e-6 ? 2 * Math.PI - a : a));
  }, [angles, miss, v]);
  const grab = (hit: Hit, eye: Eye) => {
    if (hit.kind !== 'ball') return null;
    setPick(hit.id);
    if (id !== 'loose') return null;
    const start = own.points.map((p) => p.slice());
    return { move: (x: number, y: number) => {
      const to = eye.beside(x, y, start[hit.id]);
      const l = norm(to);
      const next = meshFromPoints(start.map((p, i) => (i === hit.id ? scale(to, Math.min(1.15, l) / (l || 1)) : p)));
      if (next.faces.length < 4) return;
      setOwn(next);
      const at = next.points.findIndex((p) => Math.abs(norm(sub(p, scale(to, Math.min(1.15, l) / (l || 1))))) < 1e-9);
      if (at >= 0) setPick(at);
    } };
  };
  const c = counts(mesh);
  const over = miss[v] < 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={id === 'loose' ? 'Drag a corner, or tap one' : 'Tap a corner'} tone={INK.shape}>
          <Scene3 label="A solid whose corners are coloured by the angle missing there" height={(w) => Math.min(400, Math.max(280, w * 0.9))} reach={1.18} shape={shape} grab={grab} onTap={(h) => h.kind === 'ball' && setPick(h.id)} />
        </Panel>
        <Panel title="The faces at that corner, laid flat" tone={INK.answer}>
          <Stage
            label="The angles that meet at the chosen corner, with the gap"
            height={(w) => Math.min(400, Math.max(260, w * 0.8))}
            draw={(ctx, w, h) => {
              const r = Math.min(w, h) * 0.36;
              const [x, y] = [w / 2, h / 2];
              let at = miss[v] > 0 ? miss[v] / 2 : 0;
              wedges.forEach((a, i) => {
                ctx.beginPath();
                ctx.moveTo(x, y);
                // Too much paper: the last piece is drawn larger, lying over the first.
                const R = over && i === wedges.length - 1 ? r * 1.12 : r;
                ctx.arc(x, y, R, -at, -at - a, true);
                ctx.closePath();
                ctx.fillStyle = over && i === wedges.length - 1 ? INK.wrongSoft : INK.shapeSoft;
                ctx.strokeStyle = over && i === wedges.length - 1 ? INK.wrong : INK.shape;
                ctx.lineWidth = 2;
                ctx.fill();
                ctx.stroke();
                at += a;
              });
              if (miss[v] > 0) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.arc(x, y, r, miss[v] / 2, -miss[v] / 2, true);
                ctx.closePath();
                ctx.fillStyle = INK.answerSoft;
                ctx.fill();
                tag(ctx, w, `${fmt(deg(miss[v]), 1)}° missing`, Math.min(w - 50, x + r * 0.95), y, INK.answer);
              } else tag(ctx, w, `${fmt(-deg(miss[v]), 1)}° too much`, x, y + r + 18, INK.wrong);
              disc(ctx, x, y, 6, colour(v));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Solid" value={id} onValueChange={(n) => { setId(n); setPick(0); }} options={Object.entries(SOLIDS).map(([value, s]) => ({ value, label: s.name }))} />
        <LabeledSlider label="Corner" value={v + 1} min={1} max={mesh.points.length} displayValue={`${v + 1} of ${mesh.points.length}`} onValueChange={(n) => setPick(n - 1)} />
        {id === 'loose' && <ActionButton onClick={() => setOwn(loose(Math.floor(Math.random() * 1e6)))}>Another loose solid</ActionButton>}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(deg(miss[v]), 1)}°`} label="missing at this corner" />
          <DemoStat value={`${fmt(total, 1)}°`} label={`missing at all ${c.V} together`} />
          <DemoStat value={c.V - c.E + c.F} label="V − E + F" />
        </div>
        <Callout>
          {id === 'ring'
            ? 'A ring is different. At its inner corners there is too much paper, not too little, and it just makes up for what is missing outside. The total is 0°, and V − E + F is 0 as well.'
            : `${over ? 'This corner has too much paper. ' : ''}The total is 720°, two full turns, for this solid and for every other one without a tunnel. ${id === 'loose' ? 'Pull a corner out into a spike: its own missing angle grows, and the others give up just as much.' : 'Few corners must each miss a lot, and many corners only a little.'}`}
        </Callout>
        <DemoNote>Yellow corners miss the most. For a solid without dents, every corner misses something: that is why paper has to be cut at each of them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
