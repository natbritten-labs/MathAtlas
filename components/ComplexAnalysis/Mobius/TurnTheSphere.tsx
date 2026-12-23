'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { formatComplex, formatReal, TAU, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { applyMobius, circleThrough, fromSphere, inverseMobius, rotation, type Point } from '@/lib/complex/mobius';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, OptionGroup, PortraitKey, tidyZero, useLoop } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { Scene3D } from '../shared/Scene3D';
import { ball, onSphere, paintedSphere, ringOnSphere } from '../shared/sphere';
import { usePalette } from '../shared/usePalette';
import { imageOf } from './curves';

/** Turning the Riemann sphere is a Möbius map of the plane, and circles on it cast shadows that are circles or lines. */

type Vec = readonly [number, number, number];
const S = Math.SQRT1_2;
const AXES: { label: string; axis: Vec }[] = [
  { label: 'through 0 and ∞', axis: [0, 0, 1] },
  { label: 'through 1 and −1', axis: [1, 0, 0] },
  { label: 'tilted', axis: [0, -S, S] },
];
const CIRCLES: { label: string; pole: Vec; height: number }[] = [
  { label: 'the equator', pole: [0, 0, 1], height: 0 },
  { label: 'a small circle', pole: [0.6, 0, -0.8], height: 0.86 },
  { label: 'a circle through the top', pole: [0.8, 0, 0.6], height: 0.6 },
];
const N = 72;
const WHEEL = formula('(a*z+b)/(c*z+d)', ['a', 'b', 'c', 'd']);

/** The circle where the sphere meets the plane pole · x = height, as points of the extended plane. */
function circleOnSphere({ pole: [x, y, z], height }: { pole: Vec; height: number }): Point[] {
  const n = new THREE.Vector3(x, y, z);
  const u = new THREE.Vector3(0, 1, 0);
  const v = new THREE.Vector3().crossVectors(n, u);
  const r = Math.sqrt(1 - height * height);
  // a half step keeps the samples off the north pole itself
  return Array.from({ length: N }, (_, k) => {
    const t = (TAU * (k + 0.5)) / N;
    const p = n.clone().multiplyScalar(height).addScaledVector(u, r * Math.sin(t)).addScaledVector(v, r * Math.cos(t));
    return fromSphere([p.x, p.y, p.z]);
  });
}

