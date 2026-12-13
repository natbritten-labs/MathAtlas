'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { binomial, pathAt, pathIndex, pathOfSubset } from '@/lib/proofs/doubleCounting';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Lattice paths of right (R) and up (U) steps. Each grid point is labelled with the number of
 * paths reaching it, which is Pascal's triangle turned on its side. Pascal mode splits the paths
 * to a corner by their last step; subset mode matches paths of n steps with subsets of
 * {1, …, n}, so all of them together number 2ⁿ.
 */

type Mode = 'pascal' | 'subsets';
const MAX_N = 12;
const VIEW = 300;
const PAD = 22;

export function LatticePaths() {
  const [mode, setMode] = useState<Mode>('pascal');
  const [n, setN] = useState(6);
  const [k, setK] = useState(3);
  const [index, setIndex] = useState(BigInt(7));
  const [subset, setSubset] = useState<number[]>([2, 3, 5]);
  const [seed, setSeed] = useState(1);

  const kk = Math.min(k, n);
  const total = binomial(n, kk);
  const path = mode === 'pascal' ? pathAt(n, kk, index) : pathOfSubset(n, subset);
  const ups = [...path].filter((c) => c === 'U').length;
  const rights = n - ups;
  const span = n;
  const cell = (VIEW - 2 * PAD) / Math.max(1, span);
  const gx = (x: number) => PAD + x * cell;
  const gy = (y: number) => VIEW - PAD - y * cell;
  const lastR = path.endsWith('R');
  const fromLeft = binomial(n - 1, kk);
  const fromBelow = binomial(n - 1, kk - 1);

  const pts: [number, number][] = [[0, 0]];
  for (const ch of path) {
    const [x, y] = pts[pts.length - 1];
    pts.push(ch === 'R' ? [x + 1, y] : [x, y + 1]);
  }
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${gx(x).toFixed(1)},${gy(y).toFixed(1)}`).join(' ');
  const pathColour = mode === 'pascal' ? (lastR ? INK.object : INK.second) : INK.object;

  const step = (delta: number) => setIndex((i) => (((i + BigInt(delta)) % total) + total) % total);
  const random = () => {
    const rand = seededRandom(seed);
    setSeed(seed + 1);
    if (mode === 'pascal') setIndex(BigInt(Math.floor(rand() * Number(total))));
    else setSubset(Array.from({ length: n }, (_, i) => i + 1).filter(() => rand() < 0.5));
  };
  const toggle = (e: number) => setSubset((s) => (s.includes(e) ? s.filter((x) => x !== e) : [...s, e].sort((a, b) => a - b)));

  const showLabel = (x: number, y: number) => (mode === 'pascal' ? x <= n - kk && y <= kk : x + y <= n);
  const endX = mode === 'pascal' ? n - kk : rights;
  const endY = mode === 'pascal' ? kk : ups;

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${VIEW} ${VIEW}`} width="100%" style={{ maxWidth: 400 }} role="img" aria-label={`The path ${path || 'with no steps'} on a grid.`}>
          {Array.from({ length: (span + 1) * (span + 1) }, (_, i) => {
            const x = i % (span + 1);
            const y = Math.floor(i / (span + 1));
            if (!showLabel(x, y)) return null;
            const count = binomial(x + y, y);
            const corner = x === endX && y === endY;
            const feeder = mode === 'pascal' && ((x === endX - 1 && y === endY) || (x === endX && y === endY - 1));
            return (
              <g key={i}>
                {x < span && showLabel(x + 1, y) && <line x1={gx(x)} y1={gy(y)} x2={gx(x + 1)} y2={gy(y)} stroke={INK.grid} />}
                {y < span && showLabel(x, y + 1) && <line x1={gx(x)} y1={gy(y)} x2={gx(x)} y2={gy(y + 1)} stroke={INK.grid} />}
                <circle cx={gx(x)} cy={gy(y)} r={corner ? 4.5 : 2.5} fill={corner ? INK.highlight : feeder ? (x === endX - 1 ? INK.object : INK.second) : INK.muted} />
                {n <= 8 && (
                  <text x={gx(x) + 4} y={gy(y) - 4} fontSize={n <= 6 ? 9 : 7} fill={corner ? INK.highlight : feeder ? (x === endX - 1 ? INK.object : INK.second) : INK.dim}>
                    {count.toString()}
                  </text>
                )}
              </g>
            );
          })}
          {n > 0 && <path d={d} fill="none" stroke={pathColour} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />}
          {mode === 'subsets' && n > 0 && <line x1={gx(n)} y1={gy(0)} x2={gx(0)} y2={gy(n)} stroke={INK.step} strokeDasharray="4 3" />}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Identity"
          options={[
            { value: 'pascal', label: 'Pascal: split by the last step' },
            { value: 'subsets', label: 'Row sum: paths and subsets' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Steps n"
            value={n}
            min={1}
            max={MAX_N}
            onValueChange={(v) => {
              setN(v);
              setSubset((s) => s.filter((e) => e <= v));
            }}
          />
          {mode === 'pascal' && <LabeledSlider label="Up-steps k" value={kk} min={0} max={n} onValueChange={setK} />}
        </div>
        {mode === 'subsets' && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Subset of 1 to n">
            {Array.from({ length: n }, (_, i) => i + 1).map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => toggle(e)}
                aria-pressed={subset.includes(e)}
                className="h-8 w-8 rounded-md border font-mono text-sm"
                style={{ background: subset.includes(e) ? INK.object : 'transparent', color: subset.includes(e) ? INK.background : undefined }}
              >
                {e}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {mode === 'pascal' && (
            <>
              <ActionButton onClick={() => step(-1)}>Previous path</ActionButton>
              <ActionButton primary onClick={() => step(1)}>
                Next path
              </ActionButton>
            </>
          )}
          <ActionButton onClick={random}>{mode === 'pascal' ? 'Random path' : 'Random subset'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {mode === 'pascal' ? (
            <>
              <DemoStat value={`${(pathIndex(path) + BigInt(1)).toString()} of ${total.toString()}`} label={`Path ${path || '(empty)'}`} />
              <DemoStat value={fromLeft.toString()} label="End with R: from the teal point" tone="teal" />
              <DemoStat value={fromBelow.toString()} label="End with U: from the amber point" tone="amber" />
            </>
          ) : (
            <>
              <DemoStat value={`{${subset.join(', ')}}`} label="Subset: the steps that go up" />
              <DemoStat value={binomial(n, ups).toString()} label={`Subsets of size ${ups}: paths ending at this point`} />
              <DemoStat value={(BigInt(2) ** BigInt(n)).toString()} label="All subsets = all paths of n steps = 2ⁿ" />
            </>
          )}
        </div>
        <DemoCallout tone="emerald">
          {mode === 'pascal' ? (
            <>
              {total.toString()} paths of {n} steps with {kk} up. Every one ends with R (from the teal point, {fromLeft.toString()} ways) or with U (from the amber point,{' '}
              {fromBelow.toString()} ways), never both, so C({n}, {kk}) = C({n - 1}, {kk}) + C({n - 1}, {kk === 0 ? '−1' : kk - 1}): {total.toString()} = {fromLeft.toString()} +{' '}
              {fromBelow.toString()}.{kk === 0 ? ` With no up-steps no path ends with U, so the second count is C(${n - 1}, −1) = 0.` : kk === n ? ` With every step up no path ends with R, so the first count is C(${n - 1}, ${n}) = 0.` : ''} This path ends with {lastR ? 'R, so it is one of the teal ones' : 'U, so it is one of the amber ones'}.
            </>
          ) : (
            <>
              The path goes up at steps {subset.length ? subset.join(', ') : 'none of 1 to ' + n} and right at the rest: every subset of {'{'}1, …, {n}
              {'}'} gives one path and every path one subset. Counting the paths by where they end on the dashed line gives C({n}, 0) + C({n}, 1) + ⋯ + C({n}, {n}); counting the
              subsets by a yes or no for each element gives 2<sup>{n}</sup>. Toggle the numbers to move the path.
            </>
          )}
        </DemoCallout>
        <DemoNote>Labels on the grid points count the paths from the bottom-left corner to each point; they are the entries of Pascal’s triangle, shown up to n = 8.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
