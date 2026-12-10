'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fitCurves } from '@/lib/knots/curves';
import { seeded } from '@/lib/knots/examples';
import type { Vec3 } from '@/lib/knots/project';
import { type KnotClass, classifyCurve, gaussianPolygon } from '@/lib/knots/randomKnots';
import { knotsTo10 } from '@/lib/knots/table';
import { KnotViewer3D } from '../shared/KnotViewer3D';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * A simulation: random closed polygons of a given number of edges, each projected, simplified and
 * identified. The share that is knotted grows with length, and the knots that turn up are mostly the
 * simplest ones. Click a bar segment to see an example.
 */

const LENGTHS = [6, 12, 25, 50, 75, 100, 150, 200] as const;
type Len = (typeof LENGTHS)[number];
const BATCH = 60;

type Bucket = 'unknot' | '3_1' | '4_1' | '5_x' | 'other' | 'undecided';
const BUCKETS: Bucket[] = ['unknot', '3_1', '4_1', '5_x', 'other', 'undecided'];
const BUCKET_COLOUR: Record<Bucket, string> = { unknot: '#475569', '3_1': '#22d3ee', '4_1': '#fbbf24', '5_x': '#fb7185', other: '#34d399', undecided: '#a78bfa' };
const BUCKET_LABEL: Record<Bucket, React.ReactNode> = {
  unknot: 'unknot',
  '3_1': <Knot name="3_1" />,
  '4_1': <Knot name="4_1" />,
  '5_x': (
    <>
      <Knot name="5_1" /> or <Knot name="5_2" />
    </>
  ),
  other: 'other knots',
  undecided: 'undecided',
};

function bucketOf(c: KnotClass): Bucket {
  if (c.kind === 'unknot') return 'unknot';
  if (c.kind === 'undecided') return 'undecided';
  if (c.name === '3_1' || c.name === '4_1') return c.name;
  if (c.name === '5_1' || c.name === '5_2') return '5_x';
  return 'other';
}

interface Stats {
  counts: Record<Bucket, number>;
  examples: Partial<Record<Bucket, { curve: Vec3[]; name: string | null }>>;
  done: number;
}
const empty = (): Stats => ({ counts: { unknot: 0, '3_1': 0, '4_1': 0, '5_x': 0, other: 0, undecided: 0 }, examples: {}, done: 0 });

