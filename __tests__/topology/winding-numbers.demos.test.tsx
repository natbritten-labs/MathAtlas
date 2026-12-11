import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DrawAndWind } from '@/components/Topology/WindingNumbers/DrawAndWind';
import { CircleDegree } from '@/components/Topology/WindingNumbers/CircleDegree';
import { PolynomialWinding } from '@/components/Topology/WindingNumbers/PolynomialWinding';
import { exerciseDemo, expectFiniteText } from './exercise-demo';

afterEach(cleanup);

describe('Winding Numbers demos survive every control', () => {
  it('draw and wind', () => {
    const { container } = render(<DrawAndWind />);
    exerciseDemo(container);
    expect(screen.getByText(/winding number \(signed crossings\)/)).toBeTruthy();
  });

  it('degree of a circle map, including the moment the blend hits zero', () => {
    const { container } = render(<CircleDegree />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'zᵃ + c·zᵇ' }));
    fireEvent.change(screen.getByRole('slider', { name: 'a' }), { target: { value: 1 } });
    fireEvent.change(screen.getByRole('slider', { name: 'b' }), { target: { value: 3 } });
    fireEvent.change(screen.getByRole('slider', { name: '|c|' }), { target: { value: 1 } });
    fireEvent.change(screen.getByRole('slider', { name: 'angle of c' }), { target: { value: 180 } });
    expectFiniteText(container);
    expect(screen.getByText('undefined')).toBeTruthy();
  });

  it('the polynomial demo at r = 0 and with every root added and removed', () => {
    const { container } = render(<PolynomialWinding />);
    exerciseDemo(container);
    for (let k = 0; k < 6; k++) fireEvent.click(screen.getByRole('button', { name: 'Add a root' }));
    fireEvent.change(screen.getByRole('slider', { name: 'radius r' }), { target: { value: 2.5 } });
    expectFiniteText(container);
    for (let k = 0; k < 6; k++) fireEvent.click(screen.getByRole('button', { name: 'Remove a root' }));
    expectFiniteText(container);
  });
});
