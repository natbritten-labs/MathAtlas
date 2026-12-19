import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DescentDemo } from '@/components/MachineLearning/LossLandscapes/DescentDemo';
import { OptimizerRaceDemo } from '@/components/MachineLearning/LossLandscapes/OptimizerRaceDemo';
import { BasinsDemo } from '@/components/MachineLearning/LossLandscapes/BasinsDemo';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

describe('Loss Landscapes demos', () => {
  it('DescentDemo diverges above the step-size limit', () => {
    const { container, unmount } = render(<DescentDemo />);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[0], { target: { value: '8' } });
    expect(container.textContent).toMatch(/Diverg(ed|ing)/);
    fireEvent.click(screen.getByText('Saddle'));
    fireEvent.change(container.querySelectorAll('input[type="range"]')[0], { target: { value: '3' } });
    expect(container.textContent).toMatch(/Stuck on the saddle/);
    exerciseDemo(container);
    unmount();
  });

  it('OptimizerRaceDemo races three optimisers', () => {
    const { container, unmount } = render(<OptimizerRaceDemo />);
    expect(container.textContent).toMatch(/Fastest here/);
    exerciseDemo(container);
    unmount();
  });

  it('BasinsDemo colours the basins', () => {
    const { container, unmount } = render(<BasinsDemo />);
    expect(container.textContent).toMatch(/of starts reach the lowest minimum/);
    exerciseDemo(container);
    unmount();
  });
});
