import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UnfoldOneLine } from '@/components/ProofAssistants/Formal/UnfoldOneLine';
import { ListThePrograms } from '@/components/ProofAssistants/Programs/ListThePrograms';
import { FitThePieces } from '@/components/ProofAssistants/Types/FitThePieces';
import { attack } from '@/lib/proof-assistants/fuzz';
import { LEAN_BUGS, LEAN_DAYS } from '@/lib/proof-assistants/facts';

afterEach(cleanup);
describe('the pictures beside the proofs', () => {
  it('keeps one mark for every damaged proof', () => {
    const work = attack({ arguments: false }, 3, 600, 600);
    const r = work.next().value;
    const count = (k: string) => r.log.filter((x) => x === k).length;
    expect(r.log).toHaveLength(600);
    expect(count('differ')).toBe(r.found.length);
    expect(count('accepted')).toBeLessThanOrEqual(r.accepted);
  });
  it('draws a program with one circle for each use of an input', () => {
    const { container } = render(<ListThePrograms />);
    expect([...container.querySelectorAll('ol svg')].map((s) => s.querySelectorAll('circle').length)).toEqual([1, 2, 3, 4]);
  });
  it('opens with one fit made, and the rest of the puzzle can be finished', () => {
    render(<FitThePieces />);
    fireEvent.click(screen.getByRole('button', { name: 'g, of type q → r' }));
    fireEvent.click(screen.getByRole('button', { name: 'f x, of type q' }));
    expect(document.body.textContent).toContain('The kernel accepts it');
    expect(document.body.textContent).toContain('How it is put together');
  });
  it('marks only what the assistant added', () => {
    const { container } = render(<UnfoldOneLine />);
    const added = [...container.querySelectorAll('code span')].map((s) => s.textContent);
    expect(added).toContain('fun');
    expect(added).not.toContain('And.right');
  });
  it('dates only things that have a story', () => {
    for (const d of LEAN_DAYS) expect(LEAN_BUGS.some((b) => b.id === d.story)).toBe(true);
    expect(new Set(LEAN_DAYS.map((d) => d.story)).size).toBe(LEAN_BUGS.length);
  });
});
