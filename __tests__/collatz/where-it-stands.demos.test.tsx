import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StatusBoard } from '@/components/CollatzConjecture/WhereItStands/StatusBoard';
import { ResidueInduction } from '@/components/CollatzConjecture/WhereItStands/ResidueInduction';
import { HeuristicTooMuch } from '@/components/CollatzConjecture/WhereItStands/HeuristicTooMuch';
import { STATUS_CARDS } from '@/lib/collatz/status';
import { exerciseComponent, exerciseDemo, expectFinite } from '../proofs/driveDemo';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const settle = (ms = 30) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });

describe('Where It Stands demos', () => {
  it('StatusBoard shows every card, computes 2⁷¹ exactly, and filters', () => {
    exerciseComponent(StatusBoard);
    const { container, unmount } = render(<StatusBoard />);
    expect(container.textContent).toContain('2,361,183,241,434,822,606,848');
    expect(container.querySelectorAll('li').length).toBe(STATUS_CARDS.length);
    expect(container.textContent).toMatch(/leaves the conjecture itself open/);
    fireEvent.click(screen.getByRole('button', { name: 'Lean proof, re-checked independently, not yet refereed' }));
    fireEvent.click(screen.getByRole('button', { name: 'Shown invalid' }));
    expect(container.textContent).not.toMatch(/leaves the conjecture itself open/);
    for (const label of ['Proved', 'Checked by computer', 'Open']) fireEvent.click(screen.getByRole('button', { name: label }));
    expect(container.textContent).toMatch(/No cards match/);
    unmount();
  });

  it('ResidueInduction settles 27’s class or not, and always leaves 2ᵏ − 1', () => {
    exerciseComponent(ResidueInduction);
    const { container, unmount } = render(<ResidueInduction />);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '255' } });
    expect(container.textContent).toMatch(/is not settled/);
    fireEvent.change(input, { target: { value: '12' } });
    expect(container.textContent).toMatch(/Induction covers the whole class/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '60' } });
    expect(container.textContent).toMatch(/1,152,921,504,606,846,975/);
    expectFinite(container);
    for (const v of ['', '-1', 'abc', '9'.repeat(30), '9'.repeat(31), '0']) {
      fireEvent.change(input, { target: { value: v } });
      expectFinite(container);
    }
    unmount();
  });

  it('HeuristicTooMuch finds three cycles for 3n − 1 and one for 3n + 1', async () => {
    const { container, unmount } = render(<HeuristicTooMuch limits={[500, 3000]} />);
    await settle(300);
    expect(container.textContent).toMatch(/3 cycles turn up/);
    fireEvent.click(screen.getByText('3n + 1'));
    await settle(300);
    expect(container.textContent).toMatch(/Every start up to 3,000 falls into 1/);
    fireEvent.click(screen.getByText('5n + 1'));
    await settle(300);
    expect(container.textContent).toMatch(/escape the cap/);
    exerciseDemo(container);
    await settle(100);
    expectFinite(container);
    unmount();
  });
});
