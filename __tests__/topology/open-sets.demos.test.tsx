import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BuildTopology } from '@/components/Topology/OpenSets/BuildTopology';
import { TopologyBrowser } from '@/components/Topology/OpenSets/TopologyBrowser';
import { ClosureLab } from '@/components/Topology/OpenSets/ClosureLab';
import { driveOptions, driveSliders, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('Open Sets demos', () => {
  it('shows the failing witness and closes the family up', () => {
    const { container } = render(<BuildTopology />);
    expect(container.textContent).toMatch(/their union \{a, b\} is not/);
    fireEvent.click(screen.getByRole('button', { name: 'Close it up' }));
    expect(container.textContent).toMatch(/smallest topology/);
    driveOptions(container, false);
    pressButtons(container, /Discrete|Indiscrete|Nested|Clear|Close/);
    // Click every subset of four points in and out.
    fireEvent.click(screen.getByRole('radio', { name: '4 points' }));
    for (const chip of screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') !== null)) fireEvent.click(chip);
    expectFinite(container);
  });

  it('browses every kind of topology on one to four points', () => {
    const { container } = render(<TopologyBrowser />);
    expect(container.textContent).toMatch(/355/);
    driveOptions(container);
    fireEvent.click(screen.getByRole('radio', { name: '4 points' }));
    fireEvent.click(screen.getByRole('radio', { name: 'All kinds' }));
    for (let k = 0; k < 40; k++) fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(container.textContent).toMatch(/Kind 33 of 33/);
    expectFinite(container);
  });

  it('computes interior, closure and boundary in both spaces', () => {
    const { container } = render(<ClosureLab />);
    driveSliders(container);
    for (const p of ['a', 'b', 'c', 'd']) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Point ${p}`) }));
    expectFinite(container);
    fireEvent.click(screen.getByRole('radio', { name: 'The real line' }));
    driveOptions(container);
    pressButtons(container);
    driveSliders(container);
    expectFinite(container);
  });
});
