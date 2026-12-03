'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { cn } from '@/lib/utils';
import {
  DISTRICTS,
  DISTRICT_SIZE,
  GRID,
  PLAN_PRESETS,
  VOTERS,
  districtTallies,
  efficiencyGap,
  isContiguous,
  seats,
} from '@/lib/economics/social-choice/districts';
import { CANDIDATE } from '../shared/palette';
import { DISTRICT_COLOUR, drawPlan, gridGeometry, type GridGeometry } from './grid';

/**
 * Paint the districts yourself. A hundred voters stay where they are:
 * 44 for party A (amber), 56 for party B (cyan). Pick a district and paint
 * cells into it; each district elects whoever wins most of its 20 voters.
 * The presets show the same voters giving party A anything from no seats
 * to three.
 */

const HEIGHT = 440;
const A_SHARE = VOTERS.filter((v) => v === 0).length / VOTERS.length;

export function DistrictPainter() {
  const [plan, setPlan] = useState<number[]>([...PLAN_PRESETS[0].plan]);
  const [brush, setBrush] = useState(0);
  const [byDistrict, setByDistrict] = useState(true);
  const [cursor, setCursor] = useState(-1);
  const geo = useRef<GridGeometry | null>(null);
  const painting = useRef(false);

  const tallies = districtTallies(VOTERS, plan);
  const result = seats(tallies);
  const gap = efficiencyGap(tallies);
  const sizes = tallies.map((t) => t.size);
  const broken = tallies.map((_, d) => sizes[d] > 0 && !isContiguous(plan, d));
  const legal = sizes.every((s) => s === DISTRICT_SIZE) && !broken.some(Boolean);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const g = gridGeometry(width, height);
      geo.current = g;
      drawPlan(ctx, g, plan, { byDistrict, cursor });
    },
    [plan, byDistrict, cursor]
  );

  const cellAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = geo.current;
    if (!g) return -1;
    const [px, py] = pointerPos(e);
    const cx = Math.floor((px - g.x0) / g.cell);
    const cy = Math.floor((py - g.y0) / g.cell);
    return cx >= 0 && cy >= 0 && cx < GRID && cy < GRID ? cy * GRID + cx : -1;
  };
  const paint = (i: number) => {
    if (i < 0) return;
    setPlan((p) => (p[i] === brush ? p : p.map((d, k) => (k === i ? brush : d))));
  };

  const preset = PLAN_PRESETS.find((p) => p.plan.every((d, i) => d === plan[i]));

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block w-full cursor-crosshair touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A 10 by 10 grid of voters in five districts. Party A wins ${result.a} seats, party B ${result.b}. Arrow keys move the cursor, number keys 1 to 5 choose a district, space paints.`}
        onPointerDown={(e) => {
          painting.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          paint(cellAt(e));
        }}
        onPointerMove={(e) => painting.current && paint(cellAt(e))}
        onPointerUp={() => (painting.current = false)}
        onPointerCancel={() => (painting.current = false)}
        onBlur={() => setCursor(-1)}
        onKeyDown={(e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= DISTRICTS) {
            setBrush(n - 1);
            e.preventDefault();
            return;
          }
          const c = cursor < 0 ? 0 : cursor;
          const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -GRID, ArrowDown: GRID };
          if (moves[e.key] !== undefined) {
            e.preventDefault();
            const next = c + moves[e.key];
            if (next >= 0 && next < GRID * GRID && !(Math.abs(moves[e.key]) === 1 && Math.floor(next / GRID) !== Math.floor(c / GRID))) setCursor(next);
            else setCursor(c);
          } else if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            paint(c);
            setCursor(c);
          }
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${Math.round(A_SHARE * 100)}%`} label="party A’s share of the votes" tone="amber" />
          <DemoStat value={`${result.a} of ${DISTRICTS}`} label="seats won by party A" tone="amber" />
          <DemoStat value={`${result.b} of ${DISTRICTS}`} label="seats won by party B" tone="cyan" />
          <DemoStat value={`${gap >= 0 ? '+' : '−'}${Math.abs(gap * 100).toFixed(0)}%`} label={gap > 0.005 ? 'efficiency gap (tilts to B)' : gap < -0.005 ? 'efficiency gap (tilts to A)' : 'efficiency gap'} alarming={Math.abs(gap) >= 0.08} />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Brush">
          <span className="text-xs text-muted-foreground">Paint district:</span>
          {Array.from({ length: DISTRICTS }, (_, d) => (
            <button
              key={d}
              type="button"
              aria-pressed={brush === d}
              onClick={() => setBrush(d)}
              className={cn('flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', brush === d ? 'border-foreground bg-muted' : 'border-border')}
            >
              <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: DISTRICT_COLOUR[d] }} />
              {d + 1}
              <span className={cn('font-mono', sizes[d] !== DISTRICT_SIZE ? 'text-rose-300' : 'text-muted-foreground')}>{sizes[d]}</span>
            </button>
          ))}
          <ToggleButton pressed={byDistrict} onPressedChange={setByDistrict}>
            {byDistrict ? 'Tinted by district' : 'Tinted by winner'}
          </ToggleButton>
        </div>
        <DemoCallout tone={legal ? (Math.abs(gap) >= 0.08 ? 'rose' : 'indigo') : 'amber'}>
          {!legal ? (
            <>
              This map is not legal yet:{' '}
              {sizes.some((s) => s !== DISTRICT_SIZE) ? `every district needs exactly ${DISTRICT_SIZE} voters (the numbers on the buttons)` : ''}
              {sizes.some((s) => s !== DISTRICT_SIZE) && broken.some(Boolean) ? ', and ' : ''}
              {broken.some(Boolean) ? `district ${broken.map((b, d) => (b ? d + 1 : 0)).filter(Boolean).join(', ')} must be one connected piece` : ''}.
            </>
          ) : (
            <>
              With {Math.round(A_SHARE * 100)}% of the votes, party A wins{' '}
              <strong style={{ color: CANDIDATE[0] }}>
                {result.a} {result.a === 1 ? 'seat' : 'seats'}
              </strong>{' '}
              on this map. {preset?.id === 'favour-b' ? 'Party A’s voters are cracked: spread thinly so they fall just short almost everywhere.' : ''}
              {preset?.id === 'favour-a' ? 'Party B’s voters are packed into two lopsided districts, wasting their votes, while A wins three narrow ones.' : ''}
              {preset?.id === 'stripes' ? 'Even, innocent-looking stripes still split A’s town between districts.' : ''}
              {preset?.id === 'blocks' ? 'Compact blocks give a result close to proportional: 44% of five seats is 2.2.' : ''}
              {!preset ? 'Try to give party A three seats, or none, without breaking the rules.' : ''}
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PLAN_PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => setPlan([...p.plan])}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Drag across cells to paint them into the chosen district. The efficiency gap counts wasted votes, every vote for a loser plus every vote
          for a winner beyond half the district, and divides the difference between the parties by all votes cast.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
