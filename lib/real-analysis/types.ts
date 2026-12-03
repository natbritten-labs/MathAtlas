/**
 * Real Analysis - Type Definitions
 * Interfaces for sequences, limits, and visualization
 */

/** A point in a sequence */
export interface SequenceTerm {
  n: number; // Index (natural number)
  value: number; // The term value aₙ
}

/** Definition of a sequence with its properties */
export interface SequenceDefinition {
  id: string;
  name: string; // Display name (e.g., "1/n")
  formula: string; // LaTeX-friendly formula
  generator: (n: number) => number; // Function to compute aₙ
  limit?: number | null; // The limit (null if divergent)
  isConvergent: boolean;
  isMonotone?: 'increasing' | 'decreasing' | 'neither';
  isBounded?: boolean;
  description?: string;
}

/** Types of divergence */
export type DivergenceType =
  | 'unbounded_positive' // → +∞
  | 'unbounded_negative' // → -∞
  | 'oscillating' // Bounded but oscillates (e.g., (-1)^n)
  | 'chaotic'; // Bounded but no pattern converging

/** Plot bounds for visualization */
export interface PlotBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/** Canvas dimensions */
export interface CanvasDimensions {
  width: number;
  height: number;
}

/** Configuration for drawing axes */
export interface AxisConfig {
  showGrid?: boolean;
  gridSpacing?: number;
  gridColor?: string;
  labelColor?: string;
  labelFont?: string;
  tickSize?: number;
}

/** Color scheme for Real Analysis visualizations */
export interface ColorScheme {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  epsilonBand: string;
  withinEpsilon: string;
  outsideEpsilon: string;
  nMarker: string;
  gridLines: string;
  axis: string;
  text: string;
  background: string;
}

// ============================================
// Series Types
// ============================================

/** A partial sum in a series */
export interface PartialSum {
  n: number; // Number of terms summed
  value: number; // The partial sum Sₙ
}

/** Definition of an infinite series */
export interface SeriesDefinition {
  id: string;
  name: string; // Display name (e.g., "Σ1/n²")
  formula: string; // LaTeX-friendly formula for aₙ
  termGenerator: (n: number) => number; // Function to compute aₙ (the nth term)
  sum?: number | null; // The sum if convergent (null if divergent or unknown)
  isConvergent: boolean;
  convergenceType?: 'absolute' | 'conditional' | null;
  description?: string;
}

/** Result of a convergence test */
export interface ConvergenceTestResult {
  testName: string;
  conclusion: 'converges' | 'diverges' | 'inconclusive';
  ratio?: number; // For ratio/root tests
  explanation: string;
}

// ============================================
// Continuity Types
// ============================================

/** Definition of a real function for continuity demos */
export interface FunctionDefinition {
  id: string;
  name: string; // Display name (e.g., "x²")
  formula: string; // LaTeX-friendly formula
  fn: (x: number) => number; // The actual function
  domain?: { min: number; max: number }; // Optional domain restriction
  description?: string;
}

/** Types of discontinuities */
type DiscontinuityType =
  | 'removable' // Limit exists but ≠ f(a) or f(a) undefined
  | 'jump' // Left and right limits exist but differ
  | 'essential' // Oscillating or infinite discontinuity
  | 'infinite'; // Vertical asymptote

/** A discontinuous function definition */
export interface DiscontinuousFunctionDef extends FunctionDefinition {
  discontinuityPoint: number;
  discontinuityType: DiscontinuityType;
  leftLimit?: number | null; // null if doesn't exist
  rightLimit?: number | null;
  valueAtPoint?: number | null; // null if undefined
}

