'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { assemble } from '@/lib/computers/assembler';
import { createPipeline, cpi, pipelineStep, runPipeline, type Stage } from '@/lib/computers/pipeline';
import { HAZARDS, pipelineChart } from '@/lib/computers/pipeline-chart';
import { SUM_ARRAY, SUM_TO_TEN, BUBBLE_SORT } from '@/lib/computers/programs';
import { INK } from '../shared/palette';

/**
 * The five-stage pipeline running real programs cycle by cycle, drawn as the classic diagram:
 * instructions down the side, clock cycles across. Stalls hold an instruction in ID; a taken
 * branch flushes the two instructions fetched behind it. Forwarding can be switched off.
 */

type Which = 'hazards' | 'sum' | 'array' | 'sort';
const PROGRAMS: Record<Which, { label: string; source: string }> = {
  hazards: { label: 'Hazards', source: HAZARDS },
  sum: { label: 'Sum 1 to 10', source: SUM_TO_TEN.source },
  array: { label: 'Sum an array', source: SUM_ARRAY.source },
  sort: { label: 'Bubble sort', source: BUBBLE_SORT.source },
};

const STAGE_COLOUR: Record<Stage, string> = {
  IF: '#93c5fd',
  ID: '#c084fc',
  EX: '#34d399',
  MEM: '#fbbf24',
  WB: '#f472b6',
};
/** One letter per stage for narrow columns: IF and ID would both read as I. */
const LETTER: Record<Stage, string> = { IF: 'F', ID: 'D', EX: 'E', MEM: 'M', WB: 'W' };
const SHORT: Record<Stage, string> = {
  IF: 'IF',
  ID: 'ID',
  EX: 'EX',
  MEM: 'M',
  WB: 'WB',
};

