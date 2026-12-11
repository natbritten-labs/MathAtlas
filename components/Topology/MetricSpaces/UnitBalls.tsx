'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type MetricId, type P2, ballPieces, metricById, padicBall, padicDistance } from '@/lib/topology/metrics';
import { MathText } from '@/components/shared/MathText';
import { INK } from '../shared/palette';
import { BallPieces, PlaneGrid, SIZE, clickPoint, toScreen } from './BallView';

/**
 * Balls of the plane's metrics, drawn from the library's exact description of each ball, and balls
 * of the p-adic distance on the integers, where every point of a ball is its centre.
 */

type View = MetricId | 'padic';

const OPTIONS: { value: View; label: string }[] = [
  { value: 'euclidean', label: 'Euclidean' },
  { value: 'taxicab', label: 'Taxicab' },
  { value: 'max', label: 'Maximum' },
  { value: 'lp', label: 'ℓᵖ' },
  { value: 'british-rail', label: 'British Rail' },
  { value: 'sncf', label: 'SNCF' },
  { value: 'discrete', label: 'Discrete' },
  { value: 'padic', label: 'p-adic integers' },
];

const P_MAX_SLIDER = 10;
const pOf = (slider: number) => (slider >= P_MAX_SLIDER ? Infinity : slider);

const DESCRIPTION: Record<MetricId, string> = {
  euclidean: 'Straight-line distance, √((x₁ − x₂)² + (y₁ − y₂)²). Its balls are round discs.',
  taxicab: 'Distance along a grid of streets, |x₁ − x₂| + |y₁ − y₂|. Its balls are diamonds.',
  max: 'The larger of the two coordinate differences. Its balls are squares.',
  lp: 'The ℓᵖ distance, (|Δx|ᵖ + |Δy|ᵖ)^(1/p). p = 1 is taxicab, p = 2 Euclidean, and p → ∞ the maximum.',
  'british-rail': 'Every journey goes through the hub, as on a railway centred on London: d(x, y) = |x| + |y| for x ≠ y.',
  sncf: 'Journeys go direct when both places lie on one line through the hub, as on a railway centred on Paris, and through the hub otherwise.',
  discrete: 'Every two different points are at distance 1.',
  squared: '',
};

function PlaneBalls({ id }: { id: MetricId }) {
  const [centre, setCentre] = useState<P2>([0.8, 0.5]);
  const [r, setR] = useState(0.6);
  const [pSlider, setP] = useState(3);
  const p = pOf(pSlider);
  const pieces = useMemo(() => ballPieces(id, centre, r, p), [id, centre, r, p]);
  const [cx, cy] = toScreen(centre);
  const toHub = Math.hypot(centre[0], centre[1]);
  const m = metricById(id);
  const isRail = id === 'british-rail' || id === 'sncf';

  return (
    <>
      <div className="grid gap-0 md:grid-cols-[1fr_15rem]">
        <div className="p-2" style={{ background: INK.background }}>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" style={{ maxHeight: 380 }} className="cursor-crosshair" onClick={(e) => { const q = clickPoint(e); if (q) setCentre(q); }} role="img" aria-label={`The ${m.label} ball of radius ${r.toFixed(2)} about (${centre[0]}, ${centre[1]}). Click to move the centre.`}>
            <PlaneGrid showHub={isRail} />
            <BallPieces pieces={pieces} colour={INK.space} />
            <circle cx={cx} cy={cy} r={4.5} fill={INK.highlight} />
          </svg>
        </div>
        <div className="space-y-3 p-4">
          <p className="text-xs text-muted-foreground">
            <MathText>{DESCRIPTION[id]}</MathText>
          </p>
          <DemoStat value={`(${centre[0].toFixed(2)}, ${centre[1].toFixed(2)})`} label="Centre (click to move)" />
          {isRail && <DemoStat value={toHub.toFixed(2)} label="Centre’s distance to the hub" />}
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Radius" value={r} min={0.05} max={2.5} step={0.05} displayValue={r.toFixed(2)} onValueChange={setR} />
          {id === 'lp' && <LabeledSlider label="p" value={pSlider} min={0.3} max={P_MAX_SLIDER} step={0.1} displayValue={Number.isFinite(p) ? p.toFixed(1) : '∞'} onValueChange={setP} />}
        </div>
        <DemoCallout tone={id === 'lp' && p < 1 ? 'rose' : undefined}>
          {id === 'lp' && p < 1 ? (
            <>
              With p = {p.toFixed(1)} below 1 the ball is no longer convex: its sides cave in. That is the sign that this is not a metric at all, since the triangle
              inequality fails; the tester below finds a failing triangle.
            </>
          ) : id === 'lp' ? (
            <>
              p = {Number.isFinite(p) ? p.toFixed(1) : '∞'}. As p rises from 1 the diamond swells through the disc (p = 2) towards the square. Every one of these balls
              contains a smaller copy of every other, which is why they all give the plane the same open sets.
            </>
          ) : id === 'british-rail' ? (
            r <= toHub ? (
              <>The radius is less than the centre’s distance to the hub, so the train cannot even reach the hub: the ball is the centre alone. Every point but the hub is isolated.</>
            ) : (
              <>
                With radius {r.toFixed(2)} you can reach the hub with {(r - toHub).toFixed(2)} to spare, so the ball is the centre plus a disc of that radius around the hub,
                two pieces far apart.
              </>
            )
          ) : id === 'sncf' ? (
            <>
              The ball is a segment along the line through the hub{r > toHub ? `, plus a disc of radius ${(r - toHub).toFixed(2)} around the hub` : ''}. However small the
              radius, it never contains a disc around the centre (unless the centre is the hub), so the SNCF metric has more open sets than the Euclidean one.
            </>
          ) : id === 'discrete' ? (
            r > 1 ? <>Radius above 1: the ball is the whole plane.</> : <>Radius at most 1: the ball is the single point. Every set is open in the discrete metric.</>
          ) : (
            <>Click to move the centre: in a normed space every ball is a translate of the unit ball, scaled.</>
          )}
        </DemoCallout>
      </DemoControls>
    </>
  );
}

