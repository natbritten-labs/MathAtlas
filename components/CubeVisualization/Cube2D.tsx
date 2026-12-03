'use client'

import { CubeState, Face, Color } from '@/lib/solver';
import { useState, useEffect } from 'react';

interface Cube2DProps {
  state: CubeState | Readonly<CubeState>;
  editable?: boolean;
  onStateChange?: (state: CubeState) => void;
  highlightDifferences?: Set<string>; // Set of "face:index" keys to highlight
}

export function Cube2D({ state, editable = false, onStateChange, highlightDifferences }: Cube2DProps) {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState<{ face: Face; index: number } | null>(null);

  // Trigger transition animation when state changes
  useEffect(() => {
    setIsTransitioning(true);
    const timer = setTimeout(() => setIsTransitioning(false), 400);
    return () => clearTimeout(timer);
  }, [state]);

  /**
   * Handle click on a sticker to open the color picker.
   * Only active when in editable mode.
   *
   * @param face - The face of the cube where the sticker is located
   * @param index - The index (0-8) of the sticker within the face
   */
  const handleStickerClick = (face: Face, index: number) => {
    if (!editable) return;
    setSelectedSticker({ face, index });
  };

  /**
   * Handle color selection in the color picker.
   * User is responsible for creating a valid cube configuration.
   *
   * @param color - The color selected by the user
   */
  const handleColorSelect = (color: Color) => {
    if (!selectedSticker || !onStateChange) return;

    // Create new state with the updated color
    const newState = { ...state } as CubeState;
    const faceColors = [...newState[selectedSticker.face]];
    const oldColor = faceColors[selectedSticker.index];

    // If selecting the same color, just close the picker
    if (oldColor === color) {
      setSelectedSticker(null);
      return;
    }

    // Update the color
    faceColors[selectedSticker.index] = color;
    newState[selectedSticker.face] = faceColors as [
      Color, Color, Color,
      Color, Color, Color,
      Color, Color, Color
    ];

    // Allow any change - user is responsible for creating valid cube
    onStateChange(newState);
    setSelectedSticker(null);
  };

  /**
   * Count occurrences of each color in the cube state.
   * A valid cube has exactly 9 stickers of each color (excluding empty 'X' stickers).
   *
   * @param cubeState - The cube state to analyze
   * @returns Record mapping each color to its count
   */
  const countColors = (cubeState: CubeState | Readonly<CubeState>): Record<Color, number> => {
    const counts: Record<Color, number> = { W: 0, Y: 0, R: 0, O: 0, B: 0, G: 0, X: 0 };

    Object.values(cubeState).forEach(face => {
      face.forEach(color => {
        counts[color]++;
      });
    });

    return counts;
  };

  const handleCloseColorPicker = () => {
    setSelectedSticker(null);
  };

  return (
    <div className="flex justify-center items-center p-4 relative">
      <div
        className={`inline-block transition-all duration-300 ${
          isTransitioning ? 'opacity-60 scale-[0.98]' : 'opacity-100 scale-100'
        }`}
      >
        {/* Cube Net Layout:
                [U]
            [L] [F] [R]
                [D]
                [B]
        */}
        <div className="grid gap-1">
          {/* Row 1: U face */}
          <div className="grid grid-cols-12 gap-1">
            <div className="col-start-5 col-span-4">
              <FaceGrid
                face="U"
                colors={state.U}
                label="U"
                editable={editable}
                onStickerClick={handleStickerClick}
                highlightDifferences={highlightDifferences}
              />
            </div>
          </div>

          {/* Row 2: L F R B faces */}
          <div className="grid grid-cols-12 gap-1">
            <div className="col-span-4">
              <FaceGrid
                face="L"
                colors={state.L}
                label="L"
                editable={editable}
                onStickerClick={handleStickerClick}
                highlightDifferences={highlightDifferences}
              />
            </div>
            <div className="col-span-4">
              <FaceGrid
                face="F"
                colors={state.F}
                label="F"
                editable={editable}
                onStickerClick={handleStickerClick}
                highlightDifferences={highlightDifferences}
              />
            </div>
            <div className="col-span-4">
              <FaceGrid
                face="R"
                colors={state.R}
                label="R"
                editable={editable}
                onStickerClick={handleStickerClick}
                highlightDifferences={highlightDifferences}
              />
            </div>
          </div>

          {/* Row 3: D face */}
          <div className="grid grid-cols-12 gap-1">
            <div className="col-start-5 col-span-4">
              <FaceGrid
                face="D"
                colors={state.D}
                label="D"
                editable={editable}
                onStickerClick={handleStickerClick}
                highlightDifferences={highlightDifferences}
              />
            </div>
          </div>

          {/* Row 4: B face (offset to the right for clarity) */}
          <div className="grid grid-cols-12 gap-1">
            <div className="col-start-5 col-span-4">
              <FaceGrid
                face="B"
                colors={state.B}
                label="B"
                editable={editable}
                onStickerClick={handleStickerClick}
                highlightDifferences={highlightDifferences}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Color Picker Popup */}
      {selectedSticker && (
        <ColorPicker
          currentColor={state[selectedSticker.face][selectedSticker.index]}
          colorCounts={countColors(state)}
          onColorSelect={handleColorSelect}
          onClose={handleCloseColorPicker}
        />
      )}
    </div>
  );
}

