/**
 * Color palettes and smooth coloring algorithms for fractal visualization
 */

interface ColorStop {
  position: number; // 0-1
  color: [number, number, number]; // RGB 0-255
}

export interface ColorPalette {
  name: string;
  stops: ColorStop[];
}

/**
 * Pre-defined color palettes for fractal rendering
 */
export const FRACTAL_PALETTES: ColorPalette[] = [
  {
    name: 'Classic',
    stops: [
      { position: 0.0, color: [0, 7, 100] },
      { position: 0.16, color: [32, 107, 203] },
      { position: 0.42, color: [237, 255, 255] },
      { position: 0.6425, color: [255, 170, 0] },
      { position: 0.8575, color: [0, 2, 0] },
      { position: 1.0, color: [0, 7, 100] },
    ],
  },
  {
    name: 'Fire',
    stops: [
      { position: 0.0, color: [0, 0, 0] },
      { position: 0.25, color: [128, 0, 0] },
      { position: 0.5, color: [255, 128, 0] },
      { position: 0.75, color: [255, 255, 0] },
      { position: 1.0, color: [255, 255, 255] },
    ],
  },
  {
    name: 'Ice',
    stops: [
      { position: 0.0, color: [0, 0, 0] },
      { position: 0.25, color: [0, 0, 128] },
      { position: 0.5, color: [0, 128, 255] },
      { position: 0.75, color: [128, 255, 255] },
      { position: 1.0, color: [255, 255, 255] },
    ],
  },
  {
    name: 'Rainbow',
    stops: [
      { position: 0.0, color: [255, 0, 0] },
      { position: 0.17, color: [255, 127, 0] },
      { position: 0.33, color: [255, 255, 0] },
      { position: 0.5, color: [0, 255, 0] },
      { position: 0.67, color: [0, 0, 255] },
      { position: 0.83, color: [75, 0, 130] },
      { position: 1.0, color: [148, 0, 211] },
    ],
  },
  {
    name: 'Grayscale',
    stops: [
      { position: 0.0, color: [0, 0, 0] },
      { position: 1.0, color: [255, 255, 255] },
    ],
  },
  {
    name: 'Ocean',
    stops: [
      { position: 0.0, color: [0, 0, 30] },
      { position: 0.3, color: [0, 50, 100] },
      { position: 0.6, color: [0, 150, 180] },
      { position: 0.8, color: [100, 200, 220] },
      { position: 1.0, color: [200, 255, 255] },
    ],
  },
  {
    name: 'Emerald',
    stops: [
      { position: 0.0, color: [0, 20, 20] },
      { position: 0.25, color: [0, 80, 60] },
      { position: 0.5, color: [16, 185, 129] },
      { position: 0.75, color: [110, 231, 183] },
      { position: 1.0, color: [209, 250, 229] },
    ],
  },
];
