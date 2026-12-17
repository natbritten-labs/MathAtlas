import { describe, expect, it } from 'vitest';
import { INSTRUCTIONS, decode, disassemble, encode, fields, regNumber, type Instr } from '@/lib/computers/riscv-isa';
import { DATA_BASE, STACK_TOP, assemble, parseImmediate } from '@/lib/computers/assembler';
import { CONTROL_TABLE, branchTrace, createMachine, memoryTrace, run, step } from '@/lib/computers/cpu';
import { createPipeline, cpi, pipelineStep, runPipeline } from '@/lib/computers/pipeline';
import { EXAMPLES, FACTORIAL_RECURSIVE } from '@/lib/computers/programs';

const word = (src: string) => {
  const p = assemble(src);
  expect(p.errors).toEqual([]);
  return p.text[0];
};

describe('encoding', () => {
  // Reference encodings, worked from the field layouts in the RISC-V Unprivileged ISA manual
  // (chapter 2) and matching the output of the GNU assembler for these instructions.
  const KNOWN: [string, number][] = [
    ['nop', 0x00000013],
    ['addi a0, a0, 1', 0x00150513],
    ['li a0, 5', 0x00500513],
    ['addi sp, sp, -16', 0xff010113],
    ['add a0, a0, a1', 0x00b50533],
    ['sub a0, a0, a1', 0x40b50533],
    ['add x1, x2, x3', 0x003100b3],
    ['and t0, t1, t2', 0x007372b3],
    ['sra a0, a0, a1', 0x40b55533],
    ['slli a0, a0, 2', 0x00251513],
    ['srai a0, a0, 1', 0x40155513],
    ['lw a0, 0(sp)', 0x00012503],
    ['lw ra, 12(sp)', 0x00c12083],
    ['sw ra, 12(sp)', 0x00112623],
    ['sb a1, -1(a0)', 0xfeb50fa3],
    ['lbu t0, 3(a1)', 0x0035c283],
    ['lui a0, 0x12345', 0x12345537],
    ['auipc t0, 0', 0x00000297],
    ['ret', 0x00008067],
    ['jalr ra, 0(t0)', 0x000280e7],
    ['ecall', 0x00000073],
    ['ebreak', 0x00100073],
    ['slt t0, a0, a1', 0x00b522b3],
    ['sltiu a0, a0, 1', 0x00153513],
    ['xori a0, a0, -1', 0xfff54513],
  ];
  it.each(KNOWN)('%s', (src, expected) => {
    expect(word(src) >>> 0).toBe(expected);
  });

  it('encodes branch and jump offsets in their scrambled bit order', () => {
    // beqz a0, +8
    expect(word('beq a0, zero, 8')).toBe(0x00050463);
    // bne a0, a1, -4
    expect(word('bne a0, a1, -4')).toBe(0xfeb51ee3);
    // jal ra, +2048: imm[11] lands in bit 20
    expect(word('jal ra, 2048')).toBe(0x001000ef);
    // jal zero, -8
    expect(word('jal zero, -8')).toBe(0xff9ff06f);
    expect(word('blt a0, a1, 4094') >>> 0).toBe(0x7eb54fe3);
    expect(word('bge a0, a1, -4096') >>> 0).toBe(0x80b55063);
  });

  it('round-trips every supported instruction through encode, decode and disassemble', () => {
    const imms: Record<string, number[]> = {
      I: [-2048, -1, 0, 1, 2047],
      S: [-2048, -5, 0, 7, 2047],
      B: [-4096, -2, 0, 2, 4094],
      J: [-1048576, -2, 0, 2048, 1048574],
      U: [0, 1, 0x80000, 0xfffff],
    };
    for (const d of INSTRUCTIONS) {
      const shift = ['slli', 'srli', 'srai'].includes(d.name);
      const list = d.format === 'R' || d.cls === 'system' ? [0] : shift ? [0, 1, 31] : imms[d.format];
      for (const imm of list) {
        for (const [rd, rs1, rs2] of [
          [1, 2, 3],
          [31, 0, 17],
          [10, 11, 12],
        ]) {
          const ins: Instr = { name: d.name, rd, rs1, rs2, imm };
          const w = encode(ins);
          const back = decode(w)!;
          expect(back.name, `${d.name} ${imm}`).toBe(d.name);
          if (d.cls !== 'system') {
            if (['op', 'op-imm', 'load', 'jal', 'jalr', 'lui', 'auipc'].includes(d.cls)) expect(back.rd).toBe(rd);
            if (!['jal', 'lui', 'auipc'].includes(d.cls)) expect(back.rs1).toBe(rs1);
            if (['op', 'store', 'branch'].includes(d.cls)) expect(back.rs2).toBe(rs2);
            if (d.format !== 'R') expect(back.imm, `${d.name} imm`).toBe(imm);
          }
          // Disassembly reassembles to the same word (offsets as numbers).
          expect(word(disassemble(w)) >>> 0, disassemble(w)).toBe(w);
        }
      }
    }
  });

  it('splits a word into fields that cover all 32 bits', () => {
    for (const f of ['R', 'I', 'S', 'B', 'U', 'J'] as const) {
      const fs = fields(0xdeadbeef, f);
      const widths = fs.reduce((s, x) => s + x.hi - x.lo + 1, 0);
      expect(widths).toBe(32);
      expect(fs[0].hi).toBe(31);
      expect(fs[fs.length - 1].lo).toBe(0);
    }
  });

  it('rejects words outside the subset', () => {
    expect(decode(0)).toBeNull();
    expect(decode(0xffffffff)).toBeNull();
    expect(decode(0x0000100f)).toBeNull(); // fence.i
    expect(disassemble(0)).toBe('.word 0x00000000');
  });

  it('knows register names', () => {
    expect(regNumber('zero')).toBe(0);
    expect(regNumber('fp')).toBe(8);
    expect(regNumber('s0')).toBe(8);
    expect(regNumber('x31')).toBe(31);
    expect(regNumber('x32')).toBeNull();
    expect(regNumber('t7')).toBeNull();
  });
});

