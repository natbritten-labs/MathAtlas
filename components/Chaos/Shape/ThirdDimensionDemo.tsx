'use client';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { View3 } from '@/components/Cosmology/shared/View3';
import { rk4, type Field, type Vec3 } from '@/lib/fractals/flows';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, useRunning } from '../shared/kit';

const H = 0.02;
const RATES = [{ value: '2.6', label: 'One loop' }, { value: '3.5', label: 'Two loops' }, { value: '5.7', label: 'Chaos' }] as const;
const SCALE = 0.062;
/** Height that is put in the middle of the picture. */
const MIDDLE = 8;
/** The path of Rössler's equations, and every passage through a half-plane standing on its axis. */
function run(c: number, angle: number) {
  const f: Field = (x, y, z) => [-y - z, x + 0.2 * y, 0.2 + z * (x - c)];
  let p: Vec3 = [4, 0, 0];
  for (let i = 0; i < 20000; i++) p = rk4(f, p, H);
  const path = new Float32Array(3 * 9000);
  const cuts: [number, number][] = [];
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  let last = -p[0] * sin + p[1] * cos;
  for (let i = 0; i < 120000 && (i < 9000 || cuts.length < 400); i++) {
    if (i < 9000) path.set(p, 3 * i);
    const next = rk4(f, p, H);
    const side = -next[0] * sin + next[1] * cos;
    if (last < 0 && side >= 0 && next[0] * cos + next[1] * sin > 0) {
      const t = last / (last - side);
      const [x, y, z] = p.map((v, k) => v + t * (next[k] - v));
      cuts.push([x * cos + y * sin, z]);
    }
    last = side;
    p = next;
  }
  return { path, cuts };
}
export function ThirdDimensionDemo() {
  const [rate, setRate] = useState<string>('5.7');
  const [turn, setTurn] = useState(40);
  const [shows, setShows] = useState<'cut' | 'next'>('cut');
  const [spin, setSpin] = useRunning(false);
  const angle = (turn * Math.PI) / 180;
  const { path, cuts } = useMemo(() => run(Number(rate), angle), [rate, angle]);
  const plane = useRef(angle);
  plane.current = angle;
  const rs = cuts.map((q) => q[0]);
  const [r0, r1] = [Math.floor(Math.min(...rs) - 0.5), Math.ceil(Math.max(...rs) + 0.5)];
  const top = Math.max(0.1, ...cuts.map((q) => q[1])) * 1.15;
  // Distinct passages: how many separate places the cuts settle on.
  const places = useMemo(() => {
    const seen: number[] = [];
    for (const r of rs) if (!seen.some((s) => Math.abs(s - r) < 0.02)) seen.push(r);
    return seen.length;
  }, [cuts]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = r1 - r0 > 6 ? 2 : 1;
  const marks = Array.from({ length: 20 }, (_, i) => Math.ceil(r0 / step) * step + i * step).filter((v) => v <= r1);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The path, and the sheet that it goes through">
          <View3
            label="Path of Rössler's equations in space with a half-plane through its axis"
            height={340}
            distance={2.9}
            spin={spin}
            contentKey={rate}
            build={() => {
              const root = new THREE.Group();
              const g = new THREE.BufferGeometry();
              const pos = new Float32Array(path.length);
              const colour = new Float32Array(path.length);
              const [low, high] = [new THREE.Color(INK.one), new THREE.Color(INK.two)];
              for (let i = 0; i < path.length; i += 3) {
                pos.set([path[i] * SCALE, (path[i + 2] - MIDDLE) * SCALE, -path[i + 1] * SCALE], i);
                low.clone().lerp(high, clamp(path[i + 2] / 12, 0, 1)).toArray(colour, i);
              }
              g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
              g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
              root.add(new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })));
              const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.45), new THREE.MeshBasicMaterial({ color: INK.calm, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }));
              sheet.position.set(0.4, 0.2, 0);
              const arm = new THREE.Group();
              arm.name = 'arm';
              arm.add(sheet);
              root.add(arm);
              return root;
            }}
            onFrame={(root) => {
              const arm = root.getObjectByName('arm');
              if (arm) arm.rotation.y = plane.current;
            }}
          />
        </Panel>
        <Panel title={shows === 'cut' ? 'Where it goes through the sheet' : 'Each distance, and the next one'}>
          <Stage
            label={shows === 'cut' ? 'Points where the path crosses the sheet' : 'Distance from the axis at one crossing against the next'}
            height={() => 340}
            draw={(ctx, w, h) => {
              if (shows === 'cut') {
                const c = chart(ctx, w, h, { x: [r0, r1], y: [0, top], xTicks: marks, yTicks: [0, top / 2, top], yText: (v) => fmt(v, top > 4 ? 0 : 2), xName: 'distance from the axis', yName: 'height' });
                cuts.forEach(([r, z]) => c.dot(r, z, INK.calm, 2.4));
              } else {
                const c = chart(ctx, w, h, { x: [r0, r1], y: [r0, r1], xTicks: marks, yTicks: marks, xName: 'distance at one passage', yName: 'distance at the next' });
                c.curve([[r0, r0], [r1, r1]], INK.axis, 1.2, [4, 4]);
                for (let i = 0; i + 1 < cuts.length; i++) c.dot(cuts[i][0], cuts[i + 1][0], INK.calm, 2.4);
              }
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the path, low down</Key>
          <Key colour={INK.two}>the path, lifted up</Key>
          <Key colour={INK.calm} dot>the sheet, and passages through it</Key>
        </Legend>
        <OptionGroup aria-label="Setting" value={rate} onValueChange={setRate} options={RATES} />
        <LabeledSlider label="Turn the sheet" value={turn} min={0} max={350} step={10} displayValue={`${turn}°`} onValueChange={setTurn} />
        <OptionGroup aria-label="Second picture" value={shows} onValueChange={setShows} options={[{ value: 'cut', label: 'Points on the sheet' }, { value: 'next', label: 'This time and next time' }]} />
        <ToggleButton pressed={spin} onPressedChange={setSpin}>Let it turn slowly</ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={cuts.length} label="passages through the sheet" />
          <DemoStat value={places > 12 ? 'many' : places} label="different places among them" />
        </div>
        <Callout>
          {places > 12
            ? 'The path never closes, never crosses itself and never leaves. It needs the third dimension for that: it is stretched as it goes round, lifted out of the flat, folded over and laid back between its earlier turns. Turn the sheet to follow the fold.'
            : `After a while the path repeats itself, and it goes through the sheet in ${places === 1 ? 'the same place every time' : `${places} places by turns`}. Choose Chaos to see it spread out.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
