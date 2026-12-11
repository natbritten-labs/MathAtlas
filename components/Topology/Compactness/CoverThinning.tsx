'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type OpenInterval, type Space, greedySubcover, lebesgueNumber, uncovered } from '@/lib/topology/compactness';
import { rng } from '@/lib/topology/metrics';
import { INK } from '../shared/palette';

/**
 * Open covers by intervals and the search for a finite subcover. The greedy walk from the left
 * finds one whenever one exists; on (0, 1) and on ℝ the standard covers defeat it.
 */

type SpaceId = 'closed' | 'open' | 'line';
type CoverId = 'random' | 'own' | 'reciprocal' | 'growing';

const SPACES: Record<SpaceId, { label: string; space: Space; view: [number, number] }> = {
  closed: { label: '[0, 1]', space: { lo: 0, hi: 1, loClosed: true, hiClosed: true }, view: [-0.15, 1.15] },
  open: { label: '(0, 1)', space: { lo: 0, hi: 1, loClosed: false, hiClosed: false }, view: [-0.15, 1.15] },
  line: { label: 'ℝ', space: { lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false }, view: [-12, 12] },
};

const W = 480;
const ROW = 9;
const MAX_ROWS = 24;

function randomCover(seed: number, view: [number, number], count: number): OpenInterval[] {
  const r = rng(seed);
  const span = view[1] - view[0];
  return Array.from({ length: count }, () => {
    const c = view[0] + span * (0.06 + 0.88 * r());
    const w = span * (0.03 + 0.09 * r());
    return { lo: c - w, hi: c + w };
  });
}

/** Stack intervals into rows so that none overlap within a row. */
function rows(cover: OpenInterval[]): number[] {
  const ends: number[] = [];
  const order = cover.map((_, i) => i).sort((a, b) => cover[a].lo - cover[b].lo);
  const out = new Array(cover.length).fill(0);
  for (const i of order) {
    let row = ends.findIndex((e) => e <= cover[i].lo);
    if (row < 0) {
      row = ends.length;
      ends.push(-Infinity);
    }
    ends[row] = cover[i].hi;
    out[i] = row;
  }
  return out;
}

