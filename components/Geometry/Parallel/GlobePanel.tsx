'use client';

import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type V3, fromLatLon, greatCircleArc, lhuilierExcess, sphericalTriangle, toLatLon } from '@/lib/geometry/sphere';
import { INK, SIDES } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { ANGLES, deg, fmt } from './shared';
import { aimCamera, angleMark, arcTube, dot, enableGlobeDrag, globeGroup, makeFitter, tag, triangleFill } from './globe';

/**
 * A triangle on a globe whose sides are great-circle arcs. Its angles add to
 * more than 180°, and the excess (in radians) times R² is its area: Girard's
 * theorem, checked live against L'Huilier's formula from the sides alone.
 */

type Id = 'A' | 'B' | 'C';
type LatLon = { lat: number; lon: number };
const IDS: Id[] = ['A', 'B', 'C'];
const HEIGHT = 380;

const PRESETS: { name: string; points: Record<Id, LatLon> }[] = [
  { name: 'Medium', points: { A: { lat: 10, lon: -20 }, B: { lat: 15, lon: 40 }, C: { lat: 55, lon: 5 } } },
  { name: 'Tiny', points: { A: { lat: 20, lon: 0 }, B: { lat: 20, lon: 3 }, C: { lat: 22.5, lon: 1.5 } } },
  { name: 'Three right angles', points: { A: { lat: 90, lon: 0 }, B: { lat: 0, lon: 0 }, C: { lat: 0, lon: 90 } } },
  { name: 'Huge', points: { A: { lat: 10, lon: 0 }, B: { lat: 10, lon: 120 }, C: { lat: 10, lon: -120 } } },
];

const round1 = (x: number) => Math.round(x * 10) / 10;

/** The direction of the middle of three corners, to point the camera at (null if they balance out). */
function middle(points: Record<Id, LatLon>): V3 | null {
  const v = IDS.map((id) => fromLatLon(points[id].lat, points[id].lon));
  const c = { x: v[0].x + v[1].x + v[2].x, y: v[0].y + v[1].y + v[2].y, z: v[0].z + v[1].z + v[2].z };
  const n = Math.hypot(c.x, c.y, c.z);
  return n > 1e-6 ? { x: c.x / n, y: c.y / n, z: c.z / n } : null;
}

