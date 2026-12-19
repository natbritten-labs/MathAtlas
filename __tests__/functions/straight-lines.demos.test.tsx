import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TwoPointLine } from '@/components/Functions/StraightLines/TwoPointLine';
import { CrossingPrices } from '@/components/Functions/StraightLines/CrossingPrices';
import { LineByHand } from '@/components/Functions/StraightLines/LineByHand';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Straight Lines demos', () => {
  it('survive every control', () => {
    for (const Demo of [TwoPointLine, CrossingPrices, LineByHand]) exerciseComponent(Demo);
  });

  it('two points: slope, intercept and the vertical case', () => {
    const { container } = render(<TwoPointLine />);
    expect(container.textContent).toMatch(/y = x \+ 1/);
    press('Straight up');
    expect(container.textContent).toMatch(/not the graph of a function/);
    for (let i = 0; i < 12; i++) fireEvent.keyDown(screen.getByRole('slider', { name: 'First point' }), { key: 'ArrowUp' });
    expect(container.textContent).toMatch(/points are in the same place/);
    press('Through the origin');
    expect(container.textContent).toMatch(/y is proportional to x/);
  });

  it('prices: cross where the sums say', () => {
    const { container } = render(<CrossingPrices />);
    expect(container.textContent).toMatch(/cross at 5\.5 hours, where both cost \$20\.50/);
    press('Make them parallel');
    expect(container.textContent).toMatch(/never meet: plan A is always \$11\.00 cheaper/);
  });

  it('Forbes: the best line beats the starting one', () => {
    const { container } = render(<LineByHand />);
    expect(container.textContent).toMatch(/times the smallest total/);
    press('Best line');
    expect(container.textContent).toMatch(/This is the least-squares line/);
  });
});
