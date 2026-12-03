/**
 * Constants for Topological Data Analysis Module
 *
 * Defines performance thresholds, color schemes, preset configurations,
 * and default parameters for TDA computations and visualizations.
 */

// ============================================================================
// Performance Thresholds
// ============================================================================

/**
 * Maximum dimension for homology computation
 * Computing H_3 and beyond is very expensive in browser
 */
export const MAX_DIMENSION = 2;

// ============================================================================
// Color Schemes
// ============================================================================

/**
 * Colors for different homology dimensions
 * H_0: components (cyan), H_1: loops (purple), H_2: voids (amber)
 */
export const DIMENSION_COLORS = {
  0: {
    fill: '#06b6d4', // cyan-500
    stroke: '#0891b2', // cyan-600
    light: '#cffafe', // cyan-100
    name: 'Components (H₀)',
  },
  1: {
    fill: '#a855f7', // purple-500
    stroke: '#9333ea', // purple-600
    light: '#f3e8ff', // purple-100
    name: 'Loops (H₁)',
  },
  2: {
    fill: '#f59e0b', // amber-500
    stroke: '#d97706', // amber-600
    light: '#fef3c7', // amber-100
    name: 'Voids (H₂)',
  },
} as const;

// ============================================================================
// Point Cloud Generator Parameters
// ============================================================================

/**
 * Default parameters for synthetic point cloud generators
 */
export const POINT_CLOUD_DEFAULTS = {
  circle: {
    n: 50,
    radius: 1,
    noise: 0.1,
  },
  clusters: {
    k: 3,
    n: 30,
    spread: 0.3,
  },
  spiral: {
    n: 80,
    turns: 3,
    noise: 0.1,
  },
  figure8: {
    n: 60,
    scale: 1,
    noise: 0.08,
  },
  annulus: {
    n: 80,
    innerRadius: 0.5,
    outerRadius: 1,
    noise: 0.05,
  },
} as const;

// ============================================================================
// Filtration Parameters
// ============================================================================

/**
 * Default filtration range multiplier
 * maxEpsilon = multiplier * maxPairwiseDistance
 */
export const FILTRATION_RANGE_MULTIPLIER = 0.5;
