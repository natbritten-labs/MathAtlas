import { expect, it } from 'vitest';
import { print } from '@/lib/proof-assistants/print';
import { LAWS, PUZZLES, board, certify, distances, places, rewriteAt } from '@/lib/proof-assistants/rewriting';
import type { Term } from '@/lib/proof-assistants/term';

it.each(PUZZLES.map((p) => [p.id, p] as const))('%s can be solved, and the kernel accepts the solution', (_, p) => {
  const b = board(p);
  const laws = LAWS.filter((l) => p.laws.includes(l.id));
  const far = distances(b, laws);
  let at: Term = b.from;
  const steps: { to: Term; proof: Term }[] = [];
  const start = far.get(print(at))!;
  expect(start).toBeGreaterThan(1);
  expect(certify(b, [])).toBe(false);
  while (print(at) !== print(b.to)) {
    const now = far.get(print(at))!;
    const next = places(at).flatMap((q) => laws.map((l) => rewriteAt(q, l))).find((r) => r && far.get(print(r.to)) === now - 1)!;
    steps.push(next);
    at = next.to;
  }
  expect(steps.length).toBe(start);
  expect(certify(b, steps)).toBe(true);
});
