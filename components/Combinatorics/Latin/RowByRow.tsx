'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { full } from '@/lib/combinatorics/exact';
import { LATIN_COUNTS, completeRow, completions } from '@/lib/combinatorics/latin';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, Stage, Words, pressable, several, tint } from '../shared/kit';

const LETTERS = 'ABCDEFGH';
const blank = (n: number) => new Array<number>(n).fill(-1);

/** A Latin square filled from the top; the next row is a matching of columns to symbols, drawn beside it. */
export function RowByRow() {
  const [n, setN] = useState(5);
  const [rows, setRows] = useState<readonly (readonly number[])[]>([[0, 1, 2, 3, 4], [1, 0, 3, 4, 2]]);
  const [now, setNow] = useState<readonly number[]>([2, 3, -1, -1, -1]);
  const [column, setColumn] = useState<number | null>(null);
  const [pull, setPull] = useState<[number, number] | null>(null);
  const rng = useRef(makeRng(13));
  const view = useRef({ X: (i: number) => i, top: 0, bottom: 0 });
  const done = rows.length === n;
  const outcome = useMemo(() => (done ? null : completeRow(rows, now)), [rows, now, done]);
  const stuck = outcome && 'columns' in outcome ? outcome : null;
  const allowed = (j: number, v: number) => !rows.some((r) => r[j] === v);
  const total = useMemo(() => {
    if (!rows.length && now.every((v) => v < 0)) return LATIN_COUNTS[n];
    if (n > 5 && rows.length < 2) return null;
    if (n > 6) return null;
    return completions([...rows, ...(done ? [] : [now]), ...Array.from({ length: Math.max(0, n - rows.length - 1) }, () => blank(n))]);
  }, [rows, now, n, done]);

  const place = (row: readonly number[]) => {
    if (row.every((v) => v >= 0)) {
      setRows([...rows, row]);
      setNow(blank(n));
    } else setNow(row);
    setColumn(null);
  };
  const choose = (j: number, v: number) => {
    if (!allowed(j, v)) return;
    // A symbol taken from another column leaves that column open again.
    place(now.map((x, k) => (k === j ? (x === v ? -1 : v) : x === v ? -1 : x)));
  };
  const change = (m: number) => {
    setN(m);
    setRows([]);
    setNow(blank(m));
    setColumn(null);
  };
  const chosen = now.filter((v) => v >= 0).length;
  return (
    <DemoFrame>
      <Stage<number>
        height={(w) => (w < 620 ? Math.min(w * 0.72, 300) + 260 : 400)}
        label={`A Latin square of order ${n} with ${several(rows.length, 'full row')}. The next row so far: ${now.map((v) => (v < 0 ? 'empty' : LETTERS[v])).join(', ')}.`}
        drag={{
          start: (x, y) => {
            const { X, top } = view.current;
            if (done) return null;
            for (let j = 0; j < n; j++) if (Math.hypot(x - X(j), y - top) < 22) {
              setColumn(j);
              setPull([x, y]);
              return j;
            }
            return null;
          },
          move: (x, y) => setPull([x, y]),
          end: (j) => {
            const { X, bottom } = view.current;
            setPull(null);
            if (!pull) return;
            for (let v = 0; v < n; v++) if (Math.hypot(pull[0] - X(v), pull[1] - bottom) < 28) choose(j, v);
          },
        }}
      >
        {(w, h) => {
          const narrow = w < 620;
          const size = narrow ? Math.min(w * 0.72, 300) : Math.min(h - 40, w * 0.42);
          const cell = size / n;
          const [sx, sy] = narrow ? [(w - size) / 2, 10] : [20, 20];
          const gx = narrow ? 14 : size + 60;
          const gw = narrow ? w - 28 : w - size - 80;
          const X = (i: number) => gx + ((i + 0.5) * gw) / n;
          const [top, bottom] = narrow ? [size + 66, h - 40] : [80, h - 60];
          view.current = { X, top, bottom };
          return (
            <>
              {Array.from({ length: n * n }, (_, k) => {
                const [r, c] = [Math.floor(k / n), k % n];
                const v = r < rows.length ? rows[r][c] : r === rows.length ? now[c] : -1;
                const live = r === rows.length;
                const bad = live && stuck?.columns.includes(c);
                return (
                  <g key={k}>
                    <rect x={sx + c * cell + 1.5} y={sy + r * cell + 1.5} width={cell - 3} height={cell - 3} rx={5} fill={v < 0 ? (live ? INK.panel : 'none') : tint(v)} stroke={bad ? INK.warn : live ? INK.point : INK.grid} strokeWidth={live ? 2 : 1} strokeDasharray={bad ? '4 3' : undefined} />
                    {v >= 0 && <text x={sx + (c + 0.5) * cell} y={sy + (r + 0.5) * cell} fontSize={cell * 0.42} fontWeight={800} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central">{LETTERS[v]}</text>}
                  </g>
                );
              })}
              {done ? <Words x={gx + gw / 2} y={(top + bottom) / 2} size={14} colour={INK.good}>the square is full</Words> : (
                <>
                  <Words x={gx + gw / 2} y={top - 30} size={11.5} colour={INK.dim}>columns: pull a line down to a symbol</Words>
                  {now.map((_, j) => Array.from({ length: n }, (_, v) => {
                    if (!allowed(j, v)) return null;
                    const on = now[j] === v;
                    const hot = column === j;
                    const bad = stuck?.columns.includes(j) && !now.includes(v);
                    return <line key={`${j}-${v}`} x1={X(j)} y1={top} x2={X(v)} y2={bottom} stroke={on ? tint(v) : bad ? INK.warn : hot ? INK.point : INK.muted} strokeWidth={on ? 6 : bad || hot ? 2.5 : 1.2} strokeDasharray={on ? undefined : bad ? '6 4' : undefined} />;
                  }))}
                  {pull && column !== null && <line x1={X(column)} y1={top} x2={pull[0]} y2={pull[1]} stroke={INK.point} strokeWidth={4} />}
                  {now.map((v, j) => (
                    <g key={j} {...pressable(`Column ${j + 1}${v >= 0 ? `, holds ${LETTERS[v]}` : ', empty'}${column === j ? ', chosen' : ''}`, () => setColumn(j), { pressed: column === j })}>
                      <circle cx={X(j)} cy={top} r={22} fill="transparent" />
                      <circle cx={X(j)} cy={top} r={15} fill={column === j ? INK.point : INK.panel} stroke={stuck?.columns.includes(j) ? INK.warn : INK.exact} strokeWidth={2.5} />
                      <text x={X(j)} y={top} fontSize={12} fontWeight={700} fill={column === j ? '#0a0a1a' : INK.text} textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{j + 1}</text>
                    </g>
                  ))}
                  {Array.from({ length: n }, (_, v) => {
                    const can = column !== null && allowed(column, v);
                    return (
                      <g key={v} {...pressable(`Symbol ${LETTERS[v]}${now.includes(v) ? `, in column ${now.indexOf(v) + 1}` : ''}${column === null ? '' : can ? `: put it in column ${column + 1}` : `: already used in column ${column + 1}`}`, () => { if (column !== null) choose(column, v); })} opacity={column === null || can ? 1 : 0.35}>
                        <circle cx={X(v)} cy={bottom} r={22} fill="transparent" />
                        <rect x={X(v) - 15} y={bottom - 15} width={30} height={30} rx={6} fill={tint(v)} stroke={now.includes(v) ? INK.exact : 'none'} strokeWidth={3} />
                        <text x={X(v)} y={bottom} fontSize={14} fontWeight={800} fill="#0a0a1a" textAnchor="middle" dominantBaseline="central" style={{ pointerEvents: 'none' }}>{LETTERS[v]}</text>
                      </g>
                    );
                  })}
                  <Words x={gx + gw / 2} y={bottom + 28} size={11.5} colour={INK.dim}>symbols still allowed in each column</Words>
                </>
              )}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>the row being filled</Key>
          <Key colour={INK.warn} dashed>columns with too few symbols</Key>
        </Legend>
        <OptionGroup aria-label="Order of the square" value={n} onValueChange={change} options={[4, 5, 6, 8].map((v) => ({ value: v, label: `${v} × ${v}` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || !!stuck} onClick={() => { const r = completeRow(rows, now, rng.current); if ('row' in r) place(r.row); }}>{chosen ? 'Finish this row' : 'Fill a random row'}</ActionButton>
          <ActionButton disabled={done || !chosen} onClick={() => { setNow(blank(n)); setColumn(null); }}>Clear this row</ActionButton>
          <ActionButton disabled={!rows.length} onClick={() => { setRows(rows.slice(0, -1)); setNow(blank(n)); setColumn(null); }}>Take a full row back</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DemoStat value={total === null ? '–' : full(total)} label={total === null ? 'ways to finish the square: too long a count to run here' : 'ways to finish the square from here'} />
          <DemoStat value={`${rows.length} of ${n}`} label="rows filled" tone="cyan" />
        </div>
        <DemoCallout>
          {done
            ? 'Full, and you were never forced to go back over a finished row. It works for every size.'
            : stuck
              ? `Stuck. ${stuck.columns.length === 1 ? `Column ${stuck.columns[0] + 1} has` : `Columns ${stuck.columns.map((c) => c + 1).join(', ')} together have`} ${stuck.symbols.length === 0 ? 'no symbol left' : `only ${stuck.symbols.map((v) => LETTERS[v]).join(', ')} left`}, and ${stuck.columns.length === 1 ? 'it needs one' : `${stuck.columns.length} different ones are needed`}. The trouble is in the choices made in this row. Clear it, and a full row is certain to exist.`
              : chosen
                ? 'So far so good: this row can still be completed. Hall’s theorem says it can fail only if some columns together have too few symbols left.'
                : `Every column has ${n - rows.length} ${n - rows.length === 1 ? 'symbol' : 'symbols'} left, and every symbol is wanted by ${n - rows.length} ${n - rows.length === 1 ? 'column' : 'columns'}. That balance guarantees a way to fill the row.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