export function CoverThinning() {
  const [spaceId, setSpaceId] = useState<SpaceId>('closed');
  const [coverId, setCoverId] = useState<CoverId>('random');
  const [seed, setSeed] = useState(3);
  const [count, setCount] = useState(30);
  const [N, setN] = useState(12);
  const [own, setOwn] = useState<OpenInterval[]>([]);
  const [width, setWidth] = useState(0.15);
  const { space, view, label } = SPACES[spaceId];
  const sx = (x: number) => 10 + ((Math.max(view[0], Math.min(view[1], x)) - view[0]) / (view[1] - view[0])) * (W - 20);

  const cover = useMemo<OpenInterval[]>(() => {
    if (coverId === 'random') return randomCover(seed, view, count);
    if (coverId === 'own') return own;
    if (coverId === 'reciprocal') return Array.from({ length: N }, (_, k) => ({ lo: 1 / (k + 2), hi: 1.0 }));
    return Array.from({ length: N }, (_, k) => ({ lo: -(k + 1), hi: k + 1 }));
  }, [coverId, seed, view, count, own, N]);

  const gaps = useMemo(() => uncovered(space, cover), [space, cover]);
  const greedy = useMemo(() => greedySubcover(space, cover), [space, cover]);
  const chosen = new Set(greedy.chosen);
  const lebesgue = spaceId === 'closed' && !gaps.length ? lebesgueNumber(0, 1, cover) : null;
  const rowOf = useMemo(() => rows(cover), [cover]);
  const nRows = Math.min(MAX_ROWS, Math.max(1, ...rowOf.map((r) => r + 1)));
  const hidden = rowOf.filter((r) => r >= MAX_ROWS).length;
  const H = 50 + nRows * ROW;
  const axisY = 26;

  const addOwn = (e: React.MouseEvent<SVGSVGElement>) => {
    if (coverId !== 'own') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const x = view[0] + (((e.clientX - rect.left) / rect.width) * W - 10) / (W - 20) * (view[1] - view[0]);
    const half = (width * (view[1] - view[0])) / 2;
    setOwn((o) => [...o, { lo: x - half, hi: x + half }].slice(-40));
  };

  const infinite = coverId === 'reciprocal' || coverId === 'growing';
  const reasonText =
    greedy.reason === 'left-end'
      ? spaceId === 'open'
        ? 'No member reaches down to 0, so whichever finitely many you keep, the points just above 0 below the smallest left end are missed.'
        : 'No member contains the left end.'
      : greedy.reason === 'unbounded'
        ? 'Every member is bounded, so finitely many of them cover only a bounded stretch of ℝ.'
        : greedy.reason === 'gap'
          ? 'The walk reached a point no member contains.'
          : '';

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className={coverId === 'own' ? 'cursor-crosshair' : undefined} onClick={addOwn} role="img" aria-label={`${cover.length} open intervals over ${label}. ${gaps.length ? `${gaps.length} uncovered part${gaps.length > 1 ? 's' : ''}.` : 'They cover it.'} ${greedy.covers ? `A finite subcover of ${greedy.chosen.length} was found.` : 'No finite subcover.'}`}>
          <line x1={sx(view[0])} x2={sx(view[1])} y1={axisY} y2={axisY} stroke={INK.grid} strokeWidth={1} />
          <line x1={sx(space.lo)} x2={sx(space.hi)} y1={axisY} y2={axisY} stroke={INK.space} strokeWidth={4} />
          {Number.isFinite(space.lo) && <circle cx={sx(space.lo)} cy={axisY} r={4.5} fill={space.loClosed ? INK.space : INK.background} stroke={INK.space} strokeWidth={2} />}
          {Number.isFinite(space.hi) && <circle cx={sx(space.hi)} cy={axisY} r={4.5} fill={space.hiClosed ? INK.space : INK.background} stroke={INK.space} strokeWidth={2} />}
          {gaps.map((g, k) => (
            <rect key={k} x={sx(g.lo) - 2} y={axisY - 8} width={Math.max(4, sx(g.hi) - sx(g.lo) + 4)} height={16} fill={INK.closed} opacity={0.55} rx={3} />
          ))}
          {cover.map((u, i) => rowOf[i] >= MAX_ROWS ? null : (
            <line
              key={i}
              x1={sx(u.lo)}
              x2={sx(u.hi)}
              y1={axisY + 18 + rowOf[i] * ROW}
              y2={axisY + 18 + rowOf[i] * ROW}
              stroke={chosen.has(i) && greedy.covers ? INK.open : INK.path}
              strokeOpacity={chosen.has(i) && greedy.covers ? 1 : 0.45}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ))}
          {hidden > 0 && (
            <text x={W - 10} y={H - 4} fontSize={9} fill={INK.muted} textAnchor="end">
              {hidden} more not drawn
            </text>
          )}
          {[view[0], 0, 1, view[1]].filter((v, i, a) => a.indexOf(v) === i).map((v) => (
            <text key={v} x={sx(v)} y={12} fontSize={9} fill={INK.muted} textAnchor="middle">
              {Number.isInteger(v) ? v : v.toFixed(2)}
            </text>
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Space" options={(Object.keys(SPACES) as SpaceId[]).map((k) => ({ value: k, label: SPACES[k].label }))} value={spaceId} onValueChange={(v) => { setSpaceId(v); setOwn([]); }} />
          <OptionGroup
            aria-label="Cover"
            options={[
              { value: 'random', label: 'Random intervals' },
              { value: 'own', label: 'Your own' },
              { value: 'reciprocal', label: '(1/n, 1)' },
              { value: 'growing', label: '(−n, n)' },
            ]}
            value={coverId}
            onValueChange={setCoverId}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {coverId === 'random' && <LabeledSlider label="Number of intervals" value={count} min={5} max={120} onValueChange={setCount} />}
          {coverId === 'own' && <LabeledSlider label="Width of the next interval (fraction of the view)" value={width} min={0.02} max={0.6} step={0.01} onValueChange={setWidth} />}
          {infinite && <LabeledSlider label="Members shown, n = 1 … N" value={N} min={1} max={200} onValueChange={setN} displayValue={`N = ${N}`} />}
        </div>
        <div className="flex flex-wrap gap-2">
          {coverId === 'random' && <ActionButton onClick={() => setSeed((s) => s + 1)}>New random cover</ActionButton>}
          {coverId === 'own' && (
            <>
              <ActionButton onClick={() => setOwn((o) => o.slice(0, -1))} disabled={!own.length}>
                Undo
              </ActionButton>
              <ActionButton onClick={() => setOwn([])} disabled={!own.length}>
                Clear
              </ActionButton>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cover.length} label="Intervals in the family" />
          <DemoStat value={gaps.length ? 'no' : 'yes'} label={`Do they cover ${label}?`} alarming={gaps.length > 0} />
          <DemoStat value={greedy.covers ? greedy.chosen.length : 'none'} label="Finite subcover found (green)" tone={greedy.covers ? 'emerald' : undefined} />
          <DemoStat value={lebesgue === null ? '–' : Number.isFinite(lebesgue) ? lebesgue.toFixed(3) : '∞'} label="Lebesgue number" />
        </div>
        <DemoCallout tone={greedy.covers ? 'emerald' : gaps.length ? undefined : 'rose'}>
          {coverId === 'own' && !cover.length ? (
            <>Click above the line to drop open intervals on it until the rose gaps are gone.</>
          ) : gaps.length && !infinite ? (
            <>
              Not a cover yet: the rose parts of {label} lie in no interval. {coverId === 'random' ? 'Add more intervals or try another random family.' : 'Click to add intervals there.'}
            </>
          ) : greedy.covers ? (
            <>
              A finite subcover: {greedy.chosen.length} of the {cover.length} intervals already cover {label}. The walk starts at the left end, always takes the interval
              that reaches furthest right, and stops past the right end. On [0, 1] this always succeeds for a cover, because [0, 1] is compact.
              {lebesgue !== null && Number.isFinite(lebesgue) ? ` Every stretch shorter than ${lebesgue.toFixed(3)} lies inside one interval: that is the Lebesgue number.` : ''}
            </>
          ) : coverId === 'reciprocal' && spaceId === 'open' ? (
            <>
              The full family (1/n, 1), n = 2, 3, …, covers (0, 1): each point x is in it once 1/n &lt; x. But any finitely many members cover only (1/N, 1) for the
              largest N, leaving the rose gap (0, 1/N]. Push N up: the gap shrinks and never closes. (0, 1) is not compact.
            </>
          ) : coverId === 'growing' && spaceId === 'line' ? (
            <>
              The intervals (−n, n) cover ℝ between them, but finitely many cover only (−N, N), leaving everything beyond N uncovered. ℝ is not compact, because it is not
              bounded.
            </>
          ) : (
            <>
              No finite subcover. {reasonText} {gaps.length ? 'Here the family does not even cover the space.' : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The random families are synthetic. For the infinite families (1/n, 1) and (−n, n) the picture shows the first N members, and the rose gap is what they leave;
          on (0, 1) or ℝ it never disappears. A finite family that covers always has a finite subcover, itself, so the question only bites for infinite families.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
