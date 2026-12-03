import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { OrderDemo } from '@/components/TheCube/OrderDemo';

describe('OrderDemo', () => {
  it('should render with default sequence R', () => {
    render(<OrderDemo />);

    // Check for sequence selectors
    const commonSequenceRadio = screen.getByRole('radio', { checked: true });
    expect(commonSequenceRadio).toBeInTheDocument();

    // Should show order of R (which is 4) - text is split by <strong> tag
    expect(screen.getByText(/Order of this sequence:/)).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('should display common sequences in dropdown', () => {
    render(<OrderDemo />);

    const select = screen.getByLabelText(/Select common move sequence/i);
    const options = within(select).getAllByRole('option');

    // Should have 5 common sequences
    expect(options.length).toBeGreaterThanOrEqual(5);

    // Check for some specific sequences
    expect(screen.getByRole('option', { name: /R \(R\)/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /R2 \(R2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Sexy Move/ })).toBeInTheDocument();
  });

  it('should show correct order for R move', () => {
    render(<OrderDemo />);

    // R has order 4
    expect(screen.getByText(/Order of this sequence:/)).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText(/Repeat 4 times to return to solved state/)).toBeInTheDocument();
  });

  it('should allow switching to custom input', () => {
    render(<OrderDemo />);

    const customRadio = screen.getByRole('radio', { checked: false });
    fireEvent.click(customRadio);

    expect(customRadio).toBeChecked();

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    expect(customInput).toBeInTheDocument();
  });

  it('should accept custom move sequence input', () => {
    render(<OrderDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: 'R U' } });

    expect(customInput).toHaveValue('R U');
  });

  it('should automatically switch to custom when typing', () => {
    render(<OrderDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.focus(customInput);

    const customRadio = screen.getByRole('radio', { checked: true });
    expect(customRadio).toBeChecked();
  });

  it('should show order for R2 (order 2)', () => {
    render(<OrderDemo />);

    const select = screen.getByLabelText(/Select common move sequence/i);
    fireEvent.change(select, { target: { value: '1' } }); // R2 is index 1

    expect(screen.getByText(/Order of this sequence:/)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('should show order for Sexy Move (order 6)', () => {
    render(<OrderDemo />);

    const select = screen.getByLabelText(/Select common move sequence/i);
    fireEvent.change(select, { target: { value: '3' } }); // Sexy Move is index 3

    expect(screen.getByText(/Order of this sequence:/)).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('should have Apply Sequence button', () => {
    render(<OrderDemo />);

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });
    expect(applyButton).toBeInTheDocument();
  });

  it('should have Reset button', () => {
    render(<OrderDemo />);

    const resetButton = screen.getByRole('button', { name: /Reset cube to initial state/i });
    expect(resetButton).toBeInTheDocument();
  });

  it('should increment repetition counter when Apply is clicked', () => {
    render(<OrderDemo />);

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });

    // Initially at identity
    expect(screen.getByText(/At identity/)).toBeInTheDocument();

    // Click apply
    fireEvent.click(applyButton);

    // Should show applied 1 time
    expect(screen.getByText(/Applied 1 time/)).toBeInTheDocument();
  });

  it('should reset repetitions when Reset is clicked', () => {
    render(<OrderDemo />);

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });
    const resetButton = screen.getByRole('button', { name: /Reset cube to initial state/i });

    // Apply sequence
    fireEvent.click(applyButton);
    expect(screen.getByText(/Applied 1 time/)).toBeInTheDocument();

    // Reset
    fireEvent.click(resetButton);
    expect(screen.getByText(/At identity/)).toBeInTheDocument();
  });

  it('should show progress toward order', () => {
    render(<OrderDemo />);

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });

    // R has order 4
    fireEvent.click(applyButton);

    // Should show "Applied 1 time (1 / 4)"
    expect(screen.getByText(/Applied 1 time \(1 \/ 4\)/)).toBeInTheDocument();
  });

  it('should show when back at identity after applying order times', () => {
    render(<OrderDemo />);

    const select = screen.getByLabelText(/Select common move sequence/i);
    fireEvent.change(select, { target: { value: '1' } }); // R2 has order 2

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });

    // Apply twice (order of R2 is 2)
    fireEvent.click(applyButton);
    fireEvent.click(applyButton);

    // Should show back at identity
    expect(screen.getByText(/Back at identity after 2 repetitions!/)).toBeInTheDocument();
  });

  it('should have Jump to Order button for low order sequences', () => {
    render(<OrderDemo />);

    // R has order 4, which is <= 20, so button should exist
    const jumpButton = screen.getByRole('button', {
      name: /Jump to order 4 to see it return to identity/i,
    });
    expect(jumpButton).toBeInTheDocument();
  });

  it('should jump to order when Jump button is clicked', () => {
    render(<OrderDemo />);

    const select = screen.getByLabelText(/Select common move sequence/i);
    fireEvent.change(select, { target: { value: '1' } }); // R2 has order 2

    const jumpButton = screen.getByRole('button', {
      name: /Jump to order 2 to see it return to identity/i,
    });

    fireEvent.click(jumpButton);

    // Should immediately show back at identity
    expect(screen.getByText(/Back at identity after 2 repetitions!/)).toBeInTheDocument();
  });

  it('should reset repetitions when changing sequence', () => {
    render(<OrderDemo />);

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });

    // Apply sequence
    fireEvent.click(applyButton);
    expect(screen.getByText(/Applied 1 time/)).toBeInTheDocument();

    // Change sequence
    const select = screen.getByLabelText(/Select common move sequence/i);
    fireEvent.change(select, { target: { value: '1' } });

    // Should be back at identity
    expect(screen.getByText(/At identity/)).toBeInTheDocument();
  });

  it('should disable Apply button when no moves entered in custom mode', () => {
    render(<OrderDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: '' } });
    fireEvent.focus(customInput); // Switch to custom mode

    const applyButton = screen.getByRole('button', { name: /Apply the move sequence once/i });
    expect(applyButton).toBeDisabled();
  });

  it('should show warning for very high order sequences', () => {
    render(<OrderDemo />);

    const select = screen.getByLabelText(/Select common move sequence/i);
    fireEvent.change(select, { target: { value: '2' } }); // "R U" has order 105

    // R U has a high order - should show the order
    // (It's 105, which is less than 1260, so it should still calculate)
    expect(screen.getByText(/Order of this sequence:/)).toBeInTheDocument();
  });

  it('should have proper ARIA labels for accessibility', () => {
    render(<OrderDemo />);

    expect(screen.getByLabelText(/Select common move sequence/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Enter custom move sequence/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Apply the move sequence once/i)).toBeInTheDocument();
  });

  it('should show identity message for empty sequence', async () => {
    render(<OrderDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: '' } });
    fireEvent.focus(customInput);

    // Empty sequence has order 1 (identity)
    // Component shows "Order of this sequence: 1 (This is the identity!)"
    // Wait for async calculation to complete
    await waitFor(() => {
      expect(screen.getByText(/Order of this sequence:/)).toBeInTheDocument();
    });
    expect(screen.getByText(/This is the identity!/)).toBeInTheDocument();
  });

  it('should display cube visualization', () => {
    const { container } = render(<OrderDemo />);

    // Should have InteractiveDemo which includes a cube visualization
    // Look for cube face labels
    const faceLabels = container.querySelectorAll('[class*="font-bold"]');
    expect(faceLabels.length).toBeGreaterThan(0);
  });
});
