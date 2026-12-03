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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { arrowMesh, axesGroup, setArrow, textSprite, useThreeScene } from '../../shared/three';
import { type Vec3, add, angleBetween, cross, dot, norm, normalize, scale, sub, tripleProduct } from '@/lib/calculus/vectors';
import {
  VEC,
  arcPoints,
  arcTubeGeometry,
  attachDrag,
  dotMesh,
  dynamicLine,
  fmt,
  hitSphere,
  paren,
  polygonMesh,
  setLine,
  setPolygon,
} from '../sceneKit';
import { VectorSliders } from './VectorSliders';

/**
 * u × v as an arrow standing perpendicular to the parallelogram that u and v
 * span, as long as that parallelogram’s area. A curling arrow sweeps from u
 * to v to show the right-hand rule; swapping u and v flips everything. A
 * third vector w completes a parallelepiped whose signed volume is the
 * scalar triple product w · (u × v).
 */

const HEIGHT = 440;
const LIMIT = 3;
const INITIAL: { u: Vec3; v: Vec3; w: Vec3 } = { u: [2, 0.4, 0], v: [0.6, 1.8, 0.3], w: [0.4, 0.5, 1.6] };

const clampVec = (p: THREE.Vector3): Vec3 => {
  const c = (x: number) => Math.round(Math.max(-LIMIT, Math.min(LIMIT, x)) * 20) / 20;
  return [c(p.x), c(p.y), c(p.z)];
};

