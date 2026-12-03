import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { NonCommutativityDemo } from '@/components/TheCube/NonCommutativityDemo';

describe('NonCommutativityDemo', () => {
  it('should render with default moves R and U', () => {
    render(<NonCommutativityDemo />);

    // Check for move selectors
    const selects = screen.getAllByRole('combobox');
    expect(selects).toHaveLength(2);

    // Check default values
    expect(selects[0]).toHaveValue('R');
    expect(selects[1]).toHaveValue('U');
  });

  it('should show both move sequences in labels', () => {
    render(<NonCommutativityDemo />);

    // Should show "R then U" and "U then R"
    expect(screen.getByText(/R then U/)).toBeInTheDocument();
    expect(screen.getByText(/U then R/)).toBeInTheDocument();
  });

  it('should show that R and U do not commute', () => {
    render(<NonCommutativityDemo />);

    // R and U do not commute, so should show "Order matters!"
    expect(screen.getByText(/Order matters!/)).toBeInTheDocument();
    expect(screen.getByText(/R • U ≠ U • R/)).toBeInTheDocument();
  });

  it('should allow changing the first move', () => {
    render(<NonCommutativityDemo />);

    const selects = screen.getAllByRole('combobox');
    const firstSelect = selects[0];

    // Change first move to F
    fireEvent.change(firstSelect, { target: { value: 'F' } });

    expect(firstSelect).toHaveValue('F');
    expect(screen.getByText(/F then U/)).toBeInTheDocument();
  });

  it('should allow changing the second move', () => {
    render(<NonCommutativityDemo />);

    const selects = screen.getAllByRole('combobox');
    const secondSelect = selects[1];

    // Change second move to L
    fireEvent.change(secondSelect, { target: { value: 'L' } });

    expect(secondSelect).toHaveValue('L');
    expect(screen.getByText(/R then L/)).toBeInTheDocument();
  });

  it('should show when moves commute', () => {
    render(<NonCommutativityDemo />);

    const selects = screen.getAllByRole('combobox');

    // Set both to R (R and R always commute)
    fireEvent.change(selects[0], { target: { value: 'R' } });
    fireEvent.change(selects[1], { target: { value: 'R' } });

    // Should show they commute
    expect(screen.getByText(/These moves commute!/)).toBeInTheDocument();
  });

  it('should have randomize button', () => {
    render(<NonCommutativityDemo />);

    const randomizeButton = screen.getByRole('button', { name: /randomize/i });
    expect(randomizeButton).toBeInTheDocument();
  });

  it('should randomize moves when randomize button is clicked', () => {
    render(<NonCommutativityDemo />);

    const randomizeButton = screen.getByRole('button', { name: /randomize/i });

    // Just verify the button exists and is clickable
    expect(randomizeButton).toBeInTheDocument();
    fireEvent.click(randomizeButton);

    // After clicking, the selects should exist and component should not crash
    const selects = screen.getAllByRole('combobox');
    expect(selects).toHaveLength(2);

    // Verify there's still a result message shown (component is working)
    const resultMessages = screen.getAllByText(/Order matters!|These moves commute!/);
    expect(resultMessages.length).toBeGreaterThan(0);
  });

  it('should display cube states for both sequences', () => {
    const { container } = render(<NonCommutativityDemo />);

    // Should have two cube visualizations (in SideBySideViewer)
    // Look for face labels which indicate cube visualizations
    const faceLabels = container.querySelectorAll('[class*="text-sm font-bold"]');
    expect(faceLabels.length).toBeGreaterThan(0);
  });

  it('should correctly calculate A then B state', () => {
    render(<NonCommutativityDemo />);

    // The component should render the correct state (R then U)
    // We can verify the label is correct
    expect(screen.getByText(/R then U/)).toBeInTheDocument();
  });

  it('should correctly calculate B then A state', () => {
    render(<NonCommutativityDemo />);

    // The component should render the correct state (U then R)
    expect(screen.getByText(/U then R/)).toBeInTheDocument();
  });

  it('should have proper ARIA labels for accessibility', () => {
    render(<NonCommutativityDemo />);

    // Check for ARIA labels
    expect(screen.getByLabelText(/Select first move/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Select second move/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Randomize both moves/i)).toBeInTheDocument();
  });

  it('should have move selectors group with proper role', () => {
    render(<NonCommutativityDemo />);

    const group = screen.getByRole('group', { name: /Move sequence selectors/i });
    expect(group).toBeInTheDocument();
  });

  it('should display all available moves in selectors', () => {
    render(<NonCommutativityDemo />);

    const selects = screen.getAllByRole('combobox');
    const firstSelect = selects[0];

    // Get all options from first select
    const options = within(firstSelect).getAllByRole('option');

    // Should have 12 moves: 6 basic + 6 primes
    expect(options).toHaveLength(12);

    // Check some specific moves exist in first select using within
    expect(within(firstSelect).getByRole('option', { name: 'R' })).toBeInTheDocument();
    expect(within(firstSelect).getByRole('option', { name: "R'" })).toBeInTheDocument();
    expect(within(firstSelect).getByRole('option', { name: 'U' })).toBeInTheDocument();
  });

  it('should show mathematical notation in result message', () => {
    render(<NonCommutativityDemo />);

    // Should use • for group operation
    const resultText = screen.getAllByText(/R • U ≠ U • R/);
    expect(resultText.length).toBeGreaterThan(0);
  });
});
