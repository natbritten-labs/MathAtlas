'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { type Vec, dist, vec } from '@/lib/geometry/core';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  EARTH_RADIUS_KM,
  type V3,
  fromLatLon,
  greatCircleArc,
  haversine,
  highestLatitude,
  initialBearing,
  inverseMercatorY,
  mercatorY,
  rhumbLine,
  rhumbPoints,
  scale3,
  unwrappedLatLon,
} from '@/lib/geometry/sphere';
import { type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, group } from './shared';
import { aimCamera, arcTube, dot, globeGroup, makeFitter, tag } from './globe';

/**
 * Two cities on a Mercator map and on a globe, joined by the great circle
 * (the shortest route) and by the rhumb line (a constant compass bearing,
 * straight on the map), with both distances on a sphere of radius 6371 km.
 */

type Id = 'A' | 'B';
type City = { name: string; lat: number; lon: number };

const CITIES: Record<string, City> = {
  london: { name: 'London', lat: 51.5074, lon: -0.1278 },
  tokyo: { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  newYork: { name: 'New York', lat: 40.7128, lon: -74.006 },
  sydney: { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
  santiago: { name: 'Santiago', lat: -33.4489, lon: -70.6693 },
};

/** Other cities, as landmarks on a map that has no coastlines. */
const LANDMARKS: City[] = [
  { name: 'Moscow', lat: 55.7558, lon: 37.6173 },
  { name: 'Reykjavík', lat: 64.1466, lon: -21.9426 },
  { name: 'Anchorage', lat: 61.2181, lon: -149.9003 },
  { name: 'Los Angeles', lat: 34.0522, lon: -118.2437 },
  { name: 'Rio de Janeiro', lat: -22.9068, lon: -43.1729 },
  { name: 'Cape Town', lat: -33.9249, lon: 18.4241 },
  { name: 'Nairobi', lat: -1.2921, lon: 36.8219 },
  { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { name: 'Beijing', lat: 39.9042, lon: 116.4074 },
];

const PAIRS: { a: City; b: City }[] = [
  { a: CITIES.london, b: CITIES.tokyo },
  { a: CITIES.newYork, b: CITIES.london },
  { a: CITIES.sydney, b: CITIES.santiago },
];

/** The map shows latitudes up to this far from the equator. */
const LAT_LIMIT = 78;
const D = 180 / Math.PI;
/** Map coordinates: x is longitude in degrees, y is Mercator's ψ converted to degrees so both axes share a scale. */
const toMap = (lat: number, lon: number): Vec => vec(lon, mercatorY(Math.max(-89.5, Math.min(89.5, lat))) * D);
const fromMap = (p: Vec): { lat: number; lon: number } => ({ lat: inverseMercatorY(p.y / D), lon: p.x });
const Y_TOP = mercatorY(LAT_LIMIT) * D;
const VIEW: View = { xMin: -192, xMax: 192, yMin: -Y_TOP - 8, yMax: Y_TOP + 8 };
const HANDLE_LAT = 72;
const HANDLE_LON = 176;
const HEIGHT = 340;

function nameOf(p: { lat: number; lon: number }): string {
  for (const c of [...Object.values(CITIES), ...LANDMARKS]) if (Math.abs(c.lat - p.lat) < 0.6 && Math.abs(c.lon - p.lon) < 0.6) return c.name;
  return `${fmt(Math.abs(p.lat), 1)}° ${p.lat >= 0 ? 'N' : 'S'}, ${fmt(Math.abs(p.lon), 1)}° ${p.lon >= 0 ? 'E' : 'W'}`;
}

interface Routes {
  great: { lat: number; lon: number }[] | null;
  rhumb: { lat: number; lon: number }[];
  greatKm: number;
  rhumbKm: number;
  bearingGreat: number | null;
  bearingRhumb: number;
  /** The latitude furthest from the equator on the great-circle route, signed. */
  extreme: number | null;
}

function routes(a: { lat: number; lon: number }, b: { lat: number; lon: number }): Routes {
  const va = fromLatLon(a.lat, a.lon);
  const vb = fromLatLon(b.lat, b.lon);
  const arc = greatCircleArc(va, vb, 160);
  const rl = rhumbLine(a.lat, a.lon, b.lat, b.lon);
  const north = highestLatitude(va, vb);
  const southNeg = highestLatitude(scale3(va, -1), scale3(vb, -1));
  let extreme: number | null = null;
  if (north !== null && southNeg !== null) extreme = north >= southNeg ? north : -southNeg;
  return {
    great: arc ? unwrappedLatLon(arc) : null,
    rhumb: rhumbPoints(a.lat, a.lon, b.lat, b.lon, 160),
    greatKm: haversine(a.lat, a.lon, b.lat, b.lon) * EARTH_RADIUS_KM,
    rhumbKm: rl.distance * EARTH_RADIUS_KM,
    bearingGreat: initialBearing(a.lat, a.lon, b.lat, b.lon),
    bearingRhumb: rl.bearing,
    extreme,
  };
}

function compass(bearing: number | null): string {
  if (bearing === null) return '—';
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return `${fmt(bearing, 0)}° (${names[Math.round(bearing / 45) % 8]})`;
}

export function FlightPanel() {
  const start = PAIRS[0];
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { A: toMap(start.a.lat, start.a.lon), B: toMap(start.b.lat, start.b.lon) },
    constrain: (_id, p) => {
      const ll = fromMap(p);
      const lat = Math.max(-HANDLE_LAT, Math.min(HANDLE_LAT, ll.lat));
      const lon = Math.max(-HANDLE_LON, Math.min(HANDLE_LON, ll.lon));
      return toMap(lat, lon);
    },
    draw: (b, pts) => {
      const ctx = b.ctx;
      const [x0, y0] = b.toScreen(vec(-180, Y_TOP));
      const [x1, y1] = b.toScreen(vec(180, -Y_TOP));
      ctx.save();
      ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.beginPath();
      ctx.rect(x0, y0, x1 - x0, y1 - y0);
      ctx.clip();
      // graticule: meridians every 30°, parallels every 15°
      for (let lon = -180; lon <= 180; lon += 30) b.segment(vec(lon, -Y_TOP), vec(lon, Y_TOP), { colour: INK.grid, width: 1 });
      for (let lat = -75; lat <= 75; lat += 15) {
        const y = toMap(lat, 0).y;
        b.segment(vec(-180, y), vec(180, y), { colour: lat === 0 ? INK.axis : INK.grid, width: lat === 0 ? 1.25 : 1 });
      }
      const arctic = toMap(66.56, 0).y;
      b.segment(vec(-180, arctic), vec(180, arctic), { colour: 'rgba(148, 163, 184, 0.6)', width: 1, dash: [4, 4] });
      const wide = b.width > 560;
      for (const c of LANDMARKS) {
        const p = toMap(c.lat, c.lon);
        b.point(p, INK.dim, 2.5);
        if (wide) b.text(p, c.name, { colour: INK.dim, dx: 5, dy: -5, font: '10px sans-serif' });
      }
      const a = fromMap(pts.A);
      const bb = fromMap(pts.B);
      const r = routes(a, bb);
      // each route drawn three times, a turn apart, so a route across the date line shows on both edges
      for (const shift of [-360, 0, 360]) {
        b.path(
          r.rhumb.map((q) => toMap(q.lat, q.lon + shift)),
          { colour: INK.tangent, width: 2.25, dash: [7, 5] },
        );
        if (r.great) b.path(r.great.map((q) => toMap(q.lat, q.lon + shift)), { colour: INK.result, width: 2.75 });
      }
      ctx.restore();
      b.text(vec(180, arctic), 'Arctic Circle', { colour: INK.muted, align: 'right', dx: -4, dy: -5, font: '10px sans-serif' });
      b.text(vec(-180, 0), 'equator', { colour: INK.muted, dx: 4, dy: -5, font: '10px sans-serif' });
      b.handle(pts.A, nameOf(a));
      b.handle(pts.B, nameOf(bb));
    },
  });

  const a = fromMap(points.A);
  const bb = fromMap(points.B);
  const r = routes(a, bb);
  const pair = PAIRS.findIndex((p) => dist(points.A, toMap(p.a.lat, p.a.lon)) < 1e-6 && dist(points.B, toMap(p.b.lat, p.b.lon)) < 1e-6);

  // --------------------------------------------------------------- 3D
  const state = useRef({ r, a, bb, key: '', aim: null as V3 | null });
  state.current = { ...state.current, r, a, bb, key: `${points.A.x},${points.A.y}|${points.B.x},${points.B.y}` };

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [1.2, 0.9, 3.2], minDistance: 1.8, maxDistance: 8 },
    ({ scene, camera, controls }) => {
      scene.add(globeGroup());
      const routeGroup = new THREE.Group();
      scene.add(routeGroup);
      for (const c of LANDMARKS) scene.add(dot(fromLatLon(c.lat, c.lon), INK.dim, 0.012));
      const fit = makeFitter(camera, controls);
      let seen = '';
      return () => {
        fit();
        const s = state.current;
        if (s.key === seen) return;
        const first = seen === '';
        seen = s.key;
        clearGroup(routeGroup);
        const va = fromLatLon(s.a.lat, s.a.lon);
        const vb = fromLatLon(s.bb.lat, s.bb.lon);
        const rh = arcTube(
          s.r.rhumb.map((q) => fromLatLon(q.lat, q.lon)),
          INK.tangent,
          0.009,
        );
        if (rh) routeGroup.add(rh);
        const gc = s.r.great ? arcTube(s.r.great.map((q) => fromLatLon(q.lat, q.lon)), INK.result, 0.012, 1.006) : null;
        if (gc) routeGroup.add(gc);
        routeGroup.add(dot(va, INK.handle, 0.035), dot(vb, INK.handle, 0.035));
        routeGroup.add(tag(va, nameOf(s.a), '#e2e8f0', 0.09), tag(vb, nameOf(s.bb), '#e2e8f0', 0.09));
        if (first || s.aim) {
          const mid = s.r.great?.[Math.floor(s.r.great.length / 2)];
          aimCamera(camera, controls, mid ? fromLatLon(mid.lat, mid.lon) : va, 0.35);
          s.aim = null;
        }
      };
    },
  );

  const choose = (i: number) => {
    const p = PAIRS[i];
    setPoints({ A: toMap(p.a.lat, p.a.lon), B: toMap(p.b.lat, p.b.lon) });
    state.current.aim = fromLatLon(p.a.lat, p.a.lon);
  };

  const saving = r.rhumbKm - r.greatKm;
  const same = r.greatKm < 1;
  let story: React.ReactNode;
  if (same) story = 'The two places are the same: drag one away.';
  else if (!r.great)
    story = 'The two places are opposite each other on the globe: every great circle through them is equally short, so there is no single shortest route.';
  else if (pair === 0)
    story = `From London the shortest route sets off north-east, not east, and climbs to ${fmt(r.extreme, 1)}° N, across Scandinavia and northern Russia (Siberia) before coming down to Japan: ${group(r.greatKm)} km against ${group(r.rhumbKm)} km for the constant-bearing route. That is why flights from Europe to Japan head north, over Siberia or the Arctic, rather than east.`;
  else
    story = `The great circle is ${group(saving)} km shorter (${fmt((saving / r.rhumbKm) * 100, 1)}%) than the rhumb line. On the map it bows towards the ${
      (r.extreme ?? 0) >= 0 ? 'North' : 'South'
    } Pole, reaching ${fmt(Math.abs(r.extreme ?? 0), 1)}° ${(r.extreme ?? 0) >= 0 ? 'N' : 'S'}: Mercator’s map stretches the far north and south, so the shortest path looks long and the straight line looks short.`;

  return (
    <>
      <div className="grid gap-px lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none"
          aria-label={`A Mercator map with routes from ${nameOf(a)} to ${nameOf(bb)}: the great circle and the rhumb line. Drag either city, or focus the map and use the arrow keys, with Space to switch city.`}
        />
        <div
          ref={containerRef}
          role="img"
          aria-label={`A globe showing the same two routes from ${nameOf(a)} to ${nameOf(bb)}. Drag to turn it.`}
          className="w-full"
          style={{ height: HEIGHT }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PAIRS.map((p, i) => (
            <ActionButton key={p.a.name + p.b.name} primary={pair === i} onClick={() => choose(i)}>
              {p.a.name} – {p.b.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="great circle (shortest)" value={same ? '—' : `${group(r.greatKm)} km`} tone="emerald" />
          <DemoStat label="rhumb line (constant bearing)" value={same ? '—' : `${group(r.rhumbKm)} km`} tone="amber" />
          <DemoStat label="saving by great circle" value={same || !r.great ? '—' : `${group(saving)} km`} />
          <DemoStat label="furthest from the equator on the great circle" value={r.extreme === null ? '—' : `${fmt(Math.abs(r.extreme), 1)}° ${r.extreme >= 0 ? 'N' : 'S'}`} />
          <DemoStat label="great circle sets off at" value={compass(r.bearingGreat)} tone="emerald" />
          <DemoStat label="rhumb line holds" value={same ? '—' : compass(r.bearingRhumb)} tone="amber" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.handle}>cities (drag them on the map)</Key>
          <Key colour={INK.result}>great circle: shortest, bearing keeps changing</Key>
          <Key colour={INK.tangent} dashed>
            rhumb line: one compass bearing, straight on Mercator’s map
          </Key>
          <Key colour={INK.dim}>other cities, for orientation</Key>
        </Legend>
        <DemoNote>
          Distances on a sphere of radius {group(EARTH_RADIUS_KM)} km (the Earth’s mean radius; the real Earth is slightly flattened,
          so true figures differ by up to about half a percent). Bearings are degrees clockwise from north. The map stops at {LAT_LIMIT}°
          N and S; Mercator’s projection stretches without limit towards the poles.
        </DemoNote>
      </DemoControls>
    </>
  );
}
