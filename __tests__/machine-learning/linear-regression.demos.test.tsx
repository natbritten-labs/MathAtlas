import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ProjectionDemo } from '@/components/MachineLearning/LinearRegression/ProjectionDemo';
import { NormalVsDescentDemo } from '@/components/MachineLearning/LinearRegression/NormalVsDescentDemo';
import { OutlierDemo } from '@/components/MachineLearning/LinearRegression/OutlierDemo';
import { exerciseDemo, installStubs } from './demoHelpers';

beforeAll(installStubs);

describe('Linear Regression demos', () => {
  it('ProjectionDemo shows a perpendicular residual', () => {
    const { container, unmount } = render(<ProjectionDemo />);
    expect(container.textContent).toMatch(/0 and 0/);
    expect(container.textContent).toMatch(/right angle/);
    exerciseDemo(container);
    unmount();
  });

  it('NormalVsDescentDemo converges to the exact line', () => {
    const { container, unmount } = render(<NormalVsDescentDemo />);
    fireEvent.click(screen.getByText('Centre x first'));
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '400' } });
    expect(container.textContent).toMatch(/two methods, one answer/);
    exerciseDemo(container);
    unmount();
  });

  it('OutlierDemo compares three losses', () => {
    const { container, unmount } = render(<OutlierDemo />);
    expect(container.textContent).toMatch(/One point has moved the least-squares slope/);
    exerciseDemo(container);
    unmount();
  });
});