export function CrossProduct() {
  const [u, setU] = useState<Vec3>(INITIAL.u);
  const [v, setV] = useState<Vec3>(INITIAL.v);
  const [w, setW] = useState<Vec3>(INITIAL.w);
  const [box, setBox] = useState(false);
  const [curl, setCurl] = useState(true);
  const stateRef = useRef({ u, v, w, box, curl, version: 0 });
  stateRef.current = { u, v, w, box, curl, version: stateRef.current.version + 1 };
  const dragRef = useRef<(id: string, p: THREE.Vector3) => void>(() => {});
  dragRef.current = (id, p) => {
    const next = clampVec(p);
    if (id === 'u') setU(next);
    else if (id === 'v') setV(next);
    else setW(next);
  };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [6.2, -6.4, 5.2], target: [0.6, 0.6, 0.9] }, (ctx) => {
    const { scene } = ctx;
    scene.add(axesGroup({ size: 3.5, gridStep: 1 }));

    const arrowU = arrowMesh(VEC.u, 0.045);
    const arrowV = arrowMesh(VEC.v, 0.045);
    const arrowW = arrowMesh(VEC.w, 0.045);
    const arrowC = arrowMesh(VEC.cross, 0.06);
    const gram = polygonMesh(4, VEC.cross, 0.3);
    const gramEdge = dynamicLine(5, VEC.cross, { opacity: 0.7 });
    const curlArc = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhongMaterial({ color: '#e2e8f0', shininess: 40 }));
    let perSegment = 0;
    const curlGhost = dynamicLine(64, '#e2e8f0', { opacity: 0.3 });
    const curlHead = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 14), new THREE.MeshPhongMaterial({ color: '#e2e8f0' }));
    const height = dynamicLine(2, VEC.w, { dashed: true, dash: 0.08, opacity: 0.9 });

    // the parallelepiped: six faces and twelve edges
    const faces = Array.from({ length: 6 }, () => polygonMesh(4, VEC.w, 0.1));
    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
    const edges = new THREE.LineSegments(edgeGeometry, new THREE.LineBasicMaterial({ color: VEC.w, transparent: true, opacity: 0.6 }));
    edges.frustumCulled = false;
    const solid = new THREE.Group();
    solid.add(...faces, edges, arrowW, height);

    const tip = (color: string) => {
      const g = new THREE.Group();
      g.add(dotMesh(color, 0.075), hitSphere());
      return g;
    };
    const tipU = tip(VEC.u);
    const tipV = tip(VEC.v);
    const tipW = tip(VEC.w);
    solid.add(tipW);
    const labelU = textSprite('u', { color: VEC.u, size: 0.36 });
    const labelV = textSprite('v', { color: VEC.v, size: 0.36 });
    const labelW = textSprite('w', { color: VEC.w, size: 0.36 });
    const labelC = textSprite('u × v', { color: VEC.cross, size: 0.32 });
    solid.add(labelW);
    scene.add(gram, gramEdge, arrowU, arrowV, arrowC, curlArc, curlGhost, curlHead, solid, tipU, tipV, labelU, labelV, labelC);

    attachDrag(
      ctx,
      () => [
        { id: 'u', object: tipU },
        { id: 'v', object: tipV },
        { id: 'w', object: tipW },
      ],
      (id, p) => dragRef.current(id, p)
    );

    const O = { x: 0, y: 0, z: 0 };
    const V = (p: Vec3) => ({ x: p[0], y: p[1], z: p[2] });
    const labelAt = (sprite: THREE.Object3D, p: Vec3) => {
      const l = norm(p);
      const k = l > 1e-6 ? 1 + 0.2 / l : 0;
      sprite.position.set(p[0] * k, p[1] * k, p[2] * k + 0.12);
    };
    let seen = -1;
    let arc: [number, number, number][] = [];
    const up = new THREE.Vector3(0, 1, 0);

    return (time) => {
      const s = stateRef.current;
      if (s.version !== seen) {
        seen = s.version;
        const { u: a, v: b, w: c } = s;
        const n = cross(a, b);
        setArrow(arrowU, O, V(a));
        setArrow(arrowV, O, V(b));
        setArrow(arrowC, O, V(n), 0.22);
        tipU.position.set(...a);
        tipV.position.set(...b);
        labelAt(labelU, a);
        labelAt(labelV, b);
        labelAt(labelC, n);
        labelC.visible = norm(n) > 0.2;
        const ab = add(a, b);
        setPolygon(gram, [[0, 0, 0], a, ab, b]);
        setLine(gramEdge, [[0, 0, 0], a, ab, b, [0, 0, 0]]);

        const la = norm(a);
        const lb = norm(b);
        const r = Math.max(0.5, Math.min(1.1, 0.5 * Math.min(la, lb)));
        arc = la > 1e-6 && lb > 1e-6 ? (arcPoints([0, 0, 0], a, b, r, 60) as [number, number, number][]) : [];
        // lift the curl a little along u × v so it reads as turning about that axis
        const lift = scale(normalize(n), 0.15);
        arc = arc.map((p) => [p[0] + lift[0], p[1] + lift[1], p[2] + lift[2]]);
        setLine(curlGhost, arc);
        curlArc.geometry.dispose();
        if (arc.length > 1 && norm(n) > 1e-9) {
          const tube = arcTubeGeometry(lift, arc, n, 0.028);
          curlArc.geometry = tube.geometry;
          perSegment = tube.perSegment;
        } else curlArc.geometry = new THREE.BufferGeometry();

        solid.visible = s.box;
        if (s.box) {
          setArrow(arrowW, O, V(c));
          tipW.position.set(...c);
          labelAt(labelW, c);
          const P = [[0, 0, 0], a, ab, b].map((p) => p as Vec3);
          const Q = P.map((p) => add(p, c));
          const quads: Vec3[][] = [P, Q, [P[0], P[1], Q[1], Q[0]], [P[1], P[2], Q[2], Q[1]], [P[2], P[3], Q[3], Q[2]], [P[3], P[0], Q[0], Q[3]]];
          quads.forEach((q, i) => setPolygon(faces[i], q));
          const attr = edgeGeometry.getAttribute('position') as THREE.BufferAttribute;
          let k = 0;
          const seg = (x: Vec3, y: Vec3) => {
            attr.setXYZ(k++, ...x);
            attr.setXYZ(k++, ...y);
          };
          for (let i = 0; i < 4; i++) {
            seg(Q[i], Q[(i + 1) % 4]);
            seg(P[i], Q[i]);
            seg(P[i], P[(i + 1) % 4]);
          }
          attr.needsUpdate = true;
          // the height of the box: from w’s tip straight down to the base plane
          const nn = dot(n, n);
          const foot = nn > 1e-9 ? sub(c, scale(n, dot(c, n) / nn)) : c;
          setLine(height, [c, foot]);
        }
      }
      // the curling arrow: sweep from u towards v, then start again
      const show = s.curl && arc.length > 1;
      curlArc.visible = show;
      curlHead.visible = show;
      curlGhost.visible = show;
      if (show) {
        const f = Math.min(1, ((time * 0.55) % 1.25) / 1);
        const m = Math.max(2, Math.round(f * (arc.length - 1)) + 1);
        curlArc.geometry.setDrawRange(0, (m - 1) * perSegment);
        const p = arc[m - 1];
        const q = arc[m - 2];
        curlHead.position.set(...p);
        curlHead.quaternion.setFromUnitVectors(up, new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize());
      }
    };
  });

  const n = cross(u, v);
  const area = norm(n);
  const theta = angleBetween(u, v);
  const sinCheck = norm(u) * norm(v) * Math.sin(theta);
  const vol = tripleProduct(u, v, w);
  const parallel = area < 1e-3;

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="Vectors u and v, the parallelogram they span, and their cross product standing perpendicular to it. Drag the tips to move the vectors."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`(${fmt(n[0], 1)}, ${fmt(n[1], 1)}, ${fmt(n[2], 1)})`} label="u × v (rounded)" tone="amber" />
          <DemoStat value={fmt(area, 3)} label="|u × v| = area of the parallelogram" tone="amber" />
          <DemoStat value={Number.isFinite(theta) ? fmt(sinCheck, 3) : '—'} label="|u||v| sin θ (the same)" />
          <DemoStat
            value={box ? fmt(vol, 3) : '—'}
            label="w · (u × v) = signed volume"
            tone={box ? (vol >= 0 ? 'emerald' : 'rose') : undefined}
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 rounded-md border bg-muted/40 p-3 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span>u × v =</span>
            <div className="grid grid-cols-3 gap-x-3 border-x border-foreground/60 px-2 text-center">
              <span>i</span>
              <span>j</span>
              <span>k</span>
              <span style={{ color: VEC.u }}>{fmt(u[0], 1)}</span>
              <span style={{ color: VEC.u }}>{fmt(u[1], 1)}</span>
              <span style={{ color: VEC.u }}>{fmt(u[2], 1)}</span>
              <span style={{ color: VEC.v }}>{fmt(v[0], 1)}</span>
              <span style={{ color: VEC.v }}>{fmt(v[1], 1)}</span>
              <span style={{ color: VEC.v }}>{fmt(v[2], 1)}</span>
            </div>
          </div>
          <div className="min-w-0 space-y-0.5 leading-relaxed">
            <div>
              i: u₂v₃ − u₃v₂ = {paren(u[1])}·{paren(v[2])} − {paren(u[2])}·{paren(v[1])} = {fmt(n[0])}
            </div>
            <div>
              j: u₃v₁ − u₁v₃ = {paren(u[2])}·{paren(v[0])} − {paren(u[0])}·{paren(v[2])} = {fmt(n[1])}
            </div>
            <div>
              k: u₁v₂ − u₂v₁ = {paren(u[0])}·{paren(v[1])} − {paren(u[1])}·{paren(v[0])} = {fmt(n[2])}
            </div>
          </div>
        </div>
        <DemoCallout tone={parallel ? 'rose' : 'amber'}>
          {parallel
            ? 'u and v point along the same line, so the parallelogram is flat, its area is 0, and u × v is the zero vector: there is no single direction perpendicular to both.'
            : `u × v is perpendicular to both (u·(u×v) = ${fmt(dot(u, n))}, v·(u×v) = ${fmt(dot(v, n))}). Curl the fingers of your right hand from u towards v and your thumb points along u × v.`}
          {box &&
            !parallel &&
            (Math.abs(vol) < 1e-3
              ? ' w lies in the plane of u and v: the box is flat and the triple product is 0.'
              : vol > 0
                ? ' w is on the same side as u × v, so (u, v, w) is right-handed and the triple product is +volume.'
                : ' w is on the opposite side from u × v, so (u, v, w) is left-handed and the triple product is −volume.')}
        </DemoCallout>
        <VectorSliders name="u" value={u} onChange={setU} tone="cyan" />
        <VectorSliders name="v" value={v} onChange={setV} tone="fuchsia" />
        {box && <VectorSliders name="w" value={w} onChange={setW} tone="emerald" />}
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setU(v);
              setV(u);
            }}
          >
            Swap u and v
          </ActionButton>
          <ToggleButton pressed={box} onPressedChange={setBox}>
            Parallelepiped with w
          </ToggleButton>
          <ToggleButton pressed={curl} onPressedChange={setCurl}>
            Right-hand curl
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setU(INITIAL.u);
              setV(INITIAL.v);
              setW(INITIAL.w);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Drag a coloured tip to move that vector in the plane facing you; drag elsewhere to turn the view.
          Swapping u and v reverses the curl and flips u × v to point the other way: v × u = −(u × v). The
          dashed green segment is the height of the box above the parallelogram, |w · n̂|, so volume =
          base area × height.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
