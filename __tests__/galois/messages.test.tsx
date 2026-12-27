import { fireEvent, render } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { TwoPrimes } from '@/components/GaloisTheory/Arnold/TwoPrimes';
import { GroupFinder } from '@/components/GaloisTheory/Finder/GroupFinder';
import { rooted } from '@/components/GaloisTheory/shared/kit';
import { RootsFromRoots } from '@/components/GaloisTheory/Splitting/RootsFromRoots';

const typed = (Demo: React.ComponentType, text: string) => {
  const { container } = render(<Demo />);
  fireEvent.change(container.querySelector('input:not([type=range])')!, { target: { value: text } });
  return container.textContent!;
};
describe('what the Galois demos say', () => {
  beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }); });
  it('tells repeated roots from other faults', () => {
    expect(typed(TwoPrimes, '(x^2-2)^2*x')).toMatch(/repeat|twice|equal/i);
    const text = typed(GroupFinder, '(x^2-2)^2');
    expect(text).toContain('Some roots are repeated');
    expect(text).toContain('Discriminant without repeats');
  });
  it('gives a formula only where one root lies in the field of another', () => {
    expect(typed(RootsFromRoots, 'x^3 - 4x + 1')).not.toContain('The same formula');
    expect(typed(RootsFromRoots, 'x^3 - 3x + 1')).toContain('The same formula');
  });
  it('writes roots with a raised index and keeps it apart from a power', () => {
    expect(render(<>{rooted('ℚ(ω^{2}∛2)')}</>).container.innerHTML).toMatch(/ω<sup[^>]*>2<\/sup>.* · .*<sup>3<\/sup>√/);
    expect(render(<>{rooted('i∜2')}</>).container.textContent).toBe('i·4√2');
  });
});
