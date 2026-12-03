/**
 * Mathematical Symbols and Constants
 *
 * Centralized collection of Unicode mathematical symbols used throughout
 * the Complex Analysis module. This ensures consistency and makes it easy
 * to update symbols if needed.
 */

/**
 * Calculus Symbols
 */
const CALCULUS = {
  /** Standard integral: ∫ */
  INTEGRAL: '∫',
  /** Contour/closed path integral: ∮ */
  CONTOUR_INTEGRAL: '∮',
  /** Partial derivative: ∂ */
  PARTIAL: '∂',
  /** Nabla/del operator: ∇ */
  NABLA: '∇',
  /** Laplacian (nabla squared): ∇² */
  LAPLACIAN: '∇²',
  /** Summation: Σ */
  SUM: 'Σ',
  /** Product: ∏ */
  PRODUCT: '∏',
  /** Limit: lim */
  LIMIT: 'lim',
} as const;

/**
 * Greek Letters (commonly used in complex analysis)
 */
const GREEK = {
  /** Lowercase alpha: α */
  ALPHA: 'α',
  /** Lowercase beta: β */
  BETA: 'β',
  /** Lowercase gamma: γ */
  GAMMA: 'γ',
  /** Uppercase gamma: Γ */
  GAMMA_UPPER: 'Γ',
  /** Lowercase delta: δ */
  DELTA: 'δ',
  /** Uppercase delta: Δ */
  DELTA_UPPER: 'Δ',
  /** Lowercase epsilon: ε */
  EPSILON: 'ε',
  /** Lowercase theta: θ */
  THETA: 'θ',
  /** Uppercase theta: Θ */
  THETA_UPPER: 'Θ',
  /** Lowercase lambda: λ */
  LAMBDA: 'λ',
  /** Uppercase lambda: Λ */
  LAMBDA_UPPER: 'Λ',
  /** Lowercase pi: π */
  PI: 'π',
  /** Uppercase pi: Π */
  PI_UPPER: 'Π',
  /** Lowercase rho: ρ */
  RHO: 'ρ',
  /** Lowercase sigma: σ */
  SIGMA: 'σ',
  /** Uppercase sigma (summation): Σ */
  SIGMA_UPPER: 'Σ',
  /** Lowercase phi: φ */
  PHI: 'φ',
  /** Lowercase psi: ψ */
  PSI: 'ψ',
  /** Lowercase omega: ω */
  OMEGA: 'ω',
  /** Uppercase omega: Ω */
  OMEGA_UPPER: 'Ω',
} as const;

/**
 * Number Sets
 */
const SETS = {
  /** Complex numbers: ℂ */
  COMPLEX: 'ℂ',
  /** Real numbers: ℝ */
  REAL: 'ℝ',
  /** Rational numbers: ℚ */
  RATIONAL: 'ℚ',
  /** Integers: ℤ */
  INTEGER: 'ℤ',
  /** Natural numbers: ℕ */
  NATURAL: 'ℕ',
} as const;

/**
 * Operators and Relations
 */
const OPERATORS = {
  /** Infinity: ∞ */
  INFINITY: '∞',
  /** Not equal: ≠ */
  NOT_EQUAL: '≠',
  /** Less than or equal: ≤ */
  LESS_EQUAL: '≤',
  /** Greater than or equal: ≥ */
  GREATER_EQUAL: '≥',
  /** Much less than: ≪ */
  MUCH_LESS: '≪',
  /** Much greater than: ≫ */
  MUCH_GREATER: '≫',
  /** Approximately equal: ≈ */
  APPROX: '≈',
  /** Equivalent/Identical: ≡ */
  EQUIV: '≡',
  /** Proportional to: ∝ */
  PROPORTIONAL: '∝',
  /** Right arrow: → */
  ARROW_RIGHT: '→',
  /** Left arrow: ← */
  ARROW_LEFT: '←',
  /** Left-right arrow: ↔ */
  ARROW_BOTH: '↔',
  /** Double right arrow (implies): ⇒ */
  IMPLIES: '⇒',
  /** Double left-right arrow (if and only if): ⟺ */
  IFF: '⟺',
  /** Maps to: ↦ */
  MAPS_TO: '↦',
  /** Element of: ∈ */
  IN: '∈',
  /** Not element of: ∉ */
  NOT_IN: '∉',
  /** Subset: ⊂ */
  SUBSET: '⊂',
  /** Superset: ⊃ */
  SUPERSET: '⊃',
  /** Union: ∪ */
  UNION: '∪',
  /** Intersection: ∩ */
  INTERSECTION: '∩',
  /** Empty set: ∅ */
  EMPTY_SET: '∅',
  /** For all: ∀ */
  FOR_ALL: '∀',
  /** There exists: ∃ */
  EXISTS: '∃',
  /** Dot product/multiplication: · */
  DOT: '·',
  /** Cross product: × */
  CROSS: '×',
  /** Plus-minus: ± */
  PLUS_MINUS: '±',
  /** Minus-plus: ∓ */
  MINUS_PLUS: '∓',
} as const;

/**
 * Complex Analysis Specific
 */
const COMPLEX_ANALYSIS = {
  /** Complex conjugate bar: z̄ */
  CONJUGATE_BAR: '\u0304', // Combining overline
  /** Vector arrow: v⃗ */
  VECTOR_ARROW: '\u20D7', // Combining right arrow above
  /** Residue function name */
  RESIDUE: 'Res',
  /** Argument/angle function */
  ARG: 'arg',
  /** Real part function */
  RE: 'Re',
  /** Imaginary part function */
  IM: 'Im',
  /** Logarithm */
  LOG: 'log',
  /** Exponential */
  EXP: 'exp',
  /** Sine */
  SIN: 'sin',
  /** Cosine */
  COS: 'cos',
} as const;

/**
 * Combined Export - All symbols in one object
 */
export const MATH = {
  ...CALCULUS,
  ...GREEK,
  ...SETS,
  ...OPERATORS,
  ...COMPLEX_ANALYSIS,
} as const;
