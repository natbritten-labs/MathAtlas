import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NfaRunDemo } from '@/components/TheoryOfComputation/Nondeterminism/NfaRunDemo';
import { SubsetConstructionDemo } from '@/components/TheoryOfComputation/Nondeterminism/SubsetConstructionDemo';
import { BlowupDemo } from '@/components/TheoryOfComputation/Nondeterminism/BlowupDemo';
import { exerciseDemo, installResizeObserver, settleUntil } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Nondeterminism demos', () => {
  it('NfaRunDemo tracks the live set', () => {
    const { container, unmount } = render(<NfaRunDemo />);
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/Read “0”: \{q0\} → \{q0\}/);
    fireEvent.click(screen.getByText('Run to the end'));
    // 0110100: third from the end is 1.
    expect(container.textContent).toMatch(/Live at the end: \{q0, q3\}.*accepted/);
    fireEvent.click(screen.getByText('a*b* with an ε-move'));
    expect(container.textContent).toMatch(/Live at the start: \{q0, q1\}/);
    fireEvent.change(screen.getByLabelText('Word over {a, b}'), { target: { value: 'ba' } });
    fireEvent.click(screen.getByText('Run to the end'));
    expect(container.textContent).toMatch(/Every branch has died/);
    exerciseDemo(container);
    unmount();
  });

  it('SubsetConstructionDemo builds the DFA row by row', () => {
    const { container, unmount } = render(<SubsetConstructionDemo />);
    expect(container.textContent).toMatch(/\{q0\}\. Call it A/);
    fireEvent.click(screen.getByText('Step'));
    expect(container.textContent).toMatch(/From A = \{q0\}: on a → \{q0, q1\} = B; on b → \{q0\} = A\. New: B\./);
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/The NFA’s 4 states gave 6 DFA states.*15 non-empty subsets.*Checked/);
    fireEvent.click(screen.getByText('3rd from the end is 1'));
    fireEvent.click(screen.getByText('Finish'));
    expect(container.textContent).toMatch(/4 states gave 8 DFA states/);
    fireEvent.click(screen.getByText('Edit the NFA'));
    exerciseDemo(container);
    unmount();
  });

  it('BlowupDemo measures 2ⁿ', async () => {
    const { container, unmount } = render(<BlowupDemo maxN={8} />);
    await settleUntil(container, /For n = 8 the NFA has 9 states/);
    expect(container.textContent).toMatch(/builds 256, and minimisation leaves 256\. Every row is exactly 2ⁿ/);
    exerciseDemo(container);
    unmount();
  });
});
