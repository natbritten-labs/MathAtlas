import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RuleExplorer } from '@/components/CollatzConjecture/OtherRules/RuleExplorer';
import { MultiplierDrift } from '@/components/CollatzConjecture/OtherRules/MultiplierDrift';
import { WhereStartsGo } from '@/components/CollatzConjecture/OtherRules/WhereStartsGo';
import { driveSliders, exerciseComponent, expectFinite, typeIntoInputs } from '../proofs/driveDemo';

afterEach(cleanup);

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));
const settle = async (c: HTMLElement) => {
  for (let i = 0; i < 200 && /running/i.test(c.textContent ?? ''); i++) await wait(20);
};

describe('Other Rules demos', () => {
  it('survives every control', () => {
    for (const Demo of [RuleExplorer, MultiplierDrift]) exerciseComponent(Demo);
  });

  it('explorer: 13 and 17 cycle under 5n + 1, 7 escapes, and 3n − 1 has the cycle through 5', () => {
    const { container } = render(<RuleExplorer />);
    expect(container.textContent).toMatch(/cycle: 13 → 66 → 33 → 166 → 83 → 416 → 208 → 104 → 52 → 26 → 13/);
    fireEvent.click(screen.getByRole('button', { name: '17' }));
    expect(container.textContent).toMatch(/17 → 86 → 43 → 216/);
    fireEvent.click(screen.getByRole('button', { name: '7' }));
    expect(container.textContent).toMatch(/passed 400 binary digits/);
    fireEvent.click(screen.getByRole('radio', { name: '3n − 1' }));
    expect(container.textContent).toMatch(/cycle: 5 → 14 → 7 → 20 → 10 → 5/);
    fireEvent.click(screen.getByRole('radio', { name: '3n + 1' }));
    fireEvent.click(screen.getByRole('button', { name: '2¹⁰⁰ − 1' }));
    expect(container.textContent).toMatch(/through 1/);
    typeIntoInputs(container, ['9'.repeat(200), '9'.repeat(201), '2^600', '']);
    expectFinite(container);
  });

  it('drift: q = 3 drifts down, q = 5 up', () => {
    const { container } = render(<MultiplierDrift />);
    expect(container.textContent).toMatch(/typical factor per odd step is 5\/4 > 1/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '3' } });
    expect(container.textContent).toMatch(/3 is the only odd multiplier besides 1 below 4/);
    fireEvent.change(slider, { target: { value: '1' } });
    expect(container.textContent).toMatch(/Every orbit falls/);
    expectFinite(container);
  });

  it('classifier: three cycles for 3n − 1, all to 1 for 3n + 1, escapes for 5n + 1', async () => {
    const { container } = render(<WhereStartsGo />);
    await settle(container);
    expect(container.textContent).toMatch(/ends in one of 3 cycles: 1 \(/);
    fireEvent.click(screen.getByRole('radio', { name: '3n + 1' }));
    await settle(container);
    expect(container.textContent).toMatch(/All 2500 starts so far reach the cycle 1 → 4 → 2/);
    fireEvent.click(screen.getByRole('radio', { name: '5n + 1' }));
    await settle(container);
    expect(container.textContent).toMatch(/cycles through 1, 13, 17/);
    fireEvent.click(screen.getByRole('radio', { name: '7n + 1' }));
    driveSliders(container);
    expectFinite(container);
  });
});
