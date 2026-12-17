'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { Dovetailer, INPUT_A } from '@/lib/computation/dovetail';
import type { CounterInstruction } from '@/lib/computation/counter';
import { INK } from '../shared/palette';

/**
 * Enumerating a semi-decidable set by dovetailing. Counter programs 0, 1, 2, … are admitted one per
 * stage, and every admitted program still running gets one more step per stage. A program is
 * listed (green) the moment it halts. The halting programs all appear eventually, in order of
 * when they finish rather than by number; the looping ones (orange) are never listed, and the
 * enumeration never learns which of the running ones they are.
 */

const PROGRAMS = 400;
const COLS = 20;
const MAX_STAGE = 1500;
/** Stages already run when the demo appears (and after Reset), so the grid is not empty. */
const FIRST_STAGES = 30;
const firstFrame = () => new Dovetailer(PROGRAMS).run(FIRST_STAGES);

export function DovetailDemo() {
  const dt = useRef<Dovetailer | null>(null);
  if (dt.current === null) dt.current = firstFrame();
  const d = dt.current;
  const [, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const acc = useRef(0);

  const advance = (n: number) => {
    for (let k = 0; k < n && d.stage < MAX_STAGE; k++) d.advance();
    if (d.stage >= MAX_STAGE) setPlaying(false);
    bump();
  };
  useLoop(box, playing, (t) => {
    acc.current += t * 40;
    const k = Math.floor(acc.current);
    if (k > 0) {
      acc.current -= k;
      advance(k);
    }
  });

  const recent = [...d.found].slice(-8).reverse();
  let inversions = 0;
  for (let i = 1; i < d.found.length; i++) if (d.found[i] < d.found[i - 1]) inversions++;
  const lastFound = d.found.length ? d.found[d.found.length - 1] : null;
  const shown = sel ?? lastFound;
  const entry = shown !== null ? d.entries[shown] : undefined;
  const longest = d.entries.reduce((m, e) => (e.found !== null ? Math.max(m, e.state.steps) : m), 0);

  let callout: string;
  if (d.stage === FIRST_STAGES) callout = `Each program is a register machine with registers a and b, started with a = ${INPUT_A}. Stage s admits program s − 1 and gives every running program one more step, so nothing is ever waited on for ever. The first ${FIRST_STAGES} stages have run: ${d.found.length} programs listed, ${d.running} still running. Press Play to go on.`;
  else if (d.stage >= MAX_STAGE) callout = `Stage ${d.stage}: ${d.found.length} of the first ${PROGRAMS} programs have been listed as halting. The other ${d.running} are still running and, for these tiny programs, almost all of them loop for ever; but the enumeration itself never finds that out. It lists a set without deciding it.`;
  else callout = `Stage ${d.stage}: ${d.entries.length} programs admitted, ${d.found.length} found to halt, ${d.running} still running. ${inversions > 0 ? `${inversions} times a program was listed before a smaller-numbered one, because it halted sooner: the list comes out in order of finishing, not of number.` : 'So far programs are listed in order of number; wait for one that takes a while to halt.'}`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(w, 420) * (PROGRAMS / COLS / COLS) + 4} label={`The first ${PROGRAMS} programs: green once seen to halt, orange while running, dark before admission. Tap a square to see the program.`}>
          {(w) => {
            const side = Math.min(w, 420);
            const cell = side / COLS;
            const x0 = (w - side) / 2;
            return (
              <>
                {Array.from({ length: PROGRAMS }, (_, i) => {
                  const e = d.entries[i];
                  const fill = !e ? INK.panel : e.found !== null ? INK.accept : INK.open;
                  const justFound = e?.found !== null && e?.found !== undefined && d.stage - e.found < 3;
                  return (
                    <rect
                      key={i}
                      x={x0 + (i % COLS) * cell + 1}
                      y={2 + Math.floor(i / COLS) * cell + 1}
                      width={cell - 2}
                      height={cell - 2}
                      rx={2}
                      fill={fill}
                      opacity={!e ? 1 : e.found !== null ? (justFound ? 1 : 0.75) : 0.35}
                      stroke={i === shown ? INK.current : justFound ? INK.text : 'none'}
                      strokeWidth={i === shown ? 2.5 : 1}
                      onClick={() => setSel(i)}
                      style={{ cursor: 'pointer' }}
                    />
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-xs" style={{ color: INK.dim }}>
              listed so far, newest first
            </div>
            <div className="mt-1 flex flex-wrap gap-1 font-mono text-xs">
              {recent.length === 0 ? (
                <span style={{ color: INK.dim }}>none yet</span>
              ) : (
                recent.map((i) => (
                  <button key={i} type="button" onClick={() => setSel(i)} className="rounded px-1.5 py-0.5" style={{ background: 'rgba(52, 211, 153, 0.15)', color: INK.accept }}>
                    #{i} ({d.entries[i].state.steps} steps)
                  </button>
                ))
              )}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: INK.dim }}>
              {entry ? `program #${entry.index}: ${entry.found !== null ? `halted after ${entry.state.steps} steps, listed at stage ${entry.found}` : `running, ${entry.state.steps} steps so far`}` : shown !== null ? `program #${shown}: not admitted until stage ${shown + 1}` : 'tap a square to see its program'}
            </div>
            {entry && (
              <pre className="mt-1 rounded p-2 text-xs" style={{ background: INK.panel, color: INK.machine }}>
                {entry.program.lines.map((_, k) => `${entry.program.labels[k]}: ${describe(entry.program.instructions[k], entry.program.labels)}`).join('\n')}
              </pre>
            )}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={d.stage >= MAX_STAGE}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(1)} disabled={d.stage >= MAX_STAGE}>
            One stage
          </ActionButton>
          <ActionButton onClick={() => advance(100)} disabled={d.stage >= MAX_STAGE}>
            100 stages
          </ActionButton>
          <ActionButton onClick={() => { dt.current = firstFrame(); setPlaying(false); setSel(null); bump(); }}>Reset</ActionButton>
          <ActionButton onClick={() => setSel((s) => Math.max(0, (s ?? lastFound ?? 1) - 1))} aria-label="Show the previous program">
            ← program
          </ActionButton>
          <ActionButton onClick={() => setSel((s) => Math.min(PROGRAMS - 1, (s ?? lastFound ?? -1) + 1))} aria-label="Show the next program">
            program →
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={d.stage} label="Stage" />
          <DemoStat value={d.found.length} label="Listed as halting" tone="emerald" />
          <DemoStat value={d.running} label="Still running" tone="orange" />
          <DemoStat value={longest} label="Longest halting time found" />
        </div>
        <DemoCallout tone="teal">{callout}</DemoCallout>
        <DemoNote>Programs are numbered by length (1, 2, then 3 instructions), the first instruction varying fastest. INC r adds one and jumps; DEC r subtracts one and jumps, or takes the second jump if r is already 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function describe(ins: CounterInstruction, labels: string[]): string {
  if (ins.op === 'halt') return 'HALT';
  if (ins.op === 'inc') return `INC ${ins.reg} ${labels[ins.next]}`;
  return `DEC ${ins.reg} ${labels[ins.next]} ${labels[ins.zero]}`;
}
