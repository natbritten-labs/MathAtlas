import { describe, expect, it } from 'vitest';
import { bitsOf, fromTwos, negateSteps, parseBase, placeValues, toBase, toTwos, utf8Encode, codePointLabel, hex } from '@/lib/computers/bits';
import { canonicalSop, covers, evalSop, kmapLayout, minimalSop, primeImplicants, segmentTable, SEGMENTS, sopCircuit, sopCost, sopText, type Cell } from '@/lib/computers/boolean';
import { alu, ALU_OPS, shiftAndAdd } from '@/lib/computers/alu';
import { Cache, amat, arrayTrace, columnMajorTrace, linkedListTrace, rowMajorTrace, simulate } from '@/lib/computers/cache';
import { Predictor, runPredictor } from '@/lib/computers/predictor';
import { branchTrace } from '@/lib/computers/cpu';
import { assemble } from '@/lib/computers/assembler';
import { compile, asmText, interpret, parse } from '@/lib/computers/compiler';
import { createMachine, run } from '@/lib/computers/cpu';
import { truthTable } from '@/lib/computers/logic';
import { busValue, readBus, rippleCarryAdder } from '@/lib/computers/circuits';
import { evaluate } from '@/lib/computers/logic';
import { BUBBLE_SORT, SUM_TO_TEN } from '@/lib/computers/programs';
import { regNumber } from '@/lib/computers/riscv-isa';

describe('bits', () => {
  it('converts between bases', () => {
    expect(toBase(255, 2)).toBe('11111111');
    expect(toBase(255, 16)).toBe('FF');
    expect(toBase(0, 2)).toBe('0');
    expect(parseBase('ff', 16)).toBe(BigInt(255));
    expect(parseBase('102', 2)).toBeNull();
    expect(parseBase('', 10)).toBeNull();
    expect(placeValues(13, 2).map((p) => p.value)).toEqual([BigInt(8), BigInt(4), BigInt(0), BigInt(1)]);
  });

  it('wraps two’s complement, so −1 is all ones', () => {
    expect(toTwos(-1, 8)).toBe(BigInt(255));
    expect(fromTwos(255, 8)).toBe(-BigInt(1));
    expect(fromTwos(128, 8)).toBe(-BigInt(128));
    expect(toTwos(128, 8)).toBe(BigInt(128));
    expect(fromTwos(toTwos(127 + 1, 8), 8)).toBe(-BigInt(128)); // overflow wraps
    expect(bitsOf(-2, 4)).toEqual([1, 1, 1, 0]);
    for (let v = -128; v < 128; v++) {
      const { result } = negateSteps(toTwos(v, 8), 8);
      expect(fromTwos(result, 8)).toBe(v === -128 ? -BigInt(128) : BigInt(-v));
    }
  });

  it('encodes UTF-8 exactly as TextEncoder does', () => {
    for (const s of ['A', 'héllo', '€', '日本語', '😀 ok', 'a\u0000b', 'ÿĀ߿ࠀ￿𐀀']) {
      const ours = utf8Encode(s).flatMap((c) => c.bytes);
      expect(ours).toEqual([...new TextEncoder().encode(s)]);
    }
    expect(utf8Encode('é')[0]).toMatchObject({ codePoint: 0xe9, length: 2, bytes: [0xc3, 0xa9] });
    expect(utf8Encode('\ud800x')[0].bytes).toEqual([0xef, 0xbf, 0xbd]); // lone surrogate → U+FFFD
    expect(codePointLabel(0x1f600)).toBe('U+1F600');
    expect(hex(-1, 2)).toBe('FF');
  });
});

