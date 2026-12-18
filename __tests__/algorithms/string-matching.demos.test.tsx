import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SlidingWindowDemo } from '@/components/Algorithms/StringMatching/SlidingWindowDemo';
import { AliceSearchDemo } from '@/components/Algorithms/StringMatching/AliceSearchDemo';
import { WorstCaseDemo } from '@/components/Algorithms/StringMatching/WorstCaseDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('String Matching demos', () => {
  it('SlidingWindowDemo finds Rabbit with every algorithm', () => {
    const { container, unmount } = render(<SlidingWindowDemo />);
    for (const name of ['Naive', 'Knuth–Morris–Pratt', 'Horspool', 'Rabin–Karp']) {
      fireEvent.click(screen.getByText(name));
      fireEvent.click(screen.getByText('Finish'));
      expect(container.textContent).toMatch(/1 match after \d+ character comparisons/);
    }
    fireEvent.click(screen.getByText('Tiny hash (modulo 7)'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/false alarms: [1-9]/);
    exerciseDemo(container);
    unmount();
  });

  it('AliceSearchDemo: Horspool reads a fraction of the text', () => {
    const { container, unmount } = render(<AliceSearchDemo />);
    expect(container.textContent).toMatch(/“the White Rabbit” occurs \d+ times? in 11,252 characters/);
    exerciseDemo(container);
    unmount();
  });

  it('WorstCaseDemo: each shape defeats a different algorithm', () => {
    const { container, unmount } = render(<WorstCaseDemo />);
    expect(container.textContent).toMatch(/naive search matches 19 a’s at every shift/);
    fireEvent.click(screen.getByText('baa…a'));
    expect(container.textContent).toMatch(/Horspool reads from the right/);
    exerciseDemo(container);
    unmount();
  });
});
