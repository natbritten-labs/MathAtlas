import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FifteenPuzzle } from '@/components/ProofTechniques/Invariants/FifteenPuzzle';
import { MutilatedBoard } from '@/components/ProofTechniques/Invariants/MutilatedBoard';
import { MuPuzzle } from '@/components/ProofTechniques/Invariants/MuPuzzle';
import { Monovariant } from '@/components/ProofTechniques/Invariants/Monovariant';
import { driveOptions, driveSliders, exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from './driveDemo';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Invariants demos', () => {
  it('survives every control', () => {
    for (const Demo of [MutilatedBoard, MuPuzzle, Monovariant]) exerciseComponent(Demo);
    // The puzzle's exploration button starts a long chunked search; drive the rest without it.
    const { container, unmount } = render(<FifteenPuzzle />);
    pressButtons(container, /^(?!Explore)/);
    driveOptions(container);
    pressButtons(container, /^(?!Explore)/);
    driveSliders(container);
    expectFinite(container);
    unmount();
  });

  it('15-puzzle: slides keep the invariant, a swap flips it', () => {
    const { container } = render(<FifteenPuzzle />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(container.textContent).toMatch(/Solved\. The squares are in order/);
    fireEvent.click(screen.getAllByRole('button', { name: /can slide/ })[0]);
    expect(container.textContent).toMatch(/Both flipped, so the sum is still even/);
    fireEvent.click(screen.getByRole('button', { name: 'Lift out and swap 14 and 15' }));
    expect(container.textContent).toMatch(/no sequence of slides will ever solve this/);
    for (let i = 0; i < 30; i++) fireEvent.click(screen.getAllByRole('button', { name: /can slide/ })[i % 2]);
    expect(container.textContent).toMatch(/this position can never be solved/);
    fireEvent.click(screen.getByRole('button', { name: 'Solved but for 14 and 15' }));
    expect(container.textContent).toMatch(/Johnson proved in 1879/);
    expectFinite(container);
  });

  it('8-puzzle: the chunked exploration finds exactly half of 9!', () => {
    vi.useFakeTimers();
    const { container } = render(<FifteenPuzzle />);
    fireEvent.click(screen.getByRole('radio', { name: '3 × 3: the 8-puzzle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Explore every 8-puzzle position from solved' }));
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(container.textContent).toMatch(/Breadth-first search: [\d,]+ positions reached so far/);
    for (let i = 0; i < 40; i++)
      act(() => {
        vi.advanceTimersByTime(1);
      });
    expect(container.textContent).toMatch(/Every reachable position found: 181,440, exactly half of the 9! = 362,880/);
    expect(container.textContent).toMatch(/The farthest are 31 slides away/);
  });

  it('dominoes: colour count, Gomory, and a balanced board that fails', () => {
    const { container } = render(<MutilatedBoard />);
    expect(container.textContent).toMatch(/30 dark and 32 light|32 dark and 30 light/);
    fireEvent.click(screen.getByRole('button', { name: 'One dark, one light' }));
    expect(container.textContent).toMatch(/Gomory’s theorem says this always happens/);
    fireEvent.click(screen.getByRole('button', { name: 'Balanced but stuck' }));
    expect(container.textContent).toMatch(/The colours balance, 30 each, yet there is no tiling/);
    fireEvent.click(screen.getByRole('button', { name: 'Restore every square' }));
    expect(container.textContent).toMatch(/found a tiling with 32 dominoes/);
    fireEvent.click(screen.getByRole('button', { name: /Square row 1 column 1,/ }));
    expect(container.textContent).toMatch(/31 dark and 32 light|32 dark and 31 light/);
    driveSliders(container);
    expectFinite(container);
  });

  it('MU: rules change the I count but never its remainder 0, and targets are checked', () => {
    const { container } = render(<MuPuzzle />);
    fireEvent.click(screen.getByRole('button', { name: 'Rule II at 2' }));
    expect(container.textContent).toMatch(/took the I’s from 1 to 2, doubling them/);
    fireEvent.click(screen.getByRole('button', { name: 'Rule II at 2' }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Rule III/ })[0]);
    expect(container.textContent).toMatch(/took the I’s from 4 to 1, removing three/);
    expect(container.textContent).toMatch(/MU has none|a multiple of 3/);
    fireEvent.change(screen.getByLabelText('Target string'), { target: { value: 'MIU' } });
    expect(container.textContent).toMatch(/Run the search/);
    fireEvent.click(screen.getByRole('button', { name: 'Search from MI' }));
    expect(container.textContent).toMatch(/The search found it/);
    expect(container.textContent).toMatch(/with I’s ≡ 0, 1, 2 \(mod 3\): 0,/);
    fireEvent.change(screen.getByLabelText('Target string'), { target: { value: 'MX' } });
    expect(container.textContent).toMatch(/A target must be M followed/);
    for (let i = 0; i < 20; i++) pressButtons(container, /^Rule (I|II) at/, 1);
    typeIntoInputs(container);
    expectFinite(container);
  });

  it('monovariants: swaps remove one inversion each; moves lower same-side rivalries', () => {
    const { container } = render(<Monovariant />);
    fireEvent.click(screen.getByRole('button', { name: 'Swap the first out-of-order pair' }));
    expect(container.textContent).toMatch(/fell by exactly one/);
    fireEvent.click(screen.getByRole('button', { name: 'Run to the end' }));
    expect(container.textContent).toMatch(/Sorted after \d+ swaps, exactly the \d+ inversions/);
    fireEvent.click(screen.getByRole('radio', { name: 'Splitting rivals' }));
    expect(container.textContent).toMatch(/Can the moves go on for ever/);
    fireEvent.click(screen.getByRole('button', { name: 'Move someone unhappy' }));
    expect(container.textContent).toMatch(/so the count fell from \d+ to \d+/);
    fireEvent.click(screen.getByRole('button', { name: 'Run to the end' }));
    expect(container.textContent).toMatch(/everyone has at most one rival on their own side/);
    driveSliders(container);
    expectFinite(container);
  });
});
