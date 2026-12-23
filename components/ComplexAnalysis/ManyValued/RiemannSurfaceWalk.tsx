'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { formatComplex, polar, TAU, type Complex } from '@/lib/complex/arithmetic';
import { phaseCss } from '@/lib/complex/portrait';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, OptionGroup, tidyZero, useLoop } from '../shared/kit';
import { INK } from '../shared/palette';
import { Scene3D } from '../shared/Scene3D';
import { usePalette } from '../shared/usePalette';

/** The surface on which √z, z^(1/3) or log z has one value at each point, with someone walking on it. */

type Kind = 'sqrt' | 'cbrt' | 'log';
const SHEETS: Record<Kind, number> = { sqrt: 2, cbrt: 3, log: 3 };
const R = 1.9;
const FLOOR = -2.1;

/** The value at the point of the surface with polar coordinates r and θ, θ not reduced. */
function surfaceValue(kind: Kind, r: number, theta: number): Complex {
  if (kind === 'log') return { re: Math.log(r), im: theta };
  const n = SHEETS[kind];
  return polar(r ** (1 / n), theta / n);
}
const heightOf = (kind: Kind, r: number, theta: number) => (kind === 'log' ? (theta - TAU) * 0.17 : 1.15 * surfaceValue(kind, r, theta).re);
const place = (kind: Kind, r: number, theta: number) => new THREE.Vector3(r * Math.cos(theta), r * Math.sin(theta), heightOf(kind, r, theta));

