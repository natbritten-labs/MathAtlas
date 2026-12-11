'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Topology/shared/palette';
import { type Pt, angleWinding, rayCrossings, thinStroke, windingNumber } from '@/lib/topology/plane-curves';
import { type CurvePreset, presetCurve } from '@/lib/topology/curve-presets';
import { fmt, pathOf, planeView, svgPoint } from './svgPointer';

/**
 * Draw a closed curve and drag a point. The winding number is counted exactly from the signed
 * crossings of a ray, checked against the total angle, and every region is shaded by its number.
 */

const SIZE = 400;
const VIEW = planeView(SIZE, -2, 2, -2, 2);
const GRID = 48;
const PRESETS: { value: CurvePreset; label: string }[] = [
  { value: 'circle', label: 'Circle' },
  { value: 'limacon', label: 'Loop in a loop' },
  { value: 'figure-eight', label: 'Figure-eight' },
  { value: 'spiral', label: 'Spiral' },
];

/** Fill colour for a winding number: none for 0, the module's sequence otherwise, sign by hue. */
const regionColour = (w: number) => (w > 0 ? colourOf(w) : colourOf(4 - w));

export function DrawAndWind() {
  const [preset, setPreset] = useState<CurvePreset | 'drawn'>('limacon');
  const [curve, setCurve] = useState<Pt[]>(() => presetCurve('limacon'));
  const [point, setPoint] = useState<Pt>([0.1, 0.25]);
  const [stroke, setStroke] = useState<Pt[] | null>(null);
  const mode = useRef<'idle' | 'point' | 'draw'>('idle');

  const regions = useMemo(() => {
    const cells: { x: number; y: number; w: number }[] = [];
    if (curve.length < 3) return cells;
    const h = 4 / GRID;
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const x = -2 + (i + 0.5) * h;
        const y = -2 + (j + 0.5) * h;
        const w = windingNumber(curve, [x, y]);
        if (w) cells.push({ x: -2 + i * h, y: -2 + j * h, w });
      }
    }
    return cells;
  }, [curve]);
  const present = useMemo(() => [...new Set(regions.map((c) => c.w))].sort((a, b) => a - b), [regions]);

  const closed = curve.length >= 3;
  const w = closed ? windingNumber(curve, point, 1e-9) : 0;
  const angle = closed ? angleWinding(curve, point) : 0;
  const hits = closed ? rayCrossings(curve, point, 0) : [];
  const ups = hits.filter((h) => h.sign > 0).length;
  const downs = hits.length - ups;

  const choose = (p: CurvePreset) => {
    setPreset(p);
    setCurve(presetCurve(p));
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const near = Math.hypot(sx - VIEW.x(point[0]), sy - VIEW.y(point[1])) < 18;
    if (near) {
      mode.current = 'point';
    } else {
      mode.current = 'draw';
      setStroke([VIEW.inv(sx, sy)]);
    }
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mode.current === 'idle') return;
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    const p = VIEW.inv(Math.max(0, Math.min(SIZE, sx)), Math.max(0, Math.min(SIZE, sy)));
    if (mode.current === 'point') setPoint(p);
    else setStroke((s) => (s && s.length < 4000 ? [...s, p] : s));
  };
  const onUp = () => {
    if (mode.current === 'draw' && stroke) {
      const thin = thinStroke(stroke, 0.03, 400);
      if (thin.length >= 3) {
        setCurve(thin);
        setPreset('drawn');
      } else {
        // A click rather than a stroke: move the point there instead.
        setPoint(stroke[0]);
      }
    }
    setStroke(null);
    mode.current = 'idle';
  };

  let message: React.ReactNode;
  if (w === null) message = 'The point is on the curve, where the winding number is not defined. Move it off and the count snaps to a whole number on each side.';
  else if (w === 0)
    message = hits.length
      ? `The ray crosses the curve ${hits.length} times, ${ups} anticlockwise and ${downs} clockwise. They cancel: the curve does not wind round this point.`
      : 'The ray meets nothing at all: the point is outside, and the winding number is 0.';
  else
    message = `${ups} anticlockwise crossings minus ${downs} clockwise gives ${w}. Any other ray from the point gives the same total, and so does the angle count: the curve goes round this point ${Math.abs(w)} time${Math.abs(w) === 1 ? '' : 's'}${w < 0 ? ', clockwise' : ''}.`;

  return (
    <DemoFrame>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[520px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="A closed curve in sky blue with regions shaded by winding number, a yellow point you can drag, and a ray from the point with its crossings marked"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {regions.map((c, k) => (
            <rect
              key={k}
              x={VIEW.x(c.x)}
              y={VIEW.y(c.y + 4 / GRID)}
              width={(VIEW.scale * 4) / GRID + 0.5}
              height={(VIEW.scale * 4) / GRID + 0.5}
              fill={regionColour(c.w)}
              opacity={0.28}
            />
          ))}
          <path d={pathOf(curve, VIEW, true)} fill="none" stroke={INK.path} strokeWidth={2} strokeLinejoin="round" />
          {stroke && <path d={pathOf(stroke, VIEW, false)} fill="none" stroke={INK.dim} strokeWidth={2} strokeDasharray="4 3" />}
          {closed && w !== null && <line x1={VIEW.x(point[0])} y1={VIEW.y(point[1])} x2={SIZE} y2={VIEW.y(point[1])} stroke={INK.highlight} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 4" />}
          {hits.map((h, k) => (
            <g key={k}>
              <circle cx={VIEW.x(h.point[0])} cy={VIEW.y(h.point[1])} r={6} fill={h.sign > 0 ? INK.open : INK.closed} />
              <text x={VIEW.x(h.point[0])} y={VIEW.y(h.point[1]) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK.background}>
                {h.sign > 0 ? '+' : '−'}
              </text>
            </g>
          ))}
          <circle cx={VIEW.x(point[0])} cy={VIEW.y(point[1])} r={8} fill={INK.highlight} stroke={INK.background} strokeWidth={2} />
        </svg>
        <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
          {present.map((v) => (
            <span key={v} className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: regionColour(v), opacity: 0.6 }} />
              winds {v}
            </span>
          ))}
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: INK.open }} /> anticlockwise crossing
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: INK.closed }} /> clockwise crossing
          </span>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={w === null ? 'on curve' : w} label="winding number (signed crossings)" />
          <DemoStat value={closed ? fmt(angle, 4) : '—'} label="total angle ÷ 2π" />
          <DemoStat value={`${ups} − ${downs}`} label="crossings of the ray" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="Curve"
          options={PRESETS}
          value={preset === 'drawn' ? ('' as CurvePreset) : preset}
          onValueChange={choose}
        />
        <DemoNote>
          Drag on the dark square to draw your own closed curve (the ends are joined for you); drag the yellow point to move it. The crossing count uses the
          half-open rule, so a ray through a corner of the curve is counted correctly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