export function TurnTheSphere() {
  const [axis, setAxis] = useState(1);
  const [which, setWhich] = useState(0);
  const [angle, setAngle] = useState(40);
  const [running, setRunning] = useState(false);
  const palette = usePalette();
  const box = useRef<HTMLDivElement>(null);
  useLoop(box, running, (dt) => setAngle((v) => (v + 30 * dt) % 360));

  const m = rotation(AXES[axis].axis, (angle * Math.PI) / 180);
  const back = inverseMobius(m);
  const start = circleOnSphere(CIRCLES[which]);
  const now = start.map((p) => applyMobius(m, p));
  const shadow = now.filter((p): p is Complex => p !== 'infinity');
  // three well separated points decide the circle
  const c = circleThrough(shadow[4], shadow[28], shadow[52]);
  const straight = !('radius' in c) || c.radius > 60;
  const state = useRef({ now, angle, axis });
  state.current = { now, angle, axis };
  const drawn = useRef('');

  const build = () => {
    const root = new THREE.Group();
    const sphere = paintedSphere((z) => z, palette);
    sphere.name = 'sphere';
    root.add(sphere);
    const floor = new THREE.Mesh(new THREE.RingGeometry(1, 3.4, 96), new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
    root.add(floor);
    root.add(ball(onSphere('infinity', 1.02), INK.white, 0.05));
    const moving = new THREE.Group();
    moving.name = 'moving';
    root.add(moving);
    root.position.z = -0.1;
    drawn.current = '';
    return root;
  };
  const onFrame = (root: THREE.Object3D) => {
    const s = state.current;
    const key = `${s.angle}-${s.axis}-${which}`;
    if (drawn.current === key) return;
    drawn.current = key;
    root.getObjectByName('sphere')?.quaternion.setFromAxisAngle(new THREE.Vector3(...AXES[s.axis].axis), (s.angle * Math.PI) / 180);
    const moving = root.getObjectByName('moving');
    if (!moving) return;
    for (const child of [...moving.children]) {
      moving.remove(child);
      const mesh = child as THREE.Mesh;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    moving.add(ringOnSphere(s.now, INK.white, 0.018));
    const top = new THREE.Vector3(0, 0, 1);
    const rays: THREE.Vector3[] = [];
    const floorLine: THREE.Vector3[] = [];
    s.now.forEach((p, k) => {
      if (p === 'infinity') return;
      const flat = new THREE.Vector3(p.re, p.im, 0);
      const far = flat.length() > 3.4;
      if (!far) {
        const next = s.now[(k + 1) % N];
        if (next !== 'infinity' && Math.hypot(next.re, next.im) < 3.4) floorLine.push(flat, new THREE.Vector3(next.re, next.im, 0));
      }
      if (k % 6 === 0) {
        // the ray runs from the top through the sphere's point to the plane, whichever comes first
        const end = far ? top.clone().lerp(flat, Math.max(3.4 / flat.length(), 0)) : flat;
        rays.push(top, end.lengthSq() < 1 ? onSphere(p) : end);
      }
    });
    moving.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rays), new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.55 })));
    moving.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(floorLine), new THREE.LineBasicMaterial({ color: INK.path })));
  };

  return (
    <DemoFrame>
      <div ref={box} className="grid items-center gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Scene3D build={build} contentKey={`${which}-${palette}`} onFrame={onFrame} label="The Riemann sphere, turned, with rays from its top through a circle to the plane" height={340} distance={6.3} />
        <Plane view={{ re: 0, im: 0, half: 3 }} paint={WHEEL} params={[back.a, back.b, back.c, back.d]} label="The plane after the turn" caption="The plane, moved by the same turn" overlay={(pen) => {
          pen.line(imageOf(m, start.concat(start[0]).filter((p): p is Complex => p !== 'infinity')), INK.path, { width: 3, halo: true });
        }} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Axis of the turn" className="flex-wrap" options={AXES.map((a, k) => ({ value: k, label: a.label }))} value={axis} onValueChange={setAxis} />
        <OptionGroup aria-label="Circle" className="flex-wrap" options={CIRCLES.map((a, k) => ({ value: k, label: a.label }))} value={which} onValueChange={setWhich} />
        <LabeledSlider label="turn of the sphere" value={Math.round(angle)} min={0} max={360} displayValue={`${Math.round(angle)}°`} onValueChange={(v) => {
          setRunning(false);
          setAngle(v);
        }} />
        <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Keep turning'}</ActionButton>
        <Legend items={[[INK.white, 'a circle on the sphere'], [INK.path, 'its shadow on the plane, cast from the top']]} />
        <p className="font-mono text-xs leading-relaxed text-muted-foreground">
          z ↦ (az + b)/(cz + d) with a = {formatComplex(tidyZero(m.a, 1e-6), 2)}, b = {formatComplex(tidyZero(m.b, 1e-6), 2)}, c = {formatComplex(tidyZero(m.c, 1e-6), 2)}, d = {formatComplex(tidyZero(m.d, 1e-6), 2)}
        </p>
        <DemoCallout>
          {straight
            ? 'The circle passes through the top, or so near that you cannot tell, and its shadow is a straight line. A line is a circle through ∞.'
            : `The shadow is a circle with centre ${formatComplex(tidyZero(c.centre, 1e-6), 2)} and radius ${formatReal(c.radius, 2)}. Turn the sphere until the circle passes through the top.`}
        </DemoCallout>
        <DemoNote>0 is the bottom of the sphere, the unit circle its equator and ∞ its top. Only turns are shown here: a general Möbius map also stretches the sphere.</DemoNote>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
