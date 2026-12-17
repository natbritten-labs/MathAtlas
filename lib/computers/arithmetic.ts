/**
 * Column-by-column views of the ALU in alu.ts: the carry into every column of an addition, the
 * two equivalent overflow rules, and every operation's result at once (as the hardware computes
 * them, before a multiplexer keeps one).
 */
import { ALU_OPS, alu, type AluOp, type AluResult } from './alu';

/**
 * Carries of an n-bit addition a + b + cin: element i is the carry into column i, so element 0 is
 * cin and element n is the carry out of the top column.
 */
export function columnCarries(a: bigint, b: bigint, cin: 0 | 1, bits: number): (0 | 1)[] {
  const carries: (0 | 1)[] = [cin];
  let c = cin as number;
  for (let i = 0; i < bits; i++) {
    const s = Number((a >> BigInt(i)) & BigInt(1)) + Number((b >> BigInt(i)) & BigInt(1)) + c;
    c = s >> 1;
    carries.push(c as 0 | 1);
  }
  return carries;
}

export interface OverflowRule {
  signA: 0 | 1;
  signB: 0 | 1;
  signResult: 0 | 1;
  /** The operands (as fed to the adder) agree in sign and the result's sign differs. */
  bySigns: boolean;
  carryIntoTop: 0 | 1;
  carryOut: 0 | 1;
  /** The carry into the top column differs from the carry out of it. */
  byCarries: boolean;
}

/** Both forms of the signed overflow rule for the addition the adder actually performs. */
export function overflowRule(a: bigint, adderB: bigint, cin: 0 | 1, bits: number): OverflowRule {
  const m = (BigInt(1) << BigInt(bits)) - BigInt(1);
  const top = BigInt(bits - 1);
  const sum = (a + adderB + BigInt(cin)) & m;
  const sign = (v: bigint) => Number((v >> top) & BigInt(1)) as 0 | 1;
  const carries = columnCarries(a & m, adderB & m, cin, bits);
  const signA = sign(a & m);
  const signB = sign(adderB & m);
  const signResult = sign(sum);
  return {
    signA,
    signB,
    signResult,
    bySigns: signA === signB && signResult !== signA,
    carryIntoTop: carries[bits - 1],
    carryOut: carries[bits],
    byCarries: carries[bits - 1] !== carries[bits],
  };
}

/** The RISC-V RV32I register–register instruction for each ALU operation. */
export const RV32I_MNEMONIC: Record<AluOp, string> = {
  ADD: 'add',
  SUB: 'sub',
  AND: 'and',
  OR: 'or',
  XOR: 'xor',
  SLL: 'sll',
  SRL: 'srl',
  SRA: 'sra',
  SLT: 'slt',
  SLTU: 'sltu',
};

/** The functional unit inside the ALU that computes each operation. */
export const ALU_UNIT: Record<AluOp, 'adder' | 'logic' | 'shifter' | 'compare'> = {
  ADD: 'adder',
  SUB: 'adder',
  AND: 'logic',
  OR: 'logic',
  XOR: 'logic',
  SLL: 'shifter',
  SRL: 'shifter',
  SRA: 'shifter',
  SLT: 'compare',
  SLTU: 'compare',
};

/** Every operation on the same operands. */
export function allResults(a: bigint, b: bigint, bits: number): Record<AluOp, AluResult> {
  return Object.fromEntries(ALU_OPS.map((op) => [op, alu(op, a, b, bits)])) as Record<AluOp, AluResult>;
}
