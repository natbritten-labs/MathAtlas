import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LineByHandDemo } from '@/components/MachineLearning/LearningFromExamples/LineByHandDemo';
import { CurveFitDemo } from '@/components/MachineLearning/LearningFromExamples/CurveFitDemo';
import { MoreDataDemo } from '@/components/MachineLearning/LearningFromExamples/MoreDataDemo';
import { exerciseDemo, installStubs, settle } from './demoHelpers';

beforeAll(installStubs);

describe('Learning from Examples demos', () => {
  it('LineByHandDemo reaches the best line by gradient descent', async () => {
    const { container, unmount } = render(<LineByHandDemo />);
    expect(container.textContent).toMatch(/times the best possible/);
    fireEvent.click(screen.getByText('Let gradient descent fit it'));
    await settle(400);
    expect(container.textContent).toMatch(/Gradient descent is walking downhill|best line|Close/);
    exerciseDemo(container);
    unmount();
  });

  it('CurveFitDemo reports interpolation when the degree reaches n − 1', () => {
    const { container, unmount } = render(<CurveFitDemo />);
    fireEvent.change(container.querySelectorAll('input[type="range"]')[0], { target: { value: '15' } });
    expect(container.textContent).toMatch(/memorised the noise/);
    exerciseDemo(container);
    unmount();
  });

  it('MoreDataDemo draws learning curves', () => {
    const { container, unmount } = render(<MoreDataDemo />);
    expect(container.textContent).toMatch(/average test error/);
    exerciseDemo(container);
    unmount();
  });
});