describe('assembler', () => {
  it('parses immediates', () => {
    expect(parseImmediate('0x1F')).toBe(31);
    expect(parseImmediate('-0b101')).toBe(-5);
    expect(parseImmediate("'A'")).toBe(65);
    expect(parseImmediate("'\\n'")).toBe(10);
    expect(parseImmediate('1_000')).toBe(1000);
    expect(parseImmediate('abc')).toBeNull();
    expect(parseImmediate('99999999999')).toBeNull();
  });

  it('expands li into lui + addi when it must, compensating for the sign of the low part', () => {
    for (const v of [0, 1, -1, 2047, -2048, 2048, 0x12345678, -123456789, 0x7fffffff, -2147483648, 0xfffff800, 0x1000, 0xdeadbeef]) {
      const p = assemble(`li a0, ${v}\nli a7, 10\necall`);
      expect(p.errors).toEqual([]);
      const m = createMachine(p);
      run(m, 10);
      expect(m.regs[10], String(v)).toBe(v | 0);
    }
  });

  it('reports errors with line numbers instead of throwing', () => {
    const bad = [
      'addi a0, a0, 5000',
      'add a0, a1',
      'lw a0, a1',
      'beq a0, a1, nowhere',
      'frob a0',
      'x: nop\nx: nop',
      '.word 5',
      '.data\nadd a0, a0, a0',
      'li a0, 99999999999',
      'sw a0, 0(q9)',
      '.data\n.asciz hello',
      'slli a0, a0, 32',
    ];
    for (const src of bad) {
      const p = assemble(src);
      expect(p.errors.length, src).toBeGreaterThan(0);
      expect(p.errors[0].line).toBeGreaterThan(0);
    }
    expect(assemble('addi a0, a0, 5000').errors[0].message).toMatch(/-2048 to 2047.*li/);
  });

  it('lays out data and resolves la', () => {
    const p = assemble('.data\nmsg: .asciz "hi"\nn: .word 7\n.text\nla a0, n\nlw a0, 0(a0)\nli a7, 10\necall');
    expect(p.errors).toEqual([]);
    expect(p.labels.get('msg')).toBe(DATA_BASE);
    expect(p.data.slice(0, 3)).toEqual([104, 105, 0]);
    const m = createMachine(p);
    run(m);
    // n is not word-aligned after a 3-byte string, so the load traps.
    expect(m.error).toMatch(/misaligned lw/);
    const aligned = assemble('.data\nmsg: .asciz "hi"\n.align 2\nn: .word 7\n.text\nla a0, n\nlw a0, 0(a0)\nli a7, 10\necall');
    const m2 = createMachine(aligned);
    run(m2);
    expect(m2.error).toBeNull();
    expect(m2.regs[10]).toBe(7);
  });

  it('refuses an absurdly long program quickly', () => {
    const t0 = Date.now();
    const p = assemble('nop\n'.repeat(5000));
    expect(p.errors.length).toBeGreaterThan(0);
    expect(Date.now() - t0).toBeLessThan(1000);
  });
});

