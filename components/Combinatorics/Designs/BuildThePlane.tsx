'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { checkBlocks, completeTriples } from '@/lib/combinatorics/designs';
import { DemoCallout, INK, Stage, Words, clamp, pressable, several, tint } from '../shared/kit';

type Spot = readonly [number, number];
const LETTERS = 'ABCDEFGHI';
/** Starting places in a square from −1 to 1. */
const PLACES: Record<number, Spot[]> = {
  6: Array.from({ length: 6 }, (_, i) => [0.85 * Math.sin((i * Math.PI) / 3), -0.85 * Math.cos((i * Math.PI) / 3)]),
  7: [[0, -0.9], [-0.95, 0.75], [0.95, 0.75], [0, 0.75], [0.475, -0.075], [-0.475, -0.075], [0, 0.2]],
  8: Array.from({ length: 8 }, (_, i) => [0.88 * Math.sin((i * Math.PI) / 4), -0.88 * Math.cos((i * Math.PI) / 4)]),
  9: Array.from({ length: 9 }, (_, i) => [((i % 3) - 1) * 0.8, (Math.floor(i / 3) - 1) * 0.8]),
};
const START = [[0, 3, 6], [0, 4, 2]];

/** The rows, columns and wrapped diagonals of a 3 × 3 grid: the tidiest solution for nine points. */
const GRID = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6], [1, 5, 6], [2, 3, 7], [0, 5, 7], [1, 3, 8]];

/** A smooth curve through three points, with the middle one chosen to make the way short. */
function through(p: Spot[]): string {
  const d = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const [a, m, b] = [[1, 0, 2], [0, 1, 2], [0, 2, 1]].map((o) => o.map((i) => p[i])).sort((u, v) => d(u[0], u[1]) + d(u[1], u[2]) - d(v[0], v[1]) - d(v[1], v[2]))[0];
  // A quadratic that passes through the middle point at the time matching its distance.
  const t = clamp(d(a, m) / (d(a, m) + d(m, b)), 0.2, 0.8);
  const c = [0, 1].map((k) => (m[k] - (1 - t) ** 2 * a[k] - t * t * b[k]) / (2 * t * (1 - t)));
  return `M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`;
}

