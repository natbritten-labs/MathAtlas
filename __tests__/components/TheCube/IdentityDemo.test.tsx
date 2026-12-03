import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IdentityDemo } from '@/components/TheCube/IdentityDemo';

describe('IdentityDemo', () => {
  it('should render the demo with initial solved state', () => {
    render(<IdentityDemo />);
    expect(screen.getByText(/This is the identity element/i)).toBeInTheDocument();
  });

  it('should show identity message when at solved state', () => {
    render(<IdentityDemo />);
    expect(screen.getByText(/identity element.*leaves.*unchanged/i)).toBeInTheDocument();
  });

  it('should have an "Apply Random Move" button', () => {
    render(<IdentityDemo />);
    const button = screen.getByRole('button', { name: /apply.*random move/i });
    expect(button).toBeInTheDocument();
  });

  it('should have a reset button', () => {
    render(<IdentityDemo />);
    const resetButton = screen.getByRole('button', { name: /reset/i });
    expect(resetButton).toBeInTheDocument();
  });

  it('should update status after applying a move', () => {
    render(<IdentityDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*random move/i });

    fireEvent.click(applyButton);

    // Should show move count after applying
    expect(screen.getByText(/Applied 1 move/i)).toBeInTheDocument();
  });

  it('should increment move counter with each move', () => {
    render(<IdentityDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*random move/i });

    fireEvent.click(applyButton);
    fireEvent.click(applyButton);
    fireEvent.click(applyButton);

    expect(screen.getByText(/Applied 3 moves/i)).toBeInTheDocument();
  });

  it('should reset to identity state when clicking reset', () => {
    render(<IdentityDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*random move/i });
    const resetButton = screen.getByRole('button', { name: /reset/i });

    // Apply some moves
    fireEvent.click(applyButton);
    fireEvent.click(applyButton);
    expect(screen.getByText(/Applied 2 moves/i)).toBeInTheDocument();

    // Reset
    fireEvent.click(resetButton);
    expect(screen.getByText(/This is the identity element/i)).toBeInTheDocument();
  });

  it('should use plural "moves" for multiple moves', () => {
    render(<IdentityDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*random move/i });

    fireEvent.click(applyButton);
    fireEvent.click(applyButton);

    // Should say "moves" not "move"
    expect(screen.getByText(/2 moves/i)).toBeInTheDocument();
  });

  it('should use singular "move" for one move', () => {
    render(<IdentityDemo />);
    const applyButton = screen.getByRole('button', { name: /apply.*random move/i });

    fireEvent.click(applyButton);

    expect(screen.getByText(/1 move\./i)).toBeInTheDocument();
  });
});
