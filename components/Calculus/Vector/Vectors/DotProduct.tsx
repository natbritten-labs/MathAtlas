'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { arrowMesh, axesGroup, setArrow, textSprite, useThreeScene } from '../../shared/three';
import {
  type Vec3,
  angleBetween,
  dot,
  norm,
  projection,
  rejection,
  scalarProjection,
} from '@/lib/calculus/vectors';
import {
  VEC,
  arcPoints,
  attachDrag,
  dotMesh,
  dynamicLine,
  fmt,
  hitSphere,
  horizontalPlane,
  paren,
  setLine,
} from '../sceneKit';
import { VectorSliders } from './VectorSliders';
import { MathText } from '@/components/shared/MathText';

/**
 * Two vectors u and v from the origin. The dot product appears twice — as
 * u₁v₁ + u₂v₂ + u₃v₃ and as |u||v| cos θ — and as a picture: the shadow of v
 * on the line of u, whose signed length is u·v/|u|. Drag the tips (in the
 * screen plane, or on the floor in xy-plane mode) or use the sliders.
 */

const HEIGHT = 440;
const LIMIT = 3;

type Mode = 'space' | 'floor';

const clampVec = (p: THREE.Vector3, flat: boolean): Vec3 => {
  const c = (x: number) => Math.round(Math.max(-LIMIT, Math.min(LIMIT, x)) * 20) / 20;
  return [c(p.x), c(p.y), flat ? 0 : c(p.z)];
};

function signColor(d: number, scale: number): string {
  if (Math.abs(d) < 1e-3 * Math.max(1, scale)) return '#fbbf24';
  return d > 0 ? '#34d399' : '#f43f5e';
}

