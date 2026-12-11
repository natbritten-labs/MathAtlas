'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type CurveKind, MAX_ORDER, curvePath, preimages } from '@/lib/topology/space-filling';
import { svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Peano's and Hilbert's curves computed to a chosen order, coloured from start (violet) to end
 * (amber). Click a point of the square to find every parameter value at which the limit curve
 * reaches it: usually one, but points on grid lines are reached two, three or four times.
 */

const SIZE = 400;
const PAD = 12;
const CHUNKS = 24;
const s = (v: number) => PAD + v * (SIZE - 2 * PAD);
const sy = (v: number) => SIZE - PAD - v * (SIZE - 2 * PAD);

const mix = (t: number) => {
  // From the space colour (violet) to the image colour (amber).
  const a = [167, 139, 250];
  const b = [251, 191, 36];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
};

/** Snapping grids: Hilbert to sixteenths, Peano to 27ths. */
const COARSE: Record<CurveKind, number> = { hilbert: 4, peano: 3 };
const FINE: Record<CurveKind, number> = { hilbert: 12, peano: 8 };
const EXTRA: Record<CurveKind, number> = { hilbert: 8, peano: 6 };

export function SpaceFilling() {
  const [kind, setKind] = useState<CurveKind>('hilbert');
  const [order, setOrder] = useState(4);
  const [snap, setSnap] = useState(true);
  const [point, setPoint] = useState<{ X: number; Y: number; level: number } | null>({ X: 8, Y: 8, level: 4 });

  const k = Math.min(order, MAX_ORDER[kind]);
  const path = useMemo(() => curvePath(kind, k), [kind, k]);
  const base = kind === 'hilbert' ? 2 : 3;

  const chunks = useMemo(() => {
    const out: { d: string; colour: string }[] = [];
    const per = Math.ceil(path.length / CHUNKS);
    for (let c = 0; c * per < path.length; c++) {
      const seg = path.slice(c * per, Math.min(path.length, (c + 1) * per + 1));
      out.push({ d: seg.map(([x, y], i) => `${i ? 'L' : 'M'}${s(x).toFixed(2)},${sy(y).toFixed(2)}`).join(''), colour: mix((c + 0.5) / CHUNKS) });
    }
    return out;
  }, [path]);

  const pre = useMemo(() => {
    if (!point) return [];
    const depth = point.level + EXTRA[kind];
    const scale = Math.pow(base, EXTRA[kind]);
    return preimages(kind, point.X * scale, point.Y * scale, depth);
  }, [point, kind, base]);

  const px = point ? point.X / Math.pow(base, point.level) : 0;
  const py = point ? point.Y / Math.pow(base, point.level) : 0;

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [cx, cy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(cx)) return;
    const x = (cx - PAD) / (SIZE - 2 * PAD);
    const y = (SIZE - PAD - cy) / (SIZE - 2 * PAD);
    if (x < -0.02 || x > 1.02 || y < -0.02 || y > 1.02) return;
    const level = snap ? COARSE[kind] : FINE[kind];
    const n = Math.pow(base, level);
    setPoint({ X: Math.round(Math.max(0, Math.min(1, x)) * n), Y: Math.round(Math.max(0, Math.min(1, y)) * n), level });
  };
  const switchKind = (v: CurveKind) => {
    setKind(v);
    setOrder((o) => Math.min(o, MAX_ORDER[v]));
    setPoint(null);
  };

  const grid = Math.pow(base, k);
  const m = pre.length;
  let message: string;
  if (!point) message = 'Click a point of the square to find the times at which the limit curve passes through it.';
  else if (m === 1) message = `The curve reaches this point once, at t ≈ ${pre[0].t.toFixed(6)}. Most points are like this.`;
  else
    message = `The curve reaches this point ${m} times, at t ≈ ${pre.map((p) => p.t.toFixed(5)).join(', ')}. A continuous map of a segment onto a square can never be one-to-one: if it were, it would be a homeomorphism, and removing one point cuts a segment in two but leaves a square in one piece.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[500px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label={`The ${kind === 'hilbert' ? 'Hilbert' : 'Peano'} curve of order ${k}, coloured from violet at the start to amber at the end, with the picked point in yellow`}
          onPointerDown={onDown}
        >
          <rect x={PAD} y={PAD} width={SIZE - 2 * PAD} height={SIZE - 2 * PAD} fill="none" stroke={INK.grid} />
          {chunks.map((c, i) => (
            <path key={i} d={c.d} fill="none" stroke={c.colour} strokeWidth={Math.max(0.6, 3 - k * 0.4)} strokeLinejoin="round" />
          ))}
          {point && <circle cx={s(px)} cy={sy(py)} r={7} fill="none" stroke={INK.highlight} strokeWidth={2.5} />}
        </svg>
        <svg viewBox={`0 0 ${SIZE} 44`} width="100%" className="mx-auto block max-w-[500px] rounded" style={{ background: INK.background }} role="img" aria-label="The parameter interval from 0 to 1, with the times that reach the picked point marked">
          <defs>
            <linearGradient id="sfc-gradient" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor={mix(0)} />
              <stop offset="1" stopColor={mix(1)} />
            </linearGradient>
          </defs>
          <rect x={PAD} y={16} width={SIZE - 2 * PAD} height={6} rx={3} fill="url(#sfc-gradient)" />
          {pre.map((p, i) => (
            <circle key={i} cx={s(p.t)} cy={19} r={7} fill="none" stroke={INK.highlight} strokeWidth={2.5} />
          ))}
          <text x={PAD} y={40} fontSize={10} fill={INK.dim}>
            t = 0
          </text>
          <text x={SIZE - PAD} y={40} fontSize={10} textAnchor="end" fill={INK.dim}>
            t = 1
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${grid} × ${grid}`} label="cells visited by this order" />
          <DemoStat value={point ? `(${px.toFixed(4)}, ${py.toFixed(4)})` : '—'} label="picked point" />
          <DemoStat value={point ? m : '—'} label="times the limit curve reaches it" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="Curve"
          options={[
            { value: 'hilbert', label: 'Hilbert (1891)' },
            { value: 'peano', label: 'Peano (1890)' },
          ]}
          value={kind}
          onValueChange={switchKind}
        />
        <LabeledSlider label="order" value={k} min={1} max={MAX_ORDER[kind]} onValueChange={setOrder} />
        <ToggleButton pressed={snap} onPressedChange={setSnap}>
          Snap clicks to a coarse grid ({kind === 'hilbert' ? 'sixteenths' : '27ths'})
        </ToggleButton>
        <DemoNote>
          Each order visits the cells of a finer grid; the curves converge uniformly, so the limit is continuous. The times are found exactly with whole-number
          arithmetic: keep every cell (edges included) that contains the point at each level, with its stretch of time, and merge stretches that touch. Grid
          points are where several cells meet, so snapping finds the repeated points easily.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
