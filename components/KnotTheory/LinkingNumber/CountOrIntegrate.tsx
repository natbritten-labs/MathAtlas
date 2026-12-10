'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fitCurves, hopfLink, torusCurve, whiteheadLink } from '@/lib/knots/curves';
import { type Drawing, type Vec2, normalise } from '@/lib/knots/layout';
import { crossingsBetween, isTrusted, runningGauss, trustedProjection } from '@/lib/knots/linking';
import { type Projection, type Rotation, type Vec3, projectCurves } from '@/lib/knots/project';
import { chainCurves, makeChain } from '@/lib/knots/relax';
import { cameraRotation } from '@/lib/knots/views';
import { DiagramView } from '../shared/DiagramView';
import { KnotViewer3D, type KnotViewerHandle } from '../shared/KnotViewer3D';
import { INK, STRAND } from '../shared/palette';
import { minus, signed } from '../shared/format';

/**
 * One link, two numbers. Turn it and the diagram changes, but half the signed count of the crossings
 * between the loops stays put, and it always equals Gauss's integral over the curves in space. The
 * slider runs the integral along the cyan loop, beside the count of crossings where cyan is on top.
 */

const LINKS = {
  hopf: { label: 'Hopf link', make: () => hopfLink() },
  mirror: { label: 'Mirror Hopf', make: () => hopfLink().map((c) => c.map(([x, y, z]) => [x, y, -z] as Vec3)) },
  twice: { label: 'Wound twice', make: () => torusCurve(2, 4, 220) },
  thrice: { label: 'Three times', make: () => torusCurve(2, 6, 260) },
  whitehead: { label: 'Whitehead link', make: () => whiteheadLink() },
} as const;
type LinkId = keyof typeof LINKS;

const BEADS: Record<LinkId, number> = { hopf: 140, mirror: 140, twice: 180, thrice: 220, whitehead: 300 };

function prepare(id: LinkId) {
  const curves = fitCurves(LINKS[id].make(), 2.4);
  // The viewer resamples to beads; integrate over exactly those points so fractions line up with the drawing.
  const beads = chainCurves(makeChain(curves, BEADS[id]));
  return { curves, beads, running: runningGauss(beads[0], beads[1]) };
}

const fmt = (x: number, dp = 3) => minus((Math.abs(x) < 0.5 * 10 ** -dp ? 0 : x).toFixed(dp));

