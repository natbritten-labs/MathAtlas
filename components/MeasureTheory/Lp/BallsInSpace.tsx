'use client';

import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { pBallVolume, pNorm } from '@/lib/measure-theory/norms';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, disc, fmt } from '../shared/kit';
import { fromInverse, showP } from './exponent';

const share = (n: number, p: number) => pBallVolume(n, p) / 2 ** n;
const show = (v: number) => (v < 0.001 ? sci(v) : fmt(v, 3));

export function BallsInSpace() {
  const [inv, setInv] = useState(1);
  const [n, setN] = useState(3);
  const p = fromInverse(inv);
  const build = useCallback(() => {
    const g = new THREE.SphereGeometry(1, 128, 96);
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      // Turn the poles upright, then move each point along its ray to p-norm 1.
      const v = [at.getX(i), -at.getZ(i), at.getY(i)];
      const r = 1.32 / pNorm(v, p);
      at.setXYZ(i, v[0] * r, v[1] * r, v[2] * r);
    }
    g.computeVertexNormals();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: INK.set, roughness: 0.55, side: THREE.DoubleSide })));
    root.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.64, 2.64, 2.64)), new THREE.LineBasicMaterial({ color: '#64748b' })));
    return root;
  }, [p]);
  const line = useMemo(() => Array.from({ length: 201 }, (_, i): [number, number] => [i / 100, share(n, fromInverse(i / 100))]), [n]);
  const chart = (pen: Pen) => {
    axes(pen, [0, 0.5, 1, 1.5, 2], [0, 0.5, 1], { yName: `share of the cube filled, dimension ${n}`, xName: '1/p' });
    curve(pen, line, INK.mass, { width: 2.5, base: 0, fill: 'rgba(45,212,191,0.14)' });
    disc(pen.ctx, pen.x(inv), pen.y(share(n, p)), 6, INK.inner);
  };
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <SpaceScene build={build} contentKey={String(inv)} height={360} distance={6.6} label="The unit ball of the p-norm in three dimensions, inside its cube" />
        <Board view={[0, 2, 0, 1.03]} height={360} margin={{ left: 34, right: 16, top: 30, bottom: 42 }} draw={chart} onTap={(x) => setInv(clamp(Math.round(100 * x) / 100, 0, 2))} label="Share of the cube that the ball fills, against 1 over p" />
      </div>
      <DemoControls>
        <LabeledSlider label="p, from ∞ down to 1/2" displayValue={`p = ${showP(p)}`} value={inv} min={0} max={2} step={0.01} onValueChange={setInv} />
        <div className="flex flex-wrap gap-2">{([['Cube', 0], ['Rounded cube', 0.2], ['Ball', 0.5], ['Octahedron', 1], ['Star', 2]] as const).map(([name, v]) => <ActionButton key={name} onClick={() => setInv(v)}>{name}</ActionButton>)}</div>
        <LabeledSlider label="Dimension, for the numbers" value={n} min={1} max={20} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={show(pBallVolume(n, p))} label={`volume in dimension ${n}`} />
          <DemoStat value={show(share(n, p))} label="share of the cube around it" />
        </div>
        <DemoCallout>
          {p === Infinity
            ? 'With p = ∞ the ball is the whole cube, in every dimension.'
            : n === 1
              ? 'In dimension 1 every one of these balls is the same stretch from −1 to 1, whatever p is. The picture shows dimension 3.'
            : p < 1
              ? 'Below p = 1 the ball becomes a star with spikes along the axes, and it is no longer convex.'
              : p === 1
                ? `The octahedron. In dimension ${n} it fills 1 part in ${n}! of its cube.`
                : `A smaller p pulls the ball in from the corners of the cube. In dimension ${n} there are ${(2 ** n).toLocaleString('en-US')} corners, so the loss grows quickly with the dimension.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
