'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { liveIn, newBoard, stepBoard } from '@/lib/cellular-automata/board';
import { mulberry } from '@/lib/cellular-automata/random';
import { LIFE } from '@/lib/cellular-automata/rules';
import { readPattern } from '@/lib/cellular-automata/rle';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, GROUND, INK, LabeledSlider, OptionGroup, count, rgb } from '../shared/Kit';

const N = 40;
const LAYERS = 72;
const STARTS = [
  { id: 'glider', name: 'Glider', rle: 'bo$2bo$3o!', x: 4, y: 4, says: 'The glider moves one cell diagonally in four generations, so its tower leans, always by the same amount.' },
  { id: 'pulsar', name: 'Pulsar', rle: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!', x: 13, y: 13, says: 'The pulsar repeats every three generations: a column with a regular carving.' },
  { id: 'r', name: 'R-pentomino', rle: 'b2o$2o$bo!', x: 19, y: 19, says: 'Five cells that spread for more than a thousand generations. The tower branches like a coral.' },
  { id: 'pair', name: 'Two gliders', rle: 'bo$2bo$3o18$22bobo$22b2o$23bo!', x: 6, y: 7, says: 'Two leaning columns meet, and what follows depends on exactly where and when.' },
] as const;
type Id = (typeof STARTS)[number]['id'] | 'own';
const place = (id: Id) => {
  const cells = new Uint8Array(N * N);
  const s = STARTS.find((p) => p.id === id);
  if (s) for (const [x, y] of readPattern(s.rle).cells) cells[(y + s.y) * N + x + s.x] = 1;
  return cells;
};
const COLOURS = [GROUND, rgb(INK.live), rgb(INK.live)];

export function TimeTower() {
  const [id, setId] = useState<Id>('r');
  const [first, setFirst] = useState(() => place('r'));
  const [shown, setShown] = useState(LAYERS);
  const layers = useMemo(() => {
    const b = newBoard(N, N);
    b.cells = first.slice();
    const out = [b.cells.slice()];
    for (let t = 1; t < LAYERS; t++) {
      stepBoard(b, LIFE, false);
      out.push(b.cells.slice());
    }
    return out;
  }, [first]);
  const live = useMemo(() => layers.map((l) => l.reduce((n, v) => n + (v ? 1 : 0), 0)), [layers]);
  const group = useRef<THREE.Group | null>(null);
  const mesh = useRef<THREE.InstancedMesh | null>(null);
  const starts = useRef<number[]>([]);
  const build = () => {
    const g = group.current;
    if (!g) return;
    clearGroup(g);
    const total = live.reduce((a, b) => a + b, 0);
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.94, 0.94, 0.94), new THREE.MeshStandardMaterial({ roughness: 0.55 }), Math.max(1, total));
    const at = new THREE.Matrix4();
    const colour = new THREE.Color();
    let k = 0;
    starts.current = [];
    layers.forEach((l, t) => {
      starts.current.push(k);
      colour.setHSL(0.13 + (0.45 * t) / LAYERS, 0.85, 0.58);
      for (let i = 0; i < N * N; i++) {
        if (!l[i]) continue;
        at.setPosition((i % N) - N / 2, N / 2 - Math.floor(i / N), LAYERS / 2 - t);
        m.setMatrixAt(k, at);
        m.setColorAt(k, colour);
        k++;
      }
    });
    starts.current.push(k);
    m.count = starts.current[shown];
    mesh.current = m;
    g.add(m);
  };
  const height = 440;
  const container = useThreeScene({ height, cameraPosition: [52, -66, 40], minDistance: 30, maxDistance: 220, fov: 42 }, ({ scene }) => {
    const g = new THREE.Group();
    scene.add(g);
    group.current = g;
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(N, N, LAYERS)), new THREE.LineBasicMaterial({ color: 0x475569 }));
    frame.position.set(-0.5, 0.5, 0.5);
    scene.add(frame);
    build();
  });
  useEffect(build, [layers]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (mesh.current) mesh.current.count = starts.current[shown] ?? 0;
  }, [shown, layers]);
  const last = layers[shown - 1];
  const board = { ...newBoard(N, N), cells: last };
  return (
    <DemoFrame>
      <div ref={container} role="img" aria-label="Generations of a Life pattern stacked as a tower, the first on top" style={{ height, background: INK.background }} />
      <DemoControls>
        <OptionGroup aria-label="Start" value={id} onValueChange={(v) => { setId(v); if (v !== 'own') setFirst(place(v)); }} options={[...STARTS.map((s) => ({ value: s.id as Id, label: s.name })), { value: 'own', label: 'Your own' }]} />
        <LabeledSlider label="Generations stacked, from the top down" min={1} max={LAYERS} value={shown} onValueChange={setShown} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs text-muted-foreground">The first generation. Draw on it to change the tower.</p>
            <CellBoard width={N} height={N} read={() => first} colours={COLOURS} redraw={first} label="First generation, forty by forty cells" onPaint={(x, y, start) => {
              const c = first.slice();
              if (start) c[y * N + x] = c[y * N + x] ? 0 : 1;
              else c[y * N + x] = 1;
              setFirst(c);
              setId('own');
            }} />
          </div>
          <div>
            <p className="mb-1 text-xs text-muted-foreground">The lowest layer shown: generation {shown - 1}</p>
            <CellBoard width={N} height={N} read={() => last} colours={COLOURS} redraw={last} label={`Generation ${shown - 1}`} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => {
            const random = mulberry(first.reduce((s, v, i) => (s * 31 + v * i) | 0, 7));
            const c = new Uint8Array(N * N);
            for (let y = 15; y < 25; y++) for (let x = 15; x < 25; x++) if (random() < 0.4) c[y * N + x] = 1;
            setFirst(c);
            setId('own');
          }}>Random start</ActionButton>
          <ActionButton onClick={() => { setFirst(new Uint8Array(N * N)); setId('own'); }}>Clear</ActionButton>
        </div>
        <DemoCallout>
          {id === 'own' ? 'Your own start. ' : `${STARTS.find((s) => s.id === id)!.says} `}
          The layer at the bottom has {count(liveIn(board))} live {liveIn(board) === 1 ? 'cell' : 'cells'}. Each layer is worked out from the one above it and nothing else. On this small board the cells beyond the edge are always dead.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
