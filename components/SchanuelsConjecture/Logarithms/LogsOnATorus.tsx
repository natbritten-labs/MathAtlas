'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { logTable } from '@/lib/schanuel/logs';
import { rat } from '@/lib/schanuel/rational';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, Stat, useLoop, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { id: 'free', label: '2, 3, 5', n: [2, 3, 5] },
  { id: 'sheet', label: '2, 3, 6', n: [2, 3, 6] },
  { id: 'loop', label: '2, 4, 8', n: [2, 4, 8] },
  { id: 'also', label: '6, 10, 15', n: [6, 10, 15] },
] as const;
const LONGEST = 2600;
const STEP = 0.02;
const COUNT = Math.round(LONGEST / STEP);
const CELLS = 9;

/** The dials n<sup>it</sup> turn at speeds log n. Their joint path in the cube shows how many of the speeds are free. */
export function LogsOnATorus() {
  const [id, setId] = useState<(typeof SETS)[number]['id']>('free');
  const [time, setTime] = useState(240);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const set = SETS.find((s) => s.id === id)!;
  const rank = useMemo(() => logTable(set.n.map((v) => rat(v))).rank, [set]);
  const { points, seen } = useMemo(() => {
    const at = new Float32Array(3 * COUNT);
    const visited = new Set<number>();
    const run = new Uint16Array(COUNT);
    const w = set.n.map((v) => Math.log(v) / (2 * Math.PI));
    for (let k = 0; k < COUNT; k++) {
      let cell = 0;
      for (let j = 0; j < 3; j++) {
        const f = (w[j] * k * STEP) % 1;
        at[3 * k + j] = 2.6 * (f - 0.5);
        cell = cell * CELLS + Math.floor(f * CELLS);
      }
      visited.add(cell);
      run[k] = visited.size;
    }
    return { points: at, seen: run };
  }, [set]);
  useLoop(box, running, (dt) => setTime((t) => {
    const next = Math.min(LONGEST, t + dt * 130);
    if (next >= LONGEST) setRunning(false);
    return next;
  }));
  const shown = Math.max(2, Math.min(COUNT, Math.round(time / STEP)));
  const drawn = useRef(shown);
  drawn.current = shown;
  const filled = seen[shown - 1] / CELLS ** 3;
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Scene3D
          contentKey={id}
          distance={6.6}
          height={380}
          label={`The path of three dials in a cube with opposite faces joined, at speeds log ${set.n.join(', log ')}`}
          build={() => {
            const g = new THREE.Group();
            const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 2.6, 2.6)), new THREE.LineBasicMaterial({ color: '#64748b' }));
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
            const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ color: INK.path, size: 0.016, transparent: true, opacity: 0.75 }));
            cloud.name = 'cloud';
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: INK.free }));
            head.name = 'head';
            g.add(edges, cloud, head);
            return g;
          }}
          onFrame={(root) => {
            const n = drawn.current;
            (root.getObjectByName('cloud') as THREE.Points).geometry.setDrawRange(0, n);
            root.getObjectByName('head')!.position.set(points[3 * n - 3], points[3 * n - 2], points[3 * n - 1]);
          }}
        />
        <div className="flex justify-center gap-5" aria-hidden>
          {set.n.map((v) => {
            const a = time * Math.log(v);
            return (
              <div key={v} className="text-center text-xs" style={{ color: INK.dim }}>
                <svg width={54} height={54} viewBox="-27 -27 54 54"><circle r={24} fill="none" stroke={INK.slate} strokeWidth={1.5} /><line x2={21 * Math.cos(a)} y2={-21 * Math.sin(a)} stroke={INK.path} strokeWidth={3} strokeLinecap="round" /></svg>
                <div>speed log {v}</div>
              </div>
            );
          })}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Three numbers" value={id} onValueChange={(v) => { setId(v); setTime(240); setRunning(false); }} options={SETS.map((s) => ({ value: s.id, label: s.label }))} />
        <LabeledSlider label="Time" value={Math.round(time)} displayValue={whole(Math.round(time))} min={0} max={LONGEST} step={5} onValueChange={(v) => { setRunning(false); setTime(v); }} />
        <ActionButton primary onClick={() => { if (time >= LONGEST) setTime(0); setRunning(!running); }}>{running ? 'Pause' : 'Let the dials run'}</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${rank}`} label="independent logarithms among the three" />
          <Stat value={`${(100 * filled).toFixed(1)}%`} label={`of ${CELLS ** 3} small boxes visited`} />
        </div>
        <DemoCallout>
          {rank === 3 ? (
            <>The three logarithms are independent, so the path wanders through the whole cube. In the long run it comes close to every point.</>
          ) : rank === 2 ? (
            <>Because log 6 = log 2 + log 3, the third dial always shows the sum of the first two. The path stays on slanted sheets and never leaves them.</>
          ) : (
            <>Because log 4 = 2 log 2 and log 8 = 3 log 2, one dial drives the others. The path closes up and repeats for ever.</>
          )}{' '}
          The dimension of the shape is the number of independent logarithms: {rank}.
        </DemoCallout>
        <DemoNote>Each dial is the complex number n^(it), which turns at speed log n. The cube has a dial on each axis, and leaving through one face means coming back through the opposite one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
