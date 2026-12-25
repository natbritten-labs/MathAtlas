'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { flatUniverse, yearsAt } from '@/lib/cosmology/universe';
import { shade } from '@/lib/cosmology/paint';
import type { Frame } from '@/lib/cosmology/web';
import { Callout, fmt, Key, LabeledSlider, Legend, PlayButtons, years } from '../shared/kit';
import { View3 } from '../shared/View3';
import { Growing } from './Growing';
import { useBox } from './useBox';

const L = 100;
/** The same in three dimensions: a cube of universe that can be turned while it grows. */
export function WebInSpaceDemo() {
  const [matter, setMatter] = useState(0.315);
  const [seed, setSeed] = useState(7);
  const [near, setNear] = useState(1);
  const [clumps, setClumps] = useState(false);
  const [thick, setThick] = useState(1);
  const holder = useRef<HTMLDivElement>(null);
  const u = useMemo(() => flatUniverse(matter), [matter]);
  const sim = useBox(
    // A small screen gets an eighth of the particles.
    () => [{ dim: 3, side: (holder.current?.clientWidth ?? 0) > 560 ? 64 : 32, mesh: 64, width: L, u, mix: { matter, baryons: 0.049, h: 0.674, streaming: 0 }, loud: 1, seed }],
    `${matter}|${seed}`,
    holder,
    12,
  );
  const b: Frame | undefined = sim.boxes[0];
  const drawn = useRef('');
  const want = `${sim.version}|${clumps}|${thick}`;
  const total = b ? b.x.length / 3 : 0;
  // Density at each particle, from the mesh cell it is in.
  const dense = useCallback((box: Frame, i: number) => {
    const n = box.mesh;
    const c = (v: number) => Math.min(n - 1, Math.floor(v * n));
    return 1 + box.density[c(box.x[3 * i]) + n * (c(box.x[3 * i + 1]) + n * c(box.x[3 * i + 2]))];
  }, []);
  const share = useMemo(() => {
    if (!b) return null;
    let s = 0;
    for (let i = 0; i < total; i++) if (dense(b, i) > 10) s++;
    return s / total;
  }, [b, total, dense]);
  return (
    <DemoFrame>
      <div ref={holder} className="relative">
        <Growing progress={sim.progress} ready={sim.ready} />
        <View3
          label="A cube of the universe filled with particles that gather in threads and knots"
          height={440}
          distance={2.5 / near}
          spin
          contentKey={String(total)}
          build={() => {
            drawn.current = '';
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * Math.max(1, total)), 3));
            g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * Math.max(1, total)), 3));
            g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
            const root = new THREE.Group();
            root.add(new THREE.Points(g, new THREE.PointsMaterial({ size: total > 100000 ? 0.0062 : 0.013, vertexColors: true, transparent: true, opacity: total > 100000 ? 0.32 : 0.6, blending: THREE.AdditiveBlending, depthWrite: false })));
            root.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x475569 })));
            return root;
          }}
          onFrame={(root) => {
            if (!b || drawn.current === want) return;
            const points = root.children[0] as THREE.Points;
            const [pos, col] = [points.geometry.getAttribute('position'), points.geometry.getAttribute('color')];
            if (pos.count !== total) return;
            drawn.current = want;
            const [p, c] = [pos.array as Float32Array, col.array as Float32Array];
            let m = 0;
            for (let i = 0; i < total; i++) {
              const d = dense(b, i);
              if (Math.abs(b.x[3 * i + 2] - 0.5) > thick / 2 || (clumps && d < 10)) continue;
              const s = shade(d);
              const f = clumps || thick < 0.4 ? 1 : 0.45 + 0.55 * Math.min(1, d / 30);
              for (let q = 0; q < 3; q++) {
                p[3 * m + q] = b.x[3 * i + q] - 0.5;
                c[3 * m + q] = (s[q] / 255) * f;
              }
              m++;
            }
            points.geometry.setDrawRange(0, m);
            pos.needsUpdate = true;
            col.needsUpdate = true;
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#7e3abe" dot>average</Key>
          <Key colour="#f47264" dot>ten times as dense</Key>
          <Key colour="#fdf6d8" dot>a hundred times</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Matter; the rest is dark energy" value={matter} min={0.1} max={1} step={0.005} displayValue={`${fmt(100 * matter, 1)}%`} onValueChange={setMatter} />
          <LabeledSlider label="Thickness of the slice" value={thick} min={0.08} max={1} step={0.02} displayValue={thick === 1 ? 'the whole cube' : `${fmt(thick * L * 4.84, 0)} m ly`} onValueChange={setThick} />
          <LabeledSlider label="Come closer" value={near} min={1} max={4} step={0.05} displayValue={`${fmt(near, 1)}×`} onValueChange={setNear} />
        </div>
        <PlayButtons running={sim.playing} onToggle={sim.toggle}>
          <ActionButton onClick={sim.replay}>Grow it from the start</ActionButton>
          <ActionButton onClick={sim.finish}>Jump to today</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Another cube</ActionButton>
          <ToggleButton pressed={clumps} onPressedChange={setClumps}>Knots only</ToggleButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={sim.ready ? years(yearsAt(u, sim.a)).replace(' years', '') : '…'} label="years after the bang" />
          <DemoStat value={sim.ready ? total.toLocaleString('en-US') : '…'} label="particles, moving live" />
          <DemoStat value={share === null ? '…' : `${fmt(100 * share, 0)}%`} label="of the matter is in knots, over ten times the average" />
        </div>
        <Callout>
          {!sim.ready ? 'Growing the cube…' : sim.a < 0.12 ? <>Nearly even everywhere. The colours will show where gravity wins.</> : clumps ? <>Only the knots are left. Galaxies form here, and the largest knots become clusters of hundreds of them.</> : <>Each point stands for {fmt((2.775e11 * matter * (L / 1) ** 3) / 0.674 / Math.max(1, total) / 1e12, 1)} trillion suns of matter, more or less a large galaxy with its halo. Cut a thin slice to see the threads, or show only the knots.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The cube is 480 million light years wide in today’s lengths, and space inside it is drawn without its growth. Opposite faces are joined: what leaves on one side comes in on the other. Forces are blurred over 8 million light years, so the insides of the knots are too soft.</p>
      </DemoControls>
    </DemoFrame>
  );
}
