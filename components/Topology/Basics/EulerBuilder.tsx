'use client';

import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  SOLIDS, type Polyhedron, type SolidName, counts, drillTunnel, edgeList, makeSolid, oppositeFaces, raisePyramid, triangles, truncateVertex,
} from '@/lib/topology/polyhedra';
import { INK_HEX } from '../shared/palette';
import { Viewer3D } from '../shared/Viewer3D';

/**
 * Euler's V − E + F on a polyhedron the reader edits. Every count comes from the face lists built
 * by lib/topology/polyhedra.ts: corners cut off, pyramids raised, a tunnel drilled.
 */

type Op = 'cut' | 'pyramid' | 'drill';
const MAX_OPS = 16;

function faceArea(p: Polyhedron, f: number[]): number {
  let area = 0;
  const a = new THREE.Vector3(...p.points[f[0]]);
  for (let i = 1; i + 1 < f.length; i++) {
    const b = new THREE.Vector3(...p.points[f[i]]).sub(a);
    const c = new THREE.Vector3(...p.points[f[i + 1]]).sub(a);
    area += b.cross(c).length() / 2;
  }
  return area;
}

interface State {
  poly: Polyhedron;
  /** Original corners not yet cut, in order. */
  corners: number[];
  last: { op: Op; before: ReturnType<typeof counts> } | null;
}

function replay(solid: SolidName, ops: Op[]): State {
  let poly = makeSolid(solid);
  let corners = poly.points.map((_, i) => i);
  let last: State['last'] = null;
  for (const op of ops) {
    const before = counts(poly);
    if (op === 'cut' && corners.length) {
      poly = truncateVertex(poly, corners[0]);
      corners = corners.slice(1);
    } else if (op === 'pyramid') {
      // Raise it on the biggest face.
      let best = 0;
      poly.faces.forEach((f, i) => {
        if (faceArea(poly, f) > faceArea(poly, poly.faces[best]) + 1e-9) best = i;
      });
      poly = raisePyramid(poly, best);
    } else if (op === 'drill' && poly.tunnels === 0) {
      poly = drillTunnel(poly);
    }
    last = { op, before };
  }
  return { poly, corners, last };
}

export function EulerBuilder() {
  const [solid, setSolid] = useState<SolidName>('cube');
  const [ops, setOps] = useState<Op[]>([]);
  const state = useMemo(() => replay(solid, ops), [solid, ops]);
  const c = counts(state.poly);
  const canDrill = state.poly.tunnels === 0 && oppositeFaces(state.poly) !== null;
  const full = ops.length >= MAX_OPS;

  const build = useCallback(() => {
    const p = state.poly;
    const group = new THREE.Group();
    const positions = new Float32Array(p.points.flat());
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(triangles(p));
    geometry.computeVertexNormals();
    const flat = geometry.toNonIndexed();
    flat.computeVertexNormals();
    geometry.dispose();
    group.add(
      new THREE.Mesh(
        flat,
        new THREE.MeshStandardMaterial({ color: INK_HEX.space, transparent: true, opacity: 0.55, side: THREE.DoubleSide, flatShading: true, depthWrite: false, roughness: 0.6 }),
      ),
    );
    const edges = edgeList(p);
    const lines = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], i) => lines.set([...p.points[a], ...p.points[b]], i * 6));
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(lines, 3));
    group.add(new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({ color: INK_HEX.path })));
    const dots = new THREE.BufferGeometry();
    // Only the corners still in use: a corner that has been cut off stays in the point list.
    const used = [...new Set(p.faces.flat())];
    dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(used.flatMap((i) => p.points[i])), 3));
    group.add(new THREE.Points(dots, new THREE.PointsMaterial({ color: INK_HEX.highlight, size: 0.07 })));
    return group;
  }, [state.poly]);

  const doOp = (op: Op) => setOps((o) => (o.length >= MAX_OPS ? o : [...o, op]));
  const before = state.last?.before;
  const delta = (k: 'V' | 'E' | 'F') => (before ? c[k] - before[k] : 0);
  const sign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
  const genus = (2 - c.chi) / 2;

  return (
    <DemoFrame>
      <Viewer3D build={build} contentKey={`${solid}:${ops.join(',')}`} height={340} distance={5.2} autoRotate ariaLabel={`A ${SOLIDS[solid].toLowerCase()} after ${ops.length} changes, with ${c.V} vertices, ${c.E} edges and ${c.F} faces.`} />
      <DemoControls>
        <OptionGroup
          aria-label="Starting solid"
          options={(Object.keys(SOLIDS) as SolidName[]).map((k) => ({ value: k, label: SOLIDS[k] }))}
          value={solid}
          onValueChange={(s) => {
            setSolid(s);
            setOps([]);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => doOp('cut')} disabled={full || !state.corners.length}>
            Cut off a corner ({state.corners.length} left)
          </ActionButton>
          <ActionButton onClick={() => doOp('pyramid')} disabled={full}>
            Raise a pyramid on a face
          </ActionButton>
          <ActionButton onClick={() => doOp('drill')} disabled={full || !canDrill} primary>
            Drill a tunnel
          </ActionButton>
          <ActionButton onClick={() => setOps([])} disabled={!ops.length}>
            Start again
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={c.V} label={`Vertices V ${before ? sign(delta('V')) : ''}`} />
          <DemoStat value={c.E} label={`Edges E ${before ? sign(delta('E')) : ''}`} />
          <DemoStat value={c.F} label={`Faces F ${before ? sign(delta('F')) : ''}`} />
          <DemoStat value={c.chi} label="V − E + F" tone={c.chi === 2 ? 'emerald' : 'amber'} />
          <DemoStat value={c.closedSurface ? 'yes' : 'no'} label="Every edge on two faces" alarming={!c.closedSurface} />
        </div>
        <DemoCallout>
          {!state.last ? (
            <>
              A {SOLIDS[solid].toLowerCase()}: {c.V} − {c.E} + {c.F} = {c.chi}. Change it and watch the three counts move while their alternating sum stays put.
            </>
          ) : state.last.op === 'cut' ? (
            <>
              Cutting off a corner where {delta('E')} edges met added {delta('V')} vertices, {delta('E')} edges and {delta('F')} face: the changes cancel, {sign(delta('V'))}{' '}
              − ({sign(delta('E'))}) + ({sign(delta('F'))}) = 0. V − E + F is still {c.chi}.
            </>
          ) : state.last.op === 'pyramid' ? (
            <>
              The pyramid added 1 vertex and {delta('E')} edges, and swapped 1 face for {delta('F') + 1} triangles. Again the sum is unchanged: {c.chi}.
            </>
          ) : (
            <>
              The tunnel is different. It added {delta('V')} vertices, {delta('E')} edges and {delta('F')} faces, and V − E + F fell by 2 to {c.chi}. No cutting or
              pyramid-raising can bring it back to 2, so this solid is not a deformed sphere: its surface has genus {genus}, a torus.
            </>
          )}
          {state.poly.tunnels > 0 && state.last?.op !== 'drill' ? ` With the tunnel the surface is a torus, and V − E + F = 2 − 2 × ${genus} = ${c.chi} survives every change.` : ''}
          {!canDrill && state.poly.tunnels === 0 && state.last?.op !== 'drill' ? ' (No two faces here point in exactly opposite directions, so this demo cannot drill a straight tunnel.)' : ''}
        </DemoCallout>
        <DemoNote>
          The counts are read off the list of faces: each vertex and edge is counted once, however many faces share it. One tunnel at most, since a second through
          another pair of faces would cross the first. For a closed surface with g handles, V − E + F = 2 − 2g.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