describe('single-cycle machine', () => {
  it.each(EXAMPLES.map((e) => [e.title, e] as const))('runs %s', (_, ex) => {
    const p = assemble(ex.source);
    expect(p.errors).toEqual([]);
    const m = createMachine(p);
    const r = run(m, 100_000);
    expect(r.error).toBeNull();
    expect(r.halted).toBe(true);
    expect(m.regs[10]).toBe(ex.expectA0);
    expect(m.regs[2]).toBe(STACK_TOP); // the stack is balanced
  });

  it('grows the stack during recursion and records each step', () => {
    const p = assemble(FACTORIAL_RECURSIVE.source);
    const m = createMachine(p);
    let lowest = STACK_TOP;
    run(m, 10_000, () => {
      lowest = Math.min(lowest, m.regs[2]);
    });
    expect(STACK_TOP - lowest).toBe(6 * 8); // six frames of two words
  });

  it('reports the datapath for one instruction', () => {
    const m = createMachine(assemble('li t0, 7\nsw t0, -8(sp)\nlw t1, -8(sp)\nbeq t0, t1, 8\nnop\nli a7, 10\necall'));
    step(m);
    const sw = step(m);
    expect(sw.control).toBe(CONTROL_TABLE.store);
    expect(sw.aluResult).toBe(STACK_TOP - 8);
    expect(sw.store).toEqual({ address: STACK_TOP - 8, size: 4, value: 7 });
    const lw = step(m);
    expect(lw.memValue).toBe(7);
    expect(lw.writeback).toEqual({ rd: 6, value: 7, old: 0 });
    const beq = step(m);
    expect(beq.taken).toBe(true);
    expect(beq.nextPc).toBe(beq.pc + 8);
    // Storing at the stack top itself is outside memory.
    const over = createMachine(assemble('sw zero, 0(sp)'));
    expect(step(over).error).toMatch(/outside/);
  });

  it('halts with an error on bad memory accesses and runaway programs, never throwing', () => {
    const cases: [string, RegExp][] = [
      ['li t0, 3\nlw a0, 0(t0)', /misaligned/],
      ['li t0, 0x20000\nlw a0, 0(t0)', /outside/],
      ['li t0, 2\njr t0', /not a multiple of 4/],
      ['nop', /ran past its last instruction/],
      ['li a7, 99\necall', /ecall with a7 = 99/],
      ['li t0, 0x7ffffff0\njr t0', /outside memory/],
    ];
    for (const [src, msg] of cases) {
      const m = createMachine(assemble(src));
      const r = run(m, 1000);
      expect(r.error, src).toMatch(msg);
    }
    const loop = createMachine(assemble('spin: j spin'));
    const r = run(loop, 5000);
    expect(r.outOfSteps).toBe(true);
    expect(r.steps).toBe(5000);
  });

  it('keeps x0 at zero and prints through ecall', () => {
    const m = createMachine(assemble('.data\ns: .asciz "ok"\n.text\nli zero, 5\nli a0, -42\nli a7, 1\necall\nla a0, s\nli a7, 4\necall\nli a0, 33\nli a7, 11\necall\nli a0, 3\nli a7, 93\necall'));
    run(m);
    expect(m.regs[0]).toBe(0);
    expect(m.output).toBe('-42ok!');
    expect(m.exitCode).toBe(3);
  });

  it('collects branch and memory traces', () => {
    const { trace } = branchTrace(assemble(EXAMPLES[0].source));
    expect(trace.length).toBe(10);
    expect(trace.filter((b) => b.taken).length).toBe(9);
    const mt = memoryTrace(assemble(EXAMPLES[3].source));
    expect(mt.trace.length).toBe(8);
    expect(mt.trace[1].address - mt.trace[0].address).toBe(4);
  });
});