export function RiemannSurfaceWalk() {
  const [kind, setKind] = useState<Kind>('sqrt');
  const [angle, setAngle] = useState(0);
  const [r, setR] = useState(1.3);
  const [running, setRunning] = useState(false);
  const palette = usePalette();
  const box = useRef<HTMLDivElement>(null);
  const sheets = SHEETS[kind];
  const end = 360 * sheets;
  const now = useRef({ kind, angle, r });
  now.current = { kind, angle, r };

  useLoop(box, running, (dt) => {
    const next = angle + 80 * dt;
    if (kind === 'log' && next >= end) {
      setAngle(end);
      setRunning(false);
    } else setAngle(next % end);
  });

  const build = () => {
    const root = new THREE.Group();
    root.position.z = 0.35;
    const [nr, nt] = [18, 96 * sheets];
    const positions: number[] = [];
    const colours: number[] = [];
    const index: number[] = [];
    const c = new THREE.Color();
    for (let j = 0; j <= nt; j++) {
      const t = (TAU * sheets * j) / nt;
      for (let i = 0; i <= nr; i++) {
        const rad = 0.015 + (R - 0.015) * (i / nr) ** 1.5;
        const p = place(kind, rad, t);
        positions.push(p.x, p.y, p.z);
        const w = surfaceValue(kind, rad, t);
        c.setStyle(phaseCss(Math.atan2(w.im, w.re), palette));
        colours.push(c.r, c.g, c.b);
        if (i < nr && j < nt) {
          const a = j * (nr + 1) + i;
          index.push(a, a + 1, a + nr + 2, a, a + nr + 2, a + nr + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.93 })));
    const rim = Array.from({ length: nt + 1 }, (_, j) => place(kind, R, (TAU * sheets * j) / nt));
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rim), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })));
    // the plane below, where z lives
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    disc.position.z = FLOOR;
    root.add(disc);
    const axes = [[-R, 0, R, 0], [0, -R, 0, R]].flatMap(([a, b, d, e]) => [new THREE.Vector3(a, b, FLOOR + 0.01), new THREE.Vector3(d, e, FLOOR + 0.01)]);
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(axes), new THREE.LineBasicMaterial({ color: 0x94a3b8 })));
    const ball = (colour: string, size: number, name: string) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), new THREE.MeshBasicMaterial({ color: colour }));
      m.name = name;
      root.add(m);
    };
    ball(INK.white, 0.1, 'walker');
    ball(INK.input, 0.09, 'shadow');
    for (let k = 1; k < sheets; k++) ball('#94a3b8', 0.06, `other${k}`);
    const drop = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: 0xffffff }));
    drop.name = 'drop';
    root.add(drop);
    return root;
  };
  const onFrame = (root: THREE.Object3D) => {
    const { kind: k, angle: a, r: rad } = now.current;
    const t = (a * Math.PI) / 180;
    const p = place(k, rad, t);
    root.getObjectByName('walker')?.position.copy(p);
    root.getObjectByName('shadow')?.position.set(p.x, p.y, FLOOR);
    let top = p.z;
    let bottom = p.z;
    for (let j = 1; j < SHEETS[k]; j++) {
      const q = place(k, rad, (t + TAU * j) % (TAU * SHEETS[k]));
      root.getObjectByName(`other${j}`)?.position.copy(q);
      top = Math.max(top, q.z);
      bottom = Math.min(bottom, q.z);
    }
    const drop = root.getObjectByName('drop');
    drop?.position.set(p.x, p.y, FLOOR);
    drop?.scale.set(1, 1, top - FLOOR);
  };

  const theta = (angle * Math.PI) / 180;
  const w = surfaceValue(kind, r, theta);
  const lap = Math.floor(angle / 360 + 1e-9);
  const atStart = angle % 360 < 12 || angle % 360 > 348;
  const name = { sqrt: '√z', cbrt: 'z^(1/3)', log: 'log z' }[kind];
  return (
    <DemoFrame>
      <div ref={box} className="p-3 sm:p-4">
        <Scene3D build={build} contentKey={`${kind}-${palette}`} onFrame={onFrame} label={`The Riemann surface of ${name}`} height={400} distance={8.2} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={[{ value: 'sqrt', label: '√z' }, { value: 'cbrt', label: 'z^(1/3)' }, { value: 'log', label: 'log z' }]} value={kind} onValueChange={(k) => {
          setKind(k);
          setAngle(0);
          setRunning(false);
        }} />
        <Legend items={[[INK.white, 'you, on the surface'], [INK.input, 'z, directly below you'], ['#94a3b8', 'the other values over the same z']]} />
        <LabeledSlider label="angle walked" value={Math.round(angle)} min={0} max={end} displayValue={`${Math.round(angle)}°`} onValueChange={(v) => {
          setRunning(false);
          setAngle(v);
        }} />
        <LabeledSlider label="distance from 0" value={r} min={0.2} max={1.8} step={0.05} onValueChange={setR} />
        <ActionButton primary onClick={() => {
          if (!running && angle >= end) setAngle(0);
          setRunning(!running);
        }}>{running ? 'Stop' : 'Walk'}</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={formatComplex(tidyZero(polar(r, theta), 1e-6))} label="z, below" />
          <DemoStat value={formatComplex(tidyZero(w, 1e-6))} label={`${name} here`} />
          <DemoStat value={String(lap)} label="full laps" />
        </div>
        <DemoCallout>
          {kind === 'log'
            ? angle < 330
              ? 'The surface of log z is a spiral ramp. Each lap raises the imaginary part by 2π.'
              : `Lap ${lap} done, and you are 2π${lap > 1 ? ` × ${lap}` : ''} higher up. You never come back: this surface goes on for ever in both directions, and only three turns of it are drawn.`
            : atStart && lap > 0
              ? `The orange point below is back where it began, but you are not: you stand on another sheet, over the same z. It takes ${sheets} laps to come home.`
              : `Over each z there are ${sheets} points of the surface, one for each value of ${name}. Walk ${360 * sheets}° and you close the loop.`}
        </DemoCallout>
        <DemoNote>
          Colour is the direction of the value. {kind === 'log' ? 'Height is its imaginary part.' : 'Height is its real part. Where the sheets seem to cut through one another their colours differ, so the values do too: the crossing comes from squeezing the surface into three dimensions.'} Turn the scene with the mouse, two fingers or the arrows.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
