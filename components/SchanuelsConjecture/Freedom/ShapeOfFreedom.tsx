'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';
import { findLink, freeCount, linkText, readShape, valueAt } from '@/lib/schanuel/shadow';
import type { Expr } from '@/lib/calculus/expr';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Stat, useList, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { list: ['x', 'y', 'x*y'], label: 'x, y, xy' },
  { list: ['x+y', 'x*y', 'x^2+y^2'], label: 'x + y, xy, x^2 + y^2' },
  { list: ['x', 'x^2', 'x^3'], label: 'x, x^2, x^3' },
  { list: ['x', 'y', 'z'], label: 'x, y, z' },
  { list: ['x/y', 'y/z', 'z/x'], label: 'x/y, y/z, z/x' },
];
const NAMES = ['a', 'b', 'c'];
const N = 9000;

/** Three expressions in free quantities make a cloud of points. Its dimension is the number that are free. */
export function ShapeOfFreedom() {
  const [list, edit, setAll] = useList(SETS[1].list);
  const read = useMemo(() => list.map((s): { e: Expr | null; error: string | null } => {
    try {
      return { e: readShape(s), error: null };
    } catch (x) {
      return { e: null, error: x instanceof Error ? x.message : 'Not understood' };
    }
  }), [list]);
  const shapes = read.every((r) => r.e) ? read.map((r) => r.e!) : null;
  const free = useMemo(() => (shapes ? freeCount(shapes) : 0), [shapes]);
  const link = useMemo(() => (shapes && free < 3 ? findLink(shapes) : null), [shapes, free]);
  const points = useMemo(() => {
    const at = new Float32Array(3 * N);
    if (!shapes) return at;
    let s = 7;
    const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const raw = Array.from({ length: N }, () => {
      const p = [0, 0, 0].map(() => 3 * rnd() - 1.5);
      return shapes.map((e) => valueAt(e, p));
    });
    // Fit the middle nine tenths of each coordinate into the box.
    const fit = [0, 1, 2].map((k) => {
      const v = raw.map((r) => r[k]).filter(Number.isFinite).sort((a, b) => a - b);
      const [lo, hi] = [v[Math.floor(v.length * 0.05)] ?? 0, v[Math.floor(v.length * 0.95)] ?? 0];
      return { mid: (lo + hi) / 2, half: (hi - lo) / 2 || 1 };
    });
    raw.forEach((r, i) => r.forEach((v, k) => {
      const w = (v - fit[k].mid) / fit[k].half;
      at[3 * i + k] = Number.isFinite(w) && Math.abs(w) < 1.6 ? 1.15 * w : NaN;
    }));
    // A point with one bad coordinate is dropped entirely, by hiding it at the center of the camera's blind spot.
    for (let i = 0; i < N; i++) if (![0, 1, 2].every((k) => Number.isFinite(at[3 * i + k]))) at.set([99, 99, 99], 3 * i);
    return at;
  }, [shapes]);
  const word = ['a single point', 'a curve', 'a surface', 'a solid cloud'][free];
  return (
    <DemoFrame>
      <Board>
        <Scene3D
          contentKey={list.join('|')}
          distance={6}
          height={360}
          label={`The points (${list.join(', ')}) for many choices of x, y and z. They form ${word}.`}
          build={() => {
            const g = new THREE.Group();
            g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 2.6, 2.6)), new THREE.LineBasicMaterial({ color: '#475569' })));
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
            geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
            g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: INK.free, size: 0.028, transparent: true, opacity: 0.8 })));
            return g;
          }}
        />
        <div className="flex items-center justify-center gap-2" role="img" aria-label={`${free} of 3 are free`}>
          {[0, 1, 2].map((k) => <span key={k} className="h-3 w-14 rounded-full" style={{ background: k < free ? INK.free : INK.faint }} />)}
          <span className="text-sm" style={{ color: INK.text }}>{free} of 3 free</span>
        </div>
      </Board>
      <DemoControls>
        <Chips label="Lists to try" options={SETS.map((s, i) => ({ value: i, label: s.label }))} value={SETS.findIndex((s) => s.list.join() === list.join())} onPick={(i) => setAll(SETS[i].list)} />
        <div className="grid gap-3 sm:grid-cols-3">
          {list.map((v, k) => <TextField key={k} label={`${NAMES[k]} =`} value={v} maxLength={40} onChange={(t) => edit(k, t)} error={read[k].error?.replace(/\.$/, '')} />)}
        </div>
        <Stat value={!shapes ? 'waiting for three expressions' : link ? withMath(linkText(link, NAMES)) : free === 3 ? 'none' : 'none of degree 4 or less with small coefficients'} label="a polynomial link between a, b and c" />
        <DemoCallout>
          {!shapes ? (
            <>One of the expressions cannot be read yet.</>
          ) : free === 3 ? (
            <><Verdict good>All three are free.</Verdict> The points fill a solid cloud. Knowing two of the values never fixes the third.</>
          ) : free === 2 ? (
            <><Verdict good={null}>Two are free.</Verdict> The points lie on a surface. {link ? 'Its equation is the link found above' : 'It has an equation, but not a simple one'}, so any two values leave only a few choices for the third.</>
          ) : free === 1 ? (
            <><Verdict good={null}>Only one is free.</Verdict> The points lie on a curve. Once you know one changing value, the others are fixed up to a few choices.</>
          ) : (
            <>Nothing here is free. The three expressions are plain numbers.</>
          )}
        </DemoCallout>
        <DemoNote>Mathematicians call this count the transcendence degree. Here x, y and z stand for quantities with no link between them at all. The count is computed from derivatives at random points, and the link by exact linear algebra.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
