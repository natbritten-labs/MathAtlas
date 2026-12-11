'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type MetricId, type P2, type Triangle, metricById, searchViolation, triangleOf } from '@/lib/topology/metrics';
import { INK } from '../shared/palette';
import { PlaneGrid, SIZE, clickPoint, toScreen } from './BallView';

/**
 * The triangle inequality d(x, z) ≤ d(x, y) + d(y, z), tested. The reader moves the middle point
 * y by clicking; the search looks for the worst triangle it can find for the chosen distance.
 */

const CHOICES: { value: MetricId; label: string }[] = [
  { value: 'euclidean', label: 'Euclidean' },
  { value: 'taxicab', label: 'Taxicab' },
  { value: 'lp', label: 'ℓᵖ' },
  { value: 'british-rail', label: 'British Rail' },
  { value: 'sncf', label: 'SNCF' },
  { value: 'discrete', label: 'Discrete' },
  { value: 'squared', label: 'Squared distance' },
];

export function TriangleTester() {
  const [id, setId] = useState<MetricId>('squared');
  const [p, setP] = useState(0.5);
  const [x, setX] = useState<P2>([-1, -0.5]);
  const [z, setZ] = useState<P2>([1, 0.5]);
  const [y, setY] = useState<P2>([0, 0]);
  const [seed, setSeed] = useState(0);
  const m = metricById(id);
  const t: Triangle = triangleOf(m, p, x, y, z);
  const found = useMemo(() => (seed > 0 ? searchViolation(m, p, seed) : null), [m, p, seed]);
  const fails = t.excess > 1e-12;
  const fmt = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : '∞');
  const dxy = m.d(x, y, p);
  const dyz = m.d(y, z, p);
  const dxz = m.d(x, z, p);
  const isMetric = m.isMetric(p);

  const useFound = () => {
    if (!found) return;
    setX(found.x);
    setY(found.y);
    setZ(found.z);
  };

  const [sx, sy] = toScreen(x);
  const [mx, my] = toScreen(y);
  const [ex, ey] = toScreen(z);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_15rem]">
        <div className="p-2" style={{ background: INK.background }}>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width="100%" style={{ maxHeight: 360 }} className="cursor-crosshair" onClick={(e) => { const q = clickPoint(e); if (q) setY(q); }} role="img" aria-label={`Points x, y and z. Direct distance ${fmt(dxz)}, via y ${fmt(dxy + dyz)}. Click to move y.`}>
            <PlaneGrid showHub={id === 'british-rail' || id === 'sncf'} />
            <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={fails ? INK.closed : INK.open} strokeWidth={3} />
            <polyline points={`${sx},${sy} ${mx},${my} ${ex},${ey}`} fill="none" stroke={INK.path} strokeWidth={2} strokeDasharray="6 4" />
            {[
              [sx, sy, 'x'],
              [mx, my, 'y'],
              [ex, ey, 'z'],
            ].map(([a, b, label]) => (
              <g key={label as string}>
                <circle cx={a as number} cy={b as number} r={5} fill={label === 'y' ? INK.highlight : INK.space} />
                <text x={(a as number) + 8} y={(b as number) - 8} fontSize={12} fill={INK.text}>
                  {label}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <div className="space-y-3 p-4">
          <DemoStat value={fmt(dxz)} label="d(x, z), direct (solid)" tone={fails ? 'rose' : 'emerald'} />
          <DemoStat value={`${fmt(dxy)} + ${fmt(dyz)}`} label="d(x, y) + d(y, z), via y (dashed)" tone="cyan" />
          <DemoStat value={fails ? 'broken' : 'holds'} label="Triangle inequality here" alarming={fails} />
          {found && <DemoStat value={found.excess > 1e-12 ? `×${found.ratio.toFixed(3)}` : 'none'} label="Worst detour found: direct ÷ via" alarming={found.excess > 1e-12} />}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Distance" options={CHOICES} value={id} onValueChange={(v) => { setId(v); setSeed(0); }} />
        {id === 'lp' && <LabeledSlider label="p" value={p} min={0.3} max={4} step={0.05} displayValue={p.toFixed(2)} onValueChange={(v) => { setP(v); setSeed(0); }} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
            Search for a violation
          </ActionButton>
          <ActionButton onClick={useFound} disabled={!found || found.excess <= 1e-12}>
            Show the worst triangle found
          </ActionButton>
        </div>
        <DemoCallout tone={fails ? 'rose' : undefined}>
          {fails ? (
            <>
              Going via y is shorter than going direct: {fmt(dxy + dyz)} &lt; {fmt(dxz)}. A distance like that is not a metric, and its “balls” do not behave: a point
              can be close to y, and y close to z, with the point far from z.{' '}
              {id === 'squared' ? (
                'Squaring rewards short hops: halving a step quarters its cost.'
              ) : id === 'lp' ? (
                <>
                  For p below 1 the worst ratio is 2<sup>1/p − 1</sup> = {(2 ** (1 / p - 1)).toFixed(3)}, along two sides of a square.
                </>
              ) : (
                ''
              )}
            </>
          ) : found && found.excess <= 1e-12 ? (
            <>
              The search tried 3000 random triangles and refined the worst, and found no violation: for {m.label}
              {id === 'lp' ? ` with p = ${p.toFixed(2)}` : ''} the detour via y is never shorter. {isMetric ? 'It is a metric, and that can be proved.' : ''}
            </>
          ) : found ? (
            <>The search found a violating triangle: show it to see the shortcut.</>
          ) : (
            <>
              Click to move y. A metric must satisfy d(x, z) ≤ d(x, y) + d(y, z) for every three points: no detour is a shortcut. {isMetric ? 'This one does; try to break it.' : 'This one does not; can you find where?'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The search is numerical: random triples in the square [−1, 1]², a few structured ones, then a random local search on the worst. It can find violations but cannot
          prove there are none; for the true metrics that is a theorem.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
