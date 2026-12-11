import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CantorSet } from '@/components/Topology/StrangeSpaces/CantorSet';
import { SpaceFilling } from '@/components/Topology/StrangeSpaces/SpaceFilling';
import { CoveringDimension } from '@/components/Topology/StrangeSpaces/CoveringDimension';
import { exerciseDemo, expectFiniteText } from './exercise-demo';

afterEach(cleanup);

describe('Strange Spaces demos survive every control', () => {
  it('the Cantor set at full depth and zoom, with every exact point', () => {
    const { container } = render(<CantorSet />);
    exerciseDemo(container);
    fireEvent.change(screen.getByRole('slider', { name: 'steps' }), { target: { value: 12 } });
    fireEvent.click(screen.getByRole('radio', { name: '¼' }));
    expect(screen.getByText(/not the end of any removed gap/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: '½' }));
    expect(screen.getByText(/needs the digit 1/)).toBeTruthy();
    expectFiniteText(container);
  });

  it('space-filling curves at every order, and the repeated centre point', () => {
    const { container } = render(<SpaceFilling />);
    expect(screen.getByText(/reaches this point 3 times/)).toBeTruthy();
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Hilbert (1891)' }));
    fireEvent.change(screen.getByRole('slider', { name: 'order' }), { target: { value: 7 } });
    expectFiniteText(container);
  });

  it('covering dimension in every mode', () => {
    const { container } = render(<CoveringDimension />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Cover a square' }));
    fireEvent.click(screen.getByRole('button', { name: 'Plain grid' }));
    expect(screen.getByText(/bricks meet at the yellow corners/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Brick wall' }));
    expect(screen.getByText(/some point lies in 3 bricks/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Remove a point' }));
    expect(screen.getByText(/leaves 2 pieces; removing one from the disc leaves 1/)).toBeTruthy();
  });
});