export function GlobePanel() {
  const [pts, setPts] = useState<Record<Id, LatLon>>(PRESETS[0].points);
  const [edit, setEdit] = useState<Id>('A');
  const vecs: Record<Id, V3> = { A: fromLatLon(pts.A.lat, pts.A.lon), B: fromLatLon(pts.B.lat, pts.B.lon), C: fromLatLon(pts.C.lat, pts.C.lon) };
  const tri = sphericalTriangle(vecs.A, vecs.B, vecs.C);
  const lhuilier = tri ? lhuilierExcess(...tri.sides) : null;

  // --------------------------------------------------------------- 3D
  const state = useRef({ vecs, key: '', aim: middle(PRESETS[0].points) });
  state.current.vecs = vecs;
  state.current.key = IDS.map((id) => `${pts[id].lat},${pts[id].lon}`).join('|');

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [2.3, -2.4, 1.9], minDistance: 1.8, maxDistance: 8 },
    ({ scene, camera, controls, renderer }) => {
      scene.add(globeGroup());
      const group = new THREE.Group();
      scene.add(group);
      const fit = makeFitter(camera, controls);
      enableGlobeDrag(
        renderer.domElement,
        camera,
        controls,
        () => state.current.vecs,
        (id, p) => {
          const ll = toLatLon(p);
          setPts((old) => ({ ...old, [id]: { lat: round1(Math.max(-90, Math.min(90, ll.lat))), lon: round1(ll.lon) } }));
          setEdit(id as Id);
        },
      );
      let seen = '';
      return () => {
        fit();
        const s = state.current;
        if (s.aim) {
          aimCamera(camera, controls, s.aim);
          s.aim = null;
        }
        if (s.key === seen) return;
        seen = s.key;
        clearGroup(group);
        const { A, B, C } = s.vecs;
        const t = sphericalTriangle(A, B, C);
        if (t) group.add(triangleFill(A, B, C, INK.area, 0.28));
        [
          [B, C],
          [C, A],
          [A, B],
        ].forEach(([P, Q], i) => {
          const arc = greatCircleArc(P, Q, 96);
          const tube = arc ? arcTube(arc, SIDES[i]) : null;
          if (tube) group.add(tube);
        });
        if (t) {
          (
            [
              [A, B, C],
              [B, C, A],
              [C, A, B],
            ] as const
          ).forEach(([P, Q, R], i) => {
            const m = angleMark(P, Q, R, ANGLES[i]);
            if (m) group.add(m);
          });
        }
        IDS.forEach((id) => {
          group.add(dot(s.vecs[id], INK.handle, 0.04));
          group.add(tag(s.vecs[id], id, '#e2e8f0'));
        });
      };
    },
  );

  const choose = (points: Record<Id, LatLon>) => {
    setPts(points);
    state.current.aim = middle(points);
  };

  const setOne = (field: 'lat' | 'lon', value: number) => setPts((old) => ({ ...old, [edit]: { ...old[edit], [field]: value } }));

  const sumDeg = tri ? (tri.angleSum * 180) / Math.PI : null;
  let story: string;
  if (!tri) story = 'Two corners coincide or are opposite, or all three lie on one great circle, so there is no triangle: drag a corner away.';
  else if (sumDeg! < 180.5)
    story = `A small triangle: its angles add to ${deg(tri.angleSum, 2)}, only ${fmt(((tri.angleSum - Math.PI) * 180) / Math.PI, 3)}° over 180°. Small patches of a sphere are almost flat, which is why a street map can be drawn on paper.`;
  else
    story = `The angles add to ${deg(tri.angleSum, 1)}, ${deg(tri.excess, 1)} more than 180°. That excess, in radians (${fmt(tri.excess, 3)}), is the area on a sphere of radius 1: ${fmt(tri.fraction * 100, 2)}% of the whole sphere.`;

  return (
    <>
      <div
        ref={containerRef}
        role="img"
        aria-label={`A globe with a triangle ABC whose sides are great-circle arcs; its angles add to ${tri ? deg(tri.angleSum, 1) : 'nothing (no triangle)'}. Drag a corner over the globe, or drag elsewhere to turn it; the sliders below also move the corners.`}
        className="w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.name} onClick={() => choose(p.points)}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Move a corner by numbers:</span>
          <OptionGroup options={IDS.map((id) => ({ value: id, label: id }))} value={edit} onValueChange={setEdit} aria-label="Which corner the sliders move" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label={`Latitude of ${edit}`}
            value={pts[edit].lat}
            min={-90}
            max={90}
            step={0.1}
            onValueChange={(v) => setOne('lat', v)}
            displayValue={`${fmt(Math.abs(pts[edit].lat), 1)}° ${pts[edit].lat >= 0 ? 'N' : 'S'}`}
          />
          <LabeledSlider
            label={`Longitude of ${edit}`}
            value={pts[edit].lon}
            min={-180}
            max={180}
            step={0.1}
            onValueChange={(v) => setOne('lon', v)}
            displayValue={`${fmt(Math.abs(pts[edit].lon), 1)}° ${pts[edit].lon >= 0 ? 'E' : 'W'}`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="angle at A" value={deg(tri?.angles[0], 2)} tone="violet" />
          <DemoStat label="angle at B" value={deg(tri?.angles[1], 2)} tone="fuchsia" />
          <DemoStat label="angle at C" value={deg(tri?.angles[2], 2)} tone="amber" />
          <DemoStat label="angle sum" value={deg(tri?.angleSum, 2)} tone="emerald" />
          <DemoStat label="excess E = sum − 180°" value={tri ? `${deg(tri.excess, 2)} = ${fmt(tri.excess, 4)} rad` : '—'} />
          <DemoStat label="area = E × R² (Girard), R = 1" value={tri ? fmt(tri.excess, 4) : '—'} tone="amber" />
          <DemoStat label="area from the sides alone (L’Huilier)" value={fmt(lhuilier, 4)} tone="teal" />
          <DemoStat label="fraction of the sphere" value={tri ? `${fmt(tri.fraction * 100, 2)}%` : '—'} />
        </div>
        <DemoCallout tone={tri ? 'blue' : 'amber'}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corners (drag them)</Key>
          <Key colour={SIDES[0]}>side a = BC</Key>
          <Key colour={SIDES[1]}>side b = CA</Key>
          <Key colour={SIDES[2]}>side c = AB</Key>
          <Key colour={INK.area}>the triangle’s area</Key>
        </Legend>
        <DemoNote>
          The sides are arcs of great circles, the shortest paths on a sphere and its “straight lines”. Angles are measured between
          the arcs where they leave each corner. Girard’s area uses only the angles; L’Huilier’s uses only the three side lengths,
          so their agreement is a real check. The sphere has radius 1; on a sphere of radius R both areas are multiplied by R².
        </DemoNote>
      </DemoControls>
    </>
  );
}
