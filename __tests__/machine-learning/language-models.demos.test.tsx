import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { BpeDemo } from '@/components/MachineLearning/LanguageModels/BpeDemo';
import { CharModelDemo } from '@/components/MachineLearning/LanguageModels/CharModelDemo';
import { SamplingDemo } from '@/components/MachineLearning/LanguageModels/SamplingDemo';
import { ScalingDemo } from '@/components/MachineLearning/LanguageModels/ScalingDemo';
import { BESIROGLU_2024, HOFFMANN_2022, scalingLoss } from '@/lib/machine-learning/scaling';
import { exerciseDemo, installStubs, settle, typeIntoInputs } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Language Models demos', () => {
  it('both fits predict Chinchilla beats Gopher, as the callout says', () => {
    for (const f of [HOFFMANN_2022, BESIROGLU_2024]) expect(scalingLoss(f, 70e9, 1.4e12)).toBeLessThan(scalingLoss(f, 280e9, 300e9));
  });

  it('BpeDemo compresses text and round-trips', () => {
    const { container, unmount } = render(<BpeDemo />);
    expect(container.textContent).toMatch(/Decoding gives back the text exactly: yes/);
    fireEvent.change(sliders(container)[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/every character is its own token/);
    typeIntoInputs(container, ['', 'zzz qqq ¿unknown?', 'x']);
    exerciseDemo(container);
    unmount();
  });

  it('CharModelDemo shows the n-gram trade-off and trains the neural model', async () => {
    const { container, unmount } = render(<CharModelDemo />);
    fireEvent.change(sliders(container)[0], { target: { value: '1' } });
    expect(container.textContent).toMatch(/ignores context/);
    fireEvent.change(sliders(container)[0], { target: { value: '8' } });
    expect(container.textContent).toMatch(/memorises/);
    fireEvent.click(container.querySelector('button')!);
    await settle(500);
    expect(container.textContent).toMatch(/neural sample \([1-9]/);
    exerciseDemo(container);
    unmount();
  });

  it('SamplingDemo: greedy, hot and truncated sampling', () => {
    const { container, unmount } = render(<SamplingDemo />);
    fireEvent.change(sliders(container)[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/greedy decoding/);
    fireEvent.change(sliders(container)[0], { target: { value: '2.5' } });
    expect(container.textContent).toMatch(/dissolves into nonsense/);
    typeIntoInputs(container, ['', '€€€', '12345']);
    exerciseDemo(container);
    unmount();
  });

  it('ScalingDemo finds the best split', () => {
    const { container, unmount } = render(<ScalingDemo />);
    expect(container.textContent).toMatch(/tokens per parameter/);
    fireEvent.change(sliders(container)[0], { target: { value: '19' } });
    exerciseDemo(container);
    unmount();
  });
});
