'use client';

import React, { useCallback, useState } from 'react';
import {
  HEMISPHERES,
  fromLatLon,
  hemispheresContaining,
  latLon,
  mapCoverage,
  northChart,
  northStretch,
  onNorthMap,
  onSouthMap,
  southChart,
  southStretch,
  toHemisphereChart,
  type V2,
  type V3,
} from '@/lib/poincare/charts';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { GlobeCanvas } from './GlobeCanvas';
import { HEMI_COLOURS, HemisphereMaps } from './HemisphereMaps';
import { MAP_COLOUR, StereoMap } from './StereoMap';
import { coordinateCircle, hexRgb, sphereCurve, SURFACE_RGB } from './sphereView';

/**
 * Maps of a round world: a globe and two flat stereographic maps, from the north pole and from the
 * south pole, each drawn out to radius R. Drag the point on any of them. A second mode covers the
 * sphere with six hemisphere charts instead. Coordinates, stretch and coverage come from
 * lib/poincare/charts.
 */

type Mode = 'two' | 'six';

const NORTH_RGB = hexRgb(MAP_COLOUR.north);
const SOUTH_RGB = hexRgb(MAP_COLOUR.south);
const BOTH_RGB: [number, number, number] = [226, 232, 240];
const GAP_RGB = hexRgb(INK.bad);
const HEMI_RGB = HEMI_COLOURS.map(hexRgb);

const START_POINT: V3 = fromLatLon((50 * Math.PI) / 180, (30 * Math.PI) / 180);
const START_AZ = (-55 * Math.PI) / 180;
const START_EL = (22 * Math.PI) / 180;

const fmt = (x: number) => (Math.abs(x) < 0.005 ? '0.00' : x < 0 ? `−${(-x).toFixed(2)}` : x.toFixed(2));
const coords = (u: V2 | null) => (u ? `(${fmt(u[0])}, ${fmt(u[1])})` : '—');

