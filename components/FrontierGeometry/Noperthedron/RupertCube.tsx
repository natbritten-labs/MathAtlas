'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  CUBE_NIEUWLAND,
  SOLIDS,
  convexHull,
  nieuwland,
  project,
  shadowBasis,
  viewDirection,
  type Vec2,
  type Vec3,
} from '@/lib/frontier-geometry/rupert';
import { RUPERT_CUBE_ORIENTATION } from '@/lib/frontier-geometry/rupert-presets';
import { useThreeScene } from '../shared/useThreeScene';

/**
 * Prince Rupert's cube. The tunnel runs along the z-axis; the big cube is
 * tipped so its shadow down the tunnel is a hexagon, the twin is turned so its
 * shadow is a square that fits inside that hexagon, and the tunnel is exactly
 * the twin's shadow extruded. The tunnel walls are clipped to the big cube, so
 * what you see is the hole itself. Push the twin past Nieuwland's 3√2/4 and the
 * tunnel cuts the big cube in two.
 */

const HEIGHT = 440;
const HALF = 1 / Math.sqrt(3); // the unit-circumradius cube has half-side 1/√3
const O = RUPERT_CUBE_ORIENTATION;
const PASSAGE = nieuwland(SOLIDS.cube.vertices, O);

/** Rotation whose rows are (e₁, e₂, d) for a view direction: sends that direction to +z. */
function viewMatrix(theta: number, phi: number, alpha = 0): THREE.Matrix4 {
  const [e1, e2] = shadowBasis(theta, phi);
  const d = viewDirection(theta, phi);
  const c = Math.cos(alpha);
  const s = Math.sin(alpha);
  const r1 = e1.map((v, i) => c * v - s * e2[i]);
  const r2 = e1.map((v, i) => s * v + c * e2[i]);
  return new THREE.Matrix4().set(
    r1[0], r1[1], r1[2], 0,
    r2[0], r2[1], r2[2], 0,
    d[0], d[1], d[2], 0,
    0, 0, 0, 1
  );
}

/** Clip a planar 3D polygon to the half-space n·x ≤ h. */
function clipPolygon(poly: Vec3[], n: Vec3, h: number): Vec3[] {
  const out: Vec3[] = [];
  const f = (p: Vec3) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - h;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p);
    const fq = f(q);
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]);
    }
  }
  return out;
}

const OUTER = viewMatrix(O.theta1, O.phi1);
const INNER = viewMatrix(O.theta2, O.phi2, O.alpha);

/** Outward face normals of the big cube in world coordinates. */
const OUTER_NORMALS: Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
].map(([x, y, z]) => {
  const v = new THREE.Vector3(x, y, z).applyMatrix4(OUTER);
  return [v.x, v.y, v.z] as Vec3;
});

function tunnelWalls(shadow: Vec2[]): { triangles: number[]; outline: number[] } {
  const triangles: number[] = [];
  const outline: number[] = [];
  for (let i = 0; i < shadow.length; i++) {
    const [ax, ay] = shadow[i];
    const [bx, by] = shadow[(i + 1) % shadow.length];
    let quad: Vec3[] = [
      [ax, ay, -2],
      [bx, by, -2],
      [bx, by, 2],
      [ax, ay, 2],
    ];
    for (const n of OUTER_NORMALS) quad = clipPolygon(quad, n, HALF);
    if (quad.length < 3) continue;
    for (let k = 1; k < quad.length - 1; k++) triangles.push(...quad[0], ...quad[k], ...quad[k + 1]);
    for (let k = 0; k < quad.length; k++) outline.push(...quad[k], ...quad[(k + 1) % quad.length]);
  }
  return { triangles, outline };
}

