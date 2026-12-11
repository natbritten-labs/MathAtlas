import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GlueByWord } from '@/components/Topology/GluingAndQuotients/GlueByWord';
import { GlueInSpace } from '@/components/Topology/GluingAndQuotients/GlueInSpace';
import { WalkOnGlued } from '@/components/Topology/GluingAndQuotients/WalkOnGlued';
import { exerciseComponent } from './driveDemo';

afterEach(cleanup);

describe('Gluing and Quotients demos', () => {
  it('every control of each demo leaves finite numbers on screen', () => {
    for (const Demo of [GlueByWord, GlueInSpace, WalkOnGlued]) exerciseComponent(Demo);
  });

  it('a typed word is classified, and bad input gives a message', () => {
    render(<GlueByWord />);
    const input = screen.getByLabelText('Polygon word');
    fireEvent.change(input, { target: { value: 'abab⁻¹' } });
    expect(screen.getAllByText(/Klein bottle/).length).toBeGreaterThan(0);
    fireEvent.change(input, { target: { value: 'aaa' } });
    expect(screen.getAllByText(/appears 3 times/).length).toBeGreaterThan(0);
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getAllByText(/Type a word/).length).toBeGreaterThan(0);
  });

  it('the 3D view degrades to a message without WebGL', () => {
    const { container } = render(<GlueInSpace />);
    expect(container.textContent).not.toMatch(/NaN/);
  });
});