const mix = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function MapsOfARoundWorld() {
  const [mode, setMode] = useState<Mode>('two');
  const [p, setP] = useState<V3>(START_POINT);
  const [az, setAz] = useState(START_AZ);
  const [el, setEl] = useState(START_EL);
  const [R, setR] = useState(2);
  const [showGrid, setShowGrid] = useState(true);

  const turn = useCallback((a: number, e: number) => {
    setAz(a);
    setEl(e);
  }, []);

  const cover = mapCoverage(R);
  const onN = onNorthMap(p, R);
  const onS = onSouthMap(p, R);
  const sN = northStretch(p);
  const sS = southStretch(p);
  const { lat, lon } = latLon(p);
  const latDeg = (lat * 180) / Math.PI;
  const lonDeg = (lon * 180) / Math.PI;
  const hemis = hemispheresContaining(p);

  const colourTwo = (q: V3) => {
    const n = onNorthMap(q, R);
    const s = onSouthMap(q, R);
    if (n && s) return mix(SURFACE_RGB, BOTH_RGB, 0.55);
    if (n) return mix(SURFACE_RGB, NORTH_RGB, 0.6);
    if (s) return mix(SURFACE_RGB, SOUTH_RGB, 0.6);
    return GAP_RGB;
  };
  const inside = new Set(hemis);
  const colourSix = (q: V3) => {
    const mine = hemispheresContaining(q).filter((k) => inside.has(k));
    if (mine.length === 0) return mix(SURFACE_RGB, [15, 23, 42], 0.35);
    const c = mine.reduce((acc, k) => [acc[0] + HEMI_RGB[k][0] / mine.length, acc[1] + HEMI_RGB[k][1] / mine.length, acc[2] + HEMI_RGB[k][2] / mine.length], [0, 0, 0]);
    return mix(SURFACE_RGB, c, 0.3 + 0.2 * mine.length);
  };

  let message: string;
  if (mode === 'two') {
    if (!onN && !onS) message = `Neither map shows this point. Maps drawn only out to radius ${R.toFixed(2)} miss a band ${cover.gapDeg.toFixed(1)}° either side of the equator: make the maps bigger.`;
    else if (!onN)
      message =
        sN === null
          ? 'This is the north pole, the one point the north map cannot show at all. The south map has it at its centre.'
          : `The north map cannot show this point: near the north pole it stretches lengths by ×${sN.toFixed(1)} and more, without limit. The south map shows it easily, which is why one map is not enough.`;
    else if (!onS)
      message =
        sS === null
          ? 'This is the south pole, the one point the south map cannot show at all. The north map has it at its centre.'
          : `Only the north map shows this point. Drag it towards the north pole and watch the ring swell on the north map until it runs off the edge.`;
    else
      message = `Both maps show this point, so on the shaded band you can switch between them: the north map’s (u, v) becomes (u, v)/(u² + v²) on the south map, the inversion z ↦ 1/z̄.`;
  } else {
    message = `The point lies in ${hemis.length} of the six hemisphere charts${hemis.length === 1 ? ', because it sits where two of the coordinates are zero, at a centre of a hemisphere' : ''}. Every point lies in at least one, so together they cover the sphere: an atlas of six charts.`;
  }

  return (
    <DemoFrame>
      <div className={mode === 'two' ? 'grid sm:grid-cols-3' : 'grid sm:grid-cols-2'}>
        <GlobeCanvas
          p={p}
          onMove={setP}
          az={az}
          el={el}
          onTurn={turn}
          colour={mode === 'two' ? colourTwo : colourSix}
          overlay={
            mode === 'six'
              ? (ctx, v) => {
                  for (const axis of [0, 1, 2] as const) sphereCurve(ctx, v, coordinateCircle(axis), '#f8fafc', 1.6, { closed: true });
                }
              : undefined
          }
          deps={[mode, R]}
        />
        {mode === 'two' ? (
          <>
            <div className="border-t sm:border-l sm:border-t-0">
              <StereoMap pole="north" p={p} R={R} showGrid={showGrid} onMove={setP} />
            </div>
            <div className="border-t sm:border-l sm:border-t-0">
              <StereoMap pole="south" p={p} R={R} showGrid={showGrid} onMove={setP} />
            </div>
          </>
        ) : (
          <div className="border-t sm:border-l sm:border-t-0">
            <HemisphereMaps p={p} onMove={setP} />
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Charts"
          options={[
            { value: 'two' as Mode, label: 'Two maps: from the north and south poles' },
            { value: 'six' as Mode, label: 'Cover the sphere with six hemisphere charts' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'two' && (
          <div className="flex flex-wrap items-end gap-4">
            <LabeledSlider
              className="min-w-[220px] flex-1"
              label="How far each map is drawn (radius R)"
              value={R}
              min={0.6}
              max={4}
              step={0.05}
              displayValue={R.toFixed(2)}
              onValueChange={setR}
            />
            <ToggleButton pressed={showGrid} onPressedChange={setShowGrid}>
              Transition grid
            </ToggleButton>
          </div>
        )}
        {mode === 'two' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={onN && onS ? 'both' : onN ? 'north only' : onS ? 'south only' : 'neither'} label="maps that show the point" tone={onN || onS ? undefined : 'rose'} />
            <DemoStat value={onN ? coords(northChart(p)) : '—'} label="on the north map (u, v)" />
            <DemoStat value={onS ? coords(southChart(p)) : '—'} label="on the south map (u, v)" />
            <DemoStat
              value={cover.covers ? `±${cover.overlapDeg.toFixed(1)}°` : cover.gapDeg > 0 ? `gap ±${cover.gapDeg.toFixed(1)}°` : 'none'}
              label={cover.covers ? 'overlap band round the equator' : 'the maps do not overlap'}
              tone={cover.covers ? 'emerald' : 'rose'}
            />
            <DemoStat value={`${fmt(latDeg)}°, ${fmt(lonDeg)}°`} label="latitude, longitude" />
            <DemoStat value={sN === null ? '—' : `×${sN.toFixed(2)}`} label="north map stretches lengths here by" />
            <DemoStat value={sS === null ? '—' : `×${sS.toFixed(2)}`} label="south map stretches lengths here by" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={`${hemis.length} of 6`} label="charts that contain the point" />
            {hemis.map((k) => (
              <DemoStat key={k} value={coords(toHemisphereChart(HEMISPHERES[k], p))} label={`in the ${HEMISPHERES[k].name} chart`} />
            ))}
          </div>
        )}
        <DemoCallout tone={mode === 'two' && !onN && !onS ? 'rose' : undefined}>{message}</DemoCallout>
        {mode === 'two' ? (
          <Legend>
            <Key colour={MAP_COLOUR.north}>shown by the north map only</Key>
            <Key colour={MAP_COLOUR.south}>shown by the south map only</Key>
            <Key colour="#e2e8f0">shown by both (the overlap)</Key>
            <Key colour={INK.bad}>shown by neither</Key>
            <Key colour={INK.loop}>a small ring round the point</Key>
          </Legend>
        ) : (
          <Legend>
            <Key colour="#f8fafc">edges of the hemispheres (x = 0, y = 0, z = 0)</Key>
            <Key colour={INK.loop}>a small ring round the point</Key>
          </Legend>
        )}
        <DemoNote>
          Drag the rose point on the globe or on any map; drag elsewhere on the globe to turn it. Each stereographic map draws a line from its pole through a point of the
          sphere to the flat plane through the equator, so the equator is the dashed unit circle and the opposite pole is the centre. Coordinates (u, v) are in units of
          the sphere’s radius.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