export function CountOrIntegrate() {
  const [id, setId] = useState<LinkId>('hopf');
  const [data, setData] = useState(() => prepare('hopf'));
  const [projection, setProjection] = useState<Projection>(() => trustedProjection(data.beads, START_VIEW));
  const [seen, setSeen] = useState<Set<number>>(() => new Set([crossingsBetween(projection, 0, 1).length]));
  const [f, setF] = useState(1);
  const viewer = useRef<KnotViewerHandle>(null);
  useEffect(() => {
    viewer.current?.setView(START.yaw, START.pitch);
  }, [id]);

  const choose = (next: LinkId) => {
    const d = prepare(next);
    const p = trustedProjection(d.beads, START_VIEW);
    setId(next);
    setData(d);
    setProjection(p);
    setSeen(new Set([crossingsBetween(p, 0, 1).length]));
  };

  const onChange = (cv: Vec3[][], view: Rotation) => {
    try {
      const p = projectCurves(cv, view);
      if (!isTrusted(p)) return; // strands on top of each other in this view: keep the last diagram
      setProjection(p);
      const n = crossingsBetween(p, 0, 1).length;
      setSeen((s) => (s.has(n) ? s : new Set([...s, n])));
    } catch {
      // Keep the last diagram.
    }
  };

  const between = useMemo(() => crossingsBetween(projection, 0, 1), [projection]);
  const half = between.reduce((s, c) => s + c.sign, 0) / 2;
  const cyanOver = between.filter((c) => c.iOver);
  const total = data.running[data.running.length - 1];
  const steps = data.running.length - 1;
  const k = Math.round(f * steps);
  const partialIntegral = data.running[k];
  const partialCount = cyanOver.filter((c) => c.along * steps <= k).reduce((s, c) => s + c.sign, 0);
  const drawing = useMemo(() => normalise(projection.drawing), [projection]);
  const lk = Math.round(total);
  const minSeen = Math.min(...seen), maxSeen = Math.max(...seen);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <KnotViewer3D
          ref={viewer}
          curves={data.curves}
          beads={BEADS[id]}
          draggable={false}
          height={340}
          onChange={onChange}
          ariaLabel={`${LINKS[id].label} in 3D, cyan and amber loops. Drag to turn it; the diagram beside it is what the camera sees.`}
        />
        <div className="p-2">
          <DiagramView
            drawing={drawing}
            raw
            height={324}
            arrows
            pieceColour={(piece) => STRAND[piece.comp % STRAND.length]}
            overlay={overlay(drawing, between, k / steps)}
            ariaLabel={`The diagram from the current view: ${between.length} crossings between the loops, signed sum ${signed(2 * half)}.`}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <DemoStat value={between.length} label="Crossings between the loops, this view" />
        <DemoStat value={signed(2 * half)} label="Their signed sum" tone={half > 0 ? 'emerald' : half < 0 ? 'rose' : undefined} />
        <DemoStat value={signed(half)} label="Half of it: linking number" tone="cyan" />
        <DemoStat value={fmt(total, 4)} label="Gauss integral over the curves" tone="amber" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Link" options={(Object.keys(LINKS) as LinkId[]).map((v) => ({ value: v, label: LINKS[v].label }))} value={id} onValueChange={choose} />
        <LabeledSlider
          label="Integrate along the cyan loop"
          value={f}
          min={0}
          max={1}
          step={0.005}
          displayValue={`${Math.round(f * 100)}%`}
          onValueChange={setF}
        />
        <RunningChart running={data.running} cyanOver={cyanOver} f={k / steps} />
        <DemoCallout>
          {k < steps ? (
            <>
              Over the first {Math.round(f * 100)}% of the cyan loop the integral has reached {fmt(partialIntegral)}, and the crossings passed where cyan lies on
              top of amber (ringed in yellow) add up to {signed(partialCount)}. Neither has to be a whole number, or agree with the other, until the loop is
              finished.
            </>
          ) : maxSeen > minSeen ? (
            <>
              You have seen between {minSeen} and {maxSeen} crossings between the loops, yet half their signed sum is always {signed(half)}, and Gauss’s integral
              comes to {fmt(total, 4)}: the linking number is {signed(lk)}. Counting only the crossings where cyan is on top gives {signed(cyanOver.reduce((s, c) => s + c.sign, 0))}{' '}
              too.
            </>
          ) : (
            <>
              This view shows {between.length} crossing{between.length === 1 ? '' : 's'} between the cyan and amber loops, signed sum {signed(2 * half)}, so the
              linking number is {signed(half)}. The integral, computed from the curves in space with no diagram at all, gives {fmt(total, 4)}. Drag the link to
              change the view{id === 'whitehead' ? '; for the Whitehead link both stay at 0, although the loops cannot be pulled apart' : ''}.
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** The starting camera: off every coordinate plane, so no strands line up. */
const START = { yaw: 0.45, pitch: 0.35 };
const START_VIEW: Rotation = cameraRotation(START.yaw, START.pitch);

/** Signs of the crossings between the loops, the stretch of cyan already integrated, and the cyan-over crossings passed. */
function overlay(drawing: Drawing, between: ReturnType<typeof crossingsBetween>, f: number) {
  return function LinkOverlay(toScreen: (p: Vec2) => Vec2) {
    const cyan = drawing.strands[0] ?? [];
    const upto = cyan.slice(0, Math.max(1, Math.round(f * cyan.length)) + 1).map(toScreen);
    return (
      <g pointerEvents="none">
        {f < 1 && upto.length > 1 && (
          <polyline points={upto.map((p) => p.join(',')).join(' ')} fill="none" stroke={INK.highlight} strokeWidth={7} strokeOpacity={0.28} strokeLinecap="round" />
        )}
        {between.map((c) => {
          const [x, y] = toScreen(drawing.crossings[c.index].p);
          const colour = c.sign === 1 ? INK.positive : INK.negative;
          const dx = x - 150, dy = y - 150;
          const l = Math.hypot(dx, dy) || 1;
          const lx = x + (15 * (dx || 1)) / l, ly = y + (15 * (dy || -1)) / l;
          return (
            <g key={c.index}>
              {c.iOver && c.along <= f && <circle cx={x} cy={y} r={10} fill="none" stroke={INK.highlight} strokeWidth={2} />}
              <circle cx={lx} cy={ly} r={7.5} fill={INK.background} stroke={colour} strokeWidth={1.4} />
              <text x={lx} y={ly + 4.2} textAnchor="middle" fontSize={12} fontWeight={800} fill={colour}>
                {c.sign === 1 ? '+' : '−'}
              </text>
            </g>
          );
        })}
      </g>
    );
  };
}

/** The integral so far (amber curve) and the cyan-over count so far (cyan steps), against how far round the cyan loop. */
function RunningChart({ running, cyanOver, f }: { running: number[]; cyanOver: { along: number; sign: 1 | -1 }[]; f: number }) {
  const W = 600, H = 130, L = 34, R = 10, T = 10, B = 22;
  const steps = running.length - 1;
  const sorted = [...cyanOver].sort((a, b) => a.along - b.along);
  let acc = 0;
  const stepPts: [number, number][] = [[0, 0]];
  for (const c of sorted) {
    stepPts.push([c.along, acc]);
    acc += c.sign;
    stepPts.push([c.along, acc]);
  }
  stepPts.push([1, acc]);
  const vals = [...running, ...stepPts.map((p) => p[1])];
  const lo = Math.min(0, Math.floor(Math.min(...vals))), hi = Math.max(0, Math.ceil(Math.max(...vals)));
  const span = hi - lo || 1;
  const X = (u: number) => L + u * (W - L - R);
  const Y = (v: number) => T + ((hi - v) / span) * (H - T - B);
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const amberPath = running.map((v, i) => `${i ? 'L' : 'M'}${X(i / steps).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  const cyanPath = stepPts.map(([u, v], i) => `${i ? 'L' : 'M'}${X(u).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="The integral so far and the count so far, against the fraction of the cyan loop covered. Both end at the linking number.">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke={INK.grid} />
          <text x={L - 6} y={Y(t) + 4} textAnchor="end" fontSize={11} fill={INK.muted}>
            {minus(t)}
          </text>
        </g>
      ))}
      <text x={L} y={H - 5} fontSize={11} fill={INK.muted}>
        start of the cyan loop
      </text>
      <text x={W - R} y={H - 5} textAnchor="end" fontSize={11} fill={INK.muted}>
        all the way round
      </text>
      <path d={cyanPath} fill="none" stroke={STRAND[0]} strokeWidth={2} strokeOpacity={0.85} />
      <path d={amberPath} fill="none" stroke={STRAND[1]} strokeWidth={2.4} />
      <line x1={X(f)} x2={X(f)} y1={T} y2={H - B} stroke={INK.highlight} strokeWidth={1.5} strokeDasharray="4 3" />
    </svg>
  );
}
