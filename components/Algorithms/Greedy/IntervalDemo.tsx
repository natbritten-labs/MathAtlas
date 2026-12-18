'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { greedySchedule, INTERVAL_RULES, maxDisjointBrute, overlaps, randomIntervals, type Interval, type IntervalRule } from '@/lib/algorithms/core/greedy';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const SPAN = 24;
const ROW = 20;
const PRESETS: { label: string; intervals: Interval[] }[] = [
  {
    label: 'Fools earliest start',
    intervals: [
      { start: 0, end: 20 },
      { start: 1, end: 5 },
      { start: 6, end: 10 },
      { start: 11, end: 15 },
      { start: 16, end: 21 },
    ],
  },
  {
    label: 'Fools shortest',
    intervals: [
      { start: 0, end: 7 },
      { start: 6, end: 10 },
      { start: 9, end: 16 },
      { start: 15, end: 19 },
      { start: 18, end: 24 },
    ],
  },
  {
    label: 'Fools fewest clashes',
    intervals: [
      { start: 0, end: 4 },
      { start: 5, end: 9 },
      { start: 10, end: 14 },
      { start: 15, end: 19 },
      { start: 3, end: 6 },
      { start: 3, end: 6 },
      { start: 3, end: 6 },
      { start: 8, end: 11 },
      { start: 13, end: 16 },
      { start: 13, end: 16 },
      { start: 13, end: 16 },
    ],
  },
];

/**
 * Interval scheduling: book as many non-overlapping talks as possible into one room. Four greedy
 * rules pick talks one at a time; the best possible count is found by trying every subset. Drag a
 * bar to move it; presets show an input that defeats each wrong rule.
 */
export function IntervalDemo() {
  const [intervals, setIntervals] = useState<Interval[]>(() => randomIntervals(12, 4, SPAN));
  const [rule, setRule] = useState<IntervalRule>('earliest-start');
  const [seed, setSeed] = useState(5);
  const [selected, setSelected] = useState(0);
  const chosen = useMemo(() => greedySchedule(intervals, rule), [intervals, rule]);
  const best = useMemo(() => maxDisjointBrute(intervals), [intervals]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, chosen.length, chosen, 1.5);
  const k = stepper.step;
  const done = stepper.finished;
  const picked = chosen.slice(0, k);
  const pickedSet = new Set(picked);
  const discarded = new Set(intervals.map((iv, i) => (!pickedSet.has(i) && picked.some((p) => overlaps(iv, intervals[p])) ? i : -1)).filter((i) => i >= 0));

  const [wrapRef, width] = useWidth<HTMLDivElement>(480);
  const w = Math.max(260, width);
  const left = 8;
  const right = 8;
  const top = 6;
  const h = top + intervals.length * ROW + 24;
  const X = (t: number) => left + (t / SPAN) * (w - left - right);
  const toTime = (e: { clientX: number }, el: Element) => {
    const box = el.getBoundingClientRect();
    const px = ((e.clientX - box.left) / (box.width || 1)) * w;
    return ((px - left) / (w - left - right)) * SPAN;
  };
  const move = (i: number, start: number) =>
    setIntervals((ivs) =>
      ivs.map((iv, j) => {
        if (j !== i) return iv;
        const len = iv.end - iv.start;
        const s = Math.max(0, Math.min(SPAN - len, Math.round(start)));
        return { start: s, end: s + len };
      }),
    );
  const drag = useSinglePointerDrag<{ i: number; offset: number }, SVGSVGElement>({
    onStart: (e) => {
      const box = e.currentTarget.getBoundingClientRect();
      const py = ((e.clientY - box.top) / (box.height || 1)) * h;
      const i = Math.floor((py - top) / ROW);
      if (i < 0 || i >= intervals.length) return null;
      const t = toTime(e, e.currentTarget);
      setSelected(i);
      return { i, offset: t - intervals[i].start };
    },
    onMove: (e, s) => move(s.i, toTime(e, e.currentTarget) - s.offset),
  });
  const onKey = (e: React.KeyboardEvent) => {
    const iv = intervals[selected];
    if (!iv) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      move(selected, iv.start + (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected((selected + (e.key === 'ArrowUp' ? -1 : 1) + intervals.length) % intervals.length);
    }
  };

  const ruleName = INTERVAL_RULES.find((r) => r.value === rule)!.label.toLowerCase();
  let callout: string;
  if (k === 0) callout = `The rule “${ruleName}” picks a talk, throws out every talk that clashes with it, and repeats. The best possible here is ${best} talks. Press Step.`;
  else if (!done) callout = `Picked the talk from ${intervals[picked[k - 1]].start} to ${intervals[picked[k - 1]].end}; ${discarded.size} talk${discarded.size === 1 ? '' : 's'} discarded so far (rose).`;
  else if (chosen.length === best)
    callout =
      rule === 'earliest-finish'
        ? `Earliest finish booked ${best} talks, the most possible. It always does: the talk that ends first leaves the most room for the rest.`
        : `“${INTERVAL_RULES.find((r) => r.value === rule)!.label}” booked ${best}, the most possible, on this input. Try the preset that fools it.`;
  else callout = `“${INTERVAL_RULES.find((r) => r.value === rule)!.label}” booked ${chosen.length} talks, but ${best} fit. A greedy rule that looks sensible can be wrong; switch to earliest finish.`;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <div ref={wrapRef} className="p-2">
          <svg
            width="100%"
            height={h}
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label={`${intervals.length} talks on a timeline, ${picked.length} booked`}
            tabIndex={0}
            data-keyboard-scope
            onKeyDown={onKey}
            style={{ display: 'block', touchAction: 'pinch-zoom', cursor: 'grab' }}
            {...drag}
          >
            {Array.from({ length: SPAN / 2 + 1 }, (_, t) => (
              <g key={t}>
                <line x1={X(2 * t)} x2={X(2 * t)} y1={top} y2={h - 18} stroke={INK.grid} />
                <text x={X(2 * t)} y={h - 5} textAnchor={t === 0 ? 'start' : t === SPAN / 2 ? 'end' : 'middle'} fontSize={FONT.tick} fill={INK.dim}>
                  {2 * t}
                </text>
              </g>
            ))}
            {intervals.map((iv, i) => {
              const isCur = k > 0 && picked[k - 1] === i;
              const fill = isCur ? INK.current : pickedSet.has(i) ? INK.done : discarded.has(i) ? INK.wrong : INK.item;
              return (
                <rect
                  key={i}
                  x={X(iv.start) + 1}
                  y={top + i * ROW + 3}
                  width={Math.max(2, X(iv.end) - X(iv.start) - 2)}
                  height={ROW - 6}
                  rx={3}
                  fill={fill}
                  fillOpacity={discarded.has(i) ? 0.35 : 0.9}
                  stroke={i === selected ? INK.text : 'none'}
                  strokeWidth={1.2}
                />
              );
            })}
          </svg>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Greedy rule" options={INTERVAL_RULES} value={rule} onValueChange={setRule} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setIntervals(p.intervals)}>
              {p.label}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setIntervals(randomIntervals(12, seed, SPAN));
              setSeed((s) => s + 1);
            }}
          >
            Random talks
          </ActionButton>
        </div>
        <StepControls stepper={stepper} label="talks" showSpeed={false} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={picked.length} label="talks booked" />
          <DemoStat value={done ? chosen.length : '–'} label="greedy total" />
          <DemoStat value={best} label="best possible" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Drag a bar sideways to move a talk. With the timeline focused, the up and down arrows choose a talk and left and right move it. Emerald: booked. Rose: discarded.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
