import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HailstoneRunner } from '@/components/CollatzConjecture/ThreeNPlusOne/HailstoneRunner';
import { NeighboursDemo } from '@/components/CollatzConjecture/ThreeNPlusOne/NeighboursDemo';
import { ConjectureCheck } from '@/components/CollatzConjecture/ThreeNPlusOne/ConjectureCheck';
import { exerciseComponent, expectFinite, pressButtons, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

const SmallCheck = () => <ConjectureCheck limits={[500, 3000]} />;

describe('Three n Plus One demos', () => {
  it('survives every control', () => {
    for (const Demo of [HailstoneRunner, NeighboursDemo, SmallCheck]) exerciseComponent(Demo);
  });

  it('runner: steps 27 and shows its whole flight of 111 steps peaking at 9232', () => {
    const { container } = render(<HailstoneRunner />);
    expect(container.textContent).toMatch(/Start at 27\. Press Step/);
    fireEvent.click(screen.getByRole('button', { name: 'Step' }));
    expect(container.textContent).toMatch(/Step 1: 82, which is even/);
    fireEvent.click(screen.getByRole('button', { name: 'Show the whole flight' }));
    expect(container.textContent).toMatch(/27 reached 1 after 111 steps: 41 odd steps up and 70 halvings down\. It peaked at 9,232 at step 77/);
    fireEvent.click(screen.getByRole('button', { name: '2¹⁰ = 1024' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show the whole flight' }));
    expect(container.textContent).toMatch(/A power of two falls straight down: 10 halvings/);
    fireEvent.click(screen.getByRole('button', { name: 'a 300-digit number' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show the whole flight' }));
    expect(container.textContent).toMatch(/reached 1 after \d+ steps/);
    fireEvent.change(screen.getByLabelText('Start n'), { target: { value: '2^1000' } });
    expect(container.textContent).toMatch(/limited to 300 digits/);
    typeIntoInputs(container);
    expectFinite(container);
  });

  it('neighbours: 26, 27 and 28 take 10, 111 and 18 steps', () => {
    const { container } = render(<NeighboursDemo />);
    expect(container.textContent).toMatch(/27 takes 111 steps, 26 takes 10 and 28 takes 18/);
    expect(container.textContent).toMatch(/consecutive starts from \d+ all take exactly \d+ steps/);
    fireEvent.change(screen.getByLabelText('The middle start n'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/1 takes 0 steps/);
    fireEvent.change(screen.getByLabelText('The middle start n'), { target: { value: '9'.repeat(61) } });
    expect(container.textContent).toMatch(/limited to 60 digits/);
    pressButtons(container);
    expectFinite(container);
  });

  it('range check: every start reaches 1 and the longest flight below 3000 is 2919', async () => {
    const { container } = render(<ConjectureCheck limits={[500, 3000]} />);
    await waitFor(() => expect(container.textContent).toMatch(/Every start from 1 to 3,000 reaches 1/), { timeout: 10_000 });
    expect(container.textContent).toMatch(/The longest flight starts at 2,919 and takes 216 steps/);
    fireEvent.click(screen.getByRole('radio', { name: 'up to 500' }));
    await waitFor(() => expect(container.textContent).toMatch(/Every start from 1 to 500 reaches 1/), { timeout: 10_000 });
    expectFinite(container);
  });
});
