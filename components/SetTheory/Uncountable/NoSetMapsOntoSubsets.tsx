'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { allSubsets, formatSet, fullMask, has, members, type Mask } from '@/lib/set-theory/finite';
import { cantorWitnesses, diagonalSet, hitBy } from '@/lib/set-theory/diagonal';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useSteps } from './useSteps';

/**
 * Demo 2, "No set maps onto its subsets": Cantor's theorem for a finite set A = {a, …} of 1 to 5
 * elements. The reader chooses f(x) ⊆ A for each x with a grid of toggles (row x, column y: is
 * y ∈ f(x)?). The picture shows A above its power set, one pill per subset grouped by size, with an
 * arrow from each x to f(x). D = {x ∈ A : x ∉ f(x)} is the diagonal of the grid with every entry
 * flipped; Step walks through the elements deciding each one, and D's pill is never hit by an arrow.
 */

const NAMES = ['a', 'b', 'c', 'd', 'e'];
const VIEW_W = 400;
const TOP = 58;
const ROW_H = 36;
const PER_ROW = 5;

function compact(m: Mask): string {
  const xs = members(m);
  return xs.length === 0 ? '∅' : `{${xs.map((x) => NAMES[x]).join(',')}}`;
}

function randomF(n: number, seed: number): Mask[] {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => randomInt(rng, 1 << n));
}

type Preset = 'random' | 'singletons' | 'empty' | 'others';

function presetF(p: Preset, n: number, seed: number): Mask[] {
  if (p === 'random') return randomF(n, seed);
  if (p === 'singletons') return Array.from({ length: n }, (_, x) => 1 << x);
  if (p === 'empty') return new Array(n).fill(0);
  return Array.from({ length: n }, (_, x) => fullMask(n) & ~(1 << x));
}

interface Pill {
  mask: Mask;
  x: number;
  y: number;
  w: number;
}

function layout(n: number): { pills: Map<Mask, Pill>; height: number } {
  const pills = new Map<Mask, Pill>();
  const bySize: Mask[][] = Array.from({ length: n + 1 }, () => []);
  for (const m of allSubsets(n)) bySize[members(m).length].push(m);
  let row = 0;
  for (const level of bySize) {
    for (let start = 0; start < level.length; start += PER_ROW) {
      const chunk = level.slice(start, start + PER_ROW);
      const w = Math.min(110, (VIEW_W - 16) / chunk.length - 8);
      const span = chunk.length * (w + 8) - 8;
      chunk.forEach((m, i) => {
        pills.set(m, { mask: m, x: (VIEW_W - span) / 2 + i * (w + 8), y: TOP + 40 + row * ROW_H, w });
      });
      row++;
    }
  }
  return { pills, height: TOP + 40 + row * ROW_H + 6 };
}

export function NoSetMapsOntoSubsets() {
  const [setup, setSetup] = useState<{ n: number; preset: Preset; seed: number }>({ n: 3, preset: 'random', seed: 31 });
  return (
    <DemoFrame>
      <div className="space-y-3 border-b p-3">
        <OptionGroup
          aria-label="Number of elements in A"
          options={[1, 2, 3, 4, 5].map((k) => ({ value: k, label: `|A| = ${k}` }))}
          value={setup.n}
          onValueChange={(k) => setSetup((s) => ({ ...s, n: k, seed: freshSeed() }))}
        />
      </div>
      <CantorPanel key={setup.n} n={setup.n} initialPreset={setup.preset} seed={setup.seed} onPreset={(p) => setSetup((s) => ({ ...s, preset: p }))} />
    </DemoFrame>
  );
}

