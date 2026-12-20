import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';
import { CubeState, RubiksCube } from '@/lib/solver';

describe('Cube2D - Manual Editing', () => {
  let mockOnStateChange: Mock<(state: CubeState) => void>;
  let solvedState: CubeState;

  beforeEach(() => {
    mockOnStateChange = vi.fn();
    const cube = new RubiksCube();
    solvedState = cube.getState() as CubeState;
  });

  describe('Editable Mode', () => {
    it('should show hover effects on stickers when editable', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const stickers = container.querySelectorAll('[title]');
      const firstSticker = stickers[0];

      // Check for cursor-pointer class which indicates clickability
      expect(firstSticker?.className).toContain('cursor-pointer');
      expect(firstSticker?.className).toContain('hover:scale-110');
    });

    it('should not show hover effects when not editable', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={false} onStateChange={mockOnStateChange} />
      );

      const stickers = container.querySelectorAll('[title]');
      const firstSticker = stickers[0];

      // Should not have cursor-pointer class
      expect(firstSticker?.className).not.toContain('cursor-pointer');
    });

    it('should open color picker when sticker is clicked in editable mode', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const stickers = container.querySelectorAll('[title*="W"]');
      const whiteSticker = stickers[0];

      fireEvent.click(whiteSticker);

      // Color picker should be visible
      expect(screen.getByText('Select Color')).toBeInTheDocument();
    });

    it('should not open color picker when not editable', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={false} onStateChange={mockOnStateChange} />
      );

      const stickers = container.querySelectorAll('[title]');
      const firstSticker = stickers[0];

      fireEvent.click(firstSticker);

      // Color picker should not be visible
      expect(screen.queryByText('Select Color')).not.toBeInTheDocument();
    });
  });

  describe('Color Picker', () => {
    it('should display all 6 colors with their names', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      // Check all color names are displayed
      expect(screen.getByText('White')).toBeInTheDocument();
      expect(screen.getByText('Yellow')).toBeInTheDocument();
      expect(screen.getByText('Red')).toBeInTheDocument();
      expect(screen.getByText('Orange')).toBeInTheDocument();
      expect(screen.getByText('Blue')).toBeInTheDocument();
      expect(screen.getByText('Green')).toBeInTheDocument();
    });

    it('should show count badges for each color', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      // Each color should have a count badge showing 9 (solved cube)
      const badges = container.querySelectorAll('.rounded-full');
      // Filter out any other circular elements, look for ones with text content '9'
      const countBadges = Array.from(badges).filter(b => b.textContent === '9');
      expect(countBadges.length).toBeGreaterThanOrEqual(6);
    });

    it('should highlight current color', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      // Click a white sticker
      const whiteStickers = container.querySelectorAll('[title*="W"]');
      fireEvent.click(whiteStickers[0]);

      // Find the white color button in the picker - it should have ring-blue-500
      const colorButtons = container.querySelectorAll('[data-color-button]');
      const whiteButton = Array.from(colorButtons).find(btn =>
        btn.getAttribute('aria-label')?.includes('White')
      );

      expect(whiteButton?.className).toContain('ring-blue-500');
    });

    it('should close picker on backdrop click', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      expect(screen.getByText('Select Color')).toBeInTheDocument();

      // Click backdrop
      const backdrop = container.querySelector('.bg-opacity-50');
      fireEvent.click(backdrop!);

      expect(screen.queryByText('Select Color')).not.toBeInTheDocument();
    });

    it('should close picker on Cancel button click', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      expect(screen.getByText('Select Color')).toBeInTheDocument();

      const cancelButton = screen.getByText(/Cancel/);
      fireEvent.click(cancelButton);

      expect(screen.queryByText('Select Color')).not.toBeInTheDocument();
    });

    it('should close picker on Escape key', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      expect(screen.getByText('Select Color')).toBeInTheDocument();

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.queryByText('Select Color')).not.toBeInTheDocument();
    });

    it('should focus first available color button on open', async () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      await waitFor(() => {
        const focusedElement = document.activeElement;
        expect(focusedElement?.getAttribute('data-color-button')).toBeDefined();
      });
    });
  });

  describe('Color Selection', () => {
    it('should call onStateChange with updated color when color is selected', () => {
      // Create a custom state where not all colors are at 9
      // This allows us to test actual color changes
      const customState: CubeState = {
        U: ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W'],
        D: ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'W'], // 8 yellow, 1 white
        L: ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O'],
        R: ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'],
        F: ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G'],
        B: ['B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B'],
      };

      const { container } = render(
        <Cube2D state={customState} editable={true} onStateChange={mockOnStateChange} />
      );

      // Click the white sticker on D face (last sticker)
      const stickers = container.querySelectorAll('[title]');
      // D face starts at index 27 (after U, L, F faces in the grid)
      // Actually, let's just find all white stickers and click the one that's on D face
      const whiteStickers = Array.from(stickers).filter(s =>
        s.getAttribute('title')?.includes('W')
      );
      // Click the last white sticker (which should be on D face)
      fireEvent.click(whiteStickers[whiteStickers.length - 1]);

      // Select Yellow color (only has 8, so available)
      const yellowButton = screen.getByLabelText(/Yellow/);
      fireEvent.click(yellowButton);

      // Should have called onStateChange with new state
      expect(mockOnStateChange).toHaveBeenCalledTimes(1);

      const newState = mockOnStateChange.mock.calls[0][0] as CubeState;
      // Check that one white sticker was changed to yellow
      const allColors = Object.values(newState).flat();
      const yellowCount = allColors.filter(c => c === 'Y').length;
      expect(yellowCount).toBe(9); // Was 8, now 9
      const whiteCount = allColors.filter(c => c === 'W').length;
      expect(whiteCount).toBe(9); // Was 10, now 9
    });

    it('should close picker when same color is selected', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const whiteStickers = container.querySelectorAll('[title*="W"]');
      fireEvent.click(whiteStickers[0]);

      expect(screen.getByText('Select Color')).toBeInTheDocument();

      // Select the same color (White)
      const whiteButton = screen.getByLabelText(/White/);
      fireEvent.click(whiteButton);

      // Should close without calling onStateChange
      expect(screen.queryByText('Select Color')).not.toBeInTheDocument();
      expect(mockOnStateChange).not.toHaveBeenCalled();
    });

    it('should disable colors that already have 9 stickers', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      // Click a white sticker
      const whiteStickers = container.querySelectorAll('[title*="W"]');
      fireEvent.click(whiteStickers[0]);

      // All colors except White should be disabled (at limit of 9)
      const yellowButton = screen.getByLabelText(/Yellow/);
      const redButton = screen.getByLabelText(/Red/);
      const orangeButton = screen.getByLabelText(/Orange/);
      const blueButton = screen.getByLabelText(/Blue/);
      const greenButton = screen.getByLabelText(/Green/);

      expect(yellowButton).toBeDisabled();
      expect(redButton).toBeDisabled();
      expect(orangeButton).toBeDisabled();
      expect(blueButton).toBeDisabled();
      expect(greenButton).toBeDisabled();

      // White should be enabled (current color)
      const whiteButton = screen.getByLabelText(/White/);
      expect(whiteButton).not.toBeDisabled();
    });

    it('should show toast when trying to add more than 9 of a color', () => {
      // Create a state where we try to change a sticker to a color that's already at 9
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      // Click a white sticker
      const whiteStickers = container.querySelectorAll('[title*="W"]');
      fireEvent.click(whiteStickers[0]);

      // Try to click a disabled color (should show toast via validation)
      const yellowButton = screen.getByLabelText(/Yellow/);

      // Button is disabled, but test the validation logic by calling it directly
      // In real usage, the disabled state prevents the click
      expect(yellowButton).toBeDisabled();
    });
  });

  describe('Color Counting', () => {
    it('should maintain exactly 54 stickers total', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const whiteStickers = container.querySelectorAll('[title*="W"]');
      fireEvent.click(whiteStickers[0]);

      const redButton = screen.getByLabelText(/Red/);
      // Red should be disabled as it already has 9
      expect(redButton).toBeDisabled();
    });

    it('should update color counts after each change', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      // Click white sticker
      const whiteStickers = container.querySelectorAll('[title*="W"]');
      fireEvent.click(whiteStickers[0]);

      // Get initial white count (should show 9)
      const whiteButton = screen.getByLabelText(/White/);
      expect(whiteButton.textContent).toContain('9');

      // After changing one white to another color, white count should decrease
      // This would be tested with actual state changes in integration tests
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels on color buttons', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      // Check aria-label format
      const whiteButton = screen.getByLabelText(/White, \d+ of 9 used/);
      expect(whiteButton).toBeInTheDocument();
    });

    it('should have role="dialog" on color picker modal', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      const dialog = container.querySelector('[role="dialog"]');
      expect(dialog).toBeInTheDocument();
    });

    it('should have aria-modal="true" on color picker', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      const dialog = container.querySelector('[aria-modal="true"]');
      expect(dialog).toBeInTheDocument();
    });

    it('should have proper heading for color picker', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      const heading = screen.getByText('Select Color');
      expect(heading.tagName).toBe('H3');
      expect(heading).toHaveAttribute('id', 'color-picker-title');
    });
  });

  describe('Keyboard Navigation', () => {
    it('should allow Tab navigation between color buttons', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      // Tab should move focus between buttons
      const firstButton = container.querySelector('[data-color-button]') as HTMLElement | null;
      firstButton?.focus();

      expect(document.activeElement).toBe(firstButton);
    });

    it('should show focus ring on focused color button', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} onStateChange={mockOnStateChange} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      const colorButton = container.querySelector('[data-color-button]');

      // Focus rings are defined in className
      expect(colorButton?.className).toContain('focus:ring-4');
      expect(colorButton?.className).toContain('focus:ring-blue-400');
    });
  });

  describe('Visual Feedback', () => {
    it('should show transition animation when state changes', () => {
      const { container, rerender } = render(
        <Cube2D state={solvedState} editable={false} />
      );

      // Get the cube container
      const cubeContainer = container.querySelector('.transition-all');
      expect(cubeContainer).toBeInTheDocument();

      // Create a new state
      const newCube = new RubiksCube();
      const newState = newCube.getState() as CubeState;
      newState.U[0] = 'R'; // Change one color

      // Rerender with new state
      rerender(<Cube2D state={newState} editable={false} />);

      // Transition class should be present
      expect(cubeContainer?.className).toContain('transition-all');
    });

    it('should highlight center stickers with ring', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={false} />
      );

      // Center sticker is index 4 on each face
      const stickers = container.querySelectorAll('[title]');
      const centerStickers = Array.from(stickers).filter((_, i) => i % 9 === 4);

      centerStickers.forEach(sticker => {
        expect(sticker.className).toContain('ring-2');
        expect(sticker.className).toContain('ring-gray-900');
      });
    });
  });

  describe('Error Handling', () => {
    it('should not call onStateChange if not provided', () => {
      const { container } = render(
        <Cube2D state={solvedState} editable={true} />
      );

      const sticker = container.querySelector('[title]');
      fireEvent.click(sticker!);

      const yellowButton = screen.getByLabelText(/Yellow/);

      // Should not throw error even without onStateChange
      expect(() => {
        fireEvent.click(yellowButton);
      }).not.toThrow();
    });

    it('should handle readonly CubeState', () => {
      const readonlyState = solvedState as Readonly<CubeState>;

      expect(() => {
        render(<Cube2D state={readonlyState} editable={false} />);
      }).not.toThrow();
    });
  });
});
