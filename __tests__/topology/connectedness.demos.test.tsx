import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PaintComponents } from '@/components/Topology/Connectedness/PaintComponents';
import { SineCurve } from '@/components/Topology/Connectedness/SineCurve';
import { IntermediateValues } from '@/components/Topology/Connectedness/IntermediateValues';
import { driveOptions, driveSliders, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('Connectedness demos', () => {
  it('counts pieces of every preset under both rules and finds paths', () => {
    const { container } = render(<PaintComponents />);
    expect(container.textContent).toMatch(/One piece that encloses a hole/);
    pressButtons(container, /Diamond|Diagonal|Blobs|Checkerboard|Clear/);
    driveOptions(container, false);
    fireEvent.click(screen.getByRole('button', { name: 'Diagonal' }));
    fireEvent.click(screen.getByRole('button', { name: /Pick two squares/ }));
    const painted = screen.getAllByRole('button', { name: /piece/ });
    fireEvent.click(painted[0]);
    fireEvent.click(painted[painted.length - 1]);
    expectFinite(container);
    expect(container.textContent).toMatch(/Path between the picked squares/);
  });

  it('zooms into the sine curve to the deepest setting', () => {
    const { container } = render(<SineCurve />);
    driveSliders(container);
    expect(container.textContent).toMatch(/not path-connected/);
  });

  it('bisects and levels the table', () => {
    const { container } = render(<IntermediateValues />);
    driveSliders(container);
    pressButtons(container, /crossings|signs|flat/);
    fireEvent.click(screen.getByRole('radio', { name: 'The wobbly table' }));
    driveSliders(container);
    pressButtons(container, /level|floor|bumps/, 3);
    fireEvent.click(screen.getByRole('button', { name: /Turn to the level angle/ }));
    expect(container.textContent).toMatch(/can rest on all four at once/);
    expectFinite(container);
  });
});
