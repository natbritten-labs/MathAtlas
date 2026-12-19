import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SoftLookupDemo } from '@/components/MachineLearning/Attention/SoftLookupDemo';
import { PronounDemo } from '@/components/MachineLearning/Attention/PronounDemo';
import { PositionsDemo } from '@/components/MachineLearning/Attention/PositionsDemo';
import { TransformerBlockDemo } from '@/components/MachineLearning/Attention/TransformerBlockDemo';
import { transformerParameters, GPT2_SMALL } from '@/lib/machine-learning/attention';
import { exerciseDemo, installStubs, typeIntoInputs } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Attention and Transformers demos', () => {
  it('GPT-2 XL has the published 1.56 billion parameters', () => {
    expect(transformerParameters({ ...GPT2_SMALL, layers: 48, dModel: 1600 }).total).toBe(1_557_611_200);
  });

  it('SoftLookupDemo goes from average to hard lookup', () => {
    const { container, unmount } = render(<SoftLookupDemo />);
    fireEvent.change(sliders(container)[2], { target: { value: '0' } });
    expect(container.textContent).toMatch(/plain average/);
    fireEvent.change(sliders(container)[2], { target: { value: '6' } });
    fireEvent.change(sliders(container)[1], { target: { value: '2.5' } });
    expect(container.textContent).toMatch(/hard lookup/);
    exerciseDemo(container);
    unmount();
  });

  it('PronounDemo resolves they → mice, survives shuffling, and handles bad input', () => {
    const { container, unmount } = render(<PronounDemo />);
    expect(container.textContent).toMatch(/“they” puts [89]\d% of its attention on “mice”/);
    fireEvent.click(screen.getByText('Shuffle the words'));
    expect(container.textContent).toMatch(/same word with the same weight/);
    fireEvent.click(screen.getByText('Example 3'));
    expect(container.textContent).toMatch(/splits its attention/);
    fireEvent.change(sliders(container)[1], { target: { value: '1' } });
    expect(container.textContent).toMatch(/“it” puts \d+% of its attention on “dog”/);
    typeIntoInputs(container, ['', '!!!', 'it']);
    expect(container.textContent).toMatch(/at least two words/);
    exerciseDemo(container);
    unmount();
  });

  it('PositionsDemo: similarity depends only on the offset', () => {
    const { container, unmount } = render(<PositionsDemo />);
    expect(container.textContent).toMatch(/largest difference (0e\+0|\de-1[4-6])/);
    exerciseDemo(container);
    unmount();
  });

  it('TransformerBlockDemo counts GPT-2 small exactly', () => {
    const { container, unmount } = render(<TransformerBlockDemo />);
    expect(container.textContent).toContain('124,439,808');
    fireEvent.change(sliders(container)[0], { target: { value: '48' } });
    fireEvent.click(screen.getByText('1600'));
    expect(container.textContent).toMatch(/largest GPT-2/);
    exerciseDemo(container);
    unmount();
  });
});
