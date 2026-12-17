import { describe, expect, it } from 'vitest';
import { instructionPhases, runSingle } from '@/lib/computers/phases';
import { activeWires } from '@/lib/computers/datapath';

describe('instruction phases', () => {
  it('splits a load into phases whose wires cover the instruction exactly', () => {
    const { record, error } = runSingle('lw a0, 4(t0)');
    expect(error).toBeNull();
    expect(record!.memValue).toBe(41);
    const phases = instructionPhases(record);
    expect(phases.map((p) => p.id)).toEqual(['fetch', 'decode', 'execute', 'memory', 'writeback', 'pc']);
    const union = new Set(phases.flatMap((p) => [...p.wires]));
    expect(union).toEqual(activeWires(record));
    expect(phases.find((p) => p.id === 'memory')!.active).toBe(true);
    expect(phases.find((p) => p.id === 'writeback')!.detail).toMatch(/a0 changes from 0 to 41/);
  });

  it('every class of instruction runs and keeps the wire partition', () => {
    for (const ins of ['add a0, t1, t2', 'addi a0, t1, -3', 'sw t1, 8(t0)', 'beq t1, t1, 8', 'bne t1, t1, 8', 'jal ra, 8', 'jalr ra, 0(s0)', 'lui a0, 0x12345', 'auipc a0, 1', 'slli a0, t1, 3']) {
      const { record, error } = runSingle(ins);
      expect(error, ins).toBeNull();
      const phases = instructionPhases(record);
      const union = new Set(phases.flatMap((p) => [...p.wires]));
      expect(union, ins).toEqual(activeWires(record));
    }
    expect(runSingle('add a0, t1, t2').record!.writeback!.value).toBe(12);
    expect(runSingle('beq t1, t1, 8').record!.taken).toBe(true);
    expect(instructionPhases(runSingle('sw t1, 8(t0)').record).find((p) => p.id === 'writeback')!.active).toBe(false);
  });

  it('rejects malformed input with a message', () => {
    for (const bad of ['', 'frob a0', 'li a0, 0x12345678', 'x: add a0, a0, a0', 'addi a0, a0, 99999']) {
      const r = runSingle(bad);
      expect(r.record, bad).toBeNull();
      expect(r.error, bad).toBeTruthy();
    }
    expect(instructionPhases(null)).toEqual([]);
  });
});
