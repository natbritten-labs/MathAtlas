import { describe, expect, it } from 'vitest';
import { assemble } from '@/lib/computers/assembler';
import { createMachine, run } from '@/lib/computers/cpu';
import { createPipeline, pipelineStep, runPipeline } from '@/lib/computers/pipeline';
import { HAZARDS, pipelineChart } from '@/lib/computers/pipeline-chart';

describe('pipeline chart', () => {
  it('draws the five stages in a diagonal for independent instructions', () => {
    const p = createPipeline(assemble('nop\nnop\nnop\nli a7, 10\necall'), {
      forwarding: true,
    });
    for (let i = 0; i < 5; i++) pipelineStep(p);
    const { rows, firstCycle, lastCycle } = pipelineChart(p);
    expect(firstCycle).toBe(1);
    expect(lastCycle).toBe(5);
    expect([...rows[0].cells.entries()].map(([c, cell]) => `${c}${cell.stage}`)).toEqual(['1IF', '2ID', '3EX', '4MEM', '5WB']);
    expect(rows[1].cells.get(2)!.stage).toBe('IF');
  });

  it('the hazards program stalls once with forwarding and more without, and computes 18', () => {
    const prog = assemble(HAZARDS);
    expect(prog.errors).toEqual([]);
    const m = createMachine(prog);
    run(m);
    expect(m.regs[10]).toBe(18);
    const fwd = createPipeline(prog, { forwarding: true });
    runPipeline(fwd);
    expect(fwd.machine.regs[10]).toBe(18);
    expect(fwd.stalls).toBe(1);
    const slow = createPipeline(prog, { forwarding: false });
    runPipeline(slow);
    expect(slow.machine.regs[10]).toBe(18);
    expect(slow.stalls).toBeGreaterThan(4);
    const chart = pipelineChart(fwd, 40, 40);
    const stalledCells = chart.rows.flatMap((r) => [...r.cells.values()]).filter((c) => c.stalled);
    expect(stalledCells.length).toBe(1);
    expect(chart.rows.flatMap((r) => [...r.cells.values()]).some((c) => c.forwarded)).toBe(true);
  });

  it('keeps to the window it is given', () => {
    const p = createPipeline(assemble(HAZARDS), { forwarding: false });
    runPipeline(p);
    const { rows, firstCycle, lastCycle } = pipelineChart(p, 6, 8);
    expect(rows.length).toBe(6);
    expect(lastCycle - firstCycle + 1).toBeLessThanOrEqual(8);
  });
});
