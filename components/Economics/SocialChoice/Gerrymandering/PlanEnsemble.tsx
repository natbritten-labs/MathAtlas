'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { seededRandom } from '@/lib/economics/social-choice/profiles';
import { DISTRICTS, PLAN_PRESETS, VOTERS, districtTallies, efficiencyGap, recomStep, seats } from '@/lib/economics/social-choice/districts';
import { CANDIDATE, SMALL_FONT, TINY_FONT } from '../shared/palette';
import { drawPlan, gridGeometry } from './grid';

/**
 * What would a neutral map look like? A random walk through legal maps
 * (the ReCom chain: merge two neighbouring districts, split them again
 * along a random spanning tree) draws thousands of plans that follow the
 * rules but ignore party. Their seat counts pile up into a histogram; a
 * map far out in the tail was drawn with something else in mind.
 */

const HEIGHT = 380;
const STEPS_PER_FRAME = 6;
const EG_BINS = 21;
const EG_RANGE = 0.42;
const PRESET_MARK: Record<string, string> = { blocks: '#e2e8f0', stripes: '#a78bfa', 'favour-a': CANDIDATE[0], 'favour-b': CANDIDATE[1] };

function emptyStats() {
  return { seatCounts: new Array<number>(DISTRICTS + 1).fill(0), egCounts: new Array<number>(EG_BINS).fill(0), total: 0 };
}

