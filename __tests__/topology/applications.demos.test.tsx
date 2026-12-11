import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionPlanning } from '@/components/Topology/Applications/MotionPlanning';
import { ShapeOfData } from '@/components/Topology/Applications/ShapeOfData';
import { InscribedSquares } from '@/components/Topology/Applications/InscribedSquares';
import { exerciseDemo, expectFiniteText } from './exercise-demo';

afterEach(cleanup);

describe('Topology at Work demos survive every control', () => {
  it('motion planning, with a robot too big for the gap', () => {
    const { container } = render(<MotionPlanning />);
    expect(screen.getByText(/so a path exists/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'robot radius' }), { target: { value: 0.12 } });
    expect(screen.getByText(/No path exists/)).toBeTruthy();
    exerciseDemo(container);
  });

  it('the shape of data across every cloud and scale', () => {
    const { container } = render(<ShapeOfData />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Circle' }));
    fireEvent.change(screen.getByRole('slider', { name: 'points' }), { target: { value: 30 } });
    fireEvent.change(screen.getByRole('slider', { name: 'noise' }), { target: { value: 0.03 } });
    fireEvent.change(screen.getByRole('slider', { name: 'scale ε' }), { target: { value: 0.5 } });
    expect(screen.getByText(/1 loop/)).toBeTruthy();
    expectFiniteText(container);
  });

  it('inscribed squares on every preset', () => {
    const { container } = render(<InscribedSquares />);
    for (const name of ['Triangle', 'Star', 'Blob']) {
      fireEvent.click(screen.getByRole('radio', { name }));
      expect(screen.getByText(/Found \d inscribed square/)).toBeTruthy();
    }
    exerciseDemo(container);
  });
});
