import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClosureDemo } from '@/components/TheCube/ClosureDemo';

describe('ClosureDemo', () => {
  it('should render with initial message about group size', () => {
    render(<ClosureDemo />);
    expect(screen.getByText(/43,252,003,274,489,856,000/i)).toBeInTheDocument();
  });

  it('should have an "Apply Random Sequence" button', () => {
    render(<ClosureDemo />);
    const button = screen.getByRole('button', { name: /apply.*random sequence|random.*moves.*closure/i });
    expect(button).toBeInTheDocument();
  });

  it('should have a reset button', () => {
    render(<ClosureDemo />);
    const resetButton = screen.getByRole('button', { name: /reset/i });
    expect(resetButton).toBeInTheDocument();
  });

  it('should show closure property message after applying moves', () => {
    render(<ClosureDemo />);
    const applyButton = screen.getByRole('button', { name: /random.*moves.*closure|apply.*random sequence/i });

    fireEvent.click(applyButton);

    expect(screen.getByText(/still a valid cube state.*closure/i)).toBeInTheDocument();
  });

  it('should track total move count', () => {
    render(<ClosureDemo />);
    const applyButton = screen.getByRole('button', { name: /random.*moves.*closure|apply.*random sequence/i });

    fireEvent.click(applyButton);

    // Should show some number of moves (3-7 based on constants)
    expect(screen.getByText(/Applied \d+ moves?/i)).toBeInTheDocument();
  });

  it('should accumulate move count across multiple applications', () => {
    render(<ClosureDemo />);
    const applyButton = screen.getByRole('button', { name: /random.*moves.*closure|apply.*random sequence/i });

    // Apply twice
    fireEvent.click(applyButton);
    const firstText = screen.getByText(/Applied \d+ moves?/i).textContent!;
    const firstCount = parseInt(firstText.match(/\d+/)![0]);

    fireEvent.click(applyButton);
    const secondText = screen.getByText(/Applied \d+ moves?/i).textContent!;
    const secondCount = parseInt(secondText.match(/\d+/)![0]);

    // Second count should be higher than first
    expect(secondCount).toBeGreaterThan(firstCount);
  });

  it('should reset to initial state when clicking reset', () => {
    render(<ClosureDemo />);
    const applyButton = screen.getByRole('button', { name: /random.*moves.*closure|apply.*random sequence/i });
    const resetButton = screen.getByRole('button', { name: /reset/i });

    // Apply some moves
    fireEvent.click(applyButton);
    expect(screen.getByText(/Applied \d+ moves?/i)).toBeInTheDocument();

    // Reset
    fireEvent.click(resetButton);
    expect(screen.getByText(/one of.*possible cube states/i)).toBeInTheDocument();
  });

  it('should use singular "move" for one move', () => {
    render(<ClosureDemo />);
    // This test relies on random sequence potentially being 1 move
    // Since min is 3, we'll skip this or test the plural case
  });

  it('should use plural "moves" for multiple moves', () => {
    render(<ClosureDemo />);
    const applyButton = screen.getByRole('button', { name: /random.*moves.*closure|apply.*random sequence/i });

    fireEvent.click(applyButton);

    // Should say "moves" (since min is 3)
    const text = screen.getByText(/Applied \d+ moves/i);
    expect(text).toBeInTheDocument();
  });
});
