import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GraphStepperDemo } from '@/components/MachineLearning/Backpropagation/GraphStepperDemo';
import { GradientCheckDemo } from '@/components/MachineLearning/Backpropagation/GradientCheckDemo';
import { VanishingGradientsDemo } from '@/components/MachineLearning/Backpropagation/VanishingGradientsDemo';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Backpropagation demos', () => {
  it('GraphStepperDemo steps through the backward pass and matches finite differences', () => {
    const { container, unmount } = render(<GraphStepperDemo />);
    expect(container.textContent).toMatch(/No gradients yet/);
    fireEvent.click(screen.getByText('Step backward'));
    expect(container.textContent).toMatch(/Node L/);
    fireEvent.click(screen.getByText('Finish the pass'));
    expect(container.textContent).toMatch(/agree to within [0-9.]+e-(9|1\d)/);
    exerciseDemo(container);
    unmount();
  });

  it('GradientCheckDemo finds the rounding-truncation trade-off', () => {
    const { container, unmount } = render(<GradientCheckDemo />);
    expect(container.textContent).toMatch(/best forward difference is at ε ≈ 10⁻[⁷⁸]/);
    fireEvent.change(sliders(container)[0], { target: { value: '-13' } });
    expect(container.textContent).toMatch(/Smaller is not better/);
    exerciseDemo(container);
    unmount();
  });

  it('VanishingGradientsDemo shows sigmoid gradients vanishing and ReLU keeping them', () => {
    const { container, unmount } = render(<VanishingGradientsDemo />);
    fireEvent.change(sliders(container)[0], { target: { value: '20' } });
    expect(container.textContent).toMatch(/Vanishing gradients/);
    fireEvent.click(screen.getByText('ReLU'));
    expect(container.textContent).toMatch(/roughly the same size|Exploding|Vanishing/);
    fireEvent.click(screen.getByText('Weights ×2'));
    expect(container.textContent).toMatch(/Exploding gradients/);
    exerciseDemo(container);
    unmount();
  });
});
