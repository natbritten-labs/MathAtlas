import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { HiddenUnitsDemo } from '@/components/MachineLearning/NeuralNetworks/HiddenUnitsDemo';
import { MlpTrainerDemo } from '@/components/MachineLearning/NeuralNetworks/MlpTrainerDemo';
import { DepthDemo } from '@/components/MachineLearning/NeuralNetworks/DepthDemo';
import { exerciseDemo, installStubs, settle } from './demoHelpers';

beforeAll(installStubs);

// Exercising every control re-renders the whole demo many times; on a busy CI runner that
// has taken more than 25 s.
const HEAVY_DEMO_TIMEOUT = 90_000;

const sliders = (c: HTMLElement) => [...c.querySelectorAll('input[type="range"]')] as HTMLInputElement[];

describe('Neural Networks demos', () => {
  it('HiddenUnitsDemo builds the interpolant and trains', async () => {
    const { container, unmount } = render(<HiddenUnitsDemo />);
    expect(container.textContent).toMatch(/6 hand-set units join the target's values at 7/);
    expect(container.textContent).toMatch(/[1-6]kinks inside/);
    fireEvent.click(screen.getByText('Train it'));
    await settle(500);
    expect(container.textContent).toMatch(/Adam steps|Random starting weights/);
    exerciseDemo(container);
    unmount();
  });

  it('MlpTrainerDemo trains and reports accuracy', async () => {
    const { container, unmount } = render(<MlpTrainerDemo />);
    await settle(600);
    expect(container.textContent).toMatch(/training accuracy/);
    fireEvent.click(screen.getByText('No hidden layer'));
    expect(container.textContent).toMatch(/logistic regression/);
    exerciseDemo(container);
    unmount();
  }, HEAVY_DEMO_TIMEOUT);

  it('DepthDemo doubles the pieces with every layer', () => {
    const { container, unmount } = render(<DepthDemo />);
    fireEvent.change(sliders(container)[0], { target: { value: '6' } });
    expect(container.textContent).toContain('64linear pieces, deep');
    expect(container.textContent).toMatch(/would take 63/);
    exerciseDemo(container);
    unmount();
  });
});
