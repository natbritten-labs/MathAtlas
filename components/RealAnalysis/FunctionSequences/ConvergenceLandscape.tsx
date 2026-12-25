'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { INK, Key, Legend, Stat, DemoCallout, clamp, count, plain } from '../shared/kit';

interface Land {
  name: string;
  f: (x: number, n: number) => number;
  limit: (x: number) => number;
  on: [number, number];
  /** Height of one unit in the scene. */
  tall: number;
  sup: (n: number) => number;
  uniform: boolean;
  says: string;
}
const LANDS: Record<string, Land> = {
  power: { name: 'x^n', f: (x, n) => x ** n, limit: (x) => (x >= 1 ? 1 : 0), on: [0, 1], tall: 1.6, sup: () => 1, uniform: false, says: 'Walk along any line with x below 1 and you come down to 0. Along x = 1 you stay at 1. All the functions are continuous, but the edge at infinity has a cliff in it.' },
  bump: { name: 'n x e^(-n x)', f: (x, n) => n * x * Math.exp(-n * x), limit: () => 0, on: [0, 1.5], tall: 3, sup: () => 1 / Math.E, uniform: false, says: 'A ridge of constant height runs into a corner of the land. Every line with a fixed x crosses it once and then goes down to 0. The limit is continuous, and still no single function is close to it everywhere.' },
  root: { name: 'sqrt(x^2 + 1/n)', f: (x, n) => Math.sqrt(x * x + 1 / n), limit: Math.abs, on: [-1, 1], tall: 1.4, sup: (n) => 1 / Math.sqrt(n), uniform: true, says: 'The land settles evenly on its edge. The limit is continuous, as it has to be. But it has a corner, although every function before it is smooth: uniform convergence protects continuity, not derivatives.' },
  wave: { name: 'sin(3x + n)/n', f: (x, n) => Math.sin(3 * x + n) / n, limit: () => 0, on: [-1.5, 1.5], tall: 1.3, sup: (n) => 1 / n, uniform: true, says: 'The waves go on for ever, but they get lower everywhere at once. The land arrives flat at its edge.' },
};
type Id = keyof typeof LANDS;
const [NX, NS] = [110, 170];
/** The scene is 4 units along the direction of n and 3.2 across. */
const place = (s: number) => -2 + 4 * s;

const across = (land: Land, i: number) => land.on[0] + ((land.on[1] - land.on[0]) * i) / NX;
const sideways = (land: Land, x: number) => ((x - land.on[0]) / (land.on[1] - land.on[0]) - 0.5) * 3.2;
/** The function at place s along the way to infinity, which may lie between two whole numbers n. */
const functionAt = (land: Land, s: number) => (s >= 1 ? land.limit : (x: number) => land.f(x, 1 / (1 - s)));
/** The graph of one function as a tube lying on the land. */
function tubeOf(land: Land, s: number, f: (x: number) => number, r: number) {
  const pts = Array.from({ length: NX + 1 }, (_, i) => new THREE.Vector3(place(s), sideways(land, across(land, i)), f(across(land, i)) * land.tall + 0.012));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, r, 8);
}

