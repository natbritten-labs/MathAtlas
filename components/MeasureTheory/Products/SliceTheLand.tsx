'use client';

import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { land, simpson, sliceArea, type Hill } from '@/lib/measure-theory/products';
import { Board, axes, box, curve, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, clamp, fmt, line } from '../shared/kit';

const START: Hill[] = [
  { x: 0.3, y: 0.68, height: 0.8, spread: 0.13 },
  { x: 0.7, y: 0.36, height: 0.55, spread: 0.2 },
];
const GRID = 56;
const SIDE = 3;

export function SliceTheLand() {
  const [hills, setHills] = useState(START);
  const [across, setAcross] = useState<'x' | 'y'>('x');
  const [t, setT] = useState(0.35);
  const f = useCallback((x: number, y: number) => land(hills, x, y), [hills]);
  const slices = useMemo(() => Array.from({ length: 81 }, (_, i) => i / 80).map((s) => ({ s, x: sliceArea(f, s, 'x'), y: sliceArea(f, s, 'y') })), [f]);
  const volume = useMemo(() => ({ x: simpson((s) => sliceArea(f, s, 'x'), 0, 1), y: simpson((s) => sliceArea(f, s, 'y'), 0, 1) }), [f]);
  const area = sliceArea(f, t, across);
  const build = useCallback(() => {
    const root = new THREE.Group();
    const at = (x: number, y: number, z: number) => new THREE.Vector3((x - 0.5) * SIDE, (y - 0.5) * SIDE, z * 1.7 - 0.6);
    const positions: number[] = [];
    const colours: number[] = [];
    const index: number[] = [];
    const c = new THREE.Color();
    for (let j = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) {
      const z = f(i / GRID, j / GRID);
      const p = at(i / GRID, j / GRID, z);
      positions.push(p.x, p.y, p.z);
      c.setHSL(0.96 - 0.08 * Math.min(1, z), 0.75, 0.2 + 0.42 * Math.min(1, z));
      colours.push(c.r, c.g, c.b);
      if (i < GRID && j < GRID) {
        const k = j * (GRID + 1) + i;
        index.push(k, k + 1, k + GRID + 1, k + 1, k + GRID + 2, k + GRID + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, transparent: true, opacity: 0.82 })));
    // The slice itself, a wall from the ground up to the land.
    const wall: number[] = [];
    const wallIndex: number[] = [];
    const rim: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const s = i / 80;
      const [x, y] = across === 'x' ? [t, s] : [s, t];
      const [low, high] = [at(x, y, 0), at(x, y, f(x, y) + 0.006)];
      wall.push(low.x, low.y, low.z, high.x, high.y, high.z);
      rim.push(high);
      if (i < 80) wallIndex.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    const w = new THREE.BufferGeometry();
    w.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3));
    w.setIndex(wallIndex);
    root.add(new THREE.Mesh(w, new THREE.MeshBasicMaterial({ color: across === 'x' ? INK.outer : INK.inner, side: THREE.DoubleSide })));
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim), 80, 0.014, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
    return root;
  }, [f, across, t]);
  const top = Math.max(0.1, ...slices.map((s) => Math.max(s.x, s.y))) * 1.15;
  const alike = slices.every((s) => Math.abs(s.x - s.y) < 0.02 * top);
  const colour = across === 'x' ? INK.outer : INK.inner;
  const chart = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [], { yName: 'area of the slice at each place' });
    const pts = (k: 'x' | 'y') => slices.map((s) => [s.s, s[k]] as [number, number]);
    curve(pen, pts('x'), INK.outer, { width: across === 'x' ? 3 : 1.5, ...(across === 'x' ? { base: 0, fill: INK.outerSoft } : {}) });
    curve(pen, pts('y'), INK.inner, { width: across === 'y' ? 3 : 1.5, ...(across === 'y' ? { base: 0, fill: INK.innerSoft } : {}) });
    line(pen.ctx, pen.x(t), pen.y(0), pen.x(t), pen.y(area), '#ffffff', 2);
  };
  const plan = (pen: Pen) => {
    axes(pen, [0, 0.5, 1], [0, 0.5, 1], { yName: 'the land from above' });
    const n = 40;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) box(pen, i / n, j / n, (i + 1.03) / n, (j + 1.03) / n, `rgba(251,113,133,${Math.min(0.85, f((i + 0.5) / n, (j + 0.5) / n)).toFixed(3)})`);
    if (across === 'x') line(pen.ctx, pen.x(t), pen.top, pen.x(t), pen.bottom, colour, 2.5);
    else line(pen.ctx, pen.left, pen.y(t), pen.right, pen.y(t), colour, 2.5);
  };
  return (
    <DemoFrame>
      <SpaceScene build={build} contentKey={`${across}${t}${hills.map((h) => `${h.x.toFixed(3)},${h.y.toFixed(3)}`).join()}`} height={360} distance={7} label="A hilly landscape over a square, cut by an upright slice" />
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={[0, 1, 0, 1]} height={260} even margin={{ left: 30, right: 14, top: 28, bottom: 24 }} draw={plan} label="Plan of the land, with its two hilltops" handles={hills.map((h, i) => ({ id: `hill${i}`, label: `hilltop ${i + 1}`, x: h.x, y: h.y, colour: INK.set, step: 0.02, onMove: (x: number, y: number) => setHills((o) => o.map((q, k) => (k === i ? { ...q, x: clamp(x, 0, 1), y: clamp(y, 0, 1) } : q))) }))} />
        <Board view={[0, 1, 0, top]} height={260} margin={{ left: 16, right: 14, top: 28, bottom: 24 }} draw={chart} label="Area of the slice against its place, both ways" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Direction of the cut" value={across} onValueChange={setAcross} options={[{ value: 'x', label: 'Cut at a value of x' }, { value: 'y', label: 'Cut at a value of y' }]} />
        <LabeledSlider label={`Place of the cut, ${across} =`} aria-label="Place of the cut" displayValue={fmt(t, 2)} value={t} min={0} max={1} step={0.01} onValueChange={setT} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(area, 4)} label="area of this slice" />
          <DemoStat value={fmt(volume.x, 5)} label="volume from slices at each x" />
          <DemoStat value={fmt(volume.y, 5)} label="volume from slices at each y" />
        </div>
        <DemoCallout>
          {alike ? 'With the hills placed like this the blue and the amber curve coincide.' : 'The blue and the amber curve have different shapes, one for each way of cutting.'} The area under each is the volume under the land, and both come to {fmt(volume.x, 4)}. Drag a hilltop on the plan and they change together.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
