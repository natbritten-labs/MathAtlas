/**
 * Visualization utilities for differential geometry
 * Color mapping, mesh generation, and visual effects
 */

/**
 * Color represented as RGB (0-1 range)
 */
interface Color {
  r: number;
  g: number;
  b: number;
}

/**
 * Diverging color scheme for curvature
 * Blue (negative) -> White (zero) -> Red (positive)
 */
export function divergingCurvatureColor(
  value: number,
  min: number,
  max: number
): Color {
  // Normalize to [-1, 1] range centered at zero
  const absMax = Math.max(Math.abs(min), Math.abs(max), 0.001);
  const normalized = Math.max(-1, Math.min(1, value / absMax));

  // Blue for negative, white for zero, red for positive
  if (normalized < 0) {
    // Blue -> White
    const t = 1 + normalized; // 0 to 1
    return {
      r: 0.2 + 0.8 * t,
      g: 0.4 + 0.6 * t,
      b: 0.8 + 0.2 * t,
    };
  } else {
    // White -> Red
    const t = normalized; // 0 to 1
    return {
      r: 1.0,
      g: 1.0 - 0.6 * t,
      b: 1.0 - 0.8 * t,
    };
  }
}
