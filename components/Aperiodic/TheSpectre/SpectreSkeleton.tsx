'use client';

/**
 * Tile(1, 1), where the family's two edge lengths coincide.
 *
 * Thirteen vertices and fourteen unit edges: the double-length edge of the hat
 * becomes two unit edges laid end to end, with a straight angle between them,
 * which is why this shape is usually drawn as an equilateral fourteen-gon.
 *
 * It is the shape the second paper's spectre is built on — and it is not the
 * spectre. The spectre's edges are curves, which are not derived here. Nothing
 * on this panel claims that Tile(1, 1) with straight edges tiles the plane
 * aperiodically, and by the paper's own account it does not: with straight edges
 * it admits periodic tilings, and it is the curves that rule them out.
 */

import React, { useMemo, useState } from 'react';

import { SQRT3, edgeLengths } from '@/lib/aperiodic/hat';
import {
  familyArea,
  familyAreaMeasured,
  hatFromFamily,
  isFamilyMemberSimple,
  spectreSkeleton,
  tileFamily,
  turtle,
} from '@/lib/aperiodic/spectre';
import { pathD, svgNum, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const MEMBERS = {
  hat: { name: 'The hat', a: 1, b: SQRT3, polygon: hatFromFamily() },
  spectre: { name: 'Tile(1, 1)', a: 1, b: 1, polygon: spectreSkeleton() },
  turtle: { name: 'The turtle', a: SQRT3, b: 1, polygon: turtle() },
};

export function SpectreSkeleton() {
  const [which, setWhich] = useState<keyof typeof MEMBERS>('spectre');

  const member = MEMBERS[which];
  const polygon = member.polygon;

  const stats = useMemo(() => {
    const lengths = edgeLengths(polygon);
    const unit = Math.min(...lengths);
    const unitEdges = lengths.reduce((total, l) => total + Math.round(l / unit), 0);
    const distinct = new Set(lengths.map((l) => l.toFixed(6))).size;
    return {
      lengths,
      unit,
      unitEdges,
      distinct,
      area: familyArea(member.a, member.b),
      measured: familyAreaMeasured(member.a, member.b),
      simple: isFamilyMemberSimple(member.a, member.b),
    };
  }, [polygon, member]);

  /**
   * The same tile with its double-length edge split at the midpoint.
   *
   * `tileFamily` returns thirteen vertices, with the double edge kept as one
   * edge — so as a thirteen-gon there is no straight angle anywhere. Inserting
   * the extra vertex is what produces the equilateral fourteen-gon the shape is
   * usually drawn as, and the straight angle appears with it.
   */
  const asUnitPolygon = useMemo(() => {
    const out: typeof polygon = [];
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i];
      const q = polygon[(i + 1) % polygon.length];
      out.push(p);
      const steps = Math.round(Math.hypot(q.x - p.x, q.y - p.y) / stats.unit);
      for (let s = 1; s < steps; s++) {
        out.push({
          x: p.x + ((q.x - p.x) * s) / steps,
          y: p.y + ((q.y - p.y) * s) / steps,
        });
      }
    }
    return out;
  }, [polygon, stats.unit]);

  const collinear = useMemo(() => {
    let count = 0;
    const n = asUnitPolygon.length;
    for (let i = 0; i < n; i++) {
      const p = asUnitPolygon[(i + n - 1) % n];
      const q = asUnitPolygon[i];
      const r = asUnitPolygon[(i + 1) % n];
      const cross = (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
      const scale = Math.hypot(q.x - p.x, q.y - p.y) * Math.hypot(r.x - q.x, r.y - q.y);
      if (scale > 0 && Math.abs(cross) / scale < 1e-9) count++;
    }
    return count;
  }, [asUnitPolygon]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg
          viewBox={viewBoxFor([tileFamily(SQRT3, SQRT3)], 0.8)}
          className="w-full"
          style={{ maxHeight: 320 }}
        >
          <path d={pathD(polygon)} fill="#f59e0b" fillOpacity={0.35} />
          {polygon.map((p, i) => {
            const q = polygon[(i + 1) % polygon.length];
            const length = stats.lengths[i];
            const single = Math.abs(length - stats.unit) < 1e-9;
            return (
              <line
                key={i}
                x1={svgNum(p.x)}
                y1={svgNum(-p.y)}
                x2={svgNum(q.x)}
                y2={svgNum(-q.y)}
                stroke={single ? '#f59e0b' : '#38bdf8'}
                strokeWidth={0.1}
                strokeLinecap="round"
              />
            );
          })}
          {polygon.map((p, i) => (
            <circle key={i} cx={svgNum(p.x)} cy={svgNum(-p.y)} r={0.1} fill="#fffbeb" />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(MEMBERS) as (keyof typeof MEMBERS)[]).map((name) => (
            <ToggleButton
              pressed={which === name}
              onPressedChange={() => setWhich(name)}
              key={name}
            >
              {MEMBERS[name].name}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={String(polygon.length)} label="vertices" />
          <Stat value={String(stats.unitEdges)} label="edges, counted in unit lengths" />
          <Stat value={String(stats.distinct)} label="distinct edge lengths" />
          <Stat
            value={String(collinear)}
            label={`straight angles, once split into ${asUnitPolygon.length} unit edges`}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={stats.area.toFixed(6)} label="area, from the closed form" />
          <Stat value={stats.measured.toFixed(6)} label="area, from the polygon" />
          <Stat value={(stats.area / SQRT3).toFixed(6)} label="area in kites" />
          <Stat value={stats.simple ? 'yes' : 'no'} label="simple polygon" />
        </div>

        <p className="text-xs text-muted-foreground">
          {which === 'spectre' ? (
            <>
              At a = b the two edge classes have the same length, so as a thirteen-gon the tile has
              twelve edges of length 1 and one of length 2 — fourteen unit lengths in all. Split
              that double edge at its midpoint and you get the equilateral fourteen-gon the shape is
              usually drawn as, with {collinear} straight angle where the hat&rsquo;s double edge
              used to be. The area comes to 3&radic;3 + 3 = {stats.area.toFixed(6)} — in kites, 3 + &radic;3
              &asymp; 4.73, smaller than the hat&rsquo;s eight and the turtle&rsquo;s ten.{' '}
              <strong>This is not the spectre.</strong> The tile in &ldquo;A chiral aperiodic
              monotile&rdquo; has these edges replaced by curves, and with straight edges the shape
              admits periodic tilings.
            </>
          ) : (
            <>
              {member.name} is Tile({which === 'hat' ? '1, √3' : '√3, 1'}), with{' '}
              {stats.distinct} distinct edge lengths. Its area, {stats.area.toFixed(6)}, is{' '}
              {(stats.area / SQRT3).toFixed(0)} kites. The closed form 2&radic;3·a² + 3ab +
              &radic;3·b² and the shoelace sum over the polygon agree to every digit shown.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