describe('five-stage pipeline', () => {
  const both = (src: string, forwarding: boolean) => {
    const p = assemble(src);
    const m = createMachine(p);
    run(m, 200_000);
    const pipe = createPipeline(p, { forwarding });
    runPipeline(pipe, 1_000_000);
    return { m, pipe };
  };

  it.each(EXAMPLES.map((e) => [e.title, e] as const))('gives the same results as the single-cycle machine: %s', (_, ex) => {
    for (const forwarding of [true, false]) {
      const { m, pipe } = both(ex.source, forwarding);
      expect(pipe.done).toBe(true);
      expect(pipe.machine.error).toBeNull();
      expect(Array.from(pipe.machine.regs)).toEqual(Array.from(m.regs));
      expect(Buffer.from(pipe.machine.mem).equals(Buffer.from(m.mem))).toBe(true);
      expect(pipe.machine.output).toBe(m.output);
      expect(pipe.committed).toBe(m.steps);
    }
  });

  it('needs five cycles to fill and then finishes one instruction per cycle without hazards', () => {
    const src = 'addi t0, zero, 1\naddi t1, zero, 2\naddi t2, zero, 3\naddi t3, zero, 4\nli a7, 10\necall';
    const { pipe } = both(src, true);
    // 6 instructions: 4 cycles to fill, then one per cycle.
    expect(pipe.cycle).toBe(6 + 4);
    expect(pipe.stalls).toBe(0);
  });

  it('forwards an ALU result to the next instruction without stalling', () => {
    const { pipe } = both('addi t0, zero, 5\nadd t1, t0, t0\nadd a0, t1, t0\nli a7, 10\necall', true);
    expect(pipe.stalls).toBe(0);
    expect(pipe.machine.regs[10]).toBe(15);
    expect(pipe.cycles.some((c) => c.forwards.some((f) => f.from === 'EX/MEM'))).toBe(true);
    expect(pipe.cycles.some((c) => c.forwards.some((f) => f.from === 'MEM/WB'))).toBe(true);
  });

  it('stalls one cycle for a load followed by a use, and two without forwarding', () => {
    const src = 'li t0, 9\nsw t0, -4(sp)\nlw t1, -4(sp)\nadd a0, t1, t1\nli a7, 10\necall';
    const fw = both(src, true).pipe;
    const nofw = both(src, false).pipe;
    expect(fw.machine.regs[10]).toBe(18);
    expect(nofw.machine.regs[10]).toBe(18);
    expect(fw.stalls).toBe(1);
    expect(nofw.stalls).toBeGreaterThan(fw.stalls);
  });

  it('flushes two instructions on a taken branch', () => {
    const src = 'li t0, 1\nnop\nnop\nnop\nbnez t0, skip\nli a0, 99\nli a0, 98\nskip:\nli a7, 10\necall';
    const { pipe, m } = both(src, true);
    expect(pipe.flushes).toBe(1);
    expect(pipe.machine.regs[10]).toBe(m.regs[10]);
    expect(pipe.fetched.filter((f) => f.squashed).length).toBeGreaterThanOrEqual(2);
  });

  it('reports faults precisely and stops runaway programs', () => {
    const { pipe } = both('li t0, 3\nlw a0, 0(t0)', true);
    expect(pipe.machine.error).toMatch(/misaligned/);
    const loop = createPipeline(assemble('spin: j spin'), { forwarding: true });
    const r = runPipeline(loop, 3000);
    expect(r.done).toBe(false);
    expect(loop.cycles.length).toBeLessThanOrEqual(400);
    expect(cpi(loop)).toBeGreaterThan(2);
  });

  it('records stage occupancy each cycle', () => {
    const p = createPipeline(assemble('nop\nnop\nli a7, 10\necall'), { forwarding: true });
    const recs = [pipelineStep(p)!, pipelineStep(p)!, pipelineStep(p)!];
    expect(recs[0].stages.IF).toBe(0);
    expect(recs[1].stages.ID).toBe(0);
    expect(recs[2].stages.EX).toBe(0);
  });
});

describe('datapath wires', () => {
  it('lights the wires each kind of instruction uses', async () => {
    const { activeWires } = await import('@/lib/computers/datapath');
    const m = createMachine(assemble('addi t0, zero, 3\nsw t0, -4(sp)\nlw t1, -4(sp)\nbeq t0, t1, 8\nnop\njal ra, 8\nnop\nli a7, 10\necall'));
    const recs = Array.from({ length: 6 }, () => step(m));
    const [addi, sw, lw, beq, jal] = recs.map(activeWires);
    expect(addi.has('imm-bmux') && addi.has('alu-wb') && addi.has('add4-pcmux')).toBe(true);
    expect(addi.has('alu-dmem')).toBe(false);
    expect(sw.has('rs2-dmem') && sw.has('alu-dmem') && !sw.has('wb-regs')).toBe(true);
    expect(lw.has('dmem-wb') && lw.has('wb-regs')).toBe(true);
    expect(beq.has('tadd-pcmux') && beq.has('rs2-bmux') && !beq.has('add4-pcmux')).toBe(true);
    expect(jal.has('pc-amux') && jal.has('add4-wb') && jal.has('alu-pcmux')).toBe(true);
    expect(activeWires(null).size).toBe(0);
  });
});
