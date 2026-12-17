import { describe, expect, it } from 'vitest';
import { assemble } from '@/lib/computers/assembler';
import { createMachine, step } from '@/lib/computers/cpu';
import { CALL_TWICE, CallTracker, callSnapshots, NESTED_SAVED, NESTED_UNSAVED, conventionProgram, frameExtents, withArgument, type CallEvent } from '@/lib/computers/callstack';
import { FACTORIAL_RECURSIVE, FIB_RECURSIVE } from '@/lib/computers/programs';

function trace(source: string, maxSteps = 20_000) {
  const p = assemble(source);
  expect(p.errors).toEqual([]);
  const labels = new Map([...p.labels.entries()].map(([n, a]) => [a, n]));
  const m = createMachine(p);
  const t = new CallTracker(labels);
  const events: CallEvent[] = [];
  let n = 0;
  while (!m.halted && n++ < maxSteps) {
    const r = step(m);
    const e = t.observe(r, m.regs[2], m.regs[10]);
    if (e) events.push(e);
  }
  return { m, t, events };
}

describe('call tracking', () => {
  it('sees two calls of triple returning to different places', () => {
    const { m, t, events } = trace(CALL_TWICE);
    expect(m.regs[10]).toBe(36);
    expect(t.calls).toBe(2);
    expect(t.returns).toBe(2);
    expect(t.mismatches).toBe(0);
    const calls = events.filter((e) => e.kind === 'call');
    expect(calls.map((e) => e.frame.name)).toEqual(['triple', 'triple']);
    expect(calls[0].frame.returnAddress).not.toBe(calls[1].frame.returnAddress);
    expect(calls.map((e) => e.frame.arg)).toEqual([5, 7]);
  });

  it('nested calls work when ra is saved and loop when it is not', () => {
    const ok = trace(NESTED_SAVED);
    expect(ok.m.regs[10]).toBe(16);
    expect(ok.t.maxDepth).toBe(2);
    const bad = trace(NESTED_UNSAVED, 500);
    expect(bad.m.halted).toBe(false);
    expect(bad.t.mismatches).toBeGreaterThan(0);
  });

  it('recursive factorial reaches depth n and its frames tile the stack', () => {
    const src = withArgument(FACTORIAL_RECURSIVE.source, 5);
    const p = assemble(src);
    const labels = new Map([...p.labels.entries()].map(([n, a]) => [a, n]));
    const m = createMachine(p);
    const t = new CallTracker(labels);
    let deepest: ReturnType<typeof frameExtents> = [];
    while (!m.halted) {
      t.observe(step(m), m.regs[2], m.regs[10]);
      if (t.frames.length === 5 && !deepest.length) deepest = frameExtents(t.frames, m.regs[2]);
    }
    expect(m.regs[10]).toBe(120);
    expect(t.maxDepth).toBe(5);
    expect(t.frames.length).toBe(0);
    expect(deepest.map((d) => d.frame.arg)).toEqual([5, 4, 3, 2, 1]);
    for (let k = 0; k + 1 < deepest.length; k++) expect(deepest[k].low).toBe(deepest[k + 1].high);
    expect(deepest[0].high - deepest[0].low).toBe(8);
  });

  it('recursive Fibonacci calls itself fib(n+1)·2 − 1 times', () => {
    const { m, t } = trace(withArgument(FIB_RECURSIVE.source, 6));
    expect(m.regs[10]).toBe(8);
    // Calls to fib(6): 2·fib(7) − 1 = 25.
    expect(t.calls).toBe(25);
    expect(t.maxDepth).toBe(6);
  });
});

describe('the calling convention programs', () => {
  it('the correct program sums the squares', () => {
    expect(trace(conventionProgram('correct')).m.regs[10]).toBe(30);
  });
  it('a callee that clobbers s0 doubles each square', () => {
    expect(trace(conventionProgram('callee-clobbers-s0')).m.regs[10]).toBe(32);
  });
  it('a caller that keeps its counter in t0 never finishes', () => {
    const { m } = trace(conventionProgram('caller-trusts-t0'), 5000);
    expect(m.halted).toBe(false);
  });
  it('withArgument replaces only the first li a0', () => {
    expect(withArgument('li a0, 6\nli a0, 1', 3)).toBe('li   a0, 3\nli a0, 1');
  });
});

describe('call snapshots', () => {
  it('shows s0 surviving each call only when the callee saves it', () => {
    const ok = callSnapshots(assemble(conventionProgram('correct')), [8, 9]);
    expect(ok.halted).toBe(true);
    expect(ok.calls.map((c) => c.result)).toEqual([1, 4, 9, 16]);
    expect(ok.calls.every((c) => c.before.s0 === c.after.s0)).toBe(true);
    const bad = callSnapshots(assemble(conventionProgram('callee-clobbers-s0')), [8, 9]);
    expect(bad.calls.map((c) => c.after.s0)).toEqual([1, 4, 9, 16]);
    expect(bad.a0).toBe(32);
  });
  it('shows t0 destroyed across a call', () => {
    const r = callSnapshots(assemble(conventionProgram('caller-trusts-t0')), [5], 3000);
    expect(r.halted).toBe(false);
    expect(r.calls[0].before.t0).toBe(1);
    expect(r.calls[0].after.t0).toBe(0);
  });
});
