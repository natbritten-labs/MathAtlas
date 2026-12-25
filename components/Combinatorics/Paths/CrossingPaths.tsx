'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { full } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { apartFamilies, determinantTerms, firstMeeting, randomApart, randomWalks, swapTails, walkMatrix } from '@/lib/combinatorics/walkers';
import { DemoCallout, INK, Stage, Stepper, Words, pressable, tint, ways } from '../shared/kit';
import { EndHandle, moveEnd, spread } from './ends';

const LETTERS = 'ABCD';

/** Paths that may cross. Swapping the tails after the first meeting pairs every bad family with one of the opposite sign. */
export function CrossingPaths() {
  const [k, setK] = useState(2);
  const [steps, setSteps] = useState(12);
  const [starts, setStarts] = useState<readonly number[]>([2, -2]);
  const [ends, setEnds] = useState<readonly number[]>([2, -2]);
  const rng = useRef(makeRng(6));
  const [paths, setPaths] = useState<readonly (readonly number[])[]>(() => [[2, 1, 0, 1, 0, -1, -2, -1, 0, 1, 2, 1, 2], [-2, -3, -2, -1, 0, -1, 0, -1, -2, -3, -2, -1, -2]]);
  const [swaps, setSwaps] = useState(0);
  const matrix = useMemo(() => walkMatrix(starts, ends, steps), [starts, ends, steps]);
  const terms = useMemo(() => determinantTerms(matrix).filter((t) => t.ways > BigInt(0)), [matrix]);
  const apart = useMemo(() => apartFamilies(starts, ends, steps), [starts, ends, steps]);
  const meeting = firstMeeting(paths);
  // Which end each path has reached.
  const to = paths.map((p) => ends.indexOf(p[p.length - 1]));
  const mine = terms.find((t) => t.to.join() === to.join());

  const renew = (s: readonly number[], e: readonly number[], t: number) => {
    // An end that is out of reach in this many steps stays where it was.
    const next = randomWalks(s, e, t, rng.current);
    if (!next) return;
    setStarts(s);
    setEnds(e);
    setSteps(t);
    setSwaps(0);
    setPaths(next);
  };
  const flip = (i: number, t: number) => {
    const p = [...paths[i]];
    if (t === 0 || t >= steps || p[t - 1] !== p[t + 1]) return;
    p[t] = 2 * p[t - 1] - p[t];
    setPaths(paths.map((q, j) => (j === i ? p : q)));
    setSwaps(0);
  };
  const view = useRef({ left: 0, mid: 0, dx: 1, dy: 1 });
  const matches = steps % 2 === 0;
  return (
    <DemoFrame>
      <Stage<{ side: 'start' | 'end'; i: number }>
        height={(w) => (w < 480 ? 330 : 420)}
        label={`${k} paths of ${steps} steps. ${meeting ? `They first meet after ${meeting.t} steps.` : 'They never meet.'}`}
        drag={{
          start: (x, y) => {
            const { left, mid, dx, dy } = view.current;
            for (const [side, list, px] of [['start', starts, left], ['end', ends, left + dx * steps]] as const) {
              const i = list.findIndex((v) => Math.hypot(px - x, mid - v * dy - y) < 20);
              if (i >= 0) return { side, i };
            }
            return null;
          },
          move: (_, y, s) => {
            const height = (view.current.mid - y) / view.current.dy;
            const list = s.side === 'start' ? starts : ends;
            const next = moveEnd(list, s.i, height);
            if (next.join() !== list.join()) renew(s.side === 'start' ? next : starts, s.side === 'start' ? ends : next, steps);
          },
        }}
      >
        {(w, h) => {
          const left = 30;
          const dx = (w - 2 * left) / steps;
          const mid = h / 2;
          const reach = Math.max(5, ...[...paths, starts, ends].flat().map(Math.abs)) + 1;
          const dy = (h / 2 - 16) / reach;
          view.current = { left, mid, dx, dy };
          const X = (t: number) => left + t * dx;
          const Y = (v: number) => mid - v * dy;
          return (
            <>
              {Array.from({ length: steps + 1 }, (_, t) => <line key={t} x1={X(t)} y1={10} x2={X(t)} y2={h - 10} stroke={INK.grid} />)}
              {paths.map((p, i) => {
                const shift = (i - (k - 1) / 2) * 5;
                const cut = meeting && (i === meeting.a || i === meeting.b) ? meeting.t : p.length - 1;
                const line = (from: number, until: number) => p.slice(from, until + 1).map((v, t) => `${X(from + t)},${Y(v) + shift}`).join(' ');
                return (
                  <g key={i}>
                    <polyline points={line(0, cut)} fill="none" stroke={tint(i)} strokeWidth={4} strokeLinejoin="round" />
                    {cut < p.length - 1 && <polyline points={line(cut, p.length - 1)} fill="none" stroke={tint(i)} strokeWidth={4} strokeLinejoin="round" strokeDasharray="9 5" />}
                    {p.map((v, t) => (t > 0 && t < steps && p[t - 1] === p[t + 1] ? (
                      <g key={t} {...pressable(`Path ${LETTERS[i]}, step ${t}: turn this corner over`, () => flip(i, t))}>
                        <circle cx={X(t)} cy={Y(v) + shift} r={Math.max(9, Math.min(15, dx * 0.5))} fill="transparent" />
                        <circle cx={X(t)} cy={Y(v) + shift} r={5} fill={INK.background} stroke={tint(i)} strokeWidth={2} />
                      </g>
                    ) : null))}
                  </g>
                );
              })}
              {meeting && (
                <>
                  <circle cx={X(meeting.t)} cy={Y(meeting.height)} r={15} fill="none" stroke={INK.exact} strokeWidth={2.5} />
                  <Words x={X(meeting.t)} y={Y(meeting.height) + (meeting.height < 3 - reach ? -25 : 26)} size={12} bold>first meeting</Words>
                </>
              )}
              {starts.map((v, i) => <EndHandle key={`s${i}`} x={X(0)} y={Y(v)} colour={tint(i)} label={`Start ${LETTERS[i]} at height ${v}`} onNudge={(by) => renew(moveEnd(starts, i, v + by), ends, steps)}>{LETTERS[i]}</EndHandle>)}
              {ends.map((v, i) => <EndHandle key={`e${i}`} x={X(steps)} y={Y(v)} colour={INK.exact} label={`End ${i + 1} at height ${v}`} onNudge={(by) => renew(starts, moveEnd(ends, i, v + by), steps)}>{String(i + 1)}</EndHandle>)}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={!meeting || !matches} onClick={() => { setPaths(swapTails(paths)); setSwaps(swaps + 1); }}>Swap the tails</ActionButton>
          <ActionButton onClick={() => { setPaths(randomWalks(starts, ends, steps, rng.current) ?? paths); setSwaps(0); }}>Other paths</ActionButton>
          <ActionButton disabled={apart === BigInt(0)} onClick={() => { setPaths(randomApart(starts, ends, steps, rng.current) ?? paths); setSwaps(0); }}>Paths that never meet</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Stepper label="Paths" value={k} min={2} max={4} onChange={(v) => { setK(v); renew(spread(v), spread(v), steps); }} />
          <LabeledSlider label="Steps" min={4} max={20} step={2} value={steps} onValueChange={(v) => renew(spread(k), spread(k), v)} />
        </div>
        <div className="grid items-center justify-items-start gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
          <table className="border-x-2 border-foreground/50 font-mono text-sm tabular-nums" aria-label="Paths from each start to each end">
            <tbody>
              {matrix.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="px-2.5 py-1 text-right" style={to[i] === j ? { color: tint(i), fontWeight: 700 } : undefined}>{full(v)}</td>)}</tr>)}
            </tbody>
          </table>
          <div className="min-w-0 font-mono text-sm leading-7">
            {terms.map((t, i) => (
              <span key={i} className={`mr-2 whitespace-nowrap ${t === mine ? 'rounded bg-accent px-1.5 font-bold' : ''}`} style={{ color: t.sign > 0 ? INK.good : INK.warn }}>{t.sign > 0 ? '+' : '−'} {full(t.ways)}</span>
            ))}
            <span className="whitespace-nowrap text-foreground">= {full(apart)}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(apart)} label="families that never meet, by the determinant" tone="teal" />
          <DemoStat value={full(terms.find((t) => t.to.every((v, i) => v === i))?.ways ?? 0)} label="families with every path at its own end" />
        </div>
        <DemoCallout>
          {!meeting
            ? `These paths never meet, so there are no tails to swap. Such a family has no partner in the sum, and it is counted once, with a plus. There ${apart === BigInt(1) ? 'is' : 'are'} ${ways(apart, 'such family', 'such families')}.`
            : `${swaps ? `Tails swapped: the picture is made of the same steps, but ${LETTERS[meeting.a]} and ${LETTERS[meeting.b]} have traded ends. ` : ''}Path${k > 1 ? 's' : ''} ${LETTERS.slice(0, k).split('').map((c, i) => `${c} → ${to[i] + 1}`).join(', ')}. This family counts ${mine && mine.sign > 0 ? 'plus' : 'minus'} one in the determinant. ${swaps % 2 ? 'Its partner counted the opposite, and the two cancel.' : 'Swap the tails, and see which family cancels it.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
