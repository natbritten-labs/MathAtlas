'use client';

import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { tent } from '@/lib/functional-analysis/calculus';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, sci, Stage, tens, trace } from '../shared/kit';

type D = '1' | '2' | '3';
const WHERE: Record<D, string> = { '1': 'A string', '2': 'A sheet', '3': 'Solid jelly' };
function cloth(d: 1 | 2 | 3, r: number) {
  const { height } = tent(d, r);
  const group = new THREE.Group();
  const [rings, parts] = [90, 72];
  const pos: number[] = [];
  const index: number[] = [];
  // Rings crowd together near the pole, where the cloth is steep.
  const far = (i: number) => (i / rings) ** 2.6;
  if (d === 1) {
    for (let i = -rings; i <= rings; i++) for (const z of [-0.12, 0.12]) { const x = Math.sign(i) * far(Math.abs(i)); pos.push(x * 1.6, height(Math.abs(x)) * 1.5 - 0.6, z); }
    for (let i = 0; i < 2 * rings; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  } else {
    for (let i = 0; i <= rings; i++) for (let k = 0; k < parts; k++) { const [x, t] = [far(i), (2 * Math.PI * k) / parts]; pos.push(x * 1.6 * Math.cos(t), height(x) * 1.5 - 0.6, x * 1.6 * Math.sin(t)); }
    for (let i = 0; i < rings; i++) for (let k = 0; k < parts; k++) { const [a, b] = [i * parts + k, i * parts + ((k + 1) % parts)]; index.push(a, b, a + parts, b, b + parts, a + parts); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: INK.one, side: THREE.DoubleSide, roughness: 0.55 })));
  const wide = Math.max(0.006, r * 1.6);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(wide, wide, 1.5, 32), new THREE.MeshStandardMaterial({ color: INK.two }));
  pole.position.y = 0.14;
  group.add(pole);
  const rim = new THREE.Mesh(d === 1 ? new THREE.BoxGeometry(3.24, 0.02, 0.26) : new THREE.TorusGeometry(1.6, 0.015, 8, 96), new THREE.MeshStandardMaterial({ color: '#e2e8f0' }));
  if (d !== 1) rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.61;
  group.add(rim);
  // The scene's upright axis is z.
  const upright = new THREE.Group();
  group.rotation.x = Math.PI / 2;
  upright.add(group);
  return upright;
}
export function TentPoleDemo() {
  const [d, setD] = useState<D>('2');
  const [k, setK] = useState(1);
  const n = Number(d) as 1 | 2 | 3;
  const r = 10 ** -k;
  const { height, energy } = useMemo(() => tent(n, r), [n, r]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title={d === '3' ? 'A flat slice through the middle, with height for displacement' : `${WHERE[d]} held up at height 1`} tone={INK.one}>
          <Scene3D label={`${WHERE[d]} held up by a pole of radius ${fmt(r, 4)}`} build={() => cloth(n, r)} contentKey={`${d}-${k}`} height={300} distance={6} />
        </Panel>
        <Panel title="Height along a line through the middle" tone={INK.one}>
          <Stage
            label="Profile of the tent"
            height={() => 300}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-1, 1], y: [0, 1.1], xTicks: [-1, 0, 1], yTicks: [0, 0.5, 1], yName: 'height' });
              c.curve(trace((x) => height(Math.abs(x)), -1, 1, 2000), INK.one, 2.6);
              c.upright(-r, INK.two, [], 1.2);
              c.upright(r, INK.two, [], 1.2);
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label={`Energy ${fmt(energy, 3)} at radius ${fmt(r, 5)}`}
        height={(w) => clamp(w * 0.34, 190, 240)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0.5, 1e-8], logX: true, y: [1e-7, 30], logY: true, xTicks: [1e-1, 1e-3, 1e-5, 1e-7], xText: tens, yTicks: [1e-6, 1e-4, 1e-2, 1], yText: tens, yName: 'energy of the tent', xName: 'radius of the pole, getting thinner', left: 46 });
          for (const q of [1, 2, 3] as const) c.curve(trace((x) => tent(q, x).energy, 0.5, 1e-8, 160, true), q === n ? INK.out : INK.old, q === n ? 2.8 : 1.4);
          c.dot(r, energy, INK.two, 6);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the cloth, fixed at the rim</Key>
          <Key colour={INK.two}>the pole</Key>
          <Key colour={INK.out}>least energy ½∫|∇u|² with u = 1 on the pole</Key>
        </Legend>
        <OptionGroup aria-label="Dimension" value={d} onValueChange={setD} options={(['1', '2', '3'] as const).map((v) => ({ value: v, label: `${WHERE[v]}: ${v} dimension${v === '1' ? '' : 's'}` }))} />
        <LabeledSlider label="Thinner pole" value={k} min={0.4} max={8} step={0.1} onValueChange={setK} displayValue={`radius ${sci(r, 1)}`} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sci(energy, 2)} label="energy" />
          <DemoStat value={fmt(height(0.1), 3)} label="height a tenth of the way out" />
        </div>
        <Callout tone={d === '1' ? 'teal' : 'orange'}>
          {d === '1'
            ? <>On a line a needle can hold the string up. However thin the pole, the string stays a tent and costs at least 1 unit of energy. Finite energy forces a function on a line to be continuous, so its value at a point means something.</>
            : d === '2'
              ? <>A sheet slips down round the pole, though painfully slowly: with a radius of {sci(r, 1)} the energy is still {fmt(energy, 3)}. In the limit it costs nothing to lift one point, so in the plane finite energy says nothing about the value at a single point.</>
              : <>In space the pole soon does nothing at all: the energy shrinks in step with its radius. Moving one point costs nothing, and functions of finite energy may even be infinite there.</>}
        </Callout>
        <DemoNote>The shapes are exact: straight lines, a logarithm, and 1 ⁄ x. This is the one-point case of the Sobolev embedding theorem: in d dimensions, slopes in L<sup>p</sup> make a function continuous when p is greater than d, and here p = 2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
