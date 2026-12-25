'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/combinatorics/random';
import { overlapTerms, type Circle } from '@/lib/combinatorics/sieve';
import { popcount } from '@/lib/combinatorics/pigeons';
import { DemoCallout, INK, Stage, Stepper, Words, clamp, pressable, tint } from '../shared/kit';

const NAMES = 'ABCD';
const W = 100;
const H = 74;
const START: Circle[] = [{ x: 36, y: 28, r: 20 }, { x: 60, y: 28, r: 20 }, { x: 48, y: 48, r: 20 }, { x: 76, y: 46, r: 17 }];
/** Dots spread evenly at random: one in each cell of a grid, moved about a little. */
const scatter = (seed: number): [number, number][] => {
  const rng = makeRng(seed);
  return Array.from({ length: 12 * 9 }, (_, i): [number, number] => [2 + ((i % 12) + 0.12 + 0.76 * rng()) * 8, 2 + (Math.floor(i / 12) + 0.12 + 0.76 * rng()) * 7.8]);
};
const nameOf = (mask: number) => NAMES.split('').filter((_, i) => mask & (1 << i)).join(' ∩ ');
const signed = (v: number, first: boolean) => (first ? String(v) : v < 0 ? ` − ${-v}` : ` + ${v}`);

/** Circles over a field of dots: count each circle, take off what was counted twice, and so on. */
export function VennDiagramDemo() {
  const [many, setMany] = useState(3);
  const [circles, setCircles] = useState<readonly Circle[]>(START);
  const [seed, setSeed] = useState(3);
  const [level, setLevel] = useState(1);
  const [held, setHeld] = useState(0);
  const dots = useMemo(() => scatter(seed), [seed]);
  const live = useMemo(() => circles.slice(0, many), [circles, many]);
  const { terms, inAny, masks } = useMemo(() => overlapTerms(live, dots), [live, dots]);
  const upTo = Math.min(level, many);
  // How often each dot has been counted, once terms with up to `upTo` circles are in.
  const tally = (mask: number) => terms.reduce((s, t) => (popcount(t.mask) <= upTo && (mask & t.mask) === t.mask ? s + t.sign : s), 0);
  const total = terms.reduce((s, t) => (popcount(t.mask) <= upTo ? s + t.sign * t.count : s), 0);
  const sums = Array.from({ length: many }, (_, k) => terms.filter((t) => popcount(t.mask) === k + 1).reduce((s, t) => s + t.count, 0));
  const view = useRef({ scale: 1, left: 0, top: 0 });
  const put = (i: number, c: Partial<Circle>) => setCircles((all) => all.map((o, k) => (k === i ? { ...o, ...c } : o)));
  const nudge = (i: number, key: string): boolean => {
    const c = circles[i];
    const d = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, [number, number]>)[key];
    if (d) put(i, { x: clamp(c.x + d[0], 0, W), y: clamp(c.y + d[1], 0, H) });
    else if (key === '+' || key === '=') put(i, { r: Math.min(36, c.r + 2) });
    else if (key === '-') put(i, { r: Math.max(6, c.r - 2) });
    else return false;
    setHeld(i);
    return true;
  };
  const seen = [...new Set(masks.filter(Boolean).map(popcount))].sort();
  return (
    <DemoFrame>
      <Stage<{ i: number; dx: number; dy: number }>
        height={(w) => Math.min((w * H) / W, 560)}
        label={`${many} circles over ${dots.length} dots; ${inAny} dots lie in at least one circle.`}
        drag={{
          start: (px, py) => {
            const { scale, left, top } = view.current;
            const [x, y] = [(px - left) / scale, (py - top) / scale];
            // The circle whose centre is nearest, among those under the finger.
            let best = -1;
            live.forEach((c, i) => {
              const d = Math.hypot(x - c.x, y - c.y);
              if (d <= c.r && (best < 0 || d < Math.hypot(x - live[best].x, y - live[best].y))) best = i;
            });
            if (best < 0) return null;
            setHeld(best);
            return { i: best, dx: x - live[best].x, dy: y - live[best].y };
          },
          move: (px, py, s) => {
            const { scale, left, top } = view.current;
            put(s.i, { x: clamp((px - left) / scale - s.dx, 0, W), y: clamp((py - top) / scale - s.dy, 0, H) });
          },
        }}
      >
        {(w, h) => {
          const scale = Math.max(w / W, h / H);
          const [left, top] = [(w - W * scale) / 2, (h - H * scale) / 2];
          view.current = { scale, left, top };
          const at = (x: number, y: number): [number, number] => [left + x * scale, top + y * scale];
          return (
            <>
              {live.map((c, i) => {
                const [x, y] = at(c.x, c.y);
                return (
                  <g key={i} {...pressable(`Circle ${NAMES[i]}, ${terms.find((t) => t.mask === 1 << i)!.count} dots. Arrow keys move it, plus and minus change its size`, () => setHeld(i), { pressed: i === held, onKey: (key) => nudge(i, key) })}>
                    <circle cx={x} cy={y} r={c.r * scale} fill={tint(i)} fillOpacity={0.16} stroke={tint(i)} strokeWidth={i === held ? 4 : 2} />
                  </g>
                );
              })}
              {dots.map(([dx, dy], i) => {
                const [x, y] = at(dx, dy);
                const n = tally(masks[i]);
                if (!masks[i]) return <circle key={i} cx={x} cy={y} r={3} fill={INK.muted} />;
                const right = n === 1;
                return (
                  <g key={i} style={{ pointerEvents: 'none' }}>
                    <circle cx={x} cy={y} r={Math.max(8, scale * 1.25)} fill={right ? INK.good : INK.panel} stroke={right ? INK.good : INK.warn} strokeWidth={1.5} />
                    <text x={x} y={y + 0.5} fontSize={11} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={right ? INK.background : INK.warn}>{String(n).replace('-', '−')}</text>
                  </g>
                );
              })}
              {live.map((c, i) => {
                // The name sits just outside, on the side away from the other circles.
                const mx = live.reduce((s, o) => s + o.x, 0) / many;
                const my = live.reduce((s, o) => s + o.y, 0) / many;
                const a = Math.atan2(c.y - my, c.x - mx);
                const beside = (gap: number) => at(c.x + (c.r + gap) * Math.cos(a), c.y + (c.r + gap) * Math.sin(a));
                const [ox, oy] = beside(3.6);
                // Where there is no room outside, it goes inside.
                const [x, y] = ox < 12 || ox > w - 12 || oy < 14 || oy > h - 12 ? beside(-16 / scale) : [ox, oy];
                return <Words key={i} x={clamp(x, 12, w - 12)} y={clamp(y, 14, h - 14)} size={18} bold colour={tint(i)}>{NAMES[i]}</Words>;
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Stepper label="Circles" value={many} min={2} max={4} onChange={(v) => { setMany(v); setHeld(Math.min(held, v - 1)); }} />
          <div className="flex flex-wrap gap-2">
            <ActionButton primary onClick={() => setLevel(upTo < many ? upTo + 1 : 1)}>{upTo < many ? `${upTo % 2 ? 'Take off' : 'Put back'} the overlaps of ${['', '', 'two', 'three', 'four'][upTo + 1]}` : 'Start again with the circles alone'}</ActionButton>
            <ActionButton onClick={() => setSeed(seed + 1)}>New dots</ActionButton>
          </div>
        </div>
        <LabeledSlider label={`Size of circle ${NAMES[held]}`} aria-label="Size of the chosen circle" min={6} max={36} value={circles[held].r} onValueChange={(r) => put(held, { r })} />
        <div className="space-y-1 font-mono text-sm" aria-live="polite">
          {sums.map((s, k) => (
            <div key={k} className={k < upTo ? '' : 'opacity-35'}>
              <span style={{ color: k % 2 ? INK.warn : INK.good }}>{k % 2 ? '−' : '+'} {s}</span>
              <span className="ml-3 text-xs text-muted-foreground">{terms.filter((t) => popcount(t.mask) === k + 1).map((t) => `${nameOf(t.mask)}: ${t.count}`).join(', ')}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={total} label={upTo === 1 ? 'the circles added up' : sums.slice(0, upTo).map((s, k) => signed(k % 2 ? -s : s, k === 0)).join('')} tone={total === inAny ? 'teal' : 'rose'} />
          <DemoStat value={inAny} label="dots in at least one circle" tone="cyan" />
        </div>
        <DemoCallout>
          {inAny === 0
            ? 'No dot lies in a circle. Move one over the field.'
            : upTo === many
              ? 'Every dot in a circle is now counted once, and the total is right. The number on each dot is how often it has been added, less how often it has been taken off.'
              : seen.every((k) => k <= upTo)
                ? `The count is already right, because no dot lies in more than ${['', 'one circle', 'two circles', 'three circles'][upTo]}.`
                : upTo === 1
                  ? `Adding up the circles gives ${total}. That is ${total - inAny} too many, since a dot in two circles was counted twice${many > 2 ? ', and a dot in three was counted three times' : ''}.`
                  : `Now the total is ${Math.abs(total - inAny)} too ${total > inAny ? 'high' : 'low'}. The dots marked in rose lie in ${upTo === 2 ? 'three circles or more, and too much was taken off' : 'all four, and too much was put back'}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
