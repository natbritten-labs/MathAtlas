import { describe, expect, it } from 'vitest';
import { compileAndRun } from '@/lib/computers/toolchain';
import { PRESETS } from '@/components/HowComputersWork/FromCodeToMachineCode/presets';

describe('compile, assemble and run', () => {
  it('every example agrees with the interpreter, optimised or not, and optimising never runs more instructions', () => {
    for (const p of PRESETS) {
      const plain = compileAndRun(p.source, false);
      const opt = compileAndRun(p.source, true);
      expect(plain.agree, p.id).toBe(true);
      expect(opt.agree, p.id).toBe(true);
      expect(opt.executed).toBeLessThanOrEqual(plain.executed);
      expect(opt.size).toBeLessThanOrEqual(plain.size);
    }
  });
  it('gives the known answers', () => {
    expect(compileAndRun(PRESETS[0].source, false).machineOutput).toBe('-2\n');
    expect(compileAndRun(PRESETS[1].source, true).machineOutput).toBe('55\n');
    expect(compileAndRun(PRESETS[2].source, true).machineOutput).toBe('111\n');
    expect(compileAndRun(PRESETS[4].source, true).machineOutput).toBe('6765\n');
  });
  it('reports errors and stops infinite loops', () => {
    expect(compileAndRun('x = ;', false).errors[0].message).toMatch(/expected/);
    const r = compileAndRun('x = 0;\nwhile (1) { x = x + 1; }', true, 2000);
    expect(r.machineFinished).toBe(false);
    expect(r.interpreterFinished).toBe(false);
    expect(r.agree).toBe(false);
    expect(r.executed).toBe(2000);
  });
});
