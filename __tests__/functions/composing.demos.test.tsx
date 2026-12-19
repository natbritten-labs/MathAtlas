import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ChainTracer } from '@/components/Functions/Composing/ChainTracer';
import { WhichOrder } from '@/components/Functions/Composing/WhichOrder';
import { OverAndOver } from '@/components/Functions/Composing/OverAndOver';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

describe('Composing Functions demos', () => {
  it('survive every control', () => {
    for (const Demo of [ChainTracer, WhichOrder, OverAndOver]) exerciseComponent(Demo);
  });

  it('tracer: both orders, and a chain that breaks', () => {
    const { container } = render(<ChainTracer />);
    expect(container.textContent).toMatch(/Start with 3\.5\. g turns it into 1\.5, and f turns that into 2\.25\. In the other order the answer is generally different/);
    choose('f first: g(f(x))');
    expect(container.textContent).toMatch(/f turns it into 12\.25, and g turns that into 10\.25/);
    choose('g first: f(g(x))');
    press('sqrt(x)');
    const x = container.querySelector('[data-handle="Input x"]')!;
    for (let i = 0; i < 8; i++) fireEvent.keyDown(x, { key: 'ArrowLeft' });
    expect(container.textContent).toMatch(/which f cannot accept, so the chain breaks/);
  });

  it('till: the coupon loses 20% of itself when it comes first', () => {
    const { container } = render(<WhichOrder />);
    expect(container.textContent).toContain('$80.00→$70.00→$56.00');
    expect(container.textContent).toContain('$80.00→$64.00→$54.00');
    expect(container.textContent).toMatch(/20% of \$10\.00 is \$2\.00/);
    choose('Sale and tax');
    expect(container.textContent).toMatch(/Both orders come to the same price\. Two percentages/);
  });

  it('repeating: fixed points, a two-cycle, no pattern, escape', () => {
    const { container } = render(<OverAndOver />);
    expect(container.textContent).toMatch(/settle at 0\.739085/);
    press('(x + 2/x)/2');
    expect(container.textContent).toMatch(/settle at 1\.41421/);
    press('3.2x(1 - x)');
    expect(container.textContent).toMatch(/going round 2 numbers for ever: 0\.513, 0\.7995/);
    press('3.9x(1 - x)');
    expect(container.textContent).toMatch(/neither settled nor started to repeat/);
    press('x^2');
    expect(container.textContent).toMatch(/run away/);
  });
});