const PRIMES = [2, 3, 5];
const COLS = 10;

function PadicBalls() {
  const [p, setP] = useState(2);
  const [centre, setCentre] = useState(5);
  const [k, setK] = useState(2);
  const n = p === 5 ? 50 : 60;
  const c = Math.min(centre, n - 1);
  // The closed ball of radius p^(−k): integers m with p^k dividing m − c.
  const radius = p ** -k;
  const ball = useMemo(() => new Set(padicBall(c, radius * (1 + 1e-9), p, n)), [c, radius, p, n]);

  return (
    <>
      <div className="p-3" style={{ background: INK.background }}>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}>
          {Array.from({ length: n }, (_, m) => {
            const inBall = ball.has(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => setCentre(m)}
                aria-label={`${m}${inBall ? ', in the ball' : ''}`}
                className="rounded py-1 font-mono text-xs"
                style={{
                  background: m === c ? INK.highlight : inBall ? 'rgba(167, 139, 250, 0.35)' : INK.panel,
                  color: m === c ? INK.background : inBall ? INK.text : INK.muted,
                }}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Prime" options={PRIMES.map((q) => ({ value: q, label: `p = ${q}` }))} value={p} onValueChange={setP} />
        </div>
        <LabeledSlider label="Radius" value={k} min={0} max={5} step={1} displayValue={`${p}^−${k} = ${radius < 0.001 ? radius.toExponential(1) : Number(radius.toFixed(4))}`} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={c} label="Centre (click a number)" />
          <DemoStat value={ball.size} label={`Integers below ${n} in the ball`} />
          <DemoStat value={padicDistance(c, c + p ** k, p).toString()} label={`Distance from ${c} to ${c + p ** k}`} />
        </div>
        <DemoCallout>
          Two integers are p-adically close when their difference is divisible by a high power of p. The ball of radius {p}<sup>−{k}</sup> around {c} is every integer leaving
          remainder {((c % p ** k) + p ** k) % p ** k} on division by {p ** k}. Click any violet number to make it the centre: the ball does not move. In this metric every
          point of a ball is a centre, and two balls are either nested or disjoint.
        </DemoCallout>
      </DemoControls>
    </>
  );
}

export function UnitBalls() {
  const [view, setView] = useState<View>('euclidean');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup aria-label="Metric" options={OPTIONS} value={view} onValueChange={setView} />
      </div>
      {view === 'padic' ? <PadicBalls /> : <PlaneBalls key={view} id={view} />}
      <div className="px-4 pb-4">
        <DemoNote>
          {view === 'padic'
            ? 'The p-adic distance is |a − b|ₚ = p^−v, where pᵛ is the largest power of p dividing a − b. It satisfies a strong form of the triangle inequality: d(x, z) ≤ max(d(x, y), d(y, z)).'
            : 'Balls are open: the dashed edge is not included. The hub (orange square) is the origin. The shapes come from the formula for each metric, not from sampling.'}
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