export function RandomLoops() {
  const [target, setTarget] = useState(BATCH);
  const [stats, setStats] = useState<Record<number, Stats>>(() => Object.fromEntries(LENGTHS.map((n) => [n, empty()])));
  const [len, setLen] = useState<Len>(100);
  const [show, setShow] = useState<Bucket | null>(null);
  const table = useMemo(() => knotsTo10(), []);

  // Work through the lengths a few samples at a time so the page stays responsive.
  useEffect(() => {
    const next = LENGTHS.find((n) => stats[n].done < target);
    if (next === undefined) return;
    const t = window.setTimeout(() => {
      setStats((all) => {
        const s = all[next];
        const counts = { ...s.counts };
        const examples = { ...s.examples };
        const per = next >= 150 ? 1 : next >= 75 ? 3 : 15;
        let done = s.done;
        for (let k = 0; k < per && done < target; k++, done++) {
          const curve = gaussianPolygon(next, seeded(100003 * next + done + 1));
          const c = classifyCurve(curve, table);
          const b = bucketOf(c);
          counts[b]++;
          if (!examples[b]) examples[b] = { curve, name: c.kind === 'knot' ? c.name : null };
        }
        return { ...all, [next]: { counts, examples, done } };
      });
    }, 0);
    return () => window.clearTimeout(t);
  }, [stats, target, table]);

  const frac = (s: Stats) => {
    const decided = s.done - s.counts.undecided;
    return decided ? (s.done - s.counts.unknot - s.counts.undecided) / decided : 0;
  };
  const cur = stats[len];
  const busy = LENGTHS.some((n) => stats[n].done < target);
  const pick = show && cur.examples[show] ? show : (BUCKETS.find((b) => b !== 'unknot' && cur.examples[b]) ?? 'unknot');
  const example = cur.examples[pick];
  const curves = useMemo(() => (example ? fitCurves([example.curve]) : null), [example]);

  const W = 340, H = 182, L = 34, B = 36;
  const xs = (i: number) => L + (i / (LENGTHS.length - 1)) * (W - L - 10);
  const ys = (p: number) => H - B - p * (H - B - 24);

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <div className="space-y-3 p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Share of random closed polygons that are knotted, against the number of edges">
            {[0, 0.25, 0.5].map((p) => (
              <g key={p}>
                <line x1={L} x2={W - 10} y1={ys(p * 2)} y2={ys(p * 2)} stroke={INK.grid} />
                <text x={L - 4} y={ys(p * 2) + 3} fontSize={9} fill={INK.dim} textAnchor="end">
                  {Math.round(p * 200)}%
                </text>
              </g>
            ))}
            {LENGTHS.map((n, i) => {
              const s = stats[n];
              if (!s.done) return null;
              const p = frac(s);
              const se = Math.sqrt((p * (1 - p)) / Math.max(1, s.done - s.counts.undecided));
              return (
                <g key={n} onClick={() => setLen(n)} style={{ cursor: 'pointer' }}>
                  <line x1={xs(i)} x2={xs(i)} y1={ys(Math.min(1, p + 2 * se))} y2={ys(Math.max(0, p - 2 * se))} stroke={INK.data} strokeWidth={1.2} />
                  <circle cx={xs(i)} cy={ys(p)} r={n === len ? 5 : 3.5} fill={n === len ? INK.knot : INK.data} />
                </g>
              );
            })}
            {LENGTHS.map((n, i) => (
              <text key={n} x={xs(i)} y={H - B + 13} fontSize={9} fill={INK.dim} textAnchor="middle">
                {n}
              </text>
            ))}
            <text x={(L + W - 10) / 2} y={H - 4} fontSize={9} fill={INK.dim} textAnchor="middle">
              edges in each loop
            </text>
            <text x={L + 4} y={12} fontSize={9} fill={INK.dim}>
              knotted (bars: ±2 standard errors)
            </text>
          </svg>
          <div>
            <div className="mb-1 text-xs text-muted-foreground">
              {cur.done} polygons with {len} edges (click a colour to see one):
            </div>
            <div className="flex h-6 w-full gap-px overflow-hidden rounded">
              {BUCKETS.filter((b) => cur.counts[b]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setShow(b)}
                  className="h-full"
                  style={{ width: `${(100 * cur.counts[b]) / Math.max(1, cur.done)}%`, background: BUCKET_COLOUR[b], opacity: pick === b ? 1 : 0.6 }}
                  aria-label={`${b}: ${cur.counts[b]} of ${cur.done}`}
                  title={`${cur.counts[b]} of ${cur.done}`}
                />
              ))}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
              {BUCKETS.map((b) => (
                <span key={b}>
                  <span style={{ color: BUCKET_COLOUR[b] }}>■</span> {BUCKET_LABEL[b]} {cur.counts[b]}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div>
          {curves ? (
            <KnotViewer3D curves={curves} relax draggable height={300} tube={0.06} beads={Math.min(260, 2 * len + 40)} ariaLabel="One of the random polygons, relaxing as a tube" />
          ) : (
            <div className="flex h-[300px] items-center justify-center text-xs text-muted-foreground">Sampling…</div>
          )}
          <div className="px-3 pb-2 text-center text-xs text-muted-foreground">
            Example: {pick === 'unknot' ? 'an unknot' : example?.name ? <Knot name={example.name} /> : pick === 'undecided' ? 'undecided' : 'a knot not named by the table'}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 pb-3">
        <DemoStat value={`${Math.round(100 * frac(cur))}%`} label={`Knotted at ${len} edges`} tone="cyan" />
        <DemoStat value={cur.counts['3_1']} label="Trefoils" />
        <DemoStat value={LENGTHS.reduce((s, n) => s + stats[n].done, 0)} label={busy ? 'Polygons so far' : 'Polygons identified'} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Edges</span>
          <OptionGroup aria-label="Number of edges" options={LENGTHS.map((n) => ({ value: n, label: String(n) }))} value={len} onValueChange={(n) => (setLen(n), setShow(null))} />
          <ActionButton onClick={() => setTarget((t) => t + BATCH)} disabled={busy || target >= 6 * BATCH}>
            {busy ? 'Sampling…' : `${BATCH} more of each`}
          </ActionButton>
        </div>
        <DemoCallout>
          {cur.done < 10 ? (
            <>Sampling random polygons with {len} edges…</>
          ) : len <= 6 ? (
            <>
              With {len} edges almost nothing is knotted. A polygon needs at least six straight edges to make a trefoil, and even then it has to be arranged just
              right.
            </>
          ) : (
            <>
              {Math.round(100 * frac(cur))}% of these {len}-edge loops are knotted
              {cur.counts['3_1'] ? <>, and the commonest knot is the trefoil ({cur.counts['3_1']} of them)</> : null}. The longer the loop, the more likely a knot:
              Frisch and Wasserman, and Delbrück, predicted around 1961–62 that long ring molecules are almost always knotted, and Sumners and Whittington proved
              it for polygons on a lattice in 1988.{' '}
              {cur.counts.undecided ? `${cur.counts.undecided} were too tangled to identify quickly and are left undecided.` : null}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          A simulation, not measured data: each loop is a Gaussian random polygon (normally distributed steps, shifted to close up), the same loops every time. It
          is projected, simplified by Reidemeister moves and identified by its Jones polynomial (V(t) = 1 is a proof of the unknot up to 24 crossings) and, for
          names, the KnotInfo table (Livingston and Moore). Real DNA is stiff and charged, so its knotting rates differ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
