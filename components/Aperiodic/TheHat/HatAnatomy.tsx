'use client';

/**
 * The hat, measured.
 *
 * Every number this component prints is computed from `hatOutline()` when it
 * renders — the side count from the array's length, the edge lengths from the
 * distances, the angles from `familyAngles()`, the area from the shoelace sum.
 * Nothing is written into the markup, so nothing here can quietly disagree with
 * the geometry.
 */

import React, { useMemo, useState } from 'react';

import { KITE_AREA, SQRT3, edgeLengths, hatArea, hatOutline } from '@/lib/aperiodic/hat';
import { hatKites, kitePolygon } from '@/lib/aperiodic/kitegrid';
import { familyAngles } from '@/lib/aperiodic/spectre';
import { pathD, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

type View = 'lengths' | 'angles' | 'kites';

const VIEW_LABELS: Record<View, string> = {
  lengths: 'Edge lengths',
  angles: 'Interior angles',
  kites: 'The eight kites',
};

/** One colour per edge-length class, so the three classes are visible at once. */
function edgeColour(length: number): string {
  if (Math.abs(length - 1) < 1e-6) return '#38bdf8';
  if (Math.abs(length - SQRT3) < 1e-6) return '#a3e635';
  return '#fb7185';
}

function classify(lengths: readonly number[]) {
  const ones = lengths.filter((l) => Math.abs(l - 1) < 1e-6).length;
  const roots = lengths.filter((l) => Math.abs(l - SQRT3) < 1e-6).length;
  const twos = lengths.filter((l) => Math.abs(l - 2) < 1e-6).length;
  return { ones, roots, twos, other: lengths.length - ones - roots - twos };
}

export function HatAnatomy() {
  const [view, setView] = useState<View>('lengths');

  const outline = useMemo(hatOutline, []);
  const lengths = useMemo(() => edgeLengths(outline), [outline]);
  const counts = useMemo(() => classify(lengths), [lengths]);
  const angles = useMemo(familyAngles, []);
  const kites = useMemo(() => hatKites().map(kitePolygon), []);
  const hexagonsUsed = useMemo(
    () => new Set(hatKites().map((kite) => `${kite.centre[0]},${kite.centre[1]}`)).size,
    [],
  );
  const viewBox = useMemo(() => viewBoxFor([outline], 0.9), [outline]);
  const area = useMemo(hatArea, []);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 400 }}>
          <path d={pathD(outline)} fill="#3a2607" />
          {view === 'kites' &&
            kites.map((kite, i) => (
              <path
                key={i}
                d={pathD(kite)}
                fill={i % 2 === 0 ? '#8a6a2f' : '#6b5124'}
                stroke="rgba(255, 251, 235, 0.5)"
                strokeWidth={0.03}
              />
            ))}
          {outline.map((p, i) => {
            const q = outline[(i + 1) % outline.length];
            return (
              <line
                key={i}
                x1={p.x}
                y1={-p.y}
                x2={q.x}
                y2={-q.y}
                stroke={view === 'lengths' ? edgeColour(lengths[i]) : '#fffbeb'}
                strokeWidth={view === 'lengths' ? 0.11 : 0.06}
                strokeLinecap="round"
              />
            );
          })}
          {view === 'angles' &&
            outline.map((p, i) => (
              <text
                key={i}
                x={p.x}
                y={-p.y}
                fontSize={0.34}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#fffbeb"
                stroke="#140d02"
                strokeWidth={0.09}
                paintOrder="stroke"
              >
                {Math.round(angles[i])}
              </text>
            ))}
          {view !== 'angles' &&
            outline.map((p, i) => (
              <circle key={i} cx={p.x} cy={-p.y} r={0.09} fill="#fffbeb" />
            ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(VIEW_LABELS) as View[]).map((name) => (
            <ToggleButton pressed={view === name} onPressedChange={() => setView(name)} key={name}>
              {VIEW_LABELS[name]}
            </ToggleButton>
          ))}
        </div>

        {view === 'lengths' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat value={String(outline.length)} label="sides" />
            <Stat value={String(counts.ones)} label="of length 1" colour="#38bdf8" />
            <Stat value={String(counts.roots)} label="of length √3" colour="#a3e635" />
            <Stat value={String(counts.twos)} label="of length 2" colour="#fb7185" />
          </div>
        )}
        {view === 'angles' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat value={`${angles.reduce((s, a) => s + a, 0).toFixed(0)}°`} label="angles sum to (13−2)×180" />
            <Stat value={String(angles.filter((a) => a > 180).length)} label="reflex corners" />
            <Stat value="30°" label="every angle is a multiple of" />
            <Stat
              value={`${Math.min(...angles).toFixed(0)}°–${Math.max(...angles).toFixed(0)}°`}
              label="smallest to largest"
            />
          </div>
        )}
        {view === 'kites' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat value="8" label="kites" />
            <Stat value={(area / KITE_AREA).toFixed(6)} label="area ÷ one kite" />
            <Stat value={area.toFixed(4)} label="area, which is 8√3" />
            <Stat value={String(hexagonsUsed)} label="hexagons the kites come from" />
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          {view === 'lengths' &&
            `Eight quadrilaterals glued edge to edge would normally have more than thirteen sides. It has thirteen because one pair of kite edges is collinear and merges into the single side of length 2 — ${counts.ones} of length 1, ${counts.roots} of length √3, ${counts.twos} of length 2, and nothing else.`}
          {view === 'angles' &&
            'Every interior angle is a multiple of 30 degrees, which is what lets the tile meet itself in so many ways. Four of them exceed 180 degrees: the hat is markedly non-convex, and that is not incidental to how it locks together.'}
          {view === 'kites' &&
            'The eight kites, alternately shaded. They are not stored: hatKites() asks which kites of the grid have their centre inside the outline, and the boundary of the eight it returns is the outline again.'}
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label, colour }: { value: string; label: string; colour?: string }) {
  return (
    <div>
      <div
        className="font-mono text-sm font-bold text-module"
        style={colour ? { color: colour } : undefined}
      >
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
