/**
 * The classic pipeline diagram from a run of pipeline.ts: one row per fetched instruction, one
 * column per clock cycle, each cell naming the stage the instruction was in. Stalls show as an
 * instruction held in ID for an extra cycle; flushed instructions are marked.
 */
import type { PipelineState, Stage } from './pipeline';

export interface ChartCell {
  stage: Stage;
  /** Held in ID by a stall this cycle. */
  stalled: boolean;
  /** An operand was forwarded into EX this cycle. */
  forwarded: boolean;
}

export interface ChartRow {
  seq: number;
  pc: number;
  text: string;
  squashed: boolean;
  /** Cycle number → cell. */
  cells: Map<number, ChartCell>;
}

/** The newest `maxRows` instructions and the cycles they span (at most `maxCols`, ending at the current cycle). */
export function pipelineChart(p: PipelineState, maxRows = 10, maxCols = 14): { rows: ChartRow[]; firstCycle: number; lastCycle: number } {
  const rows = p.fetched.slice(-maxRows).map((f) => ({
    seq: f.seq,
    pc: f.pc,
    text: f.text,
    squashed: f.squashed,
    cells: new Map<number, ChartCell>(),
  }));
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  for (const c of p.cycles) {
    for (const stage of ['IF', 'ID', 'EX', 'MEM', 'WB'] as Stage[]) {
      const seq = c.stages[stage];
      const row = seq === null ? undefined : bySeq.get(seq);
      if (!row) continue;
      row.cells.set(c.cycle, {
        stage,
        stalled: stage === 'ID' && c.stalled,
        forwarded: stage === 'EX' && c.forwards.length > 0,
      });
    }
  }
  const lastCycle = p.cycle;
  const firstSeen = Math.min(...rows.map((r) => Math.min(...r.cells.keys())).filter(Number.isFinite), lastCycle);
  const firstCycle = Math.max(firstSeen, lastCycle - maxCols + 1, 1);
  return { rows, firstCycle, lastCycle };
}

/** A short program full of hazards: back-to-back dependences and a load used at once. */
export const HAZARDS = `.data
value: .word 7, 0
.text
    li   t0, 5
    addi t1, t0, 1      # needs t0 from the line above
    add  t2, t1, t0     # needs t1 at once
    la   t3, value
    lw   t4, 0(t3)      # a load...
    add  t5, t4, t2     # ...used by the very next instruction
    sw   t5, 4(t3)
    mv   a0, t5
    li   a7, 10
    ecall`;
