'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupDigits } from '@/lib/collatz/input';
import { CHAMPIONS, STATE_NAMES, TuringRun, parseMachine } from '@/lib/collatz/turing';
import { PixelSvg, useInView, useLoop } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Busy beaver champions run live. The small champions (2 to 4 states) are drawn as a space-time
 * diagram, one row of tape per step, revealed step by step. The five-state champion runs its
 * 47,176,870 steps in chunks between frames, with a window on the tape around the head; it pauses
 * off screen.
 */

interface Row {
  from: number;
  cells: Uint8Array;
  head: number;
  state: number;
}

const BB5_CHUNK = 1_500_000;
const WINDOW = 41;

function history(code: string): Row[] {
  const run = new TuringRun(code, 64);
  const rows: Row[] = [];
  const snap = () => {
    const { from, cells } = run.nonBlank();
    rows.push({ from, cells, head: run.position, state: run.state });
  };
  snap();
  while (!run.halted && run.steps < 1000) {
    run.run(1);
    snap();
  }
  return rows;
}

export function TuringMachineDemo({ bb5Chunk = BB5_CHUNK }: { bb5Chunk?: number }) {
  const [id, setId] = useState('bb4');
  const champion = CHAMPIONS.find((c) => c.id === id) ?? CHAMPIONS[0];
  const big = champion.id === 'bb5';
  return (
    <DemoFrame>
      <div className="p-3 pb-0" style={{ background: INK.background }}>
        <OptionGroup aria-label="Machine" options={CHAMPIONS.map((c) => ({ value: c.id, label: c.label }))} value={id} onValueChange={setId} />
      </div>
      {big ? <BigRun code={champion.code} chunk={bb5Chunk} expectedSteps={champion.steps} expectedOnes={champion.ones} /> : <SmallRun key={champion.id} code={champion.code} note={champion.note} />}
    </DemoFrame>
  );
}

