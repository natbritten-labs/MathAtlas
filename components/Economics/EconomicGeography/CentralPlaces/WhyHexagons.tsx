'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, ramp, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { areaPerTown, meanDistanceToCentre, nearestSite } from '@/lib/economics/economic-geography/central-places';
import { SMALL_FONT, TINY_FONT } from '../shared/map';

/**
 * Lösch's question: if every customer must be within a given range of a
 * shop, what pattern of shops needs the fewest? Circles cannot tile the
 * plane, so the market areas must be polygons inscribed in the range circles.
 * Triangles, squares and hexagons are the only regular polygons that tile;
 * colour each customer by the distance to the nearest town and compare.
 */

const HEIGHT = 380;
/** km shown across the map */
const SPAN = 300;
const CELL = 3;
const REGION = 100000;

type Shape = 3 | 4 | 6;
const SHAPES: { value: Shape; label: string }[] = [
  { value: 3, label: 'Triangles' },
  { value: 4, label: 'Squares' },
  { value: 6, label: 'Hexagons' },
];

/** Town positions (km) covering a w × h window for tiles of the given shape with circumradius r. */
function townsFor(shape: Shape, r: number, w: number, h: number): [number, number][] {
  const out: [number, number][] = [];
  const add = (x: number, y: number) => {
    if (x > -2 * r && x < w + 2 * r && y > -2 * r && y < h + 2 * r) out.push([x, y]);
  };
  const n = Math.ceil(Math.max(w, h) / r) + 4;
  if (shape === 4) {
    const s = r * Math.SQRT2;
    for (let i = -2; i < n; i++) for (let j = -2; j < n; j++) add(i * s, j * s);
  } else if (shape === 6) {
    // a triangular lattice of towns; Voronoi cells are hexagons
    const s = r * Math.sqrt(3);
    for (let j = -2; j < n * 1.3; j++) for (let i = -n; i < n; i++) add(i * s + (j % 2 ? s / 2 : 0), (j * s * Math.sqrt(3)) / 2);
  } else {
    // towns at the centres of the triangles of a triangular grid (a honeycomb of towns)
    const a = r * Math.sqrt(3);
    const hgt = (a * Math.sqrt(3)) / 2;
    for (let j = -2; j < n * 1.3; j++) {
      for (let i = -n; i < n; i++) {
        const x = i * a + (j % 2 ? a / 2 : 0);
        const y = j * hgt;
        add(x + a / 2, y + hgt / 3);
        add(x + a, y + (2 * hgt) / 3);
      }
    }
  }
  return out;
}