interface FaceGridProps {
  face: Face;
  colors: readonly Color[];
  label: string;
  editable: boolean;
  onStickerClick: (face: Face, index: number) => void;
  highlightDifferences?: Set<string>;
}

/**
 * Displays a single face of the Rubik's cube as a 3x3 grid of stickers.
 * Shows the face label and renders all 9 stickers with optional click handlers.
 */
function FaceGrid({ face, colors, label, editable, onStickerClick, highlightDifferences }: FaceGridProps) {
  return (
    <div className="relative">
      {/* Face Label */}
      <div className="absolute -top-6 left-0 right-0 text-center text-sm font-bold text-gray-600 dark:text-gray-400">
        {label}
      </div>

      {/* 3x3 Grid of Stickers */}
      <div className="grid grid-cols-3 gap-0.5 bg-gray-800 dark:bg-gray-600 p-1 rounded">
        {colors.map((color, i) => (
          <Sticker
            key={`${face}-${i}`}
            color={color}
            index={i}
            face={face}
            editable={editable}
            onClick={() => onStickerClick(face, i)}
            highlighted={highlightDifferences?.has(`${face}:${i}`) ?? false}
          />
        ))}
      </div>
    </div>
  );
}

interface StickerProps {
  color: Color;
  index: number;
  face: Face;
  editable: boolean;
  onClick: () => void;
  highlighted?: boolean;
}

// Color map for cube faces (defined at module level to avoid recreating on every render)
const COLOR_MAP: Record<Color, string> = {
  W: 'bg-white border-gray-300',
  Y: 'bg-yellow-400 border-yellow-600',
  R: 'bg-red-500 border-red-700',
  O: 'bg-orange-500 border-orange-700',
  B: 'bg-blue-500 border-blue-700',
  G: 'bg-green-500 border-green-700',
  X: 'bg-gray-200 dark:bg-gray-700 border-gray-400 dark:border-gray-600 border-dashed',
};

/**
 * Individual sticker component representing a single colored square on the cube.
 * Center stickers (index 4) are highlighted with a ring.
 * In editable mode, stickers show hover effects and are clickable.
 * Stickers can be highlighted to show differences between cube states.
 */