/** Everything that depends on the size of A; remounted when the size changes. */
function CantorPanel({ n, initialPreset, seed, onPreset }: { n: number; initialPreset: Preset; seed: number; onPreset: (p: Preset) => void }) {
  const [preset, setPreset] = useState<Preset>(initialPreset);
  const [f, setF] = useState<Mask[]>(() => presetF(initialPreset, n, seed));
  const [picked, setPicked] = useState(0);
  const [aimed, setAimed] = useState<{ x: number; old: Mask } | null>(null);
  // Steps 1 … n decide one element each; step n + 1 shows the finished D.
  const walk = useSteps(n + 1, 1.5);

  const d = useMemo(() => diagonalSet(f), [f]);
  const witnesses = useMemo(() => cantorWitnesses(f), [f]);
  const image = useMemo(() => new Set(f), [f]);
  const { pills, height } = useMemo(() => layout(n), [n]);
  const decided = Math.min(walk.step, n);
  const partialD = d & ((1 << decided) - 1);
  const complete = decided === n;
  const current = walk.step >= 1 && walk.step <= n ? walk.step - 1 : null;

  const choose = (p: Preset) => {
    setPreset(p);
    onPreset(p);
    setF(presetF(p, n, freshSeed()));
    setAimed(null);
    walk.finish();
  };

  const toggle = (x: number, y: number) => {
    setF((old) => old.map((fx, i) => (i === x ? fx ^ (1 << y) : fx)));
    setAimed(null);
    setPicked(x);
  };

  const aim = () => {
    setAimed({ x: picked, old: d });
    setF((old) => old.map((fx, i) => (i === picked ? d : fx)));
  };

  const domX = (x: number) => VIEW_W / 2 + (x - (n - 1) / 2) * Math.min(70, (VIEW_W - 40) / n);
  const domY = 24;

  const callout = (() => {
    if (aimed) {
      const nm = NAMES[aimed.x];
      return `You aimed ${nm} at D = ${formatSet(aimed.old, NAMES)}. But D asks about ${nm} itself: ${nm} was ${has(aimed.old, aimed.x) ? 'in' : 'not in'} the old D, so now ${nm} ${
        has(aimed.old, aimed.x) ? '∈' : '∉'
      } f(${nm}), and D changes its mind about ${nm}. The new D is ${formatSet(d, NAMES)}, missed again.`;
    }
    if (current !== null) {
      const w = witnesses[current];
      const nm = NAMES[current];
      return `Is ${nm} ∈ f(${nm}) = ${formatSet(f[current], NAMES)}? ${w.inImage ? `Yes, so ${nm} ∉ D` : `No, so ${nm} ∈ D`}. Whatever else D holds, it disagrees with f(${nm}) about ${nm}, so D ≠ f(${nm}).`;
    }
    if (decided === 0) return 'Press Play or Step to decide, one element at a time, whether it belongs to D.';
    return `D = {x ∈ A : x ∉ f(x)} = ${formatSet(d, NAMES)}. It differs from every f(x) at x itself, so no arrow reaches it: f is not onto the power set.`;
  })();

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <OptionGroup
          aria-label="Choose f"
          options={[
            { value: 'random', label: 'Random f' },
            { value: 'singletons', label: 'f(x) = {x}' },
            { value: 'empty', label: 'f(x) = ∅' },
            { value: 'others', label: 'f(x) = A ∖ {x}' },
          ]}
          value={preset}
          onValueChange={choose}
        />
        {preset === 'random' && <ActionButton onClick={() => choose('random')}>New random f</ActionButton>}
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        {/* The grid of toggles */}
        <div className="overflow-x-auto p-3">
          <table className="mx-auto border-separate" style={{ borderSpacing: 4 }}>
            <thead>
              <tr>
                <th className="text-left text-xs font-normal text-muted-foreground">is y ∈ f(x)?</th>
                {NAMES.slice(0, n).map((y) => (
                  <th key={y} className="w-9 text-center font-mono text-sm" style={{ color: INK.a }}>
                    {y}
                  </th>
                ))}
                <th className="pl-2 text-left text-xs font-normal text-muted-foreground">f(x)</th>
              </tr>
            </thead>
            <tbody>
              {f.map((fx, x) => (
                <tr key={x}>
                  <th className="pr-2 text-right font-mono text-sm font-normal">
                    <button
                      type="button"
                      onClick={() => setPicked(x)}
                      aria-pressed={picked === x}
                      aria-label={`Pick ${NAMES[x]} to aim at D`}
                      className="rounded px-1.5"
                      style={{ color: INK.a, outline: picked === x ? `2px solid ${INK.handle}` : undefined }}
                    >
                      f({NAMES[x]})
                    </button>
                  </th>
                  {NAMES.slice(0, n).map((y, j) => {
                    const on = has(fx, j);
                    const diag = j === x;
                    return (
                      <td key={y}>
                        <button
                          type="button"
                          onClick={() => toggle(x, j)}
                          aria-pressed={on}
                          aria-label={`${y} ${on ? 'is' : 'is not'} in f(${NAMES[x]}). Press to change.`}
                          className="h-9 w-9 rounded-md font-mono text-sm"
                          style={{
                            background: on ? INK.resultSoft : 'rgba(100, 116, 139, 0.12)',
                            color: on ? INK.text : INK.dim,
                            border: `2px solid ${diag ? (current === x ? INK.diagonal : 'rgba(250, 204, 21, 0.55)') : 'transparent'}`,
                          }}
                        >
                          {on ? '∈' : '∉'}
                        </button>
                      </td>
                    );
                  })}
                  <td className="whitespace-nowrap pl-2 font-mono text-xs">{formatSet(fx, NAMES)}</td>
                </tr>
              ))}
              <tr>
                <th className="pr-2 pt-2 text-right font-mono text-sm font-bold" style={{ color: INK.diagonal }}>
                  D
                </th>
                {NAMES.slice(0, n).map((y, j) => {
                  const known = j < decided;
                  return (
                    <td key={y} className="pt-2">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-md font-mono text-sm"
                        style={{
                          background: known && has(d, j) ? INK.diagonalSoft : 'transparent',
                          border: `2px ${known ? 'solid' : 'dashed'} ${INK.diagonal}`,
                          color: INK.diagonal,
                        }}
                        aria-label={known ? `${y} ${has(d, j) ? 'is' : 'is not'} in D` : `${y}: not decided yet`}
                      >
                        {known ? (has(d, j) ? '∈' : '∉') : '?'}
                      </div>
                    </td>
                  );
                })}
                <td className="whitespace-nowrap pl-2 pt-2 font-mono text-xs" style={{ color: INK.diagonal }}>
                  {complete ? formatSet(d, NAMES) : `${formatSet(partialD, NAMES)} so far`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* The picture: A above its power set */}
        <div style={{ background: INK.background }}>
          <svg viewBox={`0 0 ${VIEW_W} ${height}`} className="block w-full" role="img" aria-label={`A = ${formatSet(fullMask(n), NAMES)} above its ${1 << n} subsets, with an arrow from each x to f(x). D = ${formatSet(d, NAMES)} is ${hitBy(f, d) ? 'hit' : 'not hit by any arrow'}.`}>
            <text x={8} y={domY + 4} fontSize={11} fill={INK.a}>
              A
            </text>
            <text x={8} y={TOP + 26} fontSize={11} fill={INK.b}>
              P(A): {1 << n} subsets
            </text>
            {f.map((fx, x) => {
              const p = pills.get(fx)!;
              const sx = domX(x);
              const sy = domY + 12;
              const tx = p.x + p.w / 2;
              const ty = p.y;
              const isNow = current === x;
              return (
                <path
                  key={x}
                  d={`M ${sx} ${sy} C ${sx} ${(sy + ty) / 2}, ${tx} ${(sy + ty) / 2 - 10}, ${tx} ${ty - 3}`}
                  fill="none"
                  stroke={isNow ? INK.result : INK.arrow}
                  strokeOpacity={isNow ? 1 : 0.55}
                  strokeWidth={isNow ? 2.5 : 1.3}
                  markerEnd={isNow ? 'url(#cantor-head-now)' : 'url(#cantor-head)'}
                />
              );
            })}
            <defs>
              <marker id="cantor-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={INK.arrow} opacity={0.7} />
              </marker>
              <marker id="cantor-head-now" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={INK.result} />
              </marker>
            </defs>
            {Array.from(pills.values()).map((p) => {
              const isD = complete && p.mask === d;
              const hit = image.has(p.mask);
              const isTarget = current !== null && f[current] === p.mask;
              return (
                <g key={p.mask}>
                  <rect
                    x={p.x}
                    y={p.y}
                    width={p.w}
                    height={24}
                    rx={12}
                    fill={isD ? INK.diagonalSoft : hit ? INK.resultSoft : 'rgba(100, 116, 139, 0.10)'}
                    stroke={isD ? INK.diagonal : isTarget ? INK.result : hit ? INK.result : INK.missed}
                    strokeOpacity={isD || hit || isTarget ? 1 : 0.45}
                    strokeWidth={isD ? 2.5 : isTarget ? 2.5 : 1.2}
                    strokeDasharray={isD || hit ? undefined : '3 3'}
                  />
                  <text x={p.x + p.w / 2} y={p.y + 16} textAnchor="middle" fontSize={n >= 5 ? 10 : 11} fontFamily="ui-monospace, monospace" fill={isD ? INK.diagonal : hit ? INK.text : INK.dim}>
                    {compact(p.mask)}
                  </text>
                </g>
              );
            })}
            {f.map((_, x) => {
              const inD = x < decided && has(d, x);
              return (
                <g
                  key={x}
                  role="button"
                  tabIndex={0}
                  aria-label={`${NAMES[x]}: f(${NAMES[x]}) = ${formatSet(f[x], NAMES)}. Press to pick it.`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setPicked(x)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPicked(x);
                    }
                  }}
                >
                  <circle cx={domX(x)} cy={domY} r={13} fill={INK.aSoft} stroke={picked === x ? INK.handle : INK.a} strokeWidth={picked === x ? 3 : 1.5} />
                  {inD && <circle cx={domX(x)} cy={domY} r={17} fill="none" stroke={INK.diagonal} strokeWidth={1.5} />}
                  <text x={domX(x)} y={domY + 4.5} textAnchor="middle" fontSize={13} fill={INK.text} pointerEvents="none">
                    {NAMES[x]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <DemoControls>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset}>
          <ActionButton onClick={aim} disabled={!complete}>
            Aim {NAMES[picked]} at D
          </ActionButton>
        </SimButtons>
        <DemoCallout tone={aimed ? 'rose' : 'amber'}>{callout}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label="elements in A" />
          <DemoStat value={1 << n} label="subsets in P(A), 2ⁿ" />
          <DemoStat value={image.size} label="subsets some arrow hits" />
          <DemoStat value={complete ? (hitBy(f, d) ? 'hit' : 'missed') : '—'} label="D, checked against every arrow" tone={complete ? 'emerald' : undefined} />
        </div>
        <Legend>
          <Key colour={INK.diagonal}>the diagonal of the grid, and D</Key>
          <Key colour={INK.result}>subsets an arrow reaches</Key>
          <Key colour={INK.missed} dashed>
            subsets no arrow reaches
          </Key>
          <Key colour={INK.handle}>the element you picked</Key>
        </Legend>
        <DemoNote>
          Tap a cell to put y in f(x) or take it out. D is the diagonal of the grid with every answer reversed, the same move as the first demo. With n elements and
          2ⁿ subsets, most subsets are missed simply by counting; D is missed for a reason that does not count anything, so it works just as well when A is
          infinite.
        </DemoNote>
      </DemoControls>
    </>
  );
}
