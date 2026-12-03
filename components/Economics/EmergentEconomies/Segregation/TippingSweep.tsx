'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  createCity,
  dissimilarityIndex,
  measureCity,
  runToRest,
  type City,
  type MoveRule,
} from '@/lib/economics/emergent-economies/schelling';
import { FONT, GROUP, SERIES, TINY, panel, pct, useOnScreen, yTicks, type Box } from '../shared/sim';
import { drawCity } from './cityView';

/**
 * The same starting city run to rest at every threshold from 0% to 85%.
 * The curve of final like-neighbour share against the threshold shows the
 * tipping: almost nothing happens below about a quarter, then segregation
 * jumps far above what anyone asked for (the dashed diagonal). At very high
 * thresholds random movers never find room and the city never settles.
 */

const SIZE = 40;
const HEIGHT = 420;
const THRESHOLDS = Array.from({ length: 18 }, (_, i) => i * 0.05);
const MAX_ROUNDS = 120;

interface Run {
  t: number;
  similarity: number;
  dissimilarity: number;
  settled: boolean;
  rounds: number;
  city: City;
}

export function TippingSweep() {
  const [minority, setMinority] = useState(0.5);
  const [rule, setRule] = useState<MoveRule>('random');
  const [selected, setSelected] = useState(7);
  const [runs, setRuns] = useState<Run[]>([]);
  const [baseline] = useState(() => measureCity(createCity(SIZE, { seed: 11 }), [0, 0]).similarity);
  const baselineRef = useRef(baseline);
  // read by the frame loop, updated synchronously so no run uses stale settings
  const paramsRef = useRef<{ minority: number; rule: MoveRule }>({ minority: 0.5, rule: 'random' });
  const runsRef = useRef<Run[]>([]);
  const chartRef = useRef<Box | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  function restart(nextMinority: number, nextRule: MoveRule) {
    paramsRef.current = { minority: nextMinority, rule: nextRule };
    runsRef.current = [];
    setRuns([]);
    baselineRef.current = measureCity(createCity(SIZE, { seed: 11, shareA: nextMinority }), [0, 0]).similarity;
  }

  // one threshold per frame, so the page stays responsive while the curve fills in
  useAnimationFrame(() => {
    const done = runsRef.current;
    if (done.length >= THRESHOLDS.length) return;
    const t = THRESHOLDS[done.length];
    const { minority: shareA, rule: moveRule } = paramsRef.current;
    const city = createCity(SIZE, { seed: 11, shareA });
    const { rounds, settled } = runToRest(city, { thresholds: [t, t], rule: moveRule }, MAX_ROUNDS);
    const m = measureCity(city, [t, t]);
    runsRef.current = [...done, { t, similarity: m.similarity, dissimilarity: dissimilarityIndex(city, 5), settled, rounds, city }];
    setRuns(runsRef.current);
  }, visible && runs.length < THRESHOLDS.length);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 620;
      const side = wide ? Math.min(height - 40, width * 0.42) : Math.min(width - 20, 220);
      const chartBox: Box = wide ? { x: 10, y: 10, w: width - side - 34, h: height - 20 } : { x: 10, y: side + 40, w: width - 20, h: height - side - 50 };
      const b = panel(ctx, chartBox, 'Final share of like neighbours, by threshold', { padLeft: 34, padBottom: 30 });
      chartRef.current = b;
      yTicks(ctx, b, [0, 0.25, 0.5, 0.75, 1], 0, 1, (v) => pct(v));
      const X = (t: number) => b.x + (t / 0.9) * b.w;
      const Y = (v: number) => b.y + b.h - v * b.h;
      for (const t of [0, 0.2, 0.4, 0.6, 0.8]) drawScreenText(ctx, pct(t), X(t), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'like neighbours each resident wants →', b.x + b.w, b.y + b.h + 16, { color: ECON.muted, align: 'right', font: TINY });
      // what people asked for, and what chance alone gives
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = GROUP.a;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      ctx.lineTo(X(0.9), Y(0.9));
      ctx.stroke();
      ctx.strokeStyle = ECON.muted;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(baselineRef.current));
      ctx.lineTo(X(0.9), Y(baselineRef.current));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'what they asked for', X(0.62), Y(0.62) + 6, { color: GROUP.a, font: TINY });
      drawScreenText(ctx, 'random mix', X(0.9) - 2, Y(baselineRef.current) + 4, { color: ECON.muted, align: 'right', font: TINY });
      // selected threshold
      const sel = THRESHOLDS[selected];
      ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.fillRect(X(sel) - 8, b.y, 16, b.h);
      const done = runsRef.current;
      ctx.strokeStyle = SERIES;
      ctx.lineWidth = 2;
      ctx.beginPath();
      done.forEach((r, i) => (i ? ctx.lineTo(X(r.t), Y(r.similarity)) : ctx.moveTo(X(r.t), Y(r.similarity))));
      ctx.stroke();
      for (const r of done) {
        ctx.beginPath();
        ctx.arc(X(r.t), Y(r.similarity), r.t === sel ? 6 : 4, 0, Math.PI * 2);
        if (r.settled) {
          ctx.fillStyle = r.t === sel ? GROUP.a : SERIES;
          ctx.fill();
        } else {
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      if (done.some((r) => !r.settled)) drawScreenText(ctx, '○ never settled', b.x + 6, b.y + 4, { color: '#f43f5e', font: TINY });
      if (done.length < THRESHOLDS.length) drawScreenText(ctx, `running threshold ${pct(THRESHOLDS[done.length])}…`, b.x + b.w, b.y + 4, { color: ECON.muted, align: 'right', font: TINY });
      // the city at the selected threshold
      const run = done[selected];
      const cx = wide ? width - side - 12 : (width - side) / 2;
      const cy = wide ? 30 : 30;
      drawScreenText(ctx, run ? `At ${pct(sel)}: ${run.settled ? `settled after ${run.rounds} rounds` : 'still moving'}` : `At ${pct(sel)}: computing…`, cx, cy - 18, { color: ECON.text, font: FONT });
      if (run) drawCity(ctx, run.city, cx, cy, side, [sel, sel]);
      else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.strokeRect(cx + 0.5, cy + 0.5, side, side);
      }
    },
    [runs, selected]
  );

  const run = runs[selected];

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Final share of like neighbours for thresholds from 0 to 85 percent. ${runs.length} of ${THRESHOLDS.length} computed.${run ? ` At ${pct(run.t)} the final share is ${pct(run.similarity)}.` : ''}`}
          onPointerDown={(e) => {
            const b = chartRef.current;
            if (!b) return;
            const [px, py] = pointerPos(e);
            if (px < b.x - 10 || px > b.x + b.w + 10 || py < b.y || py > b.y + b.h + 30) return;
            const t = ((px - b.x) / b.w) * 0.9;
            setSelected(Math.max(0, Math.min(THRESHOLDS.length - 1, Math.round(t / 0.05))));
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(THRESHOLDS[selected])} label="wanted like neighbours" />
          <DemoStat value={run ? pct(run.similarity) : '…'} label="ended up with, on average" />
          <DemoStat value={run ? run.dissimilarity.toFixed(2) : '…'} label="dissimilarity index (0 to 1)" />
        </div>
        <DemoCallout>
          {!run ? (
            <>Running the same starting city to rest at threshold after threshold…</>
          ) : run.t === 0 ? (
            <>With no preference at all, nobody moves: the share of like neighbours stays at the random level, about {pct(baselineRef.current)}.</>
          ) : !run.settled ? (
            <>At {pct(run.t)} the residents are so demanding that, moving at random, they never all find a place. The city keeps churning.</>
          ) : run.similarity - run.t > 0.2 ? (
            <>
              Residents wanted {pct(run.t)} like neighbours and ended up with {pct(run.similarity)}. Nobody asked for this much
              segregation; it is a side effect of everyone moving to satisfy a mild preference.
            </>
          ) : (
            <>At {pct(run.t)} a few residents move, but the city stays close to its random mix: {pct(run.similarity)} like neighbours.</>
          )}
        </DemoCallout>
        <LabeledSlider
          label="Look at the city for threshold"
          value={selected * 5}
          displayValue={pct(THRESHOLDS[selected])}
          min={0}
          max={85}
          step={5}
          onValueChange={(v) => setSelected(Math.round(v / 5))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Share of residents in the cyan group"
            value={Math.round(minority * 100)}
            displayValue={pct(minority)}
            min={10}
            max={50}
            step={5}
            onValueChange={(v) => {
              setMinority(v / 100);
              restart(v / 100, rule);
            }}
          />
          <div>
            <div className="mb-1 text-xs text-muted-foreground">A discontented resident moves to</div>
            <OptionGroup
              aria-label="Where discontented residents move"
              options={[
                { value: 'random' as const, label: 'any empty lot' },
                { value: 'content' as const, label: 'a lot where it would be content' },
              ]}
              value={rule}
              onValueChange={(r) => {
                setRule(r);
                restart(minority, r);
              }}
            />
          </div>
        </div>
        <DemoNote>
          Each point is one run of a {SIZE}×{SIZE} city with 10% empty lots, from the same random start, for up to{' '}
          {MAX_ROUNDS} rounds. Click the chart or use the slider to see the final city. The dissimilarity index is the share of
          either group that would have to move for every 5×5 block to match the city-wide mix, as measured for real cities with
          census tracts.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
