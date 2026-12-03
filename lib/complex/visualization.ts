/**
 * Complex Function Visualization Utilities
 * Domain coloring and plotting helpers
 */

import { Complex, modulus, arg } from './arithmetic';

export interface PlotBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface DomainColoringOptions {
  phaseOnly?: boolean; // Only show phase, not magnitude
  logScale?: boolean; // Use logarithmic brightness scaling
  gridLines?: boolean; // Show grid lines
}

/**
 * Convert complex number to HSL color for domain coloring
 * Hue represents phase (argument), lightness represents magnitude
 */
function complexToHSL(
  z: Complex,
  options: DomainColoringOptions = {}
): [number, number, number] {
  const phase = arg(z);
  const magnitude = modulus(z);

  // Hue: map phase from [-π, π] to [0, 360]
  const hue = ((phase / Math.PI) * 180 + 180) % 360;

  // Saturation: always 100% for vibrant colors
  const saturation = 100;

  // Lightness: map magnitude to [0, 100]
  let lightness: number;

  if (options.phaseOnly) {
    // Constant lightness when only showing phase
    lightness = 50;
  } else if (options.logScale) {
    // Logarithmic scaling for better visualization of extreme values
    lightness = 50 * (1 - Math.exp(-magnitude / 2));
  } else {
    // Linear scaling with saturation
    lightness = Math.min(50 + magnitude * 10, 95);
  }

  return [hue, saturation, lightness];
}

/**
 * Convert complex number to RGB color
 */
export function complexToRGB(
  z: Complex,
  options: DomainColoringOptions = {}
): [number, number, number] {
  const [h, s, l] = complexToHSL(z, options);
  return hslToRgb(h, s, l);
}

/**
 * Convert HSL to RGB
 */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0,
    g = 0,
    b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (h >= 300 && h < 360) {
    r = c;
    g = 0;
    b = x;
  }

  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

/**
 * Map pixel coordinates to complex plane
 */
export function pixelToComplex(
  px: number,
  py: number,
  bounds: PlotBounds,
  canvas: { width: number; height: number }
): Complex {
  const { xMin, xMax, yMin, yMax } = bounds;
  const { width, height } = canvas;

  const re = xMin + (px / width) * (xMax - xMin);
  const im = yMax - (py / height) * (yMax - yMin); // Flip y-axis

  return { re, im };
}

/**
 * Map complex number to pixel coordinates
 */
export function complexToPixel(
  z: Complex,
  bounds: PlotBounds,
  canvas: { width: number; height: number }
): { x: number; y: number } {
  const { xMin, xMax, yMin, yMax } = bounds;
  const { width, height } = canvas;

  const x = ((z.re - xMin) / (xMax - xMin)) * width;
  const y = ((yMax - z.im) / (yMax - yMin)) * height; // Flip y-axis

  return { x, y };
}

