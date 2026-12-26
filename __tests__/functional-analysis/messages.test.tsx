import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EdgeDemo } from '@/components/FunctionalAnalysis/Duals/EdgeDemo';
import { TruncationDemo } from '@/components/FunctionalAnalysis/Mislead/TruncationDemo';
import { ExtendDemo } from '@/components/FunctionalAnalysis/Planes/ExtendDemo';

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

afterEach(cleanup);
const press = (name: string) => {
  const target = screen.queryByRole('button', { name }) ?? screen.queryByRole('radio', { name });
  fireEvent.click(target!);
};
const text = () => document.body.textContent ?? '';

describe('what the demos say', () => {
  it('counts a jump as cheating only where the space has no jumps', () => {
    render(<EdgeDemo />);
    press('Allow a jump');
    expect(text()).toContain('isn’t in the space C[0, 1]');
    press('Length = root of average square');
    expect(text()).not.toContain('isn’t in the space C[0, 1]');
    expect(text()).toContain('The functional attains its norm');
  });
  it('puts all eigenvalues of a triangular corner at 0', () => {
    render(<TruncationDemo />);
    expect(text()).toContain('along a thin line inside');
    press('Two steps and one');
    expect(text()).toContain('all of them sit at 0');
  });
  it('has many extensions at the corners of the ball', () => {
    render(<ExtendDemo />);
    press('Six corners');
    const turn = screen.getAllByRole('slider')[0];
    let many = 0;
    for (let k = 0; k < 36; k++) {
      fireEvent.change(turn, { target: { value: String(5 * k) } });
      if (text().includes('leaves the ball at a corner')) many++;
    }
    expect(many).toBe(3);
  });
});