describe('boolean minimisation', () => {
  const tableOf = (n: number, f: (r: number) => Cell) => Array.from({ length: 1 << n }, (_, r) => f(r));

  it('finds a minimal sum of products equal to the table on every row', () => {
    let seed = 99;
    const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let trial = 0; trial < 200; trial++) {
      const n = 2 + (trial % 3);
      const t = tableOf(n, () => (rand() < 0.15 ? 'x' : rand() < 0.5 ? 1 : 0));
      const sop = minimalSop(t, n);
      for (let r = 0; r < 1 << n; r++) if (t[r] !== 'x') expect(evalSop(sop, r)).toBe(t[r] === 1);
      expect(sop.length).toBeLessThanOrEqual(canonicalSop(t).length);
      // Every chosen term is a prime implicant.
      const primes = primeImplicants(t, n);
      for (const term of sop) expect(primes.some((p) => p.mask === term.mask && (p.value & ~p.mask) === (term.value & ~term.mask))).toBe(true);
    }
  });

  it('minimises textbook examples', () => {
    // Majority of three: AB + AC + BC.
    const maj = tableOf(3, (r) => ((r & 1) + ((r >> 1) & 1) + ((r >> 2) & 1) >= 2 ? 1 : 0));
    expect(sopText(minimalSop(maj, 3), ['A', 'B', 'C'])).toBe('A·B + A·C + B·C');
    // XOR cannot be simplified.
    const x = tableOf(2, (r) => ((r ^ (r >> 1)) & 1 ? 1 : 0));
    expect(minimalSop(x, 2).length).toBe(2);
    // Constant 1 is the empty product.
    expect(sopText(minimalSop([1, 1, 1, 1], 2), ['A', 'B'])).toBe('1');
    expect(sopText(minimalSop([0, 0, 0, 0], 2), ['A', 'B'])).toBe('0');
    // A 6-variable parity function has 32 terms and must not hang.
    const parity = tableOf(6, (r) => (r.toString(2).split('1').length % 2 === 0 ? 1 : 0));
    expect(minimalSop(parity, 6).length).toBe(32);
  });

  it('lays out Karnaugh maps in Gray order', () => {
    const k = kmapLayout(4);
    expect(k.cells.map((row) => row.map((c) => c.toString(2).padStart(4, '0')))[1]).toEqual(['0100', '0101', '0111', '0110']);
    for (const row of k.cells) for (let c = 0; c + 1 < row.length; c++) expect((row[c] ^ row[c + 1]).toString(2).split('1').length - 1).toBe(1);
  });

  it('builds the circuit for a sum of products, and a 7-segment decoder that works', () => {
    const names = ['D3', 'D2', 'D1', 'D0'];
    for (const seg of SEGMENTS) {
      const t = segmentTable(seg);
      const sop = minimalSop(t, 4);
      const c = sopCircuit(sop, names, seg);
      const rows = truthTable(c)!;
      for (let d = 0; d <= 9; d++) expect(rows[d].outputs[0], `${seg} ${d}`).toBe(t[d]);
      expect(sopCost(sop, names).gates).toBeLessThan(sopCost(canonicalSop(t), names).gates);
    }
    expect(covers({ value: 0b100, mask: 0b011 }, 0b110)).toBe(true);
  });
});

describe('ALU', () => {
  const s = (v: number) => BigInt(v);
  it('sets flags as hand-checked', () => {
    // 8-bit: 127 + 1 overflows to −128.
    expect(alu('ADD', s(127), s(1), 8).flags).toEqual({ Z: false, N: true, C: false, V: true });
    // 255 + 1 = 0 with carry, no signed overflow (−1 + 1 = 0).
    expect(alu('ADD', s(255), s(1), 8).flags).toEqual({ Z: true, N: false, C: true, V: false });
    // 5 − 5 = 0: carry set (no borrow).
    expect(alu('SUB', s(5), s(5), 8).flags).toEqual({ Z: true, N: false, C: true, V: false });
    // 3 − 5 = −2: borrow, so carry clear.
    expect(alu('SUB', s(3), s(5), 8)).toMatchObject({ result: BigInt(254), flags: { Z: false, N: true, C: false, V: false } });
    // −128 − 1 overflows to 127.
    expect(alu('SUB', s(128), s(1), 8).flags).toEqual({ Z: false, N: false, C: true, V: true });
    // Subtraction feeds ~B with carry in 1.
    expect(alu('SUB', s(10), s(3), 8)).toMatchObject({ result: BigInt(7), adderB: BigInt(252), carryIn: 1 });
  });

  it('computes every operation like JavaScript’s 32-bit integers', () => {
    const vals = [0, 1, -1, 5, -7, 31, 32, 0x7fffffff, -0x80000000, 123456789, -987654321];
    for (const a of vals) {
      for (const b of vals) {
        const u = (x: number) => BigInt(x >>> 0);
        const r = (op: (typeof ALU_OPS)[number]) => Number(BigInt.asIntN(32, alu(op, u(a), u(b), 32).result));
        expect(r('ADD')).toBe((a + b) | 0);
        expect(r('SUB')).toBe((a - b) | 0);
        expect(r('AND')).toBe(a & b);
        expect(r('OR')).toBe(a | b);
        expect(r('XOR')).toBe(a ^ b);
        expect(r('SLL')).toBe(a << (b & 31));
        expect(r('SRL')).toBe((a >>> (b & 31)) | 0);
        expect(r('SRA')).toBe(a >> (b & 31));
        expect(r('SLT')).toBe(a < b ? 1 : 0);
        expect(r('SLTU')).toBe(a >>> 0 < b >>> 0 ? 1 : 0);
      }
    }
  });

  it('agrees with the gate-level ripple adder', () => {
    const c = rippleCarryAdder(8);
    for (let a = 0; a < 256; a += 7) {
      for (let b = 0; b < 256; b += 5) {
        const v = evaluate(c, { ...busValue('A', 8, a), ...busValue('B', 8, b), Cin: 0 });
        const r = alu('ADD', s(a), s(b), 8);
        expect(readBus((id) => v.get(id)!, 'S', 8)).toBe(r.result);
        expect(v.get('Cout')).toBe(r.flags.C ? 1 : 0);
      }
    }
  });

  it('multiplies by shift and add', () => {
    for (const [a, b] of [
      [13, 11],
      [255, 255],
      [0, 7],
      [6, 0],
    ]) {
      const steps = shiftAndAdd(s(a), s(b), 8);
      expect(steps).toHaveLength(8);
      expect(steps[7].product).toBe(BigInt(a * b));
    }
    expect(shiftAndAdd(BigInt(13), BigInt(11), 4).filter((x) => x.bit === 1).map((x) => x.addend)).toEqual([BigInt(13), BigInt(26), BigInt(104)]);
  });
});

