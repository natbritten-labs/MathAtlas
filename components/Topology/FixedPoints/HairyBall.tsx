'use client';

import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Viewer3D } from '@/components/Topology/shared/Viewer3D';
import { INK_HEX } from '@/components/Topology/shared/palette';
import type { V3 } from '@/lib/topology/horned-sphere';
import {
  type SphereFieldParams,
  type TorusFieldParams,
  sphereField,
  sphereFieldVanishes,
  sphereZeros,
  torusField,
  torusFieldVanishes,
  torusPoint,
  torusZeros,
} from '@/lib/topology/vector-fields';

/**
 * Comb a sphere and a torus. The field is a mix of simple fields the reader weights; its zeros
 * (bald spots) are found by winding numbers in charts, each with its index, and the indices add up
 * to the Euler characteristic: 2 for the sphere, 0 for the torus.
 */

type Surface = 'sphere' | 'torus';
/** The library works with z up; three.js shows y up. */
const toView = ([x, y, z]: V3): THREE.Vector3 => new THREE.Vector3(x, z, -y);

const fibonacciSphere = (n: number): V3[] =>
  Array.from({ length: n }, (_, k) => {
    const z = 1 - (2 * (k + 0.5)) / n;
    const r = Math.sqrt(1 - z * z);
    const a = k * Math.PI * (3 - Math.sqrt(5));
    return [r * Math.cos(a), r * Math.sin(a), z];
  });
const SPHERE_POINTS = fibonacciSphere(520);

const zeroColour = (index: number) => (index > 0 ? (index > 1 ? INK_HEX.highlight : INK_HEX.open) : INK_HEX.closed);

export function build(surface: Surface, sp: SphereFieldParams, tp: TorusFieldParams, zeros: { point: V3; index: number }[]): THREE.Object3D {
  const root = new THREE.Group();
  const lines: number[] = [];
  if (surface === 'sphere') {
    root.add(new THREE.Mesh(new THREE.SphereGeometry(0.985, 48, 32), new THREE.MeshStandardMaterial({ color: INK_HEX.space, roughness: 0.6, transparent: true, opacity: 0.85 })));
    const vs = SPHERE_POINTS.map((p) => sphereField(p, sp));
    const max = Math.max(1e-12, ...vs.map((v) => Math.hypot(v[0], v[1], v[2])));
    SPHERE_POINTS.forEach((p, k) => {
      const v = vs[k];
      const s = 0.16 / max;
      const a = toView(p);
      const b = toView([p[0] + v[0] * s, p[1] + v[1] * s, p[2] + v[2] * s]).normalize().multiplyScalar(1.0 + 0.002);
      lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
    });
  } else {
    const geo = new THREE.TorusGeometry(1, 0.42 * 0.985, 32, 72);
    // TorusGeometry lies in the xy-plane; the library's torus has its axis along z, which shows as y.
    geo.rotateX(-Math.PI / 2);
    root.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: INK_HEX.space, roughness: 0.6, transparent: true, opacity: 0.85 })));
    const samples: { p: V3; v: V3 }[] = [];
    for (let i = 0; i < 40; i++) for (let j = 0; j < 16; j++) {
      const th = (2 * Math.PI * (i + 0.5)) / 40;
      const ph = (2 * Math.PI * (j + 0.5)) / 16;
      samples.push({ p: torusPoint(th, ph), v: torusField(th, ph, tp) });
    }
    const max = Math.max(1e-12, ...samples.map(({ v }) => Math.hypot(v[0], v[1], v[2])));
    for (const { p, v } of samples) {
      const s = 0.14 / max;
      const a = toView(p);
      const b = toView([p[0] + v[0] * s, p[1] + v[1] * s, p[2] + v[2] * s]);
      lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  root.add(new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color: INK_HEX.path })));
  for (const z of zeros) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshStandardMaterial({ color: zeroColour(z.index), emissive: zeroColour(z.index), emissiveIntensity: 0.4 }));
    m.position.copy(toView(z.point));
    root.add(m);
  }
  return root;
}

