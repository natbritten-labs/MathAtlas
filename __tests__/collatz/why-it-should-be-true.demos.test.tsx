import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThreeQuartersDemo } from '@/components/CollatzConjecture/WhyItShouldBeTrue/ThreeQuartersDemo';
import { WalkVsOrbit } from '@/components/CollatzConjecture/WhyItShouldBeTrue/WalkVsOrbit';
import { PredictedStoppingTimes } from '@/components/CollatzConjecture/WhyItShouldBeTrue/PredictedStoppingTimes';
import { exerciseComponent, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

const SmallQuarters = () => <ThreeQuartersDemo samples={[50, 400]} />;
const SmallPredicted = () => <PredictedStoppingTimes tops={[5, 12]} per={3} />;

describe('Why It Should Be True demos', () => {
  it('survives every control', () => {
    for (const Demo of [SmallQuarters, WalkVsOrbit, SmallPredicted]) exerciseComponent(Demo);
  });

  it('three quarters: halvings average about 2 and the factor about 3/4', () => {
    const { container } = render(<ThreeQuartersDemo samples={[50, 2_000]} />);
    const text = container.textContent ?? '';
    const mean = Number(/The mean number of halvings is ([\d.]+)/.exec(text)![1]);
    expect(mean).toBeGreaterThan(1.85);
    expect(mean).toBeLessThan(2.15);
    expect(text).toMatch(/comes to 0\.[67]\d\d in geometric mean/);
    fireEvent.click(screen.getByRole('radio', { name: '50 numbers' }));
    expect(container.textContent).toMatch(/With only 50 samples the bars wobble/);
    fireEvent.change(screen.getByLabelText('Digits in each odd number'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/only a handful of odd numbers/);
    expectFinite(container);
  });

  it('random walks: 2¹⁰⁰ − 1 against walks and the 6.95 ln n prediction', () => {
    const { container } = render(<WalkVsOrbit />);
    expect(container.textContent).toMatch(/The real orbit \(blue\) took \d+ steps of T/);
    expect(container.textContent).toMatch(/the average rate predicts 482/);
    fireEvent.change(screen.getByLabelText('Random walks'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'New coin flips' }));
    expect(container.textContent).toMatch(/The 1 coin-flip walk \(pink\)/);
    fireEvent.change(screen.getByLabelText('Start n'), { target: { value: '1' } });
    expect(container.textContent).toMatch(/Start above 1/);
    typeIntoInputs(container, ['9'.repeat(300), '2^999', 'x']);
    expectFinite(container);
  });

  it('predicted stopping times: measured slope close to 6.95 and 10.43', async () => {
    const { container } = render(<PredictedStoppingTimes tops={[5, 30]} per={6} />);
    await waitFor(() => expect(container.textContent).toMatch(/All \d+ sizes/), { timeout: 15_000 });
    const slope = Number(/The best line through the measured means has slope ([\d.]+)/.exec(container.textContent ?? '')![1]);
    expect(slope).toBeGreaterThan(5.5);
    expect(slope).toBeLessThan(8.5);
    fireEvent.click(screen.getByRole('radio', { name: 'Collatz steps (10.43 ln n)' }));
    expect(container.textContent).toMatch(/the coin-flip heuristic predicts 10\.43/);
    expectFinite(container);
  });
});