describe('cache', () => {
  it('counts hits on hand-traced patterns', () => {
    // Direct-mapped, 4 sets of 16-byte blocks. 0 and 64 map to set 0 and evict each other.
    const dm = { sets: 4, ways: 1, blockSize: 16, policy: 'LRU' as const };
    expect(simulate(dm, [0, 64, 0, 64])).toMatchObject({ hits: 0, misses: 4 });
    // Two ways: both fit.
    expect(simulate({ ...dm, sets: 2, ways: 2 }, [0, 64, 0, 64])).toMatchObject({ hits: 2, misses: 2 });
    // A scan of 4-byte words: one miss per 16-byte block.
    expect(simulate(dm, arrayTrace(64))).toMatchObject({ hits: 48, misses: 16 });
    // LRU vs FIFO on a 2-way set: A B A C A → LRU keeps A.
    const A = 0;
    const B = 32;
    const C = 64;
    const tw = { sets: 1, ways: 2, blockSize: 16 };
    expect(simulate({ ...tw, policy: 'LRU' }, [A, B, A, C, A]).hits).toBe(2);
    expect(simulate({ ...tw, policy: 'FIFO' }, [A, B, A, C, A]).hits).toBe(1);
  });

  it('splits addresses into tag, set and offset', () => {
    const c = new Cache({ sets: 8, ways: 2, blockSize: 32, policy: 'LRU' });
    expect(c.split(0x1234)).toEqual({ offset: 0x14, set: (0x1234 >> 5) & 7, tag: 0x1234 >> 8 });
    expect(c.size).toBe(512);
    expect(() => new Cache({ sets: 3, ways: 1, blockSize: 16, policy: 'LRU' })).toThrow();
  });

  it('rewards row-major order and punishes column-major and linked lists', () => {
    const cfg = { sets: 64, ways: 2, blockSize: 64, policy: 'LRU' as const };
    const row = simulate(cfg, rowMajorTrace(128, 128));
    const col = simulate(cfg, columnMajorTrace(128, 128));
    expect(row.hitRate).toBeCloseTo(15 / 16, 5);
    expect(col.hitRate).toBeLessThan(0.1);
    const list = simulate(cfg, linkedListTrace(4096, 16));
    const arr = simulate(cfg, arrayTrace(4096, 16));
    expect(arr.hitRate).toBeGreaterThan(list.hitRate + 0.4);
    expect(linkedListTrace(10).slice().sort((a, b) => a - b)).toEqual(arrayTrace(10, 16));
  });

  it('computes average memory access time', () => {
    expect(amat([{ hitTime: 1, missRate: 0.1 }], 100)).toBe(11);
    expect(amat([{ hitTime: 1, missRate: 0.1 }, { hitTime: 10, missRate: 0.5 }], 100)).toBe(1 + 0.1 * (10 + 50));
  });
});

