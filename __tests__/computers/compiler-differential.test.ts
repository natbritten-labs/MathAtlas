import { describe, expect, it } from 'vitest';
import { compileAndRun } from '@/lib/computers/toolchain';
import { compile, interpret, parse } from '@/lib/computers/compiler';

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

const OPS = ['+', '-', '*', '&', '|', '^', '<<', '>>'];
const CMP = ['<', '>', '<=', '>=', '==', '!='];
const NUMS = [0, 1, 2, 3, 5, 31, 32, 33, 100, 2047, 2048, 2049, 4096, 65535, 2147483647];

/** A random expression of bounded size, without brackets where precedence decides. */
function expr(r: () => number, depth: number, vars: string[]): string {
  const k = r();
  if (depth <= 0 || k < 0.25) return r() < 0.5 && vars.length ? vars[Math.floor(r() * vars.length)] : String(NUMS[Math.floor(r() * NUMS.length)]);
  if (k < 0.35) return `-${expr(r, depth - 1, vars)}`;
  if (k < 0.45) return `(${expr(r, depth - 1, vars)})`;
  return `${expr(r, depth - 1, vars)} ${OPS[Math.floor(r() * OPS.length)]} ${expr(r, depth - 1, vars)}`;
}

describe('compiled code agrees with the interpreter on random programs', () => {
  it('for arithmetic, precedence, unary minus, comparisons and control flow', () => {
    let compared = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const r = rng(seed);
      const vars = ['a', 'b', 'c'];
      const lines = ['a = 7;', 'b = -3;', 'c = 100;'];
      for (let i = 0; i < 4; i++) lines.push(`${vars[Math.floor(r() * 3)]} = ${expr(r, 3, vars)};`);
      lines.push(`print(${expr(r, 3, vars)});`);
      lines.push(`if (${expr(r, 2, vars)} ${CMP[Math.floor(r() * CMP.length)]} ${expr(r, 2, vars)}) { print(a); } else { print(b); }`);
      lines.push(`n = 5; while (n > 0) { c = c ${OPS[Math.floor(r() * 3)]} ${expr(r, 2, vars)}; n = n - 1; }`);
      lines.push('print(c); print(a - b - c); print(a - b * c); print(-a * -b);');
      const src = lines.join('\n');
      for (const optimise of [false, true]) {
        const res = compileAndRun(src, optimise, 1_000_000);
        if (res.errors.length) {
          // The only acceptable refusal is running out of temporaries, reported clearly.
          expect(res.errors[0].message, src).toMatch(/temporary registers/);
          continue;
        }
        expect(res.agree, `${src}\n--- optimise ${optimise}\n${res.machineOutput}\nvs\n${res.interpreterOutput}`).toBe(true);
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(700);
  });

  it('parses left-associatively with the documented precedence', () => {
    const out = (src: string) => interpret(parse(src)!.ast!).output;
    expect(out('print(10 - 3 - 2);')).toBe('5\n');
    expect(out('print(10 - 3 * 2);')).toBe('4\n');
    expect(out('print(1 + 2 << 3);')).toBe('24\n');
    expect(out('print(-2 * 3);')).toBe('-6\n');
    expect(out('print(- - 4);')).toBe('4\n');
    expect(out('print(1 | 2 == 3);')).toBe('1\n');
  });

  it('refuses expressions that need more temporaries than t0–t6, rather than emitting wrong code', () => {
    let e = 'x';
    for (let i = 0; i < 9; i++) e = `x + (${e})`;
    const c = compile(`x = 1; y = ${e};`);
    expect(c.errors[0].message).toMatch(/more than 7 temporary registers/);
    // Left-nested chains of the same length need only two.
    const flat = compileAndRun(`x = 1; y = ${Array(30).fill('x').join(' + ')}; print(y);`, false);
    expect(flat.machineOutput).toBe('30\n');
  });
});
