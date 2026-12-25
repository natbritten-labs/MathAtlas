import { readFileSync } from 'node:fs';
import { RULE_CARDS } from '@/lib/proof-assistants/kernel-source';
import { describe, expect, it } from 'vitest';
import * as samples from '@/lib/proof-assistants/samples';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';

it.each(Object.entries(samples))('%s is accepted', (_, source) => {
  const r = checkFile(source, arithmeticKernel());
  expect(r.syntax?.message ?? r.lines.filter((l) => !l.ok).map((l) => `${l.name}: ${l.message}`)).toEqual([]);
});
describe('the kernel’s rule cards', () => {
  it('quote lines that are in the kernel, and give its length fairly', () => {
    const file = readFileSync('lib/proof-assistants/kernel.ts', 'utf8');
    for (const [rule, card] of Object.entries(RULE_CARDS)) expect(file.includes(card.code), rule).toBe(true);
    const lines = file.split('\n').filter((l) => l.trim() && !/^\s*(\/\/|\/?\*)/.test(l)).length;
    expect(Math.abs(lines - 330)).toBeLessThan(15);
  });
});
