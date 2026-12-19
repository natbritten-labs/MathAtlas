import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SurpriseDemo } from '@/components/MachineLearning/InformationTheory/SurpriseDemo';
import { CrossEntropyDemo } from '@/components/MachineLearning/InformationTheory/CrossEntropyDemo';
import { KlDirectionDemo } from '@/components/MachineLearning/InformationTheory/KlDirectionDemo';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Information theory demos', () => {
  it('SurpriseDemo runs from certainty to uniform', () => {
    const { container, unmount } = render(<SurpriseDemo />);
    expect(container.textContent).toMatch(/bits of surprise/);
    fireEvent.click(screen.getByLabelText(/^z:/));
    expect(container.textContent).toMatch(/“z” has probability/);
    fireEvent.change(sliders(container)[0], { target: { value: '-2' } });
    expect(container.textContent).toMatch(/entropy is 0/);
    fireEvent.change(sliders(container)[0], { target: { value: '2' } });
    expect(container.textContent).toMatch(/4\.75 bits, log₂ 27/);
    exerciseDemo(container);
    unmount();
  });

  it('CrossEntropyDemo goes infinite without smoothing and splits into H + KL with it', () => {
    const { container, unmount } = render(<CrossEntropyDemo />);
    expect(container.textContent).toMatch(/cross-entropy is infinite/);
    fireEvent.change(sliders(container)[1], { target: { value: '0.5' } });
    expect(container.textContent).toMatch(/that no model can avoid/);
    fireEvent.change(sliders(container)[0], { target: { value: '10' } });
    fireEvent.change(sliders(container)[1], { target: { value: '0' } });
    expect(container.textContent).toMatch(/almost exactly the truth/);
    exerciseDemo(container);
    unmount();
  });

  it('KlDirectionDemo separates the two fits', () => {
    const { container, unmount } = render(<KlDirectionDemo />);
    expect(container.textContent).toMatch(/commits to the (left|right) bump/);
    fireEvent.change(sliders(container)[0], { target: { value: '0' } });
    expect(container.textContent).toMatch(/both directions agree/);
    exerciseDemo(container);
    unmount();
  });
});
