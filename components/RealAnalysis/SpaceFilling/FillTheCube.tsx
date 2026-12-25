'use client';

import React, { useCallback, useRef, useState } from 'react';
import * as THREE from 'three';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { cubeCurve } from '@/lib/real-analysis/space-filling';
import { INK, Key, Legend, PlayButtons, Stat, DemoCallout, count, plain, useSimLoop, useStill } from '../shared/kit';

const SIZE = 3;

/** One thread through every small cube, without ever jumping. */
export function FillTheCube() {
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(3);
  const [part, setPart] = useState(still ? 1 : 0.35);
  const [play, setPlay] = useState(!still);
  const now = useRef(part);
  now.current = part;
  useSimLoop((dt) => {
    const next = part + dt * 0.06;
    if (next >= 1) setPlay(false);
    setPart(Math.min(1, next));
  }, play, root);
  const build = useCallback(() => {
    const p = cubeCurve(level);
    const n = p.length / 3;
    const cell = SIZE / 2 ** level;
    const thick = cell * 0.42;
    const group = new THREE.Group();
    // each link reaches from one cube's middle to the next, and a bit further so that corners close
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.45 }), n - 1);
    mesh.name = 'thread';
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    for (let i = 1; i < n; i++) {
      const at = [0, 1, 2].map((k) => ((p[3 * i + k] + p[3 * i - 3 + k]) / 2 - 0.5) * SIZE);
      const long = [0, 1, 2].map((k) => Math.abs(p[3 * i + k] - p[3 * i - 3 + k]) * SIZE + thick);
      m.makeScale(long[0], long[1], long[2]).setPosition(at[0], at[1], at[2]);
      mesh.setMatrixAt(i - 1, m);
      c.setHSL((0.42 + (0.55 * i) / n) % 1, 0.75, 0.55);
      mesh.setColorAt(i - 1, c);
    }
    mesh.frustumCulled = false;
    group.add(mesh);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(SIZE, SIZE, SIZE)), new THREE.LineBasicMaterial({ color: '#64748b' }));
    group.add(frame);
    const head = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.07, thick * 0.9), 20, 14), new THREE.MeshBasicMaterial({ color: INK.point }));
    head.name = 'head';
    group.add(head);
    group.userData.path = p;
    return group;
  }, [level]);
  const onFrame = useCallback((g: THREE.Object3D) => {
    const p = g.userData.path as Float64Array;
    const n = p.length / 3;
    const k = Math.max(1, Math.round(now.current * (n - 1)));
    (g.getObjectByName('thread') as THREE.InstancedMesh).count = k;
    g.getObjectByName('head')!.position.set((p[3 * k] - 0.5) * SIZE, (p[3 * k + 1] - 0.5) * SIZE, (p[3 * k + 2] - 0.5) * SIZE);
    if (!still) g.rotation.z += 0.0015;
  }, [still]);
  const cubes = 8 ** level;
  return (
    <DemoFrame>
      <div ref={root}>
        <SpaceScene build={build} onFrame={onFrame} contentKey={String(level)} height={440} distance={8.6} label={`Hilbert's curve through a cube, ${count(cubes)} small cubes in order`} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#33e6a4">early</Key>
          <Key colour="#e633c5">late</Key>
          <Key colour={INK.point} dot>the end of the thread</Key>
        </Legend>
        <LabeledSlider label="Level" value={level} min={1} max={5} onValueChange={setLevel} />
        <LabeledSlider label="Time" displayValue={plain(Number(part.toFixed(2)))} value={part} min={0} max={1} step={0.001} onValueChange={(v) => {
          setPlay(false);
          setPart(v);
        }} tone="amber" />
        <PlayButtons running={play} onToggle={() => {
          if (!play && part >= 1) setPart(0);
          setPlay(!play);
        }} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={count(cubes)} label="small cubes, each visited once" />
          <Stat value={plain(Number(((cubes - 1) / 2 ** level).toPrecision(5)))} label="length of the thread, in edges of the large cube" tone="blue" />
        </div>
        <DemoCallout>
          Every link goes to a cube that shares a face with the one before. Each level makes the thread about four times as long. In the limit it has no finite length and passes through every point of the cube.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
