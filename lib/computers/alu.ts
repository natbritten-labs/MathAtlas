/**
 * The arithmetic logic unit at word level: add and subtract (subtraction as adding the two's
 * complement), bitwise operations, shifts and comparisons on n-bit words, with the four status
 * flags. Also shift-and-add multiplication, one step at a time. The gate-level adders in
 * circuits.ts compute the same sums; the tests check one against the other.
 */
import { fromTwos } from './bits';

export type AluOp = 'ADD' | 'SUB' | 'AND' | 'OR' | 'XOR' | 'SLL' | 'SRL' | 'SRA' | 'SLT' | 'SLTU';

export const ALU_OPS: readonly AluOp[] = ['ADD', 'SUB', 'AND', 'OR', 'XOR', 'SLL', 'SRL', 'SRA', 'SLT', 'SLTU'];

interface Flags {
  /** Zero: the result is all zeros. */
  Z: boolean;
  /** Negative: the top bit of the result is 1. */
  N: boolean;
  /** Carry out of the top bit (for SUB: 1 means no borrow, as on ARM). */
  C: boolean;
  /** Signed overflow: the operands had the same sign and the result's sign differs (after negating B for SUB). */
  V: boolean;
}

export interface AluResult {
  result: bigint;
  flags: Flags;
  /** For ADD and SUB: the second operand actually fed to the adder, and the carry in. */
  adderB?: bigint;
  carryIn?: 0 | 1;
}

const mask = (bits: number) => (BigInt(1) << BigInt(bits)) - BigInt(1);

/** Add with carry in, returning the n-bit sum, carry out and signed overflow. */
function addWithFlags(a: bigint, b: bigint, carryIn: 0 | 1, bits: number): { sum: bigint; carry: boolean; overflow: boolean } {
  const m = mask(bits);
  const ua = a & m;
  const ub = b & m;
  const full = ua + ub + BigInt(carryIn);
  const sum = full & m;
  const carry = full > m;
  const top = BigInt(1) << BigInt(bits - 1);
  const overflow = (ua & top) === (ub & top) && (sum & top) !== (ua & top);
  return { sum, carry, overflow };
}

/** Run one ALU operation on n-bit operands (given as unsigned patterns or signed values). */
export function alu(op: AluOp, a: bigint, b: bigint, bits = 32): AluResult {
  const m = mask(bits);
  const ua = a & m;
  const ub = b & m;
  let result: bigint;
  let C = false;
  let V = false;
  let adderB: bigint | undefined;
  let carryIn: 0 | 1 | undefined;
  // Shift amounts use the low log2(bits) bits, as RV32I uses the low five.
  const shamt = Number(ub % BigInt(bits));
  switch (op) {
    case 'ADD':
    case 'SUB': {
      adderB = op === 'ADD' ? ub : ~ub & m;
      carryIn = op === 'ADD' ? 0 : 1;
      const r = addWithFlags(ua, adderB, carryIn, bits);
      result = r.sum;
      C = r.carry;
      V = r.overflow;
      break;
    }
    case 'AND':
      result = ua & ub;
      break;
    case 'OR':
      result = ua | ub;
      break;
    case 'XOR':
      result = ua ^ ub;
      break;
    case 'SLL':
      result = (ua << BigInt(shamt)) & m;
      break;
    case 'SRL':
      result = ua >> BigInt(shamt);
      break;
    case 'SRA':
      result = BigInt.asUintN(bits, fromTwos(ua, bits) >> BigInt(shamt));
      break;
    case 'SLT':
      result = fromTwos(ua, bits) < fromTwos(ub, bits) ? BigInt(1) : BigInt(0);
      break;
    case 'SLTU':
      result = ua < ub ? BigInt(1) : BigInt(0);
      break;
  }
  const flags: Flags = { Z: result === BigInt(0), N: ((result >> BigInt(bits - 1)) & BigInt(1)) === BigInt(1), C, V };
  return { result, flags, adderB, carryIn };
}

export interface MulStep {
  /** Step number, 0-based: which bit of the multiplier is examined. */
  step: number;
  /** The multiplier bit examined. */
  bit: 0 | 1;
  /** The shifted multiplicand added at this step (0 if the bit is 0). */
  addend: bigint;
  /** Running product after this step. */
  product: bigint;
}

/**
 * Unsigned shift-and-add multiplication of two n-bit numbers: for each bit of the multiplier,
 * from the least significant, add the multiplicand shifted left by that bit's position. The full
 * product has up to 2n bits.
 */
export function shiftAndAdd(a: bigint, b: bigint, bits: number): MulStep[] {
  const m = mask(bits);
  const ua = a & m;
  const ub = b & m;
  const steps: MulStep[] = [];
  let product = BigInt(0);
  for (let i = 0; i < bits; i++) {
    const bit = Number((ub >> BigInt(i)) & BigInt(1)) as 0 | 1;
    const addend = bit ? ua << BigInt(i) : BigInt(0);
    product += addend;
    steps.push({ step: i, bit, addend, product });
  }
  return steps;
}
