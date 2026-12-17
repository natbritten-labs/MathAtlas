'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, FONT, linear, niceTicks, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { parseTM, TM_PRESETS, TmRun } from '@/lib/computation/turing';
import { INK } from '../shared/palette';

/** Tape symbols: sky blue first, then colours far from the head's yellow. */
const SYMBOL_COLOURS = [INK.symbol, INK.stack, '#f472b6', '#a3e635', '#93c5fd', '#e879f9'];

/**
 * A whole run at a glance: each row is the tape after one more step, so the head's path traces the
 * algorithm. Beside it, the number of steps for inputs of every size from 1 to 12, which shows
 * which machines take linear time and which quadratic.
 */

const MAX_ROWS = 900;

/** The input of size n for each machine. */
export function inputOfSize(id: string, n: number): string {
  switch (id) {
    case 'palindrome': {
      const half = Array.from({ length: Math.ceil(n / 2) }, (_, i) => (i % 3 === 1 ? 'b' : 'a')).join('');
      return half + [...half.slice(0, Math.floor(n / 2))].reverse().join('');
    }
    case 'addition':
      return `${'1'.repeat(Math.ceil(n / 2))}+${'1'.repeat(Math.floor(n / 2))}`;
    default:
      return '1'.repeat(n);
  }
}

interface Row {
  from: number;
  cells: string[];
  head: number;
}

function history(text: string, input: string): { rows: Row[]; halted: boolean; blank: string } {
  const m = parseTM(text);
  const run = new TmRun(m, input);
  const rows: Row[] = [];
  const snap = () => {
    const t = run.tapes[0];
    rows.push({ from: -t.origin, cells: [...t.cells], head: t.head });
  };
  snap();
  while (!run.halted && rows.length < MAX_ROWS) {
    run.step();
    snap();
  }
  return { rows, halted: run.halted, blank: m.blank };
}

function stepsFor(text: string, id: string): number[] {
  const m = parseTM(text);
  return Array.from({ length: 12 }, (_, k) => {
    const run = new TmRun(m, inputOfSize(id, k + 1));
    run.run(100_000);
    return run.steps;
  });
}

const GROWTH: Record<string, string> = {
  increment: 'grow in step with n: the head runs to the right end and back once, about 2n steps. Linear time.',
  addition: 'grow in step with n: one pass to the right and one step back. Linear time.',
  palindrome: 'grow like n²: each round trip crosses the whole remaining word to compare two symbols, and there are about n/2 round trips. Quadratic time.',
  copy: 'grow like n²: every 1 is carried across the whole tape on its own journey. Quadratic time.',
};

export function SpaceTimeDemo() {
  const [id, setId] = useState('palindrome');
  const [n, setN] = useState(6);
  const preset = TM_PRESETS.find((p) => p.id === id)!;
  const input = inputOfSize(id, n);
  const { rows, halted, blank } = useMemo(() => history(preset.text, input), [preset.text, input]);
  const steps = useMemo(() => stepsFor(preset.text, id), [preset.text, id]);
  const symbols = useMemo(() => {
    const s = new Set<string>();
    for (const r of rows) for (const c of r.cells) if (c !== blank) s.add(c);
    return [...s].sort();
  }, [rows, blank]);
  const colourOf = (c: string) => (c === blank ? null : SYMBOL_COLOURS[symbols.indexOf(c) % SYMBOL_COLOURS.length]);
  const lo = Math.min(...rows.map((r) => Math.min(r.from, r.head)));
  const hi = Math.max(...rows.map((r) => Math.max(r.from + r.cells.length - 1, r.head)));
  const cols = hi - lo + 1;
  const last = rows.length - 1;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-[3fr_2fr]" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg
          height={(w) => {
            const cell = Math.max(1.5, Math.min(16, (w - 40) / cols, 460 / rows.length));
            return rows.length * cell + 30;
          }}
          label={`Space-time diagram: the tape after each of ${last} steps, time running down, the head in yellow.`}
        >
          {(w) => {
            const cell = Math.max(1.5, Math.min(16, (w - 40) / cols, 460 / rows.length));
            const x0 = Math.max(30, (w - cols * cell) / 2);
            const showText = cell >= 12;
            return (
              <>
                <text x={4} y={12} fontSize={FONT.tick} fill={INK.dim}>
                  time ↓
                </text>
                <text x={w - 4} y={12} fontSize={FONT.tick} fill={INK.dim} textAnchor="end">
                  tape →
                </text>
                {rows.map((r, k) => (
                  <g key={k}>
                    {r.cells.map((c, j) => {
                      const col = colourOf(c);
                      if (!col) return null;
                      const x = x0 + (r.from + j - lo) * cell;
                      const y = 20 + k * cell;
                      return (
                        <g key={j}>
                          <rect x={x} y={y} width={cell - (cell > 4 ? 1 : 0)} height={cell - (cell > 4 ? 1 : 0)} fill={col} opacity={showText ? 0.3 : 0.85} />
                          {showText && (
                            <text x={x + cell / 2} y={y + cell * 0.75} fontSize={Math.min(12, cell * 0.8)} textAnchor="middle" fill={col} fontFamily="ui-monospace, monospace">
                              {c}
                            </text>
                          )}
                        </g>
                      );
                    })}
                    <rect x={x0 + (r.head - lo) * cell} y={20 + k * cell} width={cell} height={cell} fill="none" stroke={INK.current} strokeWidth={cell > 4 ? 1.4 : 1} />
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <PixelSvg height={260} label={`Steps taken on inputs of size 1 to 12 by the ${preset.label} machine.`}>
          {(w, h) => {
            const box = { left: 46, right: w - 12, top: 22, bottom: h - 36 };
            const max = Math.max(...steps);
            const x = linear(0.5, 12.5, box.left, box.right);
            const y = linear(0, max * 1.1, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[1, 4, 8, 12]} yTicks={niceTicks(0, max * 1.1, 4)} xLabel="input size n" yLabel="steps" />
                {steps.map((s, k) => (
                  <g key={k}>
                    <circle cx={x(k + 1)} cy={y(s)} r={k + 1 === n ? 6 : 4} fill={k + 1 === n ? INK.current : INK.machine} />
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Machine" options={TM_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Input size n" value={n} min={1} max={12} onValueChange={(v) => setN(Math.round(v))} displayValue={`${n} (input ${input})`} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={last} label="Steps" />
          <DemoStat value={cols} label="Tape cells used" />
          <DemoStat value={symbols.join(' ') || '–'} label="Symbols written" />
        </div>
        <DemoCallout tone={halted ? 'teal' : 'orange'}>
          {halted
            ? `On input ${input} the machine takes ${last} steps; the yellow squares trace the head. For this machine the step counts in the chart ${GROWTH[id]}`
            : `The diagram stops after ${MAX_ROWS} rows.`}
        </DemoCallout>
        <DemoNote>Coloured squares are non-blank cells (the first symbol in sky blue, the second in violet); with room, each shows its symbol. Inputs grow as 1ⁿ, or as palindromes over a and b, or as two blocks of 1s for addition.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