describe('branch predictors', () => {
  it('a 2-bit counter mispredicts a loop branch once per loop, a 1-bit one twice', () => {
    // A loop branch taken 9 times then not taken, run 5 times.
    const trace = Array.from({ length: 5 }, () => [...Array(9).fill(true), false]).flat().map((taken) => ({ pc: 64, taken }));
    const one = runPredictor({ kind: 'one-bit', tableSize: 16, historyBits: 0 }, trace);
    const two = runPredictor({ kind: 'two-bit', tableSize: 16, historyBits: 0 }, trace);
    expect(50 - two.correct).toBe(5 + 1); // the first warm-up costs two
    expect(50 - one.correct).toBe(1 + 2 * 4 + 1);
    expect(runPredictor({ kind: 'always-taken', tableSize: 1, historyBits: 0 }, trace).correct).toBe(45);
  });

  it('gshare learns an alternating pattern that a 2-bit counter cannot', () => {
    const trace = Array.from({ length: 200 }, (_, i) => ({ pc: 128, taken: i % 2 === 0 }));
    const two = runPredictor({ kind: 'two-bit', tableSize: 64, historyBits: 0 }, trace);
    const gs = runPredictor({ kind: 'gshare', tableSize: 64, historyBits: 4 }, trace);
    expect(two.accuracy).toBeLessThan(0.6);
    expect(gs.accuracy).toBeGreaterThan(0.95);
  });

  it('runs on branch traces from real programs', () => {
    const { trace } = branchTrace(assemble(BUBBLE_SORT.source));
    expect(trace.length).toBeGreaterThan(50);
    const p = new Predictor({ kind: 'two-bit', tableSize: 64, historyBits: 0 });
    for (const b of trace) p.update(b.pc, b.taken);
    expect(p.accuracy).toBeGreaterThan(0.5);
    expect(branchTrace(assemble(SUM_TO_TEN.source)).trace.length).toBe(10);
  });
});

describe('compiler', () => {
  const runCompiled = (src: string, optimise = false) => {
    const c = compile(src, { optimise });
    expect(c.errors).toEqual([]);
    const p = assemble(asmText(c.asm));
    expect(p.errors).toEqual([]);
    const m = createMachine(p);
    const r = run(m, 500_000);
    expect(r.error).toBeNull();
    expect(r.halted).toBe(true);
    return { c, m };
  };

  const PROGRAMS = [
    'x = 6;\ny = 7;\nz = x * y;\nprint(z);',
    'n = 10;\nsum = 0;\nwhile (n > 0) {\n  sum = sum + n;\n  n = n - 1;\n}\nprint(sum);',
    'a = 0;\nb = 1;\ni = 0;\nwhile (i < 20) {\n  t = a + b;\n  a = b;\n  b = t;\n  i = i + 1;\n}\nprint(a);',
    'x = 17;\nif (x >= 10) { print(1); } else if (x == 5) { print(2); } else { print(3); }\nprint(x <= 17);\nprint(x != 17);',
    'n = 27;\nsteps = 0;\nwhile (n != 1) {\n  if ((n & 1) == 0) { n = n >> 1; } else { n = 3 * n + 1; }\n  steps = steps + 1;\n}\nprint(steps);',
    'x = -5;\ny = -x * -3;\nprint(y);\nprint((x << 2) ^ 255 | 1);\nprint(2147483647 + 1);',
    'f = 1;\nk = 10;\nwhile (k) { f = f * k; k = k - 1; }\nprint(f);',
  ];

  it.each(PROGRAMS)('compiled code agrees with the interpreter: %s', (src) => {
    const expected = interpret(parse(src).ast!);
    for (const optimise of [false, true]) {
      const { m, c } = runCompiled(src, optimise);
      expect(m.output).toBe(expected.output);
      for (const [name, reg] of c.registers) {
        expect(m.regs[regNumber(reg)!], name).toBe(expected.vars.get(name) ?? 0);
      }
    }
  });

  it('optimising makes shorter code', () => {
    const src = 'x = 2 + 3 * 4;\ny = x + 1;\nprint(y);';
    expect(compile(src, { optimise: true }).asm.length).toBeLessThan(compile(src).asm.length);
  });

  it('reports errors with positions instead of throwing', () => {
    const cases: [string, RegExp][] = [
      ['x = ;', /expected a number/],
      ['x = 3', /expected “;”/],
      ['while (x) { x = 1;', /never closed/],
      ['x = 99999999999;', /32 bits/],
      ['x = y;', /“y” is never given a value/],
      ['x = 1 $ 2;', /unexpected character/],
      ['3 = x;', /cannot start/],
      [Array.from({ length: 12 }, (_, i) => `v${i} = ${i};`).join('\n'), /at most 11 variables/],
      ['x = ' + '('.repeat(200) + '1' + ')'.repeat(200) + ';', /nested too deeply/],
      ['x = 1+(1+(1+(1+(1+(1+(1+(1+1)))))));', /temporary registers/],
    ];
    for (const [src, msg] of cases) {
      const c = compile(src);
      expect(c.errors.length, src).toBeGreaterThan(0);
      expect(c.errors[0].message, src).toMatch(msg);
    }
    expect(compile('x'.repeat(7000)).errors[0].message).toMatch(/under/);
  });

  it('an infinite loop compiles and is stopped by the step limit', () => {
    const c = compile('x = 1;\nwhile (1) { x = x + 1; }');
    const m = createMachine(assemble(asmText(c.asm)));
    expect(run(m, 10_000).outOfSteps).toBe(true);
    expect(interpret(c.ast!, 10_000).finished).toBe(false);
  });
});
