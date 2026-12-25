import { describe, expect, it } from 'vitest';
import { CHEATS } from '@/lib/proof-assistants/cheats';
import { SecondKernel } from '@/lib/proof-assistants/second-kernel';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';

describe('cheats', () => {
  it.each(CHEATS.map((c) => [c.id, c] as const))('%s', (_, c) => {
    const strict = checkFile(c.source, arithmeticKernel());
    const bad = strict.lines.filter((l) => !l.ok);
    if (c.guard) {
      expect(bad[0]?.stage).toBe('kernel');
      const loose = checkFile(c.source, arithmeticKernel(), { [c.guard]: false });
      expect(loose.lines.map((l) => l.message)).toEqual(loose.lines.map(() => undefined));
      expect(loose.lines.at(-1)!.assumes).toEqual([]);
      // No other single switch is enough.
      for (const other of ['order', 'positivity', 'universes', 'elimination'] as const)
        if (other !== c.guard) expect(checkFile(c.source, arithmeticKernel(), { [other]: false }).lines.at(-1)!.ok, other).toBe(false);
    } else {
      expect(bad).toEqual([]);
      expect(strict.lines.at(-1)!.assumes).toHaveLength(1);
    }
  });
  it('the second kernel falls for Type in Type in the same way', () => {
    const c = CHEATS.find((x) => x.id === 'type-in-type')!;
    const r = checkFile(c.source, arithmeticKernel(), { universes: false });
    expect(new SecondKernel({ typeInType: true }).replay(r.kernel.decls)).toBe(r.kernel.decls.length);
    expect(new SecondKernel().replay(r.kernel.decls)).toBeLessThan(r.kernel.decls.length);
  });
});
