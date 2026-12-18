import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LogisticTrainerDemo } from '@/components/MachineLearning/Classification/LogisticTrainerDemo';
import { LossShapesDemo } from '@/components/MachineLearning/Classification/LossShapesDemo';
import { CalibrationDemo } from '@/components/MachineLearning/Classification/CalibrationDemo';
import { exerciseDemo, installStubs, settle } from './demoHelpers';

beforeAll(installStubs);

describe('Classification demos', () => {
  it('LogisticTrainerDemo trains and explains separable data', async () => {
    const { container, unmount } = render(<LogisticTrainerDemo />);
    fireEvent.click(screen.getByText('Separable clouds'));
    await settle(600);
    expect(container.textContent).toMatch(/weights keep growing|classified correctly/);
    fireEvent.click(screen.getByText('Ring'));
    await settle(400);
    expect(container.textContent).toMatch(/straight boundary|on the right side/);
    exerciseDemo(container);
    unmount();
  });

  it('LossShapesDemo contrasts the gradients', () => {
    const { container, unmount } = render(<LossShapesDemo />);
    expect(container.textContent).toMatch(/confidently wrong/);
    exerciseDemo(container);
    unmount();
  });

  it('CalibrationDemo keeps accuracy fixed under temperature', () => {
    const { container, unmount } = render(<CalibrationDemo />);
    const acc = container.textContent!.match(/(\d+\.\d)%accuracy/)![1];
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '-0.8' } });
    expect(container.textContent).toMatch(/overconfident/);
    expect(container.textContent).toContain(`${acc}%accuracy`);
    exerciseDemo(container);
    unmount();
  });
});