export function HairyBall() {
  const [surface, setSurface] = useState<Surface>('sphere');
  const [sp, setSp] = useState<SphereFieldParams>({ rotate: 1, flow: 0.4, dipole: 0, tilt: 0.9 });
  const [tp, setTp] = useState<TorusFieldParams>({ around: 0, through: 0, gradient: 1 });

  const report = useMemo(
    () =>
      surface === 'sphere'
        ? sphereFieldVanishes(sp)
          ? null
          : sphereZeros((p) => sphereField(p, sp))
        : torusFieldVanishes(tp)
          ? null
          : torusZeros(tp),
    [surface, sp, tp]
  );
  const zeros = useMemo(() => report?.zeros ?? [], [report]);
  const key = surface === 'sphere' ? `s-${sp.rotate}-${sp.flow}-${sp.dipole}-${sp.tilt}` : `t-${tp.around}-${tp.through}-${tp.gradient}`;
  const doBuild = useCallback(() => build(surface, sp, tp, zeros), [surface, sp, tp, zeros]);

  const chi = surface === 'sphere' ? 2 : 0;
  const indices = zeros.map((z) => z.index);
  let message: string;
  if (!report) message = 'Every weight is 0, so the field is zero everywhere: the whole surface is bald. Turn a weight up.';
  else if (report.indexSum === null) message = 'A zero sits exactly on the edge of a chart square here, so the count is unreliable. Nudge a slider.';
  else if (surface === 'sphere')
    message = `${zeros.length} bald spot${zeros.length === 1 ? '' : 's'}, with indices ${indices.join(', ')}, adding up to ${report.indexSum}. However you mix the fields, the indices add up to 2, the Euler characteristic of the sphere, so there is always at least one zero: you cannot comb a hairy ball flat.`;
  else if (zeros.length === 0) message = 'No zeros at all: the torus can be combed smoothly, because its Euler characteristic is 0.';
  else message = `${zeros.length} zeros with indices ${indices.join(', ')}: green for index 1 (a top, a bottom, a swirl), rose for index −1 (a saddle). They add up to ${report.indexSum}, the Euler characteristic of the torus. Turn up a flow round the torus and they can disappear in pairs.`;

  const sSlider = (label: string, k: keyof SphereFieldParams, min: number, max: number) => (
    <LabeledSlider label={label} value={sp[k]} min={min} max={max} step={0.05} displayValue={sp[k].toFixed(2)} onValueChange={(v) => setSp((s) => ({ ...s, [k]: v }))} />
  );
  const tSlider = (label: string, k: keyof TorusFieldParams) => (
    <LabeledSlider label={label} value={tp[k]} min={-1} max={1} step={0.05} displayValue={tp[k].toFixed(2)} onValueChange={(v) => setTp((s) => ({ ...s, [k]: v }))} />
  );

  return (
    <DemoFrame>
      <Viewer3D build={doBuild} contentKey={key} height={380} distance={surface === 'sphere' ? 3.4 : 3.8} ariaLabel={`A ${surface} with a field of sky-blue arrows; its zeros marked green for index 1, yellow for index 2 and rose for index −1`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={zeros.length} label="zeros (bald spots)" />
          <DemoStat value={report?.indexSum ?? '—'} label="sum of indices" />
          <DemoStat value={chi} label="Euler characteristic" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="Surface"
          options={[
            { value: 'sphere', label: 'Sphere' },
            { value: 'torus', label: 'Torus' },
          ]}
          value={surface}
          onValueChange={setSurface}
        />
        {surface === 'sphere' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {sSlider('spin about the vertical axis', 'rotate', -1, 1)}
              {sSlider('flow from pole to pole', 'flow', -1, 1)}
              {sSlider('one-spot field', 'dipole', -1, 1)}
              {sSlider('tilt of the flow (radians)', 'tilt', 0, 3.1)}
            </div>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setSp({ rotate: 1, flow: 0, dipole: 0, tilt: 0 })}>Spin</ActionButton>
              <ActionButton onClick={() => setSp({ rotate: 0, flow: 1, dipole: 0, tilt: 0 })}>Pole to pole</ActionButton>
              <ActionButton onClick={() => setSp({ rotate: 0, flow: 0, dipole: 1, tilt: 0 })}>One bald spot</ActionButton>
            </div>
          </>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {tSlider('flow round the hole', 'around')}
            {tSlider('flow round the tube', 'through')}
            {tSlider('uphill flow (height gradient)', 'gradient')}
          </div>
        )}
        <DemoNote>
          Drag to turn the surface. Zeros are found by covering the surface with small chart squares and counting how often the field turns round each one’s
          edge; that count is the total index inside. The one-spot field is a constant flow on the plane carried onto the sphere by stereographic projection.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
