import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DescribeDemo } from '@/components/TheoryOfComputation/KolmogorovComplexity/DescribeDemo';
import { CountingDemo } from '@/components/TheoryOfComputation/KolmogorovComplexity/CountingDemo';
import { OmegaDemo } from '@/components/TheoryOfComputation/KolmogorovComplexity/OmegaDemo';
import { exerciseDemo, expectFinite, installResizeObserver, settleUntil, typeIntoInputs } from './demoHelpers';

beforeAll(installResizeObserver);

describe('Kolmogorov Complexity demos', () => {
  it('DescribeDemo compresses repeats and not random bits', () => {
    const { container, unmount } = render(<DescribeDemo />);
    expect(container.textContent).toMatch(/The shortest program in the toy language is \d+ bits/);
    fireEvent.click(screen.getByText('Random'));
    expect(container.textContent).toMatch(/No program in the toy language beats writing the string out/);
    fireEvent.click(screen.getByText('Your own'));
    typeIntoInputs(container, ['', '0102', '1'.repeat(300), '0000000011111111']);
    exerciseDemo(container);
    unmount();
  });

  it('CountingDemo describes every string of length 8 and respects the counting bound', async () => {
    const { container, unmount } = render(<CountingDemo initial={8} />);
    await settleUntil(container, /All 256 strings of length 8 described/);
    expect(container.textContent).toMatch(/Writing one out costs 17 bits .*and 236 of them \(92.2%\) have no shorter description/);
    const m = /Only ([\d,]+) can be described in fewer than 8 bits, far below the counting bound of 256/.exec(container.textContent ?? '');
    expect(m).not.toBeNull();
    expect(Number(m![1].replace(/,/g, ''))).toBeLessThan(256);
    expectFinite(container);
    unmount();
  });

  it('OmegaDemo builds a lower bound on Ω', async () => {
    const { container, unmount } = render(<OmegaDemo chunk={500} />);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: slider.min } });
    fireEvent.click(screen.getByText('Run'));
    await settleUntil(container, /closed terms up to \d+ bits judged/, 10_000);
    expect(container.textContent).toMatch(/All [\d,]+ closed terms up to 12 bits judged/);
    expect(container.textContent).toMatch(/Ω ≥ 0\.[01]+/);
    expectFinite(container);
    unmount();
  });
});
