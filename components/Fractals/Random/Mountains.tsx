'use client';

import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '../shared/SpaceScene';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fitLine } from '@/lib/fractals/dimension';
import { heightDifferences, landscape } from '@/lib/fractals/random';
import { DemoCallout } from '../shared/kit';

const K = 7;
/** Neighbouring points are left out: the creases that the method leaves along the grid weigh most there. */
const LAGS = [2, 4, 8, 16, 32];
const WATER = '#0e4f7a';
const BANDS: [number, string][] = [[0.04, '#b9a57a'], [0.35, '#4c7a4a'], [0.62, '#6f6455'], [0.82, '#8d8a86'], [2, '#eef2f7']];

/**
 * How far to turn the ground so that its high side stands at the back. It depends only on which way
 * the first tilt runs, which is the same at every roughness, so moving the dial never spins the view.
 */
export function facing(heights: Float64Array, side: number): number {
  const corner = (i: number, j: number) => heights[(j * side + i) * (side - 1)];
  const low = [corner(1, 0) + corner(1, 1) > corner(0, 0) + corner(0, 1) ? -1 : 1, corner(0, 1) + corner(1, 1) > corner(0, 0) + corner(1, 0) ? -1 : 1];
  return Math.atan2(-1, 1) - Math.atan2(low[1], low[0]);
}

/** Mountains by repeated halving, with one dial for how rough they are. */
export function Mountains() {
  const [H, setH] = useState(0.85);
  const [seed, setSeed] = useState(5);
  const [sea, setSea] = useState(35);
  const { side, heights } = useMemo(() => landscape(K, H, seed), [H, seed]);
  const measured = useMemo(() => fitLine(LAGS.map(Math.log), heightDifferences(heights, side, LAGS).map(Math.log))?.slope ?? NaN, [heights, side]);

  const build = useCallback(() => {
    let [lo, hi] = [Infinity, -Infinity];
    for (const z of heights) [lo, hi] = [Math.min(lo, z), Math.max(hi, z)];
    const water = lo + ((hi - lo) * sea) / 100;
    const scale = 1.1 / (hi - lo);
    const at = new Float32Array(3 * side * side);
    const colours = new Float32Array(3 * side * side);
    const c = new THREE.Color();
    heights.forEach((z, k) => {
      const under = z <= water && sea > 0;
      at.set([((k % side) / (side - 1) - 0.5) * 3.3, (Math.floor(k / side) / (side - 1) - 0.5) * 3.3, (Math.max(z, sea > 0 ? water : lo) - lo) * scale - 0.5], 3 * k);
      const t = (z - water) / (hi - water || 1);
      c.set(under ? WATER : BANDS.find(([top]) => t <= top)![1]);
      c.toArray(colours, 3 * k);
    });
    const index: number[] = [];
    for (let j = 0; j + 1 < side; j++) for (let i = 0; i + 1 < side; i++) {
      const k = j * side + i;
      index.push(k, k + 1, k + side, k + 1, k + side + 1, k + side);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    ground.rotation.z = facing(heights, side);
    return ground;
  }, [heights, side, sea]);

  return (
    <DemoFrame>
      <SpaceScene build={build} contentKey={`${H} ${seed} ${sea}`} height={400} distance={7} label="A computed landscape" />
      <DemoControls>
        <LabeledSlider label="Smoothness H" displayValue={H.toFixed(2)} value={H} min={0.1} max={0.95} step={0.05} onValueChange={setH} />
        <LabeledSlider label="Sea level" displayValue={`${sea}%`} value={sea} min={0} max={80} onValueChange={setSea} />
        <ActionButton primary onClick={() => setSeed((s) => s + 1)}>New landscape</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={(3 - H).toFixed(2)} label="dimension of the surface, 3 − H, in the limit" />
          <DemoStat value={measured.toFixed(2)} label="H measured on this one, over 2 to 32 cells" tone="amber" />
        </div>
        <DemoCallout>
          {H < 0.4
            ? 'Small steps are almost as high as large ones, so the ground is all spikes. No landscape on Earth looks like this for long: rock breaks and rubble rolls.'
            : H > 0.88
              ? 'Rolling hills. When the ground is this smooth, halving the distance nearly halves the difference in height.'
              : 'Passable mountains, from a rule that knows nothing of rock, ice or rain. The same random numbers are used at every setting, so the peaks stay put as you turn the dial.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