export function PlanEnsemble() {
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const plan = useRef<number[]>([...PLAN_PRESETS[0].plan]);
  const rand = useRef(seededRandom(1812));
  const stats = useRef(emptyStats());

  const presetStats = PLAN_PRESETS.map((p) => {
    const t = districtTallies(VOTERS, p.plan);
    return { id: p.id, name: p.name, seats: seats(t).a, eg: efficiencyGap(t) };
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 620;
      const mapSize = wide ? Math.min(height - 30, width * 0.36) : Math.min(width * 0.5, 170);
      const g = gridGeometry(mapSize, mapSize, 0);
      ctx.save();
      ctx.translate(wide ? 14 : (width - mapSize) / 2, 12);
      drawPlan(ctx, g, plan.current, { labels: mapSize > 220 });
      ctx.restore();
      drawScreenText(ctx, 'current plan in the walk', wide ? 14 + mapSize / 2 : width / 2, 14 + mapSize + 2, { color: ECON.muted, align: 'center', font: TINY_FONT });
      const s = stats.current;
      // seat histogram
      const left = wide ? mapSize + 54 : 30;
      const right = width - 16;
      const top = wide ? 28 : mapSize + 44;
      const mid = wide ? height * 0.52 : top + (height - top) * 0.48;
      const bottom = height - 26;
      const maxSeats = Math.max(1, ...s.seatCounts);
      const bw = (right - left) / (DISTRICTS + 1);
      drawScreenText(ctx, 'seats won by party A across the random maps', left, top - 18, { color: ECON.text, font: SMALL_FONT });
      s.seatCounts.forEach((c, k) => {
        const h = (c / maxSeats) * (mid - top - 16);
        ctx.fillStyle = CANDIDATE[0];
        ctx.globalAlpha = 0.75;
        ctx.fillRect(left + k * bw + 6, mid - 14 - h, bw - 12, h);
        ctx.globalAlpha = 1;
        drawScreenText(ctx, String(k), left + k * bw + bw / 2, mid - 12, { color: ECON.muted, align: 'center', font: TINY_FONT });
        if (s.total) drawScreenText(ctx, `${Math.round((100 * c) / s.total)}%`, left + k * bw + bw / 2, mid - 30 - h, { color: ECON.text, align: 'center', font: TINY_FONT });
      });
      presetStats.forEach((p, j) => {
        const x = left + p.seats * bw + bw / 2 + (j - 1.5) * 9;
        ctx.fillStyle = PRESET_MARK[p.id];
        ctx.beginPath();
        ctx.moveTo(x, mid - 6);
        ctx.lineTo(x - 4, mid + 1);
        ctx.lineTo(x + 4, mid + 1);
        ctx.closePath();
        ctx.fill();
      });
      // efficiency gap histogram
      const maxEg = Math.max(1, ...s.egCounts);
      const ew = (right - left) / EG_BINS;
      drawScreenText(ctx, 'efficiency gap (left: tilts to A, right: tilts to B)', left, mid + 12, { color: ECON.text, font: SMALL_FONT });
      s.egCounts.forEach((c, k) => {
        const h = (c / maxEg) * (bottom - mid - 40);
        ctx.fillStyle = '#a78bfa';
        ctx.globalAlpha = 0.7;
        ctx.fillRect(left + k * ew + 1, bottom - 10 - h, ew - 2, h);
        ctx.globalAlpha = 1;
      });
      const ex = (v: number) => left + ((v + EG_RANGE) / (2 * EG_RANGE)) * (right - left);
      [-0.4, -0.2, 0, 0.2, 0.4].forEach((v) => drawScreenText(ctx, `${Math.round(v * 100)}%`, ex(v), bottom - 6, { color: ECON.muted, align: 'center', font: TINY_FONT }));
      presetStats.forEach((p) => {
        const x = ex(Math.max(-EG_RANGE, Math.min(EG_RANGE, p.eg)));
        ctx.fillStyle = PRESET_MARK[p.id];
        ctx.beginPath();
        ctx.moveTo(x, bottom - 12);
        ctx.lineTo(x - 4, bottom - 5 + 0);
        ctx.lineTo(x + 4, bottom - 5);
        ctx.closePath();
        ctx.fill();
      });
    },
    []
  );

  useAnimationFrame(() => {
    const s = stats.current;
    for (let k = 0; k < STEPS_PER_FRAME; k++) {
      plan.current = recomStep(plan.current, rand.current);
      const t = districtTallies(VOTERS, plan.current);
      s.seatCounts[seats(t).a]++;
      const eg = efficiencyGap(t);
      s.egCounts[Math.max(0, Math.min(EG_BINS - 1, Math.floor(((eg + EG_RANGE) / (2 * EG_RANGE)) * EG_BINS)))]++;
      s.total++;
    }
    redraw();
    if (s.total % 30 < STEPS_PER_FRAME) setTick((x) => x + 1);
    if (s.total >= 40000) setRunning(false);
  }, running);

  const s = stats.current;
  const share = (k: number) => (s.total ? s.seatCounts[k] / s.total : 0);
  const tail = (k: number) => (s.total ? s.seatCounts.slice(k).reduce((a, b) => a + b, 0) / s.total : 0);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${s.total} random legal maps: party A wins 0 to 5 seats in ${s.seatCounts.map((c) => Math.round((100 * c) / Math.max(1, s.total))).join(', ')} percent of them.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s.total.toLocaleString('en-US')} label="maps visited" />
          <DemoStat value={`${Math.round(share(2) * 100)}%`} label="give party A two seats" tone="amber" />
          <DemoStat value={`${(share(0) * 100).toFixed(1)}%`} label="give party A none" tone="cyan" />
          <DemoStat value={`${(tail(3) * 100).toFixed(0)}%`} label="give party A three or more" tone="amber" />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {presetStats.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              <span className="h-0 w-0 border-x-4 border-b-[7px] border-x-transparent" style={{ borderBottomColor: PRESET_MARK[p.id] }} />
              {p.name}: {p.seats} {p.seats === 1 ? 'seat' : 'seats'}, gap {Math.round(p.eg * 100)}%
            </span>
          ))}
        </div>
        <DemoCallout>
          Most rule-following maps give party A two seats, close to its 44% share. The map drawn for B, with no seats for A, is something a
          party-blind process almost never produces. Comparing a real map with an ensemble like this is now a standard piece of evidence in
          redistricting cases.
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause the walk' : 'Continue the walk'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              stats.current = emptyStats();
              plan.current = [...PLAN_PRESETS[0].plan];
              setRunning(true);
              setTick((x) => x + 1);
            }}
          >
            Start again
          </ActionButton>
        </div>
        <DemoNote>
          Every map in the walk has five contiguous districts of exactly 20 voters. Successive maps are correlated, so the histogram settles
          slowly; this chain also favours compact districts rather than sampling all legal maps equally.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
