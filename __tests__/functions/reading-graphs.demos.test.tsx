import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { WalkStory } from '@/components/Functions/ReadingGraphs/WalkStory';
import { FillTheVessel } from '@/components/Functions/ReadingGraphs/FillTheVessel';
import { GraphReader } from '@/components/Functions/ReadingGraphs/GraphReader';
import { MisleadingAxes } from '@/components/Functions/ReadingGraphs/MisleadingAxes';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);

describe('Reading Graphs demos', () => {
  it('survive every control', () => {
    for (const Demo of [WalkStory, FillTheVessel, GraphReader, MisleadingAxes]) exerciseComponent(Demo);
  });

  it('walk: the story follows the points', () => {
    const { container } = render(<WalkStory />);
    expect(container.textContent).toMatch(/walks 180 m away from home over 3 minutes/);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Distance after 8 minutes' }), { key: 'ArrowUp' });
    expect(container.textContent).toMatch(/walks 50 m back towards home in one minute/);
  });

  it('vessel: a straight glass fills in a straight line', () => {
    const { container } = render(<FillTheVessel />);
    expect(container.textContent).toMatch(/steepest where the vessel is narrowest, 15 cm up/);
    fireEvent.click(screen.getByRole('radio', { name: 'Straight glass' }));
    expect(container.textContent).toMatch(/the graph is a straight line/);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Radius 0 centimetres up' }), { key: 'ArrowLeft' });
    expect(container.textContent).toMatch(/narrowest, 0 cm up/);
  });

  it('reader: finds the features of a cubic', () => {
    const { container } = render(<GraphReader />);
    expect(container.textContent).toMatch(/Peaks at x = −2/);
    expect(container.textContent).toMatch(/rises to x = −2, then falls to x = 2, then rises to x = 5/);
    expect(container.textContent).toMatch(/from 4 to −2\.75: on average it loses 2\.25/);
  });

  it('axes: starting at zero is honest', () => {
    const { container } = render(<MisleadingAxes />);
    expect(container.textContent).toMatch(/times as tall as the first/);
    fireEvent.change(screen.getByLabelText('Where the vertical axis starts'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/Exaggeration/);
    expect(container.textContent).toMatch(/×1Exaggeration/);
  });
});
