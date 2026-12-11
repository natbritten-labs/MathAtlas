'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ATLASES, transition, type AtlasKind } from '@/lib/topology/charts';
import { INK } from '../shared/palette';

/**
 * Charts on the circle. Move the point; each chart that contains it gives it a coordinate, and the
 * transition map between two overlapping charts is drawn from the charts themselves.
 */

const CHART_COLOURS = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6'];

const KINDS: { value: AtlasKind; label: string }[] = [
  { value: 'stereographic', label: 'Stereographic (2 charts)' },
  { value: 'angle', label: 'Angle (2 charts)' },
  { value: 'projection', label: 'Half circles (4 charts)' },
];

const fmt = (x: number) => (Math.abs(x) >= 100 ? x.toExponential(1) : x.toFixed(3)).replace('-', '−');

export function ChartsOnCircle() {
  const [kind, setKind] = useState<AtlasKind>('stereographic');
  const [deg, setDeg] = useState(30);
  const svgRef = useRef<SVGSVGElement>(null);
  const charts = ATLASES[kind];
  const theta = (deg * Math.PI) / 180;
  const P: [number, number] = [Math.cos(theta), Math.sin(theta)];
  const inside = charts.map((c, i) => ({ c, i })).filter(({ c }) => c.contains(theta));
  // The transition shown is between the first two charts containing the point (or the first two charts).
  const p0 = inside.length >= 2 ? inside[0].i : 0;
  const p1 = inside.length >= 2 ? inside[1].i : 1;
  const pair: [number, number] = [p0, p1];
  const pieces = useMemo(() => transition(charts[p0], charts[p1]), [charts, p0, p1]);
  const inOverlap = charts[pair[0]].contains(theta) && charts[pair[1]].contains(theta);
  const ci = inOverlap ? charts[pair[0]].coord(theta) : NaN;
  const cj = inOverlap ? charts[pair[1]].coord(theta) : NaN;

  const drag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    const x = ((e.clientX - box.left) / box.width) * 3.2 - 1.6;
    const y = -(((e.clientY - box.top) / box.height) * 3.2 - 1.6);
    if (Math.hypot(x, y) < 0.2) return;
    const d = Math.round((Math.atan2(y, x) * 180) / Math.PI);
    setDeg(((d % 360) + 360) % 360);
  };

  // Graph of the transition map.
  const B = kind === 'stereographic' ? 4 : kind === 'angle' ? 7 : 1.1;
  const lo = kind === 'angle' ? -3.5 : -B;
  const hi = B;
  const gx = (v: number) => 20 + ((v - lo) / (hi - lo)) * 200;
  const gy = (v: number) => 220 - ((v - lo) / (hi - lo)) * 200;
  const clip = (v: number) => Math.max(lo - 1, Math.min(hi + 1, v));

  let callout: string;
  if (inside.length === 1) {
    callout = `The point is outside every chart but “${inside[0].c.name}”. That is why one chart is not enough: each leaves out a point (or more), and an atlas needs charts that cover everything.`;
  } else if (kind === 'stereographic') {
    callout = `From N the point has coordinate ${fmt(ci)}, from S ${fmt(cj)}. Their product is ${fmt(ci * cj)}: the transition map is t ↦ 1/t, defined everywhere except t = 0, and continuous there with a continuous inverse. That is what makes the circle a 1-manifold.`;
  } else if (kind === 'angle') {
    callout = `The two angle charts give ${fmt(ci)} and ${fmt(cj)}. In the upper half they agree; in the lower half they differ by 2π. The transition map is the identity on one piece and θ ↦ θ + 2π on the other: smooth on each piece of the overlap, which is all that is asked.`;
  } else {
    callout = `This point lies in the “${charts[pair[0]].name}” and “${charts[pair[1]].name}” charts. Their transition map is ${fmt(ci)} ↦ ${fmt(cj)}, a branch of t ↦ ±√(1 − t²), smooth wherever the two half circles overlap.`;
  }

  return (
    <DemoFrame>
      <div className="grid gap-2 p-3 md:grid-cols-2">
        <svg
          ref={svgRef}
          viewBox="-1.6 -1.6 3.2 3.2"
          width="100%"
          style={{ maxWidth: 360, display: 'block', margin: '0 auto', touchAction: 'none' }}
          role="img"
          aria-label={`The unit circle with a point at ${deg} degrees and the charts of the ${kind} atlas. Drag to move the point.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            drag(e);
          }}
          onPointerMove={drag}
        >
          <rect x={-1.6} y={-1.6} width={3.2} height={3.2} fill={INK.background} rx={0.05} />
          {kind === 'stereographic' && <line x1={-1.6} y1={0} x2={1.6} y2={0} stroke={INK.muted} strokeWidth={0.01} />}
          {kind === 'projection' && (
            <>
              <line x1={-1.6} y1={0} x2={1.6} y2={0} stroke={INK.grid} strokeWidth={0.01} />
              <line x1={0} y1={-1.6} x2={0} y2={1.6} stroke={INK.grid} strokeWidth={0.01} />
            </>
          )}
          <circle cx={0} cy={0} r={1} fill="none" stroke={INK.space} strokeWidth={0.025} />
          {/* Chart domains as arcs just outside the circle. */}
          {charts.map((c, i) =>
            c.arcs.map(([a, b], k) => {
              const R = 1.12 + 0.07 * i;
              const n = 60;
              const pts = Array.from({ length: n + 1 }, (_, m) => {
                const t = a + ((b - a) * m) / n;
                return `${R * Math.cos(t)},${-R * Math.sin(t)}`;
              });
              return <polyline key={`${i}-${k}`} points={pts.join(' ')} fill="none" stroke={CHART_COLOURS[i]} strokeWidth={0.035} strokeOpacity={c.contains(theta) ? 0.95 : 0.35} />;
            }),
          )}
          {charts.flatMap((c, i) =>
            c.cuts.map((t, k) => <circle key={`cut-${i}-${k}`} cx={(1.12 + 0.07 * i) * Math.cos(t)} cy={-(1.12 + 0.07 * i) * Math.sin(t)} r={0.04} fill={INK.background} stroke={CHART_COLOURS[i]} strokeWidth={0.015} />),
          )}
          {kind === 'stereographic' &&
            [
              { pole: [0, 1] as const, c: charts[0], col: CHART_COLOURS[0] },
              { pole: [0, -1] as const, c: charts[1], col: CHART_COLOURS[1] },
            ].map(({ pole, c, col }, i) => {
              if (!c.contains(theta)) return null;
              const x = c.coord(theta);
              const far = Math.max(-6, Math.min(6, x));
              return (
                <g key={i}>
                  <line x1={pole[0]} y1={-pole[1]} x2={far} y2={0} stroke={col} strokeWidth={0.012} strokeDasharray="0.04 0.03" />
                  {Math.abs(x) < 1.55 && <circle cx={x} cy={0} r={0.045} fill={col} />}
                </g>
              );
            })}
          {kind === 'stereographic' && (
            <>
              <text x={0.08} y={-1.04} fontSize={0.12} fill={CHART_COLOURS[0]}>N</text>
              <text x={0.08} y={1.13} fontSize={0.12} fill={CHART_COLOURS[1]}>S</text>
            </>
          )}
          {kind === 'projection' &&
            inside.map(({ c, i }) => {
              const useX = c.name.includes('x');
              return useX ? (
                <line key={i} x1={P[0]} y1={-P[1]} x2={P[0]} y2={0} stroke={CHART_COLOURS[i]} strokeWidth={0.012} strokeDasharray="0.04 0.03" />
              ) : (
                <line key={i} x1={P[0]} y1={-P[1]} x2={0} y2={-P[1]} stroke={CHART_COLOURS[i]} strokeWidth={0.012} strokeDasharray="0.04 0.03" />
              );
            })}
          <circle cx={P[0]} cy={-P[1]} r={0.06} fill={INK.highlight} />
        </svg>
        <svg viewBox="0 0 240 240" width="100%" style={{ maxWidth: 320, display: 'block', margin: '0 auto' }} role="img" aria-label="Graph of the transition map between two overlapping charts.">
          <rect x={0} y={0} width={240} height={240} fill={INK.background} rx={6} />
          <line x1={gx(lo)} y1={gy(0)} x2={gx(hi)} y2={gy(0)} stroke={INK.grid} />
          <line x1={gx(0)} y1={gy(lo)} x2={gx(0)} y2={gy(hi)} stroke={INK.grid} />
          <clipPath id="charts-transition-clip">
            <rect x={20} y={20} width={200} height={200} />
          </clipPath>
          <g clipPath="url(#charts-transition-clip)">
            {pieces.map((piece, k) => (
              <polyline key={k} points={piece.map(([a, b]) => `${gx(clip(a))},${gy(clip(b))}`).join(' ')} fill="none" stroke={INK.image} strokeWidth={2} />
            ))}
            {inOverlap && Number.isFinite(ci) && Number.isFinite(cj) && <circle cx={gx(clip(ci))} cy={gy(clip(cj))} r={5} fill={INK.highlight} />}
          </g>
          <text x={120} y={236} fontSize={10} fill={CHART_COLOURS[pair[0]]} textAnchor="middle">
            coordinate in “{charts[pair[0]].name}”
          </text>
          <text x={10} y={120} fontSize={10} fill={CHART_COLOURS[pair[1]]} textAnchor="middle" transform="rotate(-90 10 120)">
            coordinate in “{charts[pair[1]].name}”
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {charts.map((c, i) => (
            <DemoStat key={i} value={c.contains(theta) ? fmt(c.coord(theta)) : 'not here'} label={`Chart “${c.name}”`} tone={c.contains(theta) ? undefined : 'rose'} />
          ))}
        </div>
        <OptionGroup aria-label="Atlas" options={KINDS} value={kind} onValueChange={setKind} />
        <LabeledSlider label="Position of the point" value={deg} displayValue={`${deg}°`} min={0} max={359} onValueChange={setDeg} />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Drag on the circle or use the slider. Each coloured arc is one chart’s domain; a hollow ring marks a point it leaves out. The amber graph is the transition map, computed from the two charts by going down through one and back up through the other.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
