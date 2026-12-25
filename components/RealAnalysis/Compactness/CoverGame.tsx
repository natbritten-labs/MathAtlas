'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bareSpot, finiteCover, type Open } from '@/lib/real-analysis/covers';
import { INK, Key, Legend, MARGIN, Stage, Stat, DemoCallout, axes, box, caption, clamp, count, cross, line, makeFrame, sci, trace } from '../shared/kit';

const BINS = 200;
const LEAST = 0.004;
const GAUGES: Record<string, (x: number) => number> = {
  Rolling: (x) => 0.09 + 0.06 * Math.sin(9 * x + 1),
  'Tight in the middle': (x) => 0.012 + 0.5 * Math.abs(x - 0.5) ** 1.4,
  'Tight at one end': (x) => 0.01 + 0.28 * x,
};
const make = (g: (x: number) => number) => Array.from({ length: BINS + 1 }, (_, i) => clamp(g(i / BINS), LEAST, 0.3));

/** Every point carries a tent as wide as it is high. How few of them shelter the whole interval? */
export function CoverGame() {
  const [heights, setHeights] = useState(() => make(GAUGES['Tight in the middle']));
  const [mode, setMode] = useState<'draw' | 'place'>('draw');
  const [open, setOpen] = useState<'closed' | 'open'>('closed');
  const [mine, setMine] = useState<number[]>([]);
  const [depth, setDepth] = useState(1.5);
  const last = useRef<{ i: number; v: number } | null>(null);
  const missing = open === 'open';
  const gauge = useMemo(() => (x: number) => {
    const i = clamp(x, 0, 1) * BINS;
    const k = Math.min(BINS - 1, Math.floor(i));
    const r = heights[k] + (heights[k + 1] - heights[k]) * (i - k);
    // without the point 0, tents may shrink to nothing on the way there
    return missing ? Math.min(r, x / 2) : r;
  }, [heights, missing]);
  const floor = missing ? 10 ** -depth : 0;
  const centres = useMemo(() => {
    const even = Array.from({ length: 1001 }, (_, i) => i / 1000);
    return missing ? [...even.slice(1), ...Array.from({ length: 1200 }, (_, i) => 10 ** (-i / 150))] : even;
  }, [missing]);
  const best = useMemo(() => finiteCover(centres, gauge, floor, 1), [centres, gauge, floor]);
  const own: Open[] = mine.map((c) => ({ c, r: gauge(c) }));
  const placing = mode === 'place';
  const shown = placing ? own : best.chosen;
  const bare = bareSpot(shown, floor, 1);
  const top = Math.max(0.12, ...heights) * 1.12;
  const draw = (x: number, y: number) => {
    const i = Math.round(clamp(x, 0, 1) * BINS);
    const v = clamp(y, LEAST, 0.3);
    const from = last.current ?? { i, v };
    last.current = { i, v };
    setHeights((h) => h.map((old, k) => {
      const [a, b] = [Math.min(from.i, i), Math.max(from.i, i)];
      if (k < a || k > b) return old;
      return a === b ? v : from.v + ((v - from.v) * (k - from.i)) / (i - from.i);
    }));
  };
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.5, 290, 400)}
        label={`An interval covered by ${shown.length} tents`}
        frame={(w, h) => makeFrame(w, h, [-0.04, 1.04], [0, top], { ...MARGIN, left: 14, top: 26, bottom: 44 })}
        deps={[gauge, shown.length, mode, mine, floor]}
        scrub={(x, y, phase) => {
          if (phase === 'end' || phase === 'cancel') last.current = null;
          else if (placing) {
            if (phase === 'start' && x > 0 && x <= 1) setMine([...mine, x]);
            else if (phase === 'move' && mine.length && x > 0 && x <= 1) setMine([...mine.slice(0, -1), x]);
          } else {
            if (phase === 'start') last.current = null;
            draw(x, y);
          }
        }}
        draw={(ctx, f) => {
          axes(ctx, f, [0, 0.25, 0.5, 0.75, 1], []);
          const ground = f.y(0);
          shown.forEach((o, i) => {
            const [a, b, c] = [f.x(o.c - o.r), f.x(o.c + o.r), f.x(o.c)];
            const colour = i % 2 ? INK.other : INK.curve;
            ctx.beginPath();
            ctx.moveTo(a, ground);
            ctx.lineTo(c, f.y(o.r));
            ctx.lineTo(b, ground);
            ctx.closePath();
            ctx.fillStyle = i % 2 ? 'rgba(56, 189, 248, 0.20)' : 'rgba(52, 211, 153, 0.20)';
            ctx.fill();
            ctx.strokeStyle = colour;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            if (b - a > 1) box(ctx, a, ground + 24 + (i % 2) * 7, b - a, 4, colour);
          });
          trace(ctx, f, Array.from({ length: 401 }, (_, i): [number, number] => [i / 400, gauge(i / 400)]), INK.epsilon, 2.4, [], 6);
          line(ctx, f.x(0), ground, f.x(1), ground, INK.exact, 3);
          if (missing) {
            ctx.fillStyle = INK.background;
            ctx.strokeStyle = INK.fail;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(f.x(0), ground, 5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
          }
          if (bare !== null) cross(ctx, f.x(clamp(bare, 0, 1)), ground, 6);
          caption(ctx, placing ? 'tap to put up the tent of a point' : 'draw here to change the heights of the tents', 14, 12);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>height of the tent at each point</Key>
          <Key colour={INK.curve}>tents in use; each covers the ground under it, without its rim</Key>
          <Key colour={INK.fail} dot>a point still bare</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Who covers" options={[{ value: 'draw', label: 'Let the machine cover' }, { value: 'place', label: 'Cover it myself' }]} value={mode} onValueChange={setMode} />
          <OptionGroup aria-label="Interval" options={[{ value: 'closed', label: 'from 0 to 1' }, { value: 'open', label: 'the same without 0' }]} value={open} onValueChange={(v) => (setOpen(v), setMine([]))} />
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(GAUGES).map(([n, g]) => <ActionButton key={n} onClick={() => (setHeights(make(g)), setMine([]))}>{n}</ActionButton>)}
          {placing && <ActionButton onClick={() => setMine(mine.slice(0, -1))} disabled={!mine.length}>Take the last tent down</ActionButton>}
        </div>
        {missing && <LabeledSlider label="Cover everything down to" displayValue={sci(floor)} value={depth} min={0.3} max={7} step={0.05} onValueChange={setDepth} />}
        <div className="grid grid-cols-2 gap-3">
          <Stat value={count(shown.length)} label={placing ? 'tents you have used' : missing ? `tents used to get down to ${sci(floor)}` : 'tents are enough, out of infinitely many'} />
          <Stat value={bare === null ? 'none' : bare === 0 ? '0' : bare.toPrecision(3)} label={bare === null ? 'bare points' : 'first bare point'} tone="amber" alarming={bare !== null} />
        </div>
        <DemoCallout>
          {missing
            ? `The tent over x reaches only from x/2 to 3x/2 at most, so no tent touches 0. Each point has shelter, and still finitely many tents always stop short: below the lowest rim there is more bare ground. Going further down keeps costing more tents.`
            : placing
              ? bare === null
                ? `Covered, with ${mine.length} tents. The machine needs ${best.chosen.length}.`
                : 'Every point has a tent of its own, and you may put up as many as you like. The aim is to leave no point bare with only finitely many.'
              : 'Whatever heights you draw, a finite number of tents does the job. A tall tent saves many small ones. That is what it means for the interval from 0 to 1, both ends included, to be compact.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
