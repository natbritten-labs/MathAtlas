import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InverseDemo } from '@/components/TheCube/InverseDemo';

describe('InverseDemo', () => {
  it('should render with initial state at identity', () => {
    render(<InverseDemo />);
    expect(screen.getByText(/At identity/i)).toBeInTheDocument();
  });

  it('should have a move selector dropdown', () => {
    render(<InverseDemo />);
    const select = screen.getByRole('combobox', { name: /select.*move/i });
    expect(select).toBeInTheDocument();
  });

  it('should have an apply move button initially', () => {
    render(<InverseDemo />);
    const button = screen.getByRole('button', { name: /apply.*R/i });
    expect(button).toBeInTheDocument();
  });

  it('should have a reset button', () => {
    render(<InverseDemo />);
    const resetButton = screen.getByRole('button', { name: /reset/i });
    expect(resetButton).toBeInTheDocument();
  });

  it('should change button to show inverse after applying move', () => {
    render(<InverseDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*R/i });

    fireEvent.click(applyButton);

    // Should now show inverse button
    expect(screen.getByRole('button', { name: /apply inverse.*R'/i })).toBeInTheDocument();
  });

  it('should disable move selector after applying move', () => {
    render(<InverseDemo />);
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    const applyButton = screen.getByRole('button', { name: /apply.*R/i });

    expect(select.disabled).toBe(false);

    fireEvent.click(applyButton);

    expect(select.disabled).toBe(true);
  });

  it('should return to identity after applying inverse', () => {
    render(<InverseDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*R/i });

    fireEvent.click(applyButton);

    const inverseButton = screen.getByRole('button', { name: /apply inverse/i });
    fireEvent.click(inverseButton);

    expect(screen.getByText(/At identity/i)).toBeInTheDocument();
  });

  it('should re-enable move selector after applying inverse', () => {
    render(<InverseDemo />);
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    const applyButton = screen.getByRole('button', { name: /apply.*R/i });

    fireEvent.click(applyButton);
    expect(select.disabled).toBe(true);

    const inverseButton = screen.getByRole('button', { name: /apply inverse/i });
    fireEvent.click(inverseButton);

    expect(select.disabled).toBe(false);
  });

  it('should reset to identity when clicking reset', () => {
    render(<InverseDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*R/i });
    const resetButton = screen.getByRole('button', { name: /reset/i });

    fireEvent.click(applyButton);
    expect(screen.queryByText(/At identity/i)).not.toBeInTheDocument();

    fireEvent.click(resetButton);
    expect(screen.getByText(/At identity/i)).toBeInTheDocument();
  });

  it('should update button text when changing selected move', () => {
    render(<InverseDemo />);
    const select = screen.getByRole('combobox') as HTMLSelectElement;

    fireEvent.change(select, { target: { value: 'U' } });

    expect(screen.getByRole('button', { name: /apply.*U/i })).toBeInTheDocument();
  });

  it('should handle R2 (self-inverse) correctly', () => {
    render(<InverseDemo />);
    const select = screen.getByRole('combobox') as HTMLSelectElement;

    fireEvent.change(select, { target: { value: 'R2' } });

    const applyButton = screen.getByRole('button', { name: /apply.*R2/i });
    fireEvent.click(applyButton);

    // R2 inverse is also R2
    expect(screen.getByRole('button', { name: /apply inverse.*R2/i })).toBeInTheDocument();
  });
});
