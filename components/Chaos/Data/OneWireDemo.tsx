'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { View3 } from '@/components/Cosmology/shared/View3';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { falseNear, firstDip } from '@/lib/chaos/series';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';
import { CREDIT, spread, STEP_US, wire } from './signals';

const NAMES = ['first voltage', 'second voltage', 'current'] as const;
const LONG = 4200;
/** Radius of the ball that every shape is fitted into. */
const SIZE = 1.22;
type Row = (i: number) => readonly [number, number, number];
/** A curve through space with a white bead on it that shows the present moment. */
function curve(at: Row, colour: string): THREE.Object3D {
  const root = new THREE.Group();
  const pos = new Float32Array(3 * LONG);
  for (let i = 0; i < LONG; i++) {
    const [x, y, z] = at(i);
    pos.set([x, z, -y], 3 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  // In the middle of the picture and as large as fits, whichever way it is turned.
  g.computeBoundingSphere();
  const { center, radius } = g.boundingSphere!;
  root.scale.setScalar(SIZE / radius);
  root.position.copy(center).multiplyScalar(-SIZE / radius);
  root.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.55 })));
  const bead = new THREE.Mesh(new THREE.SphereGeometry((0.045 * radius) / SIZE, 16, 12), new THREE.MeshBasicMaterial({ color: INK.theory }));
  bead.name = 'bead';
  root.add(bead);
  return root;
}
/** One wire of a real circuit, plotted against its own past, brings back the shape made by all three. */
export function OneWireDemo() {
  const [which, setWhich] = useState<'0' | '1' | '2'>('0');
  const [lag, setLag] = useState(6);
  const [spin, setSpin] = useRunning(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const now = useRef(400);
  const box = useRef<HTMLDivElement>(null);
  const all = useMemo(() => [0, 1, 2].map((i) => {
    const v = wire(i);
    const { mean, dev } = spread(v);
    return v.map((x) => (x - mean) / dev);
  }), []);
  const v = all[Number(which)];
  const best = useMemo(() => firstDip(v, 30), [v]);
  const late = useDeferredValue(lag);
  const crowded = useMemo(() => [1, 2, 3, 4].map((d) => falseNear(v, d, late, 60, 400)), [v, late]);
  const true3: Row = (i) => [all[0][i], all[1][i], all[2][i]];
  const rebuilt: Row = (i) => [v[i], v[i + lag], v[i + 2 * lag]];
  const move = (at: Row) => (root: THREE.Object3D) => {
    const [x, y, z] = at(Math.floor(now.current));
    root.getObjectByName('bead')?.position.set(x, z, -y);
  };
  useSimLoop((dt) => {
    now.current = 200 + ((now.current - 200 + 60 * dt) % (LONG - 400));
    tick((n) => n + 1);
  }, running, box);
  const t = now.current;
  return (
    <DemoFrame>
      <div ref={box}>
        <Panel title={`The one wire that we listen to: the ${NAMES[Number(which)]}`}>
          <Stage
            label="Recording of one signal, with the three readings that make one point"
            height={(w) => clamp(w * 0.22, 150, 190)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-3, 3], y: [-3, 3.4], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], xName: 'microseconds', left: 28, top: 10 });
              const pts: [number, number][] = [];
              for (let i = Math.max(0, Math.floor(t - 3 / STEP_US)); i < Math.min(v.length, t + 3 / STEP_US); i++) pts.push([(i - t) * STEP_US, v[i]]);
              c.curve(pts, INK.real, 1.8);
              for (let k = 0; k < 3; k++) c.dot(k * lag * STEP_US, v[Math.floor(t) + k * lag], [INK.theory, INK.two, INK.limit][k], 5);
            }}
          />
        </Panel>
        <Pair>
          <Panel title="All three signals: the true shape">
            <View3 label="The circuit's path in the space of its three signals" height={320} distance={3.9} spin={spin} contentKey="true" build={() => curve(true3, INK.real)} onFrame={move(true3)} />
          </Panel>
          <Panel title="One wire only: now, later, later still">
            <View3 label="The shape rebuilt from one signal and two delayed copies" height={320} distance={3.9} spin={spin} contentKey={`${which}-${lag}`} build={() => curve(rebuilt, INK.one)} onFrame={move(rebuilt)} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.real}>measured</Key>
          <Key colour={INK.one}>rebuilt from one wire</Key>
          <Key colour={INK.theory} dot>the same moment in every picture</Key>
          <Key colour={INK.two} dot>later</Key>
          <Key colour={INK.limit} dot>later still</Key>
        </Legend>
        <OptionGroup aria-label="Wire" value={which} onValueChange={setWhich} options={[{ value: '0', label: 'First voltage' }, { value: '1', label: 'Second voltage' }, { value: '2', label: 'Current' }]} />
        <LabeledSlider label="Delay" value={lag} min={1} max={40} displayValue={`${fmt(lag * STEP_US * 1000, 0)} ns`} onValueChange={setLag} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={spin} onPressedChange={setSpin}>Turn slowly</ToggleButton>
          <ActionButton onClick={() => setLag(best)} disabled={lag === best}>Best delay</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {crowded.map((x, i) => <DemoStat key={i} value={`${fmt(100 * x, x < 0.1 ? 1 : 0)}%`} label={`false neighbours with ${i + 1} ${i ? 'readings' : 'reading'}`} />)}
        </div>
        <Callout>
          {lag <= 2
            ? 'The delay is so short that the three readings are nearly equal, and the shape is squeezed on to a line. Nothing is lost in principle, but the slightest noise hides it.'
            : lag > 20
              ? 'The delay is so long that chaos has loosened the tie between the readings, and the shape is folded over itself many times.'
              : `One wire is enough. The purple shape is bent and stretched, but it has the same loops and the same gaps as the green one, though it knows nothing of the other two signals. With one reading nearly all neighbours are there by mistake, with three only ${fmt(100 * crowded[2], 0)}%.`}
        </Callout>
        <DemoNote>A real circuit built round one transistor. {CREDIT} A neighbour is false when two points look close only because the picture has too few dimensions. “Best delay” is where the wire’s shared information with its own future first dips.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
