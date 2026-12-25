'use client';

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ActionButton } from '@/components/shared/DemoControls';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView, whole } from '../shared/Kit';
import { INK } from '../shared/palette';

const colour = (c: string) => new THREE.Color(c);
const neg = (v: number) => (v < 0 ? `(−${-v})` : String(v));

/**
 * Every small product of an n × n matrix product as a cube in 3D: cube (i, k, j) is a_ik·b_kj. A sits on the
 * left wall, B on the back wall, and each vertical column of cubes adds up to one entry of C on the floor.
 */
export function ProductCube() {
  const [n, setN] = useState(3);
  const [seed, setSeed] = useState(1);
  const [picked, setPicked] = useState(1);
  const { a, b, c } = useMemo(() => {
    const r = makeRandom(seed * 31 + n);
    const v = () => Math.floor(r() * 7) - 3 || 1;
    const a = Array.from({ length: n * n }, v);
    const b = Array.from({ length: n * n }, v);
    const c = Array.from({ length: n * n }, (_, t) => {
      const [i, j] = [Math.floor(t / n), t % n];
      return a.slice(i * n, i * n + n).reduce((s, x, k) => s + x * b[k * n + j], 0);
    });
    return { a, b, c };
  }, [n, seed]);
  const p = Math.min(picked, n * n - 1);
  const [pi, pj] = [Math.floor(p / n), p % n];
  const max = Math.max(...a.flatMap((x) => b.map((y) => Math.abs(x * y))));

  const build = () => {
    const root = new THREE.Group();
    const half = (n - 1) / 2;
    const at = (x: number, y: number, z: number) => new THREE.Vector3(x - half, half - y, z - half);
    const box = new THREE.BoxGeometry(1, 1, 1);
    const tile = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n; k++)
        for (let j = 0; j < n; j++) {
          const v = a[i * n + k] * b[k * n + j];
          const on = i === pi && j === pj;
          const s = 0.25 + 0.55 * Math.sqrt(Math.abs(v) / max);
          const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: colour(on ? INK.picked : v < 0 ? INK.wrong : INK.product), transparent: !on, opacity: on ? 1 : 0.55 }));
          m.scale.setScalar(s);
          m.position.copy(at(j, i, k));
          root.add(m);
        }
    // A on the left wall at x = −1, B on the back wall at y = −1 (in row terms), C on the floor.
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n; k++) {
        const t = new THREE.Mesh(tile, new THREE.MeshStandardMaterial({ color: colour(INK.a), transparent: true, opacity: i === pi ? 0.95 : 0.3 }));
        t.scale.set(0.15, 1, 1);
        t.position.copy(at(-1.2, i, k));
        root.add(t);
      }
    for (let k = 0; k < n; k++)
      for (let j = 0; j < n; j++) {
        const t = new THREE.Mesh(tile, new THREE.MeshStandardMaterial({ color: colour(INK.b), transparent: true, opacity: j === pj ? 0.95 : 0.3 }));
        t.scale.set(1, 0.15, 1);
        t.position.copy(at(j, -1.2, k));
        root.add(t);
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const t = new THREE.Mesh(tile, new THREE.MeshStandardMaterial({ color: colour(INK.c), transparent: true, opacity: i === pi && j === pj ? 0.95 : 0.3 }));
        t.scale.set(1, 1, 0.15);
        t.position.copy(at(j, i, -1.2));
        root.add(t);
      }
    return root;
  };

  return (
    <DemoFrame>
      <Board>
        <Caption>Each violet cube is one product a·b, larger for larger values and rose when negative. A is on the left wall in blue, B on the back wall in amber, and each vertical column of cubes adds up to one green tile of C on the floor. Turn it with the mouse, two fingers or the arrows.</Caption>
        <Scene3D build={build} contentKey={`${n}-${seed}-${p}`} label={`A cube of ${n * n * n} products for a ${n} by ${n} matrix product`} distance={2.6 * n + 4} />
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <MatrixView values={a} columns={n} colour={INK.a} label="A" size={28} tint={(t) => (Math.floor(t / n) === pi ? `${INK.a}` : undefined)} />
          <span>×</span>
          <MatrixView values={b} columns={n} colour={INK.b} label="B" size={28} tint={(t) => (t % n === pj ? `${INK.b}` : undefined)} />
          <span>=</span>
          <MatrixView values={c} columns={n} colour={INK.c} label="C" size={34} onPick={setPicked} picked={p} />
        </div>
        <p className="font-mono text-xs" style={{ color: INK.dim }}>
          Row {pi + 1}, column {pj + 1} of C: {Array.from({ length: n }, (_, k) => `${neg(a[pi * n + k])}·${neg(b[k * n + pj])}`).join(' + ')} = {c[p] < 0 ? `−${-c[p]}` : c[p]}
        </p>
        <Key items={[[INK.product, 'a product'], [INK.wrong, 'a negative product'], [INK.picked, 'products for the chosen entry'], [INK.a, 'A'], [INK.b, 'B'], [INK.c, 'C']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Size n" value={n} min={2} max={5} onValueChange={setN} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New numbers</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(n ** 3)} label="products: the cubes" tone="violet" />
          <DemoStat value={whole(n * n * (n - 1))} label="additions down the columns" />
        </div>
        <DemoCallout>
          The ordinary method makes every cube: n<sup>3</sup> = {whole(n ** 3)} products for n = {n}. Doubling n multiplies the cubes by eight. Every fast method in this module finds a way to get the floor without making every cube.
        </DemoCallout>
        <DemoNote>Press an entry of C to light up its column of cubes and the row of A and column of B it uses.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
