'use client';

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { rationalRank } from '@/lib/schanuel/machine';
import { isRealForm, value } from '@/lib/schanuel/tower';
import { Reals } from '@/lib/schanuel/ball';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, NumberField, readExact, Stat, useList, Verdict } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { label: 'log 2, log 3, log 6', list: ['log(2)', 'log(3)', 'log(6)'] },
  { label: '1, √2, √3', list: ['1', 'sqrt(2)', 'sqrt(3)'] },
  { label: '1, 2, 3', list: ['1', '2', '3'] },
  { label: '1, π, 22/7', list: ['1', 'pi', '22/7'] },
  { label: '1, e, π', list: ['1', 'e', 'pi'] },
];
/** Every relation a·z₁ + b·z₂ + c·z₃ = 0 is a grid point on one plane through the origin. */
export function PlaneOfRelations() {
  const [list, edit, setAll] = useList(SETS[0].list);
  const [size, setSize] = useState(4);
  const read = useMemo(() => list.map((s) => {
    const r = readExact(s);
    if (r.num && !isRealForm(r.num)) return { ...r, num: null, error: 'Use a real number here' };
    if (r.num) {
      try {
        const v = Reals.forDigits(30);
        const x = v.toNumber(value(v, r.num).re);
        if (Number.isFinite(x) && Math.abs(x) < 1e6) return { ...r, at: x };
      } catch { /* fall through to the message */ }
      return { ...r, num: null, error: 'That number is too large here' };
    }
    return r;
  }), [list]);
  const ok = read.every((r) => r.num);
  const rank = useMemo(() => (ok ? rationalRank(read.map((r) => r.num!)) : null), [ok, read]);
  const at = read.map((r) => ('at' in r ? (r.at as number) : 0));
  const long = Math.hypot(...at);
  const { exact, near } = useMemo(() => {
    const [exact, near]: [number[][], number[][]] = [[], []];
    if (!rank) return { exact, near };
    // The proved relations span a lattice; a grid point is a relation exactly when it is a rational combination of them.
    const rows = rank.relations.map((v) => v.map(Number));
    const dim = rows.length;
    for (let a = -size; a <= size; a++) for (let b = -size; b <= size; b++) for (let c = -size; c <= size; c++) {
      const p = [a, b, c];
      const cross = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const inside = dim === 0 ? !a && !b && !c : dim === 1 ? cross(p, rows[0]).every((x) => x === 0) : dim === 2 ? (() => {
        const w = cross(rows[0], rows[1]);
        return w[0] * a + w[1] * b + w[2] * c === 0;
      })() : true;
      if (inside) exact.push(p);
      else if (long && Math.abs(a * at[0] + b * at[1] + c * at[2]) / long < 0.12) near.push(p);
    }
    return { exact, near };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rank, size, long, at[0], at[1], at[2]]);
  const free = rank?.rank ?? 0;
  const spread = ['only the origin', 'a line of points', 'points all over the plane', 'every grid point'][rank?.relations.length ?? 0];
  return (
    <DemoFrame>
      <Board>
        <Scene3D
          contentKey={`${list.join('|')}|${size}|${ok}`}
          distance={6.4}
          height={370}
          label={`The plane of relations. It meets the grid of whole numbers in ${spread}.`}
          build={() => {
            const g = new THREE.Group();
            const k = 1.35 / size;
            if (!ok || !long) return g;
            const normal = new THREE.Vector3(at[0], at[1], at[2]).normalize();
            const plane = new THREE.Mesh(new THREE.CircleGeometry(2.05, 64), new THREE.MeshBasicMaterial({ color: INK.input, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
            plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
            g.add(plane);
            const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => new THREE.Vector3(2.05 * Math.cos((i * Math.PI) / 48), 2.05 * Math.sin((i * Math.PI) / 48), 0))), new THREE.LineBasicMaterial({ color: INK.input }));
            rim.quaternion.copy(plane.quaternion);
            g.add(rim);
            const cloud = (points: number[][], colour: string, radius: number) => {
              if (!points.length) return;
              const m = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 14, 10), new THREE.MeshLambertMaterial({ color: colour }), points.length);
              points.forEach((p, i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(k * p[0], k * p[1], k * p[2])));
              g.add(m);
            };
            cloud(exact, INK.good, 0.075);
            cloud(near, INK.bad, 0.04);
            const all: number[] = [];
            for (let a = -size; a <= size; a++) for (let b = -size; b <= size; b++) for (let c = -size; c <= size; c++) all.push(k * a, k * b, k * c);
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(all, 3));
            g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#64748b', size: 0.022 })));
            return g;
          }}
        />
        <Key items={[[INK.input, 'the plane a·z₁ + b·z₂ + c·z₃ = 0'], [INK.good, 'grid point on it: a true relation'], [INK.bad, 'close, but not on it']].map(([c, t]) => [c, t.replace('₁', '1').replace('₂', '2').replace('₃', '3')] as [string, string])} />
      </Board>
      <DemoControls>
        <Chips label="Lists to try" options={SETS.map((s, i) => ({ value: i, label: s.label }))} value={SETS.findIndex((s) => s.list.join() === list.join())} onPick={(i) => setAll(SETS[i].list)} />
        <div className="grid gap-3 sm:grid-cols-3">
          {list.map((v, i) => <NumberField key={i} label={`Number ${i + 1}`} value={v} onChange={(t) => edit(i, t)} error={read[i].error} />)}
        </div>
        <LabeledSlider label="Size of the grid" value={size} min={2} max={7} step={1} onValueChange={setSize} />
        <Stat value={!rank ? '…' : free === rank.most ? `${free}` : `${free} at least, ${rank.most} at most`} label="rational rank" />
        <DemoCallout>
          {!rank ? (
            <>One of the numbers cannot be used here.</>
          ) : !long ? (
            <>All three numbers are 0, so every grid point is a relation and the rank is 0.</>
          ) : free < rank.most ? (
            <><Verdict good={null}>Not settled.</Verdict> No relation shows itself, but the older theorems do not rule out one far away. Schanuel’s conjecture can.</>
          ) : free === 3 ? (
            <><Verdict good>The plane misses every grid point except 0.</Verdict> The three numbers are independent over the fractions, however large you make the grid.</>
          ) : free === 2 ? (
            <><Verdict good={null}>One line of green points.</Verdict> There is one basic relation between the three numbers, and the others are multiples of it. The rank is 3 − 1 = 2.</>
          ) : (
            <><Verdict good={false}>Green points spread over the whole plane.</Verdict> All three numbers are fractions of a single one, so the rank is 3 − 2 = 1.</>
          )}
        </DemoCallout>
        <DemoNote>The green points come from exact arithmetic. The red ones show why looking is not enough: they lie so close to the plane that a picture cannot tell. Turn the scene until you see the plane from its edge.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
