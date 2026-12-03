'use client';

import React from 'react';
import * as THREE from 'three';
import { arrowMesh, clearGroup, setArrow, useThreeScene } from '@/components/Calculus/shared/three';
import type { EdgeLabel } from '@/lib/poincare/surfaces';
import { INK } from '../shared/canvas';
import { letterColour } from './PolygonDiagram';
import { squarePoint, SQUARE_TURN, type SquarePreset } from './squareSurfaces';
import { pointOnEdge, type V2, type Walker } from './walker';

/**
 * The square being glued, in 3D: the surface (sky, darker on its back so a one-sided surface shows
 * both colours on one sheet), its four edges as coloured tubes with arrows, the walker with its
 * heading and flag, and its trail. Everything is read from refs each frame, so the scene is built once.
 */

const GRID = 44;
const EDGE_SAMPLES = 36;
const UP = new THREE.Vector3(0, 1, 0);
/** At most this many trail segments are drawn (the parent keeps fewer). */
const TRAIL_POINTS = 1200;

export interface SceneState {
  kind: SquarePreset;
  edges: EdgeLabel[];
  progress: number;
  walker: Walker;
  trail: V2[][];
}

export function SquareScene({ state, height = 340 }: { state: React.MutableRefObject<SceneState>; height?: number }) {
  const ref = useThreeScene({ height, cameraPosition: [0.6, -4.4, 3.4], target: [0, 0, 0], minDistance: 2.5, maxDistance: 12 }, ({ scene }) => {
    const root = new THREE.Group();
    scene.add(root);

    // surface
    const count = (GRID + 1) * (GRID + 1);
    const positions = new Float32Array(count * 3);
    const colours = new Float32Array(count * 3);
    const light = new THREE.Color(INK.surface);
    const dark = new THREE.Color(INK.surface).multiplyScalar(0.72);
    for (let j = 0; j <= GRID; j++)
      for (let i = 0; i <= GRID; i++) {
        const c = (Math.floor((i / GRID) * 8 - 1e-9) + Math.floor((j / GRID) * 8 - 1e-9)) % 2 === 0 ? light : dark;
        const k = (j * (GRID + 1) + i) * 3;
        colours[k] = c.r;
        colours[k + 1] = c.g;
        colours[k + 2] = c.b;
      }
    const index: number[] = [];
    for (let j = 0; j < GRID; j++)
      for (let i = 0; i < GRID; i++) {
        const a = j * (GRID + 1) + i;
        index.push(a, a + 1, a + GRID + 2, a, a + GRID + 2, a + GRID + 1);
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    geometry.setIndex(index);
    // Polygon offset pushes the sheet back a little so the edges, trail and walker drawn on it stay visible.
    const sheet = { vertexColors: true, shininess: 30, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    const front = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ ...sheet, side: THREE.FrontSide }));
    const back = new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({ ...sheet, color: 0x64748b, side: THREE.BackSide }));
    root.add(front, back);

    const edgeGroup = new THREE.Group();
    root.add(edgeGroup);
    const extras = new THREE.Group();
    root.add(extras);

    // walker
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), new THREE.MeshPhongMaterial({ color: INK.accent }));
    const heading = arrowMesh(INK.accent, 0.022);
    const flag = arrowMesh('#f8fafc', 0.016);
    root.add(body, heading, flag);
    const trailGeometry = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(TRAIL_POINTS * 2 * 3);
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeometry.setDrawRange(0, 0);
    const trail = new THREE.LineSegments(trailGeometry, new THREE.LineBasicMaterial({ color: INK.loop }));
    root.add(trail);

    let lastKey = '';
    const P = (s: number, t: number) => {
      const st = state.current;
      const [x, y, z] = squarePoint(st.kind, s, t, st.progress);
      return new THREE.Vector3(x, y, z);
    };

    const rebuild = () => {
      const st = state.current;
      for (let j = 0; j <= GRID; j++)
        for (let i = 0; i <= GRID; i++) {
          const [x, y, z] = squarePoint(st.kind, i / GRID, j / GRID, st.progress);
          const k = (j * (GRID + 1) + i) * 3;
          positions[k] = x;
          positions[k + 1] = y;
          positions[k + 2] = z;
        }
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      const box = geometry.boundingBox!;
      const centre = box.getCenter(new THREE.Vector3());
      root.rotation.z = SQUARE_TURN[st.kind];
      root.position.copy(centre.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), SQUARE_TURN[st.kind]).multiplyScalar(-1));

      clearGroup(edgeGroup);
      st.edges.forEach((e, i) => {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= EDGE_SAMPLES; k++) {
          const [s, t] = pointOnEdge(i, k / EDGE_SAMPLES);
          pts.push(P(s, t));
        }
        const colour = letterColour(e.letter);
        const curve = new THREE.CatmullRomCurve3(pts);
        edgeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, EDGE_SAMPLES, 0.026, 6, false), new THREE.MeshPhongMaterial({ color: colour })));
        // arrow head at the middle, pointing along the edge's arrow
        const [s1, t1] = pointOnEdge(i, 0.5 - 0.04 * e.dir);
        const [s2, t2] = pointOnEdge(i, 0.5 + 0.04 * e.dir);
        const a = P(s1, t1);
        const b = P(s2, t2);
        const dir = b.clone().sub(a);
        if (dir.lengthSq() > 1e-12) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 14), new THREE.MeshPhongMaterial({ color: colour }));
          cone.position.copy(P(...pointOnEdge(i, 0.5)));
          cone.quaternion.setFromUnitVectors(UP, dir.normalize());
          edgeGroup.add(cone);
        }
      });

      // The projective plane stops at the Möbius band: show which boundary points would still have to meet.
      clearGroup(extras);
      if (st.kind === 'projective' && st.progress > 1) {
        const pts: THREE.Vector3[] = [];
        for (let k = 1; k < 12; k++) {
          const s = k / 12;
          pts.push(P(s, 0), P(1 - s, 1));
        }
        const material = new THREE.LineDashedMaterial({ color: INK.cut, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: Math.min(1, st.progress - 1) });
        const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), material);
        lines.computeLineDistances();
        extras.add(lines);
      }
    };

    const tmpA = new THREE.Vector3();
    return () => {
      const st = state.current;
      const key = `${st.kind}|${st.progress.toFixed(4)}`;
      if (key !== lastKey) {
        lastKey = key;
        rebuild();
      }
      // walker: position, and heading and flag carried through the map by finite differences
      const [s, t] = st.walker.p;
      const eps = 1e-3;
      const sc = Math.min(1 - eps, Math.max(eps, s));
      const tc = Math.min(1 - eps, Math.max(eps, t));
      const at = P(sc, tc);
      const ds = P(sc + eps, tc).sub(P(sc - eps, tc)).divideScalar(2 * eps);
      const dt = P(sc, tc + eps).sub(P(sc, tc - eps)).divideScalar(2 * eps);
      const normal = tmpA.copy(ds).cross(dt);
      if (normal.lengthSq() > 1e-12) normal.normalize();
      const lift = at.clone().addScaledVector(normal, 0.05);
      body.position.copy(lift);
      const push = (v: V2, len: number) => {
        const d = ds.clone().multiplyScalar(v[0]).addScaledVector(dt, v[1]);
        if (d.lengthSq() < 1e-12) return new THREE.Vector3();
        return d.normalize().multiplyScalar(len);
      };
      setArrow(heading, lift, push(st.walker.h, 0.32));
      setArrow(flag, lift, push(st.walker.flag, 0.18));

      let m = 0;
      for (const line of st.trail) {
        let prev = line.length ? P(line[0][0], line[0][1]) : null;
        for (let k = 1; k < line.length && m < TRAIL_POINTS; k++) {
          const next = P(line[k][0], line[k][1]);
          trailPositions.set([prev!.x, prev!.y, prev!.z, next.x, next.y, next.z], m * 6);
          prev = next;
          m++;
        }
      }
      trailGeometry.setDrawRange(0, m * 2);
      trailGeometry.attributes.position.needsUpdate = true;
      trailGeometry.computeBoundingSphere();
    };
  });
  return <div ref={ref} className="w-full" style={{ height }} />;
}
