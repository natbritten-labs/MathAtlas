'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { LocalKakeyaSearch, PlaneKakeyaSearch, bukhChaoBound, dvirBound, planeMinimum } from '@/lib/kakeya/finite-field';
import { INK, disc, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped } from '../shared/format';
import { drawLayers, fieldLayout } from './fieldGrid';

/**
 * The smallest Kakeya sets in 𝔽_q² by exhaustive branch and bound (q ≤ 7), compared with the
 * published formula; and a local search in 𝔽_q³ whose result is only an upper bound.
 */

const PLANE_QS = [2, 3, 5, 7] as const;

interface PlaneRow {
  q: number;
  search: PlaneKakeyaSearch;
}

export function SmallestKakeya() {
  const [mode, setMode] = useState<'plane' | 'space'>('plane');
  const [q, setQ] = useState(5);
  const [q3, setQ3] = useState(3);
  const [, setTick] = useState(0);

  // Plane: all four searches, run one after another in small slices.
  const rows = useRef<PlaneRow[]>([]);
  if (!rows.current.length) rows.current = PLANE_QS.map((p) => ({ q: p, search: new PlaneKakeyaSearch(p) }));
  const [planeRunning, setPlaneRunning] = useState(true);
  useChunkedLoop(
    (budget) => {
      const row = rows.current.find((r) => !r.search.done);
      if (!row) {
        setPlaneRunning(false);
        return false;
      }
      row.search.step(budget);
      setTick((t) => (t + 1) % 1_000_000);
      return true;
    },
    planeRunning,
    { budgetMs: 10 }
  );

  // Space: a local search that runs while switched on.
  const local = useRef<LocalKakeyaSearch | null>(null);
  const [spaceRunning, setSpaceRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [seed, setSeed] = useState(1);
  if (!local.current || local.current.q !== q3) local.current = new LocalKakeyaSearch(q3, 3, seed);
  useEffect(() => setElapsed(0), [q3, seed]);
  useChunkedLoop(
    (budget) => {
      local.current?.step(budget);
      setElapsed((e) => e + budget);
      return true;
    },
    spaceRunning && mode === 'space',
    { budgetMs: 10 }
  );

  const row = rows.current.find((r) => r.q === q)!;
  const planePoints = row.search.done ? row.search.bestPoints() : [];
  const ls = local.current;
  const spacePoints = ls ? ls.bestPoints() : [];

  const ref = useCanvas(
    (ctx, width, height) => {
      const isPlane = mode === 'plane';
      const qq = isPlane ? q : q3;
      const L = fieldLayout(width, height, qq, isPlane ? 2 : 3);
      drawLayers(ctx, L);
      const set = new Set(isPlane ? planePoints : spacePoints);
      const r = Math.max(2, Math.min(9, L.step * 0.3));
      for (let p = 0; p < qq ** (isPlane ? 2 : 3); p++) {
        const [x, y] = L.centre(p);
        if (set.has(p)) disc(ctx, x, y, r, INK.field);
        else disc(ctx, x, y, Math.max(1.5, r * 0.4), INK.muted);
      }
    },
    [mode, q, q3, planePoints.length, row.search.done, spacePoints.length, ls?.best]
  );

  const allDone = rows.current.every((r) => r.search.done);

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label={mode === 'plane' ? `A smallest Kakeya set in F_${q}^2 found by exhaustive search` : `The smallest Kakeya set in F_${q3}^3 found so far by local search`}
        />
        {mode === 'plane' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">q</th>
                  <th className="py-1 pr-3 font-normal">search found</th>
                  <th className="py-1 pr-3 font-normal">published minimum</th>
                  <th className="py-1 pr-3 font-normal">Dvir’s bound</th>
                  <th className="py-1 font-normal">nodes searched</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {rows.current.map((r) => (
                  <tr key={r.q} className={r.q === q ? 'text-foreground' : 'text-muted-foreground'}>
                    <td className="py-1 pr-3">{r.q}</td>
                    <td className="py-1 pr-3">{r.search.done ? r.search.best : `${Math.round(100 * r.search.progress)}%`}</td>
                    <td className="py-1 pr-3" style={{ color: INK.data }}>
                      {planeMinimum(r.q)}
                    </td>
                    <td className="py-1 pr-3" style={{ color: INK.proved }}>
                      {dvirBound(r.q, 2)}
                    </td>
                    <td className="py-1">{grouped(r.search.nodes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={ls && Number.isFinite(ls.best) ? ls.best : '–'} label="smallest found (an upper bound)" tone="teal" />
            <DemoStat value={dvirBound(q3, 3)} label="Dvir’s lower bound C(q+2, 3)" tone="emerald" />
            <DemoStat value={bukhChaoBound(q3, 3).toFixed(2).replace(/\.00$/, '')} label="Bukh–Chao q³/4" tone="emerald" />
            <DemoStat value={ls ? grouped(ls.restarts) : '–'} label={`restarts, ${(elapsed / 1000).toFixed(1)} s`} />
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Search"
          options={[
            { value: 'plane', label: 'Plane F_q²: exact' },
            { value: 'space', label: 'Space F_q³: heuristic' },
          ]}
          value={mode}
          onValueChange={(v) => setMode(v as 'plane' | 'space')}
        />
        {mode === 'plane' ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Show q =</span>
            <OptionGroup aria-label="Field size" options={PLANE_QS.map((p) => ({ value: p, label: String(p) }))} value={q} onValueChange={(v) => setQ(v)} />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">q =</span>
            <OptionGroup
              aria-label="Field size"
              options={[
                { value: 3, label: '3' },
                { value: 5, label: '5' },
              ]}
              value={q3}
              onValueChange={(v) => {
                setQ3(v);
                local.current = null;
              }}
            />
            <ActionButton primary onClick={() => setSpaceRunning((r) => !r)}>
              {spaceRunning ? 'Pause' : 'Search'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                local.current = null;
                setSeed((s) => s + 1);
              }}
            >
              New start
            </ActionButton>
          </div>
        )}
        <Legend>
          <Key colour={INK.field}>points of the Kakeya set</Key>
          <Key colour={INK.data}>published minimum</Key>
          <Key colour={INK.proved}>proved lower bound</Key>
        </Legend>
        {mode === 'plane' ? (
          <PlaneCallout q={q} done={row.search.done} found={row.search.best} allDone={allDone} />
        ) : (
          <SpaceCallout q={q3} best={ls?.best ?? Infinity} running={spaceRunning} />
        )}
        <DemoNote>
          Plane search: one line per direction, q + 1 directions. A translation fixes the vertical line as x = 0 and the horizontal line as y = 0, and a scaling then
          fixes the slope-1 line as y = x or y = x + 1; the other q − 2 slopes are searched depth first, abandoning any branch whose union, plus the fewest new
          points some unchosen direction must still add, cannot beat the best set so far. Every candidate set is checked, so the minimum is exact. Space search:
          start from random lines, move one direction at a time to its best line until nothing improves, then restart; it finds genuine Kakeya sets, so its record
          is an upper bound for the minimum, not the minimum.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function PlaneCallout({ q, done, found, allDone }: { q: number; done: boolean; found: number; allDone: boolean }) {
  if (!done) return <DemoCallout>Searching every Kakeya set in 𝔽<sub>{q}</sub>², up to symmetry…</DemoCallout>;
  const formula = q % 2 === 0 ? 'q(q + 1)/2' : 'q(q + 1)/2 + (q − 1)/2';
  return (
    <DemoCallout tone={found === planeMinimum(q) ? 'emerald' : 'rose'}>
      The search proves that the smallest Kakeya set in 𝔽<sub>{q}</sub>² has {found} points, {found === planeMinimum(q) ? 'matching' : 'which does not match'} {formula} ={' '}
      {planeMinimum(q)}. Each of the q + 1 lines must add something new, and the published answer says that, for odd q, sharing points cannot do better than about
      half of the plane. {allDone ? 'All four searches agree with the formula.' : ''} Beyond q = 7 the search space grows too fast to search here.
    </DemoCallout>
  );
}

function SpaceCallout({ q, best, running }: { q: number; best: number; running: boolean }) {
  if (!Number.isFinite(best)) return <DemoCallout>Press Search.</DemoCallout>;
  const lower = dvirBound(q, 3);
  return (
    <DemoCallout tone={running ? undefined : 'violet'}>
      The best Kakeya set found in 𝔽<sub>{q}</sub>³ has {best} of the {q ** 3} points. So the minimum is somewhere from {lower} (Dvir’s bound) to {best}: the search shows
      that sets this small exist, and says nothing about whether smaller ones do. {running ? 'It keeps restarting from fresh random lines.' : 'Run it longer or from a new start to look for a smaller one.'}
    </DemoCallout>
  );
}