export function RupertCube() {
  const [twin, setTwin] = useState(1);
  const [playing, setPlaying] = useState(true);
  const stateRef = useRef({ twin: 1, playing: true, dirty: true });

  useEffect(() => {
    stateRef.current.twin = twin;
    stateRef.current.playing = playing;
    stateRef.current.dirty = true;
  }, [twin, playing]);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [2.6, 1.7, 3.4], minDistance: 2.2, maxDistance: 9 },
    ({ scene }) => {
      const group = new THREE.Group();
      scene.add(group);

      const boxGeometry = new THREE.BoxGeometry(2 * HALF, 2 * HALF, 2 * HALF);
      const outer = new THREE.Mesh(
        boxGeometry,
        new THREE.MeshPhongMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      outer.matrixAutoUpdate = false;
      outer.matrix.copy(OUTER);
      group.add(outer);

      const outerEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(boxGeometry),
        new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.8 })
      );
      outerEdges.matrixAutoUpdate = false;
      outerEdges.matrix.copy(OUTER);
      group.add(outerEdges);

      const wallGeometry = new THREE.BufferGeometry();
      const walls = new THREE.Mesh(
        wallGeometry,
        new THREE.MeshPhongMaterial({
          color: 0x0ea5e9,
          emissive: 0x082f49,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      group.add(walls);
      const wallLineGeometry = new THREE.BufferGeometry();
      const wallLines = new THREE.LineSegments(
        wallLineGeometry,
        new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.7 })
      );
      group.add(wallLines);

      const inner = new THREE.Mesh(
        boxGeometry.clone(),
        new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.45, metalness: 0.1 })
      );
      inner.matrixAutoUpdate = false;
      group.add(inner);
      const innerEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(inner.geometry),
        new THREE.LineBasicMaterial({ color: 0xfff7ed })
      );
      innerEdges.matrixAutoUpdate = false;
      group.add(innerEdges);

      let z = 1.8;
      let last = 0;
      return (time: number) => {
        const st = stateRef.current;
        const dt = last ? Math.min((time - last) / 1000, 0.05) : 0;
        last = time;
        if (st.dirty) {
          const shadow = convexHull(project(SOLIDS.cube.vertices, O.theta2, O.phi2, O.alpha)).map(
            ([x, y]) => [x * st.twin, y * st.twin] as Vec2
          );
          const { triangles, outline } = tunnelWalls(shadow);
          wallGeometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
          wallGeometry.computeVertexNormals();
          wallLineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(outline, 3));
          (inner.material as THREE.MeshStandardMaterial).color.set(
            st.twin > PASSAGE ? 0xf43f5e : 0xfb923c
          );
          st.dirty = false;
        }
        if (st.playing) {
          z -= dt * 0.55;
          if (z < -1.8) z = 1.8;
        }
        const m = new THREE.Matrix4()
          .makeTranslation(0, 0, z)
          .multiply(new THREE.Matrix4().makeScale(st.twin, st.twin, st.twin))
          .multiply(INNER);
        inner.matrix.copy(m);
        innerEdges.matrix.copy(m);
      };
    }
  );

  const margin = useMemo(() => (PASSAGE / twin - 1) * 100, [twin]);

  return (
    <DemoFrame>
      <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} />
      <DemoControls>
        <LabeledSlider
          label="Size of the twin"
          value={twin}
          min={0.9}
          max={1.08}
          step={0.002}
          onValueChange={setTwin}
          displayValue={`${twin.toFixed(3)} ×`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={playing} onPressedChange={setPlaying}>
            {playing ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={PASSAGE.toFixed(4)} label="largest twin for this tunnel" />
          <DemoStat value={CUBE_NIEUWLAND.toFixed(4)} label="Nieuwland's 3√2/4" />
          <DemoStat value={`${margin >= 0 ? '+' : ''}${margin.toFixed(2)}%`} label="room to spare" alarming={margin < 0} />
        </div>
        <DemoCallout tone={twin > PASSAGE ? 'rose' : undefined}>
          {twin > PASSAGE
            ? 'Too big: the tunnel now breaks through the cube’s edges, so the big cube would fall apart.'
            : twin >= 1
              ? 'A cube at least as large as the original slides cleanly through a hole in it.'
              : 'A smaller cube passes easily. The surprise is that it still works at full size and a bit beyond.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
