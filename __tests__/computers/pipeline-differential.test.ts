import { describe, expect, it } from 'vitest';
import { assemble } from '@/lib/computers/assembler';
import { createMachine, run } from '@/lib/computers/cpu';
import { createPipeline, runPipeline } from '@/lib/computers/pipeline';

/** A small deterministic PRNG so failures reproduce. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REGS = ['t0', 't1', 't2', 'a0', 'a1', 's1'];
const R_OPS = ['add', 'sub', 'and', 'or', 'xor', 'sll', 'srl', 'sra', 'slt', 'sltu'];
const I_OPS = ['addi', 'andi', 'ori', 'xori', 'slti', 'sltiu'];
const SH_OPS = ['slli', 'srli', 'srai'];
const BRANCHES = ['beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu'];

/**
 * A random straight-line-ish program: ALU work on a few registers (so hazards are dense), loads and
 * stores into a small buffer (so load-use and store-forwarding cases occur), forward branches and
 * jumps (so flushes occur), and a bounded loop around the whole body.
 */
function randomProgram(seed: number): string {
  const r = rng(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const n = 12 + Math.floor(r() * 30);
  const lines: string[] = ['  la s0, buf', '  li s2, 3'];
  for (const x of REGS) lines.push(`  li ${x}, ${Math.floor(r() * 4000) - 2000}`);
  lines.push('loop:');
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.3) lines.push(`  ${pick(R_OPS)} ${pick(REGS)}, ${pick(REGS)}, ${pick(REGS)}`);
    else if (k < 0.45) lines.push(`  ${pick(I_OPS)} ${pick(REGS)}, ${pick(REGS)}, ${Math.floor(r() * 4096) - 2048}`);
    else if (k < 0.5) lines.push(`  ${pick(SH_OPS)} ${pick(REGS)}, ${pick(REGS)}, ${Math.floor(r() * 32)}`);
    else if (k < 0.62) {
      const op = pick(['lw', 'lh', 'lhu', 'lb', 'lbu']);
      const align = op === 'lw' ? 4 : op.startsWith('lh') ? 2 : 1;
      lines.push(`  ${op} ${pick(REGS)}, ${align * Math.floor((r() * 32) / align)}(s0)`);
    } else if (k < 0.74) {
      const op = pick(['sw', 'sh', 'sb']);
      const align = op === 'sw' ? 4 : op === 'sh' ? 2 : 1;
      lines.push(`  ${op} ${pick(REGS)}, ${align * Math.floor((r() * 32) / align)}(s0)`);
    } else if (k < 0.86) {
      lines.push(`  ${pick(BRANCHES)} ${pick(REGS)}, ${pick(REGS)}, f${i}`);
      lines.push(`  addi ${pick(REGS)}, ${pick(REGS)}, 1`);
      lines.push(`f${i}:`);
    } else if (k < 0.9) {
      lines.push(`  jal ra, g${i}`);
      lines.push(`  addi ${pick(REGS)}, ra, 3`);
      lines.push(`g${i}:`);
      lines.push(`  add ${pick(REGS)}, ra, ${pick(REGS)}`);
    } else if (k < 0.94) {
      // A load immediately used, the hazard forwarding cannot hide.
      const d = pick(REGS);
      lines.push(`  lw ${d}, ${4 * Math.floor(r() * 8)}(s0)`);
      lines.push(`  ${pick(R_OPS)} ${pick(REGS)}, ${d}, ${d}`);
    } else {
      // An indirect jump through a register computed just before it.
      lines.push(`  la t2, h${i}`);
      lines.push(`  jr t2`);
      lines.push(`  addi a0, a0, 99`);
      lines.push(`h${i}:`);
    }
  }
  lines.push('  addi s2, s2, -1', '  bnez s2, loop');
  lines.push('  li a7, 1', '  ecall', '  li a7, 10', '  ecall');
  lines.push('.data', 'buf: .space 64');
  return lines.join('\n');
}

describe('pipeline against the single-cycle machine on random programs', () => {
  it('gives identical registers, memory, output and instruction counts', () => {
    let stalls = 0;
    let flushes = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const src = randomProgram(seed);
      const prog = assemble(src);
      expect(prog.errors, `seed ${seed}`).toEqual([]);
      const m = createMachine(prog);
      run(m, 100_000);
      expect(m.halted, `seed ${seed}`).toBe(true);
      for (const forwarding of [true, false]) {
        const p = createPipeline(prog, { forwarding });
        runPipeline(p, 1_000_000);
        stalls += p.stalls;
        flushes += p.flushes;
        const tag = `seed ${seed}, forwarding ${forwarding}`;
        expect(p.done, tag).toBe(true);
        expect(p.machine.error, tag).toBe(m.error);
        expect(Array.from(p.machine.regs), tag).toEqual(Array.from(m.regs));
        expect(Buffer.from(p.machine.mem).equals(Buffer.from(m.mem)), tag).toBe(true);
        expect(p.machine.output, tag).toBe(m.output);
        expect(p.committed, tag).toBe(m.steps);
      }
    }
    // The programs really exercise the hazards.
    expect(stalls).toBeGreaterThan(1000);
    expect(flushes).toBeGreaterThan(1000);
  });
});
