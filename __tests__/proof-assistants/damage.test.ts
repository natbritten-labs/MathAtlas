import { describe, expect, it } from 'vitest';
import { Kernel, KernelError } from '@/lib/proof-assistants/kernel';
import { DAMAGE, type Damage, damage, seeded } from '@/lib/proof-assistants/sabotage';
import { SecondKernel } from '@/lib/proof-assistants/second-kernel';
import { arithmeticKernel } from '@/lib/proof-assistants/session';

describe('random damage', () => {
  it('gets the same verdict from two kernels written separately', () => {
    const base = arithmeticKernel();
    const names = [...base.env.keys()];
    const kinds = Object.keys(DAMAGE) as Damage[];
    const rng = seeded(7);
    const theorems = base.decls.flatMap((d, i) => (d.k === 'def' && d.theorem ? [[d, i] as const] : []));
    let accepted = 0;
    const odd: string[] = [];
    const seconds = new Map<number, SecondKernel>();
    for (let round = 0; round < 1500; round++) {
      const [d, i] = theorems[Math.floor(rng() * theorems.length)];
      const kind = kinds[round % kinds.length];
      const hurt = { ...d, name: `x${round}`, value: damage(d.value, kind, rng, names) };
      const k = base.fork();
      let first = true;
      try {
        k.add(hurt);
      } catch (e) {
        if (!(e instanceof KernelError || e instanceof RangeError)) throw e;
        first = false;
      }
      let second = seconds.get(0);
      if (!second) {
        second = new SecondKernel();
        second.replay(base.decls);
        seconds.set(0, second);
      }
      const verdict = second.accepts(hurt);
      if (first) accepted++;
      if (verdict !== first) odd.push(`${d.name} ${kind} ${round} first ${first}`);
      void i;
    }
    expect(odd).toEqual([]);
    expect(accepted).toBeGreaterThan(10);
    expect(accepted).toBeLessThan(700);
  }, 60_000);
  it('refuses a loose local, whatever type it claims to have', () => {
    const k = new Kernel();
    expect(() => k.add({ k: 'axiom', name: 'a', type: { k: 'free', id: 1, x: 'h', type: { k: 'sort', u: 0 } } })).toThrow('no binder');
  });
});
