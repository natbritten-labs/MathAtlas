'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { alkaneCounts, allSkeletons, drawSkeleton, treeName, type Skeleton } from '@/lib/combinatorics/polya';
import { full, show } from '@/lib/combinatorics/exact';
import { DemoCallout, INK, Stage, Words, count, pressable } from '../shared/kit';
import { useTween } from '../shared/useTween';

const LISTED = 9;
const MOST = 14;
const REACH = 80;
const chain = (n: number): Skeleton => Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);
const KNOWN: [string, number, Skeleton][] = [
  ['methane', 1, []],
  ['ethane', 2, chain(2)],
  ['propane', 3, chain(3)],
  ['butane', 4, chain(4)],
  ['isobutane', 4, [[0, 1], [1, 2], [1, 3]]],
  ['pentane', 5, chain(5)],
  ['isopentane', 5, [...chain(4), [1, 4]]],
  ['neopentane', 5, [[0, 1], [0, 2], [0, 3], [0, 4]]],
  ['hexane', 6, chain(6)],
  ['2-methylpentane', 6, [...chain(5), [1, 5]]],
  ['3-methylpentane', 6, [...chain(5), [2, 5]]],
  ['2,2-dimethylbutane', 6, [...chain(4), [1, 4], [1, 5]]],
  ['2,3-dimethylbutane', 6, [...chain(4), [1, 4], [2, 5]]],
  ['heptane', 7, chain(7)],
  ['octane', 8, chain(8)],
  ['isooctane', 8, [...chain(5), [1, 5], [1, 6], [3, 7]]],
  ['nonane', 9, chain(9)],
  ['decane', 10, chain(10)],
];
const NAMES = new Map(KNOWN.map(([name, n, bonds]) => [treeName(n, bonds), name]));
const ISOOCTANE = KNOWN.find(([name]) => name === 'isooctane')![2];
const COUNTS = alkaneCounts(REACH);