function Sticker({ color, index, editable, onClick, highlighted = false }: StickerProps) {
  const colorClass = COLOR_MAP[color];
  const isCenter = index === 4;
  const isEmpty = color === 'X';

  return (
    <div
      className={`
        w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12
        ${colorClass}
        border-2
        ${isCenter ? 'ring-2 ring-gray-900 ring-inset' : ''}
        ${highlighted ? 'ring-4 ring-yellow-400 ring-offset-1' : ''}
        transition-all
        rounded-sm
        ${editable ? 'cursor-pointer hover:scale-110 hover:shadow-lg active:scale-95' : ''}
        relative
        flex items-center justify-center
      `}
      title={`${color} (${index})`}
      onClick={editable ? onClick : undefined}
    >
      {/* Show X for empty stickers */}
      {isEmpty && (
        <span className="text-gray-400 dark:text-gray-500 font-bold text-lg pointer-events-none">
          ×
        </span>
      )}
    </div>
  );
}

interface ColorPickerProps {
  currentColor: Color;
  colorCounts: Record<Color, number>;
  onColorSelect: (color: Color) => void;
  onClose: () => void;
}

/**
 * Color picker modal for selecting sticker colors.
 * Supports keyboard navigation (Escape to close, Tab to navigate).
 * Shows current color counts to help user create valid configuration.
 * Includes 'Empty' option to clear stickers during manual configuration.
 */
function ColorPicker({ currentColor, colorCounts, onColorSelect, onClose }: ColorPickerProps) {
  const allColors: Color[] = ['W', 'Y', 'R', 'O', 'B', 'G', 'X'];
  const colorNames: Record<Color, string> = {
    W: 'White',
    Y: 'Yellow',
    R: 'Red',
    O: 'Orange',
    B: 'Blue',
    G: 'Green',
    X: 'Empty',
  };

  // Handle Escape key to close modal
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Focus first color button on mount
  useEffect(() => {
    const firstButton = document.querySelector<HTMLButtonElement>('[data-color-button]');
    firstButton?.focus();
  }, []);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Color Picker Modal */}
      <div
        className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-6 z-50 min-w-[300px] max-w-md"
        role="dialog"
        aria-labelledby="color-picker-title"
        aria-modal="true"
      >
        <h3
          id="color-picker-title"
          className="text-lg font-semibold mb-4 text-gray-900 dark:text-white"
        >
          Select Color
        </h3>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {allColors.map((color) => {
            const count = colorCounts[color];
            const isOverLimit = color !== 'X' && count > 9;
            // Disable button if color is at limit (9) AND it's not the current color
            const isDisabled = color !== 'X' && color !== currentColor && count >= 9;

            return (
              <div key={color} className="flex flex-col items-center gap-1">
                <button
                  data-color-button
                  onClick={() => onColorSelect(color)}
                  disabled={isDisabled}
                  className={`
                    ${COLOR_MAP[color]}
                    w-16 h-16
                    border-4
                    rounded-lg
                    transition-all
                    relative
                    focus:outline-none focus:ring-4 focus:ring-blue-400
                    hover:scale-110 active:scale-95
                    ${color === currentColor ? 'ring-4 ring-blue-500' : ''}
                    ${isDisabled ? 'opacity-40 cursor-not-allowed hover:scale-100' : ''}
                  `}
                  aria-label={`${colorNames[color]}${color !== 'X' ? `, ${count} of 9 used` : ''}`}
                >
                  {/* Show count badge (not for Empty since it has no limit) */}
                  {color !== 'X' && (
                    <div className={`absolute -top-2 -right-2 ${isOverLimit ? 'bg-red-600' : 'bg-gray-900'} text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center pointer-events-none`}>
                      {count}
                    </div>
                  )}
                  {/* Show X icon for empty stickers */}
                  {color === 'X' && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500 dark:text-gray-400 text-2xl font-bold pointer-events-none">
                      ×
                    </div>
                  )}
                </button>
                {/* Color name label */}
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {colorNames[color]}
                </span>
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-medium py-2 px-4 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Cancel (Esc)
        </button>
      </div>
    </>
  );
}
