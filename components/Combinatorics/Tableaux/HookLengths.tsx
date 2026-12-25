'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { factorial, full, show } from '@/lib/combinatorics/exact';
import { size } from '@/lib/combinatorics/partitions';
import { below, makeRng } from '@/lib/combinatorics/random';
import { hooks, hookWalk, randomTableau, standardCount, standardTableaux } from '@/lib/combinatorics/tableaux';
import { DemoCallout, INK, Key, Legend, Stage, Words, count, pressable, useSimLoop } from '../shared/kit';

const [ROWS, COLS] = [5, 8];
const LISTED = 200;
type Mode = 'hooks' | 'fill';
type Rule = 'walk' | 'corner';

/** A filling in which each next-largest number goes to a corner picked evenly: easy, but not fair. */
function cornerTableau(shape: readonly number[], rng: () => number): number[][] {
  const left = [...shape];
  const out = shape.map((v) => new Array<number>(v).fill(0));
  for (let n = size(shape); n > 0; n--) {
    const corners = left.flatMap((v, r) => (v > (left[r + 1] ?? 0) ? [r] : []));
    const r = corners[below(corners.length, rng)];
    out[r][--left[r]] = n;
  }
  return out;
}

/** A shape to build, the hook of every square, and walks along hooks that fill the shape fairly. */
export function HookLengths() {
  const [rows, setRows] = useState<readonly number[]>([5, 3, 1]);
  const [mode, setMode] = useState<Mode>('hooks');
  const [at, setAt] = useState<[number, number]>([0, 1]);
  const [rule, setRule] = useState<Rule>('walk');
  const [filled, setFilled] = useState<number[][] | null>(null);
  const [walk, setWalk] = useState<[number, number][]>([]);
  const [step, setStep] = useState(0);
  const [tally, setTally] = useState<readonly number[]>([]);
  const [running, setRunning] = useState(false);
  const rng = useRef(makeRng(3));
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const geometry = useRef({ left: 0, top: 0, cell: 1 });
  const n = size(rows);
  const lengths = useMemo(() => hooks(rows), [rows]);
  const total = useMemo(() => standardCount(rows), [rows]);
  const listed = useMemo(() => (total <= BigInt(LISTED) ? new Map(standardTableaux(rows).map((t, i) => [t.join('/'), i])) : null), [rows, total]);
  const drawn = tally.reduce((a, b) => a + b, 0);

  const reset = () => {
    setTally([]);
    setFilled(null);
    setWalk([]);
    setRunning(false);
  };
  const paint = (r: number, c: number, fill: boolean) => {
    const next = Array.from({ length: ROWS }, (_, i) => rows[i] ?? 0);
    if (fill) for (let i = 0; i <= r; i++) next[i] = Math.max(next[i], c + 1);
    else for (let i = r; i < ROWS; i++) next[i] = Math.min(next[i], c);
    const p = next.filter((v) => v > 0);
    if (!p.length || p.join() === rows.join()) return;
    setRows(p);
    setAt([0, 0]);
    reset();
  };
  const draw = (times: number) => {
    const next = tally.length ? [...tally] : new Array<number>(listed?.size ?? 0).fill(0);
    let last: number[][] = [];
    for (let i = 0; i < times; i++) {
      last = (rule === 'walk' ? randomTableau : cornerTableau)(rows, rng.current);
      const k = listed?.get(last.join('/'));
      if (k !== undefined) next[k]++;
    }
    setFilled(last);
    setWalk([]);
    setTally(next);
  };
  const jump = () => {
    // One hook walk on the squares that are still free; its last square takes the largest number left.
    const now = filled && filled.some((r) => r.includes(0)) ? filled.map((r) => [...r]) : rows.map((v) => new Array<number>(v).fill(0));
    const free = now.map((r) => r.filter((v) => !v).length).filter((v) => v > 0);
    const w = hookWalk(free, rng.current);
    const [r, c] = w[w.length - 1];
    now[r][c] = size(free);
    setFilled(now);
    setWalk(w);
    setStep(0);
    clock.current = 0;
  };
  const walking = walk.length > 0 && step < walk.length - 1;
  useSimLoop((dt) => {
    clock.current += dt;
    if (walking) {
      if (clock.current > 0.35) {
        clock.current = 0;
        setStep(step + 1);
      }
    } else if (running && clock.current > 0.06) {
      clock.current = 0;
      draw(Math.max(5, (listed?.size ?? 10)));
      if (drawn > 400 * (listed?.size ?? 1)) setRunning(false);
    }
  }, walking || running, box);

  const inHook = (r: number, c: number) => (r === at[0] && c >= at[1]) || (c === at[1] && r >= at[0]);
  const most = Math.max(1, ...tally);
  const usual = drawn / Math.max(1, tally.length);
  const spread = tally.length > 1 ? Math.max(...tally) / Math.max(1, Math.min(...tally)) : 1;
  const product = lengths.flat().reduce((a, v) => a * BigInt(v), BigInt(1));
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<{ fill: boolean }>
          height={(w) => Math.min(430, ((w - 28) / COLS) * ROWS + 44)}
          label={`A diagram with rows ${rows.join(', ')}. ${mode === 'hooks' ? `Its hook lengths are ${lengths.map((r) => r.join(' ')).join(' / ')}.` : 'Its squares are being filled with numbers.'}`}
          drag={{
            start: (x, y) => {
              const { left, top, cell } = geometry.current;
              const [r, c] = [Math.floor((y - top) / cell), Math.floor((x - left) / cell)];
              if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return null;
              if (c < (rows[r] ?? 0)) {
                if (mode === 'hooks') setAt([r, c]);
                // Press on a square and pull inwards from the edge to take squares away.
                return c === rows[r] - 1 ? { fill: false } : null;
              }
              paint(r, c, true);
              return { fill: true };
            },
            move: (x, y, s) => {
              const { left, top, cell } = geometry.current;
              const [r, c] = [Math.floor((y - top) / cell), Math.floor((x - left) / cell)];
              if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return;
              const inside = c < (rows[r] ?? 0);
              if (s.fill && !inside) paint(r, c, true);
              if (!s.fill && inside && c < rows[r] - 1) paint(r, c + 1, false);
            },
          }}
        >
          {(w, h) => {
            const cell = Math.min((w - 28) / COLS, (h - 44) / ROWS);
            const left = (w - cell * COLS) / 2;
            const top = 34;
            geometry.current = { left, top, cell };
            const centre = ([r, c]: readonly [number, number]) => `${left + (c + 0.5) * cell},${top + (r + 0.5) * cell}`;
            return (
              <>
                <Words x={left} y={16} anchor="start" size={11.5} colour={INK.dim}>pull the edge out or in to change the shape</Words>
                {Array.from({ length: ROWS * COLS }, (_, i) => {
                  const [r, c] = [Math.floor(i / COLS), i % COLS];
                  const inside = c < (rows[r] ?? 0);
                  const [x, y] = [left + c * cell + 1.5, top + r * cell + 1.5];
                  if (!inside) return <rect key={i} x={x} y={y} width={cell - 3} height={cell - 3} rx={5} fill="transparent" stroke={INK.grid} />;
                  const here = r === at[0] && c === at[1];
                  const hook = mode === 'hooks' && inHook(r, c);
                  const v = filled?.[r]?.[c] ?? 0;
                  const target = walk.length > 0 && walk[walk.length - 1][0] === r && walk[walk.length - 1][1] === c;
                  const shown = mode === 'hooks' ? String(lengths[r][c]) : v && !(target && walking) ? String(v) : '';
                  return (
                    <g
                      key={i}
                      {...pressable(mode === 'hooks' ? `Row ${r + 1}, square ${c + 1}: hook of length ${lengths[r][c]}` : `Row ${r + 1}, square ${c + 1}${v ? `: ${v}` : ', empty'}`, () => { if (mode === 'hooks') setAt([r, c]); }, {
                        pressed: mode === 'hooks' ? here : undefined,
                        onKey: (k) => {
                          if (k === 'ArrowRight' && c === rows[r] - 1 && c < COLS - 1) paint(r, c + 1, true);
                          else if (k === 'ArrowLeft' && c === rows[r] - 1) paint(r, c, false);
                          else if (k === 'ArrowDown' && r === rows.length - 1 && r < ROWS - 1) paint(r + 1, 0, true);
                          else return false;
                          return true;
                        },
                      })}
                    >
                      <rect x={x} y={y} width={cell - 3} height={cell - 3} rx={5} fill={hook ? (here ? INK.pointSoft : INK.mainSoft) : INK.panel} stroke={hook ? (here ? INK.point : INK.main) : INK.muted} strokeWidth={hook ? 2 : 1} />
                      <text x={x + cell / 2 - 1.5} y={y + cell / 2 - 1} fontSize={Math.min(22, cell * 0.46)} fontWeight={700} fill={mode === 'fill' ? INK.other : here ? INK.point : INK.text} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{shown}</text>
                    </g>
                  );
                })}
                {mode === 'fill' && walk.length > 0 && (
                  <g style={{ pointerEvents: 'none' }}>
                    <polyline points={walk.slice(0, step + 1).map(centre).join(' ')} fill="none" stroke={INK.point} strokeWidth={3} strokeLinejoin="round" opacity={0.85} />
                    {walk.slice(0, step + 1).map((p, i) => <circle key={i} cx={left + (p[1] + 0.5) * cell} cy={top + (p[0] + 0.5) * cell} r={i === step ? cell * 0.42 : 5} fill={i === step ? 'none' : INK.point} stroke={INK.point} strokeWidth={3} />)}
                  </g>
                )}
              </>
            );
          }}
        </Stage>
        {mode === 'fill' && (
          <Stage height={118} label={drawn ? `How often each of the ${tally.length} fillings came in ${count(drawn)} draws: from ${count(Math.min(...tally))} to ${count(Math.max(...tally))}.` : 'No complete fillings drawn yet.'}>
            {(w, h) => (
              <>
                <Words x={14} y={12} anchor="start" size={11} colour={INK.dim}>{listed ? `how often each of the ${listed.size} fillings came` : `more than ${LISTED} fillings: no bars for this shape`}</Words>
                {listed && tally.map((v, i) => {
                  const step = (w - 28) / tally.length;
                  const high = ((h - 34) * v) / most;
                  return <rect key={i} x={14 + i * step + step * 0.08} y={h - 8 - high} width={step * 0.84} height={high} fill={rule === 'walk' ? INK.good : INK.warn} />;
                })}
                {listed && drawn > 0 && <line x1={14} x2={w - 14} y1={h - 8 - ((h - 34) * usual) / most} y2={h - 8 - ((h - 34) * usual) / most} stroke={INK.exact} strokeWidth={2} strokeDasharray="6 5" />}
                {listed && !drawn && <Words x={w / 2} y={h / 2 + 8} size={12} colour={INK.dim}>press “Draw many fillings”</Words>}
              </>
            )}
          </Stage>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="View" value={mode} onValueChange={(m) => { setMode(m); reset(); }} options={[{ value: 'hooks', label: 'Hook lengths' }, { value: 'fill', label: 'Fill it at random' }]} />
        {mode === 'fill' && (
          <>
            <Legend>
              <Key colour={rule === 'walk' ? INK.good : INK.warn}>times drawn</Key>
              <Key colour={INK.exact} dashed>all equally often</Key>
            </Legend>
            <OptionGroup aria-label="Way to fill" value={rule} onValueChange={(r) => { setRule(r); reset(); }} options={[{ value: 'walk', label: 'Walk along hooks' }, { value: 'corner', label: 'Pick any corner' }]} />
            <div className="flex flex-wrap gap-2">
              {rule === 'walk' && <ActionButton onClick={jump} disabled={running || walking}>One hook walk</ActionButton>}
              <ActionButton onClick={() => draw(1)} disabled={running || walking}>One filling</ActionButton>
              <ActionButton primary onClick={() => (listed ? setRunning(!running) : draw(1))} disabled={!listed || walking}>{running ? 'Stop' : 'Draw many fillings'}</ActionButton>
            </div>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={show(total, 8)} label={`fillings with 1 to ${n}, rising along rows and columns`} />
          <DemoStat value={mode === 'hooks' ? lengths[at[0]][at[1]] : drawn ? count(drawn) : '–'} label={mode === 'hooks' ? 'squares in the marked hook' : 'fillings drawn'} tone="amber" />
        </div>
        <DemoCallout>
          {mode === 'hooks'
            ? `${n}! divided by the product of all hook lengths: ${show(factorial(n), 10)} ÷ ${show(product, 10)} = ${full(total)}. It always comes out whole, though that is far from clear from the formula.`
            : walk.length
              ? walking
                ? 'The walk jumps to a random square further along the hook it stands on.'
                : `The walk ended on a corner after ${walk.length - 1 === 1 ? '1 jump' : `${walk.length - 1} jumps`}, and that corner took the largest number left. ${filled?.some((r) => r.includes(0)) ? 'Walk again on what remains.' : 'The shape is full.'}`
              : drawn >= 20 * (listed?.size ?? 1)
                ? tally.length === 1
                  ? 'This shape has a single filling, so there is nothing to compare. Pull out another corner.'
                  : rule === 'walk'
                    ? `All ${tally.length} fillings come about equally often. The bars differ only by chance, and less and less as you go on.`
                    : spread > 1.6 && !Math.min(...tally)
                      ? 'Picking corners evenly is not fair: some fillings have come many times and others not once so far.'
                      : spread > 1.6
                      ? `Picking corners evenly is not fair: the most common filling came ${spread.toFixed(1)} times as often as the rarest. Walking along hooks puts this right.`
                      : 'For this shape, picking corners evenly happens to come out close to fair. Try one with a long arm and a short leg.'
                : 'Put the largest number in a corner, then the next largest in a corner of what remains, and so on. The question is how to choose the corner.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
