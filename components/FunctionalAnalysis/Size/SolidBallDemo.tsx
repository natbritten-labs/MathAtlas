'use client';

import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { LEAST, MOST, polar, SOLIDS, symmetricHull, type Solid, type Vec3 } from '@/lib/functional-analysis/solids';
import { Callout, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, SMALL, Stage } from '../shared/kit';

type Id = keyof typeof SOLIDS;
const IDS = Object.keys(SOLIDS) as Id[];
function model(s: Solid | null, tint: string, chosen: { face?: number; corner?: number }) {
  const group = new THREE.Group();
  if (!s) return group;
  const points = (list: number[]) => list.map((q) => new THREE.Vector3(...s.corners[q]));
  s.faces.forEach((f, k) => {
    const p = points(f.loop);
    const pos: number[] = [];
    for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) pos.push(q.x, q.y, q.z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const on = k === chosen.face;
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: on ? INK.two : tint, transparent: true, opacity: on ? 0.95 : 0.5, side: THREE.DoubleSide, roughness: 0.6, depthWrite: on })));
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: '#e2e8f0' })));
  });
  s.corners.forEach((c, k) => {
    const on = k === chosen.corner;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(on ? 0.1 : 0.04, 16, 12), new THREE.MeshStandardMaterial({ color: on ? INK.two : '#e2e8f0' }));
    ball.position.set(...c);
    group.add(ball);
  });
  return group;
}
export function SolidBallDemo() {
  const [id, setId] = useState<Id>('twenty');
  const [pull, setPull] = useState(1);
  const [tall, setTall] = useState(1);
  const [face, setFace] = useState(0);
  const solid = useMemo(() => {
    const pts = SOLIDS[id].points.map(([x, y, z], i): Vec3 => { const k = i ? 1 : pull; return [k * x, k * y, k * z * tall]; });
    return symmetricHull(pts);
  }, [id, pull, tall]);
  const dual = useMemo(() => (solid ? polar(solid) : null), [solid]);
  const f = solid ? Math.min(face, solid.faces.length - 1) : 0;
  // The corner of the dual that is the chosen face's direction.
  const twin = solid && dual ? dual.corners.findIndex((c) => Math.hypot(...c.map((v, k) => v - solid.faces[f].n[k])) < 1e-5) : -1;
  const product = solid && dual ? solid.volume * dual.volume : 0;
  const key = `${id}-${pull}-${tall}-${f}`;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A unit ball in space" tone={INK.crowd}>
          <Scene3D label="A symmetric solid with flat faces" build={() => model(solid, INK.crowd, { face: f })} contentKey={`a${key}`} height={300} distance={5.6} />
        </Panel>
        <Panel title="Its dual ball" tone={INK.aid}>
          <Scene3D label="The dual solid: a corner for each face" build={() => model(dual, INK.aid, { corner: twin })} contentKey={`b${key}`} height={300} distance={5.6} />
        </Panel>
      </Pair>
      <Stage
        label={`Volume product ${fmt(product, 2)}, between ${fmt(LEAST, 2)} and ${fmt(MOST, 2)}`}
        height={() => 78}
        draw={(ctx, w) => {
          const [l, r] = [16, w - 16];
          const X = (v: number) => l + ((v - 10) / 8) * (r - l);
          line(ctx, X(LEAST), 34, X(MOST), 34, INK.axis, 5);
          line(ctx, X(LEAST), 24, X(LEAST), 44, INK.exact, 2);
          line(ctx, X(MOST), 24, X(MOST), 44, INK.exact, 2);
          line(ctx, X(clamp(product, 10, 18)), 18, X(clamp(product, 10, 18)), 50, INK.one, 5);
          label(ctx, 'volume × dual volume', l, 10, INK.dim, 'left', SMALL);
          label(ctx, `cube ${fmt(LEAST, 2)}`, X(LEAST), 62, INK.text, 'center', SMALL);
          label(ctx, `round ball ${fmt(MOST, 2)}`, X(MOST), 62, INK.text, 'center', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>all vectors of length at most 1</Key>
          <Key colour={INK.aid}>all functionals with values at most 1 on them</Key>
          <Key colour={INK.two}>a face, and the corner that goes with it</Key>
        </Legend>
        <OptionGroup aria-label="Solid" value={id} onValueChange={(v) => { setId(v); setFace(0); }} options={IDS.map((k) => ({ value: k, label: SOLIDS[k].name }))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Face to light up" value={f + 1} min={1} max={solid?.faces.length ?? 1} onValueChange={(v) => setFace(v - 1)} />
          <LabeledSlider label="Pull out one pair of corners" value={pull} min={1} max={1.8} step={0.05} onValueChange={setPull} displayValue={`× ${fmt(pull, 2)}`} />
          <LabeledSlider label="Stretch upwards" value={tall} min={0.5} max={1.6} step={0.05} onValueChange={setTall} displayValue={`× ${fmt(tall, 2)}`} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={solid?.faces.length ?? 0} label="faces" />
          <DemoStat value={dual?.corners.length ?? 0} label="corners of the dual" />
          <DemoStat value={solid?.corners.length ?? 0} label="corners" />
          <DemoStat value={dual?.faces.length ?? 0} label="faces of the dual" />
        </div>
        <Callout>
          The face and the corner in yellow are the same object: that corner is the one functional equal to 1 all over the face. Stretch the ball and the dual shrinks the other way, so the product of their volumes stays at {fmt(product, 2)}. {pull > 1 ? 'Pulling at one pair of corners does change it.' : 'Pulling at one pair of corners is different: try it.'}
        </Callout>
        <DemoNote>Any solid that is convex, symmetric about its middle and has room inside is the unit ball of some norm. The product of the volumes can’t exceed the round ball’s (Blaschke for three dimensions, Santaló for all) or fall below the cube’s. In three dimensions that last bound is a theorem of Iriyeh and Shibata, published in 2020. In higher dimensions it is Mahler’s conjecture, for which OpenAI released a proof written in Lean in October 2026; it was re-run by MathVet, an independent reviewer, and is not yet refereed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
