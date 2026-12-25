import { expect } from 'vitest';
import { LARGE_PROOFS, MATHVET, ROCQ_BUGS, SYSTEMS } from '@/lib/proof-assistants/facts';

export const FAMILY_COUNT_CHECK = () => {
  expect(MATHVET.groups.reduce((s, g) => s + g.count, 0)).toBe(MATHVET.families);
  expect(ROCQ_BUGS.groups.reduce((s, g) => s + g.count, 0)).toBe(107);
  expect(SYSTEMS.map((s) => s.from)).toEqual([...SYSTEMS.map((s) => s.from)].sort());
  for (const p of LARGE_PROOFS) expect(p.rows.some((r) => r.answers === 'meaning' && r.state === 'info'), p.id).toBe(true);
};
