import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ClassifyWords } from '@/components/Topology/Surfaces/ClassifyWords';
import { NormalFormSteps } from '@/components/Topology/Surfaces/NormalFormSteps';
import { TriangulationLab } from '@/components/Topology/Surfaces/TriangulationLab';
import { exerciseComponent } from './driveDemo';

afterEach(cleanup);

describe('Classification of Surfaces demos', () => {
  it('every control of each demo leaves finite numbers on screen', () => {
    for (const Demo of [ClassifyWords, NormalFormSteps, TriangulationLab]) exerciseComponent(Demo);
  });

  it('the normal form runs to the end on a long word and copes with a boundary word', () => {
    render(<NormalFormSteps />);
    const input = screen.getByLabelText('Surface word');
    fireEvent.change(input, { target: { value: 'abcdefghijkl a⁻¹ c b⁻¹ e d⁻¹ g f⁻¹ i h⁻¹ k j⁻¹ l' } });
    const next = screen.getByRole('button', { name: 'Next step' });
    for (let i = 0; i < 60 && !(next as HTMLButtonElement).disabled; i++) fireEvent.click(next);
    expect(screen.getAllByText(/Done in/).length).toBeGreaterThan(0);
    fireEvent.change(input, { target: { value: 'abcb' } });
    expect(screen.getAllByText(/boundary/).length).toBeGreaterThan(0);
  });

  it('the triangulation editor keeps χ through local moves and stops at its size cap', () => {
    render(<TriangulationLab />);
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole('button', { name: 'Subdivide a triangle' }));
    expect(screen.getByText('Euler characteristic χ').previousSibling?.textContent).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Add a handle' }));
    expect(screen.getByText('Euler characteristic χ').previousSibling?.textContent).toBe('0');
    const handle = screen.getByRole('button', { name: 'Add a handle' }) as HTMLButtonElement;
    for (let i = 0; i < 40 && !handle.disabled; i++) fireEvent.click(handle);
    expect(handle.disabled).toBe(true);
  });
});
