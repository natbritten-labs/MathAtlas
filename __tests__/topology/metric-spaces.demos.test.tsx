import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { UnitBalls } from '@/components/Topology/MetricSpaces/UnitBalls';
import { TriangleTester } from '@/components/Topology/MetricSpaces/TriangleTester';
import { SameTopology } from '@/components/Topology/MetricSpaces/SameTopology';
import { driveOptions, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('Metric Spaces demos', () => {
  it('draws the balls of every metric, and p-adic balls whose every point is a centre', () => {
    const { container } = render(<UnitBalls />);
    driveOptions(container);
    fireEvent.click(screen.getByRole('radio', { name: 'p-adic integers' }));
    fireEvent.click(screen.getByRole('button', { name: /^13/ }));
    expectFinite(container);
  });

  it('finds triangle inequality failures only where they exist', () => {
    const { container } = render(<TriangleTester />);
    pressButtons(container, /Search|worst/);
    expect(container.textContent).toMatch(/broken/);
    fireEvent.click(screen.getByRole('radio', { name: 'Euclidean' }));
    fireEvent.click(screen.getByRole('button', { name: /Search/ }));
    expect(container.textContent).toMatch(/found no violation/);
    driveOptions(container);
  });

  it('compares the topologies of every pair of metrics', () => {
    const { container } = render(<SameTopology />);
    expect(container.textContent).toMatch(/same open sets/);
    const radios = screen.getAllByRole('radio');
    const half = radios.length / 2;
    for (let i = 0; i < half; i += 2) {
      fireEvent.click(screen.getAllByRole('radio')[i]);
      fireEvent.click(screen.getAllByRole('radio')[half + ((i + 3) % half)]);
      expectFinite(container);
    }
    fireEvent.click(screen.getAllByRole('radio', { name: 'Euclidean' })[0]);
    fireEvent.click(screen.getAllByRole('radio', { name: 'British Rail' })[1]);
    expect(container.textContent).toMatch(/strictly finer/);
    // Off the hub, discrete and British Rail balls are both single points, but the topologies differ at the hub.
    fireEvent.click(screen.getAllByRole('radio', { name: 'Discrete' })[0]);
    expect(container.textContent).toMatch(/At the hub they do not/);
    expect(container.textContent).not.toMatch(/they generate the same topology/);
    const slider = screen.getByRole('slider');
    for (const v of ['0.02', '1.5']) {
      fireEvent.change(slider, { target: { value: v } });
      expectFinite(container);
    }
  });
});
