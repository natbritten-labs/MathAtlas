import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { TagSystemDemo } from '@/components/CollatzConjecture/BusyBeaver/TagSystemDemo';
import { TuringMachineDemo } from '@/components/CollatzConjecture/BusyBeaver/TuringMachineDemo';
import { AntihydraDemo } from '@/components/CollatzConjecture/BusyBeaver/AntihydraDemo';
import { exerciseDemo, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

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

describe('Collatz and the Busy Beaver demos', () => {
  it('TagSystemDemo steps, passes and runs 27 down to 1, each pass matching T', async () => {
    const { container, unmount } = render(<TagSystemDemo />);
    expect(container.textContent).toMatch(/Start: 7 a's/);
    fireEvent.click(screen.getByText('Step'));
    fireEvent.click(screen.getByText('To the next aⁿ'));
    expect(container.textContent).toMatch(/was a\^?7.*now a\^?11|a7.*a11/);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '27' } });
    fireEvent.click(screen.getByText('Run to 1'));
    await settle(200);
    expect(container.textContent).toMatch(/halted after .* steps and 70 passes/);
    expect(container.textContent).not.toMatch(/✗/);
    unmount();
  });

  it('TagSystemDemo handles extreme inputs and every button', async () => {
    const { container, unmount } = render(<TagSystemDemo />);
    typeIntoInputs(container, ['', '0', '-3', 'abc', '1', '2', '100000', '100001', '2^20', '9'.repeat(300)]);
    const input = container.querySelector('input:not([type])') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1' } });
    expect(container.textContent).toMatch(/halts at once/);
    fireEvent.change(input, { target: { value: '100000' } });
    fireEvent.click(screen.getByText('To the next aⁿ'));
    expectFinite(container);
    exerciseDemo(container);
    await settle(50);
    expectFinite(container);
    unmount();
  });

  it('TuringMachineDemo plays the small champions to their known step and ones counts', async () => {
    const { container, unmount } = render(<TuringMachineDemo bb5Chunk={20_000_000} />);
    for (const [label, steps, ones] of [
      ['BB(2)', 6, 4],
      ['BB(3)', 21, 5],
      ['BB(3), most ones', 14, 6],
      ['BB(4)', 107, 13],
    ] as const) {
      fireEvent.click(screen.getByText(label));
      for (let i = 0; i < 120; i++) {
        const step = screen.getByText('Step');
        if ((step as HTMLButtonElement).closest('button')!.disabled) break;
        fireEvent.click(step);
      }
      expect(container.textContent).toMatch(new RegExp(`Halted after ${steps} steps with ${ones} ones`));
    }
    exerciseDemo(container);
    unmount();
  });

  it('TuringMachineDemo runs BB(5) to its halt in chunks', async () => {
    const { container, unmount } = render(<TuringMachineDemo bb5Chunk={50_000_000} />);
    fireEvent.click(screen.getByText('BB(5)'));
    fireEvent.click(screen.getByText('Run'));
    await settle(1500);
    expect(container.textContent).toMatch(/Halted after 47,176,870 steps with 4,098 ones/);
    expectFinite(container);
    unmount();
  });

  it('AntihydraDemo runs the real machine through matching configurations, and the rule', async () => {
    const { container, unmount } = render(<AntihydraDemo targets={[200, 2000]} />);
    fireEvent.click(screen.getByText('Run the machine'));
    await settle(800);
    expect(container.textContent).toMatch(/configurations reached, every one exactly as the rule/);
    expect(container.textContent).not.toMatch(/✗/);
    expect(container.textContent).toMatch(/After 2,000 rule steps/);
    // Once the page stops the machine it says so, and the button cannot restart it.
    for (let i = 0; i < 100 && !/the page stops it here/.test(container.textContent ?? ''); i++) await settle(50);
    expect(container.textContent).toMatch(/14 configurations reached.*the page stops it here/);
    expect((screen.getByText('Continue the machine').closest('button') as HTMLButtonElement).disabled).toBe(true);
    exerciseDemo(container);
    await settle(50);
    expectFinite(container);
    unmount();
  });
});
