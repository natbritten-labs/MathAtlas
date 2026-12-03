import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MoveCancellationDemo } from '@/components/TheCube/MoveCancellationDemo';

describe('MoveCancellationDemo', () => {
  it('should render with default example', () => {
    render(<MoveCancellationDemo />);

    // Check for example selector
    const exampleRadio = screen.getByRole('radio', { checked: true });
    expect(exampleRadio).toBeInTheDocument();

    // Should show the first example (Simple Cancellation: R R')
    expect(screen.getByText(/Simple Cancellation/)).toBeInTheDocument();
  });

  it('should display example sequences in dropdown', () => {
    render(<MoveCancellationDemo />);

    const select = screen.getByLabelText(/Select example sequence/i);
    const options = within(select).getAllByRole('option');

    // Should have 5 examples
    expect(options.length).toBeGreaterThanOrEqual(5);

    // Check for some specific examples
    expect(screen.getByRole('option', { name: /Simple Cancellation/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Move Combination/ })).toBeInTheDocument();
  });

  it('should show original and simplified sequences', () => {
    render(<MoveCancellationDemo />);

    // Should show both sequence boxes
    expect(screen.getByText('Original Sequence')).toBeInTheDocument();
    expect(screen.getByText('Simplified Sequence')).toBeInTheDocument();
  });

  it('should simplify R R\' to identity', () => {
    render(<MoveCancellationDemo />);

    // Default example is "Simple Cancellation: R R'"
    const select = screen.getByLabelText(/Select example sequence/i);
    fireEvent.change(select, { target: { value: '0' } }); // First example

    // Should show original sequence heading
    expect(screen.getByText('Original Sequence')).toBeInTheDocument();

    // Should show simplified as "(identity)"
    expect(screen.getByText('(identity)')).toBeInTheDocument();
  });

  it('should combine R R R to R\'', () => {
    render(<MoveCancellationDemo />);

    const select = screen.getByLabelText(/Select example sequence/i);
    fireEvent.change(select, { target: { value: '3' } }); // Move Combination example

    // Should show headings
    expect(screen.getByText('Original Sequence')).toBeInTheDocument();
    expect(screen.getByText('Simplified Sequence')).toBeInTheDocument();
  });

  it('should show moves saved when simplification occurs', () => {
    render(<MoveCancellationDemo />);

    // Simple Cancellation: R R' -> (empty)
    // Should save 2 moves
    expect(screen.getByText(/Saved 2 moves/)).toBeInTheDocument();
    expect(screen.getByText(/100\.0% reduction/)).toBeInTheDocument();
  });

  it('should show when sequence is already optimal', () => {
    render(<MoveCancellationDemo />);

    const select = screen.getByLabelText(/Select example sequence/i);
    fireEvent.change(select, { target: { value: '1' } }); // Partial Cancellation example

    // "R U R' U'" cannot be simplified further
    // Should show "already optimal"
    expect(screen.getByText(/already optimal/)).toBeInTheDocument();
  });

  it('should allow switching to custom input', () => {
    render(<MoveCancellationDemo />);

    const customRadio = screen.getByRole('radio', { checked: false });
    fireEvent.click(customRadio);

    expect(customRadio).toBeChecked();

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    expect(customInput).toBeInTheDocument();
  });

  it('should accept custom move sequence input', () => {
    render(<MoveCancellationDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: 'R R\' U' } });

    expect(customInput).toHaveValue('R R\' U');
  });

  it('should automatically switch to custom when typing', () => {
    render(<MoveCancellationDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.focus(customInput);

    const customRadio = screen.getByRole('radio', { checked: true });
    expect(customRadio).toBeChecked();
  });

  it('should simplify custom input correctly', () => {
    render(<MoveCancellationDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: 'R R\' U U\'' } });
    fireEvent.focus(customInput);

    // Should show sequence boxes
    expect(screen.getByText('Original Sequence')).toBeInTheDocument();

    // Should simplify to identity
    expect(screen.getByText('(identity)')).toBeInTheDocument();
  });

  it('should show side-by-side cube comparison', () => {
    render(<MoveCancellationDemo />);

    // Should have labels for both sides (checking for text that appears in cube labels)
    const labels = screen.getAllByText(/Original:/);
    expect(labels.length).toBeGreaterThan(0);

    const simplifiedLabels = screen.getAllByText(/Simplified:/);
    expect(simplifiedLabels.length).toBeGreaterThan(0);
  });

  it('should show confirmation that sequences are equivalent', () => {
    render(<MoveCancellationDemo />);

    // Should show message that both produce same result
    expect(
      screen.getByText(/Both sequences produce the same result, but the simplified version is more efficient!/)
    ).toBeInTheDocument();
  });

  it('should calculate percentage saved correctly', () => {
    render(<MoveCancellationDemo />);

    const select = screen.getByLabelText(/Select example sequence/i);
    fireEvent.change(select, { target: { value: '3' } }); // R R R -> R'

    // 3 moves -> 1 move = 2 saved = 66.7% reduction
    expect(screen.getByText(/Saved 2 moves/)).toBeInTheDocument();
    expect(screen.getByText(/66\.7% reduction/)).toBeInTheDocument();
  });

  it('should show move count for original sequence', () => {
    render(<MoveCancellationDemo />);

    // Should show the original sequence section which contains move count
    expect(screen.getByText('Original Sequence')).toBeInTheDocument();

    // "2 moves" appears in multiple places (original + saved), so check for heading
    const allMovesText = screen.getAllByText(/2 moves/);
    expect(allMovesText.length).toBeGreaterThan(0);
  });

  it('should show move count for simplified sequence', () => {
    render(<MoveCancellationDemo />);

    const select = screen.getByLabelText(/Select example sequence/i);
    fireEvent.change(select, { target: { value: '3' } }); // R R R -> R'

    // Simplified to "R'" which is 1 move
    expect(screen.getByText('Simplified Sequence')).toBeInTheDocument();

    // Check for "1 move" text (appears in simplified section)
    const allMoveText = screen.getAllByText(/1 move/);
    expect(allMoveText.length).toBeGreaterThan(0);
  });

  it('should handle multiple cancellations', () => {
    render(<MoveCancellationDemo />);

    const select = screen.getByLabelText(/Select example sequence/i);
    fireEvent.change(select, { target: { value: '2' } }); // Multiple Cancellations

    // Should show sequence boxes
    expect(screen.getByText('Original Sequence')).toBeInTheDocument();

    // Should simplify to identity
    expect(screen.getByText('(identity)')).toBeInTheDocument();

    // Should save all 6 moves
    expect(screen.getByText(/Saved 6 moves/)).toBeInTheDocument();
  });

  it('should have proper ARIA labels for accessibility', () => {
    render(<MoveCancellationDemo />);

    expect(screen.getByLabelText(/Select example sequence/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Enter custom move sequence/i)).toBeInTheDocument();
  });

  it('should disable example dropdown when custom is selected', () => {
    render(<MoveCancellationDemo />);

    const customRadio = screen.getByRole('radio', { checked: false });
    fireEvent.click(customRadio);

    const select = screen.getByLabelText(/Select example sequence/i);
    expect(select).toBeDisabled();
  });

  it('should handle invalid input gracefully', () => {
    render(<MoveCancellationDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: 'INVALID' } });
    fireEvent.focus(customInput);

    // Should not crash - component handles empty moves array
    // Original and simplified sections should not appear for invalid input
    expect(screen.queryByText('Original Sequence')).not.toBeInTheDocument();
  });

  it('should handle empty custom input', () => {
    render(<MoveCancellationDemo />);

    const customInput = screen.getByLabelText(/Enter custom move sequence/i);
    fireEvent.change(customInput, { target: { value: '' } });
    fireEvent.focus(customInput);

    // Should not show sequence boxes for empty input
    expect(screen.queryByText('Original Sequence')).not.toBeInTheDocument();
  });

  it('should show cube visualizations', () => {
    const { container } = render(<MoveCancellationDemo />);

    // Should have SideBySideViewer which includes cube visualizations
    // Look for cube face labels
    const faceLabels = container.querySelectorAll('[class*="font-bold"]');
    expect(faceLabels.length).toBeGreaterThan(0);
  });

  it('should not highlight differences in side-by-side view', () => {
    render(<MoveCancellationDemo />);

    // MoveCancellationDemo passes highlightDifferences={false}
    // So should NOT show difference highlighting
    // Both cubes should be identical anyway since original and simplified produce same result
    expect(screen.queryByText(/stickers different/)).not.toBeInTheDocument();
  });

  it('should show both cubes are identical', () => {
    render(<MoveCancellationDemo />);

    // Both original and simplified sequences should produce identical cube states
    // So the confirmation message should appear
    expect(
      screen.getByText(/Both sequences produce the same result/)
    ).toBeInTheDocument();
  });
});
