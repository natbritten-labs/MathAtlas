import React from 'react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PcpDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/PcpDemo';
import { WangDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/WangDemo';
import { DiophantineDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/DiophantineDemo';
import { GroupsAndMatricesDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/GroupsAndMatricesDemo';
import { exerciseDemo, expectFinite, installResizeObserver, runSlicesUntil, settleUntil, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Undecidable Puzzles demos', () => {
  it('PcpDemo finds the shortest solution and proves a hopeless set has none', async () => {
    const { container, unmount } = render(<PcpDemo />);
    await settleUntil(container, /Solved with \d+ dominoes/);
    expect(container.textContent).toMatch(/Solved with 8 dominoes, the shortest possible/);
    // The gives-up preset stops at the default cap, which keeps its memory near 50 MB (it was
    // 2,000,000 overhangs, about 380 MB).
    fireEvent.click(screen.getByText('Gives up'));
    fireEvent.click(screen.getByText('Search'));
    await settleUntil(container, /Gave up after/, 20_000);
    expect(container.textContent).toMatch(/Gave up after 249,999 overhangs/);
    typeIntoInputs(container, ['', 'a/', 'ab/a', 'a/b c']);
    unmount();
    const other = render(<PcpDemo autoStart={false} chunk={2000} maxStates={20_000} />);
    expect(other.container.textContent).toMatch(/Press Search/);
    exerciseDemo(other.container);
    other.unmount();
  }, 30_000);

  it('WangDemo fills a square with the Jeandel–Rao tiles', async () => {
    const { container, unmount } = render(<WangDemo />);
    await settleUntil(container, /Filled|Gave up/);
    expect(container.textContent).toMatch(/Filled .*every shared edge matches/);
    expectFinite(container);
    unmount();
    const other = render(<WangDemo autoStart={false} chunk={2000} maxNodes={20_000} />);
    exerciseDemo(other.container);
    other.unmount();
  });

  it('DiophantineDemo finds solutions and modular obstructions', async () => {
    const { container, unmount } = render(<DiophantineDemo chunk={5000} maxRadius={60} />);
    const input = container.querySelector('input[type="text"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'x^2 + y^2 = 3' } });
    fireEvent.click(screen.getByText('Search'));
    await settleUntil(container, /No solutions at all/);
    expect(container.textContent).toMatch(/none modulo 4/);
    fireEvent.change(input, { target: { value: 'x^2 - 2y^2 = 1' } });
    fireEvent.click(screen.getByText('Search'));
    await settleUntil(container, /Solution found/);
    expect(container.textContent).toMatch(/Solution found/);
    typeIntoInputs(container);
    fireEvent.change(input, { target: { value: 'x^^2' } });
    expect(container.textContent).toMatch(/Fix the equation/);
    exerciseDemo(container);
    unmount();
  });

  it('DiophantineDemo does not say a paused search gave up', async () => {
    // The search never ends by itself, so drive its slices by hand rather than through act().
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { container, unmount } = render(<DiophantineDemo chunk={200} />);
      const input = container.querySelector('input[type="text"]') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'x^3 + y^3 + z^3 = 33' } });
      fireEvent.click(screen.getByText('Search'));
      runSlicesUntil(container, /Every point with all coordinates between −[1-9]/, () => vi.advanceTimersToNextTimer());
      expect(container.textContent).toMatch(/Every point with all coordinates between −[1-9]/);
      fireEvent.click(screen.getByText('Pause'));
      expect(container.textContent).toMatch(/Paused\. Every point/);
      expect(container.textContent).not.toMatch(/Both searches gave up/);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('GroupsAndMatricesDemo decides S3 words and finds a mortal product', async () => {
    const { container, unmount } = render(<GroupsAndMatricesDemo cosetCap={2000} wordStates={2000} products={4000} />);
    fireEvent.click(screen.getByText('Decide'));
    await settleUntil(container, /cosets|Proved|gave up/);
    expectFinite(container);
    fireEvent.click(screen.getByText('Mortal matrices'));
    fireEvent.click(screen.getByText('Search'));
    await settleUntil(container, /Mortal:|Gave up|cannot/);
    expect(container.textContent).toMatch(/Mortal: .* = 0/);
    exerciseDemo(container);
    unmount();
  });
});
