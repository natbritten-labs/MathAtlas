'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { kirkmanWeek, walkingPairs } from '@/lib/combinatorics/designs';
import { below, makeRng, shuffled } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, Stage, Words, pressable, several } from '../shared/kit';

type Week = readonly (readonly number[])[];
const NAMES = 'ABCDEFGHIJKLMNO';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const START: Week = (() => {
  // A solution in which a few people have changed places on three of the days.
  const week = kirkmanWeek(makeRng(2)).map((d) => [...d]);
  for (const [d, a, b] of [[1, 0, 4], [3, 2, 9], [3, 7, 12], [5, 5, 13]]) [week[d][a], week[d][b]] = [week[d][b], week[d][a]];
  return week;
})();
const swapped = (week: Week, day: number, a: number, b: number): Week => week.map((d, i) => (i === day ? d.map((v, k) => (k === a ? d[b] : k === b ? d[a] : v)) : d));

/** Fifteen people walk in threes for seven days; places can be swapped until no two have met twice. */
export function KirkmansWalk() {
  const [week, setWeek] = useState<Week>(START);
  const [held, setHeld] = useState<{ day: number; seat: number } | null>(null);
  const [who, setWho] = useState(0);
  const [note, setNote] = useState('');
  const rng = useRef(makeRng(14));
  const seats = useRef<{ x: number; y: number; day: number; seat: number }[]>([]);
  const lifted = useRef(false);
  const { counts, repeats, never } = useMemo(() => walkingPairs(week), [week]);
  const solved = repeats === 0;

  const tap = (day: number, seat: number) => {
    setNote('');
    if (held && held.day === day) {
      if (held.seat !== seat) setWeek(swapped(week, day, held.seat, seat));
      setHeld(null);
      return;
    }
    setHeld({ day, seat });
    setWho(week[day][seat]);
  };
  const best = () => {
    let good: Week | null = null;
    let low = never;
    for (let day = 0; day < 7; day++) for (let a = 0; a < 15; a++) for (let b = a + 1; b < 15; b++) {
      if (Math.floor(a / 3) === Math.floor(b / 3)) continue;
      const next = swapped(week, day, a, b);
      const v = walkingPairs(next).never;
      if (v < low) {
        [good, low] = [next, v];
        setHeld(null);
      }
    }
    if (good) {
      setWeek(good);
      setNote(`A swap that leaves ${low === 0 ? 'nobody out' : `${several(low, 'pair')} still to meet`}, down from ${never}.`);
    } else setNote('No single swap brings more pairs together from here. Getting stuck like this, short of a solution, is what makes the puzzle hard.');
  };
  const nearest = (x: number, y: number) => {
    let near = 24;
    let found: { day: number; seat: number } | null = null;
    for (const s of seats.current) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < near) [near, found] = [d, { day: s.day, seat: s.seat }];
    }
    return found;
  };
  const from = useRef<{ day: number; seat: number } | null>(null);
  const over = useRef<{ day: number; seat: number } | null>(null);
  const met = counts[who].filter((v) => v > 0).length;
  return (
    <DemoFrame>
      <Stage<{ day: number; seat: number }>
        height={(w) => (w < 620 ? 3 * 178 + 6 : 236)}
        label={`A week of walks. ${several(never, 'pair')} of 105 have not walked together, and ${repeats} have done so more than once.`}
        drag={{
          start: (x, y) => {
            const s = nearest(x, y);
            from.current = s;
            over.current = s;
            lifted.current = false;
            return s;
          },
          move: (x, y) => {
            const s = nearest(x, y);
            if (s && from.current && s.seat !== from.current.seat) lifted.current = true;
            if (s) over.current = s;
          },
          end: (s) => {
            const to = over.current;
            if (lifted.current && to && to.day === s.day && to.seat !== s.seat) {
              setWeek(swapped(week, s.day, s.seat, to.seat));
              setHeld(null);
              setNote('');
            } else if (!lifted.current) tap(s.day, s.seat);
          },
        }}
      >
        {(w) => {
          const columns = w < 620 ? 3 : 7;
          const room = (w - 8) / columns;
          const step = Math.min(room / 3.3, 40);
          seats.current = [];
          return week.map((day, d) => {
            const [bx, by] = [4 + (d % columns) * room + room / 2, Math.floor(d / columns) * 178 + 20];
            const down = columns === 7 ? 40 : 30;
            return (
              <g key={d}>
                <Words x={bx} y={by - 6} size={11.5} colour={INK.dim}>{DAYS[d]}</Words>
                {[0, 1, 2, 3, 4].map((r) => {
                  const three = day.slice(3 * r, 3 * r + 3);
                  const again = three.some((a, i) => three.some((b, j) => i < j && counts[a][b] > 1));
                  const y = by + 10 + r * down + down / 2 - 6;
                  return (
                    <g key={r}>
                      <rect x={bx - step * 1.55} y={y - down / 2 + 2} width={step * 3.1} height={down - 4} rx={(down - 4) / 2} fill={again ? INK.warnSoft : INK.panel} stroke={again ? INK.warn : INK.muted} strokeDasharray={again ? '4 3' : undefined} />
                      {three.map((p, i) => {
                        const seat = 3 * r + i;
                        const x = bx + (i - 1) * step;
                        seats.current.push({ x, y, day: d, seat });
                        const on = held?.day === d && held.seat === seat;
                        const friend = three.includes(who);
                        const size = Math.min(step / 2 - 2, down / 2 - 4);
                        return (
                          <g key={seat} {...pressable(`${DAYS[d]}, row ${r + 1}: ${NAMES[p]}${on ? ', chosen' : ''}`, () => {}, { pressed: on, onKey: (k) => { if (k !== 'Enter' && k !== ' ') return false; tap(d, seat); return true; } })} onClick={(e) => { if (e.detail === 0) tap(d, seat); }}>
                            <circle cx={x} cy={y} r={size} fill={p === who ? INK.point : friend ? INK.other : '#2b2b4d'} stroke={on ? INK.exact : 'none'} strokeWidth={3} />
                            <text x={x} y={y} fontSize={12} fontWeight={700} fill={p === who || friend ? '#0a0a1a' : INK.text} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{NAMES[p]}</text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            );
          });
        }}
      </Stage>
      <Stage height={(w) => (w < 620 ? w * 0.9 + 10 : 300)} label={`${NAMES[who]} has walked with ${met} of the 14 others.`}>
        {(w, h) => {
          const cell = Math.min((w - 40) / 15, (h - 44) / 15);
          const across = Math.max(cell, Math.min((w - 40) / 15, 46));
          const left = (w - across * 14) / 2 + 6;
          return (
            <>
              <Words x={14} y={14} anchor="start" size={11.5} colour={INK.dim}>times each pair has walked together</Words>
              {NAMES.split('').map((a, r) => NAMES.split('').slice(0, r).map((b, c) => {
                const v = counts[r][c];
                const mine = r === who || c === who;
                return (
                  <g key={a + b}>
                    <rect x={left + c * across} y={26 + (r - 1) * cell} width={across - 2} height={cell - 2} rx={2} fill={v === 0 ? 'none' : v === 1 ? (mine ? INK.other : INK.goodSoft) : INK.warn} stroke={v === 0 ? INK.warn : 'none'} strokeDasharray="2 3" opacity={v === 0 ? 0.8 : 1} />
                    {v > 1 && <text x={left + (c + 0.5) * across - 1} y={26 + (r - 0.5) * cell - 1} fontSize={10.5} fontWeight={700} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central">{v}</text>}
                  </g>
                );
              }))}
              {NAMES.split('').map((a, i) => (
                <g key={a}>
                  {i > 0 && <Words x={left - 9} y={26 + (i - 0.5) * cell} size={10.5} colour={i === who ? INK.point : INK.dim}>{a}</Words>}
                  {i < 14 && <Words x={left + (i + 0.5) * across} y={26 + 14 * cell + 8} size={10.5} colour={i === who ? INK.point : INK.dim}>{a}</Words>}
                </g>
              ))}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>{NAMES[who]}</Key>
          <Key colour={INK.other}>walked with {NAMES[who]} that day</Key>
          <Key colour={INK.warn} dashed>a row with a pair that meets again</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={best} disabled={solved}>Best single swap</ActionButton>
          <ActionButton onClick={() => { setWeek(kirkmanWeek(rng.current)); setHeld(null); setNote(''); }}>Show a solution</ActionButton>
          <ActionButton onClick={() => {
            const day = below(7, rng.current);
            setWeek(week.map((d, i) => (i === day ? shuffled(15, rng.current) : d)));
            setHeld(null);
            setNote(`${DAYS[day]} has been shuffled.`);
          }}>Shuffle a day</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={105 - never} label="of 105 pairs have walked together" />
          <DemoStat value={repeats} label="pairs more than once" tone={repeats ? 'amber' : 'teal'} />
          <DemoStat value={`${met} of 14`} label={`have walked with ${NAMES[who]}`} tone="cyan" />
        </div>
        <DemoCallout>
          {note
            ? note
            : solved
              ? 'Solved. Each of the fifteen walks with two others every day, and 7 × 2 = 14, so everyone has met everyone exactly once. The 35 rows are the lines of a geometry with 15 points, sorted into seven days.'
              : held
                ? `${NAMES[week[held.day][held.seat]]} is chosen on ${DAYS[held.day]}. Tap someone else on the same day, and the two change places.`
                : `Drag one person onto another on the same day to swap them, or tap the two. ${several(never, 'pair')} ${never === 1 ? 'has' : 'have'} not met yet.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