export function WhyHexagons() {
  const [shape, setShape] = useState<Shape>(6);
  const [range, setRange] = useState(30);
  const [circles, setCircles] = useState(true);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const s = width / SPAN;
      const hKm = height / s;
      const towns = townsFor(shape, range, SPAN, hKm);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // each customer coloured by the trip to the nearest town: bright near, dark at the limit of range
      const cols = Math.ceil(width / CELL);
      const rows = Math.ceil(height / CELL);
      const owner = new Int32Array(cols * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = ((i + 0.5) * CELL) / s;
          const y = ((j + 0.5) * CELL) / s;
          const k = nearestSite(towns, x, y);
          owner[j * cols + i] = k;
          const d = Math.hypot(towns[k][0] - x, towns[k][1] - y) / range;
          const [r, g, b] = ramp(0.92 - 0.82 * d);
          ctx.fillStyle = `rgb(${Math.round(r * (1 - 0.55 * d))}, ${Math.round(g * (1 - 0.55 * d))}, ${Math.round(b * (1 - 0.55 * d))})`;
          ctx.fillRect(i * CELL, j * CELL, CELL, CELL);
        }
      }
      ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = owner[j * cols + i];
          if (i + 1 < cols && owner[j * cols + i + 1] !== k) ctx.fillRect((i + 1) * CELL - 1, j * CELL, 2, CELL);
          if (j + 1 < rows && owner[(j + 1) * cols + i] !== k) ctx.fillRect(i * CELL, (j + 1) * CELL - 1, CELL, 2);
        }
      }
      for (const [x, y] of towns) {
        if (circles) {
          ctx.beginPath();
          ctx.arc(x * s, y * s, range * s, 0, 2 * Math.PI);
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x * s, y * s, 3.2, 0, 2 * Math.PI);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = ECON.background;
        ctx.stroke();
      }
      drawScreenText(ctx, 'bright: a short trip · dark: at the edge of the range', 10, 8, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, `${SPAN} km across`, width - 10, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [shape, range, circles]
  );

  const rows = useMemo(
    () =>
      SHAPES.map(({ value, label }) => {
        const area = areaPerTown(value, range);
        return { value, label, towns: REGION / area, trip: meanDistanceToCentre(value, area) };
      }),
    [range]
  );
  const hex = rows[2];
  const current = rows.find((r) => r.value === shape)!;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Towns arranged so every customer is within ${range} km, with ${current.label.toLowerCase()} for market areas. About ${Math.round(current.towns)} towns per ${REGION.toLocaleString('en-US')} km².`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Math.round(current.towns)} label={`towns needed per ${REGION.toLocaleString('en-US')} km²`} />
          <DemoStat value={`${Math.round(((current.towns - hex.towns) / hex.towns) * 100)}%`} label="more towns than with hexagons" tone={shape === 6 ? 'emerald' : 'rose'} />
          <DemoStat value={`${current.trip.toFixed(1)} km`} label="average trip to the nearest town" tone="cyan" />
          <DemoStat value={`${range} km`} label="longest trip (the range)" />
        </div>
        <DemoCallout>
          {shape === 6 ? (
            <>
              Hexagons are the roundest polygons that tile the plane, so they cover the most ground for a given range: {Math.round(hex.towns)}{' '}
              towns do the job that needs {Math.round(rows[1].towns)} on a square grid and {Math.round(rows[0].towns)} on a triangular
              one. August Lösch made this argument in 1940; it is the same geometry that makes bees build hexagonal cells.
            </>
          ) : (
            <>
              The longest trip is still {range} km, but {current.label.toLowerCase()} waste coverage: the range circles overlap a lot, so
              you need {Math.round(((current.towns - hex.towns) / hex.towns) * 100)}% more towns than with hexagons, and each of them
              serves fewer customers.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-4">
          <OptionGroup aria-label="Shape of market areas" options={SHAPES} value={shape} onValueChange={setShape} />
          <LabeledSlider className="min-w-48 flex-1" label="Range of the good" value={range} displayValue={`${range} km`} min={16} max={50} step={1} onValueChange={setRange} />
          <ToggleButton pressed={circles} onPressedChange={setCircles}>
            Range circles
          </ToggleButton>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Market areas</th>
                <th className="py-1 pr-3 font-normal">Area per town</th>
                <th className="py-1 pr-3 font-normal">Towns needed</th>
                <th className="py-1 font-normal">Average trip</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((r) => (
                <tr key={r.value} className={r.value === shape ? 'text-module' : ''}>
                  <td className="py-1 pr-3 font-sans">{r.label}</td>
                  <td className="py-1 pr-3">{Math.round(REGION / r.towns).toLocaleString('en-US')} km²</td>
                  <td className="py-1 pr-3">{Math.round(r.towns)}</td>
                  <td className="py-1">{r.trip.toFixed(1)} km</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoNote>
          Each market area is the regular polygon inscribed in the range circle: area (3√3/2)r² for a hexagon, 2r² for a square,
          (3√3/4)r² for a triangle. Bigger areas mean longer average trips, but turn it around and hexagons win again: for a
          fixed number of towns, the average trip is 0.377 × √(area per town) with hexagons, 0.383 with squares and 0.404 with
          triangles.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
