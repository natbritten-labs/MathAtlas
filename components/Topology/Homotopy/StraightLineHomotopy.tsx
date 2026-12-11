'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { cubicPath, lerp, loopWinding, straightLineCheck } from '@/lib/topology/homotopy';
import type { Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * The straight-line homotopy between two paths with the same ends, scrubbed by a slider. In the
 * plane it always works. With a puncture, the segments it sweeps along may hit the hole; whether
 * the paths are homotopic at all is decided by the winding number of one path followed by the other
 * backwards.
 */

const A: Pt = [-0.8, -0.2];
const B: Pt = [0.8, -0.2];
type Handles = [Pt, Pt, Pt, Pt];

const PRESETS: { value: string; label: string; h: Handles; p: Pt }[] = [
  { value: 'same', label: 'Same side', h: [[-0.6, 1.0], [0.6, 1.0], [-0.4, 0.45], [0.4, 0.45]], p: [0, -0.45] },
  { value: 'opposite', label: 'Opposite sides', h: [[-0.6, 1.0], [0.6, 1.0], [-0.6, -1.1], [0.6, -1.1]], p: [0, 0.1] },
  { value: 'sneaky', label: 'Homotopic, but not by straight lines', h: [[0.9, 0.4], [1.2, 1.2], [-0.9, 0.7], [-0.4, 0.2]], p: [0, 0.3] },
];

const LIM = 1.25;
const clampPt = (p: Pt): Pt => [Math.max(-LIM, Math.min(LIM, p[0])), Math.max(-LIM, Math.min(LIM, p[1]))];

export function StraightLineHomotopy() {
  const [preset, setPreset] = useState('sneaky');
  const [h, setH] = useState<Handles>(PRESETS[2].h);
  const [p, setP] = useState<Pt>(PRESETS[2].p);
  const [punctured, setPunctured] = useState(true);
  const [s, setS] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const g0 = useMemo(() => cubicPath(A, h[0], h[1], B), [h]);
  const g1 = useMemo(() => cubicPath(A, h[2], h[3], B), [h]);
  const gs = useMemo(() => g0.map((q, k) => lerp(q, g1[k], s)), [g0, g1, s]);
  const check = useMemo(() => straightLineCheck(g0, g1, p, 0.02), [g0, g1, p]);
  const w = useMemo(() => loopWinding(g0, g1, p), [g0, g1, p]);
  const onPath = (g: Pt[]) => g.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.04);
  const blocked = punctured && (onPath(g0) || onPath(g1));
  const hitIdx = Math.round(check.t * (g0.length - 1));
  const passed = punctured && check.hits && s >= check.s - 1e-9 && s > 0;

  const toWorld = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !box.width) return null;
    const x = ((e.clientX - box.left) / box.width) * 2.8 - 1.4;
    const y = -(((e.clientY - box.top) / box.height) * 2.8 - 1.4);
    return Number.isFinite(x) && Number.isFinite(y) ? clampPt([x, y]) : null;
  };
  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    const q = toWorld(e);
    if (!q) return;
    const targets: Pt[] = [...h, p];
    let best = -1;
    let bd = 0.15;
    targets.forEach((t, k) => {
      if (k === 4 && !punctured) return;
      const d = Math.hypot(t[0] - q[0], t[1] - q[1]);
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    if (best >= 0) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDrag(best);
    }
  };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag === null || e.buttons === 0) return;
    const q = toWorld(e);
    if (!q) return;
    setPreset('');
    if (drag === 4) setP(q);
    else setH((old) => old.map((x, k) => (k === drag ? q : x)) as Handles);
  };

  const line = (g: Pt[]) => g.map((q) => `${q[0]},${-q[1]}`).join(' ');

  let callout: string;
  if (!punctured) callout = 'In the plane, the straight segment from γ₀(t) to γ₁(t) never leaves the plane, so sliding along it deforms one path into the other. Any two paths with the same ends are homotopic.';
  else if (blocked) callout = 'One of the paths runs through the puncture, which is not part of the space. Drag a handle or the puncture to separate them.';
  else if (w !== 0) callout = `The loop γ₀ then γ₁ backwards winds ${w === null ? '' : Math.abs(w)} time${Math.abs(w ?? 0) === 1 ? '' : 's'} round the puncture, so no deformation at all, straight or curved, can take one path to the other without crossing the hole. ${check.hits ? 'The straight-line attempt hits it at the rose segment.' : ''}`;
  else if (check.hits)
    callout = `The straight-line homotopy hits the puncture (the rose segment, at t = ${check.t.toFixed(2)}). But the loop γ₀ then γ₁ backwards winds 0 times round it, so the paths are homotopic: some curved deformation goes round the hole. Straight lines are just one way to deform.`;
  else callout = 'The swept segments miss the puncture, so the straight-line homotopy works here too: the paths are homotopic in the punctured plane.';

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_14rem]">
        <div className="p-3">
          <svg
            ref={svgRef}
            viewBox="-1.4 -1.4 2.8 2.8"
            width="100%"
            style={{ maxWidth: 420, display: 'block', margin: '0 auto', touchAction: 'none' }}
            role="img"
            aria-label="Two paths from A to B, the segments of the straight-line homotopy between them, and a puncture. Drag the handles or the puncture."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={() => setDrag(null)}
          >
            <rect x={-1.4} y={-1.4} width={2.8} height={2.8} fill={INK.background} rx={0.04} />
            {g0.map((q, k) =>
              k % 4 === 0 ? <line key={k} x1={q[0]} y1={-q[1]} x2={g1[k][0]} y2={-g1[k][1]} stroke={INK.space} strokeOpacity={0.22} strokeWidth={0.008} /> : null,
            )}
            {punctured && check.hits && (
              <line x1={g0[hitIdx][0]} y1={-g0[hitIdx][1]} x2={g1[hitIdx][0]} y2={-g1[hitIdx][1]} stroke={INK.closed} strokeWidth={0.02} />
            )}
            <polyline points={line(g0)} fill="none" stroke={INK.path} strokeWidth={0.025} />
            <polyline points={line(g1)} fill="none" stroke={INK.image} strokeWidth={0.025} />
            <polyline points={line(gs)} fill="none" stroke={passed ? INK.closed : INK.space} strokeWidth={0.03} strokeDasharray={s > 0 && s < 1 ? '0.06 0.03' : undefined} />
            {[0, 1, 2, 3].map((k) => {
              const from = k < 2 ? (k === 0 ? A : B) : k === 2 ? A : B;
              return <line key={`hl${k}`} x1={from[0]} y1={-from[1]} x2={h[k][0]} y2={-h[k][1]} stroke={k < 2 ? INK.path : INK.image} strokeOpacity={0.35} strokeWidth={0.008} />;
            })}
            {h.map((q, k) => (
              <circle key={k} cx={q[0]} cy={-q[1]} r={0.045} fill={INK.background} stroke={k < 2 ? INK.path : INK.image} strokeWidth={0.015} className="cursor-grab" />
            ))}
            <circle cx={A[0]} cy={-A[1]} r={0.04} fill={INK.text} />
            <circle cx={B[0]} cy={-B[1]} r={0.04} fill={INK.text} />
            <text x={A[0] - 0.12} y={-A[1] + 0.12} fontSize={0.1} fill={INK.dim}>A</text>
            <text x={B[0] + 0.05} y={-B[1] + 0.12} fontSize={0.1} fill={INK.dim}>B</text>
            {punctured && <circle cx={p[0]} cy={-p[1]} r={0.05} fill={INK.background} stroke={INK.closed} strokeWidth={0.02} className="cursor-grab" />}
          </svg>
        </div>
        <div className="grid grid-cols-3 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={s.toFixed(2)} label="s, from γ₀ (sky) to γ₁ (amber)" />
          <DemoStat value={punctured ? (w === null ? '—' : w) : '—'} label="Winding of γ₀γ₁⁻¹ round the hole" tone="purple" />
          <DemoStat value={!punctured ? 'misses' : check.hits ? 'hits' : 'misses'} label="Straight-line homotopy and the hole" alarming={punctured && check.hits} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Example"
          options={PRESETS.map(({ value, label }) => ({ value, label }))}
          value={preset}
          onValueChange={(v) => {
            const pr = PRESETS.find((x) => x.value === v)!;
            setPreset(v);
            setH(pr.h);
            setP(pr.p);
            setPunctured(true);
            setS(0);
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[12rem] flex-1" label="Homotopy parameter s" value={Math.round(s * 100)} displayValue={s.toFixed(2)} min={0} max={100} onValueChange={(v) => setS(v / 100)} />
          <ToggleButton pressed={punctured} onPressedChange={setPunctured}>
            {punctured ? 'Puncture on' : 'Puncture off'}
          </ToggleButton>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>H(t, s) = (1 − s)·γ₀(t) + s·γ₁(t). The faint violet segments are the tracks along which each point slides. Drag the round handles to reshape the paths and the rose ring to move the puncture.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
