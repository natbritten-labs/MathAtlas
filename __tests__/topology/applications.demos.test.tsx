import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MotionPlanning } from '@/components/Topology/Applications/MotionPlanning';
import { ShapeOfData } from '@/components/Topology/Applications/ShapeOfData';
import { InscribedSquares } from '@/components/Topology/Applications/InscribedSquares';
import { exerciseDemo, expectFinite } from './driveDemo';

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
    exerciseDemo(render(<ShapeOfData />).container);
    cleanup();
    // A fresh mount, so the sample is the default one rather than one drawn by "New sample".
    const { container } = render(<ShapeOfData />);
    // The default circle is one piece before its loop is born, and the callout says so.
    expect(screen.getByText(/ring has not closed yet/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Circle' }));
    fireEvent.change(screen.getByRole('slider', { name: 'points' }), { target: { value: 30 } });
    fireEvent.change(screen.getByRole('slider', { name: 'noise' }), { target: { value: 0.03 } });
    fireEvent.change(screen.getByRole('slider', { name: 'scale ε' }), { target: { value: 1 } });
    expect(screen.getByText(/1 loop/)).toBeTruthy();
    expectFinite(container);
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