function TransitionTable({ code, state, symbol }: { code: string; state: number; symbol: number }) {
  const m = parseMachine(code);
  return (
    <div className="overflow-x-auto">
      <table className="text-xs tabular-nums" aria-label="Transition table">
        <thead>
          <tr style={{ color: INK.dim }}>
            <th className="px-2 text-left font-normal">state</th>
            <th className="px-2 font-normal">reads 0</th>
            <th className="px-2 font-normal">reads 1</th>
          </tr>
        </thead>
        <tbody>
          {m.map((row, s) => (
            <tr key={s}>
              <td className="px-2" style={{ color: INK.text }}>
                {STATE_NAMES[s]}
              </td>
              {row.map((t, sym) => {
                const live = s === state && sym === symbol;
                return (
                  <td key={sym} className="px-2 text-center font-mono" style={{ color: live ? INK.highlight : INK.dim, fontWeight: live ? 700 : 400 }}>
                    {t === null ? 'halt' : `${t.write}${t.move > 0 ? 'R' : 'L'}${t.next < 0 ? 'H' : STATE_NAMES[t.next]}`}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SmallRun({ code, note }: { code: string; note: string }) {
  const rows = useMemo(() => history(code), [code]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const acc = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const last = rows.length - 1;
  useLoop(box, playing, (dt) => {
    acc.current += dt * Math.max(8, last / 4);
    const k = Math.floor(acc.current);
    if (k > 0) {
      acc.current -= k;
      setT((v) => {
        const next = Math.min(last, v + k);
        if (next >= last) setPlaying(false);
        return next;
      });
    }
  });
  const lo = Math.min(...rows.map((r) => Math.min(r.from, r.head)));
  const hi = Math.max(...rows.map((r) => Math.max(r.from + r.cells.length - 1, r.head)));
  const row = rows[Math.min(t, last)];
  const symbolAt = (r: Row, i: number) => (i >= r.from && i < r.from + r.cells.length ? r.cells[i - r.from] : 0);
  const ones = row.cells.reduce((a, b) => a + b, 0);
  const halted = t >= last;

  const callout = halted
    ? `Halted after ${last} steps with ${ones} ones on the tape. ${note} No machine with this many states that halts runs longer; proving that means showing every other machine either halts sooner or never halts.`
    : t === 0
      ? `A blank tape and the head (yellow outline) in state A. Each step reads the cell under the head, writes, moves one cell and changes state, following the highlighted entry of the table. The faint pattern is the whole run to come. Step through or play.`
      : `Step ${t} of ${last}: state ${STATE_NAMES[row.state]}, ${ones} ones so far. Time runs down the diagram; each row is the tape after one more step.`;

  return (
    <>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg
          height={(w) => {
            const cols = hi - lo + 1;
            const cell = Math.max(2, Math.min(14, (w - 20) / cols, 440 / rows.length));
            return rows.length * cell + 8;
          }}
          label={`Space-time diagram: the tape after each of the first ${t} steps, ones in blue, the head outlined in yellow.`}
        >
          {(w) => {
            const cols = hi - lo + 1;
            const cell = Math.max(2, Math.min(14, (w - 20) / cols, 440 / rows.length));
            const x0 = (w - cols * cell) / 2;
            return (
              <>
                {/* The whole run, faint, so the diagram has its shape before Play; revealed rows draw over it. */}
                <rect x={x0 - 1} y={3} width={cols * cell + 2} height={rows.length * cell + 2} fill="none" stroke={INK.grid} strokeWidth={1} />
                <g opacity={0.22}>
                  {rows.slice(t + 1).map((r, kk) => {
                    const k = t + 1 + kk;
                    return Array.from({ length: cols }, (_, j) => {
                      const i = lo + j;
                      return symbolAt(r, i) ? <rect key={`${k}-${j}`} x={x0 + j * cell} y={4 + k * cell} width={cell - (cell > 4 ? 1 : 0)} height={cell - (cell > 4 ? 1 : 0)} fill={INK.orbit} /> : null;
                    });
                  })}
                </g>
                {rows.slice(0, t + 1).map((r, k) => (
                  <g key={k}>
                    {Array.from({ length: cols }, (_, j) => {
                      const i = lo + j;
                      return symbolAt(r, i) ? <rect key={j} x={x0 + j * cell} y={4 + k * cell} width={cell - (cell > 4 ? 1 : 0)} height={cell - (cell > 4 ? 1 : 0)} fill={INK.orbit} /> : null;
                    })}
                    {k === t && <rect x={x0 + (r.head - lo) * cell - 0.5} y={4 + k * cell - 0.5} width={cell} height={cell} fill="none" stroke={INK.highlight} strokeWidth={1.5} />}
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <TransitionTable code={code} state={row.state} symbol={symbolAt(row, row.head)} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setT((v) => Math.min(last, v + 1))} disabled={halted}>
            Step
          </ActionButton>
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={halted}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setT(0);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={t} label="Steps" />
          <DemoStat value={ones} label="Ones on the tape" />
          <DemoStat value={halted ? 'halted' : STATE_NAMES[row.state]} label="State" tone={halted ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={halted ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>Format: write, move, next state; H halts after the step. The step count includes the halting step, as in the busy beaver literature.</DemoNote>
      </DemoControls>
    </>
  );
}

function BigRun({ code, chunk, expectedSteps, expectedOnes }: { code: string; chunk: number; expectedSteps: number; expectedOnes: number }) {
  const run = useRef<TuringRun | null>(null);
  if (run.current === null) run.current = new TuringRun(code);
  const [, setVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const visible = useInView(box);

  useEffect(() => {
    if (!running || !visible) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const m = run.current;
      if (!live || !m) return;
      m.run(chunk);
      setVersion((v) => v + 1);
      if (m.halted) setRunning(false);
      else timer = setTimeout(tick, 0);
    };
    timer = setTimeout(tick, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [running, visible, chunk]);

  const r = run.current;
  const pos = r.position;
  const cells = Array.from({ length: WINDOW }, (_, j) => r.cell(pos - (WINDOW >> 1) + j));
  const span = r.nonBlank().cells.length;
  const done = r.halted;
  const callout = done
    ? `Halted after ${groupDigits(r.steps)} steps with ${groupDigits(r.ones)} ones, the values ${r.steps === expectedSteps && r.ones === expectedOnes ? 'Heiner Marxen and Jürgen Buntrock found in 1989 (published 1990)' : 'expected'}. In 2024 the bbchallenge collaboration proved, with a proof checked in Coq, that no other five-state machine that halts runs longer: BB(5) = 47,176,870. Most of the work was proving that every other machine either halts sooner or never halts; at six states, some of those questions are Collatz-like and open.`
    : r.steps === 0
      ? 'The five-state champion. Press Run: it takes 47,176,870 steps, computed here in chunks of about a million between frames.'
      : `${groupDigits(r.steps)} steps so far (${((100 * r.steps) / expectedSteps).toFixed(1)}%), ${groupDigits(r.ones)} ones, state ${STATE_NAMES[r.state]}. The machine builds long blocks of ones and sweeps back and forth over them, which is why the step count is so much larger than the tape.`;

  return (
    <>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={52} label={`The ${WINDOW} cells around the head; ones in blue, the head outlined in yellow.`}>
          {(w) => {
            const cell = Math.min(18, (w - 8) / WINDOW);
            const x0 = (w - WINDOW * cell) / 2;
            return (
              <>
                {cells.map((c, j) => (
                  <rect key={j} x={x0 + j * cell} y={10} width={cell - 1} height={cell - 1} fill={c ? INK.orbit : INK.panel} />
                ))}
                <rect x={x0 + (WINDOW >> 1) * cell - 1} y={9} width={cell + 1} height={cell + 1} fill="none" stroke={INK.highlight} strokeWidth={2} />
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${Math.min(100, (100 * r.steps) / expectedSteps)}%`, background: done ? INK.holds : INK.orbit }} />
        </div>
        <TransitionTable code={code} state={r.state} symbol={r.cell(pos)} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((v) => !v)} disabled={done}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              run.current = new TuringRun(code);
              setVersion((v) => v + 1);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={groupDigits(r.steps)} label="Steps" />
          <DemoStat value={groupDigits(r.ones)} label="Ones on the tape" />
          <DemoStat value={groupDigits(span)} label="Width of the written tape" />
          <DemoStat value={done ? 'halted' : STATE_NAMES[r.state]} label="State" tone={done ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={done ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>The run is exact: a typed-array tape that grows as needed, about a million steps per chunk, paused while the demo is off screen.</DemoNote>
      </DemoControls>
    </>
  );
}
