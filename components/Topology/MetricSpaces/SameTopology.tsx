'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type MetricId, type P2, ballPieces, innerRadius, metricById } from '@/lib/topology/metrics';
import { INK } from '../shared/palette';
import { BallPieces, PlaneGrid, SIZE, clickPoint, toScreen } from './BallView';

/**
 * Do two metrics give the same open sets? Around a point x, the largest d₂-ball inside the
 * d₁-ball of radius r, and the other way round, computed for the chosen r and a ladder of
 * shrinking radii. Same topology exactly when such balls always exist.
 */

const CHOICES: { value: MetricId; label: string }[] = [
  { value: 'euclidean', label: 'Euclidean' },
  { value: 'taxicab', label: 'Taxicab' },
  { value: 'max', label: 'Maximum' },
  { value: 'british-rail', label: 'British Rail' },
  { value: 'sncf', label: 'SNCF' },
  { value: 'discrete', label: 'Discrete' },
];

const LADDER = [1, 0.3, 0.1, 0.03, 0.01];
/** Metrics from norms: any two of them have the same open sets at every point. */
const NORMS = new Set<MetricId>(['euclidean', 'taxicab', 'max']);
const isRail = (id: MetricId) => id === 'british-rail' || id === 'sncf';
const P = 2;

function Panel({ outer, inner, x, r, s, title, onPick }: { outer: MetricId; inner: MetricId; x: P2; r: number; s: number; title: string; onPick: (p: P2) => void }) {
  const outerPieces = ballPieces(outer, x, r, P);
  const innerPieces = Number.isFinite(s) && s > 0 ? ballPieces(inner, x, s, P) : [];
  const [cx, cy] = toScreen(x);
  return (
    <figure className="space-y-1">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" style={{ background: INK.background, maxHeight: 300 }} className="cursor-crosshair rounded" role="img" aria-label={`${title}. Click to move the point.`} onClick={(e) => { const q = clickPoint(e); if (q) onPick(q); }}>
        <PlaneGrid showHub={[outer, inner].some((id) => id === 'british-rail' || id === 'sncf')} />
        <BallPieces pieces={outerPieces} colour={INK.space} opacity={0.22} />
        <BallPieces pieces={innerPieces} colour={INK.image} opacity={0.45} />
        <circle cx={cx} cy={cy} r={4} fill={INK.highlight} />
      </svg>
      <figcaption className="text-xs text-muted-foreground">{title}</figcaption>
    </figure>
  );
}

function fmt(v: number): string {
  if (!Number.isFinite(v)) return 'all';
  if (v === 0) return 'none';
  return v.toFixed(3);
}

export function SameTopology() {
  const [a, setA] = useState<MetricId>('euclidean');
  const [b, setB] = useState<MetricId>('max');
  const [x, setX] = useState<P2>([0.75, 0.5]);
  const [r, setR] = useState(0.6);
  const m1 = metricById(a);
  const m2 = metricById(b);
  const s12 = useMemo(() => innerRadius(m1, m2, P, x, r), [m1, m2, x, r]);
  const s21 = useMemo(() => innerRadius(m2, m1, P, x, r), [m1, m2, x, r]);
  const ladder = useMemo(() => LADDER.map((rr) => ({ r: rr, s12: innerRadius(m1, m2, P, x, rr), s21: innerRadius(m2, m1, P, x, rr) })), [m1, m2, x]);
  const fails12 = ladder.some((row) => row.s12 === 0);
  const fails21 = ladder.some((row) => row.s21 === 0);
  const atHub = x[0] === 0 && x[1] === 0;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2">
        <Panel outer={a} inner={b} x={x} r={r} s={s12} onPick={setX} title={`${m1.label} ball of radius ${r.toFixed(2)} (violet), largest ${m2.label} ball inside (amber): ${fmt(s12)}`} />
        <Panel outer={b} inner={a} x={x} r={r} s={s21} onPick={setX} title={`${m2.label} ball of radius ${r.toFixed(2)} (violet), largest ${m1.label} ball inside (amber): ${fmt(s21)}`} />
      </div>
      <DemoControls>
        <div className="grid gap-2 sm:grid-cols-2">
          <OptionGroup aria-label="First metric" options={CHOICES} value={a} onValueChange={setA} />
          <OptionGroup aria-label="Second metric" options={CHOICES} value={b} onValueChange={setB} />
        </div>
        <LabeledSlider label="Radius r" value={r} min={0.02} max={1.5} step={0.01} displayValue={r.toFixed(2)} onValueChange={setR} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[18rem] text-right font-mono text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="text-left font-normal">radius r</th>
                <th className="font-normal">{m2.label} ball inside {m1.label}</th>
                <th className="font-normal">{m1.label} ball inside {m2.label}</th>
              </tr>
            </thead>
            <tbody>
              {ladder.map((row) => (
                <tr key={row.r}>
                  <td className="text-left">{row.r}</td>
                  <td style={{ color: row.s12 === 0 ? INK.closed : undefined }}>{fmt(row.s12)}</td>
                  <td style={{ color: row.s21 === 0 ? INK.closed : undefined }}>{fmt(row.s21)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={fails12 || fails21 ? 'rose' : 'emerald'}>
          {a === b ? (
            <>Pick two different metrics.</>
          ) : !fails12 && !fails21 && atHub && (isRail(a) || isRail(b)) ? (
            <>
              At the hub the railway balls are round discs, so here every ball of each metric contains a ball of the other. That is not true elsewhere: move the
              point off the hub.
            </>
          ) : !fails12 && !fails21 && !NORMS.has(a) ? (
            <>
              Away from the hub, small balls of both metrics are just the point itself, so they agree here. At the hub they do not: British Rail balls there are discs
              and discrete ones are single points, so the discrete topology is strictly finer and the two are not equivalent.
            </>
          ) : !fails12 && !fails21 ? (
            <>
              At this point every {m1.label} ball contains a {m2.label} ball and the other way round, at every radius in the table, with the radius shrinking in proportion.
              So the two metrics have the same open sets here; for these metrics the same holds at every point, and they generate the same topology. Distances differ, open
              sets do not.
            </>
          ) : fails12 && fails21 ? (
            <>No ball of either fits inside a small ball of the other: neither topology contains the other. The two metrics see the plane quite differently.</>
          ) : fails12 ? (
            <>
              Small {m1.label} balls around this point contain no {m2.label} ball at all, so they are open sets for {m1.label} but not for {m2.label}. {m1.label} has more
              open sets: its topology is strictly finer, and the two are not equivalent.
            </>
          ) : (
            <>
              Small {m2.label} balls around this point contain no {m1.label} ball at all, so {m2.label} has open sets that {m1.label} lacks: its topology is strictly finer,
              and the two are not equivalent.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Click either picture to move the point. The inner radius is the least second-metric distance to a sampled point at first-metric distance r or more: 362
          directions from the point, 161 distances on a scale from 10⁻⁷ to 10, refined by bisection. “none” means the sampled value fell below 10⁻⁶ r, so no ball fits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