export function PipelineDemo() {
  const [which, setWhich] = useState<Which>('hazards');
  const [forwarding, setForwarding] = useState(true);
  const [epoch, setEpoch] = useState(0);
  const [, setVersion] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const program = useMemo(() => assemble(PROGRAMS[which].source), [which]);
  const pipe = useMemo(() => createPipeline(program, { forwarding }), [program, forwarding, epoch]); // eslint-disable-line react-hooks/exhaustive-deps
  const totals = useMemo(() => {
    const res = (fw: boolean) => {
      const p = createPipeline(program, { forwarding: fw });
      runPipeline(p, 50_000);
      return {
        cycles: p.cycle,
        committed: p.committed,
        cpi: cpi(p),
        stalls: p.stalls,
        flushes: p.flushes,
      };
    };
    return { on: res(true), off: res(false) };
  }, [program]);

  const advance = (n: number) => {
    for (let i = 0; i < n && !pipe.done; i++) pipelineStep(pipe);
    if (pipe.done) setPlaying(false);
    setVersion((v) => v + 1);
  };
  const acc = useRef(0);
  useLoop(ref, playing && !pipe.done, (dt) => {
    acc.current += dt;
    if (acc.current < 0.5) return;
    acc.current = 0;
    advance(1);
  });

  const chart = pipelineChart(pipe, 10, 14);
  const last = pipe.cycles[pipe.cycles.length - 1];
  const fmt = (x: number) => x.toFixed(2);
  const mine = forwarding ? totals.on : totals.off;

  let callout: React.ReactNode;
  if (pipe.done)
    callout = (
      <>
        Done: {pipe.committed} instructions in {pipe.cycle} cycles, CPI {fmt(cpi(pipe))}. With forwarding the whole program takes {totals.on.cycles} cycles (CPI{' '}
        {fmt(totals.on.cpi)}); without, {totals.off.cycles} (CPI {fmt(totals.off.cpi)}). An ideal pipeline approaches CPI 1: one instruction finishing every cycle, five times the
        throughput of doing one instruction at a time with the same stages.
      </>
    );
  else if (!last)
    callout = (
      <>
        Press Step cycle. Each cycle, every stage works on a different instruction: fetch, decode and read registers, execute, access memory, write back. The architectural result
        is the same as the single-cycle machine’s; only the timing differs.
      </>
    );
  else if (last.stalled)
    callout = (
      <>
        <strong style={{ color: INK.unknown }}>Stall</strong> in cycle {last.cycle}: the instruction in ID needs a register that an older instruction has not produced yet
        {forwarding
          ? ' (a load: its value exists only after MEM, too late to forward to the next instruction’s EX)'
          : ', and without forwarding it must wait until that value is written back'}
        . A bubble goes down the pipeline instead.
      </>
    );
  else if (last.flushed.length)
    callout = (
      <>
        <strong style={{ color: INK.fault }}>Flush</strong> in cycle {last.cycle}: a branch or jump in EX went somewhere other than the next instruction, so the{' '}
        {last.flushed.length} instruction
        {last.flushed.length === 1 ? '' : 's'} fetched behind it {last.flushed.length === 1 ? 'is' : 'are'} thrown away. Fetch guessed “not taken”; every taken branch costs two
        cycles. Branch prediction exists to guess better.
      </>
    );
  else if (last.forwards.length)
    callout = (
      <>
        <strong style={{ color: INK.good }}>Forwarding</strong> in cycle {last.cycle}: {last.forwards.map((f) => `${f.operand} comes straight from ${f.from}`).join(', and ')},
        skipping the wait for write-back. Without it, this instruction would stall.
      </>
    );
  else {
    const inFlight = Object.values(last.stages).filter((s) => s !== null).length;
    callout = (
      <>
        Cycle {last.cycle}: no hazards.{' '}
        {inFlight === 5
          ? 'Five instructions are in flight at once.'
          : `${inFlight === 1 ? 'One instruction is' : `${['No', 'One', 'Two', 'Three', 'Four'][inFlight]} instructions are`} in flight; the other stages hold bubbles while the pipeline fills or drains.`}
      </>
    );
  }

  return (
    <DemoFrame>
      <div ref={ref} className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={24 + 10 * 24} label="Pipeline diagram: instructions down the side, clock cycles across">
          {(w) => {
            const labelW = Math.min(150, w * 0.36);
            const cols = Math.max(1, chart.lastCycle - chart.firstCycle + 1);
            const cw = Math.max(16, Math.min(34, (w - labelW - 6) / Math.max(cols, 8)));
            return (
              <g fontSize={FONT.tick} fontFamily="ui-monospace, monospace">
                {Array.from({ length: cols }, (_, i) => (
                  <text key={i} x={labelW + i * cw + cw / 2} y={14} textAnchor="middle" fill={chart.firstCycle + i === chart.lastCycle ? INK.one : INK.dim}>
                    {chart.firstCycle + i}
                  </text>
                ))}
                {chart.rows.length === 0 && (
                  <text x={w / 2} y={110} textAnchor="middle" fill={INK.dim} fontSize={FONT.label}>
                    <tspan x={w / 2}>Press Step cycle to fetch</tspan>
                    <tspan x={w / 2} dy={FONT.label + 4}>
                      the first instruction.
                    </tspan>
                  </text>
                )}
                {chart.rows.map((r, k) => {
                  const y = 22 + k * 24;
                  return (
                    <g key={r.seq} opacity={r.squashed ? 0.45 : 1}>
                      <text x={2} y={y + 15} fill={r.squashed ? INK.fault : INK.text} textDecoration={r.squashed ? 'line-through' : undefined}>
                        {(() => {
                          // A word fetched past the program's end decodes to nothing ('??' from the pipeline).
                          const text = r.text === '??' ? '(no code)' : r.text;
                          const fit = Math.floor(labelW / 6.7);
                          return text.length > fit ? `${text.slice(0, fit - 1)}…` : text;
                        })()}
                      </text>
                      {[...r.cells.entries()]
                        .filter(([c]) => c >= chart.firstCycle)
                        .map(([c, cell]) => {
                          const x = labelW + (c - chart.firstCycle) * cw;
                          const colour = cell.stalled ? INK.unknown : STAGE_COLOUR[cell.stage];
                          return (
                            <g key={c}>
                              <rect x={x + 1} y={y + 2} width={cw - 2} height={20} rx={3} fill={`${colour}33`} stroke={colour} strokeDasharray={cell.stalled ? '3 2' : undefined} />
                              <text x={x + cw / 2} y={y + 16} textAnchor="middle" fill={colour}>
                                {cw >= 22 ? SHORT[cell.stage] : LETTER[cell.stage]}
                              </text>
                              {cell.forwarded && <circle cx={x + cw - 4} cy={y + 5} r={3} fill={INK.good} />}
                            </g>
                          );
                        })}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Program"
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            setPlaying(false);
          }}
          options={(Object.keys(PROGRAMS) as Which[]).map((k) => ({
            value: k,
            label: PROGRAMS[k].label,
          }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => advance(1)} disabled={pipe.done}>
            Step cycle
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)} disabled={pipe.done}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(50_000)} disabled={pipe.done}>
            Run to the end
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setEpoch((e) => e + 1);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton
            pressed={forwarding}
            onPressedChange={(v) => {
              setForwarding(v);
              setPlaying(false);
            }}
          >
            Forwarding
          </ToggleButton>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={pipe.cycle} label="cycles" />
          <DemoStat value={pipe.committed} label="instructions done" />
          <DemoStat value={pipe.committed ? fmt(cpi(pipe)) : '—'} label="cycles per instruction" />
          <DemoStat value={`${pipe.stalls} / ${pipe.flushes}`} label="stalls / flushes" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Whole program {forwarding ? 'with' : 'without'} forwarding: {mine.cycles} cycles for {mine.committed} instructions. Dashed orange: stalled in ID. Green dot: an operand
          forwarded into EX. Struck through: flushed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