/** All the functions of a sequence side by side, with n = ∞ as the far edge of the land. */
export function ConvergenceLandscape() {
  const [id, setId] = useState<Id>('power');
  const [s, setS] = useState(0.8);
  const land = LANDS[id];
  const n = 1 / (1 - s);
  const now = useRef(s);
  now.current = s;
  const build = useCallback(() => {
    const group = new THREE.Group();
    const Y = (x: number) => sideways(land, x);
    const position = new Float32Array((NX + 1) * (NS + 1) * 3);
    const colour = new Float32Array((NX + 1) * (NS + 1) * 3);
    const c = new THREE.Color();
    for (let j = 0; j <= NS; j++) {
      const sq = Math.min(j / NS, 0.9995);
      const f = functionAt(land, sq);
      for (let i = 0; i <= NX; i++) {
        const x = across(land, i);
        const v = f(x);
        const k = 3 * (j * (NX + 1) + i);
        position.set([place(sq), Y(x), v * land.tall], k);
        const off = clamp(Math.abs(v - land.limit(x)), 0, 1);
        c.setHSL(0.5 - 0.08 * off, 0.7, 0.1 + 0.42 * off);
        colour.set([c.r, c.g, c.b], k);
      }
    }
    const index: number[] = [];
    for (let j = 0; j < NS; j++) for (let i = 0; i < NX; i++) {
      const k = j * (NX + 1) + i;
      index.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.93 })));
    const ribbon = (sq: number, f: (x: number) => number, hex: string, r: number) => {
      const mesh = new THREE.Mesh(tubeOf(land, sq, f, r), new THREE.MeshBasicMaterial({ color: hex }));
      group.add(mesh);
      return mesh;
    };
    // whole numbers n, as contour lines on the land
    for (const m of [1, 2, 3, 4, 5, 6, 8, 10, 15, 25]) ribbon(1 - 1 / m, functionAt(land, 1 - 1 / m), '#a7f3d0', 0.008);
    const walker = ribbon(now.current, functionAt(land, now.current), INK.point, 0.028);
    walker.name = 'walker';
    walker.userData.at = now.current;
    if (id === 'power') {
      ribbon(1, () => 0, INK.epsilon, 0.03);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshBasicMaterial({ color: INK.epsilon }));
      ball.position.set(place(1), Y(1), land.tall);
      group.add(ball);
      const hole = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 10, 24), new THREE.MeshBasicMaterial({ color: INK.fail }));
      hole.position.set(place(1), Y(1), 0.02);
      group.add(hole);
    } else ribbon(1, land.limit, INK.epsilon, 0.03);
    group.position.z = -0.45 * land.tall * Math.max(land.limit(land.on[1]), land.sup(1) > 1 ? 1 : land.sup(1));
    // the edge at infinity faces the reader
    group.rotation.z = -0.55;
    return group;
  }, [land, id]);
  // a step along the way moves one ribbon, and the land under it stays as it is
  const onFrame = useCallback((group: THREE.Object3D) => {
    const walker = group.getObjectByName('walker') as THREE.Mesh;
    if (walker.userData.at === now.current) return;
    walker.userData.at = now.current;
    walker.geometry.dispose();
    walker.geometry = tubeOf(land, now.current, functionAt(land, now.current), 0.028);
  }, [land]);
  const whole = Math.max(1, Math.round(n));
  return (
    <DemoFrame>
      <SpaceScene build={build} onFrame={onFrame} contentKey={id} height={430} distance={7.9} label={`Landscape of the functions ${land.name}, with the limit at its far edge`} />
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>function number n</Key>
          <Key colour={INK.epsilon}>the limit, at the edge n = ∞</Key>
          <Key colour="#34d399">bright: far from the limit</Key>
        </Legend>
        <OptionGroup aria-label="Sequence of functions" options={[
          { value: 'power' as Id, label: <>x<sup>n</sup></> },
          { value: 'bump' as Id, label: <>nx e<sup>−nx</sup></> },
          { value: 'root' as Id, label: <>√(x<sup>2</sup> + 1/n)</> },
          { value: 'wave' as Id, label: <>sin(3x + n)/n</> },
        ]} value={id} onValueChange={setId} />
        <LabeledSlider label="Walk towards infinity" displayValue={`n = ${count(whole)}`} value={whole >= 200 ? 200 : 1 / (1 - s)} min={1} max={200} step={1} onValueChange={(v) => setS(1 - 1 / v)} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={plain(Number(land.sup(whole).toPrecision(3)))} label={`largest distance from the limit at n = ${count(whole)}${id === 'power' ? ', approached but not reached' : ''}`} tone="amber" />
          <Stat value={land.uniform ? 'uniform' : 'only pointwise'} label="kind of convergence" alarming={!land.uniform} />
        </div>
        <DemoCallout>{land.says}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