const fit = (at: readonly (readonly [number, number])[], x: number, y: number, w: number, h: number, most: number) => {
  const [xs, ys] = [at.map((p) => p[0]), at.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(most, w / Math.max(0.01, x1 - x0), h / Math.max(0.01, y1 - y0));
  return { k, points: at.map((p): [number, number] => [x + (p[0] - (x0 + x1) / 2) * k, y + (p[1] - (y0 + y1) / 2) * k]) };
};
/** Directions for the hydrogens: always into the widest gap that is left. */
function gaps(angles: number[], extra: number): number[] {
  const all = [...angles];
  const out: number[] = [];
  for (let i = 0; i < extra; i++) {
    all.sort((a, b) => a - b);
    let best = [-Math.PI / 2, 0];
    all.forEach((a, j) => {
      const next = j + 1 < all.length ? all[j + 1] : all[0] + 2 * Math.PI;
      // Share a gap evenly when it has to take all the rest.
      const share = all.length === 1 ? (next - a) / (extra - i + 1) : (next - a) / 2;
      if (next - a > best[1] + 1e-6) best = [a + share, next - a];
    });
    const angle = all.length ? best[0] : -Math.PI / 2;
    const turned = Math.atan2(Math.sin(angle), Math.cos(angle));
    out.push(turned);
    all.push(turned);
  }
  return out;
}

/** Carbon skeletons built atom by atom; however a molecule is drawn, the collection knows which one it is. */
export function CarbonSkeletons() {
  const [bonds, setBonds] = useState<Skeleton>([...chain(4), [1, 4]]);
  const [tool, setTool] = useState<'add' | 'take'>('add');
  const [found, setFound] = useState<ReadonlySet<string>>(() => new Set([treeName(5, [...chain(4), [1, 4]])]));
  const [all, setAll] = useState(false);
  const [far, setFar] = useState(20);
  const n = bonds.length + 1;
  const name = treeName(n, bonds);
  const places = useMemo(() => drawSkeleton(n, bonds), [n, bonds]);
  const flat = useTween(places.flat(), 0.6);
  const now = places.map((_, i): [number, number] => [flat[2 * i], flat[2 * i + 1]]);
  const family = useMemo(() => (n <= LISTED ? allSkeletons(n).map((b) => ({ bonds: b, name: treeName(n, b), at: drawSkeleton(n, b) })) : []), [n]);
  const got = family.filter((f) => found.has(f.name)).length;
  const degree = Array.from({ length: n }, (_, i) => bonds.filter((b) => b.includes(i)).length);
  const known = NAMES.get(name);

  const put = (next: Skeleton) => {
    setBonds(next);
    setFound((f) => new Set(f).add(treeName(next.length + 1, next)));
  };
  const tap = (i: number) => {
    if (tool === 'add') {
      if (degree[i] < 4 && n < MOST) put([...bonds, [i, n]]);
    } else if (degree[i] <= 1 && n > 1) {
      const rename = (v: number) => (v > i ? v - 1 : v);
      put(bonds.filter((b) => !b.includes(i)).map(([a, b]) => [rename(a), rename(b)]));
    }
  };
  const ratio = Number((COUNTS[far] * BigInt(10000)) / COUNTS[far - 1]) / 10000;
  return (
    <DemoFrame>
      <Stage height={(w) => (w < 500 ? 330 : 380)} label={`A molecule with ${n} carbon atoms and ${2 * n + 2} hydrogen atoms${known ? `: ${known}` : ''}`}>
        {(w, h) => {
          const { k, points } = fit(now, w / 2, h / 2 + 8, w - 110, h - 130, 112);
          const r = Math.min(19, k * 0.3);
          return (
            <>
              {bonds.map(([a, b], i) => <line key={i} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]} stroke={INK.exact} strokeWidth={5} />)}
              {points.map(([x, y], i) => {
                const angles = bonds.filter((b) => b.includes(i)).map(([a, b]) => {
                  const o = points[a === i ? b : a];
                  return Math.atan2(o[1] - y, o[0] - x);
                });
                const can = tool === 'add' ? degree[i] < 4 && n < MOST : degree[i] <= 1 && n > 1;
                return (
                  <g key={i}>
                    {gaps(angles, 4 - degree[i]).map((a, j) => (
                      <g key={j}>
                        <line x1={x} y1={y} x2={x + Math.cos(a) * r * 1.75} y2={y + Math.sin(a) * r * 1.75} stroke={INK.muted} strokeWidth={2} />
                        <circle cx={x + Math.cos(a) * r * 1.85} cy={y + Math.sin(a) * r * 1.85} r={r * 0.32} fill={INK.dim} />
                      </g>
                    ))}
                    <g {...pressable(`Carbon ${i + 1}, with ${degree[i]} carbon neighbours. ${tool === 'add' ? 'Attach another carbon.' : 'Take it away.'}`, () => tap(i))} opacity={can ? 1 : 0.55}>
                      <circle cx={x} cy={y} r={Math.max(22, r)} fill="transparent" />
                      <circle cx={x} cy={y} r={r} fill={INK.main} stroke={can && tool === 'take' ? INK.warn : INK.background} strokeWidth={2.5} />
                      <text x={x} y={y} fontSize={Math.max(11, r)} fontWeight={700} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{can ? (tool === 'add' ? '+' : '−') : 'C'}</text>
                    </g>
                  </g>
                );
              })}
              <Words x={14} y={18} anchor="start" size={15} bold>{`C_{${n}}H_{${2 * n + 2}}${known ? `, ${known}` : ''}`}</Words>
            </>
          );
        }}
      </Stage>
      {n <= LISTED && (
        <Stage height={(w) => 34 + Math.ceil(family.length / Math.floor((w - 16) / 74)) * 60} label={`Molecules with ${n} carbon atoms: ${got} of ${family.length} found`}>
          {(w) => {
            const columns = Math.floor((w - 16) / 74);
            return (
              <>
                <Words x={14} y={16} anchor="start" size={12} colour={INK.dim}>{`skeletons with ${n} carbon ${n === 1 ? 'atom' : 'atoms'}: ${got} of ${family.length} found`}</Words>
                {family.map((f, i) => {
                  const [x, y] = [8 + ((i % columns) + 0.5) * 74, 30 + (Math.floor(i / columns) + 0.5) * 60];
                  const open = all || found.has(f.name);
                  if (!open) return <g key={f.name}><rect x={x - 33} y={y - 26} width={66} height={52} rx={6} fill="none" stroke={INK.grid} strokeDasharray="4 4" /><Words x={x} y={y} size={14} colour={INK.dim}>?</Words></g>;
                  const { points } = fit(f.at, x, y, 50, 36, 14);
                  return (
                    <g key={f.name} {...pressable(`Take ${NAMES.get(f.name) ?? `skeleton ${i + 1}`}`, () => put(f.bonds), { pressed: f.name === name })}>
                      <rect x={x - 33} y={y - 26} width={66} height={52} rx={6} fill={INK.panel} stroke={f.name === name ? INK.point : INK.muted} strokeWidth={f.name === name ? 2.5 : 1} />
                      {f.bonds.map(([a, b], j) => <line key={j} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]} stroke={INK.exact} strokeWidth={2} />)}
                      {points.map((p, j) => <circle key={j} cx={p[0]} cy={p[1]} r={3} fill={INK.main} />)}
                    </g>
                  );
                })}
              </>
            );
          }}
        </Stage>
      )}
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Tapping an atom" value={tool} onValueChange={setTool} options={[{ value: 'add', label: 'Attach a carbon' }, { value: 'take', label: 'Take one away' }]} />
          <ActionButton onClick={() => put(chain(n))}>Straighten into a chain</ActionButton>
          <ActionButton onClick={() => put(ISOOCTANE)}>The octane that scores 100</ActionButton>
          {n <= LISTED && <ActionButton onClick={() => setAll(!all)}>{all ? 'Only what I found' : 'Show them all'}</ActionButton>}
        </div>
        <LabeledSlider label="Count skeletons with this many carbon atoms" min={2} max={REACH} value={far} onValueChange={setFar} />
        <div className="grid gap-3 sm:grid-cols-2">
          <DemoStat value={show(COUNTS[far], 14)} label={`skeletons with ${far} carbon atoms, by Pólya’s method`} />
          <DemoStat value={ratio.toFixed(3)} label={`times as many as with ${far - 1}`} tone="cyan" />
        </div>
        <DemoCallout>
          {known === 'isooctane'
            ? 'This is 2,2,4-trimethylpentane. It burns so evenly in an engine that it was given the octane number 100, while the straight chain of seven carbons was given 0.'
            : n > LISTED
              ? `There are ${full(COUNTS[n])} skeletons with ${n} carbon atoms, too many to lay out here. ${n === MOST ? 'This picture stops at 14 atoms; the slider goes on.' : ''}`
              : got === family.length
                ? `You have found all ${family.length === 1 ? 'there is: one' : count(family.length)} with ${n} carbon ${n === 1 ? 'atom' : 'atoms'}. Pólya’s formula gives ${full(COUNTS[n])} as well.`
                : `Carbon has four bonds, so an atom takes at most four neighbours. A different drawing is not a different molecule: only what is joined to what counts. ${family.length - got} more to find with ${n} atoms.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
