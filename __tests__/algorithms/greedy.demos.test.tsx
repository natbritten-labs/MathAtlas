import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { IntervalDemo } from '@/components/Algorithms/Greedy/IntervalDemo';
import { HuffmanDemo } from '@/components/Algorithms/Greedy/HuffmanDemo';
import { CoinChangeDemo } from '@/components/Algorithms/Greedy/CoinChangeDemo';
import { exerciseDemo, installResizeObserver } from '../computers/demoHelpers';

beforeAll(installResizeObserver);

describe('Greedy Algorithms demos', () => {
  it('IntervalDemo: each wrong rule is fooled by its preset, earliest finish is not', () => {
    const { container, unmount } = render(<IntervalDemo />);
    const cases: [string, string][] = [
      ['Earliest start', 'Fools earliest start'],
      ['Shortest', 'Fools shortest'],
      ['Fewest clashes', 'Fools fewest clashes'],
    ];
    for (const [rule, preset] of cases) {
      fireEvent.click(screen.getByText(rule));
      fireEvent.click(screen.getByText(preset));
      fireEvent.click(screen.getByText('Finish'));
      expect(container.textContent).toMatch(/A greedy rule that looks sensible can be wrong/);
      fireEvent.click(screen.getByText('Earliest finish'));
      fireEvent.click(screen.getByText('Finish'));
      expect(container.textContent).toMatch(/the most possible\. It always does/);
    }
    exerciseDemo(container);
    unmount();
  });

  it('HuffmanDemo encodes Alice close to the entropy', () => {
    const { container, unmount } = render(<HuffmanDemo />);
    expect(container.textContent).toMatch(/11,\d{3} characters/);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Huffman’s comes within one bit of it, here within 0\.0\d/);
    fireEvent.click(screen.getByText('Your own text'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/Finished/);
    exerciseDemo(container);
    unmount();
  });

  it('CoinChangeDemo: 48d defeats greedy, euros do not', () => {
    const { container, unmount } = render(<CoinChangeDemo />);
    expect(container.textContent).toMatch(/Greedy pays 48 with 3 coins \(30 \+ 12 \+ 6\), but 2 will do \(24 \+ 24\)/);
    fireEvent.click(screen.getByText('Euro cents'));
    expect(container.textContent).toMatch(/Greedy is optimal for 48, and for every amount/);
    exerciseDemo(container);
    unmount();
  });
});
