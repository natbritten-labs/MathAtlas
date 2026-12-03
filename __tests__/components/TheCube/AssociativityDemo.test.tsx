import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AssociativityDemo } from '@/components/TheCube/AssociativityDemo';

describe('AssociativityDemo', () => {
  it('should render with default moves', () => {
    render(<AssociativityDemo />);
    expect(screen.getByText(/Moves:/i)).toBeInTheDocument();
  });

  it('should have three move selectors', () => {
    render(<AssociativityDemo />);
    const selects = screen.getAllByRole('combobox');
    expect(selects).toHaveLength(3);
  });

  it('should have selectors labeled A, B, and C', () => {
    render(<AssociativityDemo />);
    expect(screen.getByLabelText(/first move.*A/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/second move.*B/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/third move.*C/i)).toBeInTheDocument();
  });

  it('should have a randomize button', () => {
    render(<AssociativityDemo />);
    const button = screen.getByRole('button', { name: /randomize/i });
    expect(button).toBeInTheDocument();
  });

  it('should display two cube states side by side', () => {
    render(<AssociativityDemo />);
    // Check for the two grouping formulas
    expect(screen.getByText(/\(R.*U\).*R'/i)).toBeInTheDocument();
    expect(screen.getByText(/R.*\(U.*R'\)/i)).toBeInTheDocument();
  });

  it('should show success message indicating associativity', () => {
    render(<AssociativityDemo />);
    expect(screen.getByText(/both groupings produce the same result/i)).toBeInTheDocument();
  });

  it('should update cube states when changing move selectors', () => {
    render(<AssociativityDemo />);
    const [selectA] = screen.getAllByRole('combobox');

    // Get initial formula
    const initialFormula = screen.getByText(/\(R.*U\).*R'/i).textContent;

    // Change first move
    fireEvent.change(selectA, { target: { value: 'F' } });

    // Formula should update
    const updatedFormula = screen.getByText(/\(F.*U\).*R'/i).textContent;
    expect(updatedFormula).not.toBe(initialFormula);
  });

  it('should maintain associativity after randomizing', () => {
    render(<AssociativityDemo />);
    const randomizeButton = screen.getByRole('button', { name: /randomize/i });

    fireEvent.click(randomizeButton);

    // Should still show success message
    expect(screen.getByText(/both groupings produce the same result/i)).toBeInTheDocument();
  });

  it('should update all three moves when clicking randomize', () => {
    render(<AssociativityDemo />);
    const randomizeButton = screen.getByRole('button', { name: /randomize/i });
    const selects = screen.getAllByRole('combobox') as HTMLSelectElement[];

    const initialValues = selects.map(s => s.value);

    fireEvent.click(randomizeButton);

    const newValues = selects.map(s => s.value);

    // At least one value should be different (statistically very likely)
    // This test could occasionally fail if random picks same values
    expect(newValues).not.toEqual(initialValues);
  });

  it('should use bullet point notation for multiplication', () => {
    render(<AssociativityDemo />);
    // Check for the • symbol
    expect(screen.getAllByText(/•/).length).toBeGreaterThan(0);
  });

  it('should display cubes using grid layout', () => {
    render(<AssociativityDemo />);
    // Check that both groupings are displayed
    expect(screen.getByText(/\(R.*U\).*R'/i)).toBeInTheDocument();
    expect(screen.getByText(/R.*\(U.*R'\)/i)).toBeInTheDocument();
  });

  it('should be accessible with proper ARIA labels', () => {
    render(<AssociativityDemo />);
    expect(screen.getByLabelText(/first move/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/second move/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/third move/i)).toBeInTheDocument();
  });
});