export function DotProduct() {
  const [u, setU] = useState<Vec3>([2.5, 0.5, 0.5]);
  const [v, setV] = useState<Vec3>([1.2, 2, 1.5]);
  const [mode, setMode] = useState<Mode>('space');
  const stateRef = useRef({ u, v, mode, version: 0 });
  stateRef.current = { u, v, mode, version: stateRef.current.version + 1 };
  const dragRef = useRef<(id: string, p: THREE.Vector3) => void>(() => {});
  dragRef.current = (id, p) => {
    const next = clampVec(p, mode === 'floor');
    if (id === 'u') setU(next);
    else setV(next);
  };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [4.6, -6, 4], target: [0.8, 0.6, 0.6] }, (ctx) => {
    const { scene } = ctx;
    scene.add(axesGroup({ size: 3.5, gridStep: 1 }));

    const uLine = dynamicLine(2, VEC.u, { opacity: 0.3 });
    const arrowU = arrowMesh(VEC.u, 0.045);
    const arrowV = arrowMesh(VEC.v, 0.045);
    const arrowP = arrowMesh(VEC.proj, 0.075);
    (arrowP.children as THREE.Mesh[]).forEach((m) => {
      const mat = m.material as THREE.MeshPhongMaterial;
      mat.transparent = true;
      mat.opacity = 0.75;
    });
    const drop = dynamicLine(2, '#e2e8f0', { dashed: true, dash: 0.1, opacity: 0.9 });
    const square = dynamicLine(3, '#e2e8f0', { opacity: 0.8 });
    const arc = dynamicLine(48, '#34d399');
    const theta = textSprite('θ', { size: 0.32 });
    const tipU = new THREE.Group();
    tipU.add(dotMesh(VEC.u, 0.08), hitSphere());
    const tipV = new THREE.Group();
    tipV.add(dotMesh(VEC.v, 0.08), hitSphere());
    const labelU = textSprite('u', { color: VEC.u, size: 0.38 });
    const labelV = textSprite('v', { color: VEC.v, size: 0.38 });
    const labelP = textSprite('proj', { color: VEC.proj, size: 0.26, font: '600 56px ui-sans-serif, system-ui' });
    scene.add(uLine, arrowP, arrowU, arrowV, drop, square, arc, theta, tipU, tipV, labelU, labelV, labelP);

    attachDrag(
      ctx,
      () => [
        { id: 'u', object: tipU },
        { id: 'v', object: tipV },
      ],
      (id, p) => dragRef.current(id, p),
      () => (stateRef.current.mode === 'floor' ? horizontalPlane(0) : null)
    );

    let seen = -1;
    return () => {
      const s = stateRef.current;
      if (s.version === seen) return;
      seen = s.version;
      const { u: a, v: b } = s;
      const O = { x: 0, y: 0, z: 0 };
      setArrow(arrowU, O, { x: a[0], y: a[1], z: a[2] });
      setArrow(arrowV, O, { x: b[0], y: b[1], z: b[2] });
      tipU.position.set(...a);
      tipV.position.set(...b);
      const lu = norm(a);
      const lv = norm(b);
      const off = (p: Vec3, l: number): [number, number, number] =>
        l > 1e-6 ? [p[0] * (1 + 0.18 / l), p[1] * (1 + 0.18 / l), p[2] * (1 + 0.18 / l) + 0.12] : [0.15, 0.15, 0.15];
      labelU.position.set(...off(a, lu));
      labelV.position.set(...off(b, lv));

      const p = projection(b, a);
      setArrow(arrowP, O, { x: p[0], y: p[1], z: p[2] }, 0.22);
      labelP.visible = norm(p) > 0.3;
      labelP.position.set(p[0] * 0.5, p[1] * 0.5, p[2] * 0.5 - 0.22);
      if (lu > 1e-6) {
        const k = 5 / lu;
        setLine(uLine, [[-a[0] * k, -a[1] * k, -a[2] * k], [a[0] * k, a[1] * k, a[2] * k]]);
      }
      setLine(drop, [b, p]);
      // right-angle mark at the foot of the perpendicular
      const r = rejection(b, a);
      const lr = norm(r);
      square.visible = lr > 0.25 && lu > 1e-6;
      if (square.visible) {
        const sz = 0.16;
        const toV: Vec3 = [(r[0] / lr) * sz, (r[1] / lr) * sz, (r[2] / lr) * sz];
        const dir = dot(p, a) >= 0 && norm(p) > sz ? -1 : 1;
        const along: Vec3 = [((dir * a[0]) / lu) * sz, ((dir * a[1]) / lu) * sz, ((dir * a[2]) / lu) * sz];
        setLine(square, [
          [p[0] + toV[0], p[1] + toV[1], p[2] + toV[2]],
          [p[0] + toV[0] + along[0], p[1] + toV[1] + along[1], p[2] + toV[2] + along[2]],
          [p[0] + along[0], p[1] + along[1], p[2] + along[2]],
        ]);
      }
      // the angle
      const d = dot(a, b);
      const ok = lu > 1e-6 && lv > 1e-6;
      arc.visible = ok;
      theta.visible = ok;
      if (ok) {
        const radius = Math.max(0.3, Math.min(0.9, 0.35 * Math.min(lu, lv)));
        const pts = arcPoints([0, 0, 0], a, b, radius, 40);
        setLine(arc, pts);
        (arc.material as THREE.LineBasicMaterial).color.set(signColor(d, lu * lv));
        const mid = pts[Math.floor(pts.length / 2)];
        if (mid) theta.position.set(mid[0] * 1.35, mid[1] * 1.35, mid[2] * 1.35);
        else theta.visible = false;
      }
    };
  });

  const d = dot(u, v);
  const lu = norm(u);
  const lv = norm(v);
  const angle = angleBetween(u, v);
  const deg = (angle * 180) / Math.PI;
  const zero = Math.abs(d) < 1e-3 * Math.max(1, lu * lv);
  const tone = zero ? 'amber' : d > 0 ? 'emerald' : 'rose';

  const perpendicular = () => {
    let r = rejection(v, u);
    if (norm(r) < 0.2) {
      // v lies along u: pick any direction perpendicular to u
      r = Math.abs(u[2]) < 0.9 * lu ? [-u[1], u[0], 0] : [0, -u[2], u[1]];
    }
    setV(r);
  };

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="Two vectors u and v in space, the shadow of v on the line of u, and the angle between them. Drag the tips to move them."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(d)} label="u · v" tone={tone} />
          <DemoStat value={Number.isFinite(deg) ? `${deg.toFixed(1)}°` : '—'} label="angle θ between u and v" tone={tone} />
          <DemoStat value={fmt(scalarProjection(v, u))} label={<MathText>{'comp_u v = u·v / |u| (signed shadow)'}</MathText>} tone="violet" />
          <DemoStat value={`${fmt(lu)}, ${fmt(lv)}`} label="|u|, |v|" />
        </div>
        <div className="space-y-1 rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
          <div>
            u·v = u₁v₁ + u₂v₂ + u₃v₃ = {paren(u[0])}·{paren(v[0])} + {paren(u[1])}·{paren(v[1])} + {paren(u[2])}·
            {paren(v[2])} = <span className="font-bold">{fmt(d, 3)}</span>
          </div>
          <div>
            |u||v| cos θ = {fmt(lu, 3)} × {fmt(lv, 3)} × cos({Number.isFinite(deg) ? deg.toFixed(1) : '—'}°) ={' '}
            <span className="font-bold">{Number.isFinite(angle) ? fmt(lu * lv * Math.cos(angle), 3) : '—'}</span>
          </div>
        </div>
        <DemoCallout tone={tone}>
          {lu < 1e-6 || lv < 1e-6
            ? 'A zero vector has no direction, so the angle is undefined, but the dot product is still 0.'
            : zero
              ? 'u · v = 0: the vectors are perpendicular. v casts no shadow on the line of u.'
              : d > 0
                ? `The angle is acute (${deg.toFixed(0)}° < 90°), so cos θ > 0 and u · v is positive: v leans along u, and its shadow points the same way as u.`
                : `The angle is obtuse (${deg.toFixed(0)}° > 90°), so cos θ < 0 and u · v is negative: v leans against u, and its shadow points backwards.`}
        </DemoCallout>
        <OptionGroup<Mode>
          aria-label="Dragging mode"
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            if (m === 'floor') {
              setU([u[0], u[1], 0]);
              setV([v[0], v[1], 0]);
            }
          }}
          options={[
            { value: 'space', label: 'Drag in space (screen plane)' },
            { value: 'floor', label: 'Drag in the xy-plane' },
          ]}
        />
        <VectorSliders name="u" value={u} onChange={setU} tone="cyan" lockZ={mode === 'floor'} />
        <VectorSliders name="v" value={v} onChange={setV} tone="fuchsia" lockZ={mode === 'floor'} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={perpendicular}>
            Make v perpendicular to u
          </ActionButton>
          <ActionButton onClick={() => setV([-v[0], -v[1], -v[2]])}>Flip v</ActionButton>
          <ActionButton
            onClick={() => {
              setU([2.5, 0.5, 0.5]);
              setV([1.2, 2, 1.5]);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Drag a coloured tip to move it; drag anywhere else to turn the view. In space mode a tip slides
          in the plane facing you, so turn the view to push it in a new direction. The violet arrow is
          proj<sub>u</sub> v = (u·v / |u|²) u, and the dashed segment is the dropped perpendicular. “Make
          perpendicular” subtracts that shadow from v, one step of the Gram–Schmidt process.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
