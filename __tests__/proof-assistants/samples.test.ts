import { expect, it } from 'vitest';
import * as samples from '@/lib/proof-assistants/samples';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';

it.each(Object.entries(samples).filter((e): e is [string, string] => typeof e[1] === 'string'))('%s is accepted', (_, source) => {
  const r = checkFile(source, arithmeticKernel());
  expect(r.syntax?.message ?? r.lines.filter((l) => !l.ok).map((l) => `${l.name}: ${l.message}`)).toEqual([]);
});