/** Points on which the reader draws lines of three, so that every pair of points lies on exactly one. */
export function BuildThePlane() {
  const [n, setN] = useState(7);
  const [spots, setSpots] = useState<readonly Spot[]>(PLACES[7]);
  const [lines, setLines] = useState<readonly (readonly number[])[]>(START);
  const [picked, setPicked] = useState<readonly number[]>([]);
  const [note, setNote] = useState('');
  const [hint, setHint] = useState<{ a: number; b: number } | null>(null);
  const moved = useRef(false);
  const view = useRef({ x: 0, y: 0, k: 1 });
  const { covered, missing, badMeetings } = useMemo(() => checkBlocks(n, lines), [n, lines]);
  const pairs = (n * (n - 1)) / 2;
  const done = missing === 0;
  const possible = n % 6 === 1 || n % 6 === 3;

  const reset = (m: number, some: readonly (readonly number[])[] = []) => {
    setN(m);
    setSpots(PLACES[m]);
    setLines(some);
    setPicked([]);
    setNote('');
    setHint(null);
  };
  const tap = (i: number) => {
    setHint(null);
    if (picked.includes(i)) {
      setPicked(picked.filter((v) => v !== i));
      return;
    }
    const taken = picked.find((v) => covered[v][i]);
    if (taken !== undefined) {
      setHint({ a: taken, b: i });
      setNote(`${LETTERS[taken]} and ${LETTERS[i]} already lie on a line together. A second one through both is not allowed.`);
      return;
    }
    setNote('');
    const next = [...picked, i];
    if (next.length < 3) {
      setPicked(next);
      return;
    }
    setLines([...lines, next.sort((a, b) => a - b)]);
    setPicked([]);
  };
  const check = () => {
    if (!possible) {
      setNote(n === 8 || n === 6 ? `It cannot be done with ${n} points, whatever you draw. The lines through a point A pair up all the other points, two on each line. But ${n - 1} other points cannot be split into pairs.` : '');
      return;
    }
    const rest = completeTriples(n, lines);
    setNote(rest ? (rest.length ? `Yes, ${rest.length === 1 ? 'one more line does' : `${rest.length} more lines do`} it.` : 'It is finished already.') : 'No. With these lines in place some pair can no longer be joined. Take a line back.');
  };
  const finish = () => {
    const mine = completeTriples(n, lines);
    const rest = n === 9 && !lines.length ? GRID : mine ?? completeTriples(n, []);
    if (!rest) return check();
    setNote(mine ? '' : 'Your lines could not be completed, so this is a fresh solution.');
    setLines(mine ? [...lines, ...rest] : rest);
    setPicked([]);
    setHint(null);
  };
  const nearest = (x: number, y: number) => {
    const { x: ox, y: oy, k } = view.current;
    let best = -1;
    let near = 26;
    spots.forEach((p, i) => {
      const d = Math.hypot(ox + p[0] * k - x, oy + p[1] * k - y);
      if (d < near) [best, near] = [i, d];
    });
    return best;
  };
  const from = useRef<Spot>([0, 0]);
  return (
    <DemoFrame>
      <Stage<number>
        height={(w) => (w < 620 ? w * 0.95 + 26 * (n - 1) + 46 : 440)}
        label={`${n} points with ${several(lines.length, 'line')}. ${missing} of ${pairs} pairs are not joined yet.`}
        drag={{
          start: (x, y) => {
            const i = nearest(x, y);
            if (i < 0) return null;
            moved.current = false;
            from.current = [x, y];
            return i;
          },
          move: (x, y, i) => {
            if (!moved.current && Math.hypot(x - from.current[0], y - from.current[1]) < 7) return;
            moved.current = true;
            const { x: ox, y: oy, k } = view.current;
            setSpots(spots.map((p, j) => (j === i ? [clamp((x - ox) / k, -1.05, 1.05), clamp((y - oy) / k, -1.05, 1.05)] : p)));
          },
          end: (i) => {
            if (!moved.current) tap(i);
          },
        }}
      >
        {(w, h) => {
          const narrow = w < 620;
          const side = narrow ? w * 0.95 : h;
          const k = side / 2 - 34;
          view.current = { x: narrow ? w / 2 : w * 0.34, y: side / 2 + 4, k };
          const at = (i: number): Spot => [view.current.x + spots[i][0] * k, view.current.y + spots[i][1] * k];
          const cell = narrow ? Math.min(30, (w - 40) / n) : Math.min(38, (w * 0.32 - 20) / (n - 1), 330 / n);
          const [tx, ty] = narrow ? [(w - cell * n) / 2 + 6, side + 26] : [w * 0.67, 62];
          const step = narrow ? Math.min(cell, 26) : cell;
          return (
            <>
              {lines.map((l, i) => <path key={l.join()} d={through(l.map(at))} fill="none" stroke={tint(i)} strokeWidth={5} opacity={0.85} strokeLinecap="round" />)}
              {spots.map((_, i) => {
                const [x, y] = at(i);
                const on = picked.includes(i);
                const bad = hint?.a === i || hint?.b === i;
                return (
                  <g key={i} {...pressable(`Point ${LETTERS[i]}${on ? ', chosen' : ''}`, () => {}, { pressed: on, onKey: (key) => { if (key !== 'Enter' && key !== ' ') return false; tap(i); return true; } })} onClick={(e) => { if (e.detail === 0) tap(i); }}>
                    <circle cx={x} cy={y} r={24} fill="transparent" />
                    <circle cx={x} cy={y} r={16} fill={on ? INK.point : INK.panel} stroke={bad ? INK.warn : on ? INK.point : INK.exact} strokeWidth={bad ? 4 : 2.5} />
                    <text x={x} y={y} fontSize={14} fontWeight={700} fill={on ? '#0a0a1a' : INK.text} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{LETTERS[i]}</text>
                  </g>
                );
              })}
              <Words x={narrow ? 14 : tx} y={ty - (narrow ? 14 : 40)} anchor="start" size={11.5} colour={INK.dim}>which line joins each pair</Words>
              {Array.from({ length: n }, (_, r) => Array.from({ length: r }, (_, c) => {
                const which = lines.findIndex((l) => l.includes(r) && l.includes(c));
                const [x, y] = [tx + c * cell, ty + (r - 1) * step];
                return (
                  <g key={`${r}-${c}`}>
                    <rect x={x} y={y} width={cell - 3} height={step - 3} rx={3} fill={which < 0 ? 'none' : tint(which)} stroke={which < 0 ? INK.muted : 'none'} strokeDasharray={which < 0 ? '3 3' : undefined} />
                    {which >= 0 && <text x={x + cell / 2 - 1.5} y={y + step / 2 - 1} fontSize={11} fontWeight={700} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central">{which + 1}</text>}
                  </g>
                );
              }))}
              {Array.from({ length: n - 1 }, (_, i) => (
                <g key={i}>
                  <Words x={tx - 9} y={ty + i * step + step / 2 - 1} size={11}>{LETTERS[i + 1]}</Words>
                  <Words x={tx + i * cell + cell / 2 - 1} y={ty + (n - 1) * step + 8} size={11}>{LETTERS[i]}</Words>
                </g>
              ))}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Points" value={n} onValueChange={(v) => reset(v, v === 7 ? START : [])} options={[6, 7, 8, 9].map((v) => ({ value: v, label: `${v} points` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={check}>Can this be finished?</ActionButton>
          <ActionButton onClick={() => { setLines(lines.slice(0, -1)); setNote(''); setHint(null); }} disabled={!lines.length}>Take a line back</ActionButton>
          <ActionButton onClick={() => reset(n)}>Clear</ActionButton>
          <ActionButton onClick={finish} disabled={!possible}>Finish it</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${pairs - missing} of ${pairs}`} label="pairs joined, three by each line" />
          <DemoStat value={lines.length} label={possible ? `lines; ${pairs / 3} are needed` : 'lines so far'} tone="cyan" />
        </div>
        <DemoCallout>
          {note
            ? note
            : done
              ? n === 7
                ? 'Seven points, seven lines, three points on each line and three lines through each point. Any two points share one line, and any two lines share one point. This is the Fano plane, the smallest projective plane. Drag the points about: the geometry stays the same.'
                : `Twelve lines join all 36 pairs. Here some lines never meet: ${several(badMeetings, 'pair')} of them are parallel. Give each family of parallels a point of its own “at infinity”, and you have the projective plane with 13 points.`
              : picked.length
                ? `${picked.map((i) => LETTERS[i]).join(' and ')} chosen. ${picked.length === 1 ? 'Two' : 'One'} more to make a line.`
                : 'Tap three points to join them by a line. The aim is that every two points lie on exactly one line. A line may bend: only which points it joins matters.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
