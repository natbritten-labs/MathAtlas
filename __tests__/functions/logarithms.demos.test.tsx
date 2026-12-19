import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TheQuestion } from '@/components/Functions/Logarithms/TheQuestion';
import { SlideRule } from '@/components/Functions/Logarithms/SlideRule';
import { BriggsRoots } from '@/components/Functions/Logarithms/BriggsRoots';
import { MultiplyByAdding } from '@/components/Functions/Logarithms/MultiplyByAdding';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

describe('Logarithms demos', () => {
  it('survive every control', () => {
    for (const Demo of [TheQuestion, SlideRule, BriggsRoots, MultiplyByAdding]) exerciseComponent(Demo);
  });

  it('the question: exact, between and below 1', () => {
    const { container } = render(<TheQuestion />);
    expect(container.textContent).toMatch(/multiply by 10, 3 times, and you land exactly on 1000.*one less than the number of digits/);
    choose('base 2');
    expect(container.textContent).toMatch(/9 times gets to 512; one more would overshoot to 1024/);
    slide('x', -1);
    expect(container.textContent).toMatch(/0\.1 is below 1/);
    slide('x', 0);
    expect(container.textContent).toMatch(/logarithm of 1 is 0/);
  });

  it('slide rule: sums set up for you, and read by hand', () => {
    const { container } = render(<SlideRule />);
    expect(container.textContent).toMatch(/left end of the C scale over 2 on D.*read 6\. Exactly, 2 × 3 = 6/);
    slide('b', 8);
    expect(container.textContent).toMatch(/right end of the C scale.*read 1\.6, and since the right end was used, multiply by ten: 16/);
    choose('a ÷ b');
    expect(container.textContent).toMatch(/read 2\.5 on D, which here stands for 0\.25/);
    choose('√a');
    slide('a', 49);
    expect(container.textContent).toMatch(/square root, 7\./);
    choose('a × b');
    slide('b', 3);
    slide('a', 2);
    choose('By hand');
    expect(container.textContent).toMatch(/it says 2 × 3 = 6/);
    fireEvent.keyDown(container.querySelector('[data-handle="cursor"]')!, { key: 'ArrowRight' });
    expect(container.textContent).toMatch(/it says 2 × 3\.01 = 6\.03/);
  });

  it('Briggs: each root adds about 0.3 of a decimal place', () => {
    const { container } = render(<BriggsRoots />);
    slide('Square roots taken', 54);
    expect(container.textContent).toContain('ratio of what is left above 1: 0.30102999566398');
    expect(container.textContent).toContain('log of 2: 0.30102999566398');
  });

  it('tables: five places give five figures or so', () => {
    const { container } = render(<MultiplyByAdding />);
    const off = () => Number(/out by ([\d.]+)%/.exec(container.textContent ?? '')?.[1]);
    expect(off()).toBeLessThan(0.01);
    choose('3 places');
    expect(off()).toBeGreaterThan(0.01);
    expect(container.textContent).toContain('22,931,967');
  });
});
